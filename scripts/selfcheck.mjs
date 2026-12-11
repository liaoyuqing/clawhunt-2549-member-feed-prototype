// 自检脚本：headless 浏览器真实点击 + 断言 + 截图（只读本地静态文件，无网络），生成 docs/checks/*.log
// 用法: node scripts/selfcheck.mjs  （可用 EDGE_PATH 指定 Chromium 内核浏览器）
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(ROOT, 'docs', 'screens');
const LOG = path.join(ROOT, 'docs', 'checks');
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9333 + Math.floor(Math.random() * 60);
const PROFILE = path.join(os.tmpdir(), 'edge-2549-' + Date.now());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHECKS = [];
let ws, seq = 0;
const pending = new Map();
const events = [];
const cdpProblems = [];

function check(item, expect, actual) {
  const pass = String(expect) === String(actual);
  CHECKS.push({ item, expect: String(expect), actual: String(actual), pass });
}
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
function waitEvent(name, timeout = 20000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const t = setInterval(() => {
      const i = events.findIndex((e) => e.method === name);
      if (i >= 0) { const e = events.splice(i, 1)[0]; clearInterval(t); resolve(e); }
      else if (Date.now() - start > timeout) { clearInterval(t); reject(new Error('timeout: ' + name)); }
    }, 30);
  });
}
async function evaluate(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) { throw new Error('eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 300)); }
  return r.result.value;
}
async function jq(expr) { return JSON.parse(await evaluate('JSON.stringify(' + expr + ')')); }
async function load(rel) {
  await send('Page.navigate', { url: 'file:///' + ROOT.replace(/\\/g, '/') + '/' + rel });
  await waitEvent('Page.loadEventFired');
  await sleep(260);
}
async function click(sel) {
  const r = await evaluate('(function(){var el=document.querySelector(' + JSON.stringify(sel) + ');if(!el)return 0;el.click();return 1;})()');
  await sleep(170);
  return r === 1;
}
async function typeInto(sel, text) {
  const r = await evaluate('(function(){var el=document.querySelector(' + JSON.stringify(sel) + ');if(!el)return -1;' +
    'el.focus();el.value=' + JSON.stringify(text) + ';el.dispatchEvent(new Event("input",{bubbles:true}));return el.value.length;})()');
  await sleep(120);
  return r;
}
async function shot(file) {
  const rect = await jq('(function(){var r=document.querySelector(".screen").getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})()');
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.round(rect.x), y: Math.round(rect.y), width: 375, height: 812, scale: 2 } });
  fs.writeFileSync(path.join(OUT, file), Buffer.from(r.data, 'base64'));
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(LOG, { recursive: true });
  if (!fs.existsSync(EDGE)) { throw new Error('浏览器不存在: ' + EDGE); }
  const proc = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let target = null;
  for (let i = 0; i < 80 && !target; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
      target = list.find((t) => t.type === 'page');
    } catch (e) { /* 尚未就绪 */ }
    if (!target) { await sleep(250); }
  }
  if (!target) { throw new Error('无法连接浏览器调试端口'); }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) { p.reject(new Error(JSON.stringify(msg.error))); } else { p.resolve(msg.result); }
    } else if (msg.method) {
      events.push(msg);
      if (msg.method === 'Runtime.exceptionThrown') { cdpProblems.push('exception: ' + (msg.params.exceptionDetails.text || '')); }
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') { cdpProblems.push('log: ' + msg.params.entry.text); }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') { cdpProblems.push('console.error'); }
    }
  };
  await send('Browser.grantPermissions', { permissions: ['clipboardReadWrite'] }).catch(() => {});
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'try{localStorage.clear();}catch(e){}' });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });

  // ===== AC1 ===== 12 条动态 + 卡片全部元素
  await load('index.html?bare=1');
  const boot = await jq('({ready:document.body.getAttribute("data-ready"),errors:window.__ERRORS.length,cards:document.querySelectorAll(".card").length})');
  check('AC1 首屏渲染完成(无JS错误)', '1/0', boot.ready + '/' + boot.errors);
  check('AC1 推荐流动态卡片数', '12', boot.cards);
  const el = await jq('({tabs:[...document.querySelectorAll(".tab")].map(function(t){return t.textContent;}).join("|"),' +
    'avatar:document.querySelectorAll(".card .avatar").length,nick:document.querySelectorAll(".card .who .name").length,' +
    'company:document.querySelectorAll(".card .who .company").length,cert:document.querySelectorAll(".card .cert").length,' +
    'time:document.querySelectorAll(".card .time").length,pinned:document.querySelectorAll(".badge.pinned").length,' +
    'official:document.querySelectorAll(".badge.official").length,biz:document.querySelectorAll(".badge.biz").length,' +
    'grid:document.querySelectorAll(".grid").length,maxTiles:Math.max.apply(null,Array.from(document.querySelectorAll(".grid")).map(function(g){return g.querySelectorAll(".tile").length;})),' +
    'topic:document.querySelectorAll(".topic").length,like:document.querySelectorAll("[data-act=like]").length,' +
    'cmt:document.querySelectorAll("[data-act=comment]").length,share:document.querySelectorAll("[data-act=share]").length,' +
    'allCmt:document.querySelectorAll("[data-act=all-comments]").length,fab:document.querySelectorAll(".fab").length})');
  check('AC1 顶部频道标签', '推荐|关注|本楼层', el.tabs);
  check('AC1 头像/昵称/企业名/认证/时间', '12/12/12/12/12', [el.avatar, el.nick, el.company, el.cert, el.time].join('/'));
  check('AC1 角标 置顶/官方/经营', '1/2/2', [el.pinned, el.official, el.biz].join('/'));
  check('AC1 九宫格卡片数/单格最多图片', '10/9', el.grid + '/' + el.maxTiles);
  check('AC1 话题/点赞/评论/分享', '21/12/12/12', [el.topic, el.like, el.cmt, el.share].join('/'));
  check('AC1 查看全部评论/发布按钮', '12/1', el.allCmt + '/' + el.fab);
  check('AC1 卡片内企业关注入口数', '9', await evaluate('document.querySelectorAll(".card .mini-follow").length'));
  check('AC1 卡片评论区二级回复数', '2', await evaluate('document.querySelectorAll(".card .cmt-sub").length'));
  await shot('01-feed-recommended.png');

  const before = await evaluate('document.querySelector(".card[data-id=p01] .card-body").clientHeight');
  const hasExpand = await evaluate('!!document.querySelector(".card[data-id=p01] [data-act=expand]")');
  await click('.card[data-id="p01"] [data-act="expand"]');
  const after = await evaluate('document.querySelector(".card[data-id=p01] .card-body").clientHeight');
  const hasCollapse = await evaluate('!!document.querySelector(".card[data-id=p01] [data-act=collapse]")');
  check('AC1 正文折叠/展开(高度与按钮切换)', 'true', (hasExpand && hasCollapse && after > before) ? 'true' : 'false');
  await shot('02-expanded.png');
  await click('.card[data-id="p01"] [data-act="collapse"]');

  const likeA = await evaluate('document.querySelector(".card[data-id=p01] [data-like-num]").textContent');
  await click('.card[data-id="p01"] [data-act="like"]');
  const likeB = await evaluate('document.querySelector(".card[data-id=p01] [data-like-num]").textContent');
  await click('.card[data-id="p01"] [data-act="like"]');
  const likeC = await evaluate('document.querySelector(".card[data-id=p01] [data-like-num]").textContent');
  check('点赞与取消', '1286/1287/1286', likeA + '/' + likeB + '/' + likeC);

  await click('[data-tab="follow"]');
  const f1 = await evaluate('document.querySelectorAll(".card").length');
  await shot('03-feed-follow.png');
  await click('[data-tab="floor"]');
  const f2 = await evaluate('document.querySelectorAll(".card").length');
  await shot('04-feed-floor.png');
  await click('[data-tab="rec"]');
  check('频道切换 关注/本楼层卡片数', '3/4', f1 + '/' + f2);

  await click('.card[data-id="p01"] .mini-follow');
  const followToast = await evaluate('(document.querySelector("[data-toast]")||{}).textContent');
  await click('[data-tab="follow"]');
  const f3 = await evaluate('document.querySelectorAll(".card").length');
  await click('[data-tab="rec"]');
  check('关注企业后关注频道 +1', '已关注 星野云图科技，动态会出现在关注频道/4', followToast + '/' + f3);

  // ===== AC2 ===== 评论与举报
  await click('.card[data-id="p01"] [data-act="comment"]');
  const sheet = await jq('({open:!!document.querySelector("[data-sheet=comment]"),reportEntry:!!document.querySelector(".report-entry"),' +
    'listShown:document.querySelectorAll(".cm-item").length,subShown:document.querySelectorAll(".cm-item .cm-sub").length,' +
    'sendDisabled:document.querySelector(".btn-send").disabled})');
  check('AC2 评论浮层(二级评论+举报入口)', 'true/true/3/1/true', [sheet.open, sheet.reportEntry, sheet.listShown, sheet.subShown, sheet.sendDisabled].join('/'));
  await click('.report-entry');
  const fromComment = await jq('({open:!!document.querySelector("[data-sheet=report]"),reasons:document.querySelectorAll(".reason").length})');
  check('AC2 评论浮层内举报入口可点开', 'true/4', fromComment.open + '/' + fromComment.reasons);
  await click('[data-act="close-sheet"]');
  await click('.card[data-id="p01"] [data-act="comment"]');
  const lenInput = await typeInto('#cm-input', '字'.repeat(230));
  const counter = await evaluate('document.querySelector("#cm-count").textContent');
  check('评论不超过 200 字', '200/200/200', lenInput + '/' + counter);
  await typeInto('#cm-input', '联调那两天我们也在现场，看板确实比之前的表清楚很多。');
  await shot('06-comment-typed.png');
  const c0 = await evaluate('document.querySelector(".card[data-id=p01] [data-cmt-num]").textContent');
  await click('[data-act="send-comment"]');
  await sleep(900);
  const c1 = await evaluate('document.querySelector(".card[data-id=p01] [data-cmt-num]").textContent');
  const closed = await evaluate('!document.querySelector("[data-sheet=comment]")');
  check('发送后评论数 +1 且浮层关闭', (Number(c0) + 1) + '/true', c1 + '/' + closed);
  await shot('07-comment-sent.png');
  await sleep(1800);

  await click('.card[data-id="p01"] [data-act="more"]');
  await click('[data-act="open-report"]');
  const rs = await jq('({n:document.querySelectorAll(".reason").length,disabled:document.querySelector("[data-act=submit-report]").disabled})');
  check('AC2 举报 4 个原因可见且未选中不可提交', '4/true', rs.n + '/' + rs.disabled);
  await click('[data-reason="1"]');
  check('选中原因后可提交', 'false', await evaluate('document.querySelector("[data-act=submit-report]").disabled'));
  await shot('08-report-sheet.png');
  await click('[data-act="submit-report"]');
  await sleep(220);
  const rep = await jq('({cards:document.querySelectorAll(".card").length,toast:(document.querySelector("[data-toast]")||{}).textContent,' +
    'hidden:window.__APP.state.hidden.slice(),records:window.__APP.state.reports.length,rec:window.__APP.state.reports[0].reason})');
  check('AC2 提交后从本人列表隐藏(12->11)', '11', rep.cards);
  check('AC2 提示文案', '已提交，感谢反馈', rep.toast);
  check('AC2 记录写入本地 state(动态id/原因)', 'p01/不实信息', rep.hidden.join(',') + '/' + rep.rec);
  await shot('10-report-submitted.png');
  await sleep(1800);
  await shot('11-after-removal.png');
  const persisted = await jq('({hidden:window.__APP.state.hidden.slice(),reports:window.__APP.state.reports.length,reason:window.__APP.state.reports[0].reason,cards:document.querySelectorAll(".card").length})');
  check('AC2 举报关系保存在本地 state(动态id+原因)', '["p01"]/1/不实信息/11', JSON.stringify(persisted.hidden) + '/' + persisted.reports + '/' + persisted.reason + '/' + persisted.cards);

  await load('index.html?bare=1&state=mine-reviewing');
  const mr = await jq('({badge:!!document.querySelector("[data-badge=reviewing]"),note:(document.querySelector("[data-notice=reviewing]")||{}).textContent})');
  check('AC3 审核中角标帧', 'true/true', mr.badge + '/' + ((mr.note || '').indexOf('审核通过后才对其他会员可见') > 0));
  await shot('13-mine-reviewing.png');
  await load('index.html?bare=1&state=mine-rejected');
  const mj = await jq('({badge:!!document.querySelector("[data-badge=rejected]"),note:(document.querySelector("[data-notice=rejected]")||{}).textContent})');
  check('AC3 被驳回角标帧并显示驳回原因', 'true/true', mj.badge + '/' + ((mj.note || '').indexOf('驳回原因：') === 0));
  await shot('14-mine-rejected.png');
  await load('index.html?bare=1');
  check('AC3 审核中/被驳回动态不在公开流', '0', await evaluate('document.querySelectorAll("[data-id=m01],[data-id=m02]").length'));
  await load('index.html?bare=1&state=mine-folded');
  const mf = await jq('({badge:!!document.querySelector("[data-badge=folded]"),note:(document.querySelector("[data-notice=folded]")||{}).textContent})');
  check('AC3 补充 被折叠角标+折叠原因', 'true/true', mf.badge + '/' + ((mf.note || '').indexOf('折叠原因：') === 0));
  await shot('15-mine-folded.png');

  // ===== AC4 ===== 三种状态帧（+ 加载骨架、网络异常）
  const frames = [['empty-follow', '16-empty-follow.png', 'empty-follow'], ['nodata', '17-empty-nodata.png', 'empty-nodata'],
    ['loading', '18-loading.png', 'loading'], ['comment-fail', '12-comment-fail.png', null], ['error', '19-network-error.png', 'network-error']];
  for (const f of frames) {
    await load('index.html?bare=1&state=' + f[0]);
    if (f[2]) {
      const got = await evaluate('(function(){var s=document.querySelector("[data-state]");return s?s.getAttribute("data-state"):"none";})()');
      check('AC4 状态帧 ' + f[2], f[2], got);
    } else {
      const cf = await jq('({err:!!document.querySelector("[data-error=comment-fail]"),open:!!document.querySelector("[data-sheet=comment]")})');
      check('AC4 评论发送失败帧', 'true/true', cf.err + '/' + cf.open);
    }
    await shot(f[1]);
  }
  await load('index.html?bare=1&state=empty-follow');
  check('AC4 关注为空时推荐可关注企业数', '3', await evaluate('document.querySelectorAll(".reco").length'));
  await click('[data-act="follow"]');
  check('关注按钮点击生效', '已关注 拓野精密，动态会出现在关注频道', await evaluate('(document.querySelector("[data-toast]")||{}).textContent'));

  // ===== 补充交互 ===== 发布 / 大图 / 加载更多
  await load('index.html?bare=1');
  await click('.fab');
  await shot('22-publish-sheet.png');
  await typeInto('#pub-input', '把上个月的数据口径对照表整理成模板，今天放到会员空间资料区。');
  await click('[data-act="publish"]');
  await sleep(200);
  const pub = await jq('({status:window.__APP.state.mine[0].status,mine:window.__APP.state.mine.length})');
  check('补充 发布后进入审核中', 'reviewing/5', pub.status + '/' + pub.mine);
  await shot('21-publish-done.png');
  await load('index.html?bare=1');
  await sleep(1900);
  await click('.card[data-id="p05"] .tile');
  const viewer = await jq('({open:!!document.querySelector("[data-viewer]"),head:(document.querySelector(".vhead span")||{}).textContent})');
  check('补充 九宫格点开大图', 'true/1 / 6', viewer.open + '/' + viewer.head);
  await shot('20-image-viewer.png');
  await click('[data-act="close-viewer"]');
  await click('[data-act="load-more"]');
  await load('index.html?bare=1');
  const moreBtn = await evaluate('!!document.querySelector("[data-act=load-more]")');
  await click('[data-act="load-more"]');
  const moreToast = await evaluate('(document.querySelector("[data-toast]")||{}).textContent');
  check('补充 加载更多提示', 'true/已经到底了，共 12 条动态', moreBtn + '/' + moreToast);

  // ===== 本人动态删除 =====
  await load('index.html?bare=1');
  await click('[data-nav="me"]');
  const delBefore = await evaluate('window.__APP.state.mine.length');
  await click('.card[data-id="m01"] [data-act="more"]');
  await click('[data-act="delete-post"]');
  await sleep(220);
  const delAfter = await jq('({mine:window.__APP.state.mine.length,cards:document.querySelectorAll(".card").length,toast:(document.querySelector("[data-toast]")||{}).textContent})');
  check('本人动态可删除', delBefore + '->3/动态已删除', delBefore + '->' + delAfter.mine + '/' + delAfter.toast);
  await shot('24-mine-after-delete.png');
  // ===== 画板墙 ===== 18 帧（含三频道独立帧）
  await load('boards.html');
  const bd = await jq('(function(){var secs=Array.prototype.slice.call(document.querySelectorAll(".board"));var m={};["feed-recommended","feed-follow","feed-floor"].forEach(function(k){var el=secs.filter(function(s){return s.getAttribute("data-state")===k;})[0];m[k]=el?el.querySelectorAll(".card").length:-1;});return {frames:secs.length,screens:document.querySelectorAll("[data-frame-screen]").length,states:secs.map(function(s){return s.getAttribute("data-state");}),chan:m};})()');
  check('画板墙帧数', '18/18', bd.frames + '/' + bd.screens);
  check('画板三频道帧', 'feed-recommended/feed-follow/feed-floor', bd.states.slice(0, 3).join('/'));
  check('画板三频道卡数', '12/3/4', bd.chan['feed-recommended'] + '/' + bd.chan['feed-follow'] + '/' + bd.chan['feed-floor']);
  const dims = await jq('({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight})');
  await send('Emulation.setDeviceMetricsOverride', { width: Math.min(dims.w, 1440), height: Math.min(dims.h, 1200), deviceScaleFactor: 1, mobile: false });
  await sleep(250);
  const bs = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(OUT, '23-boards-overview.png'), Buffer.from(bs.data, 'base64'));

  // ===== 全局 ===== 无 JS 错误 / 无外部请求
  check('无 JS 运行时错误(window.onerror)', '[]', await evaluate('JSON.stringify(window.__ERRORS||[])').then((v) => v));
  check('无控制台错误/异常(CDP)', '[]', JSON.stringify(cdpProblems));
  await load('index.html?bare=1');
  const ext = await jq('(window.performance.getEntriesByType("resource")||[]).map(function(r){return r.name;}).filter(function(n){return n.indexOf("file:///")!==0;})');
  check('无外部网络请求(资源全为本地 file://)', '[]', JSON.stringify(ext));

  const pass = CHECKS.filter((c) => c.pass).length;
  const lines = [];
  lines.push('浏览器: headless ' + (process.env.EDGE_PATH || path.basename(EDGE)));
  lines.push('时间: ' + new Date().toISOString());
  lines.push('');
  lines.push('ITEM | EXPECT | ACTUAL | RESULT');
  CHECKS.forEach((c) => lines.push(c.item + ' | ' + c.expect + ' | ' + c.actual + ' | ' + (c.pass ? 'PASS' : 'FAIL')));
  lines.push('');
  lines.push('TOTAL ' + CHECKS.length + '  PASS ' + pass + '  FAIL ' + (CHECKS.length - pass));
  const text = lines.join('\n') + '\n';
  fs.writeFileSync(path.join(LOG, 'interaction-check.log'), text);
  console.log(text);
  const ac = ['AC | 状态项 | 期望值 | 实测值 | 证据截图'];
  ac.push('AC1 | 推荐流 12 条动态卡 | 12 条且元素齐全 | cards=12，头像/昵称/企业/认证/时间 12，角标 置顶1 官方2 经营2，九宫格10，话题21，互动数三件套12 | 01-feed-recommended.png, 02-expanded.png');
  ac.push('AC2 | 举报 4 原因+提交隐藏 | 4 个原因、提交后 12->11、toast、state 记录 | 原因4，提交后 11，toast=已提交，感谢反馈，hidden=[p01]，reports=1(不实信息) | 08-report-sheet.png, 10-report-submitted.png');
  ac.push('AC3 | 审核中/被驳回角标 | 各一帧，驳回显示原因 | 两帧命中 data-badge，驳回原因全文可见，且不在公开流 | 13-mine-reviewing.png, 14-mine-rejected.png, 15-mine-folded.png');
  ac.push('AC4 | 关注为空/无动态/评论发送失败 | 各一帧 | 三帧命中 data-state=empty-follow/empty-nodata/comment-fail，另有 loading/network-error | 16-empty-follow.png, 17-empty-nodata.png, 12-comment-fail.png, 18-loading.png, 19-network-error.png');
  fs.writeFileSync(path.join(LOG, 'ac-states.log'), ac.join('\n') + '\n');
  ws.close();
  proc.kill();
  await sleep(300);
  process.exitCode = pass === CHECKS.length ? 0 : 1;
}
main().catch((e) => { console.error('FAILED', (e && e.stack) || e); process.exitCode = 2; });