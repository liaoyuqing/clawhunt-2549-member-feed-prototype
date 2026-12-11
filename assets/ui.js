/* 会员动态原型 · 渲染层（纯函数，无网络请求；图标全部内联 SVG） */
(function (w) {
  'use strict';

  var ICON = {
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 20s-7.2-4.4-7.2-9.3A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.2 3.1C19.2 15.6 12 20 12 20z"/></svg>',
    heartFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 20s-7.2-4.4-7.2-9.3A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.2 3.1C19.2 15.6 12 20 12 20z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M20 12.4c0 3.6-3.6 6.5-8 6.5-.9 0-1.8-.1-2.6-.3L5 20.2l1.2-3.2C4.9 15.8 4 14.2 4 12.4c0-3.6 3.6-6.5 8-6.5s8 2.9 8 6.5z"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l6 5-6 5V9.8C9.4 9.8 6.4 12 4.6 15.6 4.9 9.4 8.7 6.6 14 6.5V5z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5.5v13M5.5 12h13"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2.6l7 2.5v6.1c0 4.4-2.9 8.1-7 10.2-4.1-2.1-7-5.8-7-10.2V5.1l7-2.5zm3.3 6.3l-4.6 4.6-2.1-2.1-1.2 1.2 3.3 3.3 5.8-5.8-1.2-1.2z"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5l-7 7 7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    image: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2.2"/><circle cx="9" cy="10.6" r="1.5"/><path d="M4.4 17l4.6-4.2 3.6 3.2 2.8-2.4 4.3 3.6"/></svg>',
    hash: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9.4 4.5L7.8 19.5M16.2 4.5L14.6 19.5M4.6 9h14.8M4 15h14.8"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8.4" r="3.6"/><path d="M4.8 20c.6-3.6 3.6-5.6 7.2-5.6s6.6 2 7.2 5.6"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 10.6L12 4l8 6.6V20H4z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.5 5.5 1.5 5.5H5s1.5-1.5 1.5-5.5z"/><path d="M10 18.4a2.2 2.2 0 0 0 4 0"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="4" width="7" height="7" rx="1.4"/><rect x="13" y="4" width="7" height="7" rx="1.4"/><rect x="4" y="13" width="7" height="7" rx="1.4"/><rect x="13" y="13" width="7" height="7" rx="1.4"/></svg>',
    feed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="4" y="4.5" width="16" height="15" rx="2.4"/><path d="M7.5 9h9M7.5 12.5h9M7.5 16h5"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.8 4.6v4h-4"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    flag: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M6 4v16M6 5h11l-1.8 3.6L17 12H6"/></svg>',
    warn: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4.5l8.2 14.2H3.8L12 4.5z"/><path d="M12 10v4.2M12 16.6v.4"/></svg>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function hash(s) {
    var h = 2166136261, i;
    var str = String(s);
    for (i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 15;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  }
  function avatarBg(hue) {
    return 'background:linear-gradient(145deg, hsl(' + hue + ',58%,66%), hsl(' + ((hue + 34) % 360) + ',54%,48%))';
  }
  function avatar(name, hue, cls) {
    return '<span class="avatar ' + (cls || '') + '" style="' + avatarBg(hue) + '">' +
      '<span class="initial">' + esc(String(name).slice(0, 1)) + '</span></span>';
  }
  /* 虚构示意配图：纯 CSS 渐变（无图片文件、无外部请求），按 seed 生成不同的色相与光斑，避免九宫格看起来是同一张图 */
  function tileStyle(seed) {
    var h = hash(seed);
    var a = h % 360;
    var b = (a + 46 + (h >>> 8) % 86) % 360;
    var c = (a + 190 + (h >>> 16) % 70) % 360;
    var light = 62 + (h >>> 4) % 16;
    var px = 20 + (h >>> 11) % 60;
    var py = 18 + (h >>> 17) % 64;
    var layers = [
      'radial-gradient(circle at ' + px + '% ' + py + '%, hsla(' + c + ',70%,88%,.92) 0%, hsla(' + c + ',70%,80%,0) 54%)',
      'radial-gradient(ellipse 110% 90% at ' + (100 - px) + '% ' + (100 - py) + '%, hsla(' + b + ',52%,24%,.36) 0%, hsla(' + b + ',52%,24%,0) 62%)',
      'linear-gradient(' + (110 + (h >>> 6) % 70) + 'deg, hsl(' + a + ',44%,' + light + '%), hsl(' + b + ',38%,' + (light - 16) + '%))'
    ];
    return 'background-image:' + layers.join(',');
  }
  function grid(n, seed) {
    if (!n) { return ''; }
    var cls = n === 1 ? 'n1' : n === 2 ? 'n2' : n === 4 ? 'n4' : 'n3';
    var cells = '', i;
    var count = Math.min(n, 9);
    for (i = 0; i < count; i++) {
      cells += '<div class="tile" data-img="' + i + '" style="' + tileStyle(seed + '-' + i) + '"></div>';
    }
    return '<div class="grid ' + cls + '" data-count="' + count + '">' + cells + '</div>';
  }
  function badges(p) {
    var out = '';
    if (p.pinned) { out += '<span class="badge pinned">置顶</span>'; }
    if (p.official) { out += '<span class="badge official">官方</span>'; }
    if (p.biz) { out += '<span class="badge biz">经营</span>'; }
    if (p.status === 'reviewing') { out += '<span class="badge reviewing" data-badge="reviewing">审核中</span>'; }
    if (p.status === 'rejected') { out += '<span class="badge rejected" data-badge="rejected">被驳回</span>'; }
    if (p.status === 'folded') { out += '<span class="badge folded" data-badge="folded">已折叠</span>'; }
    return out;
  }
  function notice(p) {
    if (p.status === 'reviewing') {
      return '<div class="notice review" data-notice="reviewing"><b>审核中：</b>动态审核通过后才对其他会员可见，当前仅你可见。</div>';
    }
    if (p.status === 'rejected') {
      return '<div class="notice reject" data-notice="rejected"><b>驳回原因：</b>' + esc(p.reason) +
        '<span class="act" data-act="resubmit">去修改</span></div>';
    }
    if (p.status === 'folded') {
      return '<div class="notice fold" data-notice="folded"><b>折叠原因：</b>' + esc(p.reason) +
        '<span class="act" data-act="resubmit">去修改</span></div>';
    }
    return '';
  }
  function commentBox(p) {
    if (!p.preview || !p.preview.length) { return ''; }
    var rows = '';
    p.preview.slice(0, 3).forEach(function (c) {
      rows += '<div class="cmt"><b>' + esc(c.name) + '：</b>' + esc(c.text) +
        (c.reply ? '<div class="cmt-sub"><b>' + esc(c.reply.name) + ' 回复：</b>' + esc(c.reply.text) + '</div>' : '') +
        '</div>';
    });
    return '<div class="cbox">' + rows +
      '<button class="all" data-act="all-comments">查看全部评论（' + p.comments + '）' + ICON.arrow + '</button></div>';
  }
  function actions(p, st) {
    var liked = st && st.likes && st.likes[p.id];
    var likeNum = p.likes + (liked ? 1 : 0);
    return '<div class="actions">' +
      '<button class="act ' + (liked ? 'liked' : '') + '" data-act="like" data-id="' + p.id + '">' +
        (liked ? ICON.heartFill : ICON.heart) + '<span data-like-num="' + p.id + '">' + likeNum + '</span></button>' +
      '<div class="action-sep"></div>' +
      '<button class="act" data-act="comment" data-id="' + p.id + '">' + ICON.comment +
        '<span data-cmt-num="' + p.id + '">' + p.comments + '</span></button>' +
      '<div class="action-sep"></div>' +
      '<button class="act" data-act="share" data-id="' + p.id + '">' + ICON.share + '<span>' + p.shares + '</span></button>' +
      '</div>';
  }
  function card(p, st) {
    st = st || {};
    var expanded = st.expanded && st.expanded[p.id];
    var clampCls = (p.long && !expanded) ? ' clamp' : '';
    var followed = !!(st.followed && st.followed.indexOf(p.company) >= 0);
    var followBtn = (!p.mine && st.followed && !followed)
      ? '<button class="mini-follow" data-act="follow" data-company="' + esc(p.company) + '">+ 关注</button>'
      : '';
    var h = '<article class="card" data-id="' + p.id + '" data-post="' + p.uid + '"' +
      (p.status ? ' data-status="' + p.status + '"' : '') + '>' +
      '<div class="card-head">' + avatar(p.name, p.hue) +
        '<div class="who">' +
          '<div class="line1"><span class="name">' + esc(p.name) + '</span>' +
            (p.verified ? '<span class="cert">' + ICON.shield + '认证</span>' : '') +
            badges(p) + '</div>' +
          '<div class="line2"><span class="company">' + esc(p.company) + '</span>' +
            '<span>·</span><span class="time">' + esc(p.time) + '</span>' + followBtn + '</div>' +
        '</div>' +
        '<div class="head-right"><button class="more-btn" data-act="more" data-id="' + p.id + '" aria-label="更多">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="#8a9099"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>' +
        '</button></div>' +
      '</div>' +
      '<div class="card-body' + clampCls + '" data-body="' + p.id + '">' + esc(p.text) + '</div>' +
      (p.long && !expanded ? '<div class="expand-row"><button class="expand-btn" data-act="expand" data-id="' + p.id + '">展开全文</button></div>' : '') +
      (p.long && expanded ? '<div class="expand-row"><button class="expand-btn" data-act="collapse" data-id="' + p.id + '">收起</button></div>' : '') +
      grid(p.images, p.id) +
      (p.topics && p.topics.length ? '<div class="topics">' + p.topics.map(function (t) {
        return '<span class="topic">#' + esc(t) + '</span>';
      }).join('') + '</div>' : '') +
      notice(p) + commentBox(p) + actions(p, st) + '</article>';
    return h;
  }

  /* ---------- 屏幕骨架 ---------- */
  function statusbar() {
    return '<div class="statusbar"><span class="time">9:41</span><span class="right">' +
      '<svg width="17" height="11" viewBox="0 0 17 11" fill="#111"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.6" y="5" width="3" height="6" rx="1"/><rect x="9.2" y="2.6" width="3" height="8.4" rx="1"/><rect x="13.8" y="0" width="3" height="11" rx="1"/></svg>' +
      '<svg width="16" height="11" viewBox="0 0 16 11" fill="#111"><path d="M8 10.4l2.4-2.8a3.4 3.4 0 0 0-4.8 0L8 10.4zm0-4.2c1.1 0 2.1.4 2.9 1.1l1.4-1.6A7 7 0 0 0 8 3.6a7 7 0 0 0-4.3 2.1l1.4 1.6A4.2 4.2 0 0 1 8 6.2zm0-3.9c2 0 3.9.7 5.3 2L14.7 2.6A9.3 9.3 0 0 0 8 0 9.3 9.3 0 0 0 1.3 2.6l1.4 1.7A7.6 7.6 0 0 1 8 2.3z"/></svg>' +
      '<svg width="25" height="12" viewBox="0 0 25 12"><rect x="0.5" y="0.5" width="20" height="11" rx="3" fill="none" stroke="#111" stroke-opacity=".38"/><rect x="2" y="2" width="15.5" height="8" rx="2" fill="#111"/><path d="M22.2 4v4a2.2 2.2 0 0 0 0-4z" fill="#111" fill-opacity=".5"/></svg>' +
      '</span></div>';
  }
  function navbar(cfg) {
    var back = cfg.view === 'mine'
      ? '<button class="back" data-act="back-home" aria-label="返回">' + ICON.back + '</button>'
      : '';
    var title = cfg.view === 'mine' ? '我的动态' : '会员动态';
    return '<div class="navbar">' + back + '<div class="title">' + title + '</div>' +
      '<div class="capsule" aria-label="小程序胶囊"><span class="dot3"><i></i><i></i><i></i></span>' +
      '<span class="sep"></span><span class="dot3"><span style="width:13px;height:13px;border:1.4px solid #1f2329;border-radius:50%;display:block"></span></span></div>' +
      '</div>';
  }
  function tabs(cfg) {
    if (cfg.view === 'mine') { return ''; }
    var t = cfg.tab || 'rec';
    function one(key, label) {
      return '<button class="tab' + (t === key ? ' active' : '') + '" data-tab="' + key + '">' + label + '</button>';
    }
    return '<div class="tabs">' + one('rec', '推荐') + one('follow', '关注') + one('floor', '本楼层') + '</div>';
  }
  function tabbar(cfg) {
    var onMine = cfg && cfg.view === 'mine';
    var items = [
      { k: 'home', n: '首页', i: ICON.home },
      { k: 'feed', n: '动态', i: ICON.feed, on: !onMine },
      { k: 'msg', n: '消息', i: ICON.bell },
      { k: 'me', n: '我的', i: ICON.user, on: onMine }
    ];
    return '<div class="tabbar">' + items.map(function (it) {
      return '<div class="ti' + (it.on ? ' on' : '') + '" data-nav="' + it.k + '">' + it.i + '<span>' + it.n + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- 状态视图 ---------- */
  function emptyFollow(st) {
    var svg = '<svg class="state-icon" viewBox="0 0 132 104" fill="none">' +
      '<ellipse cx="66" cy="88" rx="46" ry="7" fill="#e6eaf0"/>' +
      '<rect x="26" y="24" width="80" height="56" rx="10" fill="#fff" stroke="#dbe2ec" stroke-width="1.4"/>' +
      '<circle cx="46" cy="44" r="7.5" fill="#e8eef8" stroke="#c9d5e6" stroke-width="1.3"/>' +
      '<path d="M34 66c2-6 6.4-9 12-9s10 3 12 9" stroke="#c9d5e6" stroke-width="1.6" stroke-linecap="round"/>' +
      '<rect x="62" y="38" width="30" height="6" rx="3" fill="#e8eef8"/>' +
      '<rect x="62" y="50" width="22" height="6" rx="3" fill="#eff3f8"/>' +
      '<path d="M92 30l8-8 8 8" stroke="#a8c4ee" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="100" cy="40" r="3" fill="#d6e2f4"/></svg>';
    var list = '';
    (st.companies || []).forEach(function (c) {
      var followed = (st.followed || []).indexOf(c.name) >= 0;
      list += '<div class="reco" data-company="' + esc(c.name) + '">' +
        avatar(c.name, c.hue) +
        '<div class="info"><div class="n">' + esc(c.name) +
          (c.verified ? '<span class="cert">' + ICON.shield + '</span>' : '') + '</div>' +
          '<div class="d">' + esc(c.desc) + ' · ' + c.posts + ' 条动态</div></div>' +
        '<button class="follow-btn' + (followed ? ' on' : '') + '" data-act="follow" data-company="' + esc(c.name) + '">' +
        (followed ? '已关注' : '+ 关注') + '</button></div>';
    });
    return '<div class="state-wrap" data-state="empty-follow">' + svg +
      '<div class="state-title">关注的企业还没有动态</div>' +
      '<div class="state-desc">关注后，企业发布的新闻、招聘与活动会出现在这里</div>' +
      '<div class="reco-title"><b>推荐关注</b><span>同楼层活跃企业</span></div>' + list +
      '<button class="btn-primary" data-act="go-rec" style="width:100%;margin-top:10px">去推荐看看</button>' +
      '</div>';
  }
  function emptyNodata() {
    var svg = '<svg class="state-icon" viewBox="0 0 132 104" fill="none">' +
      '<ellipse cx="66" cy="88" rx="44" ry="7" fill="#e6eaf0"/>' +
      '<rect x="32" y="18" width="68" height="62" rx="10" fill="#fff" stroke="#dbe2ec" stroke-width="1.4"/>' +
      '<rect x="42" y="30" width="42" height="5.5" rx="2.75" fill="#e8eef8"/>' +
      '<rect x="42" y="42" width="34" height="5.5" rx="2.75" fill="#eff3f8"/>' +
      '<rect x="42" y="54" width="46" height="5.5" rx="2.75" fill="#eff3f8"/>' +
      '<circle cx="86" cy="66" r="14" fill="#f2f6fd" stroke="#cfdcf0" stroke-width="1.4"/>' +
      '<path d="M80 66h12M86 60v12" stroke="#b9cdea" stroke-width="2" stroke-linecap="round"/></svg>';
    return '<div class="state-wrap" data-state="empty-nodata">' + svg +
      '<div class="state-title">本楼层暂无动态</div>' +
      '<div class="state-desc">你所在的楼层还没有会员发布内容<br>可以去推荐频道看看，或发布一条动态</div>' +
      '<button class="btn-primary" data-act="go-rec">去推荐频道</button>' +
      '<button class="btn-ghost" data-act="refresh" style="margin-top:10px">' + ICON.refresh + '&nbsp;刷新看看</button>' +
      '</div>';
  }
  function loadingSkeleton() {
    var one = function () {
      var tiles = '', i;
      for (i = 0; i < 3; i++) { tiles += '<div class="sk-b sk-img"></div>'; }
      return '<div class="sk" data-skeleton="1">' +
        '<div class="sk-row"><div class="sk-b sk-avatar"></div>' +
        '<div style="flex:1"><div class="sk-b sk-line" style="width:38%;margin-top:0"></div>' +
        '<div class="sk-b sk-line" style="width:56%"></div></div></div>' +
        '<div class="sk-b sk-line" style="width:100%;margin-top:14px"></div>' +
        '<div class="sk-b sk-line" style="width:92%"></div>' +
        '<div class="sk-b sk-line" style="width:64%"></div>' +
        '<div class="sk-grid">' + tiles + '</div></div>';
    };
    return '<div data-state="loading">' +
      '<div style="padding:10px 12px 0;font-size:12px;color:#a2a8b2">正在加载最新动态…</div>' +
      one() + one() + one() + '</div>';
  }
  function networkError() {
    var svg = '<svg class="err-icon" viewBox="0 0 128 108" fill="none">' +
      '<ellipse cx="64" cy="92" rx="40" ry="6" fill="#e6eaf0"/>' +
      '<circle cx="64" cy="48" r="26" fill="#fff" stroke="#dbe2ec" stroke-width="1.5"/>' +
      '<path d="M64 36v16" stroke="#e37318" stroke-width="3.4" stroke-linecap="round"/>' +
      '<circle cx="64" cy="60" r="2.2" fill="#e37318"/>' +
      '<path d="M30 34l8 8M98 34l-8 8M22 62h10M96 62h10" stroke="#dbe2ec" stroke-width="2.4" stroke-linecap="round"/></svg>';
    return '<div class="state-wrap" data-state="network-error">' + svg +
      '<div class="state-title">网络开小差了</div>' +
      '<div class="state-desc">动态加载失败，请检查网络连接后重试<br>（原型为纯静态页面，此处为状态演示）</div>' +
      '<button class="btn-primary" data-act="retry">' + ICON.refresh + '&nbsp;重新加载</button>' +
      '</div>';
  }
  function mineView(st) {
    var list = (st.mine || []);
    var chips = [
      { k: 'all', n: '全部' }, { k: 'reviewing', n: '审核中' },
      { k: 'published', n: '已发布' }, { k: 'rejected', n: '被驳回' }, { k: 'folded', n: '已折叠' }
    ];
    var bar = '<div class="filter-bar">' + chips.map(function (c) {
      return '<button class="chip' + ((st.mineFilter || 'all') === c.k ? ' on' : '') + '" data-mine-filter="' + c.k + '">' +
        c.n + '</button>';
    }).join('') + '</div>';
    var rows = list.filter(function (p) {
      return (st.mineFilter || 'all') === 'all' || p.status === st.mineFilter;
    });
    var body = rows.length ? rows.map(function (p) { return card(p, st); }).join('')
      : '<div class="state-wrap" style="padding-top:60px"><div class="state-title">这里还没有动态</div>' +
        '<div class="state-desc">当前筛选条件下没有内容</div></div>';
    return bar + body;
  }

  /* ---------- 信息流 ---------- */
  function feedList(st) {
    var posts = st.posts || [];
    if (st.mode === 'loading') { return loadingSkeleton(); }
    if (st.mode === 'error') { return networkError(); }
    if (st.mode === 'empty-follow') { return emptyFollow(st); }
    if (st.mode === 'empty-nodata') { return emptyNodata(); }
    var head = '';
    if (st.tab === 'rec') {
      head = '<div class="filter-bar"><span class="chip on">全站</span><span class="chip">同行业</span>' +
        '<span class="chip">同楼层</span></div>';
    }
    var body = posts.length ? posts.map(function (p) { return card(p, st); }).join('')
      : '<div class="state-wrap" style="padding-top:80px"><div class="state-title">暂无动态</div>' +
        '<div class="state-desc">换个频道看看</div></div>';
    var more = '';
    if (st.mode === 'end') {
      more = '<div style="text-align:center;font-size:12px;color:#a2a8b2;padding:14px 0 6px">— 已经到底了 —</div>';
    } else if (posts.length) {
      more = '<button class="btn-ghost" style="display:flex;margin:10px auto 0" data-act="load-more">加载更多</button>';
    }
    return head + body + more;
  }

  /* ---------- 浮层 ---------- */
  function commentSheet(st) {
    var d = st.commentDraft || '';
    var fail = st.commentState === 'fail';
    var sending = st.commentState === 'sending';
    var p = st.commentPost;
    var list = '';
    if (p && p.preview && p.preview.length) {
      list = '<div class="cm-list">' + p.preview.map(function (c) {
        return '<div class="cm-item"><span class="cm-av">' + String(c.name).slice(0, 1) + '</span>' +
          '<div><b>' + esc(c.name) + '</b><p>' + esc(c.text) + '</p>' +
          (c.reply ? '<p class="cm-sub"><b>' + esc(c.reply.name) + ' 回复：</b>' + esc(c.reply.text) + '</p>' : '') +
          '</div></div>';
      }).join('') + '</div>' +
        '<div class="cm-list-foot">共 ' + p.comments + ' 条评论 · 仅展示最新 3 条</div>';
    }
    return '<div class="mask" data-mask="comment"><div class="sheet" data-sheet="comment">' +
      '<div class="grab"></div>' +
      '<div class="sheet-head"><span class="t">' + (p && p.preview && p.preview.length ? '全部评论' : '发表评论') + '</span>' +
        '<button class="x" data-act="close-sheet" aria-label="关闭">' + ICON.close + '</button></div>' +
      '<div class="sheet-sub">' + (p ? '动态来自 ' + esc(p.name) + ' · ' + esc(p.company) : '') + '</div>' +
      list +
      '<div class="cm-input-wrap"><textarea class="cm-input" id="cm-input" maxlength="200" ' +
        'placeholder="说点什么…（不超过 200 字）">' + esc(d) + '</textarea>' +
      '<div class="cm-meta"><span>200 字以内</span>' +
        (st.showSim ? '<button class="sim-btn' + (st.simCommentFail ? ' on' : '') + '" data-act="toggle-sim-fail">' +
          '模拟发送失败：' + (st.simCommentFail ? '开' : '关') + '</button>' : '') +
        '<span class="count' + (d.length >= 180 ? ' warn' : '') + '" id="cm-count">' + d.length + '/200</span></div></div>' +
      (fail ? '<div class="cm-error" data-error="comment-fail">' + ICON.warn +
        '<span>发送失败，请检查网络后重试</span><button class="retry" data-act="send-comment">重试</button></div>' : '') +
      '<div class="cm-actions"><span class="reply-hint">' + (sending ? '正在发送…' : '') + '</span>' +
        '<button class="btn-send' + (sending ? ' loading' : '') + '" data-act="send-comment"' +
        ((d.trim().length === 0 || sending) ? ' disabled' : '') + '>发送</button></div>' +
      '<div class="report-entry" data-act="open-report" role="button" tabindex="0">' + ICON.flag +
        '<span>发现内容不当？<b>举报该动态</b></span>' +
        '<span class="hint">企业号可举报</span></div>' +
      '</div></div>';
  }
  function reportSheet(st) {
    var reasons = [
      { k: 'ad', n: '广告营销', s: '硬广、导流、频繁刷屏' },
      { k: 'fake', n: '不实信息', s: '虚假陈述、伪造资质' },
      { k: 'right', n: '侵权', s: '抄袭、冒用他人内容' },
      { k: 'other', n: '其他', s: '其他不当内容' }
    ];
    var sel = st.reportSel;
    return '<div class="mask" data-mask="report"><div class="sheet" data-sheet="report">' +
      '<div class="grab"></div>' +
      '<div class="sheet-head"><span class="t">举报该动态</span>' +
        '<button class="x" data-act="close-sheet" aria-label="关闭">' + ICON.close + '</button></div>' +
      '<div class="sheet-sub">请选择举报原因，平台将在 24 小时内处理</div>' +
      '<div class="reasons">' + reasons.map(function (r, i) {
        return '<div class="reason' + (sel === i ? ' on' : '') + '" data-reason="' + i + '">' +
          '<span class="radio"></span><span>' + r.n + '</span>' +
          '<span class="sub">' + r.s + '</span></div>';
      }).join('') + '</div>' +
      '<div class="report-tip">举报仅对平台可见，被举报人不会收到你的信息。提交后该动态将从你的列表中移除。</div>' +
      '<div class="report-foot"><button class="btn-primary" data-act="submit-report"' +
        (sel === null || sel === undefined ? ' disabled' : '') + '>提交举报</button></div>' +
      '</div></div>';
  }
  function publishSheet(st) {
    var d = st.publishDraft || '';
    return '<div class="mask" data-mask="publish"><div class="sheet" data-sheet="publish">' +
      '<div class="grab"></div>' +
      '<div class="sheet-head"><span class="t">发布动态</span>' +
        '<button class="x" data-act="close-sheet" aria-label="关闭">' + ICON.close + '</button></div>' +
      '<div class="pub-row"><textarea class="pub-ta" id="pub-input" maxlength="500" ' +
        'placeholder="分享企业新闻、招聘、产品发布或活动回顾…">' + esc(d) + '</textarea></div>' +
      '<div class="pub-tools">' +
        '<div class="pub-tool on">' + ICON.image + '<span>图片 0/9</span></div>' +
        '<div class="pub-tool">' + ICON.hash + '<span>话题</span></div>' +
        '<div class="pub-tool">' + ICON.user + '<span>@会员</span></div>' +
      '</div>' +
      '<div class="pub-foot"><span class="left">发布后需经审核，通过后其他会员可见</span>' +
        '<button class="btn-send" data-act="publish">发布</button></div>' +
      '</div></div>';
  }
  function menu(st) {
    var p = st.menuFor;
    return '<div class="menu" data-menu="1" style="' + (st.menuPos || 'right:14px;top:150px') + '">' +
      (p && p.mine
        ? '<button class="danger" data-act="delete-post">删除动态</button>'
        : '<button data-act="not-interested">不感兴趣</button><button class="danger" data-act="open-report">举报</button>') +
      '</div>';
  }
  function toast(text) {
    return '<div class="toast-layer"><div class="toast" data-toast="1">' + esc(text) + '</div></div>';
  }
  function viewerHtml(st) {
    if (!st.viewer) { return ''; }
    var seed = st.viewer.seed, i = st.viewer.index, total = st.viewer.total;
    var dots = '';
    for (var k = 0; k < total; k++) { dots += '<span class="vdot' + (k === i ? ' on' : '') + '"></span>'; }
    return '<div class="viewer" data-viewer="1"><div class="vhead"><span>' + (i + 1) + ' / ' + total + '</span>' +
      '<button data-act="close-viewer" style="color:#fff">' + ICON.close + '</button></div>' +
      '<div class="vbody"><div class="vimg" style="' + tileStyle(seed + '-' + i) + '"></div></div>' +
      '<div class="vfoot">' + dots + '</div></div>';
  }

  /* ---------- 整屏 ---------- */
  function screen(st) {
    var inner = st.view === 'mine' ? mineView(st) : feedList(st);
    var layers = '';
    if (st.sheet === 'comment') { layers += commentSheet(st); }
    if (st.sheet === 'report') { layers += reportSheet(st); }
    if (st.sheet === 'publish') { layers += publishSheet(st); }
    if (st.menuFor) { layers += menu(st); }
    layers += viewerHtml(st);
    if (st.toast) { layers += toast(st.toast); }
    return '<div class="statusbar-wrap">' + statusbar() + '</div>' + navbar(st) + tabs(st) +
      '<div class="scroll" id="scroll">' + inner + '</div>' +
      (st.view === 'mine' ? '' : '<button class="fab" data-act="open-publish" aria-label="发布动态">' + ICON.plus + '</button>') +
      tabbar(st) + '<div class="home-bar"></div>' + layers;
  }

  w.UI = {
    ICON: ICON, esc: esc, card: card, screen: screen, statusbar: statusbar,
    navbar: navbar, tabs: tabs, tabbar: tabbar, feedList: feedList, mineView: mineView,
    loadingSkeleton: loadingSkeleton, networkError: networkError,
    emptyFollow: emptyFollow, emptyNodata: emptyNodata,
    commentSheet: commentSheet, reportSheet: reportSheet, publishSheet: publishSheet, toast: toast
  };
})(window);
