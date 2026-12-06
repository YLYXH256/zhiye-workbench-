/* ============================================================
   store.js — 数据层：本地持久化 + 种子数据 + 工具函数
   ============================================================ */
(function () {
  'use strict';

  const KEY = 'zhiye.workbench.v1';

  /* ---------- 节次表 ---------- */
  const PERIODS = [
    { n: 1, s: '08:00', e: '08:45' },
    { n: 2, s: '08:55', e: '09:40' },
    { n: 3, s: '10:00', e: '10:45' },
    { n: 4, s: '10:55', e: '11:40' },
    { n: 5, s: '14:00', e: '14:45' },
    { n: 6, s: '14:55', e: '15:40' },
    { n: 7, s: '16:00', e: '16:45' },
    { n: 8, s: '16:55', e: '17:40' },
    { n: 9, s: '19:00', e: '19:45' },
    { n: 10, s: '19:55', e: '20:40' },
    { n: 11, s: '20:50', e: '21:35' }
  ];

  const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const WEEKDAYS_SHORT = ['一', '二', '三', '四', '五', '六', '日'];

  /* ---------- 分类 ---------- */
  const CATS = {
    food:      { label: '餐饮', icon: 'utensils', color: '#F08A45', soft: '#FDF1E7' },
    transport: { label: '交通', icon: 'bus',      color: '#3F86D8', soft: '#EBF2FC' },
    study:     { label: '学习', icon: 'book',     color: '#7A63E8', soft: '#F0ECFD' },
    shop:      { label: '购物', icon: 'cart',     color: '#DE5F96', soft: '#FCECF3' },
    fun:       { label: '娱乐', icon: 'gamepad',  color: '#D9A227', soft: '#FBF3DF' },
    home:      { label: '住宿', icon: 'house',    color: '#2FA48E', soft: '#E7F6F2' },
    health:    { label: '医疗', icon: 'heart',    color: '#DE5B52', soft: '#FBECEA' },
    other:     { label: '其他', icon: 'dots',     color: '#8B9099', soft: '#F2F2EE' },
    salary:    { label: '生活费', icon: 'wallet', color: '#12996C', soft: '#E7F6F0' },
    parttime:  { label: '兼职', icon: 'star',     color: '#12996C', soft: '#E7F6F0' },
    gift:      { label: '红包', icon: 'gift',     color: '#12996C', soft: '#E7F6F0' }
  };

  const COURSE_COLORS = {
    blue:   { bg: '#EDF2FF', bd: '#DBE4FF', fg: '#2C4FBF' },
    violet: { bg: '#F2EEFE', bd: '#E4DCFC', fg: '#6143C6' },
    teal:   { bg: '#E8F7F4', bd: '#D3EFE9', fg: '#12776C' },
    amber:  { bg: '#FCF3E2', bd: '#F6E5C4', fg: '#9A6A16' },
    green:  { bg: '#EBF7ED', bd: '#D8EDDB', fg: '#2A7543' },
    rose:   { bg: '#FDEEF1', bd: '#F9DBE2', fg: '#A93A54' },
    indigo: { bg: '#EEEFFE', bd: '#DCDEFC', fg: '#3A46C0' }
  };

  /* ---------- 时间工具 ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayISO = () => iso(new Date());
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function diffDays(a, b) { return Math.round((startOfDay(a) - startOfDay(b)) / 86400000); }
  /** 周一为 1，周日为 7 */
  function weekday(d) { return d.getDay() === 0 ? 7 : d.getDay(); }
  function minutesOf(hhmm) { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }
  function fmtMoney(n, digits) {
    const d = digits === undefined ? 2 : digits;
    return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtCompact(n) {
    if (Math.abs(n) >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + 'w';
    return fmtMoney(n, Math.abs(n) % 1 === 0 ? 0 : 2);
  }
  function relTime(isoStr) {
    const t = new Date(isoStr).getTime();
    const diff = Date.now() - t;
    const m = Math.floor(diff / 60000);
    if (m < 1) return '刚刚';
    if (m < 60) return m + ' 分钟前';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' 小时前';
    const d = Math.floor(h / 24);
    if (d === 1) return '昨天 ' + new Date(t).toTimeString().slice(0, 5);
    if (d < 7) return d + ' 天前';
    const dt = new Date(t);
    return `${dt.getMonth() + 1}月${dt.getDate()}日`;
  }
  function dayLabel(isoDate) {
    const d = parseISO(isoDate);
    const dd = diffDays(d, new Date());
    if (dd === 0) return '今天';
    if (dd === 1) return '明天';
    if (dd === 2) return '后天';
    if (dd === -1) return '昨天';
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }
  function weekNo(semesterStart) {
    const s = parseISO(semesterStart || '2026-08-31');
    const n = Math.floor(diffDays(new Date(), s) / 7) + 1;
    return Math.max(1, n);
  }

  /* ---------- 种子数据 ---------- */
  function seedCourses() {
    return [
      { id: 'c1',  d: 1, s: 1, e: 2, name: '高等数学 A(下)', room: '教1-201', teacher: '王建国', color: 'blue' },
      { id: 'c2',  d: 1, s: 3, e: 4, name: '大学物理', room: '教2-305', teacher: '李敏', color: 'violet' },
      { id: 'c3',  d: 2, s: 1, e: 2, name: '数据结构', room: '计算机楼 A302', teacher: '陈立', color: 'teal' },
      { id: 'c4',  d: 2, s: 3, e: 4, name: '大学英语（四）', room: '外语楼 B105', teacher: '张颖', color: 'amber' },
      { id: 'c5',  d: 3, s: 3, e: 4, name: '体育（篮球）', room: '东区体育馆', teacher: '刘强', color: 'green' },
      { id: 'c6',  d: 3, s: 5, e: 6, name: '马克思主义基本原理', room: '教3-101', teacher: '赵红', color: 'rose' },
      { id: 'c7',  d: 4, s: 1, e: 2, name: '高等数学 A(下)', room: '教1-201', teacher: '王建国', color: 'blue' },
      { id: 'c8',  d: 4, s: 5, e: 6, name: '数据结构实验', room: '实验楼 C201', teacher: '陈立', color: 'teal' },
      { id: 'c9',  d: 5, s: 1, e: 2, name: '概率论与数理统计', room: '教2-108', teacher: '周伟', color: 'violet' },
      { id: 'c10', d: 5, s: 7, e: 8, name: '大学物理实验', room: '物理实验中心 204', teacher: '李敏', color: 'violet' },
      { id: 'c11', d: 6, s: 9, e: 10, name: '人工智能导论', room: '教4-202', teacher: '孙宁', color: 'indigo' }
    ];
  }

  function seedNotices() {
    const now = Date.now();
    const H = 3600 * 1000;
    return [
      {
        id: 'n1', cat: '教务', pinned: true, read: false, time: new Date(now - 2.2 * H).toISOString(),
        title: '关于 2026—2027 学年第二学期选课工作的通知',
        from: '本科生院 · 教学运行办公室',
        body: '各学院、各位同学：\n\n2026—2027 学年第二学期选课将于 12 月 8 日 12:30 开放，分三轮进行。\n\n一、第一轮（12 月 8 日 12:30 — 12 月 10 日 22:00）：专业必修课、限选课；\n二、第二轮（12 月 12 日 12:30 — 12 月 14 日 22:00）：通识选修课、公共选修课；\n三、第三轮（12 月 16 日起）：补退选，仅可退选不可补选。\n\n请同学们提前在教务系统核对培养方案完成情况，避免漏选。体育、大学英语等分级教学课程需按指定课堂选课。\n\n如有疑问请联系所在学院教务员。'
      },
      {
        id: 'n2', cat: '考试', pinned: false, read: false, time: new Date(now - 22 * H).toISOString(),
        title: '2026 年 12 月全国大学英语四、六级考试考生须知',
        from: '本科生院 · 考试中心',
        body: '一、考试时间：12 月 12 日（周六）上午 9:00—11:20 四级，下午 15:00—17:25 六级。\n\n二、考生须于考前 30 分钟凭准考证、学生证、身份证进入考场，三证缺一不得入场。\n\n三、严禁携带手机、智能手表、蓝牙耳机等电子设备进入考场，一经发现按违规处理。\n\n四、听力考试采用校园广播播放，请自备调频耳机并提前试音（12 月 10 日 14:00—17:00 试音）。\n\n五、准考证打印入口已开放，请登录教务系统自行下载打印。'
      },
      {
        id: 'n3', cat: '讲座', pinned: false, read: false, time: new Date(now - 27 * H).toISOString(),
        title: '【学术讲座】人工智能时代的学习方式变革',
        from: '本科生院 · 通识教育中心',
        body: '主讲人：周明远 教授（计算机科学与技术学院）\n\n时间：12 月 9 日（周三）19:00—20:30\n地点：图书馆报告厅（1F）\n\n内容提要：\n大模型正在重塑知识获取与知识生产的路径。本次讲座将从「检索—理解—重构」三个层次，讨论大学生如何把 AI 变成学习伙伴而非替代品，并现场演示一套可复用的个人知识工作流。\n\n本讲座计入通识教育讲座学分，现场扫码签到，座位有限，先到先得。'
      },
      {
        id: 'n4', cat: '教务', pinned: false, read: true, time: new Date(now - 3.1 * 24 * H).toISOString(),
        title: '关于开展 2026—2027 学年第一学期学生评教的通知',
        from: '本科生院 · 教学质量办公室',
        body: '本学期学生评教系统已开放，请于 12 月 20 日前完成所有修读课程的评教。\n\n评教采用匿名方式，评价结果仅用于教学改进，不与成绩挂钩。未完成评教的同学将无法查询本学期成绩。\n\n入口：教务系统 → 教学评价 → 学生评教。'
      },
      {
        id: 'n5', cat: '竞赛', pinned: false, read: true, time: new Date(now - 4.4 * 24 * H).toISOString(),
        title: '2027 年校级大学生创新创业训练计划项目申报启动',
        from: '本科生院 · 实践教学办公室',
        body: '申报对象：全日制在校本科生，鼓励跨年级、跨专业组队，每队 3—5 人，指导教师 1—2 名。\n\n项目类型：创新训练项目、创业训练项目、创业实践项目。\n\n资助额度：校级项目 3000—8000 元/项，择优推荐国家级、省级立项。\n\n申报截止：12 月 25 日 17:00。申报书模板见附件，电子版发送至 cxcy@univ.edu.cn。'
      },
      {
        id: 'n6', cat: '校务', pinned: false, read: true, time: new Date(now - 5.6 * 24 * H).toISOString(),
        title: '关于 2027 年元旦放假安排及调课的通知',
        from: '校长办公室',
        body: '根据国务院办公厅通知精神，结合学校实际，现将元旦放假安排通知如下：\n\n1 月 1 日（周五）至 1 月 3 日（周日）放假，共 3 天。\n\n原定 1 月 1 日的课程停上，请任课教师自行安排补课，并在教务系统备案。\n\n放假期间图书馆正常开放（8:00—22:00），食堂部分窗口轮休，具体安排见后勤集团通知。'
      }
    ];
  }

  function seedTransactions() {
    const patterns = [
      [['food', 13.5, '一食堂 · 番茄鸡蛋面'], ['food', 6.0, '瑞幸咖啡'], ['transport', 2.0, '地铁 2 号线']],
      [['food', 18.0, '二食堂 · 麻辣香锅'], ['study', 45.0, '《数据结构》习题集'], ['food', 8.5, '水果捞']],
      [['transport', 24.0, '打车 · 返校'], ['food', 15.0, '食堂 · 黄焖鸡'], ['fun', 30.0, '电影票《沙丘 3》']],
      [['food', 12.0, '早餐 · 包子豆浆'], ['shop', 129.0, '运动鞋 · 李宁'], ['food', 16.0, '食堂 · 石锅拌饭']],
      [['food', 14.0, '食堂 · 麻辣烫'], ['study', 12.0, '打印装订'], ['transport', 4.0, '公交 2 次']],
      [['food', 22.0, '和室友聚餐 · 烤肉'], ['health', 38.0, '校医院 · 感冒药']],
      [['food', 11.0, '食堂 · 手抓饼'], ['fun', 25.0, 'Steam 游戏'], ['transport', 2.0, '地铁 2 号线']],
      [['food', 19.5, '食堂 · 酸菜鱼'], ['shop', 59.0, '洗面奶 + 牙膏'], ['study', 30.0, '网课平台会员']],
      [['food', 9.0, '早餐'], ['food', 17.0, '食堂 · 咖喱饭'], ['transport', 2.0, '地铁']],
      [['food', 26.0, '外卖 · 麦当劳'], ['study', 88.0, '六级真题 + 词汇书']],
      [['food', 14.5, '食堂 · 冒菜'], ['fun', 45.0, 'KTV · 社团聚会'], ['transport', 6.0, '打车分摊']],
      [['food', 10.0, '早餐'], ['shop', 199.0, '冬季外套'], ['food', 18.0, '食堂 · 铁板饭']],
      [['food', 20.0, '食堂 · 小炒'], ['health', 15.0, '维生素 C']],
      [['food', 12.5, '食堂 · 米线'], ['transport', 2.0, '地铁'], ['food', 7.0, '奶茶']]
    ];

    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const out = [];
    let n = 0;

    patterns.forEach((items, off) => {
      const day = addDays(today, -off);
      if (day < monthStart) return;
      items.forEach((it, i) => {
        const [cat, amount, note] = it;
        const t = new Date(day);
        t.setHours(8 + i * 5, 12 + ((off * 7 + i * 13) % 40), 0, 0);
        out.push({
          id: 't' + (++n), type: 'expense', cat, amount, note,
          date: iso(t), ts: t.getTime()
        });
      });
    });

    // 生活费
    const inc = new Date(monthStart);
    inc.setDate(1); inc.setHours(9, 20, 0, 0);
    out.push({ id: 't-inc1', type: 'income', cat: 'salary', amount: 2000, note: '本月生活费', date: iso(inc), ts: inc.getTime() });

    // 兼职（若本月已过 3 天）
    if (diffDays(today, monthStart) >= 3) {
      const p = addDays(monthStart, 3); p.setHours(18, 0, 0, 0);
      out.push({ id: 't-inc2', type: 'income', cat: 'parttime', amount: 320, note: '家教 · 两课时', date: iso(p), ts: p.getTime() });
    }

    return out.sort((a, b) => b.ts - a.ts);
  }

  function seedEvents() {
    const now = new Date();
    const mk = (dayOffset, hh, mm, title, loc, source, extra) => {
      const d = addDays(now, dayOffset);
      const isoDate = iso(d);
      const dt = new Date(d); dt.setHours(hh, mm, 0, 0);
      return Object.assign({
        id: 'e' + Math.random().toString(36).slice(2, 8),
        title, date: isoDate, time: `${pad(hh)}:${pad(mm)}`, endTime: '',
        loc: loc || '', source: source || 'manual', done: false,
        remind: 20, notified: false, note: ''
      }, extra || {});
    };

    const list = [
      mk(0, 12, 30, '归还图书馆借的书', '图书馆 1F 自助还书机', 'manual', { done: true }),
      mk(0, 21, 30, '高数第 7 章作业提交', '学习通', 'wechat', { remind: 20 }),
      mk(1, 15, 0, '小组讨论：数据结构课程设计', '图书馆 3F 研讨间 B', 'wechat', { remind: 30 }),
      mk(2, 9, 0, '数据结构期中测验', '计算机楼 A302', 'manual', { remind: 60 }),
      mk(3, 19, 0, '学生会技术部例会', '大学生活动中心 302', 'manual', { remind: 15 }),
      mk(4, 14, 30, '提交创新训练项目申报书', '本科生院 205', 'wechat', { remind: 120 }),
      mk(7, 8, 30, '大学英语四级考试', '教2 楼 305', 'manual', { remind: 60 })
    ];
    return list;
  }

  function seedState() {
    return {
      version: 1,
      profile: { name: '晓宇', school: '西安工业大学', major: '计算机科学与技术', grade: '2024 级' },
      settings: {
        budget: 2000,
        semesterStart: '2026-08-31',
        remindBefore: 20,
        noticeSync: '',
        noticeSource: 'demo',   // demo | live
        courseSource: 'demo',   // demo | jwgl2018
        courseSync: ''
      },
      transactions: seedTransactions(),
      courses: seedCourses(),
      notices: seedNotices(),
      events: seedEvents(),
      wechat: {
        bound: true,
        device: 'iPhone 15 · 微信',
        boundAt: '2026-11-18',
        webhook: 'https://api.zhiye.app/hook/wx_' + Math.random().toString(36).slice(2, 10),
        log: [
          { text: '明天下午3点 小组讨论 图书馆3F研讨间', at: Date.now() - 3600 * 26 * 1000 },
          { text: '周五14:30 提交创新训练项目申报书 本科生院205', at: Date.now() - 3600 * 40 * 1000 }
        ]
      },
      ui: { scheduleView: null, noticeCat: '全部' }
    };
  }

  /* ---------- Store ---------- */
  const Store = {
    state: null,
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const s = JSON.parse(raw);
          if (s && s.version === 1) { this.state = this.migrate(s); return this.state; }
        }
      } catch (e) { /* 忽略损坏数据 */ }
      this.state = seedState();
      this.save();
      return this.state;
    },
    /** 老版本数据补齐新字段 */
    migrate(s) {
      const st = s.settings || (s.settings = {});
      if (st.noticeSource === undefined) st.noticeSource = 'demo';
      if (st.courseSource === undefined) st.courseSource = 'demo';
      if (st.courseSync === undefined) st.courseSync = '';
      if (st.noticeSync === '10 分钟前') st.noticeSync = '';
      if (s.profile && s.profile.school === '长安大学') s.profile.school = '西安工业大学';
      return s;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { }
    },
    reset() {
      this.state = seedState();
      this.save();
    },
    get s() { return this.state; }
  };

  /* ---------- 查询辅助 ---------- */
  const Q = {
    /** 今日课程，按开始节次排序 */
    coursesOf(dow) {
      return Store.s.courses.filter(c => c.d === dow).sort((a, b) => a.s - b.s);
    },
    courseById(id) { return Store.s.courses.find(c => c.id === id); },
    periodOf(n) { return PERIODS[n - 1] || PERIODS[PERIODS.length - 1]; },

    /** 正在上的 / 下一节 */
    nowCourse() {
      const now = new Date();
      const dow = weekday(now);
      const mins = now.getHours() * 60 + now.getMinutes();
      const list = this.coursesOf(dow);
      let live = null;
      for (const c of list) {
        const st = minutesOf(this.periodOf(c.s).s);
        const en = minutesOf(this.periodOf(c.e).e);
        if (mins >= st && mins < en) live = { c, st, en, live: true };
      }
      if (live) return live;
      for (const c of list) {
        const st = minutesOf(this.periodOf(c.s).s);
        if (st > mins) return { c, st, live: false };
      }
      // 找之后最近的课
      for (let k = 1; k <= 7; k++) {
        const nd = addDays(now, k);
        const nl = this.coursesOf(weekday(nd));
        if (nl.length) {
          const c = nl[0];
          return { c, st: minutesOf(this.periodOf(c.s).s), live: false, dayOffset: k };
        }
      }
      return null;
    },

    todayEvents() {
      const t = todayISO();
      return Store.s.events.filter(e => e.date === t)
        .sort((a, b) => a.time.localeCompare(b.time));
    },
    upcomingEvents(days) {
      const t = todayISO();
      const end = iso(addDays(new Date(), days || 14));
      return Store.s.events.filter(e => e.date >= t && e.date <= end)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    },
    unreadCount() { return Store.s.notices.filter(n => !n.read).length; },

    /** 某月收支 */
    monthStats(y, m) {
      const list = Store.s.transactions.filter(t => {
        const d = parseISO(t.date);
        return d.getFullYear() === y && d.getMonth() === m;
      });
      const expense = list.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const income = list.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      return { expense, income, list, balance: income - expense };
    },
    monthTransactions(y, m) {
      return Store.s.transactions.filter(t => {
        const d = parseISO(t.date);
        return d.getFullYear() === y && d.getMonth() === m;
      }).sort((a, b) => b.ts - a.ts);
    },
    catBreakdown(list) {
      const map = {};
      list.filter(t => t.type === 'expense').forEach(t => {
        map[t.cat] = (map[t.cat] || 0) + t.amount;
      });
      return Object.keys(map).map(k => ({
        key: k, label: (CATS[k] || CATS.other).label,
        color: (CATS[k] || CATS.other).color,
        value: Math.round(map[k] * 100) / 100
      })).sort((a, b) => b.value - a.value);
    },
    last7Days() {
      const out = [];
      for (let i = 6; i >= 0; i--) {
        const d = addDays(new Date(), -i);
        const key = iso(d);
        const v = Store.s.transactions
          .filter(t => t.type === 'expense' && t.date === key)
          .reduce((s, t) => s + t.amount, 0);
        out.push({ date: key, label: i === 0 ? '今天' : WEEKDAYS_SHORT[weekday(d) - 1], value: Math.round(v * 100) / 100 });
      }
      return out;
    }
  };

  /* ---------- 微信消息解析 ---------- */
  const WEEK_MAP = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7, 七: 7 };

  function parseWechatText(text) {
    if (!text || !text.trim()) return [];
    const chunks = text.split(/[\n；;。]+/).map(s => s.trim()).filter(Boolean);
    const out = [];
    const now = new Date();

    chunks.forEach(chunk => {
      let rest = chunk;
      let date = null;
      let time = null;

      // 日期：今天/明天/后天/大后天
      const rel = rest.match(/(今天|今日|明天|明日|后天|大后天)/);
      if (rel) {
        const map = { 今天: 0, 今日: 0, 明天: 1, 明日: 1, 后天: 2, 大后天: 3 };
        date = iso(addDays(now, map[rel[1]]));
        rest = rest.replace(rel[0], ' ');
      }
      // 日期：周X / 星期X / 礼拜X
      if (!date) {
        const wk = rest.match(/(?:下|这|本)?(?:周|星期|礼拜)([一二三四五六日天七])/);
        if (wk) {
          const target = WEEK_MAP[wk[1]];
          let delta = target - weekday(now);
          if (delta <= 0 || /下周|下星期/.test(wk[0])) delta += 7;
          date = iso(addDays(now, delta));
          rest = rest.replace(wk[0], ' ');
        }
      }
      // 日期：12月8日 / 12/8 / 12-8
      if (!date) {
        const md = rest.match(/(\d{1,2})\s*[月\/\-\.]\s*(\d{1,2})\s*[日号]?/);
        if (md) {
          const mo = Number(md[1]) - 1, da = Number(md[2]);
          let d = new Date(now.getFullYear(), mo, da);
          if (d < startOfDay(now)) d = new Date(now.getFullYear() + 1, mo, da);
          date = iso(d);
          rest = rest.replace(md[0], ' ');
        }
      }
      // 时间：15:30 / 15：30 / 下午3点半 / 上午9点 / 晚上8点
      const t1 = rest.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
      if (t1) {
        let h = Number(t1[1]);
        const mi = Number(t1[2]);
        if (/下午|晚上|傍晚/.test(rest) && h < 12) h += 12;
        time = `${pad(h)}:${pad(mi)}`;
        rest = rest.replace(t1[0], ' ');
      } else {
        const t2 = rest.match(/(上午|早上|中午|下午|傍晚|晚上)?\s*(\d{1,2})\s*[点時时]\s*(半|\d{1,2})?/);
        if (t2) {
          let h = Number(t2[2]);
          const period = t2[1] || '';
          if (/下午|晚上|傍晚/.test(period) && h < 12) h += 12;
          if (period === '中午' && h < 12) h += 12;
          let mi = 0;
          if (t2[3] === '半') mi = 30;
          else if (t2[3]) mi = Number(t2[3]);
          time = `${pad(h)}:${pad(mi)}`;
          rest = rest.replace(t2[0], ' ');
        }
      }

      let title = rest.replace(/[,，、\s]+/g, ' ').trim();
      title = title.replace(/^(安排|提醒我|帮我记一下|记一下|记得)/, '').trim();
      if (!title) return;

      out.push({
        title,
        date: date || todayISO(),
        time: time || '09:00',
        hasTime: !!time
      });
    });

    return out;
  }

  /* ---------- 导出 ---------- */
  window.Store = Store;
  window.Q = Q;
  window.U = {
    PERIODS, WEEKDAYS, WEEKDAYS_SHORT, CATS, COURSE_COLORS,
    iso, todayISO, addDays, parseISO, startOfDay, diffDays, weekday, minutesOf,
    fmtMoney, fmtCompact, relTime, dayLabel, weekNo, pad,
    parseWechatText
  };
})();
