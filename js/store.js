/* 状态管理与指标计算（统一在内存计算衍生指标，明确来源与估算标记） */
(function () {
  const DATA = window.APP_DATA;
  const CFG = window.APP_CONFIG;
  const YEARS = DATA.meta.years.map(Number);

  const State = {
    finCost: DATA.meta.defaultCost || 0.04,
    atlasYear: DATA.meta.defaultYear || 2025,
    atlasCreditTab: 'province', // province | city
    atlasHighlightMode07: 'zhejiang', // zhejiang | doubleHigh
    mapLabelMode: 'ratio', // ratio | debt
    mainTab: 'table', // table | pivot
    mainYears: [DATA.meta.defaultYear || 2025],
    mainCompareYears: false,
    mainRegionIds: [],
    mainIndicators: CFG.DEFAULT_SELECTED.slice(),
    sortCol: null,
    sortDir: 'desc',
    pivotProvince: '浙江省',
    pivotYear: 2025,
    pivotMetric: 'narrowRate2'
  };

  // 默认选中：江苏省 + 下辖 13 个地级市（对齐原图 14 个地区）
  const jsProv = DATA.provinces.find(p => p.name === '江苏省');
  if (jsProv) State.mainRegionIds.push(jsProv.id);
  DATA.cities.filter(c => c.province === '江苏省').forEach(c => State.mainRegionIds.push(c.id));

  const REG_MAP = {};
  DATA.provinces.concat(DATA.cities).forEach(r => { REG_MAP[r.id] = r; });

  const memo = new Map();
  let memoEpoch = 0;
  function invalidateMemo() { memo.clear(); memoEpoch++; }

  function N(v) { return typeof v === 'number' && Number.isFinite(v) ? v : null; }
  function b(regId, y) { return (DATA.base[regId] && DATA.base[regId][String(y)]) || {}; }
  function d(regId, y) { return (DATA.dm[regId] && DATA.dm[regId][String(y)]) || {}; }

  function divPct(a, bVal) {
    if (a === null || bVal === null || bVal === 0) return null;
    return (a / bVal) * 100;
  }
  function pctChange(curr, prev) {
    if (curr === null || prev === null || prev === 0) return null;
    return (curr / prev - 1) * 100;
  }

  function popInfo(regId, y) {
    const by = b(regId, y);
    if (N(by.pop) !== null) return { val: by.pop, yearUsed: y, est: false };
    let bestYear = null;
    // 优先不晚于目标年份的最近人口，其次全局最近年份
    YEARS.forEach(yy => {
      if (N(b(regId, yy).pop) !== null) {
        if (bestYear === null) bestYear = yy;
        else if (yy <= y && bestYear > y) bestYear = yy;
        else if (yy <= y && bestYear <= y && yy > bestYear) bestYear = yy;
        else if (yy > y && bestYear > y && yy < bestYear) bestYear = yy;
      }
    });
    if (bestYear === null) return { val: null, yearUsed: null, est: true };
    return { val: b(regId, bestYear).pop, yearUsed: bestYear, est: bestYear !== y };
  }

  function compute(regId, y, key) {
    const ck = regId + '|' + y + '|' + key;
    if (memo.has(ck)) return memo.get(ck);

    const cur = b(regId, y);
    const prev = b(regId, y - 1);
    const dc = d(regId, y);
    const dp = d(regId, y - 1);
    let val = null, star = false, note = '';

    const ctz = N(cur.ctzDebt), gpb = N(cur.gpb), fund = N(cur.fund), gov = N(cur.govDebt), quota = N(cur.govQuota), gdp = N(cur.gdp);
    const finSum = (gpb !== null && fund !== null) ? (gpb + fund) : null;
    const estInt = ctz !== null ? ctz * State.finCost : null;

    switch (key) {
      case 'gdp': val = gdp; break;
      case 'gdpGrowth': val = N(cur.gdpGrowth); break;
      case 'perGdp':
        if (N(cur.perGdpRaw) !== null) { val = cur.perGdpRaw; }
        else if (gdp !== null) { const p = popInfo(regId, y); if (p.val) { val = gdp * 10000 / p.val; star = p.est; if (p.est) note = `人口采用${p.yearUsed}年常住人口估算`; } }
        break;
      case 'gpb': val = gpb; break;
      case 'gpbGrowth': val = N(cur.gpbGrowth); break;
      case 'tax': val = N(cur.tax); break;
      case 'taxShare': val = N(cur.taxShare); break;
      case 'gpbExp': val = N(cur.gpbExp); break;
      case 'finSelf': val = N(cur.finSelf); break;
      case 'fund': val = fund; break;
      case 'fundGrowth': val = pctChange(fund, N(prev.fund)); break;
      case 'fundDep': val = (fund !== null && finSum) ? (fund / finSum) * 100 : null; break;
      case 'land': val = N(dc.land); break;
      case 'quotaSpace': val = (quota !== null && gov !== null) ? quota - gov : null; break;
      case 'debtToGdp': val = (gov !== null && gdp) ? (gov / gdp) * 100 : null; break;
      case 'quotaUse': val = (gov !== null && quota) ? (gov / quota) * 100 : null; break;

      case 'ctzDebt': val = ctz; break;
      case 'govDebt': val = gov; break;
      case 'govQuota': val = quota; break;
      case 'narrowRate1': val = (ctz !== null && gpb) ? (ctz / gpb) * 100 : null; break;
      case 'narrowRate2': val = (ctz !== null && finSum && finSum > 0) ? (ctz / finSum) * 100 : null; break;
      case 'broadRate': val = ((ctz !== null && gov !== null && finSum && finSum > 0) ? ((gov + ctz) / finSum) * 100 : null); break;
      case 'govRate': val = (gov !== null && gpb) ? (gov / gpb) * 100 : null; break;
      case 'perCtz': {
        if (ctz !== null) { const p = popInfo(regId, y); if (p.val) { val = ctz / p.val; star = p.est; if (p.est) note = `人口采用${p.yearUsed}年常住人口`; } }
        break;
      }
      case 'ctzYoy': val = pctChange(ctz, N(prev.ctzDebt)); break;
      case 'cagr3': {
        const c3 = N(b(regId, y - 3).ctzDebt);
        val = (y - 3 >= YEARS[0] && ctz && c3 && c3 > 0) ? (Math.pow(ctz / c3, 1 / 3) - 1) * 100 : null;
        if (val === null && y - 3 < YEARS[0]) note = `缺${y - 3}年基期数据`;
        break;
      }
      case 'cagrBase': {
        const c0 = N(b(regId, 2021).ctzDebt);
        val = (y > 2021 && ctz && c0 && c0 > 0) ? (Math.pow(ctz / c0, 1 / (y - 2021)) - 1) * 100 : null;
        if (y === 2021) note = '基期年';
        break;
      }
      case 'estInterest': val = estInt; break;
      case 'intToFin': val = (estInt !== null && finSum && finSum > 0) ? (estInt / finSum) * 100 : null; break;
      case 'intToLand': {
        const land = N(dc.land);
        val = (estInt !== null && land && land > 0) ? (estInt / land) * 100 : null;
        note = '分子债务为华西口径，分母土地为DM口径';
        break;
      }
      case 'intToGpb': val = (estInt !== null && gpb && gpb > 0) ? (estInt / gpb) * 100 : null; break;
      case 'loanCover': {
        const l1 = N(dc.loan), l0 = N(dp.loan);
        if (l1 !== null && l0 !== null && estInt && estInt > 0) {
          val = (l1 - l0) / estInt;
          star = dc.loanBasis === 'fcy' || dp.loanBasis === 'fcy';
          note = '贷款为DM口径（含增量），债务为华西口径';
        } else if (l1 === null || l0 === null) { note = 'DM贷款余额缺失'; }
        break;
      }

      case 'loanBal':
        val = N(dc.loan);
        star = val !== null && dc.loanBasis === 'fcy';
        if (star) note = '本外币贷款余额（人民币项缺失替代）';
        break;
      case 'loanInc': {
        const l1 = N(dc.loan), l0 = N(dp.loan);
        if (l1 !== null && l0 !== null) { val = l1 - l0; star = dc.loanBasis === 'fcy' || dp.loanBasis === 'fcy'; }
        break;
      }

      case 'pop': val = N(cur.pop); break;
      case 'popYoy': val = (N(cur.pop) !== null && N(prev.pop) !== null) ? pctChange(cur.pop, prev.pop) : null; break;
      case 'popDelta': val = (N(cur.pop) !== null && N(prev.pop) !== null) ? (cur.pop - prev.pop) : null; break;
      case 'perGpb': {
        if (gpb !== null) { const p = popInfo(regId, y); if (p.val) { val = gpb * 10000 / p.val; star = p.est; if (p.est) note = `人口采用${p.yearUsed}年`; } }
        break;
      }
      default: val = null;
    }
    if (val !== null && !Number.isFinite(val)) val = null;
    const res = { val, star, note };
    memo.set(ck, res);
    return res;
  }

  function valOf(regId, y, key) { return compute(regId, y, key).val; }

  function fmt(v, dec) {
    if (v === null || v === undefined || Number.isNaN(v)) return '—';
    return Number(v).toLocaleString('zh-CN', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
  }

  function triHtml(regId, y, ind) {
    if (ind.kind !== 'level') return '';
    const a = compute(regId, y, ind.key).val;
    const bPrev = compute(regId, y - 1, ind.key).val;
    const chg = pctChange(a, bPrev);
    if (chg === null || !Number.isFinite(chg)) return '';
    const up = chg >= 0;
    const color = up ? '#e5534b' : '#1e9e6a';
    const arrow = up ? '▲' : '▼';
    const mag = Math.abs(chg).toFixed(1);
    return `<span class="tri" style="color:${color}" title="同比变动 ${up ? '+' : '-'}${mag}%">${arrow}<i>${mag}</i></span>`;
  }

  function median(arr) {
    const a = arr.filter(v => v !== null && v !== undefined && Number.isFinite(v)).slice().sort((x, y) => x - y);
    if (!a.length) return null;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  function quantileScaleColor(value, min, max, stops) {
    // stops: [[pos0..1, [r,g,b]], ...]
    if (value === null || !Number.isFinite(value) || max === min) return 'transparent';
    const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
    for (let i = 0; i < stops.length - 1; i++) {
      const [p0, c0] = stops[i], [p1, c1] = stops[i + 1];
      if (t >= p0 && t <= p1) {
        const k = p1 === p0 ? 0 : (t - p0) / (p1 - p0);
        const c = c0.map((v, idx) => Math.round(v + (c1[idx] - v) * k));
        return `rgb(${c[0]},${c[1]},${c[2]})`;
      }
    }
    const last = stops[stops.length - 1][1];
    return `rgb(${last[0]},${last[1]},${last[2]})`;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function setFinCost(v) {
    State.finCost = v;
    invalidateMemo();
  }

  window.APP = {
    DATA, CFG, State, REG_MAP, YEARS,
    compute, valOf, fmt, triHtml, median, quantileScaleColor, escapeHtml, popInfo,
    setFinCost, invalidateMemo,
    allRegions: DATA.provinces.concat(DATA.cities)
  };
})();
