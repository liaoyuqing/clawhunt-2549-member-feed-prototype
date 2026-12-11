/* 画板墙 · 用同一套渲染函数输出静态帧（每帧 375×812，无交互、无网络） */
(function (w, d) {
  'use strict';
  var DATA = w.FEED_DATA, U = w.UI;
  var FLOOR3 = ['星野云图科技', '澜川智造', '拓野精密', '云汀医疗'];

  function base(patch) {
    var s = {
      view: 'feed', tab: 'rec', mode: null, expanded: {}, likes: {}, comments: {},
      followed: (DATA.followedCompanies || []).slice(),
      companies: DATA.recommendCompanies,
      mineFilter: 'all', sheet: null, commentDraft: '', commentState: 'idle',
      commentPost: null, reportSel: null, publishDraft: '', toast: null,
      mine: DATA.mine.map(function (p) {
        var o = {}; for (var k in p) { o[k] = p[k]; } o.mine = true; return o;
      }),
      posts: DATA.posts.slice()
    };
    for (var k in (patch || {})) { if (Object.prototype.hasOwnProperty.call(patch, k)) { s[k] = patch[k]; } }
    if (s.tab === 'follow') { s.posts = s.posts.filter(function (p) { return s.followed.indexOf(p.company) >= 0; }); }
    if (s.tab === 'floor') { s.posts = s.posts.filter(function (p) { return FLOOR3.indexOf(p.company) >= 0; }); }
    return s;
  }
  function without(ids, posts) {
    return (posts || DATA.posts).filter(function (p) { return ids.indexOf(p.id) < 0; });
  }

  var commentPost = DATA.posts[0];
  var frames = [
    {
      no: '01', name: '推荐信息流 · 首屏', ac: 'AC1 · AC4（12 条样例数据入口）',
      note: '顶部三联标签、官方/置顶/经营角标、6 行折叠+展开、九宫格、话题、互动数、评论区预览、右下角发布按钮。',
      st: base({})
    },
    {
      no: '02', name: '关注频道', ac: 'AC1',
      st: base({ tab: 'follow' }),
      note: '只出现已关注企业（澜川智造、拾光文化、南屿数科）的 3 条动态。'
    },
    {
      no: '03', name: '本楼层频道', ac: 'AC1',
      st: base({ tab: 'floor' }),
      note: '按同楼层过滤后的 4 条动态，验证频道切换不是静态贴图。'
    },
    {
      no: '04', name: '评论浮层（输入中）', ac: 'AC2 / 评论 ≤200 字',
      st: base({ sheet: 'comment', commentPost: commentPost, commentPostId: 'p01', commentDraft: '联调那两天我们也在现场，看板确实比之前的表清楚很多，质检环节后面也想接。' }),
      note: '右下角计数 38/200；底部为企业号举报入口，点「举报该动态」进入 05。'
    },
    {
      no: '05', name: '举报弹层（4 个原因）', ac: 'AC2',
      st: base({ sheet: 'report', reportSel: 0, reportPostId: 'p01' }),
      note: '广告营销 / 不实信息 / 侵权 / 其他，单选；选中前提交按钮为禁用态，选中后可提交。'
    },
    {
      no: '06', name: '举报提交后 · 动态已移除', ac: 'AC2',
      st: base({ posts: without(['p01']), toast: '已提交，感谢反馈' }),
      note: '同一列表从 12 条变为 11 条，顶部 toast 为固定文案；举报记录写入本地 state。'
    },
    {
      no: '07', name: '关注为空（推荐可关注企业）', ac: 'AC4',
      st: base({ tab: 'follow', mode: 'empty-follow' })
    },
    {
      no: '08', name: '无动态空态', ac: 'AC4',
      st: base({ tab: 'floor', mode: 'empty-nodata' })
    },
    {
      no: '09', name: '加载中 · 骨架屏', ac: 'AC4',
      st: base({ mode: 'loading' })
    },
    {
      no: '10', name: '评论发送失败', ac: 'AC4',
      st: base({ sheet: 'comment', commentPost: commentPost, commentPostId: 'p01', commentDraft: '看板我们也在用，想约时间细聊。', commentState: 'fail' })
    },
    {
      no: '11', name: '网络异常', ac: 'AC4',
      st: base({ mode: 'error' })
    },
    {
      no: '12', name: '我的动态 · 审核中角标', ac: 'AC3',
      st: base({ view: 'mine', mineFilter: 'reviewing' }),
      note: '「审核中」角标 + 本人可见说明条：审核通过后才对其他会员可见。'
    },
    {
      no: '13', name: '我的动态 · 被驳回（显示原因）', ac: 'AC3',
      st: base({ view: 'mine', mineFilter: 'rejected' }),
      note: '「被驳回」角标 + 驳回原因全文，附「去修改」入口；该动态不出现在推荐/本楼层。'
    },
    {
      no: '14', name: '我的动态 · 被运营折叠（显示原因）', ac: 'AC3 补充',
      st: base({ view: 'mine', mineFilter: 'folded' }),
      note: '「已折叠」角标 + 折叠原因，仅本人可见。'
    },
    {
      no: '15', name: '发布浮层', ac: '发布按钮',
      st: base({ sheet: 'publish' }),
      note: '右下角「+」进入；发布后进入审核中，与 12 帧衔接。'
    }
  ];

  var grid = d.getElementById('board-grid');
  var html = '';
  frames.forEach(function (f) {
    html += '<section class="board" data-frame="' + f.no + '">' +
      '<div class="cap"><span class="no">' + f.no + '</span><span class="nm">' + U.esc(f.name) + '</span>' +
      '<span class="ac">' + U.esc(f.ac) + '</span></div>' +
      '<div class="device"><div class="screen" data-frame-screen="' + f.no + '">' + U.screen(f.st) + '</div></div>' +
      (f.note ? '<div class="frame-note">' + U.esc(f.note) + '</div>' : '') +
      '</section>';
  });
  grid.innerHTML = html;
  d.getElementById('frame-count').textContent = String(frames.length);
  w.__BOARDS = frames.map(function (f) { return { no: f.no, name: f.name, ac: f.ac }; });
})(window, document);
