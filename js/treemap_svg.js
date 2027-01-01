/* 纯 SVG 分块树图（squarified treemap）：省份标题条、文字精确裁剪、点击省块下钻 */
(function () {
  const NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Squarified treemap 布局：items [{value}], rect {x,y,w,h} → 返回 [{x,y,w,h,item}]
  function squarify(items, rect) {
    const list = items.slice().sort((a, b) => b.value - a.value);
    const total = list.reduce((s, it) => s + it.value, 0);
    if (total <= 0 || rect.w <= 0 || rect.h <= 0) return [];
    const area = rect.w * rect.h;
    const scaled = list.map(it => ({ item: it, area: it.value / total * area }));
    const out = [];
    let r = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    let row = [];

    const worst = (rw, side) => {
      if (!rw.length) return Infinity;
      let s = rw.reduce((a, x) => a + x.area, 0);
      let mx = Math.max(...rw.map(x => x.area)), mn = Math.min(...rw.map(x => x.area));
      return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn));
    };
    const place = (rw) => {
      const s = rw.reduce((a, x) => a + x.area, 0);
      const horizontal = r.w >= r.h; // 沿较长边排布：竖向切条 or 横向切条
      // 标准做法：以短边为厚度方向
      const shortSide = Math.min(r.w, r.h);
      if (shortSide <= 0) { r.w = Math.max(0, r.w); return; }
      if (r.w >= r.h) {
        const thick = s / r.h;
        let yy = r.y;
        rw.forEach(x => {
          const hh = thick > 0 ? x.area / thick : 0;
          out.push({ x: r.x, y: yy, w: thick, h: hh, item: x.item });
          yy += hh;
        });
        r = { x: r.x + thick, y: r.y, w: Math.max(0, r.w - thick), h: r.h };
      } else {
        const thick = s / r.w;
        let xx = r.x;
        rw.forEach(x => {
          const ww = thick > 0 ? x.area / thick : 0;
          out.push({ x: xx, y: r.y, w: ww, h: thick, item: x.item });
          xx += ww;
        });
        r = { x: r.x, y: r.y + thick, w: r.w, h: Math.max(0, r.h - thick) };
      }
      void horizontal;
    };

    for (let i = 0; i < scaled.length; i++) {
      const it = scaled[i];
      const side = Math.min(r.w, r.h);
      if (row.length === 0 || worst(row.concat([it]), side) <= worst(row, side)) {
        row.push(it);
      } else {
        place(row);
        row = [it];
      }
    }
    if (row.length) place(row);
    return out;
  }

  function textFits(str, fontSize, maxW) {
    let w = 0;
    for (const ch of String(str)) {
      w += (ch.charCodeAt(0) > 255 ? fontSize : fontSize * 0.56);
    }
    return w <= maxW;
  }

  function ellipsize(str, fontSize, maxW) {
    if (textFits(str, fontSize, maxW)) return str;
    let s = String(str);
    while (s.length > 1 && !textFits(s + '…', fontSize, maxW)) s = s.slice(0, -1);
    return s.length ? s + '…' : '';
  }

  /**
   * groups: [{ id, provShort, provFull, color, sum, cityCount, pDebt, year, children: [{name, fullName, value, color, tipHtml, rate}] }]
   */
  function render(container, opts) {
    const groups = opts.groups || [];
    const mode = opts.mode || 'dist';
    let curFocus = container._focusProv || null; // 当前下钻省名（fullName）

    function draw() {
      const W = Math.max(300, container.clientWidth || 980);
      const H = opts.height || 780;
      container.style.height = H + 'px';
      container.innerHTML = '';
      const tip = document.createElement('div');
      tip.className = 'quad-tooltip';
      tip.style.display = 'none';
      container.style.position = 'relative';
      container.appendChild(tip);

      const bar = document.createElement('div');
      bar.style.cssText = 'position:absolute;top:8px;left:10px;z-index:5;font-size:12.5px;display:flex;gap:8px;align-items:center';
      if (curFocus) {
        const btn = document.createElement('button');
        btn.className = 'mini-outline';
        btn.textContent = '← 返回全国视图';
        btn.addEventListener('click', e => { e.stopPropagation(); curFocus = null; container._focusProv = null; draw(); });
        bar.appendChild(btn);
        const sp = document.createElement('span');
        sp.style.cssText = 'background:rgba(255,255,255,0.92);padding:4px 10px;border-radius:4px;color:#2c3a48;font-weight:600';
        sp.textContent = `已聚焦：${curFocus}`;
        bar.appendChild(sp);
      }
      container.appendChild(bar);

      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, style: 'width:100%;height:100%;display:block;background:#f5f8fb;border-radius:4px' }, container);
      const defs = el('defs', {}, svg);
      container._clipSeq = 0;

      const visibleGroups = curFocus ? groups.filter(g => g.provFull === curFocus) : groups;
      // 单个省聚焦时不再重复画省标题条，直接排地市
      if (curFocus) {
        const g = visibleGroups[0];
        if (!g) return;
        const pad = 46;
        const rects = squarify(g.children.map(c => ({ value: Math.max(0, c.value), ref: c })), { x: 4, y: pad, w: W - 8, h: H - pad - 4 });
        drawLeaves(rects, defs, svg, tip, opts, true);
      } else {
        const outer = squarify(visibleGroups.map(g => ({ value: Math.max(0, g.sum), ref: g })), { x: 4, y: 4, w: W - 8, h: H - 8 });
        const GAP = 6, HEAD = 26;
        outer.forEach(r => {
          const g = r.item.ref;
          // 省块底色 + 标题条
          el('rect', { x: r.x, y: r.y, width: Math.max(0, r.w), height: Math.max(0, r.h), fill: g.color, stroke: '#fff', 'stroke-width': 1.5 }, svg);
          el('rect', { x: r.x, y: r.y, width: Math.max(0, r.w), height: Math.min(HEAD, Math.max(0, r.h)), fill: g.color }, svg);

          const headW = Math.max(0, r.w - 10);
          if (headW > 30 && r.h >= HEAD) {
            const fs = r.w > 160 ? 13 : 11.5;
            const labelTxt = `${g.provShort} ${window.APP.fmt(g.sum, 0)}亿 · ${g.cityCount}城`;
            const t = el('text', { x: r.x + 7, y: r.y + 17, fill: '#fff', 'font-size': fs, 'font-weight': 700, 'pointer-events': 'none' }, svg);
            t.textContent = ellipsize(labelTxt, fs, headW);
          }

          // 省块内部再按 children 做 squarify
          const inner = { x: r.x + GAP / 2, y: r.y + HEAD, w: Math.max(0, r.w - GAP), h: Math.max(0, r.h - HEAD - GAP / 2) };
          if (inner.w <= 2 || inner.h <= 2) return;
          const rects = squarify(g.children.map(c => ({ value: Math.max(0, c.value), ref: c })), inner);
          drawLeaves(rects, defs, svg, tip, opts, false);

          // 标题条点击下钻热区（置于顶层）
          if (r.h >= HEAD) {
            const hr = el('rect', { x: r.x, y: r.y, width: Math.max(0, r.w), height: HEAD, fill: 'transparent', style: 'cursor:pointer' }, svg);
            const tEl = el('title', {}, hr);
            tEl.textContent = `点击聚焦：${g.provFull}`;
            hr.addEventListener('click', () => { curFocus = g.provFull; container._focusProv = curFocus; draw(); });
          }
        });
      }
    }

    function drawLeaves(rects, defs, svg, tip, opts2, isSingleProv) {
      rects.forEach((r, idx) => {
        const c = r.item.ref;
        const w = Math.max(0, r.w - 1.4), h = Math.max(0, r.h - 1.4);
        if (w < 1 || h < 1) return;
        const rectEl = el('rect', {
          x: r.x + 0.7, y: r.y + 0.7, width: w, height: h,
          fill: c.color, stroke: '#ffffff', 'stroke-width': 0.8,
          style: 'cursor:pointer;transition:opacity .12s'
        }, svg);
        rectEl.addEventListener('mouseenter', () => { rectEl.setAttribute('opacity', '0.88'); tip.style.display = 'block'; tip.innerHTML = c.tipHtml; });
        rectEl.addEventListener('mousemove', e => {
          const br = container.getBoundingClientRect();
          let lx = e.clientX - br.left + 14, ly = e.clientY - br.top + 14;
          if (lx + 280 > br.width) lx = e.clientX - br.left - 290;
          if (ly + 170 > br.height) ly = e.clientY - br.top - 170;
          tip.style.left = Math.max(4, lx) + 'px';
          tip.style.top = Math.max(4, ly) + 'px';
        });
        rectEl.addEventListener('mouseleave', () => { rectEl.setAttribute('opacity', '1'); tip.style.display = 'none'; });

        // 标签：严格裁剪在方块内
        if (w < 34 || h < 22) return;
        const cpId = `tm-cp-${opts2.sid}-${(container._clipSeq = (container._clipSeq || 0) + 1)}`;
        const cp = el('clipPath', { id: cpId }, defs);
        el('rect', { x: r.x + 1, y: r.y + 1, width: Math.max(0, r.w - 3), height: Math.max(0, r.h - 3) }, cp);
        const tg = el('g', { 'clip-path': `url(#${cpId})`, 'pointer-events': 'none' }, svg);

        const area = w * h;
        const fs = Math.max(10.5, Math.min(17, Math.sqrt(area) * 0.075));
        const padL = 6, padT = 7;
        const maxW = w - 10;
        const t1 = el('text', { x: r.x + padL, y: r.y + padT + fs, fill: '#fff', 'font-size': fs, 'font-weight': 700, style: 'text-shadow:0 1px 2px rgba(0,0,0,0.25)' }, tg);
        t1.textContent = ellipsize(c.name, fs, maxW);

        if (mode === 'dist') {
          if (h >= fs * 2.5 + 14 && w > 55) {
            const t2 = el('text', { x: r.x + padL, y: r.y + padT + fs * 2.1 + 3, fill: 'rgba(255,255,255,0.94)', 'font-size': Math.max(10, fs * 0.78) }, tg);
            t2.textContent = ellipsize(window.APP.fmt(c.value, 0), Math.max(10, fs * 0.78), maxW);
          }
        } else {
          // burden 模式：比率大字号 + 债务小字号
          const rtxt = c.rate === null ? '—' : Math.round(c.rate) + '%';
          const t2 = el('text', { x: r.x + padL, y: r.y + padT + fs * 2.2 + 3, fill: '#fff', 'font-size': fs + 1.5, 'font-weight': 800 }, tg);
          t2.textContent = ellipsize(rtxt, fs + 1.5, maxW);
          if (h >= fs * 3.5 + 28 && w > 68) {
            const t3 = el('text', { x: r.x + padL, y: r.y + padT + fs * 3.2 + 10, fill: 'rgba(255,255,255,0.92)', 'font-size': 10.5 }, tg);
            t3.textContent = ellipsize('债务 ' + window.APP.fmt(c.value, 0) + '亿', 10.5, maxW);
          }
        }

        // 双击省块外区域无操作；单击叶子气泡悬浮已有，不缩放的纯浏览体验更稳
        void rectEl;
      });
    }

    draw();
    if (!container._tmRO && typeof ResizeObserver !== 'undefined') {
      let timer = null;
      container._tmRO = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => draw(), 120);
      });
      container._tmRO.observe(container);
    }
  }

  window.TreemapSVG = { render };
})();
