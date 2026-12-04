/* NBA 2K27 行政办公室 —— 等效复刻模型
 * 纯逻辑，不依赖 DOM。浏览器挂到 window.FrontOffice，Node 走 module.exports。
 *
 * 说明：这不是 2K 的内部源码公式，而是按 CBA + 2K 页面行为做的等效模型。
 * 目标：同样的输入方向、同样的约束、同样的结果区间，能稳定跑出可玩的经营结果。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FrontOffice = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ============================== 常量 ============================== */

  var CBA = {
    cap: 180,
    tax: 204.9,
    firstApron: 213.6,
    secondApron: 226.1,
    minSalary: 1.36,
    maxSalary: 63,
    mle: 15.02,
    taxpayerMle: 6.06,
    roomMle: 9.37,
    // 2K 名单含双向/训练营合同，实际会超过 NBA 的 15 人上限；
    // 这里按游戏名单规模放宽到 18，交易校验仍会拦住继续超员。
    rosterMax: 18,
    rosterMin: 14
  };

  /* 提前续约独立规则层。日期按联盟赛季日计算，默认截止到常规赛末段；
   * 3/4 年上限、伯德权门槛和选项门槛对应 IPA 主程序里的
   * MAX_CONTRACT_LENGTH_3_YEARS / _4_YEARS、BirdYears、ContractOption。 */
  var CONTRACT_RULES = {
    extensionDeadlineDay: 160,
    extensionMinBirdYears: 1,
    extensionFullBirdYears: 3,
    maxExtensionYearsBird: 4,
    maxExtensionYearsNonBird: 3,
    maxExtensionYearsAt36: 2,
    extensionRaiseBird: 0.08,
    extensionRaiseNormal: 0.05,
    acceptLine: 0.68,
    counterGap: 0.10,
    considerGap: 0.12
  };

  var TEAM_MARKET = {
    NYK: 9.8, LAL: 9.6, GSW: 9.0, BOS: 8.8, CHI: 8.4, MIA: 8.0,
    PHI: 7.8, TOR: 7.6, DAL: 7.5, HOU: 7.4, ATL: 7.0, LAC: 7.0,
    BKN: 6.9, PHX: 6.8, SAC: 6.6, SAS: 6.5, POR: 6.4, DEN: 6.3,
    DET: 6.2, CLE: 6.1, MIL: 6.0, MIN: 5.9, OKC: 5.8, IND: 5.7,
    CHA: 5.6, ORL: 5.5, NOP: 5.4, UTA: 5.3, MEM: 5.2, WAS: 5.0
  };

  var CITY_CN = {
    ATL: '亚特兰大', BOS: '波士顿', BKN: '布鲁克林', CHA: '夏洛特', CHI: '芝加哥',
    CLE: '克利夫兰', DAL: '达拉斯', DEN: '丹佛', DET: '底特律', GSW: '金州',
    HOU: '休斯顿', IND: '印第安纳', LAC: '洛杉矶', LAL: '洛杉矶', MEM: '孟菲斯',
    MIA: '迈阿密', MIL: '密尔沃基', MIN: '明尼苏达', NOP: '新奥尔良', NYK: '纽约',
    OKC: '俄克拉荷马', ORL: '奥兰多', PHI: '费城', PHX: '菲尼克斯', POR: '波特兰',
    SAC: '萨克拉门托', SAS: '圣安东尼奥', TOR: '多伦多', UTA: '犹他', WAS: '华盛顿'
  };

  var RULE_CATEGORIES = [
    { key: 'cba', label: '劳资协议', weight: 0.20, bias: 0.02 },
    { key: 'draft', label: '选秀制度', weight: 0.18, bias: 0.04 },
    { key: 'playoff', label: '季后赛格式', weight: 0.16, bias: 0.00 },
    { key: 'trade', label: '交易规则', weight: 0.14, bias: 0.03 },
    { key: 'salaryCap', label: '工资帽', weight: 0.14, bias: -0.02 },
    { key: 'awards', label: '奖项评选', weight: 0.10, bias: 0.04 },
    { key: 'gamestyle', label: '比赛规则', weight: 0.08, bias: 0.01 }
  ];

  var RULE_TEMPLATES = {
    cba: [
      { title: '调整奢侈税阶梯', desc: '超过第一土豪线后的税率提高 0.5，超过第二土豪线后的税率提高 1.0。', effect: 'taxRate +0.5 / +1.0' },
      { title: '缩短最长合同年限', desc: '非母队自由球员最长合同从 4 年降到 3 年。', effect: 'maxYears -1' },
      { title: '提高底薪与新秀保障', desc: '底薪上涨 8%，首轮新秀合同保障金额上涨 5%。', effect: 'minSalary +8%' }
    ],
    draft: [
      { title: '乐透抽签改成 3-2-1', desc: '战绩最差三队获得状元签的概率改为 14%/13%/12%，后续球队平滑递减。', effect: 'lotteryOdds = 3-2-1' },
      { title: '选秀年龄下限降到 18 岁', desc: '高中毕业生可以直接参选，选秀池年轻化。', effect: 'draftAgeMin = 18' },
      { title: '次轮签允许现金购买', desc: '每支球队每年可以用现金购买一个次轮签。', effect: 'buySecondRounder = true' }
    ],
    playoff: [
      { title: '季后赛首轮改五场三胜', desc: '首轮从七场四胜改为五场三胜，冷门概率上升。', effect: 'round1 = bestOf5' },
      { title: '附加赛扩到 8 队', desc: '东西部第 7 到第 10 名全部进入附加赛，第 7/8 名有两条命。', effect: 'playInTeams = 8' },
      { title: '总决赛改 2-3-2', desc: '总决赛恢复 2-3-2 主场格式，减少旅行。', effect: 'finalsFormat = 2-3-2' }
    ],
    trade: [
      { title: '交易截止日延后一周', desc: '截止日从 2 月第 3 周延后到第 4 周，买断市场同步顺延。', effect: 'deadline +7d' },
      { title: '交易配平放宽到 130%', desc: '超帽球队接收薪资上限从 125% 提高到 130%。', effect: 'salaryMatch = 130%' },
      { title: '允许交易部分现金', desc: '交易中最多可以附带 5M 现金，计入总薪资。', effect: 'cashInTrade = 5M' }
    ],
    salaryCap: [
      { title: '工资帽平滑上涨', desc: '未来三年工资帽每年上涨 5%，避免单年暴涨。', effect: 'capGrowth = 5%' },
      { title: '第二土豪线限制升级', desc: '超过第二土豪线的球队不能使用迷你中产，也不能聚合薪资交易。', effect: 'secondApron = stricter' },
      { title: '中产特例上调', desc: '全额中产上涨 10%，奢侈税中产上涨 5%。', effect: 'mle +10%' }
    ],
    awards: [
      { title: '新增关键球员奖', desc: '表彰关键时刻得分/助攻最高的球员，计入生涯荣誉。', effect: 'newAward = Clutch POY' },
      { title: '最佳新秀不分位置', desc: '取消位置限制，纯按综合表现投票。', effect: 'ROY = noPosition' },
      { title: '防守阵容扩到 10 人', desc: '最佳防守一阵和二阵各 5 人，增加到各 5 人不变，但候选池扩大。', effect: 'AllDefense = 10' }
    ],
    gamestyle: [
      { title: '防守三秒严格执行', desc: '防守球员在禁区停留超过 3 秒即吹罚，内线防守价值上升。', effect: 'def3sec = strict' },
      { title: '教练挑战增加到 2 次', desc: '每队每场有两次挑战机会，成功保留一次。', effect: 'challenges = 2' },
      { title: '犯规上限调整为 7 次', desc: '球员 7 犯离场，比赛节奏和轮换发生变化。', effect: 'foulOut = 7' }
    ]
  };

  var TRUST_BANDS = [
    { min: 0, max: 19, key: 'fired', label: '下课边缘', color: '#ff5d5d' },
    { min: 20, max: 39, key: 'hot', label: '岌岌可危', color: '#ff9d4d' },
    { min: 40, max: 59, key: 'stable', label: '基本稳定', color: '#e8c96a' },
    { min: 60, max: 79, key: 'secure', label: '帅位稳固', color: '#74d99f' },
    { min: 80, max: 100, key: 'trusted', label: '完全信任', color: '#5ee0c0' }
  ];

  var GM_ATTRIBUTES = [
    { key: 'negotiation', label: '谈判', desc: '降低自由球员要价，提高续约成功率' },
    { key: 'scouting', label: '球探', desc: '提高新秀估值准确度和选秀命中率' },
    { key: 'analytics', label: '分析', desc: '提高交易估值与阵容适配判断' },
    { key: 'culture', label: '文化', desc: '提高球员士气与信任恢复速度' },
    { key: 'finance', label: '财务', desc: '降低奢侈税与运营成本' },
    { key: 'training', label: '训练', desc: '提高年轻球员成长速度' }
  ];

  var GM_PERKS = [
    { key: 'master_negotiator', label: '谈判大师', cost: 3, desc: '自由球员要价 -4%' },
    { key: 'cap_guru', label: '薪资帽专家', cost: 4, desc: '奢侈税账单 -8%' },
    { key: 'talent_whisperer', label: '更衣室领袖', cost: 4, desc: '球员信任每月 +1' },
    { key: 'draft_savant', label: '选秀鬼才', cost: 3, desc: '新秀潜力评估 +5' },
    { key: 'load_manager', label: '负荷管理', cost: 3, desc: '伤病概率 -10%' }
  ];

  var CITIES = [
    { key: 'atlanta', name: '亚特兰大', market: 7.0, fans: 55, cost: 0 },
    { key: 'seattle', name: '西雅图', market: 8.2, fans: 62, cost: 420 },
    { key: 'lasvegas', name: '拉斯维加斯', market: 7.8, fans: 60, cost: 380 },
    { key: 'austin', name: '奥斯汀', market: 7.2, fans: 55, cost: 300 },
    { key: 'nashville', name: '纳什维尔', market: 7.0, fans: 56, cost: 320 },
    { key: 'vancouver', name: '温哥华', market: 6.5, fans: 52, cost: 280 },
    { key: 'mexico', name: '墨西哥城', market: 6.0, fans: 50, cost: 260 },
    { key: 'pittsburgh', name: '匹兹堡', market: 6.0, fans: 50, cost: 240 }
  ];

  var STADIUMS = [
    { key: 'statefarm', name: 'State Farm Arena', capacity: 17000, prestige: 6, cost: 0 },
    { key: 'climate', name: 'Climate Pledge Arena', capacity: 18000, prestige: 8, cost: 360 },
    { key: 'sofi', name: 'SoFi Center', capacity: 18000, prestige: 9, cost: 480 },
    { key: 'msg', name: '麦迪逊广场花园', capacity: 19800, prestige: 9, cost: 520 },
    { key: 'newarena', name: '新世代球馆', capacity: 17500, prestige: 7, cost: 280 },
    { key: 'dome', name: '穹顶中心', capacity: 20000, prestige: 8, cost: 420 }
  ];

  var FIN = {
    capacity: 18000,
    homeGames: 41,
    concessionsPerFan: 12,
    merchPerFan: 6,
    parkingPerCar: 30,
    carRatio: 0.35,
    nationalTV: 85,
    travel: 8,
    staffBase: 22
  };

  /* 时代货币尺度：以 2026-27 的 180M 工资帽为 1.0。
   * 工资、转播、差旅、运营预算、员工薪水按工资帽同比例（线性）缩放；
   * 票价、人均餐饮/商品/停车、球馆造价按平方根缩放——更接近真实票价涨幅
   * （1991 票价约为 2026 的 26%，而工资帽只有 7%，线性会把票价压到 $6）。 */
  var BASE_CAP = 180;
  function moneyScale(state) {
    // 优先用 eraInfo.cap：它随赛季推进按 capScale 增长，经营数值才会跟着工资帽一起涨
    var c = state && state.eraInfo && Number(state.eraInfo.cap);
    if (!(c > 0)) c = state && state.constants && Number(state.constants.cap);
    return (c > 0 ? c : BASE_CAP) / BASE_CAP;
  }
  function priceScale(state) { return Math.sqrt(moneyScale(state)); }
  function finOf(state) {
    var s = moneyScale(state), p = priceScale(state);
    return {
      capacity: FIN.capacity, homeGames: FIN.homeGames, carRatio: FIN.carRatio,
      concessionsPerFan: round2(FIN.concessionsPerFan * p),
      merchPerFan: round2(FIN.merchPerFan * p),
      parkingPerCar: round2(FIN.parkingPerCar * p),
      nationalTV: round1(FIN.nationalTV * s),
      travel: round2(FIN.travel * s),
      staffBase: round2(FIN.staffBase * s),
      moneyScale: s, priceScale: p
    };
  }

  /* ============================== 工具 ============================== */

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function round2(v) { return Math.round(v * 100) / 100; }
  function safe(v, d) { return typeof v === 'number' && isFinite(v) ? v : (d == null ? 0 : d); }

  function hash(s) {
    var h = 2166136261;
    s = String(s || '');
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function rngFrom(seed) {
    var a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickWeighted(items, weightFn, rnd) {
    var total = 0, i;
    for (i = 0; i < items.length; i++) total += Math.max(0, weightFn(items[i]));
    var r = rnd() * total;
    for (i = 0; i < items.length; i++) {
      r -= Math.max(0, weightFn(items[i]));
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function extend(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
    }
    return target;
  }

  /* ============================== 初始化 ============================== */

  function ageFor(p) {
    var h = hash(p.n) % 100;
    // 高评分球员按“当打之年”处理，避免 95 评分的门面被随机成 33 岁。
    if (p.o >= 95) return 26 + (h % 5);
    if (p.o >= 92) return 26 + (h % 6);
    if (p.o >= 87) return 23 + (h % 8);
    return 21 + (h % 13);
  }

  function potentialFor(p, age) {
    var gap = p.o >= 92 ? 2 : p.o >= 87 ? 4 : p.o >= 80 ? 6 : 7;
    if (age <= 21) gap += 3;
    else if (age <= 24) gap += 1;
    else if (age >= 31) gap = 0;
    return Math.min(99, p.o + gap + (hash(p.n + 'pot') % 3));
  }

  function randIntBetween(rnd, min, max) {
    var a = Math.ceil(min), b = Math.floor(max);
    if (b <= a) return a;
    return a + Math.floor((rnd ? rnd() : 0.5) * (b - a + 1));
  }

  function peakRangeFor(p) {
    var h = hash((p && p.n || '') + ':peak-range');
    var pos = String(p && p.p || '');
    var base = pos.indexOf('C') === 0 ? 29 : pos.indexOf('PF') === 0 ? 28 : pos.indexOf('SF') === 0 ? 28 : 27;
    var o = p && p.o != null ? p.o : 70;
    if (o >= 92) base += 1;
    else if (o < 76) base -= 1;
    var center = clamp(base + (h % 3) - 1, 25, 31);
    var span = 2 + ((h >>> 3) % 3);
    var min = clamp(center - Math.floor(span / 2), 25, 31);
    var max = clamp(min + span, min, 33);
    return [min, max];
  }

  function potentialRangeFor(p, center) {
    var h = hash((p && p.n || '') + ':pot-range');
    var o = p && p.o != null ? p.o : 70;
    var c = clamp(Math.round(center == null ? potentialFor(p, p.age || 25) : center), 65, 99);
    var span = 2 + (h % 3);
    var min = clamp(c - Math.floor(span / 2), 65, 99);
    var max = clamp(c + Math.ceil(span / 2), min, 99);
    min = Math.max(min, clamp(o, 65, 99));
    max = Math.max(max, min);
    return [min, max];
  }

  function initState(data, opts) {
    opts = opts || {};
    var seed = opts.seed == null ? 20261128 : opts.seed;
    var rnd = rngFrom(seed);
    var capRef = Number(opts.cap) > 0 ? Number(opts.cap) : CBA.cap;
    var ms = capRef / BASE_CAP, ps = Math.sqrt(ms);
    function sc(v) { return round2(v * ms); }
    var constants = extend({}, CBA);
    if (capRef !== CBA.cap) {
      var ck = capRef / CBA.cap;
      ['cap', 'tax', 'firstApron', 'secondApron', 'minSalary', 'maxSalary', 'mle', 'taxpayerMle', 'roomMle'].forEach(function (f) {
        constants[f] = round2(CBA[f] * ck);
      });
    }
    var state = {
      seed: seed,
      season: 1,
      day: 1,
      userTeam: opts.team || 'ATL',
      constants: constants,
      contractRules: extend({}, CONTRACT_RULES),
      relocationScale: opts.relocationScale == null ? 1 : opts.relocationScale,
      teams: [],
      players: [],
      trust: { owner: 60, players: 60, agents: 55, fans: 55 },
      money: sc(620),
      finances: {
        ticket: Math.round(85 * ps),
        concessions: round2(FIN.concessionsPerFan * ps),
        merch: round2(FIN.merchPerFan * ps),
        parking: round2(FIN.parkingPerCar * ps),
        budget: { operations: sc(20), training: sc(10), medical: sc(8), scouting: sc(6), marketing: sc(6), facilities: sc(8) },
        revenue: { tickets: 0, concessions: 0, merch: 0, parking: 0, sponsorship: 0, nationalTV: 0, total: 0 },
        history: [],
        lastGame: null
      },
      staff: {
        coach: { name: '主教练', off: 72, def: 72, dev: 72, salary: sc(5.0) },
        assistantCoach: { name: '助理主教练', rating: 72, salary: sc(2.4) },
        chiefScout: { name: '首席球探', rating: 72, salary: sc(2.0) },
        doctor: { name: '球队医生', rating: 72, salary: sc(1.8) },
        assistantGM: { name: '总经理助理', rating: 72, salary: sc(1.6) },
        cfo: { name: '首席财务官', rating: 72, salary: sc(1.5) },
        scouts: [{ name: '首席球探', rating: 72, salary: sc(2.0) }],
        trainer: { name: '医疗主管', rating: 72, salary: sc(1.8) },
        contracts: {
          coach: { salary: sc(5.0), years: 3 },
          assistantCoach: { salary: sc(2.4), years: 3 },
          chiefScout: { salary: sc(2.0), years: 3 },
          doctor: { salary: sc(1.8), years: 3 },
          assistantGM: { salary: sc(1.6), years: 3 },
          cfo: { salary: sc(1.5), years: 3 }
        }
      },
      rules: { proposals: [], history: [] },
      gm: { level: 1, xp: 6, attributes: { negotiation: 1, scouting: 1, analytics: 1, culture: 1, finance: 1, training: 1 }, perks: [] },
      relocation: { city: 'atlanta', stadium: 'statefarm' },
      ownerGoal: { wins: 45, netIncome: 0, morale: 55 },
      log: [],
      record: { wins: 0, losses: 0 },
      seasonSettled: false
    };

    (data.teams || []).forEach(function (t) {
      state.teams.push({
        abbr: t.abbr,
        name: t.cn || t.abbr,
        city: CITY_CN[t.abbr] || t.cn || t.abbr,
        market: TEAM_MARKET[t.abbr] || 5.5,
        wins: 0,
        losses: 0,
        stadium: t.abbr === 'ATL' ? 'State Farm Arena' : (CITY_CN[t.abbr] || t.abbr) + ' 球馆'
      });
    });

    (data.players || []).forEach(function (src) {
      var p = {
        n: src.n, t: src.t, p: src.p, h: src.h, o: src.o, a: extend({}, src.a || {}),
        age: ageFor(src), pot: 0, morale: 58, health: 94, minutes: 24,
        growthHistory: []
      };
      var peakRange = peakRangeFor(p);
      p.peakMin = peakRange[0];
      p.peakMax = peakRange[1];
      p.peakAge = randIntBetween(rnd, p.peakMin, p.peakMax);
      p.peakEnd = p.peakAge;
      var potRange = potentialRangeFor(p, potentialFor(p, p.age));
      p.potMin = potRange[0];
      p.potMax = potRange[1];
      p.pot = randIntBetween(rnd, p.potMin, p.potMax);
      var fair = fairSalary(p, state);
      var variance = 0.9 + rnd() * 0.2;
      var salary = clamp(round2(fair * variance), state.constants.minSalary, state.constants.maxSalary);
      var years = p.age <= 25 ? 4 : p.age <= 30 ? 3 : p.age <= 34 ? 2 : 1;
      p.contract = {
        salary: salary,
        years: years,
        type: p.o >= 90 ? 'max' : salary <= state.constants.minSalary * 1.12 ? 'min' : 'veteran',
        birdYears: p.o >= 90 ? 4 : p.o >= 80 ? 3 : 2,
        bird: true,
        optionType: years >= 2 && rnd() < 0.12 ? 'TEAM_OPTION' : 'NO_OPTION',
        option: false,
        extensionLength: 0,
        extensionOption: 'NO_OPTION',
        extensionNoTradeClause: false,
        resignStatus: 'NONE',
        signedViaWaiver: false,
        pendingAcquired: false,
        daysSinceDeclarationToExtend: 0,
        pissedOffLevel: 0,
        negotiationLevel: 0
      };
      p.contract.option = p.contract.optionType !== 'NO_OPTION';
      p.morale = clamp(Math.round(55 + (p.o - 75) * 0.35 + rnd() * 10), 30, 95);
      p.health = clamp(Math.round(90 + rnd() * 10), 70, 100);
      p.minutes = p.o >= 86 ? 33 : p.o >= 80 ? 28 : p.o >= 74 ? 22 : 15;
      state.players.push(p);
    });

    recalcTeams(state);
    ensureStaffMarket(state);
    addLog(state, '行政办公室已接管：' + teamName(state, state.userTeam) + '，目标 ' + state.ownerGoal.wins + ' 胜。');
    return state;
  }

  function recalcTeams(state) {
    state.teams.forEach(function (t) {
      var r = rosterOf(state, t.abbr);
      t.rating = teamRating(state, t.abbr);
      t.payroll = payrollOf(state, t.abbr);
      t.roster = r.length;
      t.wins = state.record && t.abbr === state.userTeam ? state.record.wins : t.wins;
      t.losses = state.record && t.abbr === state.userTeam ? state.record.losses : t.losses;
    });
  }

  /* ============================== 球队 / 阵容 ============================== */

  function teamOf(state, abbr) {
    for (var i = 0; i < state.teams.length; i++) if (state.teams[i].abbr === abbr) return state.teams[i];
    return null;
  }

  function teamName(state, abbr) {
    var t = teamOf(state, abbr);
    return t ? t.city + t.name : abbr;
  }

  function rosterOf(state, abbr) {
    return state.players.filter(function (p) { return p.t === abbr; });
  }

  function teamRating(state, abbr) {
    var r = rosterOf(state, abbr).slice().sort(function (a, b) { return b.o - a.o; });
    if (!r.length) return 70;
    var top = r.slice(0, 5), depth = r.slice(5, 9);
    var topAvg = top.reduce(function (s, p) { return s + p.o; }, 0) / top.length;
    var depthAvg = depth.length ? depth.reduce(function (s, p) { return s + p.o; }, 0) / depth.length : topAvg - 6;
    var rating = round1(topAvg * 0.72 + depthAvg * 0.28);
    if (abbr === state.userTeam) rating = round1(rating * (1 + staffEffects(state).team));
    return rating;
  }

  function staffPct(rating) {
    return Math.max(0, Math.min(1, ((Number(rating) || 60) - 60) / 39));
  }

  function staffEffects(state) {
    var st = (state && state.staff) || {};
    var coach = st.coach || {};
    var assistant = st.assistantCoach || { rating: 70 };
    var chiefScout = st.chiefScout || (st.scouts && st.scouts[0]) || { rating: 70 };
    var doctor = st.doctor || st.trainer || { rating: 70 };
    var agm = st.assistantGM || { rating: 70 };
    var cfo = st.cfo || { rating: 70 };
    // 空缺岗位不再回退成 70 分“隐形员工”，效果直接归零。
    var head = coach.vacant ? 0 : Math.round(((Number(coach.off) || 70) + (Number(coach.def) || 70) + (Number(coach.dev) || 70)) / 3);
    var agmPct = staffPct(agm.vacant ? 0 : agm.rating), cfoPct = staffPct(cfo.vacant ? 0 : cfo.rating);
    var headPct = staffPct(head), asstPct = staffPct(assistant.vacant ? 0 : assistant.rating);
    var scoutPct = staffPct(chiefScout.vacant ? 0 : chiefScout.rating), doctorPct = staffPct(doctor.vacant ? 0 : doctor.rating);
    return {
      revenue: round2(agmPct * 0.12 + cfoPct * 0.08),
      team: round2(headPct * 0.12 + asstPct * 0.08),
      scout: round2(scoutPct),
      recovery: round2(doctorPct * 0.50),
      injury: round2(doctorPct * 0.20),
      ratings: { headCoach: head, assistantCoach: assistant.vacant ? 0 : assistant.rating, chiefScout: chiefScout.vacant ? 0 : chiefScout.rating, doctor: doctor.vacant ? 0 : doctor.rating, assistantGM: agm.vacant ? 0 : agm.rating, cfo: cfo.vacant ? 0 : cfo.rating }
    };
  }

  function payrollOf(state, abbr) {
    return round1(rosterOf(state, abbr).reduce(function (s, p) { return s + safe(p.contract && p.contract.salary); }, 0));
  }

  // 下赛季口径：按合同剩余年限和续约生效赛季估算。续约在下一季生效就换成新薪水，
  // 还在更远的未来则先按现薪水占位；没有续约且合同只剩 1 年的，下一季释放。
  function nextSalaryOf(contract, season) {
    var c = contract || {};
    var years = Number(c.years) || 0;
    var extYears = Math.max(0, Math.round(Number(c.extensionLength) || 0));
    var extSalary = Number(c.extensionSalary);
    var extStart = Number(c.extensionStartSeason);
    var nextSeason = (Number(season) || 1) + 1;
    if (extYears > 0 && isFinite(extSalary) && extSalary > 0) {
      if (!isFinite(extStart) || extStart <= 0 || extStart <= nextSeason) return round2(extSalary);
      return years > 0 ? safe(c.salary) : 0;
    }
    return years <= 1 ? 0 : safe(c.salary);
  }

  function nextPayrollOf(state, abbr) {
    return round1(rosterOf(state, abbr).reduce(function (s, p) { return s + nextSalaryOf(p.contract, state.season); }, 0));
  }

  function primaryPos(p) {
    var s = String(p.p || 'SF');
    if (s.indexOf('PG') >= 0) return 'PG';
    if (s.indexOf('SG') >= 0) return 'SG';
    if (s.indexOf('SF') >= 0) return 'SF';
    if (s.indexOf('PF') >= 0) return 'PF';
    if (s.indexOf('C') >= 0) return 'C';
    return 'SF';
  }

  function teamNeeds(state, abbr) {
    var r = rosterOf(state, abbr);
    var avg = r.length ? r.reduce(function (s, p) { return s + p.o; }, 0) / r.length : 70;
    var groups = { PG: [], SG: [], SF: [], PF: [], C: [] };
    r.forEach(function (p) { groups[primaryPos(p)].push(p.o); });
    var needs = [];
    Object.keys(groups).forEach(function (k) {
      var arr = groups[k];
      var gAvg = arr.length ? arr.reduce(function (s, v) { return s + v; }, 0) / arr.length : 0;
      if (arr.length < 2 || gAvg < avg - 2.5) needs.push(k);
    });
    return needs;
  }

  function capSheet(state, abbr) {
    abbr = abbr || state.userTeam;
    var c = state.constants;
    var payroll = payrollOf(state, abbr);
    var nextPayroll = nextPayrollOf(state, abbr);
    var roster = rosterOf(state, abbr).length;
    var space = round1(c.cap - payroll);
    var nextSpace = round1(c.cap - nextPayroll);
    var tax = taxBill(state, payroll).bill;
    var status = payroll > c.secondApron ? 'second'
      : payroll > c.firstApron ? 'first'
      : payroll > c.tax ? 'tax'
      : payroll > c.cap ? 'over' : 'under';
    var statusCn = {
      under: '工资帽以下', over: '超过工资帽', tax: '超过奢侈税线',
      first: '超过第一土豪线', second: '超过第二土豪线'
    }[status];
    return {
      payroll: payroll, space: space, nextPayroll: nextPayroll, nextSpace: nextSpace,
      roster: roster, taxBill: tax,
      status: status, statusCn: statusCn,
      cap: c.cap, tax: c.tax, firstApron: c.firstApron, secondApron: c.secondApron
    };
  }

  /* ============================== 合同 / 估值 ============================== */

  function fairSalary(p, state) {
    var c = state && state.constants ? state.constants : CBA;
    // 优先用 league.js 的统一薪资模型（真实薪资 + 时代 OVR 曲线 + 年龄/潜力因子）
    var LG = (typeof window !== 'undefined' && window.NBALeague) || (typeof NBALeague !== 'undefined' ? NBALeague : null);
    if (LG && typeof LG.marketValueForEra === 'function' && state && state.era) {
      var v = LG.marketValueForEra(state.era, p);
      if (v > 0) return clamp(round2(v), c.minSalary, c.maxSalary);
    }
    var base = c.minSalary + 0.003 * Math.pow(Math.max(0, p.o - 55), 2.6);
    var ageMod = p.age <= 23 ? 0.92 : p.age <= 27 ? 1.0 : p.age <= 31 ? 1.05 : p.age <= 34 ? 0.92 : 0.78;
    var potMod = 1 + Math.max(0, (p.pot || p.o) - p.o) * 0.008;
    return clamp(round2(base * ageMod * potMod), c.minSalary, c.maxSalary);
  }

  function tradeValue(p, state) {
    var talent = Math.pow(clamp((p.o - 50) / 49, 0, 1), 3.2) * 100;
    var ageF = p.age <= 21 ? 1.45 : p.age <= 23 ? 1.32 : p.age <= 25 ? 1.18
      : p.age <= 28 ? 1.0 : p.age <= 31 ? 0.78 : p.age <= 34 ? 0.55 : 0.32;
    var potF = 1 + clamp((p.pot || p.o) - p.o, 0, 12) * 0.025;
    var fair = fairSalary(p, state);
    var actual = p.contract ? p.contract.salary : fair;
    var surplus = clamp((fair - actual) / 12, -0.2, 0.35);
    var posF = { PG: 1.04, SG: 1.0, SF: 1.03, PF: 1.05, C: 1.08 }[primaryPos(p)] || 1;
    var healthF = 0.85 + (p.health || 90) / 100 * 0.15;
    // 门面/建队核心溢价：2K 的交易 AI 不会把 95+ 球星按普通首发价放走。
    var starF = p.o >= 95 ? 1.65 : p.o >= 92 ? 1.45 : p.o >= 88 ? 1.2 : 1;
    return round1(Math.max(0.1, talent * ageF * potF * (1 + surplus) * posF * healthF * starF));
  }

  function pickValue(round, num) {
    var base = round === 1 ? 100 : 38;
    return round1(base * Math.exp(-0.075 * Math.max(0, (num || 1) - 1)));
  }

  // 保护只在预估顺位落入保护范围时才真正折价；强队签大概率已经走出保护。
  var PICK_PROTECTION_LIMIT = { lottery: 14, top2: 2, top4: 4, top6: 6, top10: 10, top14: 14, top20: 20 };
  var PICK_PROTECTION_FACTOR = {
    lottery: 0.52, top2: 0.60, top4: 0.58, top6: 0.56,
    top10: 0.54, top14: 0.52, top20: 0.48
  };

  function pickProtectionFactor(protection, slot) {
    if (!protection || protection === 'none') return 1;
    var limit = PICK_PROTECTION_LIMIT[protection];
    if (!limit) return 0.82;
    if (slot > limit) return 1;
    return PICK_PROTECTION_FACTOR[protection] || 0.82;
  }

  function currentDraftYear(state) {
    if (state.draftYear) return state.draftYear;
    return (state.startYear || 2026) + (state.season || 1);
  }

  /* 用原球队当前胜率预估选秀顺位：战绩越差，顺位越靠前。
   * 未来选秀权没有真实顺位时，这是比“所有首轮都按 15 顺位”更合理的估值。
   * 次轮签映射到 31~60 顺位。 */
  function projectedPickSlot(state, asset) {
    if (asset.num) return Math.max(1, Math.min(60, Math.round(asset.num)));
    var orig = asset.orig || asset.team;
    var team = orig ? teamOf(state, orig) : null;
    var games = team ? (team.wins || 0) + (team.losses || 0) : 0;
    var winPct = games > 0 ? (team.wins || 0) / games : 0.5;
    if (Number(asset.round) === 2) return Math.max(31, Math.min(60, 31 + Math.round(winPct * 29)));
    return Math.max(1, Math.min(30, 1 + Math.round(winPct * 29)));
  }

  function pickAssetValue(state, asset) {
    if (!asset) return 0;
    var round = Number(asset.round) === 2 ? 2 : 1;
    var slot = projectedPickSlot(state, asset);
    var value = pickValue(round, slot);
    var yearsOut = Math.max(0, (asset.year || currentDraftYear(state)) - currentDraftYear(state));
    value *= Math.pow(0.9, yearsOut);
    var protection = asset.protection || (asset.chain && asset.chain[0] && asset.chain[0].protection) || 'none';
    value *= pickProtectionFactor(protection, slot);
    if (asset.chain && asset.chain.length > 1) value *= 0.9;
    return round1(Math.max(0.1, value));
  }

  function assetValue(state, asset) {
    if (!asset) return 0;
    if (typeof asset === 'string') {
      var p = playerByName(state, asset);
      return p ? tradeValue(p, state) : 0;
    }
    if (asset.type === 'pick') return pickAssetValue(state, asset);
    return 0;
  }

  function assetSalary(state, asset) {
    if (!asset) return 0;
    if (typeof asset === 'string') {
      var p = playerByName(state, asset);
      return p ? safe(p.contract && p.contract.salary) : 0;
    }
    return 0;
  }

  function packageValue(state, assets) {
    return round1((assets || []).reduce(function (s, a) { return s + assetValue(state, a); }, 0));
  }

  function packageSalary(state, assets) {
    return round2((assets || []).reduce(function (s, a) { return s + assetSalary(state, a); }, 0));
  }

  function playerByName(state, name) {
    for (var i = 0; i < state.players.length; i++) if (state.players[i].n === name) return state.players[i];
    return null;
  }

  /* 交易资产里选秀权用对象表示：{ type:'pick', year, round, orig, key }。
   * 这里只按 owner + key 找到存档里的真实选秀权，成交后改 owner 完成转移。 */
  function pickKeyOf(p) {
    return p && (p.key || (p.year + '-R' + p.round + '-' + p.orig));
  }
  function pickByName(state, asset, owner) {
    var key = pickKeyOf(asset);
    return (state.picks || []).filter(function (p) {
      return pickKeyOf(p) === key && (!owner || p.owner === owner);
    })[0] || null;
  }
  function movePick(state, asset, from, to) {
    var p = pickByName(state, asset, from);
    if (!p) return false;
    p.owner = to;
    return true;
  }

  /* ============================== 交易 AI ============================== */

  function tradeDecision(state, otherAbbr, give, get) {
    give = give || [];
    get = get || [];
    if (!give.length || !get.length) {
      return { accepted: false, score: 0, threshold: 1, probability: 0, reasons: ['双方都要至少选择 1 项资产'], capOK: true, rosterOK: true };
    }

    var other = teamOf(state, otherAbbr);
    if (!other) return { accepted: false, score: 0, threshold: 1, probability: 0, reasons: ['球队不存在'], capOK: false, rosterOK: false };

    var inValue = packageValue(state, give);   // 对方得到
    var outValue = packageValue(state, get);   // 对方送出
    var incomingSalary = packageSalary(state, give);
    var outgoingSalary = packageSalary(state, get);
    var roster = rosterOf(state, otherAbbr);
    var playerIn = give.filter(function (a) { return typeof a === 'string'; }).length;
    var playerOut = get.filter(function (a) { return typeof a === 'string'; }).length;
    var rosterOK = roster.length + playerIn - playerOut <= state.constants.rosterMax;

    var payroll = payrollOf(state, otherAbbr);
    var room = Math.max(0, state.constants.cap - payroll);
    var allowed = outgoingSalary + room + (payroll >= state.constants.cap ? outgoingSalary * 0.25 + 0.1 : 0);
    var capOK = incomingSalary <= allowed + 0.05;

    var needs = teamNeeds(state, otherAbbr);
    var needFactor = 1;
    give.forEach(function (a) {
      if (typeof a !== 'string') return;
      var p = playerByName(state, a);
      if (p && needs.indexOf(primaryPos(p)) >= 0) needFactor += 0.05;
    });
    needFactor = clamp(needFactor, 0.94, 1.18);

    var winPct = (other.wins + other.losses) > 0 ? other.wins / (other.wins + other.losses) : 0.5;
    var direction = 1;
    if (winPct >= 0.58) {
      // 争冠队更看重即战力，对纯选秀权折价
      direction += give.filter(function (a) { return typeof a !== 'string'; }).length * -0.03;
      direction += give.filter(function (a) { return typeof a === 'string'; }).length * 0.02;
    } else if (winPct <= 0.42) {
      // 重建队更看重年轻/选秀权
      direction += give.filter(function (a) { return typeof a !== 'string'; }).length * 0.05;
      give.forEach(function (a) {
        if (typeof a === 'string') {
          var p = playerByName(state, a);
          if (p && p.age <= 24) direction += 0.02;
        }
      });
    }
    direction = clamp(direction, 0.9, 1.1);

    var trustFactor = 1 + Math.max(0, 55 - state.trust.agents) * 0.003;
    var rawRatio = inValue / Math.max(1, outValue);
    var score = rawRatio * needFactor * direction / trustFactor;
    if (!capOK) score *= 0.55;

    var threshold = 1.03 + (winPct >= 0.58 ? 0.04 : 0) + (winPct <= 0.42 ? -0.02 : 0);
    var accepted = capOK && rosterOK && score >= threshold;
    // 只要薪资或阵容校验失败，接受率就必须压到很低，避免出现“98% 接受但拒绝”的矛盾。
    var probability = accepted
      ? clamp((score - threshold) * 2.5 + 0.5, 0.5, 0.98)
      : (capOK && rosterOK ? clamp((score - threshold) * 2.5 + 0.5, 0.02, 0.95) : 0.03);
    var reasons = [];
    if (!capOK) reasons.push('薪资配平不通过：接收 ' + incomingSalary.toFixed(1) + 'M，上限 ' + allowed.toFixed(1) + 'M');
    if (!rosterOK) reasons.push('对方阵容会超过 ' + state.constants.rosterMax + ' 人');
    if (score < threshold) reasons.push('价值不足：对方要价约 ' + (threshold * Math.max(1, outValue)).toFixed(1) + '，当前 ' + inValue.toFixed(1));
    if (accepted) reasons.push('对方接受：价值比 ' + score.toFixed(2) + '，需求匹配 ' + needFactor.toFixed(2));

    return {
      accepted: accepted, score: round2(score), threshold: round2(threshold),
      probability: round2(probability), reasons: reasons,
      capOK: capOK, rosterOK: rosterOK,
      inValue: inValue, outValue: outValue,
      incomingSalary: incomingSalary, outgoingSalary: outgoingSalary,
      allowedSalary: round2(allowed)
    };
  }

  function executeTrade(state, otherAbbr, give, get) {
    var d = tradeDecision(state, otherAbbr, give, get);
    if (!d.accepted) return { ok: false, decision: d, msg: '交易未通过：' + d.reasons.join('；') };
    state.picks = state.picks || [];
    (give || []).forEach(function (a) {
      if (typeof a === 'string') {
        var p = playerByName(state, a);
        if (p) p.t = otherAbbr;
      } else if (a && a.type === 'pick') {
        movePick(state, a, state.userTeam, otherAbbr);
      }
    });
    (get || []).forEach(function (a) {
      if (typeof a === 'string') {
        var p = playerByName(state, a);
        if (p) p.t = state.userTeam;
      } else if (a && a.type === 'pick') {
        movePick(state, a, otherAbbr, state.userTeam);
      }
    });
    state.trust.agents = clamp(state.trust.agents + 1.2, 0, 100);
    state.trust.owner = clamp(state.trust.owner + 0.5, 0, 100);
    addLog(state, '交易完成：' + teamName(state, state.userTeam) + ' 与 ' + teamName(state, otherAbbr) + '，送出 ' + give.length + ' 项，得到 ' + get.length + ' 项。');
    recalcTeams(state);
    return { ok: true, decision: d, msg: '交易完成。' };
  }

  // 强制交易：保留正常的资产移动和日志，但跳过价值、薪资和阵容人数校验。
  // 这是玩家主动开启的“无视规则”入口，不用于 AI 或普通交易流程。
  function forceTrade(state, otherAbbr, give, get) {
    give = give || [];
    get = get || [];
    var d = tradeDecision(state, otherAbbr, give, get);
    if (!give.length || !get.length) {
      return { ok: false, decision: d, msg: '强制交易双方都要至少选择一项资产。' };
    }
    if (!teamOf(state, otherAbbr) || otherAbbr === state.userTeam) {
      return { ok: false, decision: d, msg: '请选择一支其他球队作为交易对象。' };
    }
    state.picks = state.picks || [];
    var moved = 0;
    (give || []).forEach(function (a) {
      if (typeof a === 'string') {
        var p = playerByName(state, a);
        if (p && p.t === state.userTeam) {
          p.t = otherAbbr;
          moved++;
        }
      } else if (a && a.type === 'pick') {
        if (movePick(state, a, state.userTeam, otherAbbr)) moved++;
      }
    });
    (get || []).forEach(function (a) {
      if (typeof a === 'string') {
        var p = playerByName(state, a);
        if (p && p.t === otherAbbr) {
          p.t = state.userTeam;
          moved++;
        }
      } else if (a && a.type === 'pick') {
        if (movePick(state, a, otherAbbr, state.userTeam)) moved++;
      }
    });
    if (!moved) {
      return { ok: false, decision: d, msg: '没有可移动的球员或选秀权，请先勾选双方资产。' };
    }
    addLog(state, '强制交易完成：' + teamName(state, state.userTeam) + ' 与 ' + teamName(state, otherAbbr) + '，送出 ' + give.length + ' 项，得到 ' + get.length + ' 项（已跳过规则校验）。');
    recalcTeams(state);
    var forcedDecision = Object.assign({}, d, {
      accepted: true,
      forced: true,
      probability: 1,
      reasons: []
    });
    return { ok: true, decision: forcedDecision, msg: '强制交易完成：已忽略价值、薪资和阵容规则。' };
  }

  /* ============================== 成长 / 衰退 ============================== */

  function growthCurve(p, ctx) {
    ctx = ctx || {};
    var age = ctx.age == null ? p.age : ctx.age;
    var rating = ctx.rating == null ? p.o : ctx.rating;
    var pot = ctx.pot == null ? (p.pot || p.o) : ctx.pot;
    var peakAge = ctx.peakAge == null ? (p.peakAge == null ? 27 : p.peakAge) : ctx.peakAge;
    var phase = age < peakAge ? 'growth' : age === peakAge ? 'peak' : 'decline';
    var rnd = ctx.rng || rngFrom(hash(p.n + ':' + age + ':' + rating));
    var base = 0, potentialBoost = 0;
    if (phase === 'growth') {
      var runway = Math.max(0, peakAge - age);
      base = runway >= 5 ? 5.5 : runway >= 3 ? 4.0 : 2.2;
      potentialBoost = clamp((pot - rating) * 0.22, -1.5, 3.2) * (age <= 25 ? 1 : 0.25);
    } else if (phase === 'peak') {
      // 到达巅峰年龄：停止成长，也不在本年衰退。
      return {
        delta: 0, next: clamp(round1(rating), 25, 99), phase: phase,
        base: 0, potentialBoost: 0, minutesBoost: 0, coachBoost: 0,
        trainingBoost: 0, moraleBoost: 0, healthBoost: 0, noise: 0
      };
    } else {
      var past = Math.max(1, age - peakAge);
      base = past <= 1 ? -1.6 : past <= 3 ? -3.8 : -6.2;
    }
    var minutes = ctx.minutes == null ? (p.minutes || 24) : ctx.minutes;
    var minutesBoost = (minutes - 24) / 24 * 0.9;
    var coachDev = ctx.coachDev == null ? 72 : ctx.coachDev;
    var coachBoost = (coachDev - 70) / 30 * 0.7;
    var training = ctx.training == null ? 0 : ctx.training;
    var trainingBoost = training * 0.12;
    var morale = ctx.morale == null ? (p.morale || 60) : ctx.morale;
    var moraleBoost = (morale - 60) / 40 * 0.5;
    var health = ctx.health == null ? (p.health || 90) : ctx.health;
    var healthBoost = (health - 85) / 30 * 0.5;
    var noise = (rnd() - 0.5) * 1.6;
    var delta = base + potentialBoost + minutesBoost + coachBoost + trainingBoost + moraleBoost + healthBoost + noise;
    if (phase === 'decline') delta = Math.min(-0.5, delta);
    delta = clamp(delta, -8, phase === 'decline' ? -0.5 : 9);
    delta = round1(delta);
    var next = clamp(round1(rating + delta), 25, 99);
    if (delta > 0) next = Math.min(next, pot + 3);
    return {
      delta: delta, next: next, phase: phase,
      base: round1(base), potentialBoost: round1(potentialBoost),
      minutesBoost: round1(minutesBoost), coachBoost: round1(coachBoost),
      trainingBoost: round1(trainingBoost), moraleBoost: round1(moraleBoost),
      healthBoost: round1(healthBoost), noise: round1(noise)
    };
  }

  function projectCareer(p, years, ctx) {
    var out = [];
    var age = p.age, rating = p.o;
    var rnd = (ctx && ctx.rng) || rngFrom(hash(p.n + ':project'));
    for (var i = 0; i < years; i++) {
      var growthAge = p.peakAge != null && age === p.peakAge ? age + 1 : age;
      var g = growthCurve(p, extend({}, ctx || {}, { age: growthAge, rating: rating, rng: rnd }));
      out.push({ age: age + 1, rating: g.next, delta: g.delta });
      age += 1; rating = g.next;
    }
    return out;
  }

  /* ============================== 自由球员 ============================== */

  function freeAgentAsk(p, state, teamAbbr) {
    var fair = fairSalary(p, state);
    var ageF = p.age <= 24 ? 1.05 : p.age <= 29 ? 1.0 : p.age <= 33 ? 0.92 : 0.8;
    var team = teamOf(state, teamAbbr || state.userTeam);
    var marketF = 1 + Math.max(0, ((team ? team.market : 5.5) - 5) * 0.012);
    var trustF = 1 + Math.max(0, 55 - state.trust.agents) * 0.002;
    var fitF = team && teamNeeds(state, team.abbr).indexOf(primaryPos(p)) >= 0 ? 1.04 : 0.98;
    var salary = clamp(round2(fair * ageF * marketF * trustF * fitF), state.constants.minSalary, state.constants.maxSalary);
    var years = p.age <= 25 ? 4 : p.age <= 29 ? 3 : p.age <= 33 ? 2 : 1;
    return { salary: salary, years: years, total: round1(salary * years), fair: fair };
  }

  function negotiateFA(state, p, offer) {
    var ask = freeAgentAsk(p, state, state.userTeam);
    offer = offer || {};
    var salary = clamp(safe(offer.salary, ask.salary), state.constants.minSalary, state.constants.maxSalary);
    var years = clamp(Math.round(safe(offer.years, ask.years)), 1, 5);
    var bonus = Math.max(0, safe(offer.bonus, 0));
    var total = salary * years + bonus;
    var ratio = total / Math.max(1, ask.total);
    if (ratio >= 0.995) {
      return { status: 'accepted', ask: ask, offer: { salary: salary, years: years, bonus: bonus }, ratio: round2(ratio), msg: '球员接受报价。' };
    }
    if (ratio >= 0.9) {
      return {
        status: 'counter', ask: ask, offer: { salary: salary, years: years, bonus: bonus }, ratio: round2(ratio),
        counter: { salary: round2(Math.min(state.constants.maxSalary, ask.salary * 1.01)), years: ask.years, bonus: Math.max(0, ask.total - ask.salary * ask.years) },
        msg: '球员还价：年薪 ' + ask.salary.toFixed(1) + 'M × ' + ask.years + ' 年。'
      };
    }
    return { status: 'rejected', ask: ask, offer: { salary: salary, years: years, bonus: bonus }, ratio: round2(ratio), msg: '报价差距过大，球员拒绝。' };
  }

  function signFA(state, name, offer) {
    var p = playerByName(state, name);
    if (!p) return { ok: false, msg: '球员不存在' };
    var r = negotiateFA(state, p, offer);
    if (r.status !== 'accepted') return { ok: false, msg: r.msg, result: r };
    p.t = state.userTeam;
    p.contract = normalizeContract({
      salary: r.offer.salary, years: r.offer.years, type: 'freeAgent',
      birdYears: 0, bird: false, optionType: 'NO_OPTION', option: false,
      extensionLength: 0, extensionOption: 'NO_OPTION', extensionNoTradeClause: false,
      resignStatus: 'NONE', signedViaWaiver: false, pendingAcquired: false, bonus: r.offer.bonus
    }, p, state);
    state.trust.players = clamp(state.trust.players + 1.2, 0, 100);
    state.trust.agents = clamp(state.trust.agents + 1.0, 0, 100);
    addLog(state, '签下自由球员 ' + p.n + '：' + r.offer.salary.toFixed(1) + 'M × ' + r.offer.years + ' 年。');
    recalcTeams(state);
    return { ok: true, msg: '签约完成', result: r };
  }

  function contractRulesFor(state) {
    return extend({}, CONTRACT_RULES, (state && state.contractRules) || {});
  }

  function contractOptionType(c) {
    if (c && c.optionType) return c.optionType;
    return c && c.option ? 'TEAM_OPTION' : 'NO_OPTION';
  }

  function contractBirdYears(c) {
    var n = c && c.birdYears;
    if (n == null) n = c && c.bird === false ? 0 : (c && c.type === 'rookie' ? 2 : 2);
    return clamp(Math.round(Number(n) || 0), 0, 6);
  }

  function normalizeContract(c, p, state) {
    c = c || {};
    var optionType = contractOptionType(c);
    var birdYears = contractBirdYears(c);
    return extend({}, c, {
      salary: c.salary != null ? round2(c.salary) : (p ? fairSalary(p, state) : 0),
      years: Math.max(0, Math.round(Number(c.years) || 0)),
      type: c.type || 'veteran',
      birdYears: birdYears,
      bird: birdYears >= 2,
      optionType: optionType,
      option: optionType !== 'NO_OPTION',
      extensionLength: Math.max(0, Math.round(Number(c.extensionLength) || 0)),
      extensionSalary: c.extensionSalary != null ? round2(c.extensionSalary) : null,
      extensionOption: c.extensionOption || 'NO_OPTION',
      extensionNoTradeClause: !!c.extensionNoTradeClause,
      extensionStartSeason: c.extensionStartSeason != null ? c.extensionStartSeason : null,
      resignStatus: c.resignStatus || 'NONE',
      signedViaWaiver: !!c.signedViaWaiver,
      pendingAcquired: !!c.pendingAcquired,
      daysSinceDeclarationToExtend: Math.max(0, Number(c.daysSinceDeclarationToExtend) || 0),
      pissedOffLevel: clamp(Number(c.pissedOffLevel) || 0, 0, 1),
      negotiationLevel: Math.max(0, Math.round(Number(c.negotiationLevel) || 0))
    });
  }

  function extensionBirdLabel(years, rules) {
    rules = rules || CONTRACT_RULES;
    if (years >= rules.extensionFullBirdYears) return '伯德权';
    if (years >= rules.extensionMinBirdYears) return '早伯德权';
    return '无伯德权';
  }

  function extensionMaxYears(p, state) {
    var c = p && p.contract || {};
    var r = contractRulesFor(state);
    var max = (c.birdYears || 0) >= r.extensionFullBirdYears
      ? r.maxExtensionYearsBird
      : r.maxExtensionYearsNonBird;
    if ((c.years || 0) >= 2) max = Math.min(max, 3);
    if (p && p.age >= 36) max = Math.min(max, r.maxExtensionYearsAt36);
    return Math.max(1, max);
  }

  function extensionCheck(p, state) {
    var r = contractRulesFor(state);
    var c = p && p.contract;
    var info = {
      eligible: false,
      code: 'NO_PLAYER',
      label: '无资格',
      reason: '球员不存在',
      maxYears: 1,
      deadlineDay: r.extensionDeadlineDay,
      daysLeft: state ? Math.max(0, r.extensionDeadlineDay - (Number(state.day) || 0)) : r.extensionDeadlineDay,
      birdYears: 0,
      birdLabel: '无伯德权'
    };
    if (!p || !c) return info;

    c = normalizeContract(c, p, state);
    p.contract = c;
    info.birdYears = c.birdYears;
    info.birdLabel = extensionBirdLabel(c.birdYears, r);
    info.maxYears = extensionMaxYears(p, state);

    if (c.extensionLength > 0) {
      info.code = 'EXTENSION_SIGNED';
      info.label = '已续约';
      info.reason = '已经有一份待生效的续约合同。';
      return info;
    }
    if (c.years > 2) {
      info.code = 'IN_CONTRACT';
      info.label = '合同内';
      info.reason = '合同还有 ' + c.years + ' 年，暂未进入提前续约窗口。';
      return info;
    }
    if (c.years < 1) {
      info.code = 'EXPIRED';
      info.label = '合同到期';
      info.reason = '合同已到期，应走重签或自由市场。';
      return info;
    }
    if (c.optionType !== 'NO_OPTION') {
      info.code = 'OPTION_PENDING';
      info.label = '选项待处理';
      info.reason = '当前合同带选项，先执行或放弃选项后才能提前续约。';
      return info;
    }
    var type = String(c.type || '').toLowerCase();
    if (type === 'twoway' || type === 'two_way' || type === 'hardship' || type === 'tenday' || type === 'ten_day') {
      info.code = 'TYPE_BLOCKED';
      info.label = '合同类型不适用';
      info.reason = '双向/困难特例/十天合同不能按普通续约处理。';
      return info;
    }
    if (c.signedViaWaiver) {
      info.code = 'WAIVER_BLOCKED';
      info.label = '裁掉重签不可续约';
      info.reason = 'extensions can\'t be waiver re-signs';
      return info;
    }
    if (c.pendingAcquired) {
      info.code = 'PENDING_ACQUIRED';
      info.label = '刚交易/认领';
      info.reason = '刚被交易或认领的球员不能立即提前续约。';
      return info;
    }
    if (c.birdYears < r.extensionMinBirdYears) {
      info.code = 'NO_BIRD';
      info.label = '无伯德权';
      info.reason = '没有伯德权，不能做提前续约。';
      return info;
    }
    if (state && Number(state.day) > r.extensionDeadlineDay) {
      info.code = 'DEADLINE_PASSED';
      info.label = '已过截止日';
      info.reason = '已过第 ' + r.extensionDeadlineDay + ' 天的提前续约截止日。';
      return info;
    }
    if (c.resignStatus === 'REFUSE_RESIGN') {
      info.code = 'REFUSE_RESIGN';
      info.label = '拒绝续约';
      info.reason = '球员明确拒绝续约。';
      return info;
    }
    if (c.resignStatus === 'WILL_RETIRE') {
      info.code = 'WILL_RETIRE';
      info.label = '准备退役';
      info.reason = '球员计划退役，不会签续约合同。';
      return info;
    }
    if (c.resignStatus === 'TEST_FA') {
      info.code = 'TEST_FA';
      info.label = '试水自由市场';
      info.reason = '球员决定试水自由市场，不接受提前续约。';
      return info;
    }

    info.eligible = true;
    info.code = 'ELIGIBLE';
    info.label = '可提前续约';
    info.reason = '';
    return info;
  }

  function extensionEligible(p, state) {
    return extensionCheck(p, state).eligible;
  }

  function extensionStatus(p, state) {
    return extensionCheck(p, state).label;
  }

  function extensionAsk(p, state) {
    var r = contractRulesFor(state);
    var c = normalizeContract(p.contract, p, state);
    p.contract = c;
    var fair = fairSalary(p, state);
    var team = teamOf(state, state.userTeam);
    var ageF = p.age <= 24 ? 1.05 : p.age <= 29 ? 1.0 : p.age <= 33 ? 0.92 : 0.8;
    var marketF = 1 + Math.max(0, ((team ? team.market : 5.5) - 5) * 0.012);
    var birdPremium = 1 + 0.04 * Math.min(3, c.birdYears || 0);
    var salary = clamp(round2(fair * ageF * marketF * birdPremium), state.constants.minSalary, state.constants.maxSalary);
    var maxYears = extensionMaxYears(p, state);
    var wanted = p.age <= 25 ? 4 : p.age <= 29 ? 3 : p.age <= 33 ? 2 : 1;
    var years = Math.max(1, Math.min(wanted, maxYears));
    var option = p.o >= 88 ? 'PLAYER_OPTION' : 'NO_OPTION';
    var noTradeClause = p.o >= 92 && (c.birdYears || 0) >= r.extensionFullBirdYears;
    return {
      salary: salary,
      years: years,
      maxYears: maxYears,
      total: round1(salary * years),
      fair: fair,
      birdYears: c.birdYears,
      birdLabel: extensionBirdLabel(c.birdYears, r),
      option: option,
      noTradeClause: noTradeClause,
      deadlineDay: r.extensionDeadlineDay,
      daysLeft: Math.max(0, r.extensionDeadlineDay - (Number(state.day) || 0)),
      maxSalary: state.constants.maxSalary,
      minSalary: state.constants.minSalary
    };
  }

  function extensionOfferResult(state, p, offer) {
    var r = contractRulesFor(state);
    var ask = extensionAsk(p, state);
    var c = p.contract;
    offer = offer || {};
    var salary = clamp(safe(offer.salary, ask.salary), state.constants.minSalary, state.constants.maxSalary);
    var years = clamp(Math.round(safe(offer.years, ask.years)), 1, ask.maxYears);
    var option = offer.optionType || offer.option || ask.option || 'NO_OPTION';
    if (['NO_OPTION', 'TEAM_OPTION', 'PLAYER_OPTION', 'TEAM_OPTION_2'].indexOf(option) < 0) option = 'NO_OPTION';
    var noTradeClause = !!offer.noTradeClause;
    var bonus = Math.max(0, safe(offer.bonus, 0));
    var ratio = salary / Math.max(0.01, ask.salary);
    var salaryFit = clamp((ratio - 0.80) / 0.20, 0, 1);
    var yearsFit = 1 - Math.min(1, Math.abs(years - ask.years) / Math.max(1, ask.years));
    var optionFit = { PLAYER_OPTION: 1, NO_OPTION: 0.5, TEAM_OPTION: 0.1, TEAM_OPTION_2: 0.2 }[option];
    var ntcFit = noTradeClause ? 1 : 0;
    var team = teamOf(state, state.userTeam);
    var winPct = team && (team.wins + team.losses) > 0 ? team.wins / (team.wins + team.losses) : 0.5;
    var market = team ? clamp(team.market / 10, 0, 1) : 0.5;
    var role = clamp((p.minutes || 24) / 36, 0, 1);
    var morale = clamp((p.morale || 55) / 100, 0, 1);
    var gmNego = clamp(((state.gm && state.gm.attributes && state.gm.attributes.negotiation) || 1) / 5, 0, 1);
    var teamFit = 0.35 * winPct + 0.20 * market + 0.20 * role + 0.15 * morale + 0.10 * gmNego;
    var loyalty = clamp((c.birdYears || 0) / 3, 0, 1);
    var score = 0.45 * salaryFit + 0.20 * yearsFit + 0.10 * optionFit + 0.05 * ntcFit + 0.10 * teamFit + 0.05 * loyalty;
    score -= 0.15 * clamp(c.pissedOffLevel || 0, 0, 1);
    if (p.morale < 40) score -= 0.03;

    var negotiation = (state.gm && state.gm.attributes && state.gm.attributes.negotiation) || 1;
    var acceptLine = r.acceptLine - Math.max(0, negotiation - 1) * 0.02 + (c.negotiationLevel || 0) * 0.01;
    if (c.resignStatus === 'WILL_RESIGN') acceptLine -= 0.03;
    var counterLine = acceptLine - r.counterGap;
    var considerLine = counterLine - r.considerGap;

    var result = {
      status: 'rejected',
      code: 'SIGN_NOTINTERESTED',
      ask: ask,
      offer: { salary: salary, years: years, option: option, noTradeClause: noTradeClause, bonus: bonus },
      score: round2(score),
      acceptLine: round2(acceptLine),
      counterLine: round2(counterLine),
      considerLine: round2(considerLine),
      ratio: round2(ratio)
    };

    if (score >= acceptLine) {
      result.status = 'accepted';
      result.code = 'SIGN_ACCEPTED';
      result.msg = '球员接受提前续约报价：' + salary.toFixed(1) + 'M × ' + years + ' 年。';
      return result;
    }

    var counterSalary = clamp(round2(Math.max(ask.salary, salary * 1.03)), state.constants.minSalary, state.constants.maxSalary);
    if (score >= counterLine) {
      result.status = 'counter';
      result.code = 'SIGN_COUNTERED';
      result.counter = {
        salary: counterSalary,
        years: ask.years,
        option: ask.option,
        noTradeClause: ask.noTradeClause
      };
      result.msg = '球员还价：' + counterSalary.toFixed(1) + 'M × ' + ask.years + ' 年' +
        (ask.option === 'PLAYER_OPTION' ? '，带球员选项。' : '。');
      return result;
    }

    c.pissedOffLevel = clamp((c.pissedOffLevel || 0) + Math.max(0, 1 - ratio) * 0.25 * (0.8 + Math.max(0, negotiation - 1) * 0.05), 0, 1);
    c.negotiationLevel = (c.negotiationLevel || 0) + 1;

    if (score >= considerLine) {
      result.code = 'SIGN_CONSIDERED';
      result.msg = '球员仍在考虑这份报价，暂未接受。';
      return result;
    }
    if (ratio < 0.75 || c.pissedOffLevel >= 0.75) {
      result.code = 'SIGN_DECLINED_ANGRY';
      result.msg = '报价过低，球员拒绝并明显降低了好感。';
      return result;
    }
    result.msg = '球员对这份提前续约报价不感兴趣。';
    return result;
  }

  function advanceContractYear(p) {
    var c = p && p.contract;
    if (!c) return;
    if (c.years > 0) {
      c.years -= 1;
      // 每在队打完一个赛季，伯德年限 +1；旧存档无历史时按 B2 兼容。
      c.birdYears = clamp((c.birdYears || 0) + 1, 0, 6);
      c.bird = c.birdYears >= 2;
    }
    if (c.years > 0 || !(c.extensionLength > 0)) return;
    var extYears = Math.max(1, Math.round(c.extensionLength));
    var extSalary = c.extensionSalary != null ? c.extensionSalary : c.salary;
    var extOption = c.extensionOption || 'NO_OPTION';
    c.salary = round2(extSalary);
    c.years = extYears;
    c.type = 'extension';
    c.optionType = extOption;
    c.option = extOption !== 'NO_OPTION';
    c.noTradeClause = !!c.extensionNoTradeClause;
    c.extensionLength = 0;
    c.extensionSalary = null;
    c.extensionOption = 'NO_OPTION';
    c.extensionNoTradeClause = false;
    c.extensionStartSeason = null;
    c.extensionStatus = '';
  }

  function extendPlayer(state, name, offer) {
    var p = playerByName(state, name);
    if (!p) return { ok: false, msg: '球员不存在' };
    var check = extensionCheck(p, state);
    if (!check.eligible) return { ok: false, msg: check.reason || '该球员当前没有续约资格', info: check };
    var r = extensionOfferResult(state, p, offer);
    if (r.status !== 'accepted') return { ok: false, msg: r.msg, result: r };
    var c = p.contract;
    c.extensionLength = r.offer.years;
    c.extensionSalary = r.offer.salary;
    c.extensionOption = r.offer.option;
    c.extensionNoTradeClause = !!r.offer.noTradeClause;
    c.extensionStartSeason = (state.season || 1) + Math.max(1, c.years);
    c.extensionStatus = 'SIGNED';
    state.trust.players = clamp(state.trust.players + 0.8, 0, 100);
    addLog(state, '提前续约 ' + p.n + '：' + r.offer.salary.toFixed(1) + 'M × ' + r.offer.years + ' 年，' +
      (c.extensionStartSeason) + ' 赛季生效。');
    recalcTeams(state);
    return {
      ok: true,
      msg: '提前续约完成：' + p.n + '，' + r.offer.years + ' 年，' + (c.extensionStartSeason) + ' 赛季生效。',
      result: r
    };
  }

  var STAFF_ROLE_META = [
    { key: 'coach', label: '主教练', code: 'HC', base: 5.0 },
    { key: 'assistantCoach', label: '助理主教练', code: 'AC', base: 2.4 },
    { key: 'chiefScout', label: '首席球探', code: 'SC', base: 2.0 },
    { key: 'doctor', label: '球队医生', code: 'MD', base: 1.8 },
    { key: 'assistantGM', label: '总经理助理', code: 'AG', base: 1.6 },
    { key: 'cfo', label: '首席财务官', code: 'CF', base: 1.5 }
  ];
  var STAFF_FIRST = ['Rick', 'Erik', 'Mike', 'Dave', 'Steve', 'Monty', 'Frank', 'Tom', 'Gregg', 'Doc', 'Tyronn', 'Nate', 'Terry', 'Quin'];
  var STAFF_LAST = ['Adelman', 'Spoelstra', 'Brown', 'Joerger', 'Kerr', 'Williams', 'Vogel', 'Thibodeau', 'Popovich', 'Rivers', 'McMillan', 'Lue', 'Stotts', 'Snyder'];

  function staffRoleMeta(key) {
    for (var i = 0; i < STAFF_ROLE_META.length; i++) if (STAFF_ROLE_META[i].key === key) return STAFF_ROLE_META[i];
    return null;
  }
  function isVacant(person) { return !!(person && person.vacant); }
  function vacantStaff(key) {
    var meta = staffRoleMeta(key);
    var out = { vacant: true, name: '空缺', rating: 0, salary: 0 };
    if (key === 'coach') { out.off = 0; out.def = 0; out.dev = 0; }
    if (meta) out.role = meta.label;
    return out;
  }
  function staffPersonOf(state, key) {
    var st = (state && state.staff) || {};
    if (key === 'assistantCoach') return st.assistantCoach || null;
    if (key === 'chiefScout') return st.chiefScout || (st.scouts && st.scouts[0]) || null;
    if (key === 'doctor') return st.doctor || st.trainer || null;
    return st[key] || null;
  }
  function staffRatingOf(person, key) {
    if (!person || person.vacant) return 0;
    if (key === 'coach') return Math.round(((Number(person.off) || 0) + (Number(person.def) || 0) + (Number(person.dev) || 0)) / 3);
    return Math.round(Number(person.rating) || 0);
  }
  function staffSalaryOf(state, key) {
    var p = staffPersonOf(state, key);
    return p && !p.vacant ? Math.max(0, Number(p.salary) || 0) : 0;
  }

  function ensureStaffMarket(state) {
    if (!state.staff) state.staff = {};
    if (Array.isArray(state.staff.market) && state.staff.market.length && state.staff.marketSeason === state.season) return state.staff.market;
    var rnd = rngFrom(((state.seed || 1) + (state.season || 1) * 7919) >>> 0);
    var out = [], used = {};
    STAFF_ROLE_META.forEach(function (meta) {
      for (var i = 0; i < 2; i++) {
        var rating = 66 + Math.floor(rnd() * 29);
        var name = STAFF_FIRST[Math.floor(rnd() * STAFF_FIRST.length)] + ' ' + STAFF_LAST[Math.floor(rnd() * STAFF_LAST.length)];
        var guard = 0;
        while (used[name] && guard++ < 8) name = STAFF_FIRST[Math.floor(rnd() * STAFF_FIRST.length)] + ' ' + STAFF_LAST[Math.floor(rnd() * STAFF_LAST.length)];
        used[name] = true;
        var salary = round2(meta.base * (0.72 + (rating - 60) * 0.036) * moneyScale(state));
        var cand = {
          id: meta.key + '-' + state.season + '-' + i,
          role: meta.key,
          roleLabel: meta.label,
          code: meta.code,
          name: name,
          rating: rating,
          salary: salary,
          years: 2 + Math.floor(rnd() * 3)
        };
        if (meta.key === 'coach') {
          cand.off = clamp(rating + Math.floor(rnd() * 7) - 3, 55, 99);
          cand.def = clamp(rating + Math.floor(rnd() * 7) - 3, 55, 99);
          cand.dev = clamp(rating + Math.floor(rnd() * 7) - 3, 55, 99);
          cand.rating = Math.round((cand.off + cand.def + cand.dev) / 3);
          cand.salary = round2(meta.base * (0.72 + (cand.rating - 60) * 0.036) * moneyScale(state));
        }
        out.push(cand);
      }
    });
    state.staff.market = out;
    state.staff.marketSeason = state.season;
    return out;
  }

  function fireStaff(state, key) {
    var meta = staffRoleMeta(key);
    if (!meta) return { ok: false, msg: '未知员工岗位' };
    var person = staffPersonOf(state, key);
    if (!person || person.vacant) return { ok: false, msg: meta.label + '岗位当前已经空缺' };
    var name = person.name || meta.label;
    state.staff[key] = vacantStaff(key);
    if (key === 'chiefScout' && state.staff.scouts) state.staff.scouts = [];
    if (key === 'doctor' && state.staff.trainer) state.staff.trainer = vacantStaff(key);
    if (state.staff.contracts) delete state.staff.contracts[key];
    ensureStaffMarket(state);
    addLog(state, '解雇员工：' + name + '（' + meta.label + '），岗位暂时空缺。');
    return { ok: true, msg: '已解雇 ' + name + '，' + meta.label + '岗位空缺', key: key, name: name };
  }

  function hireStaff(state, id) {
    ensureStaffMarket(state);
    var cand = (state.staff.market || []).filter(function (x) { return x && x.id === id; })[0];
    if (!cand) return { ok: false, msg: '该候选人已不在市场' };
    var meta = staffRoleMeta(cand.role);
    if (!meta) return { ok: false, msg: '未知员工岗位' };
    var current = staffPersonOf(state, cand.role);
    if (current && !current.vacant) return { ok: false, msg: meta.label + '岗位已有员工，请先解雇' };
    var fee = round2(3 * moneyScale(state));
    if (state.money < fee) return { ok: false, msg: '资金不足，签约费需要 ' + fee.toFixed(1) + 'M' };
    state.money = round2(state.money - fee);
    var person = {
      name: cand.name, rating: cand.rating, salary: cand.salary
    };
    if (cand.role === 'coach') {
      person.off = cand.off; person.def = cand.def; person.dev = cand.dev;
    }
    state.staff[cand.role] = person;
    if (cand.role === 'chiefScout') state.staff.scouts = [{ name: cand.name, rating: cand.rating, salary: cand.salary }];
    if (cand.role === 'doctor') state.staff.trainer = { name: cand.name, rating: cand.rating, salary: cand.salary };
    state.staff.contracts = state.staff.contracts || {};
    state.staff.contracts[cand.role] = { salary: cand.salary, years: cand.years || 2 };
    state.staff.market = (state.staff.market || []).filter(function (x) { return x && x.id !== id; });
    addLog(state, '雇佣员工：' + cand.name + '（' + meta.label + '），签约费 ' + fee.toFixed(1) + 'M，合同 ' + (cand.years || 2) + ' 年。');
    return { ok: true, msg: '已雇佣 ' + cand.name, person: person, candidate: cand };
  }

  function renewStaff(state, key) {
    var person = null;
    if (key === 'coach') person = state.staff.coach;
    else if (key === 'assistantCoach') person = state.staff.assistantCoach;
    else if (key === 'chiefScout') person = state.staff.chiefScout;
    else if (key === 'doctor') person = state.staff.doctor;
    else if (state.staff[key]) person = state.staff[key];
    if (!person) return { ok: false, msg: '员工不存在' };
    if (person.vacant) return { ok: false, msg: '该岗位当前空缺，请先从员工市场雇佣' };
    var cost = round2(3 * moneyScale(state));
    if (state.money < cost) return { ok: false, msg: '资金不足，员工续约需要 ' + cost.toFixed(1) + 'M' };
    state.money = round2(state.money - cost);
    if (person.off != null) {
      person.off = Math.min(99, Math.round(person.off + 1));
      person.def = Math.min(99, Math.round((person.def || person.off) + 1));
      person.dev = Math.min(99, Math.round((person.dev || person.off) + 1));
    } else {
      person.rating = Math.min(99, Math.round((person.rating || 70) + 1));
    }
    person.salary = round2((person.salary || 1) + 0.4 * moneyScale(state));
    state.staff.contracts = state.staff.contracts || {};
    var c = state.staff.contracts[key] || { salary: person.salary, years: 2 };
    c.salary = person.salary;
    c.years = Math.max(1, Math.round(c.years || 1)) + 1;
    state.staff.contracts[key] = c;
    state.trust.players = clamp(state.trust.players + 0.6, 0, 100);
    addLog(state, '员工续约：' + (person.name || key) + '，新合同 ' + c.salary.toFixed(1) + 'M × ' + c.years + ' 年。');
    return { ok: true, msg: '员工续约完成', person: person, contract: c };
  }

  /* ============================== 财务 / 税 ============================== */

  function financeConstants(state) { return finOf(state || {}); }

  function attendanceEstimate(state, ticket) {
    var fin = finOf(state);
    var team = teamOf(state, state.userTeam);
    var rating = teamRating(state, state.userTeam);
    var price = ticket == null ? state.finances.ticket : ticket;
    var base = 0.72 + (rating - 75) * 0.006 + (state.trust.fans - 50) * 0.002 + ((team ? team.market : 5.5) - 5) * 0.012;
    // 弹性基准线跟着时代票价走：1991 年 $22 就已经算贵，2026 年 $80 才算贵
    var ref = 80 * fin.priceScale;
    var elasticity = 1 - Math.max(0, price - ref) / (120 * fin.priceScale) * 0.55;
    return clamp(Math.round(fin.capacity * base * elasticity), 6000, fin.capacity);
  }

  function gameRevenue(state, ticket) {
    var fin = finOf(state);
    var att = attendanceEstimate(state, ticket);
    var t = ticket == null ? state.finances.ticket : ticket;
    var rev = 1 + staffEffects(state).revenue;
    var tickets = att * t / 1e6 * rev;
    var concessions = att * state.finances.concessions / 1e6 * rev;
    var merch = att * state.finances.merch / 1e6 * rev;
    var parking = att * fin.carRatio * state.finances.parking / 1e6 * rev;
    return {
      attendance: att,
      tickets: round2(tickets),
      concessions: round2(concessions),
      merch: round2(merch),
      parking: round2(parking),
      total: round2(tickets + concessions + merch + parking)
    };
  }

  function taxBill(state, payroll) {
    var c = state.constants;
    var p = payroll == null ? payrollOf(state, state.userTeam) : payroll;
    if (!c.tax || p <= c.tax) return { bill: 0, brackets: [] };
    var brackets = [];
    var bill = 0;
    var b1 = Math.min(p, c.firstApron) - c.tax;
    if (b1 > 0) { bill += b1 * 1.5; brackets.push({ from: c.tax, to: Math.min(p, c.firstApron), rate: 1.5, amount: round1(b1 * 1.5) }); }
    if (p > c.firstApron) {
      var b2 = Math.min(p, c.secondApron) - c.firstApron;
      bill += b2 * 2.5; brackets.push({ from: c.firstApron, to: Math.min(p, c.secondApron), rate: 2.5, amount: round1(b2 * 2.5) });
    }
    if (p > c.secondApron) {
      var b3 = p - c.secondApron;
      bill += b3 * 3.5; brackets.push({ from: c.secondApron, to: p, rate: 3.5, amount: round1(b3 * 3.5) });
    }
    var repeater = state.repeater ? 1.25 : 1;
    return { bill: round1(bill * repeater), brackets: brackets, repeater: !!state.repeater };
  }

  function seasonFinance(state) {
    var fin = finOf(state);
    var team = teamOf(state, state.userTeam);
    var perGame = gameRevenue(state);
    var gate = perGame.total * fin.homeGames;
    var revFx = 1 + staffEffects(state).revenue;
    var sponsorship = round2(((team ? team.market : 5.5) * 8 + teamRating(state, state.userTeam) * 0.3) * revFx * fin.moneyScale);
    var shared = round2((55 + (team ? team.market : 5.5) * 2) * revFx * fin.moneyScale);
    var tax = taxBill(state).bill;
    var payroll = payrollOf(state, state.userTeam);
    var staff = round2(
      staffSalaryOf(state, 'coach') +
      staffSalaryOf(state, 'assistantCoach') +
      staffSalaryOf(state, 'chiefScout') +
      staffSalaryOf(state, 'doctor') +
      staffSalaryOf(state, 'assistantGM') +
      staffSalaryOf(state, 'cfo')
    );
    var budget = state.finances.budget;
    var ops = round2((budget.operations || 0) + (budget.marketing || 0) + (budget.scouting || 0) + (budget.training || 0) + (budget.medical || 0) + (budget.facilities || 0));
    var revenue = round2(gate + sponsorship + shared + fin.nationalTV + (state.record.wins >= 45 ? 10 * fin.moneyScale : 0));
    var expenses = round2(payroll + staff + ops + fin.travel + tax);
    return {
      gate: round2(gate), sponsorship: sponsorship, shared: shared,
      nationalTV: fin.nationalTV, playoffBonus: state.record.wins >= 45 ? round1(10 * fin.moneyScale) : 0,
      revenue: revenue, payroll: payroll, staff: staff, ops: ops, travel: fin.travel,
      tax: tax, expenses: expenses, net: round2(revenue - expenses),
      perGame: perGame
    };
  }

  function simulateHomeGame(state) {
    var g = gameRevenue(state);
    var rev = state.finances.revenue;
    rev.tickets = round2(rev.tickets + g.tickets);
    rev.concessions = round2(rev.concessions + g.concessions);
    rev.merch = round2(rev.merch + g.merch);
    rev.parking = round2(rev.parking + g.parking);
    rev.total = round2(rev.total + g.total);
    var gameCost = round2(payrollOf(state, state.userTeam) / 82 + finOf(state).staffBase / 82 + 1.5 * finOf(state).moneyScale);
    state.money = round2(state.money + g.total - gameCost);
    state.trust.fans = clamp(state.trust.fans + (g.attendance >= 15000 ? 0.25 : -0.1), 0, 100);
    state.trust.owner = clamp(state.trust.owner + 0.05, 0, 100);
    state.finances.lastGame = g;
    state.finances.history.unshift({
      season: state.season, day: state.day, type: '主场',
      attendance: g.attendance, revenue: g.total, cost: gameCost, net: round2(g.total - gameCost)
    });
    if (state.finances.history.length > 60) state.finances.history.pop();
    addLog(state, '主场收入 ' + g.total.toFixed(1) + 'M，净 ' + (g.total - gameCost).toFixed(1) + 'M。');
    return g;
  }

  function settleSeason(state) {
    if (state.seasonSettled) {
      return { already: true, net: 0, revenue: 0, expenses: 0, message: '本赛季已经结算过' };
    }
    var f = seasonFinance(state);
    f.already = false;
    state.seasonSettled = true;
    state.money = round2(state.money + f.net);
    state.finances.history.unshift({
      season: state.season, day: 999, type: '赛季结算',
      attendance: f.perGame.attendance, revenue: f.revenue, cost: f.expenses, net: f.net
    });
    if (state.finances.history.length > 60) state.finances.history.pop();
    state.trust.owner = clamp(state.trust.owner + (f.net >= 0 ? 1.5 : -2.5), 0, 100);
    state.trust.fans = clamp(state.trust.fans + (f.net >= 0 ? 0.5 : -0.5), 0, 100);
    addLog(state, '赛季结算：收入 ' + f.revenue.toFixed(1) + 'M，支出 ' + f.expenses.toFixed(1) + 'M，净 ' + f.net.toFixed(1) + 'M。');
    return f;
  }

  function setTicket(state, value) {
    var n = Number(value);
    state.finances.ticket = clamp(Math.round(isFinite(n) ? n : state.finances.ticket), 20, 200);
    return state.finances.ticket;
  }

  function advanceSeason(state) {
    var settle = state.seasonSettled ? null : settleSeason(state);
    // 全联盟年龄 +1，按同一套成长曲线推进；不逐条写日志，避免刷屏。
    state.players.forEach(function (p) {
      var growthAge = p.peakAge != null && p.age === p.peakAge ? p.age + 1 : p.age;
      var g = growthCurve(p, {
        age: growthAge,
        coachDev: state.staff.coach && !state.staff.coach.vacant ? state.staff.coach.dev : 0,
        training: state.gm.attributes.training,
        morale: p.morale,
        health: p.health,
        minutes: p.minutes
      });
      p.growthHistory.push({ season: state.season, age: p.age, delta: g.delta, rating: g.next });
      p.o = g.next;
      p.age += 1;
      advanceContractYear(p);
      // 过了巅峰年龄，潜力上限逐步回落；巅峰前不提前砍潜力。
      if (p.peakAge != null && p.age > p.peakAge) p.pot = Math.max(p.o, p.pot - 1);
      if (p.age >= 35) p.morale = clamp(p.morale - 1, 20, 95);
    });
    state.season += 1;
    state.day = 1;
    state.record = { wins: 0, losses: 0 };
    state.seasonSettled = false;
    state.ownerGoal.wins = 40 + (state.season % 3 === 0 ? 2 : 0);
    state.finances.revenue = {
      tickets: 0, concessions: 0, merch: 0, parking: 0,
      sponsorship: 0, nationalTV: 0, total: 0
    };
    state.finances.lastGame = null;
    state.teams.forEach(function (t) { t.wins = 0; t.losses = 0; });
    addLog(state, '进入第 ' + state.season + ' 赛季：全联盟年龄 +1，合同年限 -1。');
    recalcTeams(state);
    return { season: state.season, settle: settle };
  }

  function setBudget(state, key, value) {
    if (!state.finances.budget[key] && state.finances.budget[key] !== 0) return false;
    var n = Number(value);
    state.finances.budget[key] = clamp(Math.round(isFinite(n) ? n : state.finances.budget[key]), 0, Math.round(60 * moneyScale(state)));
    return true;
  }

  /* ============================== 规则提案 ============================== */

  function proposalWeights() {
    return RULE_CATEGORIES.map(function (c) { return { key: c.key, label: c.label, weight: c.weight }; });
  }

  function generateProposal(state) {
    var rnd = rngFrom((state.seed + state.rules.proposals.length * 97 + state.season * 13) >>> 0);
    var cat = pickWeighted(RULE_CATEGORIES, function (c) { return c.weight; }, rnd);
    var templates = RULE_TEMPLATES[cat.key] || [];
    var tpl = templates[Math.floor(rnd() * templates.length)];
    var proposal = {
      id: 'P' + (state.rules.proposals.length + 1),
      season: state.season,
      category: cat.key,
      categoryLabel: cat.label,
      title: tpl.title,
      desc: tpl.desc,
      effect: tpl.effect,
      votesFor: 0,
      votesAgainst: 0,
      threshold: 23,
      status: 'pending'
    };
    state.rules.proposals.unshift(proposal);
    addLog(state, '新提案：' + proposal.title);
    return proposal;
  }

  function voteProposal(state, id, playerYes) {
    var proposal = null;
    for (var i = 0; i < state.rules.proposals.length; i++) if (state.rules.proposals[i].id === id) proposal = state.rules.proposals[i];
    if (!proposal) return null;
    if (proposal.status !== 'pending') return proposal;
    var cat = RULE_CATEGORIES.filter(function (c) { return c.key === proposal.category; })[0] || { bias: 0 };
    var rnd = rngFrom((state.seed + hash(id) + state.season * 31) >>> 0);
    var yes = 0;
    for (var t = 0; t < state.teams.length; t++) {
      if (state.teams[t].abbr === state.userTeam) {
        if (playerYes) yes++;
        continue;
      }
      var p = 0.5 + cat.bias + (state.trust.owner - 50) / 1000 + (state.teams[t].market - 5) * 0.008;
      if (rnd() < clamp(p, 0.2, 0.8)) yes++;
    }
    proposal.votesFor = yes;
    proposal.votesAgainst = state.teams.length - yes;
    proposal.status = yes >= proposal.threshold ? 'approved' : 'rejected';
    state.rules.history.unshift({
      season: state.season, id: proposal.id, title: proposal.title,
      yes: proposal.votesFor, no: proposal.votesAgainst, status: proposal.status
    });
    if (state.rules.history.length > 40) state.rules.history.pop();
    state.trust.owner = clamp(state.trust.owner + (proposal.status === 'approved' ? 0.5 : -0.2), 0, 100);
    addLog(state, '投票：' + proposal.title + ' → ' + (proposal.status === 'approved' ? '通过' : '否决') + '（' + yes + ':' + (state.teams.length - yes) + '）');
    return proposal;
  }

  /* ============================== 老板 / 信任 ============================== */

  function trustBand(value) {
    var v = clamp(safe(value, 50), 0, 100);
    for (var i = 0; i < TRUST_BANDS.length; i++) if (v >= TRUST_BANDS[i].min && v <= TRUST_BANDS[i].max) return TRUST_BANDS[i];
    return TRUST_BANDS[TRUST_BANDS.length - 1];
  }

  function ownerEvaluation(state) {
    var wins = state.record.wins || 0;
    var losses = state.record.losses || 0;
    var games = wins + losses;
    var winPct = games ? wins / games : 0.5;
    var net = seasonFinance(state).net;
    var morale = state.players.filter(function (p) { return p.t === state.userTeam; })
      .reduce(function (s, p) { return s + p.morale; }, 0) / Math.max(1, rosterOf(state, state.userTeam).length);
    var score = state.trust.owner
      + (winPct - 0.5) * 30
      + (net >= state.ownerGoal.netIncome ? 4 : -5)
      + (morale - state.ownerGoal.morale) * 0.2;
    score = clamp(round1(score), 0, 100);
    var band = trustBand(score);
    return {
      score: score, band: band, winPct: round2(winPct), net: net, morale: round1(morale),
      goalWins: state.ownerGoal.wins,
      fired: band.key === 'fired',
      warning: band.key === 'hot'
    };
  }

  function tickTrust(state, event, amount) {
    var map = {
      win: { owner: 0.2, players: 0.25, fans: 0.3 },
      loss: { owner: -0.25, players: -0.3, fans: -0.2 },
      trade: { owner: 0.5, agents: 1.2 },
      promise_kept: { owner: 1, players: 2, agents: 2 },
      promise_broken: { owner: -3, players: -4, agents: -5 },
      playoff: { owner: 3, players: 2, fans: 4 },
      championship: { owner: 8, players: 5, fans: 8 },
      over_tax: { owner: -2, fans: -0.5 },
      under_budget: { owner: 1, fans: 0.2 }
    };
    var delta = map[event] || {};
    Object.keys(delta).forEach(function (k) {
      state.trust[k] = clamp(state.trust[k] + delta[k] * (amount == null ? 1 : amount), 0, 100);
    });
    addLog(state, '信任变化：' + event + ' → 老板 ' + Math.round(state.trust.owner) + ' / 球员 ' + Math.round(state.trust.players) + ' / 经纪人 ' + Math.round(state.trust.agents));
    return state.trust;
  }

  function recordGame(state, won, margin) {
    if (won) { state.record.wins += 1; tickTrust(state, 'win'); }
    else { state.record.losses += 1; tickTrust(state, 'loss'); }
    var t = teamOf(state, state.userTeam);
    if (t) { t.wins = state.record.wins; t.losses = state.record.losses; }
    addLog(state, (won ? '胜' : '负') + ' ' + (margin == null ? '' : (margin > 0 ? '+' : '') + margin) + '，战绩 ' + state.record.wins + '-' + state.record.losses);
    return state.record;
  }

  /* ============================== 总经理 ============================== */

  function gmUpgradeCost(level) { return (level + 1) * 2; }

  function addGMXP(state, amount) {
    var n = Math.max(0, Math.round(Number(amount) || 0));
    if (!n) return { ok: false, msg: '经验值无效' };
    state.gm = state.gm || { level: 1, xp: 0, attributes: {}, perks: [] };
    state.gm.xp = Math.max(0, Number(state.gm.xp) || 0) + n;
    addLog(state, 'GM 获得经验 +' + n + ' XP（当前 ' + state.gm.xp + ' XP）');
    return { ok: true, msg: '总经理经验 +' + n + ' XP', xp: state.gm.xp };
  }

  function upgradeGM(state, key) {
    var attr = state.gm.attributes[key];
    if (attr == null) return { ok: false, msg: '属性不存在' };
    if (attr >= 5) return { ok: false, msg: '已满级' };
    var cost = gmUpgradeCost(attr);
    if (state.gm.xp < cost) return { ok: false, msg: 'XP 不足，需要 ' + cost };
    state.gm.xp -= cost;
    state.gm.attributes[key] = attr + 1;
    state.gm.level = (state.gm.level || 1) + 1;
    addLog(state, 'GM 升级：' + key + ' → ' + state.gm.attributes[key]);
    return { ok: true, msg: '升级成功', level: state.gm.attributes[key] };
  }

  function unlockPerk(state, key) {
    var perk = GM_PERKS.filter(function (x) { return x.key === key; })[0];
    if (!perk) return { ok: false, msg: '特长不存在' };
    if (state.gm.perks.indexOf(key) >= 0) return { ok: false, msg: '已解锁' };
    if (state.gm.xp < perk.cost) return { ok: false, msg: 'XP 不足，需要 ' + perk.cost };
    state.gm.xp -= perk.cost;
    state.gm.perks.push(key);
    addLog(state, '解锁 GM 特长：' + perk.label);
    return { ok: true, msg: '已解锁 ' + perk.label };
  }

  function gmEffects(state) {
    var a = state.gm.attributes;
    var perks = state.gm.perks || [];
    return {
      negotiation: round2(1 - a.negotiation * 0.015 - (perks.indexOf('master_negotiator') >= 0 ? 0.04 : 0)),
      tax: round2(1 - (perks.indexOf('cap_guru') >= 0 ? 0.08 : 0)),
      culture: round2(1 + a.culture * 0.02 + (perks.indexOf('talent_whisperer') >= 0 ? 0.05 : 0)),
      scouting: round2(1 + a.scouting * 0.02 + (perks.indexOf('draft_savant') >= 0 ? 0.05 : 0)),
      training: round2(1 + a.training * 0.03),
      injury: round2(1 - (perks.indexOf('load_manager') >= 0 ? 0.1 : 0))
    };
  }

  /* ============================== 球队搬迁 ============================== */

  function relocationQuote(state, cityKey, stadiumKey) {
    var city = CITIES.filter(function (c) { return c.key === cityKey; })[0] || CITIES[0];
    var stadium = STADIUMS.filter(function (s) { return s.key === stadiumKey; })[0] || STADIUMS[0];
    var costScale = state.relocationScale == null ? 1 : state.relocationScale;
    // 球馆/搬迁属于资本支出：按票价尺度（平方根）缩放，1991 年建馆约 1 亿美元量级
    var cost = round1((city.cost + stadium.cost) * costScale * priceScale(state));
    var revenueBoost = round2((city.market - 7.0) * 1.5 + (stadium.prestige - 6) * 0.8);
    var costRatio = (city.cost + stadium.cost) / 520; // 相对最贵球馆，跨时代同一口径
    var approval = clamp(Math.round(55 + revenueBoost * 2 - costRatio * 15 + state.trust.owner * 0.35), 0, 100);
    return {
      city: city, stadium: stadium, cost: cost,
      revenueBoost: revenueBoost, approval: approval,
      can: state.money >= cost && approval >= 55,
      reasons: [
        state.money >= cost ? '资金足够' : '资金不足：需要 ' + cost.toFixed(1) + 'M',
        approval >= 55 ? '老板批准' : '老板否决：支持度 ' + approval
      ]
    };
  }

  function executeRelocation(state, cityKey, stadiumKey) {
    var q = relocationQuote(state, cityKey, stadiumKey);
    if (!q.can) return { ok: false, quote: q, msg: q.reasons.join('；') };
    state.money = round2(state.money - q.cost);
    state.relocation = { city: cityKey, stadium: stadiumKey, moved: true };
    var t = teamOf(state, state.userTeam);
    if (t) { t.city = q.city.name; t.stadium = q.stadium.name; t.market = q.city.market; }
    state.trust.owner = clamp(state.trust.owner - 2, 0, 100);
    state.trust.fans = clamp(state.trust.fans + (q.city.fans - 55) * 0.5, 0, 100);
    addLog(state, '球队搬迁：' + q.city.name + ' / ' + q.stadium.name + '，花费 ' + q.cost.toFixed(1) + 'M。');
    recalcTeams(state);
    return { ok: true, quote: q, msg: '搬迁完成。' };
  }

  /* ============================== 日志 ============================== */

  function addLog(state, text) {
    state.log.unshift({ season: state.season, day: state.day, text: text });
    if (state.log.length > 60) state.log.pop();
  }

  /* ============================== 导出 ============================== */

  return {
    CBA: CBA,
    TEAM_MARKET: TEAM_MARKET,
    RULE_CATEGORIES: RULE_CATEGORIES,
    RULE_TEMPLATES: RULE_TEMPLATES,
    TRUST_BANDS: TRUST_BANDS,
    GM_ATTRIBUTES: GM_ATTRIBUTES,
    GM_PERKS: GM_PERKS,
    CITIES: CITIES,
    STADIUMS: STADIUMS,
    FIN: FIN,

    initState: initState,
    teamOf: teamOf,
    teamName: teamName,
    rosterOf: rosterOf,
    teamRating: teamRating,
    payrollOf: payrollOf,
    nextPayrollOf: nextPayrollOf,
    teamNeeds: teamNeeds,
    capSheet: capSheet,
    primaryPos: primaryPos,
    playerByName: playerByName,

    fairSalary: fairSalary,
    tradeValue: tradeValue,
    pickValue: pickValue,
    pickAssetValue: pickAssetValue,
    projectedPickSlot: projectedPickSlot,
    packageValue: packageValue,
    packageSalary: packageSalary,
    tradeDecision: tradeDecision,
    executeTrade: executeTrade,
    forceTrade: forceTrade,

    growthCurve: growthCurve,
    projectCareer: projectCareer,

    freeAgentAsk: freeAgentAsk,
    negotiateFA: negotiateFA,
    signFA: signFA,
    CONTRACT_RULES: CONTRACT_RULES,
    contractRulesFor: contractRulesFor,
    normalizeContract: normalizeContract,
    extensionCheck: extensionCheck,
    extensionMaxYears: extensionMaxYears,
    extensionEligible: extensionEligible,
    extensionStatus: extensionStatus,
    extensionAsk: extensionAsk,
    extensionOfferResult: extensionOfferResult,
    extendPlayer: extendPlayer,
    advanceContractYear: advanceContractYear,
    renewStaff: renewStaff,
    staffEffects: staffEffects,
    STAFF_ROLE_META: STAFF_ROLE_META,
    ensureStaffMarket: ensureStaffMarket,
    fireStaff: fireStaff,
    hireStaff: hireStaff,
    vacantStaff: vacantStaff,
    staffPersonOf: staffPersonOf,
    staffRatingOf: staffRatingOf,
    staffSalaryOf: staffSalaryOf,
    isVacant: isVacant,

    financeConstants: financeConstants,
    moneyScale: moneyScale,
    priceScale: priceScale,
    finOf: finOf,
    attendanceEstimate: attendanceEstimate,
    gameRevenue: gameRevenue,
    taxBill: taxBill,
    seasonFinance: seasonFinance,
    simulateHomeGame: simulateHomeGame,
    settleSeason: settleSeason,
    advanceSeason: advanceSeason,
    setTicket: setTicket,
    setBudget: setBudget,

    proposalWeights: proposalWeights,
    generateProposal: generateProposal,
    voteProposal: voteProposal,

    trustBand: trustBand,
    ownerEvaluation: ownerEvaluation,
    tickTrust: tickTrust,
    recordGame: recordGame,

    gmUpgradeCost: gmUpgradeCost,
    addGMXP: addGMXP,
    upgradeGM: upgradeGM,
    unlockPerk: unlockPerk,
    gmEffects: gmEffects,

    relocationQuote: relocationQuote,
    executeRelocation: executeRelocation,

    addLog: addLog,
    recalcTeams: recalcTeams
  };
});
