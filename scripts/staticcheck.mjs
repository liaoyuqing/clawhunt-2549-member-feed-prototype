// 无浏览器静态复核：纯 Node 标准库，读取 index.html / boards.html / assets/*.js 并在 vm 中执行渲染函数。
// 用法: node scripts/staticcheck.mjs   （不需要 Chromium/Edge）
// 输出 docs/checks/static-check.log；末行 STATIC OK (N checks)，exit 0。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const LOG = path.join(ROOT, 'docs', 'checks');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const FILES = {
  index: read('index.html'),
  boardsHtml: read('boards.html'),
  data: read('assets/data.js'),
  ui: read('assets/ui.js'),
  app: read('assets/app.js'),
  boardsJs: read('assets/boards.js'),
  css: read('assets/app.css')
};

const results = [];
function check(name, expect, actual) {
  const pass = String(expect) === String(actual);
  results.push({ name, expect: String(expect), actual: String(actual), pass });
}
function has(text, token) { return String(text).indexOf(token) >= 0; }

// ---- 在 vm 中执行数据层与画板渲染（无 DOM 库、无浏览器） ----
const grid = { innerHTML: '', textContent: '' };
const frameCount = { textContent: '' };
const win = {};
const documentStub = {
  getElementById(id) {
    if (id === 'board-grid') return grid;
    if (id === 'frame-count') return frameCount;
    return null;
  }
};
const ctx = vm.createContext({ window: win, document: documentStub });
vm.runInContext(FILES.data, ctx, { filename: 'assets/data.js' });
vm.runInContext(FILES.ui, ctx, { filename: 'assets/ui.js' });
vm.runInContext(FILES.boardsJs, ctx, { filename: 'assets/boards.js' });
const D = win.FEED_DATA;
const UI = win.UI;
const B = win.__BOARDS || [];
const boardHtml = grid.innerHTML;

// ---- 入口与文件 ----
check('index.html 引用本地 data/ui/app 三个脚本', '3/3',
  ['assets/data.js', 'assets/ui.js', 'assets/app.js'].filter((f) => has(FILES.index, f)).length + '/3');
check('boards.html 引用本地 data/ui/boards 三个脚本', '3/3',
  ['assets/data.js', 'assets/ui.js', 'assets/boards.js'].filter((f) => has(FILES.boardsHtml, f)).length + '/3');
check('画板墙页面含 board-grid 与帧数占位', 'true/true',
  has(FILES.boardsHtml, 'id="board-grid"') + '/' + has(FILES.boardsHtml, 'id="frame-count"'));

// ---- 数据层 ----
check('推荐流动态条数', '12', D.posts.length);
const postKeys = ['id', 'name', 'company', 'verified', 'time', 'text', 'topics', 'likes', 'comments', 'preview'];
const badPosts = D.posts.filter((p) => postKeys.some((k) => !Object.prototype.hasOwnProperty.call(p, k)) || typeof p.verified !== 'boolean' || !Array.isArray(p.topics) || p.text.length < 40);
check('12 条动态字段完整（id/姓名/企业/认证/时间/正文/话题/互动/评论预览）', '0', badPosts.length);
const badImages = D.posts.filter((p) => !(Number.isInteger(p.images) && p.images >= 0 && p.images <= 9));
check('九宫格图片数 0–9（单卡≤9）', '0', badImages.length);
check('本人动态条数与状态覆盖', '4/reviewing,rejected,folded,published',
  D.mine.length + '/' + ['reviewing', 'rejected', 'folded', 'published'].filter((s) => D.mine.some((p) => p.status === s)).join(','));
const rejectedPost = D.mine.find((p) => p.status === 'rejected') || {};
const foldedPost = D.mine.find((p) => p.status === 'folded') || {};
check('被驳回/已折叠动态均带原因', 'true/true',
  (rejectedPost.reason.length > 0) + '/' + (foldedPost.reason.length > 0));
check('频道数据：关注企业/推荐企业/本楼层企业', '3/3/4',
  D.followedCompanies.length + '/' + D.recommendCompanies.length + '/' +
  ['星野云图科技', '澜川智造', '拓野精密', '云汀医疗'].filter((c) => D.posts.some((p) => p.company === c)).length);

// ---- 三频道与状态 ----
const tabsHtml = UI.tabs({ tab: 'rec' });
check('频道标签数', '3', (tabsHtml.match(/<button/g) || []).length);
check('三个频道名称齐全', '推荐/关注/本楼层',
  ['推荐', '关注', '本楼层'].filter((n) => has(tabsHtml, n)).join('/'));
const reasonsHtml = UI.reportSheet({ reportSel: null, reportPostId: 'p01' });
const reasonLabels = ['广告营销', '不实信息', '侵权', '其他'].filter((n) => has(reasonsHtml, n));
check('举报原因 4 个且未选中时不可提交', '4/true', reasonLabels.length + '/' + has(reasonsHtml, 'disabled'));
const emptyFollowHtml = UI.emptyFollow({ companies: D.recommendCompanies, followed: [] });
check('关注为空状态：状态名 + 推荐企业数', 'true/3',
  has(emptyFollowHtml, 'data-state="empty-follow"') + '/' + (emptyFollowHtml.match(/<div class="reco"/g) || []).length);
