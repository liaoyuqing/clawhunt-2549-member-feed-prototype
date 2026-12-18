// 录屏脚本（AC2 举报流程）：headless Edge + CDP 真实鼠标事件操作 index.html?bare=1，
// 用 Page.captureScreenshot 实时抓取真实渲染帧（JPEG 750x1624），由 ffmpeg 按帧时间戳编码为 H.264 MP4。
// 用法: node scripts/record-report-flow.mjs [--out docs/screens/report-flow.mp4] [--log docs/checks/report-flow.log]
// 依赖: Node 22+（内置 fetch/WebSocket）、Edge（默认 Windows 安装路径，可用 EDGE_PATH 指定）、ffmpeg/ffprobe（默认取 PATH，可用 FFMPEG_PATH/FFPROBE_PATH 指定）
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
function must(cond, msg) { if (!cond) throw new Error('录屏断言失败: ' + msg); }
const OUT = path.resolve(ROOT, arg('out', 'docs/screens/report-flow.mp4'));
const LOG = path.resolve(ROOT, arg('log', 'docs/checks/report-flow.log'));
const FRAMES = fs.mkdtempSync(path.join(os.tmpdir(), 'feed2549-record-'));
const REL = path.relative(ROOT, OUT).replace(/\\/g, '/');

let ws;
let childProc = null;
let seq = 0;
const pending = new Map();
const cdpErrors = [];
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 300));
  return r.result.value;
}
async function jq(expr) { return JSON.parse(await evaluate('JSON.stringify(' + expr + ')')); }

async function pointOf(sel) {
  return await jq('(function(){var el=document.querySelector(' + JSON.stringify(sel) + ');if(!el)return null;var r=el.getBoundingClientRect();var x=r.x+r.width/2,y=r.y+r.height/2;var hit=document.elementFromPoint(x,y);return {x:x,y:y,w:r.width,h:r.height,hit:!!(hit&&(hit===el||el.contains(hit)))};})()');
}
async function clickSel(sel) {
  capturePaused = true;
  while (captureInFlight) await sleep(5);
  const p = await pointOf(sel);
  must(p, '找不到可点击元素 ' + sel);
  must(p.hit, '元素命中测试未通过 ' + sel);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
  await sleep(70);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', buttons: 1, clickCount: 1 });
  await sleep(80);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(140);
  capturePaused = false;
}

let capturePaused = false;
let captureInFlight = false;
let T0 = 0;
const elapsed = () => (Date.now() - T0) / 1000;
async function until(sec) {
  const d = T0 + sec * 1000 - Date.now();
  if (d > 0) await sleep(d);
}

