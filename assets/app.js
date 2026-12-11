/* 会员动态原型 · 交互控制（无网络请求；举报记录写入内存 state 与 localStorage） */
(function (w, d) {
  'use strict';
  var DATA = w.FEED_DATA, U = w.UI;
  var FLOOR3 = ['星野云图科技', '澜川智造', '拓野精密', '云汀医疗'];
  var STORE_KEY = 'clawhunt-2549-feed-state';

  w.__ERRORS = [];
  w.addEventListener('error', function (e) {
    w.__ERRORS.push(String((e && e.message) || 'error') + ' @' + ((e && e.filename) || '') + ':' + ((e && e.lineno) || 0));
  });
  w.addEventListener('unhandledrejection', function (e) {
    w.__ERRORS.push('unhandledrejection: ' + String(e && e.reason));
  });

  /* 举报/隐藏关系只保存在内存 state（原型无后端）；可选同步到 localStorage，浏览器策略禁止时静默跳过 */
  var saved = {};
  try { saved = JSON.parse(w.localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (err) { saved = {}; }

  var S = {
    view: 'feed',
    tab: 'rec',
    mode: null,
    expanded: {},
    likes: {},
    comments: {},
    followed: (DATA.followedCompanies || []).slice(),
    hidden: Array.isArray(saved.hidden) ? saved.hidden.slice() : [],
    reports: Array.isArray(saved.reports) ? saved.reports.slice() : [],
    mine: DATA.mine.slice(),
    mineFilter: 'all',
    posts: DATA.posts.slice(),
    sheet: null,
    commentPostId: null,
    commentDraft: '',
    commentState: 'idle',
    simCommentFail: false,
    showSim: true,
    reportPostId: null,
    reportSel: null,
    menuFor: null,
    menuPos: '',
    publishDraft: '',
    viewer: null,
    toast: null,
    toastTimer: null,
    notInterested: []
  };

  function postById(id) {
    for (var i = 0; i < S.posts.length; i++) { if (S.posts[i].id === id) { return S.posts[i]; } }
    for (var j = 0; j < S.mine.length; j++) { if (S.mine[j].id === id) { return S.mine[j]; } }
    return null;
  }
  function withOverrides(p) {
    var o = {};
    for (var k in p) { if (Object.prototype.hasOwnProperty.call(p, k)) { o[k] = p[k]; } }
    if (S.comments[p.id]) { o.comments = p.comments + S.comments[p.id]; }
    return o;
  }
  function visiblePosts() {
    var rows = S.posts.filter(function (p) {
      if (S.hidden.indexOf(p.id) >= 0) { return false; }
      if (S.notInterested.indexOf(p.id) >= 0) { return false; }
      return true;
    });
    if (S.tab === 'follow') {
      rows = rows.filter(function (p) { return S.followed.indexOf(p.company) >= 0; });
    } else if (S.tab === 'floor') {
      rows = rows.filter(function (p) { return FLOOR3.indexOf(p.company) >= 0; });
    }
    return rows.map(withOverrides);
  }
  function viewState() {
    var st = {};
    for (var k in S) { if (Object.prototype.hasOwnProperty.call(S, k)) { st[k] = S[k]; } }
    st.posts = visiblePosts();
    st.hasMore = false;
    st.mine = S.mine.map(function (p) {
      var o = withOverrides(p);
      o.mine = true;
      return o;
    });
    st.companies = DATA.recommendCompanies;
    st.commentPost = S.commentPostId ? withOverrides(postById(S.commentPostId) || {}) : null;
    if (S.tab === 'follow' && !st.mode && S.followed.length === 0) { st.mode = 'empty-follow'; }
    if (S.tab === 'follow' && !st.mode && st.posts.length === 0) { st.mode = 'empty-follow'; }
    if (S.tab === 'floor' && !st.mode && st.posts.length === 0) { st.mode = 'empty-nodata'; }
    return st;
  }

  var root = null;
  function render() {
    if (!root) { return; }
    var scrollTop = 0;
    var old = root.querySelector('#scroll');
    if (old) { scrollTop = old.scrollTop; }
    root.innerHTML = U.screen(viewState());
    var ns = root.querySelector('#scroll');
    if (ns && scrollTop) { ns.scrollTop = scrollTop; }
    d.body.setAttribute('data-ready', '1');
    var errBox = d.getElementById('js-error-log');
    if (errBox) {
      errBox.textContent = w.__ERRORS.join(' | ');
      errBox.setAttribute('data-errors', String(w.__ERRORS.length));
    }
  }
  function patch(obj) {
    for (var k in obj) { if (Object.prototype.hasOwnProperty.call(obj, k)) { S[k] = obj[k]; } }
    render();
  }
  function persist() {
    try {
      w.localStorage.setItem(STORE_KEY, JSON.stringify({ hidden: S.hidden, reports: S.reports }));
    } catch (err) { /* file:// 下部分浏览器禁用 localStorage，忽略即可 */ }
  }
  function showToast(text, ms) {
    if (S.toastTimer) { clearTimeout(S.toastTimer); }
    S.toast = text;
    render();
    S.toastTimer = setTimeout(function () {
      S.toastTimer = null; S.toast = null; render();
    }, ms || 1900);
  }
  function openSheet(name, extra) {
    if (S.toastTimer) { clearTimeout(S.toastTimer); S.toastTimer = null; }
    var p = { sheet: name, menuFor: null, toast: null };
    for (var k in (extra || {})) { if (Object.prototype.hasOwnProperty.call(extra, k)) { p[k] = extra[k]; } }
    patch(p);
  }

  /* ---------------- 事件 ---------------- */
  function onClick(ev) {
    var el = ev.target;
    var mask = el.closest ? el.closest('.mask') : null;
    var actEl = el.closest ? el.closest('[data-act]') : null;
    var tabEl = el.closest ? el.closest('[data-tab]') : null;
    var reasonEl = el.closest ? el.closest('[data-reason]') : null;
    var followEl = el.closest ? el.closest('[data-act="follow"]') : null;
    var mineEl = el.closest ? el.closest('[data-mine-filter]') : null;
    var tileEl = el.closest ? el.closest('.tile') : null;
    var navEl = el.closest ? el.closest('[data-nav]') : null;

    if (mask && !actEl && !reasonEl && ev.target === mask) {
      patch({ sheet: null, commentState: 'idle' });
      return;
    }
    if (tileEl && !actEl) {
      var grid = tileEl.closest('.grid');
      var cardEl = tileEl.closest('.card');
      if (cardEl) {
        var pid = cardEl.getAttribute('data-id');
        patch({ viewer: { seed: pid, index: parseInt(tileEl.getAttribute('data-img'), 10), total: parseInt(grid.getAttribute('data-count'), 10) } });
      }
      return;
    }
    if (navEl) {
      var nav = navEl.getAttribute('data-nav');
      if (nav === 'me') { patch({ view: 'mine', sheet: null, mineFilter: 'all' }); }
      else if (nav === 'feed') { patch({ view: 'feed', sheet: null }); }
      else { showToast('原型未包含该入口'); }
      return;
    }
    if (mineEl) { patch({ mineFilter: mineEl.getAttribute('data-mine-filter') }); return; }
    if (tabEl) {
      var tab = tabEl.getAttribute('data-tab');
      if (tab === S.tab) { return; }
      patch({ tab: tab, mode: null, expanded: {}, sheet: null });
      return;
    }
    if (reasonEl) { patch({ reportSel: parseInt(reasonEl.getAttribute('data-reason'), 10) }); return; }
    if (followEl) {
      var comp = followEl.getAttribute('data-company');
      var i = S.followed.indexOf(comp);
      if (i >= 0) { S.followed.splice(i, 1); showToast('已取消关注 ' + comp); }
      else { S.followed.push(comp); showToast('已关注 ' + comp + '，动态会出现在关注频道'); }
      render();
      return;
    }
    if (!actEl) {
      if (S.menuFor) { patch({ menuFor: null }); }
      return;
    }
    var act = actEl.getAttribute('data-act');
    var id = actEl.getAttribute('data-id');

    switch (act) {
      case 'like':
        S.likes[id] = !S.likes[id];
        render();
        break;
      case 'expand':
        S.expanded[id] = true; render(); break;
      case 'collapse':
        S.expanded[id] = false; render(); break;
      case 'more':
        var rect = actEl.getBoundingClientRect();
        var rootRect = root.getBoundingClientRect();
        var menuPost = postById(id);
        if (menuPost) {
          menuPost.mine = S.mine.some(function (p) { return p.id === id; });
        }
        patch({
          menuFor: menuPost,
          menuPos: 'left:' + Math.round(rect.left - rootRect.left - 108) + 'px;top:' + Math.round(rect.bottom - rootRect.top + 4) + 'px'
        });
        break;
      case 'comment':
      case 'all-comments':
        var cid = id;
        if (!cid) { var cc = actEl.closest('.card'); cid = cc ? cc.getAttribute('data-id') : null; }
        openSheet('comment', { commentPostId: cid, commentDraft: '', commentState: 'idle' });
        break;
      case 'share':
        showToast('已复制动态链接（原型演示）'); break;
      case 'close-sheet':
        patch({ sheet: null, commentState: 'idle' }); break;
      case 'open-report':
        var cur = S.menuFor;
        openSheet('report', { reportPostId: cur ? cur.id : S.commentPostId, reportSel: null, menuFor: null });
        break;
      case 'not-interested':
        if (S.menuFor) { S.notInterested.push(S.menuFor.id); S.menuFor = null; showToast('已减少此类内容推荐'); }
        render();
        break;
      case 'delete-post':
        if (S.menuFor) {
          var delId = S.menuFor.id;
          S.mine = S.mine.filter(function (p) { return p.id !== delId; });
          S.menuFor = null;
          showToast('动态已删除');
        }
        render();
        break;
      case 'send-comment':
        sendComment(); break;
      case 'submit-report':
        submitReport(); break;
      case 'publish':
        publish(); break;
      case 'open-publish':
        openSheet('publish', {}); break;
      case 'open-mine':
        patch({ view: 'mine', sheet: null }); break;
      case 'back-home':
        patch({ view: 'feed', sheet: null }); break;
      case 'close-viewer':
        patch({ viewer: null }); break;
      case 'go-rec':
        patch({ tab: 'rec', mode: null }); break;
      case 'retry':
      case 'refresh':
        patch({ mode: 'loading' });
        setTimeout(function () { patch({ mode: null }); showToast('已刷新'); }, 700);
        break;
      case 'load-more':
        showToast('已经到底了，共 ' + visiblePosts().length + ' 条动态'); break;
      case 'toggle-sim-fail':
        S.simCommentFail = !S.simCommentFail; render(); break;
      case 'resubmit':
        showToast('已进入修改流程（原型演示）'); break;
      default:
        break;
    }
  }

  function sendComment() {
    if (!S.commentPostId) { return; }
    var text = String(S.commentDraft || '').trim();
    if (!text) { return; }
    if (S.simCommentFail) {
      patch({ commentState: 'fail' });
      return;
    }
    patch({ commentState: 'sending' });
    setTimeout(function () {
      var p = postById(S.commentPostId);
      if (p) {
        S.comments[p.id] = (S.comments[p.id] || 0) + 1;
        if (p.preview) {
          p.preview.push({ name: DATA.me.name, text: text });
          if (p.preview.length > 3) { p.preview.shift(); }
        }
      }
      S.commentDraft = '';
      S.commentPostId = null;
      patch({ sheet: null, commentState: 'idle' });
      showToast('评论已发送，评论数 +1');
    }, 520);
  }

  function submitReport() {
    if (S.reportSel === null || S.reportSel === undefined) { return; }
    var reasons = ['广告营销', '不实信息', '侵权', '其他'];
    var pid = S.reportPostId || S.commentPostId;
    if (pid) {
      S.hidden.push(pid);
      S.reports.push({ postId: pid, reason: reasons[S.reportSel], at: new Date().toISOString() });
      persist();
    }
    patch({ sheet: null, reportSel: null, reportPostId: null, commentPostId: null });
    showToast('已提交，感谢反馈');
  }

  function publish() {
    var text = String(S.publishDraft || '').trim();
    if (!text) { showToast('请先输入内容'); return; }
    var np = {
      id: 'pm' + Date.now(), uid: DATA.me.uid, name: DATA.me.name, hue: DATA.me.hue,
      company: DATA.me.company, verified: true, official: false, pinned: false, biz: false,
      time: '刚刚', images: 0, topics: ['会员分享'], status: 'reviewing',
      likes: 0, comments: 0, shares: 0, text: text, preview: [], reason: ''
    };
    S.mine.unshift(np);
    S.publishDraft = '';
    patch({ sheet: null });
    showToast('已提交审核，通过后其他会员可见');
  }

  function onInput(ev) {
    var t = ev.target;
    if (t.id === 'cm-input') {
      if (t.value.length > 200) { t.value = t.value.slice(0, 200); }
      S.commentDraft = t.value;
      var c = root.querySelector('#cm-count');
      if (c) {
        c.textContent = t.value.length + '/200';
        c.className = 'count' + (t.value.length >= 180 ? ' warn' : '');
      }
      var btn = root.querySelector('.btn-send');
      if (btn && S.commentState !== 'sending') {
        if (t.value.trim().length === 0) { btn.setAttribute('disabled', 'disabled'); }
        else { btn.removeAttribute('disabled'); }
      }
    } else if (t.id === 'pub-input') {
      S.publishDraft = t.value;
    }
  }

  /* ---------------- 启动 ---------------- */
  function applyPreset(preset) {
    if (!preset || preset === 'reset') {
      S.view = 'feed'; S.tab = 'rec'; S.mode = null; S.sheet = null; S.viewer = null;
      S.commentPostId = null; S.commentDraft = ''; S.commentState = 'idle';
      S.hidden = []; S.reports = []; S.notInterested = []; S.mine = DATA.mine.slice();
      S.followed = (DATA.followedCompanies || []).slice(); S.mineFilter = 'all';
      clearTimeout(S.toastTimer); S.toastTimer = null; S.toast = null;
      persist();
      return;
    }
    S.view = 'feed'; S.tab = 'rec'; S.mode = null; S.sheet = null; S.viewer = null;
    S.commentPostId = null; S.commentDraft = ''; S.commentState = 'idle'; S.mineFilter = 'all';
    S.expanded = {}; S.menuFor = null; S.notInterested = [];
    if (preset === 'empty-follow') { S.followed = []; S.tab = 'follow'; }
    if (preset === 'nodata') { S.tab = 'floor'; S.mode = 'empty-nodata'; }
    if (preset === 'loading') { S.mode = 'loading'; }
    if (preset === 'error') { S.mode = 'error'; }
    if (preset === 'comment-fail') {
      S.sheet = 'comment'; S.commentPostId = 'p01';
      S.commentDraft = '联调那两天我们也在现场，看板确实比之前的表清楚很多。';
      S.commentState = 'fail';
    }
    if (preset === 'comment') { S.sheet = 'comment'; S.commentPostId = 'p01'; }
    if (preset === 'report') { S.sheet = 'report'; S.reportPostId = 'p01'; S.reportSel = 0; }
    if (preset === 'publish') { S.sheet = 'publish'; }
    if (preset === 'mine-reviewing') { S.view = 'mine'; S.mineFilter = 'reviewing'; }
    if (preset === 'mine-rejected') { S.view = 'mine'; S.mineFilter = 'rejected'; }
    if (preset === 'mine-folded') { S.view = 'mine'; S.mineFilter = 'folded'; }
  }

  function boot() {
    root = d.getElementById('phone');
    var q = new URLSearchParams(w.location.search);
    if (q.get('bare') === '1') { d.body.classList.add('bare'); }
    var tab = q.get('tab');
    if (tab) { S.tab = tab; }
    applyPreset(q.get('state'));
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    render();
    w.__APP = {
      state: S,
      render: render,
      counts: function () {
        return {
          recommended: S.posts.length,
          visible: visiblePosts().length,
          hidden: S.hidden.length,
          reports: S.reports.length,
          commentsOnFirst: (S.comments['p01'] || 0),
          mineCount: S.mine.length
        };
      },
      toastText: function () { return S.toast; }
    };
    w.__DEMO = {
      go: function (name) { applyPreset(name); render(); },
      reset: function () { applyPreset('reset'); render(); }
    };
  }
  if (d.readyState === 'loading') { d.addEventListener('DOMContentLoaded', boot); }
  else { boot(); }
})(window, document);
