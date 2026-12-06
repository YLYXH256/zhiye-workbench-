/* ============================================================
   api.js — 与后端服务通信
   ------------------------------------------------------------
   三种运行场景：
   1. 本地跑 server.js          → 同源，base = ''
   2. 双击 index.html           → base = http://127.0.0.1:8787
   3. 静态托管（CloudBase 等）   → base 由构建时注入的 js/config.js 决定，
                                 并自动带上 sharecode
   ============================================================ */
(function () {
  'use strict';

  const BASE_KEY = 'zhiye.api.base';
  const CFG = window.ZHIYE_CONFIG || {};

  function defaultBase() {
    if (CFG.apiBase) return String(CFG.apiBase).replace(/\/$/, '');
    return location.protocol === 'file:' ? 'http://127.0.0.1:8787' : '';
  }

  function base() {
    const q = new URLSearchParams(location.search).get('api');
    if (q) return q.replace(/\/$/, '');
    const v = localStorage.getItem(BASE_KEY);
    return v === null ? defaultBase() : v;
  }

  /** 云端托管需要分享码才能访问接口 */
  function withCode(path) {
    if (!CFG.apiCode) return path;
    return path + (path.indexOf('?') >= 0 ? '&' : '?') + 'sharecode=' + encodeURIComponent(CFG.apiCode);
  }

  async function req(path, opts) {
    opts = opts || {};
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeout || 12000);
    try {
      const res = await fetch(base() + withCode(path), {
        method: opts.method || 'GET',
        headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: ctrl.signal,
        cache: 'no-store'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && data.ok !== false) data.ok = false;
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  window.API = {
    base,
    setBase(v) {
      if (v) localStorage.setItem(BASE_KEY, String(v).replace(/\/$/, ''));
      else localStorage.removeItem(BASE_KEY);
    },
    health() { return req('/api/health', { timeout: 4000 }); },
    online() { return this.health().then(r => !!r.ok).catch(() => false); },
    notices(cats) {
      const c = encodeURIComponent((cats || ['xs', 'jszq']).join(','));
      return req('/api/notices?cats=' + c + '&fresh=1', { timeout: 25000 });
    },
    detail(url) { return req('/api/notices/detail?url=' + encodeURIComponent(url), { timeout: 15000 }); },
    schedule() { return req('/api/jw/schedule', { timeout: 8000 }); },
    inbox() { return req('/api/wx/inbox', { timeout: 5000 }); },
    clearInbox() { return req('/api/wx/inbox', { method: 'DELETE' }); }
  };
})();
