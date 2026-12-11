/* 会员动态原型 · 静态样例数据（全部虚构，无任何真实企业/个人信息） */
/* 说明：12 条推荐流动态 + 3 条关注流（复用其中 3 条）+ 3 条本人动态（审核中/被驳回/已折叠）+ 4 家推荐关注企业 */
window.FEED_DATA = {
  me: { uid: 'u-1001', name: '顾南舟', company: '南屿数科', hue: 214 },

  /* 12 条虚构动态：uid/姓名/企业名/时间/互动数全部虚构 */
  posts: [
    {
      id: 'p01', uid: 'u-2001', name: '沈知远', hue: 210, company: '星野云图科技',
      verified: true, official: true, pinned: true, biz: false,
      time: '2 小时前', images: 9, topics: ['年度产品发布', '产业互联'],
      likes: 1286, comments: 96, shares: 42, long: true,
      text: '今天在会员空间三层路演厅发布了星野云图 3.0：把过去一年 46 家会员企业的产线数据接进了同一张图里。' +
        '最直接的改变是排产会议——以前要三个人对着四张表核对半天，现在打开看板就能定位到具体工位。' +
        '感谢澜川智造、拓野精密两家伙伴把试产线开放给我们做联调，也谢谢运营团队把场地和设备提前一周准备好。' +
        '接下来两周我们会把质检环节的模板开放出来，会员企业可以直接复用，不需要再单独对接。' +
        '现场有伙伴问到私有化部署的成本，我们在四层洽谈区留了两位同事，本周内都可以约时间细聊。',
      preview: [
        { name: '苏晚', text: '联调那两天确实顺，排产看板我们已经用起来了',
          reply: { name: '沈知远', text: '谢谢，周四下午两点我们在四层洽谈区，可以直接过来。' } },
        { name: '江晏', text: '质检模板开放后麻烦同步一份给我们' },
        { name: '顾清和', text: '私有化部署大概什么周期？想约周四下午' }
      ]
    },
    {
      id: 'p02', uid: 'u-2002', name: '苏晚', hue: 12, company: '澜川智造',
      verified: true, official: false, pinned: false, biz: true,
      time: '5 小时前', images: 3, topics: ['智能制造', '会员走访'],
      likes: 342, comments: 28, shares: 11, long: false,
      text: '二号车间完成第 4 轮柔性换线改造，换型时间从 38 分钟压到 11 分钟。本周四下午开放参观，会员企业可在动态下留言预约。',
      preview: [
        { name: '陈默', text: '我们想带工艺组过去看看' },
        { name: '白露', text: '周四下午两点可以吗？' }
      ]
    },
    {
      id: 'p03', uid: 'u-2003', name: '陈默', hue: 156, company: '禾木新材',
      verified: true, official: false, pinned: false, biz: false,
      time: '昨天 09:20', images: 4, topics: ['招聘', '材料研发'],
      likes: 88, comments: 12, shares: 5, long: false,
      text: '研发中心招两名高分子方向工程师，工作地点在本市，双休。简历可直接私信我，或周三到会员空间一层招聘角面谈。',
      preview: [{ name: '温言', text: '应届硕士可以考虑吗？' }]
    },
    {
      id: 'p04', uid: 'u-2004', name: '周予安', hue: 268, company: '泊屿设计',
      verified: true, official: false, pinned: false, biz: false,
      time: '昨天 16:40', images: 1, topics: ['空间设计'],
      likes: 76, comments: 9, shares: 2, long: false,
      text: '给会员空间四层做的休息区改造今天收尾，木饰面换成了浅色，午后光线进来会柔和很多。欢迎大家去坐坐。',
      preview: [{ name: '许砚', text: '靠窗那排沙发的角度调得不错' }]
    },
    {
      id: 'p05', uid: 'u-2005', name: '顾清和', hue: 190, company: '恒序供应链',
      verified: true, official: false, pinned: false, biz: true,
      time: '2 天前', images: 6, topics: ['供应链', '活动回顾'],
      likes: 210, comments: 33, shares: 7, long: false,
      text: '上周的会员供需对接会收了 27 家企业的 63 条需求，已经全部建档。需要查看对接口径的伙伴留言，我按企业逐一回复。',
      preview: [
        { name: '陆停云', text: '我们那条仓储需求有匹配到吗？' },
        { name: '邵川', text: '感谢，对接效率比去年高不少',
          reply: { name: '顾清和', text: '收到，下期会把医疗器械专场排进去。' } },
        { name: '林知远', text: '希望下期加上医疗器械专场' }
      ]
    },
    {
      id: 'p06', uid: 'u-2006', name: '许砚', hue: 32, company: '拾光文化',
      verified: true, official: true, pinned: false, biz: false,
      time: '2 天前', images: 0, topics: ['会员活动', '年度回顾'],
      likes: 460, comments: 54, shares: 21, long: true,
      text: '年度会员活动回顾：这一年我们在会员空间办了 38 场活动，从产品发布、供需对接，到行业小型的闭门讨论。' +
        '有 26 家会员企业第一次把自己的产品搬进了一层的展示区，也有 9 家在这里找到了合作伙伴。' +
        '印象最深的是 6 月那场材料专场，两家原本只是同楼层的邻居，坐下来聊了半小时就定下了联合打样。' +
        '明年我们想把活动的密度降下来一些，把每场的深度做上去，具体排期会在 1 月中旬公布。' +
        '感谢每一位愿意把时间留在楼里的伙伴，也欢迎新加入的会员企业随时找运营同事聊聊你们想做的事。',
      preview: [
        { name: '周予安', text: '一层的展示区明年还会保留吗？' },
        { name: '陈默', text: '材料专场那次我们也在，收获很大' },
        { name: '江晏', text: '期待明年的闭门讨论' }
      ]
    },
    {
      id: 'p07', uid: 'u-2007', name: '江晏', hue: 340, company: '拓野精密',
      verified: true, official: false, pinned: false, biz: false,
      time: '3 天前', images: 9, topics: ['精密加工', '设备升级'],
      likes: 155, comments: 18, shares: 4, long: false,
      text: '新到的三台五轴设备完成验收，节拍比原设备快 22%。有打样需求的会员企业可以直接联系我，本周还有档期。',
      preview: [{ name: '沈知远', text: '节拍数据方便分享一下吗？' }]
    },
    {
      id: 'p08', uid: 'u-2008', name: '温言', hue: 96, company: '清源环境',
      verified: true, official: false, pinned: false, biz: false,
      time: '3 天前', images: 2, topics: ['绿色低碳'],
      likes: 64, comments: 6, shares: 3, long: false,
      text: '园区中水回用项目一期投运，日均节水约 180 吨。二期的方案还在评审，欢迎做水处理的会员企业一起参与。',
      preview: [{ name: '顾清和', text: '二期大概什么时候启动？' }]
    },
    {
      id: 'p09', uid: 'u-2009', name: '陆停云', hue: 240, company: '南屿数科',
      verified: true, official: false, pinned: false, biz: false,
      time: '4 天前', images: 3, topics: ['数据治理', '会员分享'],
      likes: 122, comments: 15, shares: 3, long: false,
      text: '整理了一份会员企业常见的六类数据口径问题，做成了两页纸的对照表，需要的伙伴留言，我发到你们的会员邮箱。',
      preview: [
        { name: '白露', text: '麻烦发一份，谢谢' },
        { name: '温言', text: '对照表很实用' }
      ]
    },
    {
      id: 'p10', uid: 'u-2010', name: '白露', hue: 300, company: '和序企服',
      verified: true, official: false, pinned: false, biz: false,
      time: '4 天前', images: 0, topics: ['企业服务'],
      likes: 39, comments: 4, shares: 1, long: false,
      text: '本月会员企业的工商年报提醒已经发到各家企业联系人，还没处理的伙伴这周内完成就可以，逾期会影响信用评级。',
      preview: [{ name: '邵川', text: '收到，已经提交了' }]
    },
    {
      id: 'p11', uid: 'u-2011', name: '邵川', hue: 178, company: '磐石安全科技',
      verified: true, official: false, pinned: false, biz: false,
      time: '5 天前', images: 1, topics: ['安全生产', '培训'],
      likes: 97, comments: 8, shares: 6, long: false,
      text: '下周三下午在会员空间二层做消防实操培训，名额 30 人，每家企业限报 2 人，报名表在会员小程序里。',
      preview: [{ name: '陈默', text: '已报两名' }]
    },
    {
      id: 'p12', uid: 'u-2012', name: '林知远', hue: 128, company: '云汀医疗',
      verified: true, official: false, pinned: false, biz: false,
      time: '6 天前', images: 4, topics: ['产品发布', '医疗器械'],
      likes: 273, comments: 26, shares: 9, long: false,
      text: '便携式监护仪完成注册检验，进入临床评价阶段。感谢会员空间帮我们对接的两家三甲医院，后续的产线会放在本市。',
      preview: [
        { name: '沈知远', text: '恭喜，产线落地需要自动化方案可以聊' },
        { name: '苏晚', text: '恭喜！' }
      ]
    }
  ],

  /* 本人动态：AC3 的「审核中」「被驳回」角标，以及运营「被折叠」 */
  mine: [
    {
      id: 'm01', uid: 'u-1001', name: '顾南舟', hue: 214, company: '南屿数科',
      verified: true, official: false, pinned: false, biz: false,
      time: '刚刚', images: 2, topics: ['数据治理'], status: 'reviewing',
      likes: 0, comments: 0, shares: 0,
      text: '把上个月给会员企业做的数据口径对照表整理成了模板，今天放到会员空间的资料区，需要的伙伴可以直接取用。',
      preview: [], reason: ''
    },
    {
      id: 'm02', uid: 'u-1001', name: '顾南舟', hue: 214, company: '南屿数科',
      verified: true, official: false, pinned: false, biz: false,
      time: '3 天前', images: 1, topics: ['产品发布'], status: 'rejected',
      likes: 0, comments: 0, shares: 0,
      text: '我们的数据分析服务是全市最好用的，已经有上百家企业在用，效果远超同类产品，欢迎直接下单。',
      preview: [],
      reason: '正文含未经证实的绝对化表述（“全市最好用”“远超同类产品”），请删去比较性宣传用语后重新提交。'
    },
    {
      id: 'm03', uid: 'u-1001', name: '顾南舟', hue: 214, company: '南屿数科',
      verified: true, official: false, pinned: false, biz: false,
      time: '5 天前', images: 3, topics: ['招聘'], status: 'folded',
      likes: 12, comments: 2, shares: 0,
      text: '招聘信息：招两名数据工程师，薪资面议，简历发我邮箱。',
      preview: [{ name: '白露', text: '已经转发给同事了' }],
      reason: '该动态与「本楼层」板块主题不符，已由运营折叠，仅你本人可见。修改后可重新提交。'
    },
    {
      id: 'm04', uid: 'u-1001', name: '顾南舟', hue: 214, company: '南屿数科',
      verified: true, official: false, pinned: false, biz: false,
      time: '6 天前', images: 0, topics: ['会员分享'], status: 'published',
      likes: 31, comments: 5, shares: 1,
      text: '谢谢上周来参加分享会的伙伴，讲稿和问答整理已经发到大家的会员邮箱。',
      preview: [], reason: ''
    }
  ],

  /* 关注为空时推荐关注的企业（虚构） */
  recommendCompanies: [
    { id: 'c1', name: '拓野精密', desc: '精密加工 · 会员空间 3 层', hue: 340, posts: 8, verified: true },
    { id: 'c2', name: '清源环境', desc: '环保工程 · 会员空间 5 层', hue: 96, posts: 5, verified: true },
    { id: 'c3', name: '拾光文化', desc: '活动策划 · 会员空间 2 层', hue: 32, posts: 12, verified: true }
  ],

  followedCompanies: ['澜川智造', '拾光文化', '南屿数科']
};
