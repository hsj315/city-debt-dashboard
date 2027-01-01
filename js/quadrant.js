/* 四象限气泡图（纯 SVG 自绘，支持 log 与 asinh 非线性坐标轴、P50 中位线、防重叠标签、图例） */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const qTip = document.getElementById('quad-tooltip');

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(k => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }

  function showQTip(html, evt) {
    qTip.innerHTML = html;
    qTip.style.display = 'block';
    moveQTip(evt);
  }
  function moveQTip(evt) {
    const pad = 16;
    const w = qTip.offsetWidth || 280, h = qTip.offsetHeight || 200;
    let x = evt.clientX + pad, y = evt.clientY + pad;
    if (x + w > window.innerWidth - 10) x = evt.clientX - w - pad;
    if (y + h > window.innerHeight - 10) y = evt.clientY - h - pad;
    qTip.style.left = Math.max(6, x) + 'px';
    qTip.style.top = Math.max(6, y) + 'px';
  }
  function hideQTip() { qTip.style.display = 'none'; }

  function genLogTicks(lo, hi) {
    const out = [];
    const pmin = Math.floor(Math.log10(lo)) - 1, pmax = Math.ceil(Math.log10(hi)) + 1;
    for (let p = pmin; p <= pmax; p++) {
      [1, 2, 5].forEach(m => {
        const v = m * Math.pow(10, p);
        if (v >= lo * 0.98 && v <= hi * 1.02) out.push(v);
      });
    }
    return out.sort((a, b) => a - b).filter((v, i, a) => i === 0 || v !== a[i - 1]);
  }

  function formatTick(v, isPct) {
    if (isPct) {
      if (v >= 1000) return (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k%';
      return (v < 10 && v % 1 !== 0 ? v.toFixed(1) : String(Math.round(v * 10) / 10)) + '%';
    }
    if (v >= 10000) return (v / 1000).toFixed(0) + ',000';
    return v.toLocaleString('zh-CN');
  }

  function render(container, cfg) {
    container.innerHTML = '';
    const W = 1000, H = 660;
    const M = { t: 36, r: 30, b: 72, l: 92 };
    const pw = W - M.l - M.r, ph = H - M.t - M.b;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'quad-svg', xmlns: NS }, container);

    const pts = (cfg.points || []).filter(p => p.x > 0 && Number.isFinite(p.x) && Number.isFinite(p.y) && (cfg.yScale === 'asinh' || p.y > 0));
    if (!pts.length) {
      const t = el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', fill: '#8a98a6', 'font-size': 18 }, svg);
      t.textContent = cfg.emptyText || '当前年份缺少足够样本数据绘制该图（DM 土地或贷款数据缺失）';
      return;
    }

    // X 对数域
    const lx = v => Math.log10(v);
    let xLo = lx(Math.min(...pts.map(p => p.x))), xHi = lx(Math.max(...pts.map(p => p.x)));
    if (cfg.p50X) { xLo = Math.min(xLo, lx(cfg.p50X)); xHi = Math.max(xHi, lx(cfg.p50X)); }
    const xPad = Math.max(0.12, (xHi - xLo) * 0.06);
    xLo -= xPad; xHi += xPad;
    const xPx = v => M.l + (lx(v) - xLo) / (xHi - xLo) * pw;
    const xTicks = genLogTicks(Math.pow(10, xLo), Math.pow(10, xHi));

    // Y 域与映射
    let yMinD, yMaxD, yPx, yTicks, yMap;
    if (cfg.yScale === 'asinh') {
      const candidates = [-100, -50, -30, -20, -10, -5, -2, -1, 0, 1, 2, 5, 10, 20, 50, 100, 200, 300, 500];
      let dataMin = Math.min(...pts.map(p => p.y)), dataMax = Math.max(...pts.map(p => p.y));
      if (cfg.p50Y !== null) { dataMin = Math.min(dataMin, cfg.p50Y); dataMax = Math.max(dataMax, cfg.p50Y); }
      dataMin *= dataMin < 0 ? 1.12 : 0.88;
      dataMax *= dataMax > 0 ? 1.12 : 0.88;
      const inCands = candidates.filter(v => v >= dataMin && v <= dataMax);
      let loTick = candidates.filter(v => v <= dataMin).pop();
      let hiTick = candidates.find(v => v >= dataMax);
      if (loTick === undefined) loTick = dataMin;
      if (hiTick === undefined) hiTick = dataMax;
      yTicks = candidates.filter(v => v >= loTick && v <= hiTick);
      // 避免刻度过密：控制在 <= 15 个
      if (yTicks.length > 16) {
        yTicks = yTicks.filter((v, i) => i % 2 === 0 || v === 0 || v === 1 || v === -1);
      }
      yMap = v => Math.asinh(v);
      const aLo = yMap(loTick), aHi = yMap(hiTick);
      const padA = (aHi - aLo) * 0.04;
      yMinD = aLo - padA; yMaxD = aHi + padA;
      yPx = v => M.t + (yMaxD - yMap(v)) / (yMaxD - yMinD) * ph;
      yTicks = yTicks.filter(v => yMap(v) >= yMinD && yMap(v) <= yMaxD);
    } else {
      let dataMin = Math.min(...pts.map(p => p.y)), dataMax = Math.max(...pts.map(p => p.y));
      if (cfg.p50Y !== null) { dataMin = Math.min(dataMin, cfg.p50Y); dataMax = Math.max(dataMax, cfg.p50Y); }
      const loCands = [1, 2, 3, 5, 10];
      let base = 1;
      const rawCand = [];
      for (let p = -1; p <= 5; p++) [1, 2, 3, 5].forEach(m => rawCand.push(m * Math.pow(10, p)));
      const loTick = rawCand.filter(v => v <= dataMin * 0.95).pop() || Math.max(0.1, dataMin * 0.7);
      const hiTick = rawCand.find(v => v >= dataMax * 1.06) || dataMax * 1.3;
      // 若候选点过多，稀疏筛选
      let candIn = rawCand.filter(v => v >= loTick && v <= hiTick);
      if (candIn.length > 9) candIn = rawCand.filter(v => v >= loTick && v <= hiTick && (Math.log10(v) - Math.round(Math.log10(v)) === 0 || [2, 5, 20, 50, 200, 500].includes(v)));
      if (candIn.length > 9) candIn = candIn.filter((v, i) => i % 2 === 0 || v === 100 || v === 10);
      yTicks = candIn;
      yMap = v => Math.log10(Math.max(v, 1e-3));
      yMinD = yMap(loTick) - 0.07;
      yMaxD = yMap(hiTick) + 0.08;
      yPx = v => M.t + (yMaxD - yMap(v)) / (yMaxD - yMinD) * ph;
    }

    const xp = (cfg.p50X !== null && cfg.p50X !== undefined) ? xPx(cfg.p50X) : M.l + pw / 2;
    const yp = (cfg.p50Y !== null && cfg.p50Y !== undefined) ? yPx(cfg.p50Y) : M.t + ph / 2;

    // 四象限底色
    const qcols = cfg.quadColors || { tl: '#f6eee4', tr: '#fae7e1', bl: '#fcfdfd', br: '#e7f0f7' };
    el('rect', { x: M.l, y: M.t, width: Math.max(0, xp - M.l), height: Math.max(0, yp - M.t), fill: qcols.tl }, svg);
    el('rect', { x: xp, y: M.t, width: Math.max(0, M.l + pw - xp), height: Math.max(0, yp - M.t), fill: qcols.tr }, svg);
    el('rect', { x: M.l, y: yp, width: Math.max(0, xp - M.l), height: Math.max(0, M.t + ph - yp), fill: qcols.bl }, svg);
    el('rect', { x: xp, y: yp, width: Math.max(0, M.l + pw - xp), height: Math.max(0, M.t + ph - yp), fill: qcols.br }, svg);

    // 网格线
    xTicks.forEach(v => {
      const x = xPx(v);
      if (x < M.l - 1 || x > M.l + pw + 1) return;
      el('line', { x1: x, y1: M.t, x2: x, y2: M.t + ph, stroke: '#dfe6ed', 'stroke-width': 1 }, svg);
      const t = el('text', { x, y: M.t + ph + 22, 'text-anchor': 'middle', fill: '#76828f', 'font-size': 13 }, svg);
      t.textContent = v >= 1000 ? v.toLocaleString('zh-CN') : String(v);
    });
    yTicks.forEach(v => {
      const y = yPx(v);
      if (y < M.t - 1 || y > M.t + ph + 1) return;
      const isZero = cfg.yScale === 'asinh' && v === 0;
      el('line', { x1: M.l, y1: y, x2: M.l + pw, y2: y, stroke: isZero ? '#c3cfd9' : '#e1e8ef', 'stroke-width': isZero ? 1.3 : 1 }, svg);
      const t = el('text', { x: M.l - 10, y: y + 4, 'text-anchor': 'end', fill: '#76828f', 'font-size': 12.5 }, svg);
      t.textContent = cfg.yTickFormat ? cfg.yTickFormat(v) : formatTick(v, cfg.yIsPct);
    });

    // 外框
    el('rect', { x: M.l, y: M.t, width: pw, height: ph, fill: 'none', stroke: '#bfcbd6', 'stroke-width': 1.2 }, svg);

    // P50 虚线
    el('line', { x1: xp, y1: M.t, x2: xp, y2: M.t + ph, stroke: '#4d5e6e', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg);
    el('line', { x1: M.l, y1: yp, x2: M.l + pw, y2: yp, stroke: '#4d5e6e', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg);

    // 象限标签
    const ql = cfg.quadLabels || {};
    const qFont = { 'font-size': 14.5, 'font-weight': 600, 'paint-order': 'stroke', stroke: 'rgba(255,255,255,0.7)', 'stroke-width': 3 };
    const addQText = (x, y, anchor, txt, fill, extra) => {
      if (!txt) return;
      const t = el('text', Object.assign({ x, y, 'text-anchor': anchor, fill, style: 'paint-order:stroke;stroke:rgba(255,255,255,0.85);stroke-width:4px' }, qFont, extra || {}), svg);
      t.textContent = txt;
    };
    addQText(M.l + 14, M.t + 26, 'start', ql.tl, '#a58e78');
    addQText(M.l + pw - 14, M.t + 26, 'end', ql.tr, '#b37878');
    addQText(M.l + 14, M.t + ph - 14, 'start', ql.bl, '#8b98a4');
    addQText(M.l + pw - 14, M.t + ph - 14, 'end', ql.br, '#55758f', cfg.brBold ? { 'font-weight': 800, 'font-size': 15 } : {});

    // P50 文字标签
    const p50t1 = el('text', { x: xp - 5, y: M.t + ph - 6, 'text-anchor': 'end', 'font-size': 12, fill: '#415362', style: 'paint-order:stroke;stroke:#fff;stroke-width:4px' }, svg);
    p50t1.textContent = cfg.p50XLabel || ('债务P50 ' + (cfg.fmtP50X ? cfg.fmtP50X(cfg.p50X) : window.APP.fmt(cfg.p50X, 0) + '亿'));
    const p50t2 = el('text', { x: M.l + 6, y: yp - 7, 'text-anchor': 'start', 'font-size': 12, fill: '#415362', style: 'paint-order:stroke;stroke:#fff;stroke-width:4px' }, svg);
    p50t2.textContent = cfg.p50YLabel || ('P50 ' + (cfg.fmtP50Y ? cfg.fmtP50Y(cfg.p50Y) : window.APP.fmt(cfg.p50Y, 1)));

    // 气泡（大在后小在前）
    const sorted = pts.slice().sort((a, b) => b.interest - a.interest);
    // 面积∝估算利息：令 2000 亿半径 = 25px，同一 k 用于图例，保证图例比例真实
    const kR = 25 / Math.sqrt(2000);
    const radiusOf = interest => Math.max(2.6, kR * Math.sqrt(Math.max(0, interest || 0)));

    const bubbleGroup = el('g', {}, svg);
    sorted.forEach(p => {
      const cx = xPx(p.x), cy = yPx(p.y);
      const r = radiusOf(p.interest);
      p._cx = cx; p._cy = cy; p._r = r;
      const fill = cfg.colorOf ? cfg.colorOf(p) : '#9aaec0';
      const c = el('circle', {
        cx, cy, r, fill, 'fill-opacity': 0.86, stroke: '#ffffff', 'stroke-width': 1.6, style: 'cursor:pointer'
      }, bubbleGroup);
      c.addEventListener('mouseenter', e => showQTip(cfg.tooltip(p), e));
      c.addEventListener('mousemove', moveQTip);
      c.addEventListener('mouseleave', hideQTip);
    });

    // 标签候选：重点大泡 + 极端高低离群点
    const labelMap = new Map();
    const byInt = pts.slice().sort((a, b) => b.interest - a.interest).slice(0, cfg.maxLabels || 22);
    byInt.forEach(p => labelMap.set(p, true));
    pts.slice().sort((a, b) => b.y - a.y).slice(0, 3).forEach(p => labelMap.set(p, true));
    pts.slice().sort((a, b) => a.y - b.y).slice(0, 2).forEach(p => labelMap.set(p, true));
    if (cfg.extraLabelFilter) pts.filter(cfg.extraLabelFilter).forEach(p => labelMap.set(p, true));

    const items = Array.from(labelMap.keys()).map(p => {
      const w = Math.max(30, String(p.name).length * 13 + 8), h = 21;
      let ox = p._cx, oy = p._cy - p._r - 14;
      // 顶部象限标题附近避让
      return { p, w, h, x: ox, y: oy, ox, oy };
    });

    for (let iter = 0; iter < 70; iter++) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i], b = items[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const ox = (a.w + b.w) / 2 + 5 - Math.abs(dx);
          const oy = (a.h + b.h) / 2 + 3 - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (oy <= ox) {
              const push = (oy / 2) * (dy >= 0 ? 1 : -1);
              a.y -= push; b.y += push;
            } else {
              const push = (ox / 2) * (dx >= 0 ? 1 : -1);
              a.x -= push; b.x += push;
            }
          }
        }
        // 软回拉与边界约束
        items[i].x += (items[i].ox - items[i].x) * 0.04;
        items[i].y += (items[i].oy - items[i].y) * 0.04;
        items[i].x = Math.max(M.l + items[i].w / 2 + 2, Math.min(M.l + pw - items[i].w / 2 - 2, items[i].x));
        items[i].y = Math.max(M.t + 22, Math.min(M.t + ph - 12, items[i].y));
      }
    }

    const labelGroup = el('g', {}, svg);
    items.forEach(it => {
      const dist = Math.hypot(it.x - it.p._cx, it.y - it.p._cy);
      if (dist > it.p._r + 22) {
        el('line', { x1: it.p._cx, y1: it.p._cy, x2: it.x, y2: it.y, stroke: '#a5b4c0', 'stroke-width': 0.8 }, labelGroup);
      }
      const t = el('text', {
        x: it.x, y: it.y + 5, 'text-anchor': 'middle', 'font-size': 13.5, 'font-weight': 700, fill: '#2b3a48',
        style: 'paint-order:stroke;stroke:rgba(255,255,255,0.96);stroke-width:5px;stroke-linejoin:round;cursor:default'
      }, labelGroup);
      t.textContent = it.p.name;
      t.addEventListener('mouseenter', e => showQTip(cfg.tooltip(it.p), e));
      t.addEventListener('mousemove', moveQTip);
      t.addEventListener('mouseleave', hideQTip);
    });

    // 轴标题
    const xt = el('text', { x: M.l + pw / 2, y: H - 14, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#2f3d4b' }, svg);
    xt.textContent = cfg.xTitle || '2025年城投有息债务（亿元，对数刻度）';
    const yt = el('text', { x: 26, y: M.t + ph / 2, 'text-anchor': 'middle', 'writing-mode': 'vertical-rl', 'font-size': 14, 'font-weight': 700, fill: '#3b4b59', 'letter-spacing': 1 }, svg);
    yt.textContent = cfg.yTitle || '';

    if (cfg.arrowToBR) {
      // 右侧指向右下象限的红色粗箭头（对齐原图图11/12）
      const ay = yp + (M.t + ph - yp) * 0.55;
      const g = el('g', {}, svg);
      el('rect', { x: M.l + pw - 150, y: ay - 8, width: 120, height: 16, fill: '#e60000' }, g);
      el('polygon', { points: `${M.l + pw - 172},${ay} ${M.l + pw - 144},${ay - 22} ${M.l + pw - 144},${ay + 22}`, fill: '#e60000' }, g);
    }
  }

  function legendBubblesSVG(values, kR) {
    const k = kR || (25 / Math.sqrt(2000));
    const maxD = 2 * k * Math.sqrt(values[values.length - 1]) + 8;
    const h = maxD + 28, w = 250;
    let s = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:${h}px;display:block">`;
    const positions = [38, 118, 200];
    values.forEach((v, i) => {
      const r = k * Math.sqrt(v);
      const cx = positions[i] || (40 + i * 80), cy = h - 28 - r;
      s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#b9c9d6" fill-opacity="0.6" stroke="#7f95a6" stroke-width="1"/>`;
      s += `<text x="${cx}" y="${h - 8}" text-anchor="middle" font-size="11" fill="#7d8b98">${v}亿</text>`;
    });
    s += '</svg>';
    return s;
  }

  window.Quad = { render, legendBubblesSVG };
})();
