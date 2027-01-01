/* 主程序：Tab 切换、全局融资成本联动、页脚说明、图表库按需/闲时加载 */
(function () {
  const { DATA, State } = window.APP;
  let atlasRendered = false;

  const libPromises = {};
  function loadScriptOnce(src, testFn) {
    if (testFn && testFn()) return Promise.resolve(true);
    if (libPromises[src]) return libPromises[src];
    libPromises[src] = new Promise(resolve => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve(testFn ? !!testFn() : true);
      s.onerror = () => {
        delete libPromises[src];
        resolve(false);
      };
      document.head.appendChild(s);
    });
    return libPromises[src];
  }

  function ensureECharts() {
    return loadScriptOnce('vendor/echarts.min.js', () => !!window.echarts);
  }
  function ensureGeo() {
    return ensureECharts().then(ok => ok ? loadScriptOnce('data/china_geo.js', () => !!window.CHINA_GEOJSON) : false);
  }
  function fireResize() {
    window.dispatchEvent(new Event('resize'));
  }

  function brandAndFooter() {
    const nP = DATA.provinces.length, nC = DATA.cities.length;
    document.getElementById('brand-sub').textContent =
      `${nP} 省级行政区 · 华西库收录 ${nC} 个地级市 · ${window.APP.YEARS[0]}–${window.APP.YEARS[window.APP.YEARS.length - 1]} 年 · 经济财政 / 债务参考系 / 金融资源 / 人口`;

    document.getElementById('footer-note').innerHTML = `
      <div><b>数据来源与口径声明</b></div>
      <div>1. 经济、财政、政府债、发债城投有息债务、人口来自《华西宏观固收：2021–2025 年省、市、区县经济财政债务数据库》（更新 2026-05-06）。华西库共收录 <b>${nP} 个省级、${nC} 个地级市</b>（非全国全部地级行政区；4 个直辖市仅有省级条目）。</div>
      <div>2. 土地出让收入与金融机构贷款余额补充自 DM 城投区域经济数据接口（万元换算为亿元）。凡涉及土地或贷款的指标，分子有息债务均为华西口径、分母/增量为 DM 口径，悬浮窗与图注已注明；部分地市 2025 年人民币贷款余额缺失时回退使用本外币贷款余额并标 <span class="star">*</span>。</div>
      <div>3. 估算利息支出 = 有息债务 × 加权融资成本假设（默认 4.00%，与原信堡图测算结果交叉验证一致），可在右上角滑块调节（2%–6%），全部派生指标与四象限实时联动。</div>
      <div>4. 四象限图中的「高 / 低」均以当年样本中位数（P50）划分，是相对比较而非绝对信用风险阈值。本站仅作研究方法与可视化演示，不构成投资建议。</div>`;
  }

  function switchTab(tab) {
    document.querySelectorAll('.main-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById('view-' + tab).classList.add('active');
    State.mainTab = tab;
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (tab === 'atlas') {
      const libsReady = !!(window.echarts && window.CHINA_GEOJSON);
      if (!atlasRendered) {
        window.Atlas.init();
        atlasRendered = true;
      } else {
        window.Atlas.renderAll();
      }
      if (!libsReady) {
        ensureGeo().then(() => {
          if (State.mainTab === 'atlas') { window.Atlas.renderAll(); setTimeout(fireResize, 60); }
        });
      }
    } else if (tab === 'pivot') {
      const hasEc = !!window.echarts;
      window.MainTable.refresh();
      if (!hasEc) {
        ensureECharts().then(ok => {
          if (ok && State.mainTab === 'pivot') { window.MainTable.refresh(); setTimeout(fireResize, 60); }
        });
      }
    } else {
      window.MainTable.refresh();
    }
    setTimeout(fireResize, 60);
  }

  function init() {
    brandAndFooter();
    window.MainTable.init();
    window.__bootDone = true;
    const bst = document.getElementById('boot-status');
    if (bst) bst.style.display = 'none';

    // 首屏数据渲染完成后，闲时后台依次预载 ECharts 和地图 GeoJSON（不抢首屏带宽）
    setTimeout(() => {
      ensureECharts()
        .then(() => loadScriptOnce('data/china_geo.js', () => !!window.CHINA_GEOJSON))
        .then(() => {
          if (State.mainTab === 'pivot') { window.MainTable.refresh(); setTimeout(fireResize, 60); }
          else if (State.mainTab === 'atlas' && atlasRendered) { window.Atlas.renderAll(); setTimeout(fireResize, 60); }
        });
    }, 1200);

    document.querySelectorAll('.main-tab').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    const slider = document.getElementById('fin-cost-slider');
    const costLabel = document.getElementById('fin-cost-val');
    let pending = null;
    function applyCost(val) {
      const pct = Number(val);
      costLabel.textContent = pct.toFixed(2) + '%';
      window.APP.setFinCost(pct / 100);
      if (pending) cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        pending = null;
        window.MainTable.refresh();
        if (State.mainTab === 'atlas' && atlasRendered) window.Atlas.renderAll();
      });
    }
    slider.addEventListener('input', e => applyCost(e.target.value));
    document.getElementById('fin-cost-reset').addEventListener('click', () => {
      slider.value = '4';
      applyCost(4);
    });

    // 手机端指标筛选折叠按钮（桌面端 CSS 隐藏该按钮）
    const side = document.getElementById('ind-sidebar');
    const mBtn = document.getElementById('ind-mobile-toggle');
    if (side && mBtn) {
      const syncLabel = () => {
        const open = side.classList.contains('mobile-open');
        const n = State.mainIndicators.length;
        mBtn.textContent = open ? `收起指标筛选 ▲（已选 ${n}/39）` : `展开指标筛选（已选 ${n}/39）▼`;
      };
      mBtn.addEventListener('click', () => {
        side.classList.toggle('mobile-open');
        syncLabel();
      });
      document.getElementById('ind-groups').addEventListener('click', () => setTimeout(syncLabel, 0));
      const cntEl = document.getElementById('ind-sel-count');
      if (cntEl && typeof MutationObserver !== 'undefined') new MutationObserver(syncLabel).observe(cntEl, { childList: true, characterData: true, subtree: true });
      syncLabel();
    }

    // 支持 URL 参数直达指定视图/年份/章节（如 index.html?tab=atlas&y=2025&sec=sec-07 或 #pivot）
    const qs = new URLSearchParams(location.search);
    const tabQ = qs.get('tab') || (location.hash === '#pivot' || location.hash === '#atlas' ? location.hash.slice(1) : null);
    const yQ = Number(qs.get('y'));
    if (yQ && window.APP.YEARS.includes(yQ)) {
      State.atlasYear = yQ;
      State.pivotYear = yQ;
      State.mainYears = [yQ];
    }
    const tabToOpen = tabQ && ['table', 'pivot', 'atlas'].includes(tabQ) ? tabQ : null;
    if (tabToOpen && tabToOpen !== 'table') switchTab(tabToOpen);
    else window.MainTable.refresh();

    const secQ = qs.get('sec') || (!tabQ && location.hash && location.hash.startsWith('#sec-') ? location.hash.slice(1) : null);
    if (secQ) {
      if (State.mainTab !== 'atlas') switchTab('atlas');
      setTimeout(() => {
        const el = document.getElementById(secQ);
        if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 120);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