function fmtLocal(d) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(d);
}
function fmtBytes(n) { return n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB'; }

async function main() {
  must(fs.existsSync(EDGE), '浏览器不存在: ' + EDGE);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.mkdirSync(path.dirname(LOG), { recursive: true });
  const runStarted = new Date();
  const PORT = 9700 + Math.floor(Math.random() * 200);
  const PROFILE = path.join(os.tmpdir(), 'edge-2549-record-' + Date.now());
  const proc = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--window-size=375,812', 'about:blank'], { stdio: 'ignore' });
  childProc = proc;
  let target = null;
  for (let i = 0; i < 100 && !target; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
      target = list.find((t) => t.type === 'page');
    } catch (e) { /* 尚未就绪 */ }
    if (!target) await sleep(250);
  }
  must(target, '无法连接浏览器调试端口');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error))); else p.resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') cdpErrors.push('exception: ' + (msg.params.exceptionDetails.text || ''));
    else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') cdpErrors.push('log: ' + msg.params.entry.text);
    else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') cdpErrors.push('console.error');
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'try{localStorage.clear();}catch(e){}' });
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  const ver = await send('Browser.getVersion');
  await send('Page.navigate', { url: 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html?bare=1' });
  let ready = false;
  for (let i = 0; i < 80 && !ready; i++) {
    await sleep(100);
    try { ready = (await evaluate('document.readyState === "complete" && document.body && document.body.getAttribute("data-ready") === "1"')) === true; } catch (e) { ready = false; }
  }
  must(ready, '页面未完成渲染');
  await sleep(700);

  const layout = await jq('(function(){var r=document.querySelector(".screen").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,dpr:window.devicePixelRatio,vw:innerWidth,vh:innerHeight,cards:document.querySelectorAll(".card").length};})()');
  must(layout.x === 0 && layout.y === 0 && layout.w === 375 && layout.h === 812, '画面区域不是 375x812: ' + JSON.stringify(layout));
  must(layout.dpr === 2 && layout.cards === 12, '初始态不符合 12 条动态/2x: ' + JSON.stringify(layout));

  const marks = [];
  function mark(name, detail) { marks.push({ t: Number(elapsed().toFixed(2)), name, detail }); }
  await evaluate('window.__recClicks=[];document.addEventListener("click",function(e){var a=e.target&&e.target.closest?e.target.closest("[data-act]"):null;var r=e.target&&e.target.closest?e.target.closest("[data-reason]"):null;window.__recClicks.push({act:a?a.getAttribute("data-act"):null,reason:r?r.getAttribute("data-reason"):null,target:e.target.tagName+"."+(e.target.className||""),x:e.clientX,y:e.clientY,sheet:window.__APP.state.sheet,postId:window.__APP.state.reportPostId});},true)');

  // ===== 实时抓帧 =====
  let capturing = true;
  let captureErr = null;
  let firstResolve;
  const firstFrame = new Promise((r) => { firstResolve = r; });
  const frames = [];
  T0 = Date.now();
  const captureTask = (async () => {
    while (capturing) {
      if (capturePaused) { await sleep(8); continue; }
      captureInFlight = true;
      const a = Date.now();
      try {
        const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95, fromSurface: true });
        const b = Date.now();
        const file = 'frame-' + String(frames.length + 1).padStart(4, '0') + '.jpg';
        fs.writeFileSync(path.join(FRAMES, file), Buffer.from(r.data, 'base64'));
        frames.push({ file, t: (((a + b) / 2) - T0) / 1000 });
        if (frames.length === 1) firstResolve();
      } catch (e) { captureErr = e; firstResolve(); }
      captureInFlight = false;
      if (captureErr) break;
      await sleep(6);
    }
  })();
  await firstFrame;
  must(!captureErr, '抓帧失败: ' + (captureErr && captureErr.message));

  // 0.0-2.1s 初始推荐流：第 1 张卡片为 p01 沈知远 / 星野云图科技
  const s0 = await jq('({cards:document.querySelectorAll(".card").length,first:document.querySelector(".card").getAttribute("data-id"),name:document.querySelector(".card .who .name").textContent})');
  must(s0.cards === 12 && s0.first === 'p01', '初始首卡不是 p01/12 条: ' + JSON.stringify(s0));
  mark('初始推荐流', 'cards=12，首卡 p01=' + s0.name + ' / 星野云图科技');
  await until(2.1);

  // 步骤 1：点卡片右上角「⋯」
  await clickSel('.card[data-id="p01"] [data-act="more"]');
  mark('点击第 1 张卡片右上角「⋯」', '真实鼠标事件命中 .card[data-id=p01] [data-act=more]');
  await sleep(620);
  const s1 = await jq('({menu:!!document.querySelector("[data-menu]"),options:[].map.call(document.querySelectorAll("[data-menu] button"),function(b){return b.textContent;}).join("/"),cards:document.querySelectorAll(".card").length,p01:!!document.querySelector(".card[data-id=p01]")})');
  must(s1.menu && s1.options === '不感兴趣/举报' && s1.cards === 12, '菜单态不符: ' + JSON.stringify(s1));
  mark('卡片菜单已展开', 'menu=true，选项=' + s1.options + '，cards=' + s1.cards);

  // 步骤 2：点「举报」→ 举报弹层与 4 个原因
  await until(3.5);
  await clickSel('[data-menu] [data-act="open-report"]');
  mark('点击菜单里的「举报」', '命中 [data-menu] [data-act=open-report]');
  await sleep(750);
  const s2 = await jq('({open:!!document.querySelector("[data-sheet=report]"),title:(document.querySelector("[data-sheet=report] .t")||{}).textContent,n:document.querySelectorAll(".reason").length,reasons:[].map.call(document.querySelectorAll(".reason"),function(r){return r.textContent.replace(/\\s+/g," ").trim();}),disabled:document.querySelector("[data-act=submit-report]").disabled})');
  must(s2.open && s2.n === 4 && s2.disabled === true, '举报弹层不符: ' + JSON.stringify(s2));
  mark('举报弹层打开：4 个原因全部可见，未选中不可提交', '标题=' + s2.title + '；4 项=' + s2.reasons.join(' / ') + '；提交按钮禁用=' + s2.disabled);

  // 4 个原因停留约 2.4s 供阅读（3.5s → 6.0s）
  await until(6.0);
  // 步骤 3：选择「不实信息」
  await clickSel('[data-reason="1"]');
  mark('点击原因「不实信息」', '命中 [data-reason=1]');
  await sleep(560);
  const s3 = await jq('({onN:document.querySelectorAll(".reason.on").length,on:(document.querySelector(".reason.on")||{}).textContent,disabled:document.querySelector("[data-act=submit-report]").disabled})');
  must(s3.onN === 1 && s3.on && s3.on.indexOf('不实信息') >= 0 && s3.disabled === false, '选中态不符: ' + JSON.stringify(s3));
  mark('原因已选中，提交按钮可点', '选中=' + s3.on + '；提交按钮禁用=' + s3.disabled);
  await until(7.9);

  // 步骤 4：提交举报 → toast + 该动态从列表隐藏
  await clickSel('[data-act="submit-report"]');
  mark('点击「提交举报」', '命中 [data-act=submit-report]');
  await sleep(480);
  const s4 = await jq('({sheetOpen:!!document.querySelector("[data-sheet=report]"),cards:document.querySelectorAll(".card").length,toast:(document.querySelector("[data-toast]")||{}).textContent||"",p01:!!document.querySelector(".card[data-id=p01]"),firstId:(document.querySelector(".card")||{getAttribute:function(){return "";}}).getAttribute("data-id"),firstName:(document.querySelector(".card .who .name")||{}).textContent,hidden:window.__APP.state.hidden.slice(),reports:window.__APP.state.reports.length,reason:(window.__APP.state.reports[0]||{}).reason,dbg:{postId:window.__APP.state.reportPostId,sel:window.__APP.state.reportSel,sheet:window.__APP.state.sheet,clicks:window.__recClicks}})');
  must(s4.sheetOpen === false && s4.cards === 11 && s4.toast === '已提交，感谢反馈' && s4.p01 === false && s4.firstId === 'p02', '提交态不符: ' + JSON.stringify(s4));
  must(s4.hidden.join(',') === 'p01' && s4.reports === 1 && s4.reason === '不实信息', '举报记录不符: ' + JSON.stringify(s4));
  mark('提交成功：提示「已提交，感谢反馈」，p01 从列表隐藏', 'cards 12→' + s4.cards + '；toast=' + s4.toast + '；p01 仍在列表=' + s4.p01 + '；首卡变为 ' + s4.firstId + '=' + s4.firstName + '；hidden=' + JSON.stringify(s4.hidden) + '；reports=' + s4.reports + '（' + s4.reason + '）');

  // 等 toast 自动消失（showToast 1900ms），记录消失后列表仍为 11 条
  let goneAt = null;
  for (let i = 0; i < 45; i++) {
    const has = await evaluate('!!document.querySelector("[data-toast]")');
    if (!has) { goneAt = elapsed(); break; }
    await sleep(70);
  }
  must(goneAt !== null, 'toast 未在预期时间内消失');
  await sleep(260);
  const s5 = await jq('({cards:document.querySelectorAll(".card").length,toast:!!document.querySelector("[data-toast]"),p01:!!document.querySelector(".card[data-id=p01]"),firstId:(document.querySelector(".card")||{getAttribute:function(){return "";}}).getAttribute("data-id"),firstName:(document.querySelector(".card .who .name")||{}).textContent,hidden:window.__APP.state.hidden.slice()})');
  must(s5.cards === 11 && s5.toast === false && s5.p01 === false && s5.firstId === 'p02', '提示消失后的列表不符: ' + JSON.stringify(s5));
  mark('提示消失后（列表保持 11 条）', 'cards=' + s5.cards + '；p01 仍在列表=' + s5.p01 + '；首卡 ' + s5.firstId + '=' + s5.firstName + '；hidden=' + JSON.stringify(s5.hidden));

  // 末尾停留展示移除后的列表
  await until(Math.max(elapsed() + 1.4, 11.6));
  const endState = await jq('({cards:document.querySelectorAll(".card").length,p01:!!document.querySelector(".card[data-id=p01]"),firstId:(document.querySelector(".card")||{getAttribute:function(){return "";}}).getAttribute("data-id"),firstName:(document.querySelector(".card .who .name")||{}).textContent,hidden:window.__APP.state.hidden.slice(),reports:window.__APP.state.reports.length})');
  const total = elapsed();
  capturing = false;
  await captureTask;
  must(!captureErr, '抓帧中断: ' + (captureErr && captureErr.message));
  must(cdpErrors.length === 0, '页面出现运行时错误: ' + JSON.stringify(cdpErrors));
  must(frames.length >= 20 && total >= 8, '帧数/时长不足: frames=' + frames.length + ' total=' + total);

  ws.close();
  proc.kill();
  await sleep(300);

  // ===== 按真实抓帧时间戳交给 ffmpeg 编码 =====
  const listFile = path.join(FRAMES, 'frames.ffconcat');
  const list = ['ffconcat version 1.0'];
  for (let i = 0; i < frames.length; i++) {
    const t = frames[i].t;
    const next = i + 1 < frames.length ? frames[i + 1].t : total;
    list.push("file '" + frames[i].file + "'");
    list.push('duration ' + Math.max(0.02, next - t).toFixed(4));
  }
  list.push("file '" + frames[frames.length - 1].file + "'");
  fs.writeFileSync(listFile, list.join('\n') + '\n');
  const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
    '-vf', 'fps=30,scale=in_range=full:out_range=limited,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-profile:v', 'high',
    '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-movflags', '+faststart', '-an', OUT];
  const enc = spawnSync(FFMPEG, ffArgs, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  must(!enc.error && enc.status === 0, 'ffmpeg 编码失败: ' + (enc.error ? enc.error.message : enc.stderr));
  const stat = fs.statSync(OUT);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(OUT)).digest('hex');
  const pr = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries',
    'stream=codec_name,profile,width,height,pix_fmt,avg_frame_rate,duration,nb_read_frames:format=duration,size,bit_rate,format_name', '-of', 'json', OUT], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  must(!pr.error && pr.status === 0, 'ffprobe 失败: ' + (pr.error ? pr.error.message : pr.stderr));
  const probe = JSON.parse(pr.stdout);
  const st = (probe.streams || [])[0] || {};
  const fm = probe.format || {};
  const dur = Number(fm.duration);
  must(st.codec_name === 'h264' && st.width === 750 && st.height === 1624 && st.pix_fmt === 'yuv420p', '成片参数不符: ' + JSON.stringify(st));
  must(dur >= 8, '成片时长不足 8 秒: ' + dur);
  must(/^30\/1$/.test(st.avg_frame_rate || ''), '成片帧率不是 30: ' + st.avg_frame_rate);

  const L = [];
  L.push('# 2549 录屏证据日志 — AC2 举报流程（' + path.basename(OUT) + '）');
  L.push('');
  L.push('- 录屏文件: ' + REL);
  L.push('- 文件大小: ' + stat.size + ' 字节（' + fmtBytes(stat.size) + '）');
  L.push('- 时长: ' + dur.toFixed(3) + ' 秒（ffprobe format.duration）');
  L.push('- 视频流: ' + st.codec_name + ' / ' + st.profile + '，' + st.width + '×' + st.height + '，' + st.pix_fmt + '，' + st.avg_frame_rate + ' fps，解码帧数 ' + st.nb_read_frames);
  L.push('- SHA-256: ' + sha);
  L.push('- 录制时间: ' + fmtLocal(runStarted) + '（Asia/Shanghai）/ ' + runStarted.toISOString() + '（UTC）');
  L.push('- 浏览器: Microsoft Edge ' + (ver.product || '') + ' headless（' + ver.userAgent + '）');
  L.push('- 页面: index.html?bare=1，视口 375×812 CSS 像素、2x 像素密度（成片 750×1624）；全新临时 profile，读取前清空 localStorage');
  L.push('- 输入: CDP Input.dispatchMouseEvent（mouseMoved → mousePressed → mouseReleased，命中元素中心点，elementFromPoint 校验通过），未调用元素的 JS click()');
  L.push('- 录帧: CDP Page.captureScreenshot 实时逐帧抓取（JPEG 质量 95，真实渲染帧，正常连续抓帧约 0.1 秒/帧），共 ' + frames.length + ' 帧，覆盖 ' + total.toFixed(2) + ' 秒；非静态截图拼接、无事后修图');
  L.push('- 抓帧节奏: 每次派发鼠标事件前先等待在途抓帧结束并暂停抓帧，点击后恢复连续抓帧（每次暂停约 0.3 秒，避免截图编码与输入事件互相干扰）；成片按帧时间戳编码为 30 fps，停顿处重复补帧');
  L.push('- 编码: ffmpeg libx264，preset slow，crf 22，30 fps 恒定帧率，JPEG 全范围转限幅 yuv420p，faststart，无音轨');
  L.push('- 复现: node scripts/record-report-flow.mjs（依赖 Edge、ffmpeg、ffprobe；可用 EDGE_PATH / FFMPEG_PATH / FFPROBE_PATH 指定路径）');
  L.push('');
  L.push('## 步骤与时间戳（相对录屏起点，秒）');
  L.push('');
  L.push('| 时间 | 操作 / 状态 | DOM 实测 |');
  L.push('| --- | --- | --- |');
  for (const m of marks) L.push('| ' + m.t.toFixed(2) + ' | ' + m.name.replace(/\|/g, '\\|') + ' | ' + m.detail.replace(/\|/g, '\\|') + ' |');
  L.push('');
  L.push('## 关键断言（录制脚本实时读取页面 DOM / window.__APP.state）');
  L.push('');
  L.push('- 初始推荐流动态卡片 12 条，首卡 p01 沈知远 / 星野云图科技；');
  L.push('- 点「⋯」后菜单展开，选项 不感兴趣 / 举报；点「举报」后 data-sheet=report 出现，.reason 数量 4，文案 广告营销 / 不实信息 / 侵权 / 其他，未选中时提交按钮 disabled=true；');
  L.push('- 点选「不实信息」后 .reason.on 仅 1 项且为不实信息，提交按钮 disabled=false；');
  L.push('- 点「提交举报」后：data-sheet=report 关闭，卡片 12→11，data-toast 文案「已提交，感谢反馈」，p01 卡片从 DOM 消失，首卡变为 p02 苏晚，window.__APP.state.hidden=["p01"]，reports 1 条（不实信息）；');
  L.push('- toast 自动消失后卡片仍为 11 条、p01 仍不存在；末尾再次读取：' + JSON.stringify(endState));
  L.push('- 录制期间 CDP 运行时异常/控制台错误: ' + JSON.stringify(cdpErrors));
  L.push('');
  L.push('## ffprobe（成片实测）');
  L.push('');
  L.push('--- json');
  L.push(JSON.stringify(probe, null, 2));
  L.push('---');
  L.push('');
  L.push('RECORD OK：' + frames.length + ' 帧 / ' + total.toFixed(2) + ' 秒 / ' + fmtBytes(stat.size) + ' / ' + REL);
  L.push('');
  fs.writeFileSync(LOG, L.join('\n'));
  try { fs.rmSync(FRAMES, { recursive: true, force: true }); } catch (e) { /* 临时帧目录清理失败不影响成片 */ }
  console.log(L.join('\n'));
}

main().catch((e) => { console.error('RECORD FAILED', (e && e.stack) || e); try { childProc && childProc.kill(); } catch (x) { /* 忽略 */ } process.exit(1); });
