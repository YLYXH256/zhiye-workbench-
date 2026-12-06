/* ============================================================
   app.js — 视图渲染 / 路由 / 交互
   ============================================================ */
(function () {
  'use strict';

  const { PERIODS, WEEKDAYS, WEEKDAYS_SHORT, CATS, COURSE_COLORS } = U;
  const S = () => Store.s;
  const $ = sel => document.querySelector(sel);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => '¥' + U.fmtMoney(n);

  /** 是否跑在本机（file:// 或 localhost / 局域网 IP） */
  const isLocalHost = () => location.protocol === 'file:' ||
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname) ||
    /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

  /** 从正文里挑一句最能说明内容的摘要 */
  function excerpt(body) {
    const lines = String(body || '').split('\n').map(s => s.trim()).filter(Boolean);
    const pick = lines.find(l => l.length >= 18) || lines[0] || '';
    return pick.length > 82 ? pick.slice(0, 82) + '…' : pick;
  }

  /* ---------------- 图标 ---------------- */
  const ICONS = {
    home: '<path d="M3.6 10.2 12 3.6l8.4 6.6V20a1 1 0 0 1-1 1h-5v-6h-4.8v6h-5a1 1 0 0 1-1-1z"/>',
    wallet: '<rect x="3" y="7.5" width="18" height="12" rx="2.6"/><path d="M3 11h18M16 15.2h2.2"/><path d="M6.5 7.5V6a1.5 1.5 0 0 1 2-1.4l9 2.9"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    sliders: '<path d="M4 7h9M17.5 7H20M4 17h3.5M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevron: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
    arrow: '<path d="M4.5 12h14m0 0-5-5m5 5-5 5"/>',
    check: '<path d="M5 12.5 9.4 17 19 7"/>',
    trash: '<path d="M4 7h16M9.5 7V4.8h5V7M6.6 7l1 13h8.8l1-13"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    wechat: '<path d="M20.5 11.6c0 4-3.8 7.2-8.5 7.2-1 0-2-.15-2.9-.42L4.5 20l1.2-3.3C4.3 15.4 3.5 13.6 3.5 11.6c0-4 3.8-7.2 8.5-7.2s8.5 3.2 8.5 7.2z"/><circle cx="8.8" cy="11.6" r=".85" fill="currentColor" stroke="none"/><circle cx="12.2" cy="11.6" r=".85" fill="currentColor" stroke="none"/><circle cx="15.6" cy="11.6" r=".85" fill="currentColor" stroke="none"/>',
    book: '<path d="M4 5.6A2.1 2.1 0 0 1 6.1 3.5H20v17H6.1A2.1 2.1 0 0 1 4 18.4z"/><path d="M4 17.5h16"/>',
    bookopen: '<path d="M12 6.6C10.4 5.2 8.5 4.5 5.9 4.5H3.5v13h2.4c2.6 0 4.5.7 6.1 2 1.6-1.3 3.5-2 6.1-2h2.4v-13h-2.4c-2.6 0-4.5.7-6.1 2.1z"/><path d="M12 6.6v13"/>',
    building: '<rect x="4" y="3.5" width="16" height="17" rx="2.2"/><path d="M9 7.6h2M13 7.6h2M9 11.6h2M13 11.6h2M9 15.6h6"/>',
    link: '<path d="M10.2 13.4a3.9 3.9 0 0 0 5.5 0l2.4-2.4a3.9 3.9 0 0 0-5.5-5.5l-1.4 1.4"/><path d="M13.8 10.6a3.9 3.9 0 0 0-5.5 0l-2.4 2.4a3.9 3.9 0 0 0 5.5 5.5l1.4-1.4"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.7-6"/><path d="M20.5 3.6v4.8h-4.8"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M6.6 15H5.5A1.5 1.5 0 0 1 4 13.5v-8A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5v1.1"/>',
    download: '<path d="M12 4v11m0 0 4-4m-4 4-4-4"/><path d="M4.5 19.5h15"/>',
    server: '<rect x="3.5" y="4" width="17" height="6" rx="2"/><rect x="3.5" y="14" width="17" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>',
    utensils: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 10.2V21"/><path d="M16.6 3c-1.5 1-2.1 2.7-2.1 4.6 0 1.6.7 2.6 2.1 3V21"/>',
    bus: '<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16"/><circle cx="8" cy="19" r="1.6"/><circle cx="16" cy="19" r="1.6"/>',
    cart: '<circle cx="9.2" cy="19.4" r="1.4"/><circle cx="17" cy="19.4" r="1.4"/><path d="M3 4h2.3l2.4 10.6h10.5L20.6 7H6"/>',
    gamepad: '<rect x="2.5" y="7.5" width="19" height="9.5" rx="4.5"/><path d="M7.4 10.6v3M5.9 12.1h3"/><circle cx="16" cy="11" r=".9" fill="currentColor" stroke="none"/><circle cx="18" cy="13" r=".9" fill="currentColor" stroke="none"/>',
    house: '<path d="M3.5 10.6 12 4l8.5 6.6V20h-5.6v-5.4H9.1V20H3.5z"/>',
    heart: '<path d="M12 20.2S4.4 15.6 4.4 10.7A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.6 3.1c0 4.9-7.6 9.5-7.6 9.5z"/>',
    dots: '<circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    star: '<path d="m12 3.6 2.6 5.3 5.8.85-4.2 4.1 1 5.8-5.2-2.75-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z"/>',
    gift: '<rect x="3.5" y="8.6" width="17" height="3.6" rx="1"/><path d="M5 12.2V20h14v-7.8M12 8.6V20"/><path d="M12 8.6S10.6 4 8.1 4a2.2 2.2 0 0 0 0 4.6zM12 8.6S13.4 4 15.9 4a2.2 2.2 0 0 1 0 4.6z"/>',
    trend: '<path d="M4 16.4 9.2 11l3.4 3.4L20 7"/><path d="M15 7h5v5"/>',
    pie: '<path d="M12 3.2v8.8h8.8A8.8 8.8 0 1 1 12 3.2z"/>',
    sparkle: '<path d="m12 3.6 1.7 4.3 4.3 1.7-4.3 1.7L12 15.6l-1.7-4.3L6 9.6l4.3-1.7z"/><path d="m18.4 15.4.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    inbox: '<path d="M4 13.2h3.6l1.4 2.5h6l1.4-2.5H20"/><path d="M5.6 4.8h12.8L20 13.2v4.6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4.6z"/>',
    user: '<circle cx="12" cy="8.4" r="3.6"/><path d="M5 20c.8-3.4 3.6-5.3 7-5.3s6.2 1.9 7 5.3"/>',
    qr: '<rect x="3.6" y="3.6" width="6.2" height="6.2" rx="1.2"/><rect x="14.2" y="3.6" width="6.2" height="6.2" rx="1.2"/><rect x="3.6" y="14.2" width="6.2" height="6.2" rx="1.2"/><path d="M14.2 14.2h2.4v2.4h-2.4zM18 14.2h2.4v2.4H18zM14.2 18h2.4v2.4h-2.4zM18 18h2.4v2.4H18z"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    external: '<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5 11 13"/><path d="M18 14v4.6a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.6V7.9a1.6 1.6 0 0 1 1.6-1.6H10"/>',
    alert: '<path d="M12 4.4 21 19.4H3z"/><path d="M12 10v4.2M12 16.6v.2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    moon: '<path d="M20 14.4A8.4 8.4 0 1 1 9.6 4a6.8 6.8 0 0 0 10.4 10.4z"/>',
    back: '<path d="M20.5 5H9.3L3 12l6.3 7h11.2a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 20.5 5z"/><path d="M12.8 9.6l4.4 4.4M17.2 9.6l-4.4 4.4"/>'
  };
  function icon(n, size, sw) {
    const p = ICONS[n] || ICONS.dots;
    return `<svg width="${size || 18}" height="${size || 18}" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="${sw || 1.6}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  }

  /* ---------------- Toast ---------------- */
  function toast(msg, ic) {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${icon(ic || 'check', 15, 2)}<span>${esc(msg)}</span>`;
    box.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 240);
    }, 2100);
  }

  /* ---------------- 路由 ---------------- */
  const ROUTES = {
    home: { title: '今日', icon: 'home', label: '今日' },
    ledger: { title: '记账', icon: 'wallet', label: '记账' },
    schedule: { title: '课表', icon: 'calendar', label: '课表' },
    notices: { title: '通知', icon: 'bell', label: '通知' },
    agenda: { title: '日程', icon: 'clock', label: '日程' },
    settings: { title: '设置', icon: 'sliders', label: '设置' }
  };

  const App = {
    route: 'home',

    init() {
      Store.load();
      const h = (location.hash || '').replace(/^#\/?/, '');
      if (ROUTES[h]) this.route = h;
      this.render();
      window.addEventListener('hashchange', () => {
        const r = (location.hash || '').replace(/^#\/?/, '');
        if (ROUTES[r] && r !== this.route) { this.route = r; this.render(); }
      });
      setInterval(() => this.tick(), 30000);
      this.tick();
    },

    go(route) {
      if (!ROUTES[route]) return;
      this.route = route;
      location.hash = '#/' + route;
      this.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    render() {
      $('#sidebar').innerHTML = this.sidebarHTML();
      $('#tabbar').innerHTML = this.tabbarHTML();
      $('#topbar').innerHTML = this.topbarHTML();
      const v = $('#view');
      v.innerHTML = this['view_' + this.route]();
      // 悬浮按钮必须挂到 body，避免被 .view 的动画变换影响 fixed 定位
      const oldFab = document.querySelector('body > .fab');
      if (oldFab) oldFab.remove();
      const fab = v.querySelector('.fab');
      if (fab) document.body.appendChild(fab);
      v.style.animation = 'none';
      void v.offsetWidth;
      v.style.animation = '';

      if (this.route === 'settings') this.checkApi();
    },

    /** 设置页：探测本地服务是否在跑 */
    async checkApi() {
      const el = document.getElementById('apiState');
      if (!el) return;
      let ok = false;
      try { const r = await API.health(); ok = !!r.ok; } catch (e) { ok = false; }
      el.innerHTML = `<span class="int-state ${ok ? 'ok' : 'warn'}"><span class="sdot"></span>${ok ? '运行中' : '未启动'}</span>`;
    },

    tick() {
      const el = document.getElementById('liveCountdown');
      if (el) {
        const nc = Q.nowCourse();
        if (nc) el.innerHTML = this.countdownHTML(nc);
      }
      this.checkReminders();
    },

    checkReminders() {
      const now = new Date();
      const today = U.todayISO();
      const nowM = now.getHours() * 60 + now.getMinutes();
      S().events.forEach(e => {
        if (e.done || e.notified || e.date !== today || !e.remind) return;
        const em = U.minutesOf(e.time);
        if (nowM >= em - e.remind && nowM <= em) {
          e.notified = true;
          Store.save();
          toast(`提醒：${e.title}（${e.time}）`, 'bell');
          if ('Notification' in window && Notification.permission === 'granted') {
            try { new Notification('知页 · 日程提醒', { body: `${e.time} ${e.title}` }); } catch (err) { }
          }
        }
      });
    },

    /* ---------------- Shell ---------------- */
    sidebarHTML() {
      const unread = Q.unreadCount();
      const nav = ['home', 'ledger', 'schedule', 'notices', 'agenda'].map(k => {
        const r = ROUTES[k];
        return `<button class="nav-item ${this.route === k ? 'active' : ''}" data-act="nav" data-route="${k}">
          ${icon(r.icon, 17)}
          <span>${r.label}</span>
          ${k === 'notices' && unread ? `<span class="nav-dot">${unread}</span>` : ''}
        </button>`;
      }).join('');

      const p = S().profile;
      return `
        <div class="brand">
          <div class="brand-mark">${icon('sparkle', 17, 1.8)}</div>
          <div>
            <div class="brand-name">知页</div>
            <div class="brand-sub">CAMPUS DESK</div>
          </div>
        </div>
        <div class="nav">
          <div class="nav-label">工作台</div>
          ${nav}
          <div class="nav-label">配置</div>
          <button class="nav-item ${this.route === 'settings' ? 'active' : ''}" data-act="nav" data-route="settings">
            ${icon('sliders', 17)}<span>设置与接入</span>
          </button>
        </div>
        <div class="sidebar-foot">
          <button class="user-chip" data-act="nav" data-route="settings">
            <span class="avatar">${esc(p.name.slice(0, 1))}</span>
            <span style="flex:1;min-width:0">
              <span class="u-name" style="display:block">${esc(p.name)}</span>
              <span class="u-sub" style="display:block">${esc(p.grade)} · ${esc(p.major.slice(0, 4))}</span>
            </span>
            ${icon('chevron', 14)}
          </button>
        </div>`;
    },

    tabbarHTML() {
      const unread = Q.unreadCount();
      return ['home', 'ledger', 'schedule', 'notices', 'agenda'].map(k => {
        const r = ROUTES[k];
        return `<button class="tab ${this.route === k ? 'active' : ''}" data-act="nav" data-route="${k}">
          ${icon(r.icon, 21, this.route === k ? 1.9 : 1.6)}
          <span>${r.label}</span>
          ${k === 'notices' && unread ? `<span class="tab-dot">${unread}</span>` : ''}
        </button>`;
      }).join('');
    },

    topbarHTML() {
      const r = ROUTES[this.route];
      const p = S().profile;
      const now = new Date();
      return `
        <div class="tb-brand">
          <div class="brand-mark">${icon('sparkle', 15, 1.8)}</div>
          <span class="brand-name">知页</span>
        </div>
        <div class="topbar-title">${r.title}</div>
        <div class="topbar-right">
          <span class="pill" style="background:transparent;color:var(--ink-3)">
            ${now.getMonth() + 1}月${now.getDate()}日 ${WEEKDAYS[U.weekday(now) - 1]}
          </span>
          <button class="avatar" data-act="nav" data-route="settings" title="设置">${esc(p.name.slice(0, 1))}</button>
        </div>`;
    },

    /* ---------------- 首页 ---------------- */
    view_home() {
      const s = S();
      const now = new Date();
      const hour = now.getHours();
      const greet = hour < 5 ? '夜深了' : hour < 9 ? '早上好' : hour < 12 ? '上午好'
        : hour < 14 ? '中午好' : hour < 18 ? '下午好' : hour < 23 ? '晚上好' : '夜深了';
      const wk = U.weekNo(s.settings.semesterStart);
      const dow = U.weekday(now);
      const todayCourses = Q.coursesOf(dow);
      const todayEv = Q.todayEvents();
      const undone = todayEv.filter(e => !e.done);
      const stats = Q.monthStats(now.getFullYear(), now.getMonth());
      const unread = Q.unreadCount();
      const nc = Q.nowCourse();

      const subParts = [];
      if (todayCourses.length) subParts.push(`今天 ${todayCourses.length} 节课`);
      else subParts.push('今天没有课');
      if (undone.length) subParts.push(`${undone.length} 个待办`);
      if (unread) subParts.push(`${unread} 条新通知`);

      return `
        <div class="page-head">
          <p class="eyebrow">${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${WEEKDAYS[dow - 1]} <span class="dot"></span> 第 ${wk} 教学周</p>
          <h1>${greet}，${esc(s.profile.name)}</h1>
          <p class="sub">${subParts.join('，')}。</p>
        </div>

        <div class="home-grid">
          <div class="col-stack">
            ${this.nowCardHTML(nc)}
            ${this.wechatQuickHTML()}
            ${this.todayAgendaHTML(todayEv)}
          </div>
          <div class="col-stack">
            ${this.budgetCardHTML(stats, s.settings.budget)}
            ${this.homeNoticesHTML()}
          </div>
        </div>`;
    },

    countdownHTML(nc) {
      const now = new Date();
      const nowM = now.getHours() * 60 + now.getMinutes();
      if (nc.live) {
        const left = Math.max(0, nc.en - nowM);
        return `距下课 <b>${left} 分钟</b>`;
      }
      if (nc.dayOffset === undefined) {
        const left = Math.max(0, nc.st - nowM);
        const h = Math.floor(left / 60), m = left % 60;
        return h > 0 ? `<b>${h} 小时 ${m} 分</b>后开始` : `<b>${m} 分钟</b>后开始`;
      }
      const days = nc.dayOffset;
      const t = PERIODS[nc.c.s - 1].s;
      return days === 1 ? `<b>明天 ${t}</b> 上课` : `<b>${days} 天后</b> · ${t} 上课`;
    },

    nowCardHTML(nc) {
      if (!nc) {
        return `<div class="now-card calm">
          <div class="n-eyebrow">${icon('calendar', 13)} 本周课表</div>
          <div class="n-title">暂无课程安排</div>
          <div class="n-meta">去「设置 → 数据接入」绑定教务网，自动同步课表</div>
        </div>`;
      }
      const c = nc.c;
      const p1 = PERIODS[c.s - 1], p2 = PERIODS[c.e - 1];
      const label = nc.live ? '正在上课' : (nc.dayOffset === undefined ? '下一节课' : '下次上课');
      const when = nc.dayOffset === undefined ? '' : `${WEEKDAYS[c.d - 1]} `;
      return `<div class="now-card">
        <div class="n-eyebrow">
          ${nc.live ? '<span class="live" style="width:5px;height:5px;border-radius:99px;background:#6BE3A8"></span>' : ''}
          ${label} · 第 ${c.s}${c.e !== c.s ? '-' + c.e : ''} 节
        </div>
        <div class="n-title">${esc(c.name)}</div>
        <div class="n-meta">
          <span>${when}${p1.s}–${p2.e}</span>
          <span>${esc(c.room)}</span>
          <span>${esc(c.teacher)}</span>
        </div>
        <div class="n-foot">
          <span class="n-count" id="liveCountdown">${this.countdownHTML(nc)}</span>
          <button class="btn" data-act="nav" data-route="schedule">查看课表 ${icon('chevron', 13)}</button>
        </div>
      </div>`;
    },

    wechatQuickHTML() {
      return `<div class="card wechat-card">
        <div class="card-head">
          <div class="card-title">${icon('wechat', 15)} 微信速记</div>
          <span class="pill green" style="height:20px;font-size:10.5px">已连接</span>
        </div>
        <textarea class="wx-input" id="wxQuick" rows="2"
          placeholder="把微信里收到的安排粘贴进来，例如：明天下午3点 小组讨论 图书馆3F"></textarea>
        <div class="wx-foot">
          <span class="wx-hint">自动识别时间、地点，生成日程</span>
          <button class="btn btn-primary btn-sm" data-act="wx-parse">${icon('sparkle', 13)} 解析</button>
        </div>
      </div>`;
    },

    todayAgendaHTML(list) {
      const body = list.length ? `<div class="rows">${list.map(e => `
        <div class="row">
          <button class="check ${e.done ? 'on' : ''}" data-act="event-toggle" data-id="${e.id}">${icon('check', 12, 2.6)}</button>
          <div class="row-main">
            <div class="row-title ${e.done ? 'done' : ''}">${esc(e.title)}</div>
            <div class="row-sub">
              <span>${[esc(e.loc), e.source === 'wechat' ? '来自微信' : '手动添加'].filter(Boolean).join(' · ')}</span>
            </div>
          </div>
          <div class="row-time">${e.time}</div>
        </div>`).join('')}</div>`
        : `<div class="empty" style="padding:18px 8px">
             <div class="e-ic">${icon('inbox', 19)}</div>
             <p>今天没有待办</p><small>从微信发一条消息，或手动添加日程</small>
           </div>`;

      return `<div class="card">
        <div class="card-head">
          <div class="card-title">${icon('clock', 15)} 今日日程</div>
          <button class="card-link" data-act="nav" data-route="agenda">全部 ${icon('chevron', 12)}</button>
        </div>
        ${body}
      </div>`;
    },

    budgetCardHTML(stats, budget) {
      const pct = Math.min(100, Math.round((stats.expense / budget) * 100));
      const left = budget - stats.expense;
      const day = new Date().getDate();
      const avg = stats.expense / Math.max(1, day);
      return `<div class="card">
        <div class="card-head">
          <div class="card-title">${icon('wallet', 15)} 本月预算</div>
          <button class="card-link" data-act="nav" data-route="ledger">明细 ${icon('chevron', 12)}</button>
        </div>
        <div class="budget-wrap">
          <div class="budget-ring">
            ${Charts.ring(pct, 92, 9, pct > 90 ? '#E0524A' : '#3D4EF0', '#F0EFEA')}
            <div class="ring-label">
              <div>
                <div class="ring-pct num">${pct}<span style="font-size:11px">%</span></div>
                <div class="ring-cap">已用</div>
              </div>
            </div>
          </div>
          <div class="budget-info">
            <div class="b-num num">${money(Math.max(0, left))}</div>
            <div class="b-lab">可用余额 · 预算 ${money(budget)}</div>
            <div class="budget-split">
              <div><div class="k">已花</div><div class="v num">${money(stats.expense)}</div></div>
              <div><div class="k">日均</div><div class="v num">${money(avg)}</div></div>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;margin-top:14px">
          <button class="btn btn-sm btn-block" data-act="tx-open" data-type="expense">${icon('plus', 14)} 记一笔</button>
          <button class="btn btn-sm btn-block btn-ghost" data-act="nav" data-route="ledger">${icon('pie', 14)} 看分析</button>
        </div>
      </div>`;
    },

    homeNoticesHTML() {
      const list = S().notices.slice().sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 3);
      return `<div class="card">
        <div class="card-head">
          <div class="card-title">${icon('bell', 15)} 最新通知 <span class="tag">本科生院</span></div>
          <button class="card-link" data-act="nav" data-route="notices">全部 ${icon('chevron', 12)}</button>
        </div>
        <div class="rows">
          ${list.map(n => `
            <div class="row" style="cursor:pointer" data-act="notice-open" data-id="${n.id}">
              <div class="row-main">
                <div class="row-title" style="white-space:normal;font-weight:${n.read ? 500 : 620};line-height:1.45">${esc(n.title)}</div>
                <div class="row-sub">${n.cat}<span class="dot-sep"></span>${U.relTime(n.time)}</div>
              </div>
              ${n.read ? '' : '<span class="unread-dot" style="margin-top:2px"></span>'}
            </div>`).join('')}
        </div>
      </div>`;
    },

    /* ---------------- 记账 ---------------- */
    view_ledger() {
      const now = new Date();
      const y = now.getFullYear(), m = now.getMonth();
      const stats = Q.monthStats(y, m);
      const budget = S().settings.budget;
      const pct = Math.min(100, Math.round((stats.expense / budget) * 100));
      const cats = Q.catBreakdown(stats.list);
      const days = Q.last7Days();
      const txs = Q.monthTransactions(y, m);

      // 按日分组
      const groups = {};
      txs.forEach(t => { (groups[t.date] = groups[t.date] || []).push(t); });
      const dayKeys = Object.keys(groups).sort().reverse();

      const listHTML = dayKeys.length ? dayKeys.map(d => {
        const items = groups[d];
        const out = items.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        return `<div class="tx-day">
            <span class="d">${U.dayLabel(d)}</span>
            <span class="s">${out ? '支出 ' + money(out) : ''}</span>
          </div>
          ${items.map(t => {
            const c = CATS[t.cat] || CATS.other;
            return `<div class="tx">
              <div class="tx-ic" style="background:${c.soft};color:${c.color}">${icon(c.icon, 17)}</div>
              <div class="tx-main">
                <div class="tx-name">${esc(t.note || c.label)}</div>
                <div class="tx-cat">${c.label} · ${t.date.slice(5, 7)}/${t.date.slice(8, 10)}</div>
              </div>
              <div class="tx-amt ${t.type === 'income' ? 'in' : 'out'}">${t.type === 'income' ? '+' : '−'}¥${U.fmtMoney(t.amount)}</div>
            </div>`;
          }).join('')}`;
      }).join('') : `<div class="empty">
            <div class="e-ic">${icon('wallet', 19)}</div>
            <p>本月还没有记录</p><small>点「记一笔」，开始追踪每一笔钱的去向</small>
          </div>`;

      const catLegend = cats.length ? cats.slice(0, 5).map(c => `
        <div class="legend-item">
          <span class="sw" style="background:${c.color}"></span>
          <span class="nm">${c.label}</span>
          <span class="vl num">${U.fmtMoney(c.value)}</span>
          <span class="pc">${Math.round(c.value / Math.max(1, stats.expense) * 100)}%</span>
        </div>`).join('') : `<div class="card-sub">暂无支出数据</div>`;

      return `
        <div class="page-head">
          <p class="eyebrow">${y} 年 ${m + 1} 月 <span class="dot"></span> 共 ${txs.length} 笔记录</p>
          <h1>记账</h1>
          <p class="sub">每一笔都记下来，才知道钱花在哪。</p>
        </div>

        <div class="ledger-grid">
          <div class="col-stack">
          <div class="card balance-card">
            <div class="bal-label">本月支出</div>
            <div class="bal-amount num"><span class="cur">¥</span>${U.fmtMoney(stats.expense)}</div>
            <div class="bal-split">
              <div>
                <div class="k"><span class="k-mark" style="background:var(--green)"></span>收入</div>
                <div class="v" style="color:var(--green)">+${U.fmtMoney(stats.income)}</div>
              </div>
              <div>
                <div class="k"><span class="k-mark" style="background:var(--red)"></span>结余</div>
                <div class="v">${U.fmtMoney(stats.income - stats.expense)}</div>
              </div>
              <div>
                <div class="k"><span class="k-mark" style="background:#C9C8C1"></span>预算剩余</div>
                <div class="v">${U.fmtMoney(budget - stats.expense)}</div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div class="card-title">${icon('trend', 15)} 近 7 日支出</div>
              <span class="card-sub">日均 ${money(days.reduce((s, d) => s + d.value, 0) / 7)}</span>
            </div>
            ${Charts.bars(days)}
          </div>

          <div class="card">
            <div class="card-head"><div class="card-title">${icon('pie', 15)} 分类占比</div></div>
            <div class="donut-flex">
              <div style="position:relative;flex:0 0 auto">
                ${Charts.donut(cats.length ? cats : [{ value: 1, color: '#EFEEE9' }], 118, 14)}
                <div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center">
                  <div>
                    <div class="num" style="font-size:15px;font-weight:680">${cats.length ? money(stats.expense).replace('¥', '') : '0'}</div>
                    <div style="font-size:10px;color:var(--ink-3)">元</div>
                  </div>
                </div>
              </div>
              <div class="legend" style="flex:1">${catLegend}</div>
            </div>
          </div>
          </div>

          <div class="card flow-card">
            <div class="card-head">
              <div class="card-title">${icon('inbox', 15)} 流水 <span class="tag">${txs.length} 笔</span></div>
              <button class="btn btn-sm btn-primary hide-mobile" data-act="tx-open">${icon('plus', 14)} 记一笔</button>
            </div>
            <div class="flow-scroll">${listHTML}</div>
          </div>
        </div>

        <button class="fab" data-act="tx-open">${icon('plus', 20, 2.2)}<span>记一笔</span></button>`;
    },

    /* ---------------- 课表 ---------------- */
    view_schedule() {
      const view = S().ui.scheduleView || (window.innerWidth <= 900 ? 'day' : 'week');
      const now = new Date();
      const dow = U.weekday(now);
      const monday = U.addDays(now, -(dow - 1));
      const wk = U.weekNo(S().settings.semesterStart);
      const day = S().ui.schDay || dow;

      return `
        <div class="page-head">
          <p class="eyebrow">第 ${wk} 教学周 <span class="dot"></span> 共 ${S().courses.length} 门课</p>
          <h1>课表</h1>
          <p class="sub">来自教务系统 · 上次同步 ${esc(S().settings.noticeSync || '刚刚')}</p>
        </div>

        <div class="sch-toolbar">
          <div class="segmented">
            <button class="${view === 'week' ? 'on' : ''}" data-act="sch-view" data-view="week">周视图</button>
            <button class="${view === 'day' ? 'on' : ''}" data-act="sch-view" data-view="day">日视图</button>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="pill">${monday.getMonth() + 1}/${monday.getDate()} – ${U.addDays(monday, 6).getMonth() + 1}/${U.addDays(monday, 6).getDate()}</span>
            <button class="btn btn-sm" data-act="sync-courses">${icon('refresh', 13)} 同步教务网</button>
          </div>
        </div>

        ${view === 'week' ? this.weekGridHTML(monday, dow) : this.dayViewHTML(day, monday)}
      `;
    },

    weekGridHTML(monday, todayDow) {
      const rows = PERIODS.length;
      const rowH = 54;
      const now = new Date();
      const nowM = now.getHours() * 60 + now.getMinutes();

      const head = WEEKDAYS.map((w, i) => {
        const d = U.addDays(monday, i);
        const isToday = (i + 1) === todayDow;
        return `<div class="wk-day ${isToday ? 'today' : ''}">${w}<span>${d.getMonth() + 1}/${d.getDate()}</span></div>`;
      }).join('');

      const times = PERIODS.map(p => `<div class="wk-t">${p.n}<em>${p.s}</em></div>`).join('');

      const cols = [1, 2, 3, 4, 5, 6, 7].map(d => {
        const list = Q.coursesOf(d);
        const blocks = list.map(c => {
          const col = COURSE_COLORS[c.color] || COURSE_COLORS.blue;
          const top = (c.s - 1) * rowH + 2;
          const h = (c.e - c.s + 1) * rowH - 6;
          const p1 = PERIODS[c.s - 1], p2 = PERIODS[c.e - 1];
          const live = d === todayDow && nowM >= U.minutesOf(p1.s) && nowM < U.minutesOf(p2.e);
          return `<div class="course ${live ? 'live' : ''}" data-act="course-open" data-id="${c.id}"
            style="top:${top}px;height:${h}px;background:${col.bg};border-color:${col.bd};color:${col.fg}">
            <div class="c-nm">${esc(c.name)}</div>
            <div class="c-rm">${esc(c.room)}</div>
            <div class="c-rm" style="opacity:.65">${p1.s}–${p2.e}</div>
          </div>`;
        }).join('');
        return `<div class="wk-col ${d === todayDow ? 'today' : ''} ${d > 5 ? 'weekend' : ''}" style="height:${rows * rowH}px">${blocks}</div>`;
      }).join('');

      return `<div class="week-scroll"><div class="week">
        <div class="week-head"><div class="wk-day" style="border-left:0"></div>${head}</div>
        <div class="week-body">
          <div class="wk-times">${times}</div>
          ${cols}
        </div>
      </div></div>
      <p class="card-sub week-hint" style="margin-top:10px;text-align:center">左右滑动查看完整一周 · 点击课程看详情</p>`;
    },

    dayViewHTML(day, monday) {
      const chips = WEEKDAYS.map((w, i) => {
        const d = U.addDays(monday, i);
        const isToday = (i + 1) === U.weekday(new Date());
        return `<button class="chip day-chip ${day === i + 1 ? 'on' : ''}" data-act="sch-day" data-d="${i + 1}">
          <span class="dc-w">${w.slice(1)}${isToday ? '<i></i>' : ''}</span>
          <span class="dc-d">${d.getDate()}</span></button>`;
      }).join('');

      const list = Q.coursesOf(day);
      const now = new Date();
      const nowM = now.getHours() * 60 + now.getMinutes();
      const isToday = day === U.weekday(now);

      const body = list.length ? `<div class="day-view">${list.map(c => {
        const p1 = PERIODS[c.s - 1], p2 = PERIODS[c.e - 1];
        const live = isToday && nowM >= U.minutesOf(p1.s) && nowM < U.minutesOf(p2.e);
        return `<div class="dv-item">
          <div class="dv-time"><div class="s">${p1.s}</div><div class="e">${p2.e}</div></div>
          <div class="dv-rail"><span class="dv-dot ${live ? 'live' : ''}"></span></div>
          <div class="dv-card ${live ? 'live' : ''}" data-act="course-open" data-id="${c.id}">
            <div class="c-nm">${esc(c.name)} ${live ? '<span class="pill accent" style="height:19px;font-size:10px;margin-left:4px">进行中</span>' : ''}</div>
            <div class="c-meta"><span>${esc(c.room)}</span><span>${esc(c.teacher)}</span><span>第 ${c.s}–${c.e} 节</span></div>
          </div>
        </div>`;
      }).join('')}</div>`
        : `<div class="card"><div class="empty">
            <div class="e-ic">${icon('sun', 19)}</div>
            <p>这一天没有课</p><small>好好休息，或者去图书馆待一会儿</small>
          </div></div>`;

      return `<div class="chips" style="margin-bottom:12px">${chips}</div>${body}`;
    },

    /* ---------------- 通知 ---------------- */
    view_notices() {
      const cat = S().ui.noticeCat || '全部';
      const cats = ['全部', '教务', '考试', '讲座', '竞赛', '校务'];
      const live = S().settings.noticeSource === 'live';
      const all = S().notices.slice().sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.time) - new Date(a.time);
      });
      const list = cat === '全部' ? all : all.filter(n => n.cat === cat);
      const unread = Q.unreadCount();
      const syncLabel = S().settings.noticeSync ? U.relTime(S().settings.noticeSync) : '';

      const body = list.length ? `<div class="notice-list">${list.map(n => `
        <div class="notice ${n.read ? '' : 'unread'} ${n.pinned ? 'pinned' : ''}" data-act="notice-open" data-id="${n.id}">
          <div class="n-body">
            <div class="n-top">
              ${n.pinned ? `<span class="pill accent" style="height:19px;font-size:10px">置顶</span>` : ''}
              <span class="pill" style="height:19px;font-size:10px">${n.cat}</span>
              <span style="font-size:11px;color:var(--ink-3)">${U.relTime(n.time)}</span>
            </div>
            <div class="n-t">${esc(n.title)}</div>
            ${n.body ? `<div class="n-ex">${esc(excerpt(n.body))}</div>` : ''}
            <div class="n-meta">
              <span>${esc(n.from)}</span>
              ${n.url ? `<span class="n-link">原文 ↗</span>` : ''}
            </div>
          </div>
          ${n.read ? '' : '<span class="unread-dot"></span>'}
        </div>`).join('')}</div>`
        : `<div class="empty"><div class="e-ic">${icon('inbox', 19)}</div><p>这个分类下暂无通知</p></div>`;

      return `
        <div class="page-head">
          <p class="eyebrow">本科生院 <span class="dot"></span> ${live
            ? (S().settings.noticeOffline ? 'jwcw.xatu.edu.cn · 快照' : 'jwcw.xatu.edu.cn')
            : '示例数据'}</p>
          <h1>通知</h1>
          <p class="sub">${unread ? `有 <b>${unread}</b> 条通知还没有读。` : '所有通知都读完了。'}</p>
        </div>

        <div class="sch-toolbar" style="margin-bottom:12px">
          <span class="card-sub">${live
            ? `共 ${S().notices.length} 条${syncLabel ? ' · 上次同步 ' + syncLabel : ''}`
            : '还没接入真实通知，点右侧同步'}</span>
          <button class="btn btn-sm" data-act="sync-notices">${icon('refresh', 13)} 同步</button>
        </div>

        <div class="chips" style="margin-bottom:14px">
          ${cats.map(c => `<button class="chip ${cat === c ? 'on' : ''}" data-act="notice-cat" data-cat="${c}">
            ${c}${c === '全部' && unread ? ` · ${unread}` : ''}</button>`).join('')}
        </div>

        <div class="card" style="padding:6px 18px">${body}</div>`;
    },

    /* ---------------- 日程 ---------------- */
    view_agenda() {
      const now = new Date();
      const today = U.todayISO();
      const list = S().events.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const upcoming = list.filter(e => e.date >= today);
      const past = list.filter(e => e.date < today).reverse();

      const groups = {};
      upcoming.forEach(e => { (groups[e.date] = groups[e.date] || []).push(e); });

      const renderEv = (e, isPast) => {
        const d = U.parseISO(e.date);
        const metaBits = [];
        if (e.loc) metaBits.push(esc(e.loc));
        if (e.remind && e.remind !== 20) metaBits.push(`提前\u00A0${e.remind}\u00A0分钟提醒`);
        return `<div class="ev ${isPast ? 'past' : ''}">
          <div class="ev-time">${e.time}<small>${WEEKDAYS[U.weekday(d) - 1]}</small></div>
          <div class="ev-bar" style="background:${e.done ? 'var(--line)' : e.source === 'wechat' ? 'var(--green)' : 'var(--accent)'}"></div>
          <div class="ev-body">
            <div class="ev-title ${e.done ? 'done' : ''}">${esc(e.title)}</div>
            <div class="ev-meta">
              ${e.source === 'wechat' ? `<span class="pill green" style="height:18px;font-size:10px">微信</span>` : ''}
              <span>${metaBits.join(' · ')}</span>
            </div>
          </div>
          <div class="ev-act">
            <button class="icon-btn" data-act="event-toggle" data-id="${e.id}" title="完成">
              <span class="check ${e.done ? 'on' : ''}" style="width:19px;height:19px">${icon('check', 11, 2.6)}</span>
            </button>
            <button class="icon-btn" data-act="event-del" data-id="${e.id}" title="删除">${icon('trash', 15)}</button>
          </div>
        </div>`;
      };

      const groupHTML = Object.keys(groups).sort().map(date => `
        <div class="agenda-group">
          <div class="agenda-day">
            <span class="d">${U.dayLabel(date)}</span>
            <span class="w">${WEEKDAYS[U.weekday(U.parseISO(date)) - 1]} · ${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}</span>
            <span class="line"></span>
            <span style="font-size:11px;color:var(--ink-3)">${groups[date].length} 项</span>
          </div>
          ${groups[date].map(e => renderEv(e, false)).join('')}
        </div>`).join('');

      return `
        <div class="page-head">
          <p class="eyebrow">来自微信 ${S().events.filter(e => e.source === 'wechat').length} 条 <span class="dot"></span> 手动添加 ${S().events.filter(e => e.source !== 'wechat').length} 条</p>
          <h1>日程</h1>
          <p class="sub">从微信把安排发过来，这里会自动出现并按时提醒你。</p>
        </div>

        <div class="sch-toolbar">
          <span class="card-sub">共 ${upcoming.length} 项待办 · 到点自动提醒</span>
          <div style="display:flex;gap:8px;margin-left:auto">
            <button class="btn btn-sm" data-act="wx-bind-open">${icon('wechat', 13)} 微信接入</button>
            <button class="btn btn-primary btn-sm" data-act="event-add">${icon('plus', 14)} 新建日程</button>
          </div>
        </div>

        ${groupHTML ? `<div class="agenda-cols">${groupHTML}</div>` : `<div class="card"><div class="empty">
            <div class="e-ic">${icon('clock', 19)}</div><p>还没有日程</p><small>点右上角新建，或从微信发一条消息</small>
          </div></div>`}

        ${past.length ? `<div class="agenda-group" style="margin-top:26px">
          <div class="agenda-day"><span class="d" style="color:var(--ink-3)">已过去</span><span class="line"></span></div>
          ${past.slice(0, 5).map(e => renderEv(e, true)).join('')}
        </div>` : ''}`;
    },

    /* ---------------- 设置 ---------------- */
    view_settings() {
      const s = S();
      const p = s.profile;
      const wx = s.wechat;
      const courseLive = s.settings.courseSource === 'jwgl2018';
      const noticeLive = s.settings.noticeSource === 'live';
      const courseSync = s.settings.courseSync ? U.relTime(s.settings.courseSync) : '';
      const noticeSync = s.settings.noticeSync ? U.relTime(s.settings.noticeSync) : '';
      const apiBase = API.base() || location.origin;
      const hookUrl = (API.base() || location.origin) + '/api/wx/inbox';

      return `
        <div class="page-head">
          <p class="eyebrow">配置 <span class="dot"></span> 数据只保存在本机</p>
          <h1>设置与接入</h1>
          <p class="sub">绑定教务网、本科生院与微信，让信息自动流进工作台。</p>
        </div>

        <div class="settings-grid">
          <div class="col-stack">
            <div class="card">
              <div class="card-head"><div class="card-title">${icon('user', 15)} 个人信息</div></div>
              <div class="set-row">
                <div class="set-k">昵称</div>
                <input class="input input-sm" id="setName" value="${esc(p.name)}" style="width:120px">
              </div>
              <div class="set-row">
                <div class="set-k">学校</div>
                <span class="set-v">${esc(p.school)}</span>
              </div>
              <div class="set-row">
                <div class="set-k">专业 / 年级</div>
                <span class="set-v">${esc(p.major)} · ${esc(p.grade)}</span>
              </div>
              <div class="set-row">
                <div class="set-k">当前教学周</div>
                <span class="set-v">第 ${U.weekNo(s.settings.semesterStart)} 周</span>
              </div>
              <div style="margin-top:12px"><button class="btn btn-sm btn-block" data-act="save-profile">保存</button></div>
            </div>

            <div class="card">
              <div class="card-head"><div class="card-title">${icon('wallet', 15)} 记账设置</div></div>
              <div class="set-row">
                <div class="set-k">每月预算<small>超出 90% 时提醒</small></div>
                <div style="display:flex;align-items:center;gap:6px">
                  <span style="color:var(--ink-3)">¥</span>
                  <input class="input input-sm" id="setBudget" type="number" value="${s.settings.budget}">
                </div>
              </div>
              <div class="set-row">
                <div class="set-k">默认提醒<small>日程开始前</small></div>
                <span class="set-v">${s.settings.remindBefore} 分钟</span>
              </div>
              <div style="margin-top:12px"><button class="btn btn-sm btn-block" data-act="save-budget">保存预算</button></div>
            </div>

            ${isLocalHost() ? `<div class="card">
              <div class="card-head">
                <div class="card-title">${icon('server', 15)} 本地服务</div>
                <span class="card-sub" id="apiState">检测中…</span>
              </div>
              <div class="set-row">
                <div class="set-k">服务地址</div>
                <span class="set-v mono">${esc(apiBase)}</span>
              </div>
              <div class="set-row">
                <div class="set-k">启动命令<small>在项目目录执行</small></div>
                <div style="display:flex;align-items:center;gap:6px">
                  <code class="cmd">npm start</code>
                  <button class="icon-btn" data-act="copy-text" data-copy="npm start" title="复制">${icon('copy', 14)}</button>
                </div>
              </div>
              <div class="set-row">
                <div class="set-k">手机访问<small>同一 Wi-Fi 下</small></div>
                <span class="set-v">启动后终端会打印局域网地址</span>
              </div>
            </div>` : `<div class="card">
              <div class="card-head">
                <div class="card-title">${icon('server', 15)} 云端服务</div>
                <span class="card-sub" id="apiState">检测中…</span>
              </div>
              <div class="set-row">
                <div class="set-k">服务地址</div>
                <span class="set-v mono" style="word-break:break-all;text-align:right">${esc(location.hostname)}</span>
              </div>
              <div class="set-row">
                <div class="set-k">通知抓取<small>服务端直连本科生院</small></div>
                <span class="set-v">${noticeLive ? '正常' : '点通知页同步'}</span>
              </div>
              <div class="set-row">
                <div class="set-k">课表<small>云端登录不了教务网</small></div>
                <button class="btn btn-sm" data-act="import-schedule">导入文件</button>
              </div>
              <div class="set-row">
                <div class="set-k">数据存放<small>不上传服务器</small></div>
                <span class="set-v">本机浏览器</span>
              </div>
            </div>`}
          </div>

          <div class="col-stack">
            <div class="card">
              <div class="card-head">
                <div class="card-title">${icon('link', 15)} 数据接入</div>
                <span class="card-sub">3 项</span>
              </div>

              <div class="integration">
                <div class="int-logo" style="color:#2C4FBF;background:#EDF2FF">${icon('bookopen', 19)}</div>
                <div class="int-body">
                  <div class="int-name">教务网
                    <span class="int-state ${courseLive ? 'ok' : 'warn'}"><span class="sdot"></span>${courseLive ? '已导入' : '未导入'}</span>
                  </div>
                  <div class="int-desc">jwgl2018.xatu.edu.cn · ${courseLive
                    ? `${s.courses.length} 门课${courseSync ? ' · ' + courseSync + '更新' : ''}`
                    : '点右侧导入课表'}</div>
                </div>
                <button class="btn btn-sm" data-act="sync-courses">${icon('refresh', 13)}</button>
              </div>

              <div class="integration">
                <div class="int-logo" style="color:#A93A54;background:#FDEEF1">${icon('building', 19)}</div>
                <div class="int-body">
                  <div class="int-name">本科生院
                    <span class="int-state ${noticeLive ? 'ok' : 'warn'}"><span class="sdot"></span>${noticeLive ? '同步中' : '示例数据'}</span>
                  </div>
                  <div class="int-desc">jwcw.xatu.edu.cn · ${noticeLive
                    ? `${s.notices.length} 条通知${noticeSync ? ' · ' + noticeSync + '同步' : ''}`
                    : '点右侧同步学生与竞赛栏目'}</div>
                </div>
                <button class="btn btn-sm" data-act="sync-notices">${icon('refresh', 13)}</button>
              </div>

              <div class="integration">
                <div class="int-logo" style="color:#12996C;background:#E8F7F1">${icon('wechat', 19)}</div>
                <div class="int-body">
                  <div class="int-name">微信
                    <span class="int-state ${wx.bound ? 'ok' : 'warn'}"><span class="sdot"></span>${wx.bound ? '已绑定' : '未绑定'}</span>
                  </div>
                  <div class="int-desc">${wx.bound ? '收件地址在「管理」里，手机可 POST 过来' : '绑定后可从微信直接发安排'}</div>
                </div>
                <button class="btn btn-sm" data-act="wx-bind-open">${wx.bound ? '管理' : '绑定'}</button>
              </div>
            </div>

            <div class="card">
              <div class="card-head"><div class="card-title">${icon('download', 15)} 数据管理</div></div>
              <div class="set-row">
                <div class="set-k">本地数据<small>${s.transactions.length} 笔账 · ${s.events.length} 条日程 · ${s.notices.length} 条通知</small></div>
                <button class="btn btn-sm" data-act="export">导出 JSON</button>
              </div>
              <div class="set-row">
                <div class="set-k">重置演示数据<small>会清空你添加的所有内容</small></div>
                <button class="btn btn-sm" style="color:var(--red)" data-act="reset">重置</button>
              </div>
            </div>
          </div>
        </div>`;
    }
  };

  /* ---------------- Sheet 管理 ---------------- */
  const Sheet = {
    open(html) {
      const el = $('#sheet');
      el.innerHTML = html;
      el.classList.add('open');
      $('#backdrop').classList.add('open');
      document.body.style.overflow = 'hidden';
    },
    close() {
      $('#sheet').classList.remove('open');
      $('#backdrop').classList.remove('open');
      document.body.style.overflow = '';
      // 关掉后作废当前面板上下文，避免异步回调把面板又打开
      sheetCtx = { kind: '', id: '' };
    }
  };

  /* ---------------- 记账面板 ---------------- */
  const Draft = { type: 'expense', amount: '', cat: 'food', note: '' };

  function catList(type) {
    return type === 'expense'
      ? ['food', 'transport', 'study', 'shop', 'fun', 'home', 'health', 'other']
      : ['salary', 'parttime', 'gift', 'other'];
  }

  function txSheetHTML() {
    const cats = catList(Draft.type);
    return `
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <h3>记一笔</h3>
        <button class="icon-btn" data-act="sheet-close">${icon('x', 18)}</button>
      </div>
      <div class="sheet-body">
        <div class="tx-type">
          <button data-act="tx-type" data-type="expense" class="${Draft.type === 'expense' ? 'on' : ''}">支出</button>
          <button data-act="tx-type" data-type="income" class="${Draft.type === 'income' ? 'on' : ''}">收入</button>
        </div>
        <div class="amount-display">
          <span class="cur">¥</span>
          <span class="val ${Draft.amount ? '' : 'empty'}" id="amtVal">${Draft.amount || '0.00'}</span>
        </div>
        <div class="cat-grid" id="catGrid">
          ${cats.map(k => {
            const c = CATS[k];
            return `<button class="cat ${Draft.cat === k ? 'on' : ''}" data-act="tx-cat" data-cat="${k}">
              <span class="cat-ic" style="background:${c.soft};color:${c.color}">${icon(c.icon, 17)}</span>
              <span>${c.label}</span>
            </button>`;
          }).join('')}
        </div>
        <input class="note-input" id="txNote" placeholder="备注，例如：一食堂 · 麻辣香锅" value="${esc(Draft.note)}">
        <div class="keypad">
          ${['1', '2', '3', 'del'].map(k => k === 'del'
            ? `<button class="key fn" data-act="tx-key" data-k="del">${icon('back', 21, 1.5)}</button>`
            : `<button class="key" data-act="tx-key" data-k="${k}">${k}</button>`).join('')}
          ${['4', '5', '6', 'clr'].map(k => k === 'clr'
            ? `<button class="key fn" data-act="tx-key" data-k="clr">清空</button>`
            : `<button class="key" data-act="tx-key" data-k="${k}">${k}</button>`).join('')}
          ${['7', '8', '9'].map(k => `<button class="key" data-act="tx-key" data-k="${k}">${k}</button>`).join('')}
          <button class="key save" data-act="tx-save" style="grid-row:span 2">保存</button>
          ${['.', '0', '00'].map(k => `<button class="key" data-act="tx-key" data-k="${k}">${k}</button>`).join('')}
        </div>
      </div>`;
  }

  function openTxSheet(type) {
    Draft.type = type || 'expense';
    Draft.amount = '';
    Draft.note = '';
    Draft.cat = Draft.type === 'expense' ? 'food' : 'salary';
    Sheet.open(txSheetHTML());
    bindNote();
  }

  function bindNote() {
    const n = document.getElementById('txNote');
    if (n) n.addEventListener('input', e => { Draft.note = e.target.value; });
  }

  function updateAmount() {
    const el = document.getElementById('amtVal');
    if (!el) return;
    el.textContent = Draft.amount || '0.00';
    el.classList.toggle('empty', !Draft.amount);
  }

  /* ---------------- 微信面板 ---------------- */
  function wechatSheetHTML(parsed, raw) {
    const wx = S().wechat;
    const hookUrl = (API.base() || location.origin) + '/api/wx/inbox';
    return `
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <h3>微信接入</h3>
        <button class="icon-btn" data-act="sheet-close">${icon('x', 18)}</button>
      </div>
      <div class="sheet-body">
        <div style="display:flex;gap:12px;align-items:center;padding:6px 0 14px">
          <div class="int-logo" style="width:44px;height:44px;flex:0 0 44px;color:#12996C;background:#E8F7F1">${icon('wechat', 22)}</div>
          <div style="flex:1">
            <div style="font-size:14px;font-weight:620">${wx.bound ? '已绑定微信' : '尚未绑定微信'}</div>
            <div style="font-size:12px;color:var(--ink-3);margin-top:2px">${wx.bound ? esc(wx.device) + ' · ' + wx.boundAt : '绑定后，微信里的安排会自动进入工作台'}</div>
          </div>
          <button class="btn btn-sm ${wx.bound ? '' : 'btn-primary'}" data-act="wx-bind">${wx.bound ? '解绑' : '立即绑定'}</button>
        </div>

        <div style="background:var(--surface-2);border:1px solid var(--line);border-radius:13px;padding:13px 14px;margin-bottom:14px">
          <div style="font-size:11.5px;color:var(--ink-3);font-weight:600;letter-spacing:.04em;margin-bottom:6px">收件地址 · ${isLocalHost() ? '本地服务' : '云端服务'}</div>
          <div class="mono" style="font-size:11px;color:var(--ink-2);word-break:break-all;line-height:1.6">POST ${esc(hookUrl)}</div>
          <div style="font-size:11px;color:var(--ink-3);margin-top:6px;line-height:1.6">
            支持 JSON <span class="mono">{"text":"明天下午3点 小组讨论"}</span> 或表单 <span class="mono">text=…</span>。
            手机端用「快捷指令 / 自动化」把消息 POST 过来即可。
          </div>
          <div style="display:flex;gap:8px;margin-top:10px">
            <button class="btn btn-sm" data-act="copy-text" data-copy="${esc(hookUrl)}">${icon('copy', 13)} 复制地址</button>
            <button class="btn btn-sm btn-ghost" data-act="wx-inbox-check">${icon('inbox', 13)} 检查收件箱</button>
          </div>
        </div>

        <div style="font-size:12.5px;font-weight:620;margin-bottom:8px">从微信粘贴一条消息</div>
        <textarea class="wx-input" id="wxRaw" rows="3" placeholder="例如：明天下午3点 小组讨论 图书馆3F研讨间">${esc(raw || '')}</textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:8px">
          <button class="btn btn-sm btn-primary" data-act="wx-parse-sheet">${icon('sparkle', 13)} 识别安排</button>
        </div>

        ${parsed && parsed.length ? `
          <div style="margin-top:14px;border-top:1px solid var(--line-2);padding-top:12px">
            <div style="font-size:12.5px;font-weight:620;margin-bottom:8px">识别到 ${parsed.length} 条安排</div>
            ${parsed.map((p, i) => `
              <div class="row" style="padding:9px 0">
                <div class="row-main">
                  <div class="row-title">${esc(p.title)}</div>
                  <div class="row-sub">${U.dayLabel(p.date)} ${p.date.slice(5, 7)}/${p.date.slice(8, 10)} · ${p.time}${p.hasTime ? '' : '（未识别到时间，默认 09:00）'}</div>
                </div>
              </div>`).join('')}
            <button class="btn btn-primary btn-block" style="margin-top:12px" data-act="wx-add-all">全部加入日程</button>
          </div>` : ''}

        <details style="margin-top:16px;border-top:1px solid var(--line-2);padding-top:12px">
          <summary style="font-size:12.5px;font-weight:600;cursor:pointer;color:var(--ink-2)">真实接入怎么做？（3 种方案）</summary>
          <div style="font-size:12.5px;color:var(--ink-2);line-height:1.75;margin-top:10px">
            <p style="margin-bottom:8px"><b>① 企业微信机器人（最快）</b><br>建一个只有自己的群 → 添加群机器人 → 拿到 Webhook → 在手机端把安排发给机器人，服务端解析后写入日程。</p>
            <p style="margin-bottom:8px"><b>② 微信服务号 + 服务器</b><br>注册服务号，配置服务器 URL 与 Token，用户在对话框发消息时微信会推送到你的后端，解析后落库。需备案域名。</p>
            <p style="margin-bottom:8px"><b>③ iOS 快捷指令 / 安卓自动化（现在就能用）</b><br>做一个「分享到快捷指令」的自动化：把文字 POST 到上面的收件地址，回到工作台点「检查收件箱」即可识别成日程。</p>
            <p style="color:var(--ink-3);font-size:11.5px">收件地址是真实的：本地服务在跑的时候，同一 Wi-Fi 下的任何设备 POST 过来的文本都会进收件箱。个人微信没有开放聊天接口，所以做不到「自动读你的聊天记录」，只能靠转发。</p>
          </div>
        </details>
      </div>`;
  }

  /* ---------------- 日程面板 ---------------- */
  function eventSheetHTML() {
    return `
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <h3>新建日程</h3>
        <button class="icon-btn" data-act="sheet-close">${icon('x', 18)}</button>
      </div>
      <div class="sheet-body">
        <div style="display:flex;flex-direction:column;gap:11px;padding-top:4px">
          <div>
            <div class="card-sub" style="margin-bottom:5px">做什么</div>
            <input class="input" id="evTitle" placeholder="例如：数据结构课程设计答辩" autofocus>
          </div>
          <div style="display:flex;gap:10px">
            <div style="flex:1">
              <div class="card-sub" style="margin-bottom:5px">日期</div>
              <input class="input" id="evDate" type="date" value="${U.todayISO()}">
            </div>
            <div style="flex:1">
              <div class="card-sub" style="margin-bottom:5px">时间</div>
              <input class="input" id="evTime" type="time" value="09:00">
            </div>
          </div>
          <div>
            <div class="card-sub" style="margin-bottom:5px">地点（可选）</div>
            <input class="input" id="evLoc" placeholder="例如：图书馆 3F 研讨间">
          </div>
          <div>
            <div class="card-sub" style="margin-bottom:5px">提前提醒</div>
            <div class="chips" id="evRemind">
              ${[0, 10, 20, 30, 60].map(v => `<button class="chip ${v === 20 ? 'on' : ''}" data-act="ev-remind" data-v="${v}">${v ? v + ' 分钟' : '不提醒'}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>
      <div class="sheet-foot">
        <button class="btn btn-primary btn-block" data-act="event-save">添加到日程</button>
      </div>`;
  }

  /* ---------------- 通知面板 ---------------- */
  function noticeSheetHTML(n) {
    const paras = n.body
      ? n.body.split('\n').map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')
      : `<div class="notice-tip">${n.url ? '正在读取正文…' : '这条通知没有正文。'}</div>`;

    return `
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <h3 style="font-size:13px;color:var(--ink-3);font-weight:500">${esc(n.from)}</h3>
        <button class="icon-btn" data-act="sheet-close">${icon('x', 18)}</button>
      </div>
      <div class="sheet-body">
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <span class="pill accent">${n.cat}</span>
          <span class="pill">${U.relTime(n.time)}</span>
        </div>
        <h2 style="font-size:19px;line-height:1.42;font-weight:670;letter-spacing:-.015em;margin-bottom:14px">${esc(n.title)}</h2>
        <div class="notice-body" id="noticeBody">${paras}</div>
      </div>
      <div class="sheet-foot" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-block" style="flex:1 1 100%" data-act="notice-to-event" data-id="${n.id}">${icon('calendar', 14)} 加入日程</button>
        ${n.url ? `<a class="btn btn-block" style="flex:1" href="${esc(n.url)}" target="_blank" rel="noopener">${icon('external', 13)} 打开原文</a>` : ''}
        <button class="btn btn-primary btn-block" style="flex:1" data-act="notice-read" data-id="${n.id}">${n.read ? '关闭' : '标记已读'}</button>
      </div>`;
  }

  /* ---------------- 教务网登录引导 ---------------- */
  function jwSheetHTML(info) {
    info = info || {};
    const cloud = !isLocalHost();
    const offline = info.reason === 'offline';
    const needLogin = info.reason === 'need-login' || offline;
    const portal = 'https://ehall.xatu.edu.cn/new/index.html';
    const jw = 'http://jwgl2018.xatu.edu.cn/eams/homeExt.action';

    const step = (n, title, body) => `
      <div class="step">
        <span class="step-n">${n}</span>
        <div class="step-b">
          <div class="step-t">${title}</div>
          ${body || ''}
        </div>
      </div>`;

    const steps = cloud ? [
      step(1, '在电脑上跑一次登录脚本', `
        <div class="step-d">电脑要连校园网或学校 VPN。脚本会打开浏览器让你登录，不保存密码。</div>
        <div class="cmd-row">
          <code class="cmd">node server/jw-login.js</code>
          <button class="icon-btn" data-act="copy-text" data-copy="node server/jw-login.js" title="复制">${icon('copy', 14)}</button>
        </div>`),
      step(2, '登录后点进「我的课表」', `<div class="step-d">脚本自动识别表格，生成 data/schedule.json。</div>`),
      step(3, '把 schedule.json 导进来', `<div class="step-d">云端服务器登录不了教务网，但能读这个文件。点下面的按钮选中它就行。</div>`),
      step(4, '完成', `<div class="step-d">课表、下一节课、今日课程都会跟着更新；以后课表变了重跑一次脚本再导入。</div>`)
    ] : [
      step(1, '在项目目录打开终端，运行登录脚本', `
        <div class="cmd-row">
          <code class="cmd">node server/jw-login.js</code>
          <button class="icon-btn" data-act="copy-text" data-copy="node server/jw-login.js" title="复制">${icon('copy', 14)}</button>
        </div>`),
      step(2, '在弹出的浏览器里登录', `
        <div class="step-d">账号密码由你输入，验证码也由你填，工作台不保存任何密码。
          如果页面报 <b>404 找不到此页</b>，别直接开 CAS 地址——改用
          <a href="${portal}" target="_blank" rel="noopener" style="color:var(--accent)">办事大厅</a>
          登录，再从门户里进「教务管理信息系统」。</div>`),
      step(3, '点进「我的课表」', `<div class="step-d">脚本会自动识别表格并写入 data/schedule.json，然后自己关掉。</div>`),
      step(4, '回到这里点「重新同步」', `<div class="step-d">课表就进工作台了，以后每天点一次同步即可。</div>`)
    ];

    return `
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <h3 style="font-size:13px;color:var(--ink-3);font-weight:500">教务网 · 课表同步</h3>
        <button class="icon-btn" data-act="sheet-close">${icon('x', 18)}</button>
      </div>
      <div class="sheet-body">
        ${offline ? `<div class="notice-tip" style="margin-bottom:14px">
            连不上本地服务。先在项目目录运行 <b>npm start</b>，再回来点同步。</div>` : ''}
        ${needLogin ? `<div class="notice-tip" style="margin-bottom:14px">
            ${cloud
              ? '教务系统要登录（带图形验证码）且通常只对校园网开放，云端服务器取不到。走「本机取一次 → 导入文件」这条路。'
              : '教务系统走统一身份认证，登录带图形验证码，所以课表要在你的浏览器里取一次。只需做一次，之后会复用登录状态。'}
          </div>` : ''}

        <div class="steps">${steps.join('')}</div>
      </div>
      <div class="sheet-foot" style="display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;gap:8px">
          <a class="btn btn-block" style="flex:1" href="${portal}" target="_blank" rel="noopener">${icon('external', 13)} 办事大厅</a>
          <a class="btn btn-block" style="flex:1" href="${jw}" target="_blank" rel="noopener">${icon('external', 13)} 教务系统</a>
        </div>
        ${cloud
          ? `<button class="btn btn-primary btn-block" data-act="import-schedule">${icon('download', 13)} 导入课表文件</button>`
          : `<div style="display:flex;gap:8px">
               <button class="btn btn-block" style="flex:1" data-act="import-schedule">导入文件</button>
               <button class="btn btn-primary btn-block" style="flex:1.4" data-act="sync-courses">${icon('refresh', 13)} 重新同步</button>
             </div>`}
      </div>`;
  }

  /* ---------------- 课程面板 ---------------- */
  function courseSheetHTML(c) {
    const col = COURSE_COLORS[c.color] || COURSE_COLORS.blue;
    const p1 = PERIODS[c.s - 1], p2 = PERIODS[c.e - 1];
    return `
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <h3 style="font-size:13px;color:var(--ink-3);font-weight:500">课程详情</h3>
        <button class="icon-btn" data-act="sheet-close">${icon('x', 18)}</button>
      </div>
      <div class="sheet-body">
        <div style="background:${col.bg};border:1px solid ${col.bd};border-radius:14px;padding:16px;margin-bottom:14px">
          <div style="font-size:17px;font-weight:650;color:${col.fg}">${esc(c.name)}</div>
          <div style="font-size:12.5px;color:${col.fg};opacity:.8;margin-top:4px">${esc(c.teacher)} · ${esc(c.room)}</div>
        </div>
        <div class="set-row"><div class="set-k">时间</div><span class="set-v">${WEEKDAYS[c.d - 1]} 第 ${c.s}–${c.e} 节</span></div>
        <div class="set-row"><div class="set-k">具体时段</div><span class="set-v">${p1.s} – ${p2.e}</span></div>
        ${c.weeks ? `<div class="set-row"><div class="set-k">上课周次</div><span class="set-v">${esc(c.weeks)} 周</span></div>` : ''}
        <div class="set-row"><div class="set-k">地点</div><span class="set-v">${esc(c.room || '—')}</span></div>
        <div class="set-row"><div class="set-k">任课教师</div><span class="set-v">${esc(c.teacher || '—')}</span></div>
      </div>`;
  }

  /* ---------------- 动作 ---------------- */
  let pendingWechat = { parsed: null, raw: '' };
  let pendingRemind = 20;
  let sheetCtx = { kind: '', id: '' };

  const Actions = {
    nav(el) { App.go(el.dataset.route); },
    'sheet-close'() { sheetCtx = { kind: '', id: '' }; Sheet.close(); },

    /* 通用 */
    async 'copy-text'(el) {
      const text = el.dataset.copy || '';
      try {
        await navigator.clipboard.writeText(text);
        toast('已复制');
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); toast('已复制'); }
        catch (_) { toast('复制失败，请手动选中', 'alert'); }
        ta.remove();
      }
    },

    /* 记账 */
    'tx-open'(el) { openTxSheet(el.dataset.type); },
    'tx-type'(el) {
      Draft.type = el.dataset.type;
      Draft.cat = Draft.type === 'expense' ? 'food' : 'salary';
      const box = $('#sheet');
      box.innerHTML = txSheetHTML();
      bindNote();
    },
    'tx-cat'(el) {
      Draft.cat = el.dataset.cat;
      document.querySelectorAll('#catGrid .cat').forEach(c => c.classList.toggle('on', c.dataset.cat === Draft.cat));
    },
    'tx-key'(el) {
      const k = el.dataset.k;
      if (k === 'del') Draft.amount = Draft.amount.slice(0, -1);
      else if (k === 'clr') Draft.amount = '';
      else if (k === '.') { if (!Draft.amount.includes('.')) Draft.amount = (Draft.amount || '0') + '.'; }
      else {
        if (Draft.amount.includes('.') && Draft.amount.split('.')[1].length >= 2) return;
        if (Draft.amount.replace('.', '').length >= 8) return;
        Draft.amount = Draft.amount === '0' ? k : Draft.amount + k;
      }
      updateAmount();
    },
    'tx-save'() {
      const amt = parseFloat(Draft.amount || '0');
      if (!amt || amt <= 0) { toast('请输入金额', 'alert'); return; }
      const now = new Date();
      const t = {
        id: 't' + Date.now(), type: Draft.type, cat: Draft.cat,
        amount: Math.round(amt * 100) / 100,
        note: Draft.note.trim() || (CATS[Draft.cat] || CATS.other).label,
        date: U.todayISO(), ts: now.getTime()
      };
      S().transactions.unshift(t);
      Store.save();
      Sheet.close();
      App.render();
      toast(`已记录 ${Draft.type === 'expense' ? '支出' : '收入'} ${money(t.amount)}`);
    },

    /* 日程 */
    'event-toggle'(el) {
      const e = S().events.find(x => x.id === el.dataset.id);
      if (!e) return;
      e.done = !e.done;
      Store.save();
      App.render();
    },
    'event-del'(el) {
      const id = el.dataset.id;
      S().events = S().events.filter(x => x.id !== id);
      Store.save();
      App.render();
      toast('已删除日程');
    },
    'event-add'() { pendingRemind = 20; Sheet.open(eventSheetHTML()); },
    'ev-remind'(el) {
      pendingRemind = Number(el.dataset.v);
      document.querySelectorAll('#evRemind .chip').forEach(c => c.classList.toggle('on', c === el));
    },
    'event-save'() {
      const title = ($('#evTitle').value || '').trim();
      if (!title) { toast('请填写日程内容', 'alert'); return; }
      S().events.push({
        id: 'e' + Date.now(), title,
        date: $('#evDate').value || U.todayISO(),
        time: $('#evTime').value || '09:00',
        loc: ($('#evLoc').value || '').trim(),
        source: 'manual', done: false, remind: pendingRemind, notified: false
      });
      Store.save();
      Sheet.close();
      App.render();
      toast('已添加到日程');
    },

    /* 通知 */
    'notice-open'(el) {
      const n = S().notices.find(x => x.id === el.dataset.id);
      if (!n) return;
      sheetCtx = { kind: 'notice', id: n.id };
      Sheet.open(noticeSheetHTML(n));

      // 真实通知：正文按需拉取，抓不到就提示去原文
      if (n.url && !n.body) {
        API.detail(n.url).then(d => {
          if (!d || sheetCtx.kind !== 'notice' || sheetCtx.id !== n.id) return;
          if (d.ok) {
            n.body = d.body;
            Store.save();
            Sheet.open(noticeSheetHTML(n));
          } else {
            const box = $('#noticeBody');
            if (box) {
              box.innerHTML = `<div class="notice-tip">${esc(d.message || '正文由学校站点保护，请点下方「打开原文」查看。')}</div>`;
            }
          }
        }).catch(() => {
          const box = $('#noticeBody');
          if (box) box.innerHTML = `<div class="notice-tip">读取正文失败，可点下方「打开原文」。</div>`;
        });
      }
    },
    'notice-read'(el) {
      const n = S().notices.find(x => x.id === el.dataset.id);
      if (n) { n.read = true; Store.save(); }
      Sheet.close();
      App.render();
    },
    'notice-cat'(el) { S().ui.noticeCat = el.dataset.cat; Store.save(); App.render(); },
    'notice-to-event'(el) {
      const n = S().notices.find(x => x.id === el.dataset.id);
      if (!n) return;
      const d = U.addDays(new Date(), 1);
      S().events.push({
        id: 'e' + Date.now(), title: n.title.slice(0, 30),
        date: U.iso(d), time: '09:00', loc: '', source: 'manual',
        done: false, remind: 30, notified: false, note: n.from
      });
      n.read = true;
      Store.save();
      Sheet.close();
      App.render();
      toast('已加入明日日程');
    },

    /* 课表 */
    'sch-view'(el) { S().ui.scheduleView = el.dataset.view; Store.save(); App.render(); },
    'sch-day'(el) { S().ui.schDay = Number(el.dataset.d); Store.save(); App.render(); },
    'course-open'(el) {
      const c = Q.courseById(el.dataset.id);
      if (c) Sheet.open(courseSheetHTML(c));
    },

    /* 同步 */
    async 'sync-courses'() {
      toast('正在读取教务网课表…', 'refresh');
      let r;
      try { r = await API.schedule(); }
      catch (e) { Sheet.open(jwSheetHTML({ reason: 'offline' })); return; }

      if (!r || !r.ok) { Sheet.open(jwSheetHTML(r || {})); return; }

      S().courses = r.courses.map(c => ({
        id: c.id, d: c.d, s: c.s, e: c.e,
        name: c.name, room: c.room || '', teacher: c.teacher || '',
        weeks: c.weeks || '', color: c.color || 'blue'
      }));
      S().settings.courseSource = 'jwgl2018';
      S().settings.courseSync = r.updatedAt || new Date().toISOString();
      Store.save();
      App.render();
      toast(`已导入 ${r.courses.length} 门课`);
    },

    /* 导入本机脚本生成的 schedule.json（云端也能用） */
    'import-schedule'() {
      const inp = document.getElementById('fileImport');
      if (!inp) return;
      inp.value = '';
      inp.onchange = async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        try {
          const data = JSON.parse(await f.text());
          const list = Array.isArray(data) ? data : (data.courses || []);
          if (!Array.isArray(list) || !list.length) throw new Error('文件里没有课程');

          const courses = list.map((c, i) => ({
            id: c.id || ('k' + i),
            d: Number(c.d), s: Number(c.s), e: Number(c.e),
            name: String(c.name || '').slice(0, 40),
            room: c.room || '', teacher: c.teacher || '',
            weeks: c.weeks || '', color: c.color || 'blue'
          })).filter(c => c.name && c.d >= 1 && c.d <= 7 && c.s >= 1 && c.e >= c.s && c.e <= 12);

          if (!courses.length) throw new Error('没有可用的课程数据');

          S().courses = courses;
          S().settings.courseSource = 'jwgl2018';
          S().settings.courseSync = data.updatedAt || new Date().toISOString();
          Store.save();
          Sheet.close();
          App.render();
          toast(`已导入 ${courses.length} 门课`);
        } catch (err) {
          toast('导入失败：' + (err.message || '文件格式不对'), 'alert');
        }
      };
      inp.click();
    },

    async 'sync-notices'() {
      toast('正在抓取本科生院通知…', 'refresh');

      let r = null;
      try { r = await API.notices(['xs', 'jszq']); } catch (e) { r = null; }

      if (r && r.ok && Array.isArray(r.items) && r.items.length) {
        const added = this.mergeNotices(r.items);
        S().settings.noticeOffline = false;
        Store.save();
        App.render();
        toast(added ? `同步完成，新增 ${added} 条` : '已是最新，没有新通知');
        return;
      }

      // 后端不可用（静态托管 / 服务没起）：用构建时打包的真实快照
      const snap = window.ZHIYE_NOTICES;
      if (Array.isArray(snap) && snap.length) {
        const added = this.mergeNotices(snap);
        S().settings.noticeOffline = true;
        Store.save();
        App.render();
        toast(`后端没响应，已载入 ${snap.length} 条快照`, 'alert');
        return;
      }

      toast(r && r.error ? '抓取失败：' + r.error : '连不上服务，先运行 npm start', 'alert');
    },

    /** 合并通知，返回新增条数 */
    mergeNotices(items) {
      const st = S().settings;
      const firstSync = st.noticeSource !== 'live';
      // 第一次真实同步：清掉演示通知，避免真假混在一起
      if (firstSync) S().notices = S().notices.filter(n => n.url);

      const byId = new Map(S().notices.map(n => [n.id, n]));
      let added = 0;

      items.forEach(it => {
        const old = byId.get(it.id);
        if (old) {
          old.title = it.title;
          old.time = it.time;
          old.cat = it.cat;
          old.from = it.from;
          return;
        }
        S().notices.push({
          id: it.id, cat: it.cat, title: it.title, time: it.time,
          from: it.from, url: it.url, body: '',
          // 首次导入时只把最新 3 条标为未读，其余算「已浏览过」，避免一上来 30 条红点
          read: firstSync ? added >= 3 : false,
          live: true
        });
        added++;
      });

      st.noticeSource = 'live';
      st.noticeSync = new Date().toISOString();
      return added;
    },

    /* 微信 */
    'wx-parse'() {
      const raw = ($('#wxQuick').value || '').trim();
      if (!raw) { toast('先粘贴一条微信消息', 'alert'); return; }
      const parsed = U.parseWechatText(raw);
      if (!parsed.length) { toast('没识别出安排，试试带上时间', 'alert'); return; }
      pendingWechat = { parsed, raw };
      Sheet.open(wechatSheetHTML(parsed, raw));
    },
    'wx-parse-sheet'() {
      const raw = ($('#wxRaw').value || '').trim();
      if (!raw) { toast('先粘贴一条微信消息', 'alert'); return; }
      const parsed = U.parseWechatText(raw);
      pendingWechat = { parsed, raw };
      Sheet.open(wechatSheetHTML(parsed, raw));
      toast(`识别到 ${parsed.length} 条安排`);
    },
    'wx-add-all'() {
      const list = (pendingWechat.parsed || []);
      if (!list.length) return;
      list.forEach(p => {
        S().events.push({
          id: 'e' + Math.random().toString(36).slice(2, 9),
          title: p.title, date: p.date, time: p.time, loc: '',
          source: 'wechat', done: false, remind: 20, notified: false
        });
      });
      S().wechat.log.unshift({ text: pendingWechat.raw, at: Date.now() });
      Store.save();
      pendingWechat = { parsed: null, raw: '' };
      Sheet.close();
      App.render();
      API.clearInbox().catch(() => { });
      toast(`已加入 ${list.length} 条日程`);
    },
    'wx-bind-open'() { pendingWechat = { parsed: null, raw: '' }; Sheet.open(wechatSheetHTML(null, '')); },
    'wx-bind'() {
      const wx = S().wechat;
      if (wx.bound) {
        wx.bound = false;
        Store.save();
        Sheet.close();
        App.render();
        toast('已解绑微信');
      } else {
        wx.bound = true;
        wx.boundAt = U.todayISO();
        Store.save();
        Sheet.close();
        App.render();
        toast('微信绑定成功（演示）');
      }
    },
    async 'wx-inbox-check'() {
      let r;
      try { r = await API.inbox(); }
      catch (e) { toast('连不上本地服务，先运行 npm start', 'alert'); return; }
      if (!r || !r.ok) { toast('读取收件箱失败', 'alert'); return; }
      if (!r.count) { toast('收件箱是空的，先发一条试试'); return; }

      const text = r.items.slice(0, 6).map(i => i.text).join('\n');
      const parsed = U.parseWechatText(text);
      pendingWechat = { parsed, raw: text };
      Sheet.open(wechatSheetHTML(parsed, text));
      toast(`收到 ${r.count} 条消息，识别到 ${parsed.length} 条安排`);
    },

    /* 设置 */
    'save-profile'() {
      const v = ($('#setName').value || '').trim();
      if (v) S().profile.name = v;
      Store.save();
      App.render();
      toast('已保存');
    },
    'save-budget'() {
      const v = Number($('#setBudget').value);
      if (v > 0) S().settings.budget = v;
      Store.save();
      App.render();
      toast('预算已更新');
    },
    'export'() {
      const blob = new Blob([JSON.stringify(S(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `zhiye-backup-${U.todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast('已导出备份文件');
    },
    'reset'() {
      if (confirm('确定重置所有数据吗？你添加的账目和日程都会丢失。')) {
        Store.reset();
        App.render();
        toast('已恢复演示数据');
      }
    }
  };

  /* ---------------- 事件委托 ---------------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (Actions[act]) {
      e.preventDefault();
      Actions[act](el, e);
    }
  });

  $('#backdrop').addEventListener('click', () => Sheet.close());
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') Sheet.close();
  });

  /* 启动 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
  } else {
    App.init();
  }

  window.App = App;
})();
