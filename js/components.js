/* 共享 UI 组件：悬浮提示、颜色映射、CSV 导出、工具函数 */
(function () {
  const tipEl = document.getElementById('global-tooltip');

  function showTip(html, evt) {
    tipEl.innerHTML = html;
    tipEl.style.display = 'block';
    moveTip(evt);
  }
  function moveTip(evt) {
    if (tipEl.style.display !== 'block') return;
    const pad = 14;
    const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let x = evt.clientX + pad, y = evt.clientY + pad;
    if (x + w > window.innerWidth - 8) x = evt.clientX - w - pad;
    if (y + h > window.innerHeight - 8) y = evt.clientY - h - pad;
    tipEl.style.left = Math.max(6, x) + 'px';
    tipEl.style.top = Math.max(6, y) + 'px';
  }
  function hideTip() { tipEl.style.display = 'none'; }

  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-tip]');
    if (t) showTip(t.getAttribute('data-tip'), e);
    else hideTip();
  });
  document.addEventListener('mousemove', (e) => {
    if (tipEl.style.display === 'block') moveTip(e);
  });
  document.addEventListener('scroll', () => hideTip(), true);

  function rgbStr(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }
  function interpStops(stops, t) {
    const p = Math.max(0, Math.min(1, t));
    for (let i = 0; i < stops.length - 1; i++) {
      const [p0, c0] = stops[i], [p1, c1] = stops[i + 1];
      if (p >= p0 && p <= p1) {
        const k = p1 === p0 ? 0 : (p - p0) / (p1 - p0);
        return c0.map((v, idx) => Math.round(v + (c1[idx] - v) * k));
      }
    }
    return stops[stops.length - 1][1];
  }

  // 颜色风格（对齐原图配色习惯）
  function cellStyle(val, min, max, mode) {
    if (val === null || val === undefined || !Number.isFinite(val) || max === min) return '';
    const t = (val - min) / (max - min);
    let bg = '', fg = '';
    if (mode === 'red') {
      bg = rgbStr(interpStops([[0, [255, 255, 255]], [0.35, [255, 238, 238]], [0.7, [255, 188, 188]], [1, [255, 122, 122]]], t));
    } else if (mode === 'div') {
      // 低蓝—中白—高粉红（对齐原图 31 省表右列）
      bg = rgbStr(interpStops([[0, [112, 162, 205]], [0.35, [206, 227, 244]], [0.62, [253, 236, 236]], [1, [250, 110, 110]]], t));
      if (t < 0.12) fg = 'color:#1e3448;';
    } else if (mode === 'percap') {
      // 人均债务色阶：低蓝 → 白 → 高红（对齐原图人均表）
      bg = rgbStr(interpStops([[0, [120, 163, 211]], [0.15, [198, 218, 241]], [0.33, [255, 255, 255]], [0.55, [255, 224, 224]], [1, [255, 112, 108]]], t));
    } else if (mode === 'cagr') {
      if (val >= 0) {
        const k = Math.min(1, val / 25);
        bg = rgbStr(interpStops([[0, [255, 255, 255]], [0.25, [255, 236, 236]], [1, [255, 110, 110]]], k));
      } else if (val > -10) {
        const k = Math.min(1, -val / 10);
        bg = rgbStr(interpStops([[0, [255, 255, 255]], [0.5, [226, 242, 232]], [1, [168, 220, 185]]], k));
      } else {
        const k = Math.min(1, (-val - 10) / 25);
        bg = rgbStr(interpStops([[0, [210, 232, 224]], [0.5, [166, 202, 230]], [1, [116, 162, 214]]], k));
      }
    } else if (mode === 'greenNeg') {
      bg = val < 0 ? '#d8efe3' : '#ffe3e3';
    }
    return `background:${bg};${fg}`;
  }

  function coverColor(v) {
    // 信贷覆盖倍数色带：负值蓝绿 → 0 米白 → 5× 金黄 → ≥20× 深红棕
    if (v === null || !Number.isFinite(v)) return '#9aa8b5';
    const stops = [[-15, [44, 100, 126]], [0, [230, 229, 218]], [5, [217, 169, 78]], [20, [156, 58, 39]]];
    if (v <= -15) return rgbStr([44, 100, 126]);
    if (v >= 20) return rgbStr([156, 58, 39]);
    // piecewise between [-15,0], [0,5], [5,20]
    const pts = stops;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, c0] = pts[i], [x1, c1] = pts[i + 1];
      if (v >= x0 && v <= x1) {
        const k = (v - x0) / (x1 - x0);
        return rgbStr(c0.map((c, j) => Math.round(c + (c1[j] - c) * k)));
      }
    }
    return '#d9a94e';
  }

  function hexToRgb(hex) {
    if (typeof hex === 'string' && hex.indexOf('rgb') === 0) {
      const m = hex.match(/[\d.]+/g);
      if (m && m.length >= 3) return [Number(m[0]), Number(m[1]), Number(m[2])];
    }
    const h = String(hex).replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mixHex(h1, h2, k) {
    const a = hexToRgb(h1), b = hexToRgb(h2);
    const t = Math.max(0, Math.min(1, k));
    const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  function downloadCSV(filename, headerRows, bodyRows) {
    const esc = (v) => {
      if (v === null || v === undefined) return '';
      const s = String(v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [];
    (headerRows || []).forEach(r => lines.push(r.map(esc).join(',')));
    (bodyRows || []).forEach(r => lines.push(r.map(esc).join(',')));
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  window.Components = { showTip, hideTip, cellStyle, coverColor, mixHex, hexToRgb, downloadCSV, escapeHtml: window.APP.escapeHtml };
})();
