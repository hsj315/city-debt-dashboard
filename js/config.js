/* 指标与章节配置（纯经典脚本，兼容 file:// 离线打开） */
(function () {
  const GROUPS = [
    { key: 'econ', name: '经济财政', color: '#1e90d6' },
    { key: 'debt', name: '债务参考系', color: '#c0392b' },
    { key: 'fin', name: '金融资源', color: '#16a085' },
    { key: 'pop', name: '人口', color: '#7d5fff' }
  ];

  // kind: 'level' 显示同比红▲绿▼小三角；'rate'/'diff' 不显示三角
  const INDICATORS = [
    // 经济财政 16 项
    { key: 'gdp', group: 'econ', label: 'GDP', unit: '亿元', dec: 2, kind: 'level', source: '华西', formula: '地区生产总值（亿元），取自华西数据库对应年份。' },
    { key: 'gdpGrowth', group: 'econ', label: 'GDP增速', unit: '%', dec: 2, kind: 'rate', source: '华西', formula: '地区生产总值不变价同比增速（%）。' },
    { key: 'perGdp', group: 'econ', label: '人均GDP', unit: '元', dec: 0, kind: 'level', source: '华西/计算', formula: '优先取原表人均GDP；缺失年份按 GDP(亿元)×10000 ÷ 常住人口(万人) 计算。人口若为非当年最新可得值（如2025用2024人口），数值旁标 *。' },
    { key: 'gpb', group: 'econ', label: '一般公共预算收入', unit: '亿元', dec: 2, kind: 'level', source: '华西', formula: '一般公共预算收入（亿元）。注：华西注记 2025 年广东、新疆实施省以下财政体制改革，比较收入变化可参考原表可比增速。' },
    { key: 'gpbGrowth', group: 'econ', label: '一般公共预算收入增速', unit: '%', dec: 2, kind: 'rate', source: '华西', formula: '一般公共预算收入自然增速（%），取自原表自然增速列以保证各省口径一致。' },
    { key: 'tax', group: 'econ', label: '税收收入', unit: '亿元', dec: 2, kind: 'level', source: '华西', formula: '一般公共预算收入中的税收收入（亿元）。' },
    { key: 'taxShare', group: 'econ', label: '税收占比', unit: '%', dec: 2, kind: 'rate', source: '华西', formula: '税收收入 / 一般公共预算收入 × 100%。' },
    { key: 'gpbExp', group: 'econ', label: '一般公共预算支出', unit: '亿元', dec: 2, kind: 'level', source: '华西', formula: '一般公共预算支出（亿元）。' },
    { key: 'finSelf', group: 'econ', label: '财政自给率', unit: '%', dec: 2, kind: 'rate', source: '华西', formula: '一般公共预算收入 / 一般公共预算支出 × 100%。' },
    { key: 'fund', group: 'econ', label: '政府性基金收入', unit: '亿元', dec: 2, kind: 'level', source: '华西', formula: '政府性基金收入大项（亿元），注意不等同于纯土地出让收入。华西库 2025 年部分地市未披露显示「—」。' },
    { key: 'fundGrowth', group: 'econ', label: '政府性基金收入同比', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '(本年政府性基金收入 / 上年政府性基金收入 − 1) × 100%。任一缺值显示「—」。' },
    { key: 'fundDep', group: 'econ', label: '基金依赖度', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '政府性基金收入 /（一般公共预算收入 + 政府性基金收入）× 100%。' },
    { key: 'land', group: 'econ', label: '土地出让收入', unit: '亿元', dec: 2, kind: 'level', source: 'DM', formula: '土地出让收入（亿元）。由 DM 区域经济数据接口补充（原值万元÷10000），非华西库字段。' },
    { key: 'quotaSpace', group: 'econ', label: '债务限额剩余空间', unit: '亿元', dec: 2, kind: 'rate', source: '计算', formula: '地方政府债务限额 − 地方政府债务余额（亿元）。' },
    { key: 'debtToGdp', group: 'econ', label: '负债率', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '地方政府债务余额 / GDP × 100%。' },
    { key: 'quotaUse', group: 'econ', label: '债务限额使用率', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '地方政府债务余额 / 地方政府债务限额 × 100%。' },

    // 债务参考系 17 项
    { key: 'ctzDebt', group: 'debt', label: '城投有息债务', unit: '亿元', dec: 2, kind: 'level', source: '华西', formula: '省级取原表「城投有息债务」，地级市取原表「发债城投有息债务」。注意省级口径包含范围大于地市加总，省市不可直接互算占比。' },
    { key: 'govDebt', group: 'debt', label: '地方政府债务余额', unit: '亿元', dec: 2, kind: 'level', source: '华西', formula: '地方政府债务余额（一般债+专项债合计，亿元）。' },
    { key: 'govQuota', group: 'debt', label: '地方政府债务限额', unit: '亿元', dec: 2, kind: 'level', source: '华西', formula: '地方政府债务限额（亿元）。' },
    { key: 'narrowRate1', group: 'debt', label: '城投债务率1（预算口径）', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '城投有息债务 / 一般公共预算收入 × 100%。即华西原表「城投债务率」口径（分母不含政府性基金收入），对应信堡图02 高债务率列口径。' },
    { key: 'narrowRate2', group: 'debt', label: '窄口径债务率（两项收入）', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '城投有息债务 /（一般公共预算收入 + 政府性基金收入）× 100%。对应信堡图04/06 的「债务/两项收入」主口径。' },
    { key: 'broadRate', group: 'debt', label: '宽口径债务率（广义）', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '（地方政府债务余额 + 城投有息债务）/（一般公共预算收入 + 政府性基金收入）× 100%。严格对应信堡图03 宽口径公式及华西「广义债务率」。' },
    { key: 'govRate', group: 'debt', label: '政府债务率（预算口径）', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '地方政府债务余额 / 一般公共预算收入 × 100%（华西原表「政府债务率」口径）。' },
    { key: 'perCtz', group: 'debt', label: '人均有息债务', unit: '万元/人', dec: 2, kind: 'rate', source: '计算', formula: '城投有息债务(亿元) ÷ 常住人口(万人)。若当年人口未披露，采用最近可得年份常住人口（如2025用2024人口）并标 *。' },
    { key: 'ctzYoy', group: 'debt', label: '城投有息债务同比', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '(本年城投有息债务 / 上年城投有息债务 − 1) × 100%。' },
    { key: 'cagr3', group: 'debt', label: '近三年城投债务CAGR', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '(本年城投有息债务 / (t−3)年城投有息债务)^(1/3) − 1。因华西库起始于 2021 年，2021–2023 年缺基期显示「—」，2024、2025 年可算。' },
    { key: 'cagrBase', group: 'debt', label: '较2021年复合增速CAGR', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '(本年城投有息债务 / 2021年城投有息债务)^(1/(t−2021)) − 1（t>2021）。原文「近五年CAGR」需2020年基数、华西库未含，故用固定2021基期区间复合增速替代并明确标注，不冒称五年CAGR。' },
    { key: 'estInterest', group: 'debt', label: '估算利息支出', unit: '亿元', dec: 2, kind: 'level', source: '测算', formula: '城投有息债务 × 加权融资成本假设（默认 4.0%，可在页面顶部滑块调整）。仅为压力测试估算，非实际付息披露值。' },
    { key: 'intToFin', group: 'debt', label: '估算利息/综合财力', unit: '%', dec: 2, kind: 'rate', source: '测算', formula: '估算利息支出 /（一般公共预算收入 + 政府性基金收入）× 100%。对应信堡图03「估算利息支出再比综合财力」。' },
    { key: 'intToLand', group: 'debt', label: '估算利息/土地出让收入', unit: '%', dec: 2, kind: 'rate', source: '测算', formula: '估算利息支出（华西债务×融资成本）/ 土地出让收入（DM口径）× 100%。双来源计算，原文图09/10 口径。' },
    { key: 'intToGpb', group: 'debt', label: '估算利息/一般预算收入', unit: '%', dec: 2, kind: 'rate', source: '测算', formula: '估算利息支出 / 一般公共预算收入 × 100%。' },
    { key: 'loanCover', group: 'debt', label: '贷款增量/估算利息', unit: '×', dec: 2, kind: 'rate', source: '测算', formula: '（本年金融机构贷款余额 − 上年余额）/ 估算利息支出。贷款余额取自 DM（人民币贷款，缺失时用本外币并标 *），债务分子为华西口径。' },

    // 金融资源 2 项
    { key: 'loanBal', group: 'fin', label: '金融机构贷款余额', unit: '亿元', dec: 2, kind: 'level', source: 'DM', formula: '金融机构各项贷款余额（亿元）。取自 DM 区域经济数据接口（万元÷10000）；人民币贷款缺失时以本外币贷款余额替代并在数值旁标 *。' },
    { key: 'loanInc', group: 'fin', label: '贷款余额当年变动', unit: '亿元', dec: 2, kind: 'diff', source: 'DM', formula: '本年金融机构贷款余额 − 上年余额（亿元）。可正可负，负值代表信贷余额收缩。' },

    // 人口 4 项
    { key: 'pop', group: 'pop', label: '常住人口（当年披露）', unit: '万人', dec: 1, kind: 'level', source: '华西', formula: '原表当年常住人口（万人）。华西库地级市 2025 年仅合肥披露、其余缺当年值时本列显示「—」（人均指标内部使用最近可得人口并标 *）。' },
    { key: 'popYoy', group: 'pop', label: '常住人口同比', unit: '%', dec: 2, kind: 'rate', source: '计算', formula: '相邻两年均有原表常住人口原值时计算同比（%）；缺任一年原值则显示「—」，不跨年硬凑。' },
    { key: 'popDelta', group: 'pop', label: '常住人口净增减', unit: '万人', dec: 1, kind: 'diff', source: '计算', formula: '本年已披露常住人口 − 上年常住人口（万人），仅在相邻两年均有原值时计算。' },
    { key: 'perGpb', group: 'pop', label: '人均一般公共预算收入', unit: '元/人', dec: 0, kind: 'level', source: '计算', formula: '一般公共预算收入(亿元)×10000 ÷ 常住人口(万人)。人口非当年披露时标 *。' }
  ];

  const PROVINCE_COLORS = {
    '江苏省': '#2f5f87', '浙江省': '#237a76', '山东省': '#a67c43', '广东省': '#9e4f58',
    '湖北省': '#3b7d8e', '湖南省': '#6b7e5e', '安徽省': '#7d6987', '河南省': '#5b87b5',
    '四川省': '#5b5b8c', '江西省': '#3b6578', '河北省': '#7b5c7d', '贵州省': '#a95c49',
    '福建省': '#a58346', '陕西省': '#4d7e77', '云南省': '#8a6a78', '广西壮族自治区': '#336f82',
    '新疆维吾尔自治区': '#6e6543', '吉林省': '#5e768f', '辽宁省': '#6d6b78', '黑龙江省': '#4f6d7a',
    '甘肃省': '#8d7355', '山西省': '#697d8c', '海南省': '#4b8c87', '青海省': '#77879a',
    '宁夏回族自治区': '#8c6d5d', '内蒙古自治区': '#7c8063', '西藏自治区': '#7e6b5c'
  };

  const ATLAS_SECTIONS = [
    { id: 'sec-01', num: '01', en: 'FRAMEWORK', title: '建立参考系：有息债务总量 + 四象限图谱', nav: '01 建立参考系' },
    { id: 'sec-02', num: '02', en: 'PROVINCIAL', title: '省级债务压力：各省有息债务总量及债务压力', nav: '02 省级压力' },
    { id: 'sec-03', num: '03', en: 'DISTRIBUTION', title: '省内债务分布：各省有息债务分布（地市颗粒度）', nav: '03 省内分布' },
    { id: 'sec-04', num: '04', en: 'BURDEN', title: '地市债务压力：有息债务负担图谱', nav: '04 地市负担' },
    { id: 'sec-05', num: '05', en: 'PER CAPITA', title: '人均有息债务：有息债务 / 人口', nav: '05 人均债务' },
    { id: 'sec-06', num: '06', en: 'GROWTH', title: '债务复合增速：存量之外，识别扩张方向', nav: '06 债务增速' },
    { id: 'sec-07', num: '07', en: 'INTEREST COVER', title: '付息压力测算（省级）—— 利息支出 / 土地出让收入', nav: '07 省级付息' },
    { id: 'sec-08', num: '08', en: 'CITY INTEREST', title: '付息压力测算（地市）—— 利息支出 / 土地出让收入', nav: '08 地市付息' },
    { id: 'sec-09', num: '09', en: 'CREDIT SUPPORT', title: '付息压力测算 —— 金融机构贷款余额增量 / 利息支出', nav: '09 信贷覆盖' }
  ];

  window.APP_CONFIG = {
    GROUPS,
    INDICATORS,
    IND_MAP: Object.fromEntries(INDICATORS.map(i => [i.key, i])),
    DEFAULT_SELECTED: INDICATORS.filter(i => i.group === 'econ').map(i => i.key),
    PROVINCE_COLORS,
    ATLAS_SECTIONS,
    FALLBACK_COLOR: '#8fa3b0'
  };
})();
