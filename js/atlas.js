/* 债务参考系专题图谱 01–09 */
(function () {
  const APP = window.APP;
  const { DATA, CFG, State } = APP;
  const { fmt, escapeHtml, median } = APP;
  const chartCache = {};

  function getEcharts(domId) {
    if (!window.echarts) return null;
    const dom = document.getElementById(domId);
    if (!dom) return null;
    let ch = chartCache[domId];
    if (ch && (ch.isDisposed() || ch.getDom() !== dom || !ch.getDom().isConnected)) {
      try { ch.dispose(); } catch (e) {}
      ch = null;
    }
    if (!ch) {
      dom.innerHTML = '';
      ch = echarts.init(dom);
      chartCache[domId] = ch;
    }
    ch.clear();
    ch.resize();
    return ch;
  }

  function provShort(name) {
    const map = { '内蒙古自治区': '内蒙古', '广西壮族自治区': '广西', '西藏自治区': '西藏', '宁夏回族自治区': '宁夏', '新疆维吾尔自治区': '新疆' };
    if (map[name]) return map[name];
    return name.replace(/省$/, '').replace(/市$/, '');
  }

  function sectionFrame(sec) {
    const secMeta = CFG.ATLAS_SECTIONS.find(s => s.id === sec.id);
    return `
      <div class="atlas-title-row">
        <h2 class="atlas-title">${sec.id === 'sec-01' ? '01 债务参考系：建立参考系与指标口径' : `${secMeta.num} 债务参考系：${escapeHtml(secMeta.title.includes('：') ? secMeta.title.split('：').slice(1).join('：') : secMeta.title)}`}</h2>
        <span class="atlas-en">${escapeHtml(secMeta.en)}</span>
      </div>
      <div class="sec-body" data-body="${sec.id}" style="margin-top:14px"></div>
      <div class="atlas-foot">
        <span>债务参考系 · 统一口径比较，非信用评分替代 · 数据来源见各表悬浮说明</span>
        <span class="pg">专题章节 ${secMeta.num} / 09</span>
      </div>`;
  }

  // ---------- 01 指标口径表 ----------
  function renderSec01() {
    const costPct = (State.finCost * 100).toFixed(2);
    const ok = '<span class="formula-src">本看板已接入</span>';
    const no = '<span class="formula-src" style="background:#f6efe5;color:#9a6b25">原文框架项 · 当前库未接入（仅列口径）</span>';
    const rows = [
      ['规模与负担', [
        `宽口径债务率 =（政府债务余额 + 发债城投有息债务）/ 综合财力（一般公共预算收入 + 政府性基金收入）${ok}`,
        `窄口径债务率 = 发债城投有息债务 / 综合财力（本看板表内亦称“债务/两项收入”；另单列城投债务/一般预算收入的“城投债务率1”）${ok}`,
        `人均有息债务 = 发债城投有息债务 / 常住人口（万元/人）${ok}`,
        `债务复合增速：当年同比、近三年 CAGR（2024 年起可算）；受 2021 年起始基期限制，以“较 2021 年复合增速”列示区间扩张，不冒称五年 CAGR${ok}`
      ]],
      ['付息缺口', [
        `估算利息支出 = 有息债务 × 加权融资成本（当前假设 <b>${costPct}</b>%，顶部滑块可调），再比综合财力${ok}`,
        `利息支出 / 土地出让收入（分子债务：华西口径；分母土地出让收入：DM 口径）${ok}`,
        `金融机构贷款余额当年变动 / 估算利息支出（分子债务：华西口径；贷款增量：DM 口径）${ok}`
      ]],
      ['期限结构', [
        `1 年内到期城投债占比${no}`,
        `2027 年 6 月后到期及行权城投债规模${no}`
      ]],
      ['再融资环境', [
        `城投债净融资额${no}`,
        `是否出现取消 / 推迟发行${no}`
      ]],
      ['事件记录', [
        `非标逾期、商票逾期（票交所披露）、定融兑付危机、技术性违约、涉诉记录等——按区域全量统计（含非发债主体），并记录最终处置方式${no}`
      ]]
    ];
    document.querySelector('[data-body="sec-01"]').innerHTML = `
      <div class="atlas-subnote">债务参考系同时覆盖<b>规模与负担、付息缺口、期限结构、再融资环境和事件记录</b>。当前网页已接入前五类中可由数据支撑的计算项；期限结构、再融资环境、事件记录按原文框架完整保留口径说明，不用估算值冒充实数。</div>
      <table class="formula-table">
        <thead><tr><th style="width:160px">模块</th><th>指标与口径</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td class="mod">${r[0]}</td><td>${r[1].map(x => `<div class="formula-line">${x}</div>`).join('')}</td></tr>`).join('')}</tbody>
      </table>
      <div class="card" style="margin-top:18px;padding:14px 18px;font-size:13px;line-height:1.9;background:#f8fbfe">
        <b>口径纪律说明（复刻研究必读）</b>
        <div>① 主数据来自华西宏观固收 2021–2025 数据库：<b>31 个省级行政区 + 258 个地级市</b>（华西库实际收录范围，非全国 333 个地级行政区全量；北京/上海/天津/重庆 4 直辖市无下辖地市行，在省级视图中完整呈现）。</div>
        <div>② 华西省级债务列为「城投有息债务」，市级债务列为「发债城投有息债务」，实测省级明显大于下辖地市加总（含省级平台与统计范围差异），本看板省、市分开按各层原值计算，不拿城市加总冒充省值。</div>
        <div>③ 07/08/09 三张四象限图的分母（土地出让收入）与贷款增量补充自 DM 接口；人口在 2025 年普遍未披露时使用 2024 年常住人口计算并标 <b>*</b>。原图的「高/低」均以样本中位数 P50 为界，并非绝对风险红线。</div>
      </div>`;
  }

  // ---------- 02 省级地图 + 表 ----------
  const mapProvFull = {};
  DATA.provinces.forEach(p => { mapProvFull[p.name] = p; });

  function renderSec02() {
    const y = State.atlasYear;
    const list = DATA.provinces.map(p => {
      return {
        p, debt: APP.valOf(p.id, y, 'ctzDebt'), gpb: APP.valOf(p.id, y, 'gpb'),
        fund: APP.valOf(p.id, y, 'fund'), ratio: APP.valOf(p.id, y, 'narrowRate2'), broad: APP.valOf(p.id, y, 'broadRate')
      };
    });
    const ratios = list.map(d => d.ratio).filter(v => v !== null);
    const maxR = ratios.length ? Math.max(...ratios) : 500;
    const maxCap = Math.max(500, Math.ceil(maxR / 100) * 100);
    const sorted = list.slice().sort((a, b) => (b.ratio ?? -1) - (a.ratio ?? -1));

    const body = document.querySelector('[data-body="sec-02"]');
    body.innerHTML = `
      <div class="atlas-subnote">以城投有息债务除以一般公共预算收入与政府性基金收入之和（窄口径债务率），观察债务相对于地方综合财力的体量。<b>当前年份：${y} 年</b>；高比率本身不等于高风险，仍需结合产业税源、金融资源、资产盘活能力与省级统筹机制检验。</div>
      <div class="map-table-grid">
        <div class="map-panel">
          <div class="map-title-inner">城投有息债务 /（一般预算收入 + 政府性基金收入） <span style="font-size:13px;color:#6c7c8a">（${y}年）</span></div>
          <div style="text-align:center;margin:8px 0">
            <button class="mini-outline map-lbl-btn" data-m="ratio" style="${State.mapLabelMode === 'ratio' ? 'background:#e3f2fd;border-color:#7fc2ea' : ''}">地图标签：债务率(%)</button>
            <button class="mini-outline map-lbl-btn" data-m="debt" style="${State.mapLabelMode === 'debt' ? 'background:#e3f2fd;border-color:#7fc2ea' : ''}">地图标签：有息债务(亿)</button>
          </div>
          <div class="map-box" id="prov-map"></div>
          <div class="map-legend-note">
            <span style="font-weight:600">债务 / 两项收入（%）</span>
            <div style="flex:1">
              <div class="colorbar-grad" style="width:100%"></div>
              <div class="bar-ticks" style="display:flex;justify-content:space-between;font-size:11px;color:#7a8895;margin-top:3px">
                <span>0</span><span>${fmt(maxCap * 0.2, 0)}</span><span>${fmt(maxCap * 0.4, 0)}</span><span>${fmt(maxCap * 0.6, 0)}</span><span>${fmt(maxCap * 0.8, 0)}</span><span>${fmt(maxCap, 0)}+</span>
              </div>
            </div>
            <span>颜色越深，比值越高</span>
          </div>
        </div>
        <div class="sticky-wrap">
          <table class="heat-table">
            <thead><tr><th>排名</th><th class="l">省级地区</th><th>城投有息债务<br>(亿元)</th><th>一般公共预算<br>收入(亿元)</th><th>政府性基金<br>收入(亿元)</th><th>两项收入<br>合计(亿元)</th><th>债务/两项<br>收入</th></tr></thead>
            <tbody>${sorted.map((r, i) => {
              const finSum = (r.gpb !== null && r.fund !== null) ? r.gpb + r.fund : null;
              const stDebt = r.debt !== null ? ` style="${APP.quantileScaleColor ? '' : ''}background:rgba(230,70,70,${Math.max(0, Math.min(0.28, (r.debt - 800) / 260000))})"` : '';
              return `<tr><td class="c">${i + 1}</td><td class="l">${escapeHtml(r.p.name)}</td>
                <td${stDebt}><b>${fmt(r.debt, 2)}</b></td><td>${fmt(r.gpb, 2)}</td><td>${fmt(r.fund, 2)}</td><td>${fmt(finSum, 2)}</td>
                <td style="${Components.cellStyle(r.ratio, 0, maxCap, 'div')}" ><b>${r.ratio === null ? '—' : fmt(r.ratio, 2) + '%'}</b></td></tr>`;
            }).join('')}</tbody>
          </table>
        </div>
      </div>`;

    body.querySelectorAll('.map-lbl-btn').forEach(btn => btn.addEventListener('click', () => {
      State.mapLabelMode = btn.dataset.m;
      renderSec02();
    }));

    if (!window.echarts || !window.CHINA_GEOJSON) {
      document.getElementById('prov-map').innerHTML = '<div class="boot-loading" style="padding:60px 12px;text-align:center">地图组件加载中…其余章节数据已就绪，可直接向下查看</div>';
      return;
    }
    echarts.registerMap('china', window.CHINA_GEOJSON);
    const ch = getEcharts('prov-map');
    if (!ch) return;
    const data = list.map(r => ({
      name: r.p.name,
      value: r.ratio === null ? null : Number(r.ratio.toFixed(2)),
      debt: r.debt
    }));
    ch.setOption({
      tooltip: {
        trigger: 'item',
        formatter: p => {
          const reg = mapProvFull[p.name];
          if (!reg) return escapeHtml(p.name) + '<br>当前库无数据';
          const it = list.find(x => x.p.id === reg.id);
          const finSum = it.gpb !== null && it.fund !== null ? it.gpb + it.fund : null;
          return `<b>${escapeHtml(reg.name)}</b>（${y}年）<br/>城投有息债务：${fmt(it.debt, 2)} 亿元<br/>一般公共预算收入：${fmt(it.gpb, 2)} 亿元<br/>政府性基金收入：${fmt(it.fund, 2)} 亿元<br/>两项收入合计：${fmt(finSum, 2)} 亿元<br/>债务/两项收入：<b>${it.ratio === null ? '—' : fmt(it.ratio, 2) + '%'}</b><br/>宽口径债务率（含政府债）：${it.broad === null ? '—' : fmt(it.broad, 1) + '%'}<br/><span style="color:#8a97a4;font-size:11px">拖动可缩放平移；左下含南海诸岛附图</span>`;
        }
      },
      visualMap: {
        show: false, min: 0, max: maxCap,
        inRange: { color: ['#dce8ea', '#f3eed8', '#f3c98b', '#e67e50', '#c84136', '#8c1a22'] },
        outOfRange: { color: '#c84b40' }
      },
      series: [{
        name: '债务/两项收入',
        type: 'map', map: 'china', roam: true, zoom: 1.05, scaleLimit: { min: 1, max: 8 },
        label: {
          show: true, fontSize: 10.5, fontWeight: 700, color: '#333b45', lineHeight: 13,
          formatter: function (p) {
            const reg = mapProvFull[p.name];
            if (!reg) return '';
            if (State.mapLabelMode === 'debt') return provShort(p.name) + '\n' + (p.data && p.data.debt !== null ? fmt(p.data.debt, 0) : '—');
            return provShort(p.name) + '\n' + (p.value !== null && p.value !== undefined ? Number(p.value).toFixed(1) : '—');
          }
        },
        itemStyle: { areaColor: '#eef2f4', borderColor: '#ffffff', borderWidth: 1 },
        emphasis: { label: { color: '#000', fontWeight: 800 }, itemStyle: { areaColor: '#f6c445' } },
        data
      }]
    });
  }

  // ---------- Treemap 通用（纯 SVG squarify） ----------
  function buildTreemap(domId, mode) {
    const y = State.atlasYear;
    const provs = DATA.provinces.filter(p => DATA.cities.some(c => c.province === p.name));
    const groups = [];
    provs.forEach(p => {
      const cities = DATA.cities.filter(c => c.province === p.name && (APP.valOf(c.id, y, 'ctzDebt') || 0) > 0);
      const base = CFG.PROVINCE_COLORS[p.name] || CFG.FALLBACK_COLOR;
      const rates = cities.map(c => APP.valOf(c.id, y, 'narrowRate2')).filter(v => v !== null).sort((a, b) => a - b);
      const rankT = (v) => {
        if (v === null || !rates.length) return 0.4;
        let idx = rates.findIndex(r => r >= v);
        if (idx < 0) idx = rates.length - 1;
        return rates.length > 1 ? idx / (rates.length - 1) : 0.5;
      };
      const children = cities.map(c => {
        const debt = APP.valOf(c.id, y, 'ctzDebt');
        const rate = APP.valOf(c.id, y, 'narrowRate2');
        const gpb = APP.valOf(c.id, y, 'gpb'), fund = APP.valOf(c.id, y, 'fund');
        let color = base;
        if (mode === 'burden') {
          const t = rankT(rate);
          color = t <= 0.5
            ? Components.mixHex(Components.mixHex(base, '#ffffff', 0.32), base, t * 2)
            : Components.mixHex(base, '#122c40', (t - 0.5) * 0.5);
        }
        const tipHtml = `<b>${escapeHtml(c.name)}</b>（${escapeHtml(p.name)} · ${y}年）<br>发债城投有息债务：${fmt(debt, 2)} 亿元<br>窄口径债务率：${rate === null ? '—' : fmt(rate, 2) + '%'}<br>一般公共预算收入：${fmt(gpb, 2)} 亿元<br>政府性基金收入：${fmt(fund, 2)} 亿元<br>债务当年同比：${fmt(APP.valOf(c.id, y, 'ctzYoy'), 2)}%<br><span style="color:#8b9aa8;font-size:11px">颜色基色区分省份；标签气泡面积不适用本图（面积=债务）</span>`;
        return { name: c.short, fullName: c.name, value: debt, debt, rate, color, tipHtml };
      });
      const sumDebt = children.reduce((s, x) => s + x.value, 0);
      groups.push({ provShort: p.short, provFull: p.name, color: base, sum: sumDebt, cityCount: cities.length, children });
    });
    const tmH = window.innerWidth <= 768 ? 540 : (mode === 'dist' ? 780 : 800);
    window.TreemapSVG.render(document.getElementById(domId), { groups, mode, height: tmH, sid: domId });
  }

  function renderSec03() {
    const y = State.atlasYear;
    document.querySelector('[data-body="sec-03"]').innerHTML = `
      <div class="atlas-subnote">方块面积展示各地市<b>发债城投有息债务</b>规模，每个大色块为一个省，右上角标注该省已收录地市的债务合计与城数。<b>当前年份：${y} 年</b>。注：华西库收录 258 个地级市，4 个直辖市无下辖地市行（未纳入本图），省表口径与地市加总口径不同、不作混算。</div>
      <div class="treemap-box" id="treemap-dist" style="height:780px"></div>
      <div class="treemap-note">提示：点击任一省块可局部放大下钻该省地市；点击上方面包屑返回全国。右侧标签若方块过小会自动隐藏，悬浮色块可查看完整数值。</div>`;
    buildTreemap('treemap-dist', 'dist');
  }

  function renderSec04() {
    const y = State.atlasYear;
    const cities = DATA.cities.map(c => {
      const debt = APP.valOf(c.id, y, 'ctzDebt'), gpb = APP.valOf(c.id, y, 'gpb'), fund = APP.valOf(c.id, y, 'fund');
      return { c, debt, gpb, fund, finSum: (gpb !== null && fund !== null) ? gpb + fund : null, rate: APP.valOf(c.id, y, 'narrowRate2') };
    }).filter(x => x.rate !== null).sort((a, b) => b.rate - a.rate);
    const top20 = cities.slice(0, 20);
    const maxRate = cities.length ? cities[0].rate : 1000;

    document.querySelector('[data-body="sec-04"]').innerHTML = `
      <div class="atlas-subnote">（方块面积代表城投有息债务规模，颜色在同一省色系内深浅代表债务负担：债务率越高颜色越深；未填列政府性基金收入的地市债务率显示“—”；<b>当前年份：${y} 年</b>）</div>
      <div class="flex-pair">
        <div>
          <div class="treemap-box" id="treemap-burden" style="height:800px"></div>
          <div class="treemap-note" style="font-weight:600;color:#333">公式：城投有息债务 /（一般预算收入 + 政府性基金收入）</div>
        </div>
        <div>
          <div style="font-weight:800;font-size:15px;margin-bottom:8px">地市窄口径债务率 TOP 20（${y}年）</div>
          <div class="sticky-wrap" style="max-height:800px">
            <table class="heat-table">
              <thead><tr><th>排名</th><th class="l">省份</th><th class="l">地市</th><th>城投有息<br>债务</th><th>一般公共<br>预算收入</th><th>政府性<br>基金收入</th><th>债务率</th></tr></thead>
              <tbody>${top20.map((r, i) => `<tr><td class="c">${i + 1}</td><td class="l">${escapeHtml(r.c.province)}</td><td class="l"><b>${escapeHtml(r.c.name)}</b></td><td>${fmt(r.debt, 2)}</td><td>${fmt(r.gpb, 2)}</td><td>${fmt(r.fund, 2)}</td><td style="${Components.cellStyle(r.rate, 0, Math.max(600, maxRate * 0.8), 'red')}"><b>${fmt(r.rate, 2)}%</b></td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>
      </div>`;
    buildTreemap('treemap-burden', 'burden');
  }

  // ---------- 05 人均有息债务 ----------
  function renderSec05() {
    const y = State.atlasYear;
    const provRows = DATA.provinces.map(p => {
      const debt = APP.valOf(p.id, y, 'ctzDebt');
      const pi = APP.popInfo(p.id, y);
      const per = APP.valOf(p.id, y, 'perCtz');
      const top5 = DATA.cities.filter(c => c.province === p.name).map(c => ({ c, v: APP.valOf(c.id, y, 'perCtz') })).filter(x => x.v !== null).sort((a, b) => b.v - a.v).slice(0, 5);
      return { p, debt, pi, per, top5 };
    }).sort((a, b) => (b.per ?? -1) - (a.per ?? -1));

    const cityRows = DATA.cities.map(c => ({ c, debt: APP.valOf(c.id, y, 'ctzDebt'), pi: APP.popInfo(c.id, y), per: APP.valOf(c.id, y, 'perCtz') })).filter(x => x.per !== null).sort((a, b) => b.per - a.per);
    const top20 = cityRows.slice(0, 20);
    const allPer = cityRows.map(x => x.per);
    const pMin = Math.min(...allPer), pMax = Math.max(...allPer);

    document.querySelector('[data-body="sec-05"]').innerHTML = `
      <div class="atlas-subnote">人均指标提供了另一种标准化视角，衡量区域债务与人口规模的相对关系。单位：万元/人。注：2025 年华西库普遍尚未填列常住人口，人均值以 <b>*</b> 标注表示采用最近可得人口（一般为 2024 年常住人口）。<b>当前年份：${y} 年</b></div>
      <div class="sec05-grid">
        <div class="percap-wrap sticky-wrap" style="max-height:850px">
          <table class="heat-table" style="min-width:1020px">
            <thead><tr>
              <th>排名</th><th class="l">省份</th><th>有息债务<br>(亿元)</th><th>人口<br>(万人)</th><th>人均有息<br>债务</th>
              <th>第1地市</th><th>第1人均</th><th>第2地市</th><th>第2人均</th><th>第3地市</th><th>第3人均</th><th>第4地市</th><th>第4人均</th><th>第5地市</th><th>第5人均</th>
            </tr></thead>
            <tbody>${provRows.map((r, i) => {
              let cells = '';
              for (let k = 0; k < 5; k++) {
                const t = r.top5[k];
                cells += t ? `<td class="c">${escapeHtml(t.c.short)}</td><td style="${Components.cellStyle(t.v, 0, Math.max(25, pMax * 0.8), 'percap')}" title="${escapeHtml(t.c.name)}"><b>${fmt(t.v, 1)}</b></td>` : '<td></td><td></td>';
              }
              return `<tr><td class="c">${i + 1}</td><td class="l">${escapeHtml(r.p.name)}</td><td>${fmt(r.debt, 1)}</td><td>${fmt(r.pi.val, 1)}${r.pi.est ? '<span class="star">*</span>' : ''}</td>
                <td style="${Components.cellStyle(r.per, 0, Math.max(12, pMax * 0.35), 'percap')}"><b>${fmt(r.per, 1)}</b></td>${cells}</tr>`;
            }).join('')}</tbody>
          </table>
        </div>
        <div>
          <div style="font-weight:800;font-size:15px;margin-bottom:8px">地市人均有息债务 TOP 20（${y}年）</div>
          <div class="sticky-wrap" style="max-height:850px">
            <table class="heat-table">
              <thead><tr><th>排名</th><th class="l">地市</th><th class="l">省份</th><th>有息债务<br>(亿元)</th><th>人口<br>(万人)</th><th>人均有息<br>(万元/人)</th></tr></thead>
              <tbody>${top20.map((r, i) => `<tr><td class="c">${i + 1}</td><td class="l"><b>${escapeHtml(r.c.name)}</b></td><td class="l">${escapeHtml(r.c.province)}</td><td>${fmt(r.debt, 1)}</td><td>${fmt(r.pi.val, 1)}${r.pi.est ? '<span class="star">*</span>' : ''}</td><td style="${Components.cellStyle(r.per, 0, Math.max(25, pMax * 0.85), 'percap')}"><b>${fmt(r.per, 1)}</b></td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>
      </div>`;
  }

  // ---------- 06 债务复合增速 ----------
  function renderSec06() {
    const y = State.atlasYear;
    const provs = DATA.provinces.map(p => ({
      p, yoy: APP.valOf(p.id, y, 'ctzYoy'), c3: APP.valOf(p.id, y, 'cagr3'), cb: APP.valOf(p.id, y, 'cagrBase')
    }));
    // 按近三年 CAGR 排序（缺基期年份按当年同比排）
    const useC3 = provs.some(x => x.c3 !== null);
    const sorted = provs.slice().sort((a, b) => ((useC3 ? b.c3 : b.yoy) ?? -999) - ((useC3 ? a.c3 : a.yoy) ?? -999));

    const provCityC3 = DATA.provinces.map(p => {
      const cs = DATA.cities.filter(c => c.province === p.name).map(c => ({ c, v: APP.valOf(c.id, y, 'cagr3') })).filter(x => x.v !== null).sort((a, b) => b.v - a.v).slice(0, 5);
      return { p, cs };
    });

    document.querySelector('[data-body="sec-06"]').innerHTML = `
      <div class="atlas-subnote">增速的意义在于提示债务变化的方向和速度：高增速需要追问债务投向与新增财力。红粉代表正增长、绿色代表负增长、蓝色代表较大幅度收缩。因华西库始于 2021 年，<b>近三年 CAGR 仅在 ${y >= 2024 ? '当前年份（' + y + '年）可算' : '2024 年及以后可算（当前 ' + y + ' 年缺 t−3 基期）'}</b>，左表另设固定 2021 基期的复合增速列作参考。<b>当前年份：${y} 年</b></div>
      <div class="cagr-grid">
        <div class="sticky-wrap" style="max-height:860px">
          <table class="heat-table">
            <thead><tr><th>序号</th><th class="l">省份</th><th>${y}年同比</th><th>近三年CAGR</th><th>较2021年<br>复合CAGR</th></tr></thead>
            <tbody>${sorted.map((r, i) => `<tr><td class="c">${i + 1}</td><td class="l">${escapeHtml(provShort(r.p.name))}</td>
              <td style="${Components.cellStyle(r.yoy, -20, 20, 'cagr')}">${r.yoy === null ? '—' : fmt(r.yoy, 2) + '%'}</td>
              <td style="${Components.cellStyle(r.c3, -20, 20, 'cagr')}">${r.c3 === null ? '—' : fmt(r.c3, 2) + '%'}</td>
              <td style="${Components.cellStyle(r.cb, -15, 15, 'cagr')}">${r.cb === null ? '—' : fmt(r.cb, 2) + '%'}</td></tr>`).join('')}</tbody>
          </table>
        </div>
        <div>
          <div style="font-weight:700;font-size:14px;margin-bottom:6px">各省内部 · 地市近三年债务增速前五（仅列华西已收录且当年可算 CAGR 的地市）</div>
          <div class="sticky-wrap" style="max-height:825px">
            <table class="heat-table">
              <thead><tr><th class="l">省份</th><th class="l">TOP1</th><th>CAGR</th><th class="l">TOP2</th><th>CAGR</th><th class="l">TOP3</th><th>CAGR</th><th class="l">TOP4</th><th>CAGR</th><th class="l">TOP5</th><th>CAGR</th></tr></thead>
              <tbody>${provCityC3.map(r => {
                let tds = '';
                for (let k = 0; k < 5; k++) {
                  const it = r.cs[k];
                  tds += it ? `<td class="l">${escapeHtml(it.c.short)}</td><td style="${Components.cellStyle(it.v, -20, 35, 'cagr')}">${fmt(it.v, 2)}%</td>` : '<td></td><td></td>';
                }
                return `<tr><td class="l"><b>${escapeHtml(provShort(r.p.name))}</b></td>${tds}</tr>`;
              }).join('')}</tbody>
            </table>
          </div>
        </div>
      </div>`;
  }

  // ---------- 07 / 08 / 09 四象限图 ----------
  function quadTooltipHtml(p, y, mode) {
    const i = p.info;
    const rows = [
      ['城投有息债务', fmt(i.debt, 1) + ' 亿元'],
      ['一般公共预算收入', fmt(i.gpb, 1) + ' 亿元'],
      ['政府性基金收入', fmt(i.fund, 1) + ' 亿元'],
      ['估算利息支出', fmt(i.estInt, 1) + ' 亿元'],
      ['利息/两项收入', (i.intFin === null ? '—' : fmt(i.intFin, 1) + '%')],
      mode === 'land' ? ['利息/土地出让收入', (i.yVal === null ? '—' : fmt(i.yVal, 1) + '%')] : ['贷款增量/估算利息', (i.yVal === null ? '—' : fmt(i.yVal, 2) + '×')],
      ['土地出让收入(DM)', fmt(i.land, 1) + ' 亿元'],
      ['贷款余额变动(DM)', (i.loanInc === null ? '—' : fmt(i.loanInc, 1) + ' 亿元')],
      ['债务当年同比', (i.yoy === null ? '—' : fmt(i.yoy, 2) + '%')]
    ];
    return `<div class="qt-title">${escapeHtml(p.fullName)}（${y}年）</div><table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
      <div style="margin-top:6px;font-size:11px;color:#778894">债务：华西口径；土地/贷款：DM 口径<br/>加权融资成本假设 ${(State.finCost * 100).toFixed(2)}%</div>`;
  }

  function getQuadPoints(level, mode) {
    const y = State.atlasYear;
    const regs = level === 'province' ? DATA.provinces : DATA.cities;
    const pts = [];
    regs.forEach(r => {
      const debt = APP.valOf(r.id, y, 'ctzDebt');
      const estInt = APP.valOf(r.id, y, 'estInterest');
      const land = APP.valOf(r.id, y, 'land');
      const loanInc = APP.valOf(r.id, y, 'loanInc');
      const loanBal = APP.valOf(r.id, y, 'loanBal');
      const ratio = APP.valOf(r.id, y, 'intToLand');
      const cover = APP.valOf(r.id, y, 'loanCover');
      const yVal = mode === 'land' ? ratio : cover;
      if (debt === null || debt <= 0 || estInt === null || yVal === null || !Number.isFinite(yVal)) return;
      if (mode === 'land' && (land === null || land <= 0 || ratio <= 0)) return;
      pts.push({
        id: r.id, name: level === 'province' ? provShort(r.name) : r.short, fullName: r.name, level,
        x: debt, y: yVal, interest: estInt,
        info: {
          debt, gpb: APP.valOf(r.id, y, 'gpb'), fund: APP.valOf(r.id, y, 'fund'),
          estInt, intFin: APP.valOf(r.id, y, 'intToFin'), land, ratio, loanInc, loanBal,
          yVal, yoy: APP.valOf(r.id, y, 'ctzYoy')
        }
      });
    });
    return pts;
  }

  function renderQuadBlock(domSvgId, listDomId, legendDomId, mode, level) {
    const y = State.atlasYear;
    const pts = getQuadPoints(level, mode);
    const p50X = median(pts.map(p => p.x));
    const p50Y = median(pts.map(p => p.y));

    let highlightFn, legendRedText, colorOf, maxLabels;
    if (mode === 'land') {
      if (level === 'province') {
        legendRedText = State.atlasHighlightMode07 === 'zhejiang' ? '红色 = 浙江（重点标注）' : '红色 = 双高地区（债务与比率均高于 P50）';
        highlightFn = p => State.atlasHighlightMode07 === 'zhejiang' ? p.fullName === '浙江省' : (p50X !== null && p50Y !== null && p.x >= p50X && p.y >= p50Y);
        colorOf = p => highlightFn(p) ? '#ad4652' : '#a3b5c5';
      } else {
        legendRedText = '红色 = 双高地区（右上半区）';
        highlightFn = p => (p50X !== null && p50Y !== null && p.x >= p50X && p.y >= p50Y);
        colorOf = p => highlightFn(p) ? '#ad4652' : '#a3b5c5';
      }
      maxLabels = level === 'province' ? 22 : 24;
    } else {
      legendRedText = '';
      colorOf = p => Components.coverColor(p.y);
      maxLabels = level === 'province' ? 22 : 20;
    }

    const isLand = mode === 'land';
    const quadLabels = isLand
      ? { tl: '低存量 × 高付息压力', tr: '高存量 × 高付息压力', bl: '低存量 × 低付息压力', br: '高存量 × 低付息压力' }
      : { tl: '低存量 × 相对高覆盖', tr: '高存量 × 相对高覆盖', bl: '低存量 × 相对低覆盖', br: '高存量 × 相对低覆盖' };

    window.Quad.render(document.getElementById(domSvgId), {
      points: pts,
      yScale: isLand ? 'log' : 'asinh',
      yIsPct: isLand,
      p50X, p50Y,
      p50XLabel: p50X !== null ? `债务P50 ${fmt(p50X, 0)}亿` : '',
      p50YLabel: isLand ? (p50Y !== null ? `利息／土地P50 ${fmt(p50Y, 1)}%` : '') : (p50Y !== null ? `覆盖P50 ${fmt(p50Y, 1)}×` : ''),
      fmtP50X: v => fmt(v, 0) + '亿',
      fmtP50Y: v => isLand ? fmt(v, 1) + '%' : fmt(v, 1) + '×',
      yTickFormat: isLand ? (v => (v >= 1000 ? (v / 1000) + ',000' : v) + '%') : (v => v + '×'),
      quadLabels,
      colorOf,
      maxLabels,
      arrowToBR: !isLand,
      brBold: !isLand,
      extraLabelFilter: isLand ? null : (p => p.y < -5 || p.y > 100),
      xTitle: `${y}年城投有息债务（亿元，对数刻度）`,
      yTitle: isLand ? '估算利息／土地出让收入（%）' : '贷款增量／估算利息（倍，asinh）',
      emptyText: `${y} 年缺少足够样本绘制该图`,
      tooltip: p => quadTooltipHtml(p, y, mode)
    });

    // 右侧图例卡
    const bubbleLegend = !isLand && level === 'city' ? [20, 100, 500] : [100, 500, 2000];
    const legendHtml = `
      ${isLand ? `
        <h4>图形编码</h4>
        <div class="legend-row">
          <div>横轴：${y}年城投有息债务（对数刻度）</div>
          <div>纵轴：估算利息 / 土地出让收入（对数刻度）</div>
          <div class="legend-em">${legendRedText}</div>
          <div style="color:#6f8291">蓝灰色 = 其他地区</div>
          <div style="font-weight:700;margin-top:8px;color:#2b3946">气泡面积 = 估算利息支出（面积等比）</div>
        </div>
        ${window.Quad.legendBubblesSVG(bubbleLegend)}
      ` : `
        <h4>覆盖倍数色带</h4>
        <div class="legend-row" style="color:#7b8894;font-size:11.5px">纵轴直接表达倍数，颜色仅作辅助（asinh 刻度）</div>
        <div class="cov-ramp"></div>
        <div class="cov-ramp-labels"><span>负值</span><span>0</span><span>5×</span><span>≥20×</span></div>
        <div style="font-weight:700;margin-top:10px;color:#2b3946;font-size:12.5px">气泡面积 = 估算利息支出（面积等比）</div>
        ${window.Quad.legendBubblesSVG(bubbleLegend)}
      `}
      <div class="legend-row" style="margin-top:4px;font-size:11px;color:#8a98a5">P50 按当前样本（N=${pts.length}）动态计算；粉红名单行 = 比率 &gt;100% 或覆盖 &lt;3.5×</div>`;
    document.getElementById(legendDomId).innerHTML = legendHtml;

    // 右侧名单卡
    let listItems;
    if (isLand) {
      listItems = pts.filter(p => p50X !== null && p50Y !== null && p.x >= p50X && p.y >= p50Y).sort((a, b) => b.x - a.x);
    } else {
      listItems = pts.filter(p => p50X !== null && p50Y !== null && p.x >= p50X && p.y < p50Y).sort((a, b) => b.x - a.x);
    }

    const cardTitle = isLand ? `双高地区（${listItems.length}个）` : `高存量 × 相对低覆盖（${listItems.length}个）`;
    const cardSub = isLand
      ? '右上半区 | 按有息债务降序 | 利息／土地 | 估算利息'
      : '右下象限 | 按有息债务降序 | 覆盖倍数（粉红高亮：&lt;3.5×）';
    const rowsHtml = listItems.length ? listItems.map(p => {
      const hl = isLand ? (p.y > 100) : (p.y < 3.5);
      const rightTxt = isLand ? `${fmt(p.y, 1)}% / ${fmt(p.interest, 0)}亿` : `${fmt(p.y, 1)}×`;
      return `<div class="list-row ${hl ? 'hl' : ''}" title="${escapeHtml(p.fullName)}：有息债务 ${fmt(p.x, 0)}亿"><span class="rname">${escapeHtml(p.name)}</span><span class="rval">${rightTxt}</span></div>`;
    }).join('') : `<div class="muted" style="padding:16px;text-align:center">当前年份无样本落入该象限</div>`;

    document.getElementById(listDomId).innerHTML = `<h4>${cardTitle}</h4><div class="list-sub">${cardSub}</div><div class="list-scroll">${rowsHtml}</div>`;
  }

  function renderSec07() {
    document.querySelector('[data-body="sec-07"]').innerHTML = `
      <div class="atlas-subnote">把债务存量与「估算利息支出 / 土地出让收入」放在一起，右上方为「双高」区域。该指标超过 <b>100%</b> 意味着按假设融资成本（当前 <b>${(State.finCost * 100).toFixed(2)}%</b>）估算的利息支出已超过当年土地出让收入。土地出让收入年度波动大，极端比率需结合低基数与成交节奏复核。<b>当前年份：${yLabel()}</b></div>
      <div class="quad-layout">
        <div>
          <div style="margin-bottom:8px;font-size:12px;color:#5c6d7c">着色方式：
            <button class="mini-outline s07-hl" data-h="zhejiang" style="${State.atlasHighlightMode07 === 'zhejiang' ? 'background:#e3f2fd' : ''}">红=浙江（同原图）</button>
            <button class="mini-outline s07-hl" data-h="doubleHigh" style="${State.atlasHighlightMode07 === 'doubleHigh' ? 'background:#e3f2fd' : ''}">红=双高地区</button>
          </div>
          <div class="quad-swipe-hint">← 左右滑动查看完整四象限图；下方名单可直接看数值 →</div><div class="quad-svg-box" id="quad-07-svg"></div>
        </div>
        <div class="quad-right">
          <div class="legend-card" id="quad-07-legend"></div>
          <div class="list-card" id="quad-07-list" style="max-height:660px"></div>
        </div>
      </div>`;
    document.querySelectorAll('.s07-hl').forEach(b => b.addEventListener('click', () => {
      State.atlasHighlightMode07 = b.dataset.h;
      renderSec07();
    }));
    renderQuadBlock('quad-07-svg', 'quad-07-list', 'quad-07-legend', 'land', 'province');
  }

  function yLabel() { return State.atlasYear + ' 年'; }

  function renderSec08() {
    document.querySelector('[data-body="sec-08"]').innerHTML = `
      <div class="atlas-subnote">地市层面同时存在「高债务×高付息」与「高债务×相对低付息」。部分城市估算利息支出已达土地出让收入的数倍；极端高值常见于土地出让收入基数很小或当年成交较少的地区，应结合往年表现复核。<b>当前年份：${yLabel()}</b>，样本为华西库有土地收入覆盖的地级市。</div>
      <div class="quad-layout">
        <div class="quad-swipe-hint">← 左右滑动查看完整四象限图；下方名单可直接看数值 →</div><div class="quad-svg-box" id="quad-08-svg"></div>
        <div class="quad-right">
          <div class="legend-card" id="quad-08-legend"></div>
          <div class="list-card" id="quad-08-list" style="max-height:760px"></div>
        </div>
      </div>`;
    renderQuadBlock('quad-08-svg', 'quad-08-list', 'quad-08-legend', 'land', 'city');
  }

  function renderSec09() {
    const isProv = State.atlasCreditTab === 'province';
    document.querySelector('[data-body="sec-09"]').innerHTML = `
      <div class="atlas-subnote">金融机构贷款余额当年变动与估算利息支出之比，用于观察<b>新增信贷对利息规模的相对覆盖</b>。右下「高存量 × 相对低覆盖」是重点关注区域（贷款增量无法覆盖利息支出，或对样本中位数偏低）；「低」均相对于样本中位数 P50。纵轴使用 <b>asinh 变换刻度</b>以同时容纳负值（信贷净收缩）与高倍数。<b>当前年份：${yLabel()}</b></div>
      <div style="margin-bottom:12px">
        <div class="sub-tab-bar" style="margin-left:0">
          <button class="sub-tab-btn s09-tab ${isProv ? 'active' : ''}" data-t="province">省级视图（31省）</button>
          <button class="sub-tab-btn s09-tab ${!isProv ? 'active' : ''}" data-t="city">地市视图（华西收录地级市）</button>
        </div>
      </div>
      <div class="quad-layout">
        <div class="quad-swipe-hint">← 左右滑动查看完整四象限图；下方名单可直接看数值 →</div><div class="quad-svg-box" id="quad-09-svg"></div>
        <div class="quad-right">
          <div class="legend-card" id="quad-09-legend"></div>
          <div class="list-card" id="quad-09-list" style="max-height:760px"></div>
        </div>
      </div>`;
    document.querySelectorAll('.s09-tab').forEach(b => b.addEventListener('click', () => {
      State.atlasCreditTab = b.dataset.t;
      renderSec09();
    }));
    renderQuadBlock('quad-09-svg', 'quad-09-list', 'quad-09-legend', 'credit', State.atlasCreditTab);
  }

  let initialized = false;

  function renderAll() {
    renderSec01();
    renderSec02();
    renderSec03();
    renderSec04();
    renderSec05();
    renderSec06();
    renderSec07();
    renderSec08();
    renderSec09();
  }

  function buildSkeleton() {
    const nav = document.getElementById('atlas-nav');
    nav.innerHTML = CFG.ATLAS_SECTIONS.map((s, i) => `<button class="atlas-chip ${i === 0 ? 'active' : ''}" data-anchor="${s.id}">${s.nav}</button>`).join('') +
      `<div class="atlas-global-ctrl"><span>图谱年份</span><select class="native-sel" id="atlas-year-sel" style="padding:4px 8px;font-size:12.5px">${APP.YEARS.map(y => `<option value="${y}" ${y === State.atlasYear ? 'selected' : ''}>${y}年</option>`).join('')}</select></div>`;

    document.getElementById('atlas-sections').innerHTML = CFG.ATLAS_SECTIONS.map(s => `<div class="atlas-section" id="${s.id}">${sectionFrame({ id: s.id })}</div>`).join('');

    nav.querySelectorAll('.atlas-chip').forEach(ch => ch.addEventListener('click', () => {
      nav.querySelectorAll('.atlas-chip').forEach(c => c.classList.remove('active'));
      ch.classList.add('active');
      const target = document.getElementById(ch.dataset.anchor);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));

    document.getElementById('atlas-year-sel').addEventListener('change', e => {
      State.atlasYear = Number(e.target.value);
      renderAll();
    });

    const secObserver = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          nav.querySelectorAll('.atlas-chip').forEach(c => c.classList.toggle('active', c.dataset.anchor === en.target.id));
        }
      });
    }, { rootMargin: '-200px 0px -65% 0px', threshold: 0 });
    CFG.ATLAS_SECTIONS.forEach(s => { const el = document.getElementById(s.id); if (el) secObserver.observe(el); });

    window.addEventListener('resize', () => {
      Object.values(chartCache).forEach(ch => { try { if (!ch.isDisposed()) ch.resize(); } catch (e) {} });
    });
  }

  window.Atlas = {
    init() {
      if (!initialized) { buildSkeleton(); initialized = true; }
      renderAll();
    },
    renderAll
  };
})();
