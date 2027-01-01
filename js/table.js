/* 数据总表（指标树、地区多选、年份多选、排序、CSV）与地市透视 */
(function () {
  const APP = window.APP;
  const { DATA, CFG, State } = APP;
  const { fmt, escapeHtml } = APP;
  const openGroups = new Set(['econ']);
  let pivotCharts = [];

  // ---------- 年份按钮 ----------
  function renderYearButtons() {
    const box = document.getElementById('year-group');
    box.innerHTML = APP.YEARS.map(y => `<button class="year-btn ${State.mainYears.includes(y) ? 'active' : ''}" data-year="${y}">${y}</button>`).join('');
  }

  // ---------- 地区多选下拉 ----------
  function orderedSelectedRegions() {
    const set = new Set(State.mainRegionIds);
    const out = [];
    DATA.provinces.forEach(p => {
      if (set.has(p.id)) out.push(p);
      DATA.cities.filter(c => c.province === p.name).forEach(c => { if (set.has(c.id)) out.push(c); });
    });
    return out;
  }

  function renderRegionPanel() {
    const kw = (document.getElementById('region-search').value || '').trim();
    const set = new Set(State.mainRegionIds);
    const list = document.getElementById('region-dd-list');
    let html = '';
    DATA.provinces.forEach(p => {
      const cities = DATA.cities.filter(c => c.province === p.name);
      const matchP = p.name.includes(kw) || p.short.includes(kw);
      const matchCities = cities.filter(c => c.name.includes(kw) || c.short.includes(kw));
      if (kw && !matchP && !matchCities.length) return;
      html += `<div class="dd-prov"><div class="dd-prov-head"><label><input type="checkbox" class="dd-check" data-rid="${p.id}" ${set.has(p.id) ? 'checked' : ''}/> ${escapeHtml(p.name)}（省级）</label>`;
      if (cities.length) {
        const selN = cities.filter(c => set.has(c.id)).length;
        html += `<span class="muted" style="margin-left:auto;font-weight:400;">已选市 ${selN}/${cities.length}</span>`;
      }
      html += `</div>`;
      matchCities.forEach(c => {
        html += `<label class="dd-city"><input type="checkbox" class="dd-check" data-rid="${c.id}" ${set.has(c.id) ? 'checked' : ''}/> ${escapeHtml(c.name)}</label>`;
      });
      html += `</div>`;
    });
    list.innerHTML = html || '<div class="muted" style="padding:12px">无匹配地区</div>';
    document.getElementById('region-dd-btn').textContent = `已选 ${State.mainRegionIds.length} 个地区`;
  }

  function applyRegionAction(act) {
    if (act === 'js') {
      State.mainRegionIds = [DATA.provinces.find(p => p.name === '江苏省').id].concat(DATA.cities.filter(c => c.province === '江苏省').map(c => c.id));
    } else if (act === 'allProv') {
      State.mainRegionIds = DATA.provinces.map(p => p.id);
    } else if (act === 'allCity') {
      State.mainRegionIds = DATA.cities.map(c => c.id);
    } else if (act === 'clear') {
      State.mainRegionIds = [];
    }
  }

  // ---------- 左侧指标树 ----------
  function renderSidebar() {
    const sel = new Set(State.mainIndicators);
    document.getElementById('ind-sel-count').textContent = sel.size;
    let html = '';
    CFG.GROUPS.forEach(g => {
      const items = CFG.INDICATORS.filter(i => i.group === g.key);
      const cnt = items.filter(i => sel.has(i.key)).length;
      const open = openGroups.has(g.key);
      html += `<div class="ind-group-head ${open ? 'open' : ''}" data-gtoggle="${g.key}">
        <span class="arrow">▸</span><span class="gdot"></span>${escapeHtml(g.name)}<span class="gcount">${cnt}/${items.length}</span>
      </div>`;
      html += `<div class="ind-list ${open ? 'open' : ''}" data-gbody="${g.key}">`;
      if (open) {
        html += `<div style="padding:6px 14px 2px;display:flex;gap:10px;"><button class="mini-outline" data-gall="${g.key}">全选本组</button><button class="mini-outline" data-gnone="${g.key}">清空本组</button></div>`;
      }
      items.forEach(it => {
        const ck = sel.has(it.key);
        const tip = `<b>${escapeHtml(it.label)}（${escapeHtml(it.unit)}）</b><br>${escapeHtml(it.formula)}<div class="gt-src">指标来源：${escapeHtml(it.source)}</div>`;
        html += `<label class="ind-item ${ck ? 'checked' : ''}">
          <input type="checkbox" class="ind-check" data-key="${it.key}" ${ck ? 'checked' : ''}/>
          <span class="iname" title="${escapeHtml(it.label)}">${escapeHtml(it.label)}</span>
          <span class="iunit">${escapeHtml(it.unit)}</span>
          <span class="qmark" data-tip="${escapeHtml(tip).replace(/"/g, '&quot;')}">?</span>
          <span class="chk">${ck ? '✓' : ''}</span>
        </label>`;
      });
      html += `</div>`;
    });
    document.getElementById('ind-groups').innerHTML = html;
  }

  // ---------- 主表渲染 ----------
  function currentIndicators() {
    const sel = new Set(State.mainIndicators);
    return CFG.INDICATORS.filter(i => sel.has(i.key));
  }

  function cellHtml(regId, y, ind) {
    const c = APP.compute(regId, y, ind.key);
    if (c.val === null) return `<span class="muted" title="${escapeHtml(c.note || '缺失')}">—</span>`;
    const strong = APP.REG_MAP[regId].level === 'province' ? ' strong' : '';
    const noteAttr = c.note ? ` data-tip="${escapeHtml(c.note)}" style="cursor:help"` : '';
    const starHtml = c.star ? `<span class="star" data-tip="${escapeHtml(c.note || '估算或替代口径值')}">*</span>` : '';
    return `<span class="val${strong}"${noteAttr}>${fmt(c.val, ind.dec)}${starHtml}</span>${APP.triHtml(regId, y, ind)}`;
  }

  function sortIcon(key, y) {
    if (!State.sortCol || State.sortCol.key !== key || State.sortCol.y !== y) return '<span class="sort-icon">↕</span>';
    return `<span class="sort-icon" style="color:#1e90d6">${State.sortDir === 'desc' ? '▼' : '▲'}</span>`;
  }

  function renderMainTable() {
    const years = State.mainYears.slice().sort((a, b) => a - b);
    const regs = orderedSelectedRegions();
    const inds = currentIndicators();
    const M = inds.length;
    const primaryYear = years[years.length - 1];

    const barHtml = years.length === 1
      ? `<b>${regs.length}</b>个地区 × <b>${M}</b>项指标 · ${years[0]} 年`
      : `<b>${regs.length}</b>个地区 × <b>${M}</b>项指标（×${years.length}年） · ${years.join('、')} 年`;
    document.getElementById('table-count').innerHTML = barHtml;
    document.getElementById('table-summary-text').textContent = `排序状态：${State.sortCol ? (CFG.IND_MAP[State.sortCol.key].label + ' ' + State.sortCol.y + '年 ' + (State.sortDir === 'desc' ? '降序' : '升序')) : '默认按省份/城市顺序'}`;

    if (!regs.length || !inds.length) {
      document.getElementById('main-table-scroll').innerHTML = `<div style="padding:60px;text-align:center;color:#8a97a4">请至少选择 1 个地区和 1 项指标（可点击左侧「重置为经济财政」快速恢复默认）</div>`;
      return;
    }

    let rows = regs.slice();
    if (State.sortCol) {
      const { key, y } = State.sortCol;
      const dir = State.sortDir === 'desc' ? -1 : 1;
      rows.sort((ra, rb) => {
        const va = APP.valOf(ra.id, y, key), vb = APP.valOf(rb.id, y, key);
        if (va === null && vb === null) return 0;
        if (va === null) return 1;
        if (vb === null) return -1;
        return (va - vb) * dir;
      });
    }

    let thead = '';
    const thInd = (ind, y) => `<th class="sortable" data-skey="${ind.key}" data-syear="${y}" title="点击排序：${escapeHtml(ind.formula)}">${escapeHtml(ind.label)} ${sortIcon(ind.key, y)}<br><span style="font-weight:400;color:#6b8498;font-size:11px">（${escapeHtml(ind.unit)}）</span></th>`;
    if (years.length === 1) {
      thead = `<thead><tr><th class="region-col">地区<span class="en">REGION</span></th>${inds.map(i => thInd(i, years[0])).join('')}</tr></thead>`;
    } else {
      thead = `<thead><tr class="grouphead"><th class="region-col" rowspan="2">地区<span class="en">REGION</span></th>${years.map(y => `<th colspan="${M}">${y} 年</th>`).join('')}</tr><tr class="subhead">${years.map(y => inds.map(i => thInd(i, y)).join('')).join('')}</tr></thead>`;
    }

    const tbodyRows = rows.map(r => {
      const tag = r.level === 'province' ? '<span class="reg-tag prov-tag">省级</span>' : `<span class="reg-tag">${escapeHtml(r.province)}</span>`;
      let tds = '';
      years.forEach(y => { inds.forEach(ind => { tds += `<td>${cellHtml(r.id, y, ind)}</td>`; }); });
      return `<tr><td class="region-col"><span class="reg-name">${escapeHtml(r.name)}</span>${tag}</td>${tds}</tr>`;
    }).join('');

    document.getElementById('main-table-scroll').innerHTML = `<table class="data-table">${thead}<tbody>${tbodyRows}</tbody></table>`;
  }

  // ---------- 地市透视 ----------
  function renderPivotControls() {
    const pSel = document.getElementById('pivot-prov-sel');
    pSel.innerHTML = DATA.provinces.map(p => {
      const hasC = DATA.cities.some(c => c.province === p.name);
      return `<option value="${escapeHtml(p.name)}" ${p.name === State.pivotProvince ? 'selected' : ''} ${hasC ? '' : 'disabled'}>${escapeHtml(p.name)}${hasC ? '' : '（无下辖地市行）'}</option>`;
    }).join('');
    const ySel = document.getElementById('pivot-year-sel');
    ySel.innerHTML = APP.YEARS.map(y => `<option value="${y}" ${y === State.pivotYear ? 'selected' : ''}>${y} 年</option>`).join('');
    const metrics = ['narrowRate2', 'broadRate', 'ctzDebt', 'perCtz', 'ctzYoy', 'cagr3', 'gpb', 'fund', 'land', 'intToLand', 'intToFin', 'loanCover', 'gdpGrowth', 'finSelf'];
    document.getElementById('pivot-metric-sel').innerHTML = metrics.map(k => `<option value="${k}" ${k === State.pivotMetric ? 'selected' : ''}>${escapeHtml(CFG.IND_MAP[k].label)}（${escapeHtml(CFG.IND_MAP[k].unit)}）</option>`).join('');
  }

  function renderPivot() {
    const prov = State.pivotProvince, y = State.pivotYear;
    const cities = DATA.cities.filter(c => c.province === prov);
    const box = document.getElementById('pivot-content');
    pivotCharts.forEach(ch => { try { ch.dispose(); } catch (e) {} });
    pivotCharts = [];
    if (!cities.length) { box.innerHTML = `<div class="card" style="padding:40px">该地区无下辖地级市条目。</div>`; return; }
    if (!window.echarts) {
      box.innerHTML = `<div class="card" style="padding:30px 16px;text-align:center;color:#5b6f80;font-size:13px;line-height:1.8">图表组件加载中（首次加载约需几秒），完成后自动显示…<br>上方筛选条件可先选好。</div>`;
      return;
    }

    const mInd = CFG.IND_MAP[State.pivotMetric];
    const debts = cities.map(c => APP.valOf(c.id, y, 'ctzDebt')).filter(v => v !== null);
    const nrates = cities.map(c => APP.valOf(c.id, y, 'narrowRate2')).filter(v => v !== null);
    const pcVals = cities.map(c => APP.valOf(c.id, y, 'perCtz')).filter(v => v !== null);
    const lands = cities.map(c => APP.valOf(c.id, y, 'land')).filter(v => v !== null);
    const debtSum = debts.reduce((a, b) => a + b, 0);
    const landSum = lands.reduce((a, b) => a + b, 0);
    const nHighLand = cities.filter(c => (APP.valOf(c.id, y, 'intToLand') || 0) > 100).length;
    const p50Rate = APP.median(nrates);

    const kpis = [
      ['下辖地级市数量', cities.length + ' 个', '华西库收录口径'],
      ['地市发债城投有息债务合计', fmt(debtSum, 0) + ' 亿元', '仅加总有值地市，非省级口径'],
      ['窄口径债务率中位数', fmt(p50Rate, 1) + '%', '城投有息债务 / 两项收入'],
      ['人均有息债务中位数', fmt(APP.median(pcVals), 2) + ' 万元/人', '2025年缺人口用2024人口*'],
      ['土地出让收入合计（DM）', fmt(landSum, 0) + ' 亿元', `已披露 ${lands.length}/${cities.length} 市`],
      ['估算利息/土地 > 100% 地市', nHighLand + ' 个', '融资成本假设 ' + (State.finCost * 100).toFixed(2) + '%']
    ];
    const kpiHtml = `<div class="pivot-kpis">${kpis.map(k => `<div class="kpi-card"><div class="kpi-label">${k[0]}</div><div class="kpi-value">${k[1]}</div><div class="kpi-sub">${k[2]}</div></div>`).join('')}</div>`;

    const cols = [
      ['ctzDebt', '城投有息债务(亿元)', 2], ['gpb', '一般预算收入(亿元)', 2], ['fund', '政府性基金(亿元)', 2],
      ['narrowRate2', '窄口径债务率(%)', 1], ['broadRate', '宽口径债务率(%)', 1], ['perCtz', '人均有息(万元/人)', 2],
      ['ctzYoy', '债务同比(%)', 2], ['cagr3', '近三年CAGR(%)', 2], ['intToLand', '利息/土地(%)', 1], ['loanCover', '贷款/利息(×)', 2]
    ];
    const tableRows = cities.slice().sort((a, b) => (APP.valOf(b.id, y, State.pivotMetric) ?? -Infinity) - (APP.valOf(a.id, y, State.pivotMetric) ?? -Infinity));
    const trHtml = tableRows.map((c, i) => {
      const tds = cols.map(([k, , dec]) => {
        const r = APP.compute(c.id, y, k);
        const st = k === 'narrowRate2' && r.val !== null ? ` style="background:rgba(235,80,80,${Math.min(0.35, Math.max(0, r.val / 2500))})"` : '';
        return `<td${st}><span class="val">${fmt(r.val, dec)}${r.star ? '<span class="star">*</span>' : ''}</span></td>`;
      }).join('');
      return `<tr><td class="c">${i + 1}</td><td class="l"><b>${escapeHtml(c.name)}</b></td>${tds}</tr>`;
    }).join('');

    box.innerHTML = `${kpiHtml}
      <div class="pivot-charts">
        <div class="chart-card"><h4>${escapeHtml(prov)} 各地市 · ${escapeHtml(mInd.label)}（${escapeHtml(mInd.unit)}）排名 · ${y}年</h4><div class="chart-box" id="pivot-bar"></div></div>
        <div class="chart-card"><h4>规模 × 负担 对比散点（气泡=估算利息）</h4><div class="chart-box" id="pivot-scatter"></div></div>
      </div>
      <div class="table-card"><div class="table-toolbar">明细表（按主比较指标降序排列）</div><div class="table-scroll" style="max-height:520px;min-height:200px">
        <table class="heat-table"><thead><tr><th>排名</th><th class="l">地市</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${trHtml}</tbody></table>
      </div></div>`;

    // Bar chart
    const barSorted = cities.filter(c => APP.valOf(c.id, y, mInd.key) !== null).sort((a, b) => APP.valOf(b.id, y, mInd.key) - APP.valOf(a.id, y, mInd.key)).reverse();
    const barCh = echarts.init(document.getElementById('pivot-bar'));
    barCh.setOption({
      grid: { left: 95, right: 70, top: 20, bottom: 40 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: p => {
        const c = barSorted[p[0].dataIndex];
        return `<b>${escapeHtml(c.name)}</b><br>${escapeHtml(mInd.label)}：${fmt(APP.valOf(c.id, y, mInd.key), mInd.dec)} ${mInd.unit}`;
      } },
      xAxis: { type: 'value', splitLine: { lineStyle: { color: '#eef3f7' } } },
      yAxis: { type: 'category', data: barSorted.map(c => c.short), axisLabel: { fontSize: 11 } },
      dataZoom: barSorted.length > 18 ? [{ type: 'inside', yAxisIndex: 0 }, { type: 'slider', yAxisIndex: 0, width: 12, right: 6, startValue: 0, endValue: 17 }] : [],
      series: [{
        type: 'bar', barMaxWidth: 18,
        data: barSorted.map(c => ({ value: Number(APP.valOf(c.id, y, mInd.key).toFixed(3)), itemStyle: { color: mInd.key.includes('Rate') || mInd.key.includes('land') ? '#e07a6a' : '#3f9ad8', borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: 'right', fontSize: 10.5, formatter: o => fmt(o.value, mInd.dec > 1 ? 1 : mInd.dec) }
      }]
    });
    pivotCharts.push(barCh);

    // Scatter chart
    const scCh = echarts.init(document.getElementById('pivot-scatter'));
    const scPts = cities.filter(c => APP.valOf(c.id, y, 'ctzDebt') !== null && APP.valOf(c.id, y, 'narrowRate2') !== null).map(c => ({
      name: c.short,
      value: [APP.valOf(c.id, y, 'ctzDebt'), APP.valOf(c.id, y, 'narrowRate2'), APP.valOf(c.id, y, 'estInterest') || 10],
      full: c
    }));
    const medX = APP.median(scPts.map(p => p.value[0])), medY = APP.median(scPts.map(p => p.value[1]));
    scCh.setOption({
      grid: { left: 62, right: 24, top: 30, bottom: 50 },
      tooltip: {
        formatter: p => {
          const c = p.data.full;
          return `<b>${escapeHtml(c.name)}</b><br>有息债务：${fmt(p.value[0], 1)} 亿元<br>窄口径债务率：${fmt(p.value[1], 1)}%<br>估算利息：${fmt(p.value[2], 1)} 亿元`;
        }
      },
      xAxis: { type: 'value', name: '有息债务(亿元)', nameLocation: 'middle', nameGap: 28, splitLine: { lineStyle: { color: '#eef3f7' } } },
      yAxis: { type: 'value', name: '窄口径债务率(%)', nameGap: 22, splitLine: { lineStyle: { color: '#eef3f7' } } },
      series: [{
        type: 'scatter',
        data: scPts,
        symbolSize: v => Math.max(7, Math.min(46, Math.sqrt(v[2]) * 1.5)),
        itemStyle: { color: 'rgba(46,140,200,0.65)', borderColor: '#fff', borderWidth: 1.5 },
        label: { show: true, formatter: '{b}', position: 'top', fontSize: 10, color: '#536575' },
        labelLayout: { hideOverlap: true },
        markLine: {
          silent: true, symbol: 'none', lineStyle: { type: 'dashed', color: '#8b9aa8' },
          label: { fontSize: 11, color: '#5d6f7e', formatter: p => p.name },
          data: [
            { xAxis: medX, name: '债务P50 ' + fmt(medX, 0), label: { position: 'insideEndTop' } },
            { yAxis: medY, name: '比率P50 ' + fmt(medY, 0) + '%', label: { position: 'insideEndTop' } }
          ]
        }
      }]
    });
    pivotCharts.push(scCh);
  }

  function refreshMain() {
    renderYearButtons();
    renderRegionPanel();
    renderSidebar();
    renderMainTable();
  }

  function bindMainEvents() {
    document.getElementById('year-group').addEventListener('click', e => {
      const btn = e.target.closest('.year-btn');
      if (!btn) return;
      const y = Number(btn.dataset.year);
      const idx = State.mainYears.indexOf(y);
      if (idx >= 0) { if (State.mainYears.length > 1) State.mainYears.splice(idx, 1); }
      else State.mainYears.push(y);
      State.mainYears.sort((a, b) => a - b);
      renderYearButtons();
      renderMainTable();
    });

    const ddBtn = document.getElementById('region-dd-btn'), ddPanel = document.getElementById('region-dd-panel');
    ddBtn.addEventListener('click', e => { e.stopPropagation(); ddPanel.classList.toggle('open'); });
    document.addEventListener('click', e => { if (!ddPanel.contains(e.target) && e.target !== ddBtn) ddPanel.classList.remove('open'); });
    document.getElementById('region-search').addEventListener('input', renderRegionPanel);
    document.querySelector('.dd-actions').addEventListener('click', e => {
      const b = e.target.closest('button[data-ract]');
      if (!b) return;
      applyRegionAction(b.dataset.ract);
      renderRegionPanel();
      renderMainTable();
    });
    document.getElementById('region-dd-list').addEventListener('change', e => {
      const cb = e.target.closest('.dd-check');
      if (!cb) return;
      const id = cb.dataset.rid;
      const i = State.mainRegionIds.indexOf(id);
      if (cb.checked && i < 0) State.mainRegionIds.push(id);
      if (!cb.checked && i >= 0) State.mainRegionIds.splice(i, 1);
      renderRegionPanel();
      renderMainTable();
    });

    document.getElementById('ind-groups').addEventListener('click', e => {
      const gall = e.target.closest('[data-gall]'), gnone = e.target.closest('[data-gnone]');
      if (gall) {
        const gk = gall.dataset.gall;
        CFG.INDICATORS.filter(i => i.group === gk).forEach(i => { if (!State.mainIndicators.includes(i.key)) State.mainIndicators.push(i.key); });
        renderSidebar(); renderMainTable(); return;
      }
      if (gnone) {
        const gk = gnone.dataset.gnone;
        State.mainIndicators = State.mainIndicators.filter(k => CFG.IND_MAP[k].group !== gk);
        renderSidebar(); renderMainTable(); return;
      }
      const head = e.target.closest('[data-gtoggle]');
      if (head) {
        const gk = head.dataset.gtoggle;
        if (openGroups.has(gk)) openGroups.delete(gk); else openGroups.add(gk);
        renderSidebar();
      }
    });
    document.getElementById('ind-groups').addEventListener('change', e => {
      const cb = e.target.closest('.ind-check');
      if (!cb) return;
      const k = cb.dataset.key;
      const idx = State.mainIndicators.indexOf(k);
      if (cb.checked && idx < 0) State.mainIndicators.push(k);
      if (!cb.checked && idx >= 0) State.mainIndicators.splice(idx, 1);
      // 不整体重绘侧边栏，避免滚动位置跳走；仅就地更新样式与计数
      document.getElementById('ind-sel-count').textContent = State.mainIndicators.length;
      const row = cb.closest('.ind-item');
      row.classList.toggle('checked', cb.checked);
      row.querySelector('.chk').textContent = cb.checked ? '✓' : '';
      renderMainTable();
    });

    document.getElementById('ind-reset').addEventListener('click', () => {
      State.mainIndicators = CFG.DEFAULT_SELECTED.slice();
      openGroups.add('econ');
      renderSidebar(); renderMainTable();
    });
    document.getElementById('ind-clear').addEventListener('click', () => {
      State.mainIndicators = [];
      renderSidebar(); renderMainTable();
    });

    document.getElementById('main-table-scroll').addEventListener('click', e => {
      const th = e.target.closest('th.sortable');
      if (!th) return;
      const key = th.dataset.skey, y = Number(th.dataset.syear);
      if (State.sortCol && State.sortCol.key === key && State.sortCol.y === y) {
        if (State.sortDir === 'desc') State.sortDir = 'asc';
        else State.sortCol = null;
      } else {
        State.sortCol = { key, y }; State.sortDir = 'desc';
      }
      renderMainTable();
    });

    document.getElementById('table-sort-reset').addEventListener('click', () => { State.sortCol = null; renderMainTable(); });

    document.getElementById('pivot-prov-sel').addEventListener('change', e => { State.pivotProvince = e.target.value; renderPivot(); });
    document.getElementById('pivot-year-sel').addEventListener('change', e => { State.pivotYear = Number(e.target.value); renderPivot(); });
    document.getElementById('pivot-metric-sel').addEventListener('change', e => { State.pivotMetric = e.target.value; renderPivot(); });
  }

  window.addEventListener('resize', () => pivotCharts.forEach(c => { try { c.resize(); } catch (e) {} }));

  window.MainTable = {
    init() {
      renderPivotControls();
      refreshMain();
      bindMainEvents();
      renderPivot();
    },
    refresh() {
      renderMainTable();
      renderPivot();
    }
  };
})();
