/* ============================================================
   charts.js — 纯 SVG 图表（无第三方依赖）
   ============================================================ */
(function () {
  'use strict';

  const Charts = {
    /** 圆环进度 */
    ring(pct, size, thickness, color, track) {
      size = size || 92; thickness = thickness || 9;
      color = color || '#3D4EF0'; track = track || '#EFEEE9';
      const r = (size - thickness) / 2;
      const p = Math.max(0, Math.min(100, pct));
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${thickness}"/>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${thickness}"
          stroke-linecap="round" pathLength="100" stroke-dasharray="${p} ${100 - p}"
          transform="rotate(-90 ${size / 2} ${size / 2})"
          style="transition:stroke-dasharray .6s cubic-bezier(.22,.8,.3,1)"/>
      </svg>`;
    },

    /** 分类占比环形图 */
    donut(items, size, thickness) {
      size = size || 136; thickness = thickness || 15;
      const total = items.reduce((s, i) => s + i.value, 0);
      const r = (size - thickness) / 2;
      const c = size / 2;
      let acc = 0;
      let segs = '';
      if (!total) {
        segs = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#EFEEE9" stroke-width="${thickness}"/>`;
      } else {
        items.forEach(it => {
          const len = (it.value / total) * 100;
          const gap = len > 6 ? 1.6 : 0.6;
          segs += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${it.color}"
            stroke-width="${thickness}" pathLength="100"
            stroke-dasharray="${Math.max(len - gap, 0.4)} ${100 - Math.max(len - gap, 0.4)}"
            stroke-dashoffset="${-acc}" stroke-linecap="butt"/>`;
          acc += len;
        });
      }
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <g transform="rotate(-90 ${c} ${c})">${segs}</g>
      </svg>`;
    },

    /** 7 日柱状图 */
    bars(items, opts) {
      opts = opts || {};
      const total = items.reduce((s, i) => s + i.value, 0);
      if (!total) {
        return `<div style="height:128px;display:grid;place-items:center;color:#AFB3B9;font-size:12px">近 7 天还没有支出记录</div>`;
      }
      const W = 340, H = 128, base = 96, top = 14, padX = 8;
      const max = Math.max.apply(null, items.map(i => i.value).concat([1]));
      const avg = items.reduce((s, i) => s + i.value, 0) / items.length;
      const ay = base - (avg / max) * (base - top);
      const slot = (W - padX * 2) / items.length;
      const bw = Math.min(24, slot * 0.52);
      const accent = opts.accent || '#3D4EF0';
      let out = '';
      items.forEach((it, i) => {
        const x = padX + slot * i + (slot - bw) / 2;
        const h = it.value > 0 ? Math.max(4, (it.value / max) * (base - top)) : 0;
        const y = base - h;
        const isLast = i === items.length - 1;
        const fill = isLast ? accent : '#DEE1FA';
        if (h > 0) {
          out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"
                    rx="${Math.min(5, bw / 2)}" fill="${fill}"/>`;
        }
        if (isLast && it.value > 0) {
          out += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="middle"
                    font-size="9.5" font-weight="600" fill="#3D4EF0">${U.fmtCompact(it.value)}</text>`;
        }
        out += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle"
                  font-size="9.5" fill="${isLast ? '#14161A' : '#8B9099'}"
                  font-weight="${isLast ? '600' : '400'}">${it.label}</text>`;
      });
      return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="128" preserveAspectRatio="none"
                style="overflow:visible" aria-hidden="true">
        <line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="#EFEEE9" stroke-width="1"/>
        ${avg > 0 ? `<line x1="0" y1="${ay.toFixed(1)}" x2="${W}" y2="${ay.toFixed(1)}"
              stroke="#D6D8EC" stroke-width="1" stroke-dasharray="3 4"/>` : ''}
        ${out}
      </svg>`;
    }
  };

  window.Charts = Charts;
})();