check('无动态空态', 'true', has(UI.emptyNodata(), 'data-state="empty-nodata"'));
const failHtml = UI.commentSheet({ commentPost: D.posts[0], commentDraft: '离线复核', commentState: 'fail' });
check('评论发送失败状态与草稿保留', 'true/true',
  has(failHtml, 'data-error="comment-fail"') + '/' + has(failHtml, '离线复核'));
const mineState = { mine: D.mine.map((p) => Object.assign({ mine: true }, p)), mineFilter: 'all', expanded: {}, likes: {}, comments: {}, followed: D.followedCompanies };
const reviewingHtml = UI.mineView(Object.assign({}, mineState, { mineFilter: 'reviewing' }));
check('审核中角标帧', 'true/true',
  has(reviewingHtml, 'data-badge="reviewing"') + '/' + has(reviewingHtml, '审核中'));
const rejectedHtml = UI.mineView(Object.assign({}, mineState, { mineFilter: 'rejected' }));
const rejectReason = (D.mine.find((p) => p.status === 'rejected') || {}).reason || '';
check('被驳回角标帧并显示驳回原因', 'true/true',
  has(rejectedHtml, 'data-badge="rejected"') + '/' + has(rejectedHtml, rejectReason));

// ---- 画板墙：18 帧、三频道独立帧、AC 状态帧 ----
const sections = (boardHtml.match(/<section class="board"/g) || []).length;
check('画板墙帧数', '18', sections);
const states = B.map((f) => f.state);
check('三频道独立帧 data-state', 'feed-recommended/feed-follow/feed-floor',
  ['feed-recommended', 'feed-follow', 'feed-floor'].filter((s) => states.indexOf(s) >= 0).join('/'));
function sectionOf(state) {
  const marker = 'data-state="' + state + '"';
  const start = boardHtml.indexOf(marker);
  if (start < 0) return '';
  const next = boardHtml.indexOf('<section class="board"', start + marker.length);
  return boardHtml.slice(start, next < 0 ? boardHtml.length : next);
}
function cardCount(state) { return (sectionOf(state).match(/<article class="card"/g) || []).length; }
check('画板三频道卡片数（推荐/关注/本楼层）', '12/3/4',
  cardCount('feed-recommended') + '/' + cardCount('feed-follow') + '/' + cardCount('feed-floor'));
check('画板 AC 状态帧齐全（reviewing/rejected/empty-follow/empty-nodata/comment-fail）', '5/5',
  ['mine-reviewing', 'mine-rejected', 'empty-follow', 'empty-nodata', 'comment-fail'].filter((s) => states.indexOf(s) >= 0).length + '/5');
check('画板帧标题含三频道名称与帧号', 'true',
  ['推荐频道', '关注频道', '本楼层频道'].every((n) => has(boardHtml, n)));

// ---- 离线/卫生约束 ----
const runtimeText = [FILES.index, FILES.boardsHtml, FILES.data, FILES.ui, FILES.app, FILES.boardsJs, FILES.css].join('\n');
const externalRe = /(?:src|href)\s*=\s*["']https?:\/\/|url\(\s*["']?https?:\/\/|@import\s+(?:url\()?\s*["']?https?:\/\//i;
check('无外部静态资源 URL/CDN/远程字体', 'false', externalRe.test(runtimeText));
check('无 fetch/XMLHttpRequest 远程调用', 'false', /fetch\s*\(\s*["']https?:|XMLHttpRequest/.test(runtimeText));
const localMarks = ['C:\\', 'D:\\', 'E:\\', 'USERPROFILE', '/Users/', '/home/'];
check('无本机绝对路径（盘符路径/用户目录）', 'false', localMarks.some((m) => runtimeText.indexOf(m) >= 0));
const secretRe = /cph_|ghp_|github_pat_|sk-[A-Za-z0-9]{8,}|BEGIN (?:RSA|OPENSSH|EC|PRIVATE)/;
check('无密钥/令牌特征', 'false', secretRe.test(runtimeText));

// ---- 输出 ----
const pass = results.filter((r) => r.pass).length;
const out = [];
out.push('无浏览器静态复核: node scripts/staticcheck.mjs');
out.push('Node: ' + process.version + '  时间: ' + new Date().toISOString());
out.push('');
out.push('ITEM | EXPECT | ACTUAL | RESULT');
results.forEach((r) => out.push(r.name + ' | ' + r.expect + ' | ' + r.actual + ' | ' + (r.pass ? 'PASS' : 'FAIL')));
out.push('');
out.push(pass === results.length ? 'STATIC OK (' + results.length + ' checks)' : 'STATIC FAIL (' + (results.length - pass) + '/' + results.length + ')');
const text = out.join('\n') + '\n';
fs.mkdirSync(LOG, { recursive: true });
fs.writeFileSync(path.join(LOG, 'static-check.log'), text);
console.log(text);
process.exitCode = pass === results.length ? 0 : 1;
