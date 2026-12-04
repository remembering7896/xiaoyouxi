/* NBA 联盟模式引擎 —— 依赖 engine.js（比赛模拟）与 data.js（现代 30 队 525 人 2K27 评分）
 * 历史时代阵容由 front-office/era-rosters.js 提供（2kAuction MyNBA Era 名单）
 * 常规赛 82 场 / 战绩榜 / 球员赛季累计 / 季后赛七场四胜 / localStorage 存档 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./badges.js'));
  else root.NBALeague = factory(root.NBAEngine, root.NBABadges);
})(typeof self !== 'undefined' ? self : this, function (E, BADGES) {
  'use strict';
  BADGES = BADGES || null;


  function decodeName(s) {
    return String(s)
      .replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(+d); })
      .replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  }

  /* 官方中文名由 player-names.js 提供；英文原名保留在 p.en，
     供头像、薪资、年龄等仍以英文索引的数据表使用。 */
  function zhNameOf(name) {
    if (typeof window !== 'undefined' && window.NBA_ZH_NAME) return window.NBA_ZH_NAME(name);
    if (typeof globalThis !== 'undefined' && globalThis.NBA_ZH_NAME) return globalThis.NBA_ZH_NAME(name);
    return decodeName(name);
  }
  function zhUniqueOf(name, en, used, pos) {
    var base = zhNameOf(name);
    if (typeof window !== 'undefined' && window.NBA_ZH_UNIQUE) return window.NBA_ZH_UNIQUE(base, en, used, pos);
    if (typeof globalThis !== 'undefined' && globalThis.NBA_ZH_UNIQUE) return globalThis.NBA_ZH_UNIQUE(base, en, used, pos);
    return base;
  }
  function enNameOf(p) { return (p && (p.en || p.enName || p.originalName)) || (p && p.n) || ''; }

  var DATA = null, PRISTINE = null, ORIGINAL = null;
  function setData(d) {
    DATA = d;
    PRISTINE = {};
    ORIGINAL = (d.players || []).slice();
    var usedZh = {};
    (d.players || []).forEach(function (p) {
      var en = p.en || decodeName(p.n);
      p.en = en;
      p.n = zhUniqueOf(en, en, usedZh, p.p);
      p.first = String(p.n).split('·')[0] || p.n;
      p.last = String(p.n).split('·').slice(1).join('·') || p.n;
      PRISTINE[p.n] = p.t;
    });
    if (E && E.setData) E.setData(d);
  }

  var CITY = {
    ATL: '亚特兰大', BOS: '波士顿', BKN: '布鲁克林', CHA: '夏洛特', CHI: '芝加哥',
    CLE: '克利夫兰', DAL: '达拉斯', DEN: '丹佛', DET: '底特律', GSW: '金州',
    HOU: '休斯顿', IND: '印第安纳', LAC: '洛杉矶', LAL: '洛杉矶', MEM: '孟菲斯',
    MIA: '迈阿密', MIL: '密尔沃基', MIN: '明尼苏达', NOP: '新奥尔良', NYK: '纽约',
    OKC: '俄克拉荷马', ORL: '奥兰多', PHI: '费城', PHX: '菲尼克斯', POR: '波特兰',
    SAC: '萨克拉门托', SAS: '圣安东尼奥', TOR: '多伦多', UTA: '犹他', WAS: '华盛顿'
  };

  var CONF = {}, DIV = {};
  var EAST = ['ATL', 'BOS', 'BKN', 'CHA', 'CHI', 'CLE', 'DET', 'IND', 'MIA', 'MIL', 'NYK', 'ORL', 'PHI', 'TOR', 'WAS'];
  var WEST = ['DAL', 'DEN', 'GSW', 'HOU', 'LAC', 'LAL', 'MEM', 'MIN', 'NOP', 'OKC', 'PHX', 'POR', 'SAC', 'SAS', 'UTA'];
  var DIVS = {
    '大西洋': ['BOS', 'BKN', 'NYK', 'PHI', 'TOR'],
    '中部': ['CHI', 'CLE', 'DET', 'IND', 'MIL'],
    '东南': ['ATL', 'CHA', 'MIA', 'ORL', 'WAS'],
    '西北': ['DEN', 'MIN', 'OKC', 'POR', 'UTA'],
    '太平洋': ['GSW', 'LAC', 'LAL', 'PHX', 'SAC'],
    '西南': ['DAL', 'HOU', 'MEM', 'NOP', 'SAS']
  };
  EAST.forEach(function (a) { CONF[a] = 'E'; });
  WEST.forEach(function (a) { CONF[a] = 'W'; });
  Object.keys(DIVS).forEach(function (d) { DIVS[d].forEach(function (a) { DIV[a] = d; }); });

  /* ---------- 时代 / CBA ---------- */
  // 单位：百万美元。2026-27 为 NBA 官方 2026-06-30 公布数字。
  var ERAS = {
    magic1983: {
      key: 'magic1983', label: '魔术师 vs 伯德', years: '1983-84', startYear: 1983,
      cap: 3.6, tax: null, minTeam: 3.24, firstApron: null, secondApron: null,
      maxSalary: 0.9, minSalary: 0.04, rookieScale: true,
      mle: 0.3, three: 0.38, pace: 1.04, foul: 1.08, playoffTeams: 12, draftRounds: 3,
      note: '工资帽元年；无奢侈税、无土豪线；hand-check 合法；三分刚起步；季后赛 12 队（东西部各 6 队，前 2 轮空）。'
    },
    jordan1991: {
      key: 'jordan1991', label: '乔丹时代', years: '1991-92', startYear: 1991,
      cap: 12.5, tax: null, minTeam: 11.25, firstApron: null, secondApron: null,
      maxSalary: 3.125, minSalary: 0.11, rookieScale: true,
      mle: 1.0, three: 0.72, pace: 1.0, foul: 1.04, playoffTeams: 16, draftRounds: 2,
      note: '无奢侈税、无土豪线；hand-check 仍合法；三分占比低；季后赛 16 队。'
    },
    kobe2002: {
      key: 'kobe2002', label: '科比时代', years: '2002-03', startYear: 2002,
      cap: 40.271, tax: 52.9, minTeam: 36.244, firstApron: null, secondApron: null,
      maxSalary: 14.095, minSalary: 0.35, rookieScale: true,
      mle: 4.5, three: 0.86, pace: 0.97, foul: 1.0, playoffTeams: 16, draftRounds: 2,
      note: '奢侈税已存在，但还没有第一/第二土豪线；hand-check 2004 年后才取消；季后赛 16 队。'
    },
    lebron2012: {
      key: 'lebron2012', label: '勒布朗时代', years: '2012-13', startYear: 2012,
      cap: 58.044, tax: 70.307, minTeam: 52.24, firstApron: 74.307, secondApron: null,
      maxSalary: 20.315, minSalary: 0.473, rookieScale: true,
      mle: 5.0, three: 1.0, pace: 0.98, foul: 1.0, playoffTeams: 16, draftRounds: 2,
      note: '第一土豪线（Apron）已存在，第二土豪线尚未设立；季后赛 16 队。'
    },
    curry2016: {
      key: 'curry2016', label: '库里时代', years: '2016-17', startYear: 2016,
      cap: 94.143, tax: 113.287, minTeam: 84.729, firstApron: 117.287, secondApron: null,
      maxSalary: 32.95, minSalary: 0.543, rookieScale: true,
      mle: 5.628, three: 1.15, pace: 1.02, foul: 1.0, playoffTeams: 16, draftRounds: 2,
      note: '工资帽暴涨年；第一土豪线存在，第二土豪线尚未设立；三分革命；季后赛 16 队。'
    },
    modern2026: {
      key: 'modern2026', label: '现代联盟', years: '2026-27', startYear: 2026,
      cap: 180, tax: 204.9, minTeam: 162, firstApron: 213.6, secondApron: 226.1,
      maxSalary: 63, minSalary: 1.36, rookieScale: true,
      mle: 15.02, taxpayerMle: 6.06, roomMle: 9.37,
      three: 1.0, pace: 1.0, foul: 1.0, playoffTeams: 16, draftRounds: 2, playIn: true,
      note: '2026-27 预计工资帽 180M、奢侈税 204.9M、第一土豪线 213.6M、第二土豪线 226.1M；二轮/落选合同与双向合同。'
    }
  };
  var ERA_ORDER = ['magic1983', 'jordan1991', 'kobe2002', 'lebron2012', 'curry2016', 'modern2026'];
  var ARCHIVE_ERAS = ['magic1983', 'jordan1991', 'kobe2002', 'lebron2012', 'curry2016'];
  var TEAM_ORDER = Object.keys(CONF);
  var ARCHIVE_PER_TEAM = 3;
  var ARCHIVE_TOTAL = 200; // 只做上限；实际按 5 个时代分完 490 人，90 人进队，其余做档案自由球员

  /* 2K27 存档名单里的历史/自定义球员：只对有名有姓的球员做“名望/年代”映射，
   * 评分不是 2K 官方历史评分，默认 68–86；下面这些是手工钉住的时代代表。 */
  var ARCHIVE_STARS = {
    magic1983: [
      { n: 'Julius Erving', t: 'PHI', o: 96, p: 'SF', arch: 'wing', age: 33 },
      { n: 'Adrian Dantley', t: 'UTA', o: 92, p: 'SF', arch: 'wing', age: 27 },
      { n: 'Dennis Johnson', t: 'BOS', o: 89, p: 'SG', arch: 'wing', age: 29 },
      { n: 'Bob Lanier', t: 'MIL', o: 88, p: 'C', arch: 'post', age: 35 },
      { n: 'Earl Monroe', t: 'NYK', o: 88, p: 'SG', arch: 'creator', age: 38 },
      { n: 'Gail Goodrich', t: 'LAL', o: 87, p: 'SG', arch: 'sharpshooter', age: 40 },
      { n: 'Dominique Wilkins', t: 'ATL', o: 91, p: 'SF', arch: 'slasher', age: 24 },
      { n: 'Darrell Griffith', t: 'UTA', o: 87, p: 'SG', arch: 'slasher', age: 25 },
      { n: 'Rick Mahorn', t: 'DET', o: 84, p: 'PF', arch: 'post', age: 25 },
      { n: 'Wes Matthews', t: 'ATL', o: 84, p: 'SG', arch: 'creator', age: 24 },
      { n: 'Herb Williams', t: 'IND', o: 84, p: 'C', arch: 'post', age: 25 }
    ],
    jordan1991: [
      { n: 'Michael Jordan', t: 'CHI', o: 99, p: 'SG', arch: 'slasher', age: 28 },
      { n: 'Hakeem Olajuwon', t: 'HOU', o: 96, p: 'C', arch: 'post', age: 29 },
      { n: 'David Robinson', t: 'SAS', o: 95, p: 'C', arch: 'post', age: 26 },
      { n: 'Fat Lever', t: 'DAL', o: 87, p: 'PG', arch: 'playmaker', age: 30 },
      { n: 'Michael Adams', t: 'DEN', o: 86, p: 'PG', arch: 'creator', age: 28 },
      { n: 'Jay Humphries', t: 'MIL', o: 84, p: 'SG', arch: 'creator', age: 28 },
      { n: 'Byron Scott', t: 'LAL', o: 86, p: 'SG', arch: 'sharpshooter', age: 30 },
      { n: 'Craig Ehlo', t: 'CLE', o: 83, p: 'SG', arch: 'wing', age: 29 },
      { n: 'Randy Wittman', t: 'ATL', o: 82, p: 'SG', arch: 'sharpshooter', age: 31 },
      { n: 'Scott Hastings', t: 'DET', o: 80, p: 'PF', arch: 'post', age: 31 }
    ],
    kobe2002: [
      { n: 'Dirk Nowitzki', t: 'DAL', o: 94, p: 'PF', arch: 'stretch', age: 24 },
      { n: 'Tracy McGrady', t: 'ORL', o: 94, p: 'SG', arch: 'slasher', age: 23 },
      { n: 'Ray Allen', t: 'MIL', o: 91, p: 'SG', arch: 'sharpshooter', age: 27 },
      { n: 'Vlade Divac', t: 'SAC', o: 86, p: 'C', arch: 'post', age: 34 },
      { n: 'Arvydas Sabonis', t: 'POR', o: 88, p: 'C', arch: 'post', age: 37 },
      { n: 'Elton Brand', t: 'LAC', o: 88, p: 'PF', arch: 'post', age: 23 },
      { n: 'Baron Davis', t: 'CHA', o: 88, p: 'PG', arch: 'creator', age: 23 },
      { n: 'Steve Francis', t: 'HOU', o: 88, p: 'PG', arch: 'slasher', age: 25 },
      { n: 'Jason Terry', t: 'ATL', o: 86, p: 'PG', arch: 'sharpshooter', age: 25 },
      { n: 'Manu Ginóbili', t: 'SAS', o: 88, p: 'SG', arch: 'creator', age: 25 },
      { n: 'Tony Parker', t: 'SAS', o: 87, p: 'PG', arch: 'slasher', age: 20 },
      { n: 'Ben Wallace', t: 'DET', o: 90, p: 'C', arch: 'rim', age: 28 },
      { n: 'Jerry Stackhouse', t: 'DET', o: 88, p: 'SG', arch: 'slasher', age: 28 },
      { n: 'Erick Dampier', t: 'GSW', o: 80, p: 'C', arch: 'rim', age: 27 },
      { n: 'Brian Grant', t: 'MIA', o: 82, p: 'PF', arch: 'post', age: 30 },
      { n: 'Doug Christie', t: 'SAC', o: 84, p: 'SG', arch: 'wing', age: 32 },
      { n: 'P.J. Brown', t: 'NOP', o: 82, p: 'PF', arch: 'post', age: 32 }
    ],
    lebron2012: [
      { n: 'Chris Paul', t: 'LAC', o: 95, p: 'PG', arch: 'playmaker', age: 27 },
      { n: 'Blake Griffin', t: 'LAC', o: 91, p: 'PF', arch: 'post', age: 23 },
      { n: 'Russell Westbrook', t: 'OKC', o: 94, p: 'PG', arch: 'slasher', age: 24 },
      { n: 'LaMarcus Aldridge', t: 'POR', o: 89, p: 'PF', arch: 'post', age: 27 },
      { n: 'Kyle Lowry', t: 'TOR', o: 88, p: 'PG', arch: 'playmaker', age: 26 },
      { n: 'Zach Randolph', t: 'MEM', o: 88, p: 'PF', arch: 'post', age: 31 },
      { n: 'DeMarcus Cousins', t: 'SAC', o: 88, p: 'C', arch: 'post', age: 22 },
      { n: 'Serge Ibaka', t: 'OKC', o: 86, p: 'PF', arch: 'rim', age: 23 },
      { n: 'Mario Chalmers', t: 'MIA', o: 82, p: 'PG', arch: 'playmaker', age: 26 },
      { n: 'Patrick Beverley', t: 'HOU', o: 82, p: 'PG', arch: 'wing', age: 24 },
      { n: 'Aron Baynes', t: 'SAS', o: 79, p: 'C', arch: 'rim', age: 26 }
    ],
    curry2016: [
      { n: 'Chris Paul', t: 'LAC', o: 94, p: 'PG', arch: 'playmaker', age: 31 },
      { n: 'Russell Westbrook', t: 'OKC', o: 96, p: 'PG', arch: 'slasher', age: 28 },
      { n: 'LaMarcus Aldridge', t: 'SAS', o: 89, p: 'PF', arch: 'post', age: 31 },
      { n: 'Kyle Lowry', t: 'TOR', o: 90, p: 'PG', arch: 'playmaker', age: 30 },
      { n: 'Zach Randolph', t: 'MEM', o: 86, p: 'PF', arch: 'post', age: 35 },
      { n: 'DeMarcus Cousins', t: 'SAC', o: 90, p: 'C', arch: 'post', age: 26 },
      { n: 'Serge Ibaka', t: 'ORL', o: 85, p: 'PF', arch: 'rim', age: 27 },
      { n: 'Patrick Beverley', t: 'HOU', o: 83, p: 'PG', arch: 'wing', age: 28 },
      { n: 'Aron Baynes', t: 'DET', o: 80, p: 'C', arch: 'rim', age: 30 },
      { n: 'J.J. Redick', t: 'LAC', o: 83, p: 'SG', arch: 'sharpshooter', age: 32 }
    ]
  };

  // leagueTrade：非玩家球队之间的 AI↔AI 交易，默认开启；trade 仍是 AI→玩家的自动报价。
  var DEFAULT_AUTO = { draft: false, freeAgency: true, reSign: true, trade: false, leagueTrade: true };
  var AI_TRADE_INTERVAL = 10;        // 常规赛每 10 天处理一轮联盟 AI 交易
  var AI_TRADE_DEADLINE_DAY = 112;   // 第 112 天为 AI 交易截止日；截止日当天最多两笔
  var BASE_CAP = ERAS.modern2026.cap;

  /* 2K27 IPA 的自由市场调参结构：字段名来自主程序 FRANCHISE_SIGN_TUNING。
   * 这里按本项目的 0–100 兴趣分和工资帽比例落成可玩参数，不冒充 IPA 原始数值。 */
  var FA_RULES = {
    phaseMoratorium: 'moratorium',
    phaseOffers: 'offers',
    minContractAcceptanceInterest: 45,
    maxContractAcceptanceInterest: 92,
    minSalaryInterest: 40,
    consideredSalaryInterest: 58,
    fullSalaryInterest: 82,
    maxSalaryInterest: 96,
    maxNumberPerPosition: 5,
    targetRosterSize: 15,
    zeroInterestMinChance: 0.04,
    counterRound: 2,
    counterMinInterest: -22,
    counterMaxInterest: -1,
    counterMinWageBoost: 0.04,
    counterMaxWageBoost: 0.12,
    faReofferProbability: 0.55,
    faDefaultRaise: 0.05,
    faMaxSalaryReserve: 0.9,
    faTargetNumPlayers: 3,
    faMinPotential: 0.55,
    faMinOverall: 66,
    winnerMin: 0.35,
    winnerMax: 0.8,
    minVeteranOvr: 78,
    minVeteranAge: 25,
    minVeteranMinChance: 0.5,
    cpuCapCheatMultiplier: 1.05,
    maxDesperation: 0.2,
    fullBirdYears: 2,
    earlyBirdYears: 1,
    capHoldBirdRate: 1.5,
    capHoldEarlyRate: 1.3,
    capHoldNonBirdRate: 1.2,
    capHoldRookieRate: 2.0,
    qualifyingOfferRate: 1.25,
    maxContractLength: 4,
    maxBirdContractLength: 5
  };
  var FA_PHASE_CN = { moratorium: '莫拉托里姆', offers: '自由市场报价' };

  function eraOf(state) { return (state && state.eraInfo) || ERAS[(state && state.era) || 'modern2026'] || ERAS.modern2026; }
  function round1(v) { return Math.round(v * 10) / 10; }
  function round2(v) { return Math.round(v * 100) / 100; }
  function seasonLabel(state) {
    var e = eraOf(state), y = (e.startYear || 2026) + Math.max(0, (state.season || 1) - 1);
    return y + '-' + String((y + 1) % 100).padStart(2, '0');
  }
  // 按历史记录里保存的赛季编号（1、2、3…）换算成真实年份区间，供历史表/徽章/奖项等展示使用。
  function yearLabelFor(state, seasonNum) {
    var e = eraOf(state), y = (e.startYear || 2026) + Math.max(0, (seasonNum || 1) - 1);
    return y + '-' + String((y + 1) % 100).padStart(2, '0');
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
  function shuffled(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- 赛程 ---------- */
  function buildMatchups(teamList) {
    var list = teamList && teamList.length ? teamList.slice() : Object.keys(CONF);
    var games = [];
    function addPair(x, y) {
      games.push({ h: x, a: y });
      games.push({ h: y, a: x });
    }
    if (list.length === 30) {
      for (var i = 0; i < list.length; i++) {
        for (var j = i + 1; j < list.length; j++) addPair(list[i], list[j]);
      }
      var extra = [];
      [EAST, WEST].forEach(function (conf) {
        var n = conf.length;
        for (var a = 0; a < n; a++) {
          for (var b = a + 1; b < n; b++) {
            var raw = b - a, d = Math.min(raw, n - raw);
            if (d <= 6) extra.push([conf[a], conf[b]]);
          }
        }
      });
      extra.forEach(function (p) { addPair(p[0], p[1]); });
      return games;
    }
    // 历史年代：23/27/29 队，逐场配平到每队 82 场；不引入现代扩张队。
    var left = {}, home = {}, pairs = {};
    list.forEach(function (t) { left[t] = 82; home[t] = 0; });
    var total = list.length * 82 / 2;
    for (var g = 0; g < total; g++) {
      var avail = list.filter(function (t) { return left[t] > 0; });
      if (avail.length < 2) break;
      avail.sort(function (x, y) {
        return (left[y] - left[x]) || (home[x] - home[y]) || (x < y ? -1 : 1);
      });
      var a = avail[0];
      var poolB = avail.slice(1).sort(function (x, y) {
        var kx = a < x ? a + '|' + x : x + '|' + a;
        var ky = a < y ? a + '|' + y : y + '|' + a;
        return (left[y] - left[x]) || ((pairs[kx] || 0) - (pairs[ky] || 0)) || (x < y ? -1 : 1);
      });
      var b = poolB[0];
      var h = home[a] < home[b] ? a : home[b] < home[a] ? b : (g % 2 ? b : a);
      var aw = h === a ? b : a;
      games.push({ h: h, a: aw });
      var k = a < b ? a + '|' + b : b + '|' + a;
      pairs[k] = (pairs[k] || 0) + 1;
      left[a]--; left[b]--; home[h]++;
    }
    // 主客场回平到每队 41 主 41 客
    var hc = {};
    list.forEach(function (t) { hc[t] = 0; });
    games.forEach(function (g) { hc[g.h]++; });
    var changed = true;
    while (changed) {
      changed = false;
      for (var q = 0; q < games.length; q++) {
        var gm = games[q];
        if (hc[gm.h] > 41 && hc[gm.a] < 41) {
          var oldH = gm.h; gm.h = gm.a; gm.a = oldH;
          hc[gm.h]++; hc[gm.a]--;
          changed = true;
        }
      }
    }
    return games;
  }

  function buildSchedule(seed, teamMap) {
    var rnd = rngFrom(seed);
    var list = teamMap && Object.keys(teamMap).length ? Object.keys(teamMap) : Object.keys(CONF);
    var games = shuffled(buildMatchups(list), rnd);
    var played = {}, last = {};
    list.forEach(function (a) { played[a] = 0; last[a] = -9; });
    var sched = [], day = 0, pool = games;
    var TOTAL_DAYS = 168;
    while (pool.length && day < 240) {
      day++;
      var busy = {}, todays = [], keep = [];
      var quota = day * 82 / TOTAL_DAYS + 1.2;
      for (var i = 0; i < pool.length; i++) {
        var g = pool[i];
        if (todays.length >= 15) { keep.push(g); continue; }
        if (busy[g.h] || busy[g.a]) { keep.push(g); continue; }
        if (played[g.h] >= quota || played[g.a] >= quota) { keep.push(g); continue; }
        if (day - last[g.h] < 2 || day - last[g.a] < 2) { keep.push(g); continue; }
        todays.push(g);
        busy[g.h] = busy[g.a] = 1;
        last[g.h] = last[g.a] = day;
        played[g.h]++; played[g.a]++;
      }
      // 赛程后段（配额已高）允许放宽休息限制，避免拖延
      if (!todays.length) {
        for (var k = 0; k < keep.length && todays.length < 10; k++) {
          var g2 = keep[k];
          if (busy[g2.h] || busy[g2.a]) continue;
          todays.push(g2); busy[g2.h] = busy[g2.a] = 1; last[g2.h] = last[g2.a] = day;
          played[g2.h]++; played[g2.a]++;
          keep.splice(k, 1); k--;
        }
      }
      todays.forEach(function (g) { sched.push({ d: day, h: g.h, a: g.a, hs: null, as: null, done: false }); });
      pool = keep;
    }
    // 兜底：仍未排完的强行塞进后续日期
    var extraDay = day;
    while (pool.length) {
      extraDay++;
      var used = {};
      var take = 0;
      for (var m = 0; m < pool.length && take < 15; m++) {
        var gm = pool[m];
        if (used[gm.h] || used[gm.a]) continue;
        used[gm.h] = used[gm.a] = 1; take++;
        sched.push({ d: extraDay, h: gm.h, a: gm.a, hs: null, as: null, done: false });
        pool.splice(m, 1); m--;
      }
    }
    sched.sort(function (p, q) { return p.d - q.d; });
    return sched;
  }

  /* ---------- 经营 / 教练 / 训练 / 球探 / 新闻 ---------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  var FIRST = ['Mike', 'Dan', 'Rick', 'Steve', 'Tom', 'Jason', 'Mark', 'Chris', 'Nate', 'Ty', 'Wes', 'Erik', 'Brian', 'Kyle'];
  var LAST = ['Bridges', 'Foster', 'Malone', 'Reed', 'Carey', 'Hughes', 'Bennett', 'Ross', 'Vaughn', 'Cole', 'Nash', 'Hardy', 'Lowe', 'Pierce'];

  function makeCoach(rnd, lo, hi) {
    lo = lo == null ? 58 : lo; hi = hi == null ? 94 : hi;
    var off = lo + Math.floor(rnd() * (hi - lo));
    var def = lo + Math.floor(rnd() * (hi - lo));
    var dev = lo + Math.floor(rnd() * (hi - lo));
    return {
      name: FIRST[Math.floor(rnd() * FIRST.length)] + ' ' + LAST[Math.floor(rnd() * LAST.length)],
      off: off, def: def, dev: dev,
      salary: Math.round((2.2 + (off + def + dev - 180) * 0.055) * 10) / 10
    };
  }

  var STAFF_BADGES = {
    off: { n: '进攻大师', desc: '球队命中率 +0.4%' },
    def: { n: '防守大师', desc: '对手命中率 -0.4%' },
    dev: { n: '培养专家', desc: '年轻球员成长更快' },
    fit: { n: '体能专家', desc: '体力衰减 -3%' },
    scout: { n: '球探人脉', desc: '每周考察点 +1' },
    negotiator: { n: '谈判专家', desc: '自由市场要价 -3%' },
    analytics: { n: '数据专家', desc: '比赛计划效果 +20%' }
  };
  var STAFF_BADGE_KEYS = Object.keys(STAFF_BADGES);

  function makeStaffBadges(rnd, n) {
    var pool = STAFF_BADGE_KEYS.slice(), out = [];
    n = n || 1;
    while (out.length < n && pool.length) {
      var i = Math.floor(rnd() * pool.length);
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }

  function staffPct(rating) {
    return Math.max(0, Math.min(1, ((Number(rating) || 60) - 60) / 39));
  }

  function staffEffects(state) {
    var st = (state && state.staff) || {};
    var assist = st.assist || {};
    var coach = st.coach || {};
    var assistant = st.assistantCoach || {
      rating: Math.round((((assist.off && assist.off.rating) || 70) + ((assist.def && assist.def.rating) || 70)) / 2)
    };
    var chiefScout = st.chiefScout || assist.scout || { rating: 70 };
    var doctor = st.doctor || assist.fit || { rating: 70 };
    var agm = st.assistantGM || { rating: 70 };
    var cfo = st.cfo || { rating: 70 };
    var headRating = coach.vacant ? 0 : Math.round(((Number(coach.off) || 70) + (Number(coach.def) || 70) + (Number(coach.dev) || 70)) / 3);
    var agmPct = staffPct(agm.rating);
    var cfoPct = staffPct(cfo.rating);
    var headPct = staffPct(headRating);
    var assistantPct = staffPct(assistant.rating);
    var scoutPct = staffPct(chiefScout.rating);
    var doctorPct = staffPct(doctor.rating);
    return {
      revenue: Math.round((agmPct * 0.12 + cfoPct * 0.08) * 1000) / 1000,
      team: Math.round((headPct * 0.12 + assistantPct * 0.08) * 1000) / 1000,
      scout: Math.round(scoutPct * 1000) / 1000,
      recovery: Math.round(doctorPct * 0.50 * 1000) / 1000,
      injury: Math.round(doctorPct * 0.20 * 1000) / 1000,
      ratings: {
        headCoach: headRating, assistantCoach: assistant.rating, chiefScout: chiefScout.rating,
        doctor: doctor.rating, assistantGM: agm.rating, cfo: cfo.rating
      }
    };
  }

  function rosterOf(abbr) {
    return DATA.players.filter(function (p) { return p.t === abbr; }).sort(function (a, b) { return b.o - a.o; });
  }
  function allActivePlayers(state) {
    var out = [];
    Object.keys(state.teams).forEach(function (ab) { out = out.concat(rosterOf(ab)); });
    return out;
  }
  function teamOvr(abbr) {
    var r = rosterOf(abbr).slice(0, 5);
    return Math.round(r.reduce(function (a, p) { return a + p.o; }, 0) / Math.max(1, r.length));
  }

  /* ---------- 合同 / 工资帽 ---------- */
  function salaryOf(p) { return Math.round(Math.max(1.2, (p.o - 58) * 0.45) * 10) / 10; }
  function tradeValue(p) { return Math.round(Math.pow(p.o / 75, 7) * 100) / 10; }

  /* ---------- 薪资模型：真实薪资 + 能力值/年龄/工资帽 ----------
   * 数据文件 data/salary-data.js 给出六个时代可查到的球员真实薪资（单位 M）；
   * 查不到的球员（虚构填充球员、自由球员、新秀）按“能力值 -> 占工资帽比例”曲线生成，
   * 曲线锚点来自 Basketball-Reference 各时代真实薪资分布（P75 分位），随时代工资帽推进。 */
  var SALARY_DATA = (typeof window !== 'undefined' && window.NBA_SALARY_DATA) || null;
  var SAL_TABLES = null;
  function salNorm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function salTables() {
    if (SAL_TABLES) return SAL_TABLES;
    SAL_TABLES = {};
    var src = SALARY_DATA && SALARY_DATA.eras ? SALARY_DATA.eras : {};
    Object.keys(src).forEach(function (k) {
      var m = Object.create(null);
      Object.keys(src[k] || {}).forEach(function (n) { m[salNorm(n)] = src[k][n]; });
      SAL_TABLES[k] = m;
    });
    return SAL_TABLES;
  }
  function realSalaryOf(state, p) {
    if (!p || !SALARY_DATA) return null;
    var t = salTables()[state.era || 'modern2026'];
    if (!t) return null;
    var v = t[salNorm(enNameOf(p))];
    return v > 0 ? v : null;
  }
  // 各时代 OVR -> 占工资帽比例锚点（[能力值, 比例]），由真实薪资分布校准
  var OVR_ANCHORS = {
    magic1983: [[62, 0.007], [66, 0.015], [70, 0.028], [75, 0.048], [80, 0.080], [85, 0.120], [90, 0.180], [95, 0.260], [99, 0.300]],
    jordan1991: [[62, 0.007], [66, 0.015], [70, 0.028], [75, 0.048], [80, 0.080], [85, 0.125], [90, 0.190], [95, 0.265], [99, 0.320]],
    kobe2002: [[62, 0.007], [66, 0.012], [70, 0.024], [75, 0.048], [80, 0.085], [85, 0.132], [90, 0.200], [95, 0.280], [99, 0.340]],
    lebron2012: [[62, 0.007], [66, 0.011], [70, 0.022], [75, 0.046], [80, 0.080], [85, 0.128], [90, 0.195], [95, 0.280], [99, 0.350]],
    curry2016: [[62, 0.007], [66, 0.011], [70, 0.022], [75, 0.046], [80, 0.080], [85, 0.128], [90, 0.195], [95, 0.285], [99, 0.355]],
    modern2026: [[62, 0.007], [66, 0.012], [70, 0.022], [75, 0.045], [80, 0.080], [85, 0.125], [90, 0.210], [95, 0.300], [99, 0.360]]
  };
  function ovrRatio(state, ovr) {
    var pts = OVR_ANCHORS[state.era] || OVR_ANCHORS.modern2026;
    var o = clamp(+ovr || 62, 55, 99);
    for (var i = 1; i < pts.length; i++) {
      if (o <= pts[i][0]) {
        var a = pts[i - 1], b = pts[i];
        var t = (o - a[0]) / Math.max(0.01, b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return pts[pts.length - 1][1];
  }
  var SAL_AGE_F = [[21, 1.12], [24, 1.08], [28, 1.0], [31, 0.93], [34, 0.84], [37, 0.72], [99, 0.6]];
  function salAgeFactor(age) {
    var a = +age || 27;
    for (var i = 0; i < SAL_AGE_F.length; i++) if (a <= SAL_AGE_F[i][0]) return SAL_AGE_F[i][1];
    return 0.6;
  }
  function salPotentialFactor(p) {
    var gap = Math.max(0, (+(p.pot || p.o) || 0) - (+p.o || 0));
    var a = +p.age || 27;
    var young = a <= 23 ? 1 : a <= 26 ? 0.6 : 0.25;
    return 1 + Math.min(0.18, gap * 0.012) * young;
  }
  function marketValue(state, p) {
    var e = eraOf(state);
    var v = e.cap * ovrRatio(state, p.o) * salAgeFactor(p.age) * salPotentialFactor(p);
    return round2(Math.max(e.minSalary, Math.min(e.maxSalary, v)));
  }
  // 身价：真实薪资优先（历史合同可超当年顶薪，如伯德条款），查不到走模型
  function fairSalary(state, p) {
    var real = realSalaryOf(state, p);
    if (real) return round2(real);
    return marketValue(state, p);
  }
  // 给定时代键（不依赖存档）估算身价，用于开档预览
  function marketValueForEra(eraKey, p) {
    var e = ERAS[eraKey] || ERAS.modern2026;
    var t = salTables()[eraKey];
    var real = t ? t[salNorm(p.n)] : null;
    if (real > 0) return round2(real);
    var v = e.cap * ovrRatio({ era: eraKey }, p.o) * salAgeFactor(p.age) * salPotentialFactor(p);
    return round2(Math.max(e.minSalary, Math.min(e.maxSalary, v)));
  }
  // 新秀薪资阶梯：2026-27 真实 rookie scale（120%）占工资帽比例，首轮 1-30
  var ROOKIE_SCALE = [0.0819, 0.0733, 0.0658, 0.0594, 0.0537, 0.0484, 0.0445, 0.0409, 0.0376, 0.0357,
    0.0339, 0.0322, 0.0306, 0.0291, 0.0276, 0.0262, 0.0254, 0.0236, 0.0227, 0.0218,
    0.0209, 0.0200, 0.0192, 0.0184, 0.0177, 0.0173, 0.0171, 0.0168, 0.0164, 0.0162];
  function rookieScaleSalary(state, pick) {
    var e = eraOf(state);
    var i = clamp((+pick || 30) - 1, 0, 29);
    return round2(Math.max(e.minSalary, e.cap * ROOKIE_SCALE[i]));
  }
  // 时代工资帽年增长率：合同与身价随年份同步推进
  var CAP_GROWTH = { magic1983: 0.10, jordan1991: 0.09, kobe2002: 0.08, lebron2012: 0.07, curry2016: 0.06, modern2026: 0.05 };
  function capScaleApply(state) {
    if (!state) return;
    var base = ERAS[state.era] || ERAS.modern2026;
    var k = state.capScale || 1;
    if (Math.abs(k - 1) < 1e-9 && state.eraInfo === base) return;
    state.eraInfo = Object.assign({}, base, {
      cap: round2(base.cap * k),
      tax: base.tax ? round2(base.tax * k) : base.tax,
      minTeam: round2(base.minTeam * k),
      firstApron: base.firstApron ? round2(base.firstApron * k) : base.firstApron,
      secondApron: base.secondApron ? round2(base.secondApron * k) : base.secondApron,
      maxSalary: round2(base.maxSalary * k),
      minSalary: round2(base.minSalary * k),
      mle: round2(base.mle * k),
      taxpayerMle: base.taxpayerMle ? round2(base.taxpayerMle * k) : base.taxpayerMle,
      roomMle: base.roomMle ? round2(base.roomMle * k) : base.roomMle
    });
  }
  function capGrowthNext(state) {
    return (CAP_GROWTH[state && state.era] || 0.05) * (0.7 + 0.6 * ((state && state.seed || 1) % 7) / 7);
  }
  // 现代各队 2026-27 真实薪资总额（百万，180M 帽基准），开档时作球队预算锚点
  function realPayrollOf(era, abbr) {
    if (!SALARY_DATA || era !== 'modern2026' || !SALARY_DATA.payroll2026) return null;
    var v = SALARY_DATA.payroll2026[abbr];
    return v > 0 ? v : null;
  }
  // 球队初始薪资目标：现代按真实总额（补齐没有合同的人数，按底薪偏上估算）；
  // 历史没有逐队 payroll 数据，用工资帽比例做上限，只压不抬。
  function payrollTargetOf(state, abbr) {
    var e = eraOf(state);
    var base = realPayrollOf(state.era, abbr);
    if (base == null) return e.cap * 1.28;
    var cnt = (SALARY_DATA.payrollCount2026 || {})[abbr] || 0;
    var roster = rosterOf(abbr).length;
    var est = base + Math.max(0, roster - cnt) * 1.75;
    // 下限按工资帽 90%（联盟薪资下限规则），上限 140%：既不让名单缺人的队塌陷，也不让顶薪堆叠爆炸
    return clamp(est * (e.cap / 180), e.cap * 0.90, e.cap * 1.40);
  }
  function negotiationBand(state, p, opts) {
    var e = eraOf(state);
    // 身价先压到顶薪以内，避免超顶薪球员（如 38 岁的库里）区间被顶薪挤成一条线
    var fair = Math.min(e.maxSalary, fairSalary(state, p));
    var age = +p.age || 27, ovr = +p.o || 70;
    var floorK, askK;
    if (age <= 22) { floorK = 0.94; askK = 1.14; }
    else if (age <= 24) { floorK = 0.92; askK = 1.10; }
    else if (age <= 28) { floorK = 0.85; askK = 1.05; }
    else if (age <= 31) { floorK = 0.78; askK = 1.00; }
    else if (age <= 34) { floorK = 0.66; askK = 0.94; }
    else { floorK = 0.52; askK = 0.86; }
    if (ovr >= 90 && age <= 26) { floorK += 0.03; askK += 0.03; }
    if (ovr <= 74 && age >= 32) floorK -= 0.06;
    if (opts && opts.freeAgent) { floorK = Math.max(0.45, floorK - 0.10); askK += 0.04; }
    var ask = Math.min(e.maxSalary, round2(fair * askK));
    var floor = Math.max(e.minSalary, round2(fair * floorK));
    if (floor > ask) floor = ask;
    if (ask - floor < 0.01) { ask = Math.min(e.maxSalary, round2(fair * Math.max(1.02, askK))); }
    return {
      fair: fair, ask: ask, floor: floor,
      ceiling: Math.min(e.maxSalary, round2(fair * Math.max(1, askK) * 1.08)),
      floorK: floorK, askK: askK
    };
  }

  /* ---------- AI 交易估值（可调权重） ----------
   * 旧 tradeValue() 保留给旧调用/兼容；主交易页使用 tradeValueFor()，
   * 会把球队阶段、位置需求、年龄/潜力、合同性价比和时代风格一起算进去。
   * 修改下面 TRADE_AI 的 common / eras 即可调整全时代权重；
   * 也可以在存档里写 state.tradeAi[eraKey] 做单档覆盖。 */
  var TRADE_AI = {
    common: {
      exponent: 6.7,
      ageYoung: 1.10, agePrime: 1.00, ageOld: 0.90, ageLate: 0.78,
      potentialWeight: 0.009,
      contractWeight: 0.22,
      needWeight: 0.16,
      rebuildYoung: 1.06, rebuildVet: 0.96,
      winNowReady: 1.04, winNowRaw: 0.97,
      starValue: 1.04,
      pickNow: 10, pickFuture: 7.5, pickSecond: 2.4, pickThird: 1.2,
      pickDecay: 0.92, pickProtection: 0.84, pickChain: 0.90,
      pickRebuild: 1.18, pickContender: 0.84, pickNeutral: 1,
      acceptBase: 1.03, trustWeight: 0.002,
      starOvr: 93, starPremium: 1.22,
      allStarOvr: 89, allStarGap: 7,
      contenderPremium: 0.02, rebuildDiscount: 0.01, capHellDiscount: 0.02,
      salaryRelief: 0.08, salaryPenalty: 0.04,
      style: { three: 0, inside: 0, defense: 0, play: 0, rebound: 0 }
    },
    eras: {
      magic1983: {
        exponent: 6.2, needWeight: 0.18, acceptBase: 1.02,
        starOvr: 94, starPremium: 1.18, allStarOvr: 89,
        pickScale: 0.80, pickRebuild: 1.12, pickContender: 0.88, pickThird: 0.8,
        style: { three: -0.06, inside: 0.12, defense: 0.06, play: 0.02, rebound: 0.08 }
      },
      jordan1991: {
        exponent: 6.4, needWeight: 0.17, acceptBase: 1.02,
        starOvr: 94, starPremium: 1.19, allStarOvr: 89,
        pickScale: 0.90, pickRebuild: 1.15, pickContender: 0.86,
        style: { three: -0.02, inside: 0.08, defense: 0.10, play: 0.03, rebound: 0.03 }
      },
      kobe2002: {
        exponent: 6.5, needWeight: 0.16, acceptBase: 1.03,
        starOvr: 93, starPremium: 1.20, allStarOvr: 89,
        pickScale: 0.95, pickRebuild: 1.16, pickContender: 0.85,
        style: { three: 0.02, inside: 0.05, defense: 0.08, play: 0.04, rebound: 0.02 }
      },
      lebron2012: {
        exponent: 6.6, needWeight: 0.16, acceptBase: 1.03,
        starOvr: 93, starPremium: 1.22, allStarOvr: 89,
        pickScale: 1.0, pickRebuild: 1.17, pickContender: 0.84,
        style: { three: 0.05, inside: 0.02, defense: 0.06, play: 0.04, rebound: 0.02 }
      },
      curry2016: {
        exponent: 6.8, needWeight: 0.16, acceptBase: 1.04,
        starOvr: 93, starPremium: 1.23, allStarOvr: 89,
        pickScale: 1.0, pickRebuild: 1.18, pickContender: 0.83,
        style: { three: 0.13, inside: -0.03, defense: 0.04, play: 0.06, rebound: -0.02 }
      },
      modern2026: {
        exponent: 6.9, needWeight: 0.16, acceptBase: 1.04,
        starOvr: 93, starPremium: 1.24, allStarOvr: 89,
        pickScale: 1.0, pickRebuild: 1.18, pickContender: 0.82,
        style: { three: 0.10, inside: 0, defense: 0.06, play: 0.04, rebound: 0.01 }
      }
    }
  };
  var TRADE_POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'];
  var TRADE_POS_CN = { PG: '控卫', SG: '分卫', SF: '小前', PF: '大前', C: '中锋' };

  function tradeAiConfig(state) {
    var key = (state && state.era) || 'modern2026';
    var base = TRADE_AI.common, era = TRADE_AI.eras[key] || {};
    var cfg = Object.assign({}, base, era);
    cfg.style = Object.assign({}, base.style, era.style || {});
    var override = state && state.tradeAi && (state.tradeAi[key] || state.tradeAi.common);
    if (override) {
      cfg = Object.assign({}, cfg, override);
      cfg.style = Object.assign({}, cfg.style, override.style || {});
    }
    return cfg;
  }

  function tradePosOf(p) {
    var s = String((p && p.p) || '').toUpperCase();
    for (var i = 0; i < TRADE_POSITIONS.length; i++) {
      if (s.indexOf(TRADE_POSITIONS[i]) >= 0) return TRADE_POSITIONS[i];
    }
    return 'SF';
  }

  function tradeTeamNeeds(state, abbr) {
    var ps = rosterOf(abbr), groups = {};
    TRADE_POSITIONS.forEach(function (pos) { groups[pos] = []; });
    ps.forEach(function (p) { groups[tradePosOf(p)].push(p); });
    var needs = {};
    TRADE_POSITIONS.forEach(function (pos) {
      var arr = groups[pos].slice().sort(function (a, b) { return b.o - a.o; });
      var top = arr.slice(0, 2);
      var quality = top.length ? top.reduce(function (s, p) { return s + p.o; }, 0) / top.length : 60;
      var depth = Math.min(1, arr.length / 2);
      needs[pos] = round2(clamp((78 - quality) / 12 + (1 - depth) * 0.35, 0, 1));
    });
    return needs;
  }

  function teamTradeProfile(state, abbr) {
    var sc = scenarioFor(state, abbr);
    var ps = rosterOf(abbr);
    var ages = ps.slice(0, 8).map(function (p) { return p.age == null ? 27 : p.age; });
    return {
      ab: abbr, type: sc.type, title: sc.title, ovr: sc.ovr,
      payroll: sc.payroll, capSpace: sc.capSpace, pickCount: sc.picks,
      star: ps[0] || null, needs: tradeTeamNeeds(state, abbr),
      avgAge: ages.length ? round1(ages.reduce(function (s, a) { return s + a; }, 0) / ages.length) : 27
    };
  }

  function tradeValueFor(state, p, teamOrProfile) {
    if (!p) return 0;
    var profile = teamOrProfile && typeof teamOrProfile === 'object'
      ? teamOrProfile : teamTradeProfile(state, teamOrProfile || state.user);
    var cfg = tradeAiConfig(state);
    var o = clamp(Number(p.o) || 60, 40, 99);
    var age = p.age == null ? 27 : Number(p.age);
    var base = Math.pow(o / 75, cfg.exponent) * 10;
    var ageMult = age <= 23 ? cfg.ageYoung
      : age <= 27 ? 1.03
      : age >= 36 ? cfg.ageLate
      : age >= 32 ? cfg.ageOld : cfg.agePrime;
    base *= ageMult;
    var pot = p.pot == null ? o : Number(p.pot);
    var gap = Math.max(0, pot - o);
    if (gap) base *= 1 + gap * cfg.potentialWeight * (age <= 24 ? 1.35 : age <= 27 ? 0.8 : 0.35);
    var a = p.a || {};
    var three = Number(a.tp) || 60;
    var inside = ((Number(a.lay) || 60) + (Number(a.dnk) || 60) + (Number(a.ofc) || 60)) / 3;
    var defense = ((Number(a.idf) || 60) + (Number(a.pdf) || 60)) / 2;
    var play = ((Number(a.pas) || 60) + (Number(a.hnd) || 60) + (Number(a.siq) || 60)) / 3;
    var rebound = ((Number(a.orb) || 60) + (Number(a.drb) || 60)) / 2;
    var styleScore = ((three - 60) / 40) * cfg.style.three
      + ((inside - 60) / 40) * cfg.style.inside
      + ((defense - 60) / 40) * cfg.style.defense
      + ((play - 60) / 40) * cfg.style.play
      + ((rebound - 60) / 40) * cfg.style.rebound;
    base *= clamp(1 + styleScore, 0.82, 1.22);
    var need = profile && profile.needs ? (profile.needs[tradePosOf(p)] || 0) : 0;
    base *= 1 + need * cfg.needWeight;
    // 薪资环境：有帽空间的队更愿意接手合同（估值略高），超线队顾虑奢侈税（估值略低）
    if (profile && profile.capSpace != null) {
      var capNow = eraOf(state).cap || 1;
      base *= clamp(1 + (profile.capSpace / capNow) * 0.10, 0.94, 1.06);
    }
    if (profile) {
      if (profile.type === 'rebuild') base *= age <= 25 ? cfg.rebuildYoung : cfg.rebuildVet;
      else if (profile.type === 'winNow' || profile.type === 'contender') {
        base *= o >= 84 ? cfg.winNowReady : cfg.winNowRaw;
      }
    }
    var e = eraOf(state);
    var expected = Math.max(e.minSalary || 0.5, fairSalary(state, p));
    var sal = contractSalary(state, p);
    var surplus = (expected - sal) / Math.max(0.5, expected);
    base *= clamp(1 + surplus * cfg.contractWeight, 0.75, 1.22);
    if (o >= cfg.starOvr) base *= cfg.starValue;
    return round1(base);
  }

  function pickValueForTeam(state, p, teamOrProfile) {
    if (!p) return 0;
    var profile = teamOrProfile && typeof teamOrProfile === 'object'
      ? teamOrProfile : teamTradeProfile(state, teamOrProfile || state.user);
    var cfg = tradeAiConfig(state);
    var now = draftYearOf(state);
    var year = Number(p.year) || now;
    var base = p.round === 1
      ? (year <= now ? cfg.pickNow : cfg.pickFuture)
      : p.round === 2 ? cfg.pickSecond : (cfg.pickThird || 1.2);
    base *= Math.pow(cfg.pickDecay, Math.max(0, year - now));
    if (p.protection && p.protection !== 'none') base *= cfg.pickProtection;
    if (p.chain && p.chain.length > 1) base *= cfg.pickChain;
    if (profile) {
      if (profile.type === 'rebuild' || profile.type === 'retool') base *= cfg.pickRebuild;
      else if (profile.type === 'contender' || profile.type === 'winNow') base *= cfg.pickContender;
      else base *= cfg.pickNeutral;
    }
    base *= cfg.pickScale || 1;
    return round1(base);
  }

  function tradeAiThreshold(state, profile, salaryInfo, trustAgents) {
    var cfg = tradeAiConfig(state);
    var trust = state.trust || {};
    var agents = trustAgents == null ? (trust.agents || 55) : trustAgents;
    var threshold = cfg.acceptBase + Math.max(0, (60 - agents)) * cfg.trustWeight;
    if (profile) {
      if (profile.type === 'rebuild' || profile.type === 'retool') threshold -= cfg.rebuildDiscount;
      else if (profile.type === 'capHell') threshold -= cfg.capHellDiscount;
      else if (profile.type === 'contender' || profile.type === 'winNow') threshold += cfg.contenderPremium;
    }
    if (salaryInfo) {
      var out = salaryInfo.outSalary || 0, incoming = salaryInfo.inSalary || 0;
      if (out - incoming > 0.1) threshold -= cfg.salaryRelief * Math.min(1, (out - incoming) / Math.max(1, out));
      else if (incoming - out > 0.1) threshold += cfg.salaryPenalty * Math.min(1, (incoming - out) / Math.max(1, incoming));
    }
    return round2(clamp(threshold, 1, 1.45));
  }

  function tradeAiRule(state, profile, incomingPlayers, outgoingPlayers, incomingPicks, outgoingPicks, salaryInfo, trustAgents) {
    var cfg = tradeAiConfig(state);
    // 统一站在“接收报价的 AI 球队”视角：incoming = 它得到，outgoing = 它送出。
    var incoming = (incomingPlayers || []).reduce(function (s, p) { return s + tradeValueFor(state, p, profile); }, 0)
      + (incomingPicks || []).reduce(function (s, p) { return s + pickValueForTeam(state, p, profile); }, 0);
    var outgoing = (outgoingPlayers || []).reduce(function (s, p) { return s + tradeValueFor(state, p, profile); }, 0)
      + (outgoingPicks || []).reduce(function (s, p) { return s + pickValueForTeam(state, p, profile); }, 0);
    var ratio = incoming / Math.max(0.1, outgoing);
    var threshold = tradeAiThreshold(state, profile, salaryInfo, trustAgents);
    var reasons = [];
    var star = (outgoingPlayers || []).filter(function (p) { return p.o >= cfg.starOvr; })
      .sort(function (a, b) { return b.o - a.o; })[0];
    if (star && ratio < cfg.starPremium) {
      reasons.push(star.n + ' 是建队核心，报价需达到 ' + Math.round(cfg.starPremium * 100) + '% 以上');
    }
    var allStar = (outgoingPlayers || []).filter(function (p) { return p.o >= cfg.allStarOvr; })
      .sort(function (a, b) { return b.o - a.o; })[0];
    if (!reasons.length && allStar) {
      var bestIn = (incomingPlayers || []).reduce(function (m, p) { return Math.max(m, p.o); }, 0);
      if (bestIn < allStar.o - cfg.allStarGap) {
        reasons.push(allStar.n + ' 是全明星，必须换回一名接近水准的球员');
      }
    }
    if (!reasons.length && ratio < threshold) {
      reasons.push('资产价值不够（需要 ' + Math.round(threshold * 100) + '%）');
    }
    return {
      ok: reasons.length === 0, reason: reasons[0] || '',
      ratio: round2(ratio), threshold: threshold,
      inValue: round1(incoming), outValue: round1(outgoing),
      profile: profile, cfg: cfg
    };
  }

  function tradeAiInfo(state, abbr) {
    var profile = teamTradeProfile(state, abbr);
    var cfg = tradeAiConfig(state);
    var needParts = TRADE_POSITIONS.map(function (pos) {
      return { pos: pos, need: profile.needs[pos] || 0 };
    }).filter(function (x) { return x.need > 0.35; })
      .sort(function (a, b) { return b.need - a.need; })
      .map(function (x) { return TRADE_POS_CN[x.pos] + ' ' + Math.round(x.need * 100) + '%'; });
    return {
      eraLabel: (eraOf(state).label || '') + ' ' + (eraOf(state).years || ''),
      profile: profile, cfg: cfg,
      threshold: tradeAiThreshold(state, profile),
      needText: needParts.length ? needParts.join(' · ') : '阵容较均衡'
    };
  }

  function contractSalary(state, p) {
    var c = state && state.contracts && state.contracts[p.n];
    if (c && c.salary != null) return round2(c.salary);
    return round2(fairSalary(state, p));
  }
  function contractYears(state, p) {
    var c = state && state.contracts && state.contracts[p.n];
    return c ? c.years : 1;
  }

  function ensureContracts(state) {
    state.contracts = state.contracts || {};
    state.salaryScale = state.salaryScale || 1;
    var rnd = rngFrom(((state.seed || 1) ^ 0x5bd1e995) >>> 0);
    var e = eraOf(state);
    var all = (DATA.players || []).concat(state.extraPlayers || []);
    var byTeam = {};
    all.forEach(function (p) {
      // 未签约/自由球员不生成隐形合同；否则读档后会被当成已签约而无法进入市场。
      if (!p || !p.t) return;
      if (state.contracts[p.n]) {
        var old = state.contracts[p.n];
        if (old.birdYears == null) old.birdYears = old.type === 'rookie' ? 2 : (old.bird === false ? 1 : 2);
        if (old.signedSeason == null) old.signedSeason = Math.max(1, (state.season || 1) - Math.min(4, old.birdYears || 1));
        return;
      }
      (byTeam[p.t] = byTeam[p.t] || []).push(p);
    });
    // 按球队分两档：真实薪资球员照实入账；查不到的球员在「球队真实总额」剩余预算内分配，
    // 这样开档时每队薪资贴近现实，不会因为模型定价把总和顶到 140%+ 工资帽。
    Object.keys(byTeam).forEach(function (team) {
      var realRows = [], modelRows = [];
      // 历史时代的名单评分多用生涯巅峰值，查不到真实合同的球员若按能力定价会顶到顶薪，
      // 与当年实际严重不符（如 2016 年的新秀拿 3000 万）。因此未命中者按「角色球员天花板」封顶。
      var modelCap = e.maxSalary;
      if (state.era !== 'magic1983') {
        var mle = e.mle || e.cap * 0.06;
        modelCap = Math.min(e.maxSalary, Math.max(e.minSalary * 2, Math.min(mle * 1.6, e.cap * 0.14)));
      }
      byTeam[team].forEach(function (p) {
        var real = realSalaryOf(state, p);
        if (real) realRows.push({ p: p, sal: Math.max(round2(e.minSalary * 0.9), round2(real)) });
        else modelRows.push({ p: p, sal: clamp(round2(marketValue(state, p)), e.minSalary, modelCap) });
      });
      var realSum = realRows.reduce(function (s, r) { return s + r.sal; }, 0);
      var target = payrollTargetOf(state, team);
      var budget = Math.max(modelRows.length * e.minSalary, target - realSum);
      var modelSum = modelRows.reduce(function (s, r) { return s + r.sal; }, 0);
      if (modelRows.length && modelSum > 0 && Math.abs(budget - modelSum) > 0.3) {
        var k = budget / modelSum;
        modelRows.forEach(function (r) { r.sal = clamp(round2(r.sal * k), e.minSalary, modelCap); });
        // 二次校正：被底薪/上限夹住的差额，按比例摊给还能动的球员
        for (var iter = 0; iter < 3; iter++) {
          var total = modelRows.reduce(function (s, r) { return s + r.sal; }, 0);
          if (Math.abs(total - budget) <= 0.3) break;
          var flex = modelRows.filter(function (r) { return r.sal > e.minSalary + 0.01 && r.sal < modelCap - 0.01; });
          if (!flex.length) break;
          var flexSum = flex.reduce(function (s, r) { return s + r.sal; }, 0);
          var delta = budget - total;
          flex.forEach(function (r) { r.sal = round2(clamp(r.sal + delta * (r.sal / flexSum), e.minSalary, modelCap)); });
        }
      }
      realRows.concat(modelRows).forEach(function (row) {
        var p = row.p, base = row.sal;
        var years = 1 + Math.floor(rnd() * 4);
        var type = p.o >= 90 ? 'max' : base <= e.minSalary * 1.05 ? 'min' : 'veteran';
        var opt = years >= 2 && rnd() < 0.18;
        var birdYears = rnd() < 0.35 ? 1 : 2 + (rnd() < 0.22 ? 1 : 0);
        state.contracts[p.n] = {
          salary: Math.max(e.minSalary, round2(base)),
          years: years, type: type, bird: birdYears >= 2, birdYears: birdYears,
          option: opt, signedSeason: state.season || 1
        };
      });
    });
  }

  function payrollOf(abbr, state) {
    var ps = rosterOf(abbr);
    if (state && state.contracts) {
      return round1(ps.reduce(function (s, p) { return s + contractSalary(state, p); }, 0));
    }
    ps = ps.slice(0, 10);
    return Math.round(ps.reduce(function (s, p) { return s + Math.max(1.2, (p.o - 58) * 0.45); }, 0) * 10) / 10;
  }

  function taxBillOf(state, payroll) {
    var e = eraOf(state);
    if (!e.tax || payroll <= e.tax) return 0;
    var bill = 0;
    var first = e.firstApron || e.tax + 5;
    var second = e.secondApron || first + 10;
    bill += (Math.min(payroll, first) - e.tax) * 1.5;
    if (payroll > first) bill += (Math.min(payroll, second) - first) * 2.5;
    if (payroll > second) bill += (payroll - second) * 3.5;
    return round1(Math.max(0, bill));
  }

  function capSheet(state) {
    var e = eraOf(state), payroll = payrollOf(state.user, state);
    var holds = capHoldTotal(state);
    var cap = e.cap, tax = e.tax, first = e.firstApron, second = e.secondApron;
    var space = round1(cap - payroll - holds);
    var status = second && payroll > second ? 'second'
      : first && payroll > first ? 'first'
      : tax && payroll > tax ? 'tax'
      : payroll + holds > cap ? 'over' : 'under';
    var statusCn = { under: '工资帽以下', over: '超过工资帽', tax: '超过奢侈税线', first: '超过第一土豪线', second: '超过第二土豪线' }[status];
    var roster = rosterOf(state.user).length;
    return {
      era: e, cap: cap, tax: tax, first: first, second: second,
      payroll: payroll, space: space, capHolds: holds, status: status, statusCn: statusCn,
      taxBill: taxBillOf(state, payroll), roster: roster,
      maxSalary: e.maxSalary, minSalary: e.minSalary, mle: e.mle,
      picks: (state.picks || []).filter(function (p) { return p.owner === state.user; })
    };
  }

  function nameHash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function ageTables() {
    if (typeof window !== 'undefined' && window.PLAYER_AGES) return window.PLAYER_AGES;
    if (typeof global !== 'undefined' && global.PLAYER_AGES) return global.PLAYER_AGES;
    return {};
  }
  function knownAgeFor(eraKey, name) {
    var row = ageTables()[eraKey];
    if (!row || !row.ages) return null;
    var a = row.ages[name];
    return typeof a === 'number' ? a : null;
  }
  function ageOffsetForState(state) {
    if (!state) return 0;
    var offset = Math.max(0, (state.season || 1) - 1);
    if (state.progressionApplied && state.progressionSeason) {
      offset = Math.max(offset, state.progressionSeason - 1);
    }
    return offset;
  }
  function repairKnownAges(state) {
    if (!state) return;
    var row = ageTables()[state.era];
    if (!row || !row.ages) return;
    var offset = ageOffsetForState(state);
    var seen = {};
    [state.basePlayers || [], state.extraPlayers || []].forEach(function (list) {
      list.forEach(function (p) {
        var en = enNameOf(p);
        if (!p || !p.n || seen[p.n] || row.ages[en] == null) return;
        seen[p.n] = 1;
        p.age = row.ages[en] + offset;
      });
    });
  }
  /* 2K27 IPA 的原生成长字段：PeakAge / PeakEnd / WorkEthic /
     PROGRESSION_PHASE(GROWTH/PEAK/DECLINE) / OffseasonProgressionRate / RegressionRate。
     这里是文字版的等效实现；峰值年龄和调参按名单平衡生成，不是 2K 隐藏 tuning 的原值。

     巅峰年龄/潜力范围固定挂在球员身上；每个新存档在范围内抽取一次 PeakAge / Pot。
     抽中后 PeakAge 就是最后一年成长，PeakAge+1 才开始衰退。
     范围下限：巅峰年龄 >= 25，潜力 >= 65。 */
  var POT_GRADE_RANGES = {
    'A+': [95, 99], 'A': [90, 94], 'A-': [85, 89],
    'B+': [80, 84], 'B': [75, 79], 'B-': [70, 74],
    'C+': [67, 69], 'C': [65, 66], 'C-': [65, 65],
    'D+': [65, 65], 'D': [65, 65], 'D-': [65, 65]
  };

  function potentialGradeFor(p) {
    if (!p) return null;
    if (p.potGrade) return p.potGrade;
    if (p.a && p.a.potential) return p.a.potential;
    var map = null;
    if (typeof window !== 'undefined' && window.NBA_POTENTIAL_GRADES) map = window.NBA_POTENTIAL_GRADES;
    else if (typeof global !== 'undefined' && global.NBA_POTENTIAL_GRADES) map = global.NBA_POTENTIAL_GRADES;
    return map && map[enNameOf(p)] ? map[enNameOf(p)] : null;
  }

  function randIntBetween(rnd, min, max) {
    var a = Math.ceil(min), b = Math.floor(max);
    if (b <= a) return a;
    return a + Math.floor((rnd ? rnd() : 0.5) * (b - a + 1));
  }

  function peakRangeFor(p) {
    var h = nameHash((enNameOf(p) || '') + ':peak-range');
    var pos = String(p && p.p || '');
    var base = pos.indexOf('C') === 0 ? 29 : pos.indexOf('PF') === 0 ? 28 : pos.indexOf('SF') === 0 ? 28 : 27;
    var o = p && p.o != null ? p.o : 70;
    if (o >= 92) base += 1;
    else if (o < 76) base -= 1;
    var center = clamp(base + (h % 3) - 1, 25, 31);
    var span = 2 + ((h >>> 3) % 3); // 2–4 年
    var min = clamp(center - Math.floor(span / 2), 25, 31);
    var max = clamp(min + span, min, 33);
    return [min, max];
  }

  function potentialRangeFor(p) {
    var h = nameHash((enNameOf(p) || '') + ':pot-range');
    var o = p && p.o != null ? p.o : 70;
    var age = p && p.age != null ? p.age : 25;
    var grade = potentialGradeFor(p);
    var range = grade && POT_GRADE_RANGES[grade] ? POT_GRADE_RANGES[grade].slice() : null;
    if (!range) {
      var gap = o >= 92 ? 2 : o >= 87 ? 4 : o >= 80 ? 6 : 7;
      if (age <= 21) gap += 3;
      else if (age <= 24) gap += 1;
      else if (age >= 31) gap = 0;
      var center = clamp(Math.round(p && p.pot != null ? p.pot : o + gap), 65, 99);
      var span = 2 + (h % 3);
      range = [center - Math.floor(span / 2), center + Math.ceil(span / 2)];
    }
    range[0] = clamp(range[0], 65, 99);
    range[1] = clamp(range[1], range[0], 99);
    // 旧存档已经有 pot 时保留该值，并把它并入范围，避免迁移时改掉老球员。
    if (p && p.pot != null) {
      range[0] = Math.min(range[0], clamp(p.pot, 65, 99));
      range[1] = Math.max(range[1], clamp(p.pot, 65, 99));
    }
    // 潜力不能低于当前总评，否则球员永远没有成长空间。
    range[0] = Math.max(range[0], clamp(o, 65, 99));
    range[1] = Math.max(range[1], range[0]);
    return range;
  }

  function ensureProgressionMeta(p, rnd) {
    if (!p) return p;
    var h = nameHash((enNameOf(p) || '') + ':progression');
    var o = p.o == null ? 70 : p.o;
    var peakRange = peakRangeFor(p);
    if (p.peakMin == null) p.peakMin = peakRange[0];
    if (p.peakMax == null) p.peakMax = peakRange[1];
    p.peakMin = clamp(p.peakMin, 25, 31);
    p.peakMax = clamp(p.peakMax, p.peakMin, 33);
    if (p.peakAge == null) {
      var prng = rnd || rngFrom((h ^ 0x51ed270b) >>> 0);
      p.peakAge = randIntBetween(prng, p.peakMin, p.peakMax);
    } else {
      // 读旧存档时保留原 PeakAge，并把范围扩到能容纳它。
      p.peakMin = Math.min(p.peakMin, p.peakAge);
      p.peakMax = Math.max(p.peakMax, p.peakAge);
    }
    p.peakAge = clamp(p.peakAge, 25, 33);
    p.peakMin = clamp(Math.min(p.peakMin, p.peakAge), 25, 31);
    p.peakMax = clamp(Math.max(p.peakMax, p.peakAge), p.peakMin, 33);
    // PeakAge 是最后一个成长年；PeakEnd 保留为兼容字段，但必须与 PeakAge 相同。
    p.peakEnd = p.peakAge;

    var potRange = potentialRangeFor(p);
    if (p.potMin == null) p.potMin = potRange[0];
    if (p.potMax == null) p.potMax = potRange[1];
    p.potMin = clamp(p.potMin, 65, 99);
    p.potMax = clamp(p.potMax, p.potMin, 99);
    if (p.pot == null) {
      var ptrng = rnd || rngFrom((h ^ 0x27d4eb2d) >>> 0);
      p.pot = randIntBetween(ptrng, p.potMin, p.potMax);
    }
    p.pot = clamp(Math.max(o, p.pot), 65, 99);
    p.potMin = Math.min(p.potMin, p.pot);
    p.potMax = Math.max(p.potMax, p.pot);

    if (p.potGrade == null) p.potGrade = potentialGradeFor(p);
    if (p.workEthic == null) {
      var w = (h >>> 5) % 100;
      p.workEthic = w < 10 ? 1 : w < 35 ? 2 : w < 70 ? 3 : w < 90 ? 4 : 5;
    }
    if (p.progRate == null) p.progRate = 1 + ((h >>> 10) % 3);
    if (p.regRate == null) p.regRate = 1 + ((h >>> 14) % 3);
    return p;
  }

  function progressionPhase(p) {
    if (!p || p.age == null) return 'peak';
    ensureProgressionMeta(p);
    if (p.age < p.peakAge) return 'growth';
    if (p.age === p.peakAge) return 'peak';
    return 'decline';
  }

  function playerMetaRng(state, p) {
    var seed = (state && state.seed || 20261128) >>> 0;
    return rngFrom((seed ^ nameHash((enNameOf(p) || '') + ':save-meta')) >>> 0);
  }

  function ensurePlayerMeta(state) {
    var rnd = rngFrom(((state.seed || 1) ^ 0x27d4eb2d) >>> 0);
    (DATA.players || []).forEach(function (p) {
      if (p.age == null) {
        var known = knownAgeFor(state.era, enNameOf(p));
        if (known != null) {
          p.age = known + ageOffsetForState(state);
        } else {
          var h = nameHash(enNameOf(p)) % 100;
          p.age = p.o >= 92 ? 27 + (h % 7) : p.o >= 86 ? 24 + (h % 9) : 21 + (h % 13);
        }
      }
      ensureProgressionMeta(p, playerMetaRng(state, p));
      if (!p.dna) {
        p.dna = {
          usage: Math.min(99, Math.round((p.o - 60) * 2.2 + 25)),
          three: Math.round((p.a && p.a.tp) || 60),
          rim: Math.round((p.a && p.a.lay) || 60),
          mid: Math.round((p.a && p.a.mid) || 60),
          pass: Math.round((p.a && p.a.pas) || 60),
          reb: Math.round((p.a && ((p.a.orb || 50) + (p.a.drb || 50)) / 2) || 55),
          def: Math.round((p.a && ((p.a.idf || 50) + (p.a.pdf || 50)) / 2) || 55)
        };
      }
    });
    (state.extraPlayers || []).forEach(function (p) {
      if (p.age == null) p.age = 22 + Math.floor(rnd() * 12);
      ensureProgressionMeta(p, playerMetaRng(state, p));
    });
  }

  /* ---------- 球员归属同步：原始名单 + 选秀/签约/交易 ---------- */
  function buildAssignments(state) {
    var a = {};
    if (PRISTINE) Object.keys(PRISTINE).forEach(function (n) { a[n] = PRISTINE[n]; });
    (state.extraPlayers || []).forEach(function (p) { if (!a[p.n]) a[p.n] = p.t; });
    (state.trades || []).forEach(function (t) { a[t.n] = t.to; });
    state.assignments = a;
    return a;
  }

  function syncData(state) {
    if (!DATA || !ORIGINAL) return;
    if (!state.assignments) buildAssignments(state);
    var base = state.basePlayers && state.basePlayers.length ? state.basePlayers : ORIGINAL;
    var baseNames = {};
    base.forEach(function (p) { baseNames[p.n] = 1; });
    // 历史时代里，现实选秀球员可能和现代 PRISTINE 同名（如 2003 年的 LeBron James）；
    // 只要当前时代底座没有同名球员，就应该把选秀新增球员放进 DATA，不能按 PRISTINE 过滤掉。
    var extras = (state.extraPlayers || []).filter(function (p) { return !baseNames[p.n]; });
    var list = base.slice();
    extras.forEach(function (p) { if (!list.some(function (x) { return x.n === p.n; })) list.push(p); });
    DATA.players = list;
    list.forEach(function (p) {
      p.t = Object.prototype.hasOwnProperty.call(state.assignments, p.n)
        ? state.assignments[p.n]
        : (PRISTINE[p.n] || p.t);
    });
    // 伤员被交易后，伤停归属跟随新球队；被裁掉则不再挂在原球队
    Object.keys(state.injuryDetails || {}).forEach(function (n) {
      var d = state.injuryDetails[n];
      if (!d) return;
      var team = state.assignments[n];
      if (team) d.team = team;
      else if (d.team) d.team = '';
    });
    if (E && E.setData) E.setData(DATA);
  }

  function applyTrades(state) {
    if (!state.assignments) buildAssignments(state);
    syncData(state);
  }

  function salaryRuleForTeam(state, abbr, outgoing, incoming, outCount) {
    var e = eraOf(state);
    var payroll = payrollOf(abbr, state);
    var post = round2(payroll - outgoing + incoming);
    if (post <= e.cap + 0.01) return null;
    if (payroll <= e.cap + 0.01) {
      if (incoming > (e.cap - payroll) + outgoing + 0.01) {
        return abbr + ' 薪资不匹配：最多只能吃进 ' + round1(e.cap - payroll + outgoing) + 'M';
      }
      return null;
    }
    if (e.secondApron && payroll > e.secondApron) {
      // 已过第二土豪线：不能聚合、不能吃进更多薪资，但等薪/降薪的 1 换 1 仍然允许
      if (outCount > 1) return abbr + ' 已过第二土豪线，不能聚合多名球员的薪资';
      if (post > payroll + 0.01) return abbr + ' 已过第二土豪线，交易后薪资不能高于当前的 ' + round1(payroll) + 'M';
      return null;
    }
    if (e.firstApron && payroll > e.firstApron) {
      if (incoming > outgoing * 1.10 + 0.1) return abbr + ' 已过第一土豪线，吃进薪资不得超过送出的 110%';
      if (e.secondApron && post > e.secondApron) return abbr + ' 交易后会超过第二土豪线';
      return null;
    }
    if (incoming > outgoing * 1.25 + 0.1) return abbr + ' 超过工资帽，吃进薪资不得超过送出的 125%';
    if (e.secondApron && post > e.secondApron) return abbr + ' 交易后会超过第二土豪线';
    return null;
  }

  function tradeSalaryCheck(state, other, gp, tp) {
    var e = eraOf(state);
    var gs = gp.reduce(function (s, p) { return s + contractSalary(state, p); }, 0);
    var ts = tp.reduce(function (s, p) { return s + contractSalary(state, p); }, 0);
    var bad = salaryRuleForTeam(state, state.user, gs, ts, gp.length);
    if (bad) return { ok: false, msg: bad, giveSalary: gs, getSalary: ts };
    // 对手薪资规则放宽一档：AI 不会为了配平而接受明显亏本交易
    bad = salaryRuleForTeam(state, other, ts, gs, tp.length);
    if (bad) return { ok: false, msg: '对方薪资结构无法完成：' + bad, giveSalary: gs, getSalary: ts };
    return { ok: true, giveSalary: gs, getSalary: ts };
  }

  function pickKey(p) { return p.year + '-R' + p.round + '-' + p.orig; }

  function pickValue(state, p) {
    var base = p.round === 1 ? (p.year <= draftYearOf(state) ? 10 : 7.5) : 2.4;
    if (p.protection && p.protection !== 'none') base *= 0.82;
    if (p.chain && p.chain.length > 1) base *= 0.9;
    return base;
  }

  function assetLabel(state, v) {
    if (typeof v === 'string') return v;
    if (v && v.n) return v.n;
    if (v && v.year) return v.year + ' ' + (v.round === 1 ? '首轮' : '次轮') + '（' + v.orig + '，' + pickChainText(v) + '）';
    return String(v);
  }

  /* 口语化交易话术：按报价质量分档随机挑一句，让谈判结果更像真人经理在说话。 */
  var TRADE_TALK = {
    rob: ['你这是在打劫！', '把我们当慈善机构了？想都别想', '经理看完这份报价直接摔了电话', '这话术再练练，这是明抢啊', '白送都没有这么送的'],
    low: ['就这诚意？回去再加点筹码吧', '这笔买卖我们亏到姥姥家了，免谈', '这数字像是在侮辱我们的球探', '差点意思，太轻了', '我们的球探报告不是白写的，拿点真东西来'],
    close: ['差一口气，再添点零头就聊得下去', '再加一个次轮签，这事今晚就能定', '就差一点点诚意了，改改再打过来'],
    salary: ['工资都配不平，联盟办公室会先把你拦下来', '先去把薪资账算明白，再来谈生意'],
    size: ['这笔交易会把阵容人数搞乱，先回去学学规则'],
    ok: ['成交！握手愉快', '痛快！就这么定了', '这笔双赢，签字吧', '好买卖，成交！', '我们经理很满意，搞定！']
  };
  function tradeTalk(kind) {
    var pool = TRADE_TALK[kind] || TRADE_TALK.low;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function tradeProposal(state, other, give, get) {
    if (!state.teams[other] || other === state.user) return { ok: false, msg: '对手无效' };
    ensurePicks(state);
    give = (give || []).filter(function (v, i, a) {
      var k = typeof v === 'string' ? v : pickKey(v);
      return a.findIndex(function (x) { return (typeof x === 'string' ? x : pickKey(x)) === k; }) === i;
    });
    get = (get || []).filter(function (v, i, a) {
      var k = typeof v === 'string' ? v : pickKey(v);
      return a.findIndex(function (x) { return (typeof x === 'string' ? x : pickKey(x)) === k; }) === i;
    });
    if (!give.length || !get.length) return { ok: false, msg: '双方都要至少选 1 项资产' };
    var mine = rosterOf(state.user), theirs = rosterOf(other);
    var gp = [], tp = [], gPicks = [], tPicks = [];
    for (var i = 0; i < give.length; i++) {
      var v = give[i];
      if (typeof v === 'string') {
        var a = mine.filter(function (p) { return p.n === v; })[0];
        if (!a) return { ok: false, msg: v + ' 不在你的队里' };
        gp.push(a);
      } else {
        var pk = state.picks.filter(function (p) { return pickKey(p) === pickKey(v) && p.owner === state.user; })[0];
        if (!pk) return { ok: false, msg: assetLabel(state, v) + ' 不在你手里' };
        gPicks.push(pk);
      }
    }
    for (var j = 0; j < get.length; j++) {
      var w = get[j];
      if (typeof w === 'string') {
        var b = theirs.filter(function (p) { return p.n === w; })[0];
        if (!b) return { ok: false, msg: w + ' 不在对方队里' };
        tp.push(b);
      } else {
        var pk2 = state.picks.filter(function (p) { return pickKey(p) === pickKey(w) && p.owner === other; })[0];
        if (!pk2) return { ok: false, msg: assetLabel(state, w) + ' 不在对方手里' };
        tPicks.push(pk2);
      }
    }
    var mySize = mine.length - gp.length + tp.length;
    var otSize = theirs.length - tp.length + gp.length;
    if (mySize < 12 || mySize > 18) return { ok: false, msg: '「' + tradeTalk('size') + '」你的阵容会变成 ' + mySize + ' 人（需 12–18 人）' };
    if (otSize < 12 || otSize > 18) return { ok: false, msg: '「' + tradeTalk('size') + '」对方阵容会变成 ' + otSize + ' 人（需 12–18 人）' };

    var sal = tradeSalaryCheck(state, other, gp, tp);
    if (!sal.ok) return { ok: false, msg: '「' + tradeTalk('salary') + '」' + sal.msg, ratio: 0, salary: sal };

    var otherProfile = teamTradeProfile(state, other);
    var ai = tradeAiRule(state, otherProfile, gp, tp, gPicks, tPicks, { outSalary: sal.getSalary, inSalary: sal.giveSalary });
    var ratio = ai.ratio;
    if (!ai.ok) {
      var talkKind = ratio < ai.threshold * 0.7 ? 'rob' : ratio < ai.threshold * 0.95 ? 'low' : 'close';
      return {
        ok: false,
        msg: '「' + tradeTalk(talkKind) + '」' + other + ' 拒绝：' + ai.reason + '（对方送出估值 ' + ai.outValue.toFixed(1) + '，收到估值 ' + ai.inValue.toFixed(1) + '，基础接受线 ' + (ai.threshold * 100).toFixed(0) + '%）',
        ratio: ratio, salary: sal, ai: ai
      };
    }
    // 成交
    state.assignments = state.assignments || {};
    gp.forEach(function (p) {
      state.assignments[p.n] = other;
      state.trades.push({ n: p.n, from: state.user, to: other, season: state.season, day: state.day, salary: contractSalary(state, p) });
    });
    tp.forEach(function (p) {
      state.assignments[p.n] = state.user;
      state.trades.push({ n: p.n, from: other, to: state.user, season: state.season, day: state.day, salary: contractSalary(state, p) });
    });
    gPicks.forEach(function (p) { p.owner = other; p.protection = p.protection || 'none'; state.trades.push({ pick: pickKey(p), from: state.user, to: other, season: state.season, day: state.day }); });
    tPicks.forEach(function (p) { p.owner = state.user; p.protection = p.protection || 'none'; state.trades.push({ pick: pickKey(p), from: other, to: state.user, season: state.season, day: state.day }); });
    if (sal.giveSalary > sal.getSalary + 0.05) addTradeException(state, sal.giveSalary - sal.getSalary);
    syncData(state);
    state.trust = state.trust || { owner: 60, players: 60, agents: 55 };
    var gaveStar = gp.some(function (p) { return p.o >= 88; });
    state.trust.players = clamp(state.trust.players + (gaveStar ? -2.5 : 1), 5, 99);
    state.trust.agents = clamp(state.trust.agents + 1.2, 5, 99);
    state.transactions = state.transactions || [];
    state.transactions.unshift({ season: state.season, day: state.day, other: other, give: give.map(function (x) { return assetLabel(state, x); }), get: get.map(function (x) { return assetLabel(state, x); }) });
    var giveNames = give.map(function (x) { return assetLabel(state, x); }).join('、');
    var getName = get.map(function (x) { return assetLabel(state, x); }).join('、');
    addNews(state, '交易', teamShort(state, state.user) + ' 与 ' + teamShort(state, other) + ' 完成交易：送出 ' + giveNames + '，得到 ' + getName);
    return { ok: true, msg: '「' + tradeTalk('ok') + '」交易达成：' + giveNames + ' ↔ ' + getName, ratio: ratio, salary: sal, ai: ai };
  }

  function normalizeMultiTeams(state, teams) {
    var raw = (teams || []).filter(function (a, i, arr) { return a && arr.indexOf(a) === i; });
    if (raw.indexOf(state.user) < 0) return { error: '多队交易必须包含你的球队' };
    if (raw.length < 3) return { error: '多队交易至少需要 3 支球队' };
    if (raw.length > 4) return { error: '多队交易最多支持 4 支球队' };
    var list = [state.user];
    raw.forEach(function (a) { if (a !== state.user) list.push(a); });
    for (var i = 0; i < list.length; i++) if (!state.teams[list[i]]) return { error: list[i] + ' 不是有效球队' };
    return { teams: list };
  }

  function multiAssetKey(a) {
    if (!a) return '';
    if (a.kind === 'pick' || a.year) return 'k:' + a.year + '-R' + a.round + '-' + a.orig;
    return 'p:' + (a.name || a.n);
  }

  // 多队交易预览：逐队计算送出/得到、薪资、价值与阵容人数；不执行。
  function multiTradePreview(state, teams, assets) {
    ensurePicks(state);
    var norm = normalizeMultiTeams(state, teams);
    if (norm.error) return { ok: false, msg: norm.error, errors: [norm.error], teams: [] };
    var teamList = norm.teams;
    var map = {};
    teamList.forEach(function (ab) {
      map[ab] = {
        ab: ab, outPlayers: [], inPlayers: [], outPicks: [], inPicks: [], outMoves: [],
        outSalary: 0, inSalary: 0, outValue: 0, inValue: 0,
        rosterBefore: rosterOf(ab).length, rosterAfter: rosterOf(ab).length,
        errors: []
      };
    });
    var seen = {}, errors = [];
    var profiles = {};
    function profileOf(ab) {
      if (!profiles[ab]) profiles[ab] = teamTradeProfile(state, ab);
      return profiles[ab];
    }
    (assets || []).forEach(function (a) {
      if (!a || !a.from || !a.to) { errors.push('资产缺少送出/接收球队'); return; }
      if (!map[a.from] || !map[a.to]) { errors.push('资产球队不在本次交易中'); return; }
      if (a.from === a.to) { errors.push('不能把资产送给同一支球队'); return; }
      var key = multiAssetKey(a);
      if (!key) { errors.push('资产缺少标识'); return; }
      if (seen[key]) { errors.push('同一资产不能重复出现：' + key); return; }
      seen[key] = true;
      if (a.kind === 'pick' || a.year) {
        var pk = state.picks.filter(function (p) {
          return p.owner === a.from && p.year === a.year && p.round === a.round && p.orig === a.orig;
        })[0];
        if (!pk) { errors.push(assetLabel(state, a) + ' 不在 ' + a.from + ' 手里'); return; }
        map[a.from].outPicks.push(pk);
        map[a.to].inPicks.push(pk);
        map[a.from].outValue += pickValueForTeam(state, pk, profileOf(a.from));
        map[a.to].inValue += pickValueForTeam(state, pk, profileOf(a.to));
        map[a.from].outMoves.push({ kind: 'pick', pick: pk, to: a.to });
      } else {
        var name = a.name || a.n;
        var p = rosterOf(a.from).filter(function (x) { return x.n === name; })[0];
        if (!p) { errors.push(name + ' 不在 ' + a.from + ' 队里'); return; }
        var salary = contractSalary(state, p);
        map[a.from].outPlayers.push(p);
        map[a.to].inPlayers.push(p);
        map[a.from].outSalary += salary;
        map[a.to].inSalary += salary;
        map[a.from].outValue += tradeValueFor(state, p, profileOf(a.from));
        map[a.to].inValue += tradeValueFor(state, p, profileOf(a.to));
        map[a.from].outMoves.push({ kind: 'player', player: p, to: a.to });
      }
    });
    teamList.forEach(function (ab) {
      var m = map[ab];
      m.outSalary = round2(m.outSalary);
      m.inSalary = round2(m.inSalary);
      m.outValue = Math.round(m.outValue * 10) / 10;
      m.inValue = Math.round(m.inValue * 10) / 10;
      m.rosterAfter = m.rosterBefore - m.outPlayers.length + m.inPlayers.length;
      if (!m.outMoves.length) m.errors.push(ab + ' 没有送出任何资产');
      if (!m.inPlayers.length && !m.inPicks.length) m.errors.push(ab + ' 没有得到任何资产');
      if (m.rosterAfter < 12 || m.rosterAfter > 18) m.errors.push(ab + ' 阵容会变成 ' + m.rosterAfter + ' 人（需 12–18 人）');
      m.salaryError = salaryRuleForTeam(state, ab, m.outSalary, m.inSalary, m.outPlayers.length);
      if (m.salaryError) m.errors.push(m.salaryError);
      if (m.errors.length) errors = errors.concat(m.errors);
    });
    return {
      ok: errors.length === 0,
      msg: errors[0] || '多队交易结构有效',
      errors: errors, teams: teamList.map(function (ab) { return map[ab]; })
    };
  }

  function multiTradeProposal(state, teams, assets) {
    var prev = multiTradePreview(state, teams, assets);
    if (!prev.ok) return { ok: false, msg: prev.msg, preview: prev };
    var rejects = [];
    prev.teams.forEach(function (m) {
      if (m.ab === state.user) return;
      var profile = teamTradeProfile(state, m.ab);
      var ai = tradeAiRule(state, profile, m.inPlayers, m.outPlayers, m.inPicks, m.outPicks, { outSalary: m.outSalary, inSalary: m.inSalary });
      m.ratio = ai.ratio;
      m.threshold = ai.threshold;
      m.ai = ai;
      if (!ai.ok) rejects.push(m.ab + ' 拒绝：' + ai.reason + '（' + ai.outValue.toFixed(1) + ' → ' + ai.inValue.toFixed(1) + '）');
    });
    if (rejects.length) return { ok: false, msg: rejects[0], preview: prev, rejects: rejects };

    var dealId = 'MT' + state.season + '-' + state.day + '-' + ((state.multiTrades || []).length + 1);
    state.assignments = state.assignments || {};
    state.trades = state.trades || [];
    state.multiTrades = state.multiTrades || [];
    var assetNames = [];
    var salary = {};
    prev.teams.forEach(function (m) {
      salary[m.ab] = { out: m.outSalary, in: m.inSalary };
      m.outMoves.forEach(function (mv) {
        if (mv.kind === 'player') {
          state.assignments[mv.player.n] = mv.to;
          state.trades.push({ n: mv.player.n, from: m.ab, to: mv.to, season: state.season, day: state.day, salary: contractSalary(state, mv.player), multi: true, dealId: dealId });
          assetNames.push(mv.player.n + ' ' + m.ab + '→' + mv.to);
        } else {
          mv.pick.owner = mv.to;
          mv.pick.protection = mv.pick.protection || 'none';
          state.trades.push({ pick: pickKey(mv.pick), from: m.ab, to: mv.to, season: state.season, day: state.day, multi: true, dealId: dealId });
          assetNames.push(assetLabel(state, mv.pick) + ' ' + m.ab + '→' + mv.to);
        }
      });
    });
    var summary = prev.teams.map(function (m) {
      return teamShort(state, m.ab) + ' 出 ' + m.outMoves.length + ' / 入 ' + (m.inPlayers.length + m.inPicks.length);
    }).join(' · ');
    state.multiTrades.unshift({
      id: dealId, season: state.season, day: state.day, teams: prev.teams.map(function (m) { return m.ab; }),
      assets: assetNames, salary: salary, summary: summary
    });
    state.transactions = state.transactions || [];
    state.transactions.unshift({
      season: state.season, day: state.day, kind: 'multi', teams: prev.teams.map(function (m) { return m.ab; }),
      assets: assetNames, summary: summary, give: assetNames, get: [summary]
    });
    var userTeam = prev.teams.filter(function (m) { return m.ab === state.user; })[0];
    if (userTeam && userTeam.outSalary > userTeam.inSalary + 0.05) addTradeException(state, userTeam.outSalary - userTeam.inSalary);
    syncData(state);
    state.trust = state.trust || { owner: 60, players: 60, agents: 55 };
    var gaveStar = userTeam && userTeam.outPlayers.some(function (p) { return p.o >= 88; });
    state.trust.players = clamp(state.trust.players + (gaveStar ? -2.5 : 1), 5, 99);
    state.trust.agents = clamp(state.trust.agents + 1.2, 5, 99);
    addNews(state, '交易', (prev.teams.length === 3 ? '三方交易' : '四方交易') + '：' + summary + '；' + assetNames.join('、'));
    return { ok: true, msg: '多队交易达成：' + summary, dealId: dealId, preview: prev };
  }

  function multiTradeLog(state) {
    return (state.multiTrades || []).slice(0, 20);
  }

  function tradeLog(state) {
    return (state.trades || []).slice().reverse().slice(0, 40);
  }

  function toggleTradeBlock(state, name) {
    state.tradeBlock = state.tradeBlock || { mine: [], league: {} };
    state.tradeBlock.mine = state.tradeBlock.mine || [];
    if (!rosterOf(state.user).some(function (p) { return p.n === name; })) return { ok: false, msg: '不在本队' };
    var i = state.tradeBlock.mine.indexOf(name);
    if (i >= 0) state.tradeBlock.mine.splice(i, 1);
    else state.tradeBlock.mine.push(name);
    return { ok: true, msg: i >= 0 ? name + ' 已移出交易货架' : name + ' 已放上交易货架' };
  }

  function tradeFinder(state, other, pos) {
    ensurePicks(state);
    var cfg = tradeAiConfig(state);
    var profile = teamTradeProfile(state, other);
    var theirs = rosterOf(other);
    var targets = theirs.filter(function (p) { return !pos || pos === 'ALL' || p.p.indexOf(pos) >= 0; })
      .sort(function (a, b) { return b.o - a.o; }).slice(0, 4);
    var mine = rosterOf(state.user).slice().sort(function (a, b) { return b.o - a.o; });
    var out = [];
    targets.forEach(function (t) {
      var tSal = contractSalary(state, t);
      var targetValue = tradeValueFor(state, t, profile);
      var candidates = mine.filter(function (p) { return p.n !== t.n; }).sort(function (a, b) {
        var av = tradeValueFor(state, a, profile), bv = tradeValueFor(state, b, profile);
        var as = Math.abs(contractSalary(state, a) - tSal), bs = Math.abs(contractSalary(state, b) - tSal);
        return (Math.abs(av - targetValue) - Math.abs(bv - targetValue)) + (as - bs) * 0.02;
      });
      var give = candidates.slice(0, t.o >= cfg.starOvr ? 2 : 1).map(function (p) { return p.n; });
      var pick = state.picks.filter(function (p) { return p.owner === state.user && p.year <= draftYearOf(state) + 1; })[0];
      if (t.o >= cfg.starOvr && pick) give.push({ year: pick.year, round: pick.round, orig: pick.orig });
      var giveValue = give.reduce(function (s, x) {
        if (typeof x === 'string') {
          var pp = mine.filter(function (p) { return p.n === x; })[0];
          return s + (pp ? tradeValueFor(state, pp, profile) : 0);
        }
        var pk = state.picks.filter(function (p) { return p.owner === state.user && p.year === x.year && p.round === x.round && p.orig === x.orig; })[0];
        return s + (pk ? pickValueForTeam(state, pk, profile) : 0);
      }, 0);
      out.push({
        other: other, target: t.n, targetO: t.o, targetP: t.p, salary: tSal,
        targetValue: targetValue, giveValue: round1(giveValue),
        ratio: round2(targetValue / Math.max(0.1, giveValue)),
        give: give, get: [t.n],
        label: teamShort(state, other) + ' · ' + t.n + '（' + t.p + ' / ' + t.o + '）'
      });
    });
    return out;
  }

  /* ---------- 全联盟交易搜索器：选目标/筛条件，让每支 AI 球队返回最接近的报价 ---------- */
  function tradeSearchPickPool(state, owner, profile) {
    var list = (state.picks || []).filter(function (p) { return p.owner === owner; });
    list.sort(function (a, b) {
      var av = pickValueForTeam(state, a, profile), bv = pickValueForTeam(state, b, profile);
      if (av !== bv) return bv - av;
      if (a.year !== b.year) return a.year - b.year;
      return a.round - b.round;
    });
    var first = list.filter(function (p) { return p.round === 1; }).slice(0, 2);
    var second = list.filter(function (p) { return p.round === 2; }).slice(0, 2);
    var third = list.filter(function (p) { return p.round >= 3; }).slice(0, 1);
    return first.concat(second, third).slice(0, 4);
  }

  function tradeSearchPlayerPool(state, abbr, profile, targetValue, targetSalary, excludeName) {
    return rosterOf(abbr).filter(function (p) { return p.n !== excludeName; }).map(function (p) {
      var value = tradeValueFor(state, p, profile);
      var salary = contractSalary(state, p);
      return { p: p, value: value, salary: salary, diff: Math.abs(value - targetValue) + Math.abs(salary - targetSalary) * 0.12 };
    }).sort(function (a, b) { return a.diff - b.diff; }).slice(0, 8);
  }

  function tradeSearchCandidates(players, picks) {
    var list = [], seen = {};
    function add(ps, pks) {
      if (!ps.length) return;
      var key = ps.map(function (p) { return p.n; }).sort().join('|') + '#' + pks.map(pickKey).sort().join('|');
      if (seen[key]) return;
      seen[key] = true;
      list.push({ players: ps, picks: pks });
    }
    players.slice(0, 8).forEach(function (x) { add([x.p], []); });
    for (var i = 0; i < Math.min(5, players.length); i++) {
      for (var j = i + 1; j < Math.min(5, players.length); j++) add([players[i].p, players[j].p], []);
    }
    var first = picks.filter(function (p) { return p.round === 1; }).slice(0, 2);
    var second = picks.filter(function (p) { return p.round === 2; }).slice(0, 1);
    players.slice(0, 5).forEach(function (x) {
      if (first[0]) add([x.p], [first[0]]);
      if (second[0]) add([x.p], [second[0]]);
    });
    for (var k = 0; k < Math.min(3, players.length); k++) {
      for (var m = k + 1; m < Math.min(3, players.length); m++) {
        if (first[0]) add([players[k].p, players[m].p], [first[0]]);
        if (second[0]) add([players[k].p, players[m].p], [second[0]]);
      }
    }
    if (players[0] && first[0] && first[1]) add([players[0].p], [first[0], first[1]]);
    return list;
  }

  function tradeSearchEvaluate(state, other, givePlayers, givePicks, getPlayers, getPicks) {
    var giveSalary = givePlayers.reduce(function (s, p) { return s + contractSalary(state, p); }, 0);
    var getSalary = getPlayers.reduce(function (s, p) { return s + contractSalary(state, p); }, 0);
    var mySize = rosterOf(state.user).length - givePlayers.length + getPlayers.length;
    var otSize = rosterOf(other).length - getPlayers.length + givePlayers.length;
    var base = { ok: false, reason: '', ratio: 0, threshold: 0, giveSalary: giveSalary, getSalary: getSalary };
    var userProfile = teamTradeProfile(state, state.user);
    var userIn = getPlayers.reduce(function (s, p) { return s + tradeValueFor(state, p, userProfile); }, 0)
      + getPicks.reduce(function (s, p) { return s + pickValueForTeam(state, p, userProfile); }, 0);
    var userOut = givePlayers.reduce(function (s, p) { return s + tradeValueFor(state, p, userProfile); }, 0)
      + givePicks.reduce(function (s, p) { return s + pickValueForTeam(state, p, userProfile); }, 0);
    base.userRatio = userIn / Math.max(0.1, userOut);
    base.userValueIn = userIn;
    base.userValueOut = userOut;
    if (mySize < 12 || mySize > 18) {
      base.reason = '你的阵容会变成 ' + mySize + ' 人（需 12–18 人）';
      return base;
    }
    if (otSize < 12 || otSize > 18) {
      base.reason = '对方阵容会变成 ' + otSize + ' 人（需 12–18 人）';
      return base;
    }
    var sal = tradeSalaryCheck(state, other, givePlayers, getPlayers);
    base.giveSalary = sal.giveSalary == null ? giveSalary : sal.giveSalary;
    base.getSalary = sal.getSalary == null ? getSalary : sal.getSalary;
    if (!sal.ok) {
      base.reason = sal.msg;
      return base;
    }
    var profile = teamTradeProfile(state, other);
    var ai = tradeAiRule(state, profile, givePlayers, getPlayers, givePicks, getPicks, { outSalary: sal.getSalary, inSalary: sal.giveSalary });
    base.ok = !!ai.ok;
    base.reason = ai.reason || '';
    base.ratio = ai.ratio;
    base.threshold = ai.threshold;
    base.ai = ai;
    base.profile = profile;
    return base;
  }

  function tradeSearchOffer(state, other, mode, target, givePlayers, givePicks, getPlayers, getPicks, ev) {
    return {
      mode: mode,
      other: other,
      otherCn: state.teams[other] ? state.teams[other].cn : other,
      otherShort: teamShort(state, other),
      target: target.n,
      targetO: target.o,
      targetP: target.p,
      targetAge: target.age == null ? 27 : target.age,
      targetTeam: mode === 'acquire' ? other : state.user,
      give: givePlayers.map(function (p) { return p.n; }),
      get: getPlayers.map(function (p) { return p.n; }),
      givePlayers: givePlayers,
      getPlayers: getPlayers,
      givePicks: givePicks,
      getPicks: getPicks,
      giveSalary: round2(ev.giveSalary || 0),
      getSalary: round2(ev.getSalary || 0),
      ratio: ev.ratio || 0,
      threshold: ev.threshold || 0,
      userRatio: ev.userRatio || 0,
      userValueIn: round1(ev.userValueIn || 0),
      userValueOut: round1(ev.userValueOut || 0),
      accepted: !!ev.ok,
      reason: ev.reason || '',
      profileTitle: ev.profile ? ev.profile.title : '',
      valueIn: ev.ai ? ev.ai.inValue : 0,
      valueOut: ev.ai ? ev.ai.outValue : 0
    };
  }

  function tradeSearchBetter(a, b, mode) {
    if (!b) return true;
    if (a.accepted !== b.accepted) return a.accepted;
    if (a.accepted) return a.userRatio > b.userRatio;
    var ar = a.ratio / Math.max(0.1, a.threshold || 1);
    var br = b.ratio / Math.max(0.1, b.threshold || 1);
    return ar > br;
  }

  function tradeSearchTeamOffer(state, other, mode, targets, includePicks) {
    var profile = teamTradeProfile(state, other);
    var userProfile = teamTradeProfile(state, state.user);
    var best = null;
    targets.forEach(function (target) {
      var poolProfile = mode === 'outgoing' ? userProfile : profile;
      var targetValue = tradeValueFor(state, target, poolProfile);
      var targetSalary = contractSalary(state, target);
      var pool, picks;
      if (mode === 'acquire') {
        pool = tradeSearchPlayerPool(state, state.user, profile, targetValue, targetSalary, target.n);
        picks = includePicks ? tradeSearchPickPool(state, state.user, profile) : [];
      } else {
        pool = tradeSearchPlayerPool(state, other, userProfile, targetValue, targetSalary, target.n);
        picks = includePicks ? tradeSearchPickPool(state, other, userProfile) : [];
      }
      tradeSearchCandidates(pool, picks).forEach(function (v) {
        var givePlayers, getPlayers, givePicks, getPicks;
        if (mode === 'acquire') {
          givePlayers = v.players; givePicks = v.picks;
          getPlayers = [target]; getPicks = [];
        } else {
          givePlayers = [target]; givePicks = [];
          getPlayers = v.players; getPicks = v.picks;
        }
        var ev = tradeSearchEvaluate(state, other, givePlayers, givePicks, getPlayers, getPicks);
        var offer = tradeSearchOffer(state, other, mode, target, givePlayers, givePicks, getPlayers, getPicks, ev);
        if (tradeSearchBetter(offer, best, mode)) best = offer;
      });
    });
    return best;
  }

  function tradeSearchSort(offers, mode) {
    return offers.sort(function (a, b) {
      if (a.accepted !== b.accepted) return a.accepted ? -1 : 1;
      if (a.accepted && b.accepted) return b.userRatio - a.userRatio;
      var ar = a.ratio / Math.max(0.1, a.threshold || 1);
      var br = b.ratio / Math.max(0.1, b.threshold || 1);
      return br - ar;
    });
  }

  function tradeFinderSearch(state, opts) {
    ensurePicks(state);
    opts = opts || {};
    var mode = opts.mode === 'outgoing' ? 'outgoing' : 'acquire';
    var teamFilter = opts.team && opts.team !== 'ALL' && state.teams[opts.team] ? opts.team : 'ALL';
    var position = opts.position || 'ALL';
    var minOvr = Number(opts.minOvr) || 0;
    var maxAge = Number(opts.maxAge) || 0;
    var includePicks = opts.includePicks !== false;
    var matches = function (p) {
      return (position === 'ALL' || tradePosOf(p) === position)
        && (Number(p.o) || 0) >= minOvr
        && (!maxAge || (p.age == null ? 27 : Number(p.age)) <= maxAge);
    };
    var filters = { team: teamFilter, position: position, minOvr: minOvr, maxAge: maxAge, includePicks: includePicks };

    if (mode === 'outgoing') {
      var target = rosterOf(state.user).filter(function (p) { return p.n === opts.target; })[0];
      if (!target) return { ok: false, msg: '请选择本队要送出的球员', mode: mode, offers: [] };
      if (!matches(target)) return { ok: false, msg: '该球员不符合当前筛选条件', mode: mode, offers: [] };
      var teams = Object.keys(state.teams).filter(function (ab) {
        return ab !== state.user && (teamFilter === 'ALL' || ab === teamFilter);
      });
      var outgoingOffers = [];
      teams.forEach(function (ab) {
        var offer = tradeSearchTeamOffer(state, ab, 'outgoing', [target], includePicks);
        if (offer) outgoingOffers.push(offer);
      });
      tradeSearchSort(outgoingOffers, mode);
      return {
        ok: true, mode: mode, target: target.n, targetO: target.o, targetP: target.p,
        targetTeam: state.user, filters: filters, offers: outgoingOffers,
        accepted: outgoingOffers.filter(function (o) { return o.accepted; }).length,
        total: outgoingOffers.length
      };
    }

    var targetSpec = opts.target || '__ALL__';
    var acquireTeams = Object.keys(state.teams).filter(function (ab) {
      return ab !== state.user && (teamFilter === 'ALL' || ab === teamFilter);
    });
    var acquireTargetTeam = '';
    if (targetSpec !== '__ALL__') {
      acquireTargetTeam = acquireTeams.filter(function (ab) {
        return rosterOf(ab).some(function (p) { return p.n === targetSpec; });
      })[0] || '';
      if (!acquireTargetTeam) {
        return { ok: false, msg: '目标球员不在当前球队范围内', mode: mode, offers: [], filters: filters };
      }
    }
    var acquireOffers = [];
    acquireTeams.forEach(function (ab) {
      var pool = rosterOf(ab).filter(matches);
      if (targetSpec !== '__ALL__') pool = pool.filter(function (p) { return p.n === targetSpec; });
      if (!pool.length) return;
      pool.sort(function (a, b) { return (b.o - a.o) || ((a.age == null ? 27 : a.age) - (b.age == null ? 27 : b.age)); });
      var targets = targetSpec === '__ALL__' ? pool.slice(0, 3) : pool.slice(0, 1);
      var offer = tradeSearchTeamOffer(state, ab, 'acquire', targets, includePicks);
      if (offer) acquireOffers.push(offer);
    });
    tradeSearchSort(acquireOffers, mode);
    return {
      ok: true, mode: mode, target: targetSpec === '__ALL__' ? '' : targetSpec,
      targetTeam: targetSpec === '__ALL__' ? '' : acquireTargetTeam,
      filters: filters, offers: acquireOffers,
      accepted: acquireOffers.filter(function (o) { return o.accepted; }).length,
      total: acquireOffers.length
    };
  }

  function runAutoTrade(state) {
    if (!state.auto || !state.auto.trade) return null;
    if (state.day - (state.lastAutoTrade || 0) < 10) return null;
    var cfg = tradeAiConfig(state);
    var others = Object.keys(state.teams).filter(function (ab) { return ab !== state.user; });
    var rnd = rngFrom((state.seed + state.day * 13 + 501) >>> 0);
    var other = others[Math.floor(rnd() * others.length)];
    var offers = tradeFinder(state, other, 'ALL');
    for (var i = 0; i < offers.length; i++) {
      var off = offers[i];
      var target = rosterOf(other).filter(function (p) { return p.n === off.target; })[0];
      if (!target || target.o >= cfg.starOvr) continue;
      var givesStar = off.give.some(function (x) {
        if (typeof x !== 'string') return false;
        var gp = rosterOf(state.user).filter(function (p) { return p.n === x; })[0];
        return gp && gp.o >= cfg.starOvr;
      });
      if (givesStar) continue;
      var r = tradeProposal(state, other, off.give, off.get);
      if (r.ok) { state.lastAutoTrade = state.day; addNews(state, '交易', '自动化交易：' + r.msg); return r; }
    }
    state.lastAutoTrade = state.day;
    return null;
  }

  /* ---------- AI 向玩家报价 ----------
   * 模拟推进中 AI 球队会主动向玩家发起交易申请：
   * - 摆上货架（tradeBlock.mine）的球员报价频率显著提高；
   * - 每个赛季随机一支 AI 球队被列为“禁止向你报价”，报价生成时排除；
   * - 报价由 AI 按它自己的估值构造（AI 发起方需过自己的接受线），
   *   玩家在弹窗谈判窗口里接受 / 拒绝 / 拿去交易台还价。 */
  function aiOfferBanTeam(state) {
    if (!state.aiOfferBan || !state.teams[state.aiOfferBan] || state.aiOfferBan === state.user || state.aiOfferBanSeason !== state.season) {
      var others = Object.keys(state.teams).filter(function (ab) { return ab !== state.user; });
      state.aiOfferBan = others.length ? others[Math.floor(Math.random() * others.length)] : null;
      state.aiOfferBanSeason = state.season;
    }
    return state.aiOfferBan;
  }

  function aiOfferCandidateAssets(state, from, targetValue, profile, cfg) {
    var roster = rosterOf(from).filter(function (p) { return aiTradePlayerEligible(state, p, profile, cfg, 'buyer'); });
    roster.sort(function (a, b) { return tradeValueFor(state, b, profile) - tradeValueFor(state, a, profile); });
    var picks = aiPickChoices(state, from, profile);
    var out = [];
    roster.forEach(function (p) {
      var v = tradeValueFor(state, p, profile);
      if (v >= targetValue * 0.8 && v <= targetValue * 1.05) out.push({ players: [p], picks: [] });
    });
    if (out.length) return out;
    for (var i = 0; i < roster.length && i < 10; i++) {
      for (var j = i + 1; j < roster.length && j < 12; j++) {
        var v2 = tradeValueFor(state, roster[i], profile) + tradeValueFor(state, roster[j], profile);
        if (v2 >= targetValue * 0.85 && v2 <= targetValue * 1.08) out.push({ players: [roster[i], roster[j]], picks: [] });
      }
      picks.slice(0, 3).forEach(function (pk) {
        var v3 = tradeValueFor(state, roster[i], profile) + pickValueForTeam(state, pk, profile);
        if (v3 >= targetValue * 0.82 && v3 <= targetValue * 1.08) out.push({ players: [roster[i]], picks: [pk] });
      });
    }
    return out;
  }

  function maybeAiOffer(state, day) {
    if (state.phase === 'offseason' || state.playoffs) return null;
    if (state.day > AI_TRADE_DEADLINE_DAY) return null;
    if (state.aiOffer) return null;
    var cfg = tradeAiConfig(state);
    var banned = aiOfferBanTeam(state);
    var blockPlayers = ((state.tradeBlock && state.tradeBlock.mine) || []).filter(function (n) {
      return rosterOf(state.user).some(function (p) { return p.n === n; });
    });
    var chance = blockPlayers.length ? 0.10 : 0.02;
    var rnd = aiTradeRng(state, day, 771);
    if (rnd() >= chance) return null;
    var others = Object.keys(state.teams).filter(function (ab) { return ab !== state.user && ab !== banned; });
    if (!others.length) return null;
    var from = others[Math.floor(rnd() * others.length)];
    var profile = teamTradeProfile(state, from);
    var roster = rosterOf(state.user);
    var want = null;
    if (blockPlayers.length && rnd() < 0.7) {
      want = roster.filter(function (p) { return blockPlayers.indexOf(p.n) >= 0; })[0];
    }
    if (!want) {
      var cand = roster.filter(function (p) { return p.o < cfg.starOvr; });
      cand.sort(function (a, b) { return b.o - a.o; });
      want = cand[Math.floor(rnd() * Math.min(8, cand.length))] || null;
    }
    if (!want) return null;
    var wantValue = tradeValueFor(state, want, profile);
    var packages = aiOfferCandidateAssets(state, from, wantValue, profile, cfg);
    if (!packages.length) return null;
    for (var t = 0; t < packages.length; t++) {
      var pkg = packages[(Math.floor(rnd() * packages.length) + t) % packages.length];
      var ai = tradeAiRule(state, profile, [want], pkg.players, [], pkg.picks, null);
      if (!ai.ok) continue;
      var sal = tradeSalaryCheck(state, from, [want], pkg.players);
      if (!sal.ok) continue;
      var mySize = roster.length - 1 + pkg.players.length;
      var otSize = rosterOf(from).length - pkg.players.length + 1;
      if (mySize < 12 || mySize > 18 || otSize < 12 || otSize > 18) continue;
      state.aiOffer = {
        from: from, want: want.n,
        players: pkg.players.map(function (p) { return p.n; }),
        picks: pkg.picks.map(function (p) { return pickKey(p); }),
        season: state.season, day: state.day, threshold: ai.threshold,
        dismissed: false
      };
      return state.aiOffer;
    }
    return null;
  }

  function resolveAiOffer(state, accept) {
    var offer = state.aiOffer;
    if (!offer) return { ok: false, msg: '没有待处理的 AI 报价' };
    state.aiOffer = null;
    var from = offer.from;
    var want = rosterOf(state.user).filter(function (p) { return p.n === offer.want; })[0];
    var theirRoster = rosterOf(from);
    var givePlayers = offer.players.map(function (n) { return theirRoster.filter(function (p) { return p.n === n; })[0]; }).filter(Boolean);
    var givePicks = (state.picks || []).filter(function (p) { return p.owner === from && offer.picks.indexOf(pickKey(p)) >= 0; });
    if (!want || (!givePlayers.length && !givePicks.length)) return { ok: false, msg: '报价已失效（阵容发生变化）' };
    if (!accept) {
      addNews(state, '交易', teamShort(state, state.user) + ' 拒绝了 ' + teamShort(state, from) + ' 对 ' + want.n + ' 的报价');
      return { ok: true, accepted: false, msg: '你拒绝了 ' + teamShort(state, from) + ' 的报价' };
    }
    state.assignments = state.assignments || {};
    state.assignments[want.n] = from;
    state.trades.push({ n: want.n, from: state.user, to: from, season: state.season, day: state.day, salary: contractSalary(state, want) });
    givePlayers.forEach(function (p) {
      state.assignments[p.n] = state.user;
      state.trades.push({ n: p.n, from: from, to: state.user, season: state.season, day: state.day, salary: contractSalary(state, p) });
    });
    givePicks.forEach(function (p) { p.owner = state.user; p.protection = p.protection || 'none'; state.trades.push({ pick: pickKey(p), from: from, to: state.user, season: state.season, day: state.day }); });
    syncData(state);
    var getNames = givePlayers.map(function (p) { return p.n; }).concat(givePicks.map(function (p) { return pickKey(p); })).join('、');
    addNews(state, '交易', teamShort(state, state.user) + ' 与 ' + teamShort(state, from) + ' 完成交易：送出 ' + want.n + '，得到 ' + getNames);
    state.transactions = state.transactions || [];
    state.transactions.unshift({ season: state.season, day: state.day, other: from, give: [want.n], get: getNames ? getNames.split('、') : [] });
    return { ok: true, accepted: true, from: from, msg: '「' + tradeTalk('ok') + '」你把 ' + want.n + ' 送到了 ' + teamShort(state, from) + '，得到 ' + getNames };
  }

  /* ---------- 全联盟 AI ↔ AI 交易 ----------
   * 行为参照（不是复制原游戏代码或资源）：
   * - 2K20 `Franchise_Trade_AIAddPlayersToBlock`：每支 AI 球队维护可交易球员池；
   * - 2K20 `Franchise_Trade_AIProposeTrades` / `Franchise_Trade_GenerateAITradeOffer`：
   *   常规赛定期在联盟内寻找交易对象并生成报价；
   * - 2K20 `Franchise_Trade_AIEvaluateOffers`：接盘方按球队阶段、位置需求、年龄/潜力和薪资评估；
   * - 2K20 `Franchise_Time_HandleTradeOffers` / `HandleNearTradeDeadline` / `HandleTradeDeadline`：
   *   平时低频处理，交易截止日前加速；
   * - 2K27 `franchise_trade.vcc` 的 `Franchise_Trade_IsStepienRuleCompliant`、
   *   `Franchise_Trade_GetPickValue`、`Franchise_Trade_CalculateTeamMoney`、
   *   `Franchise_Trade_GetNetSalaryForTeam`；
   * - 2K27 `franchise_trade_negotiation.vcc` 的 `GetOffers` / `MakeOffer` / `HandleOfferBlocked`。
   *
   * 本项目用 2 队 AI↔AI 交易作为第一版：双方都按各自球队阶段估值，薪资必须过 CBA 配平，
   * 选秀权按接盘方价值折算，首轮签执行简化 Stepien 检查；第 112 天截止，截止日当天最多两笔。
   * 三队 AI 交易、完整交易特例和逐轮还价暂不进入自动决策，避免 30 队市场每 10 天组合爆炸。 */

  function aiTradeRng(state, day, salt) {
    return rngFrom((((state.seed || 0) + day * 7919 + (salt || 0) * 104729 + 20261129) >>> 0));
  }

  function aiLeagueProfiles(state) {
    var profiles = {};
    Object.keys(state.teams).forEach(function (ab) { profiles[ab] = teamTradeProfile(state, ab); });
    return profiles;
  }

  // 简化 Stepien：交易首轮签后，该队不能在未来连续两年都没有首轮签。
  function aiStepienOk(state, team, pick) {
    if (!pick || pick.round !== 1) return true;
    var year = Number(pick.year) || draftYearOf(state);
    var now = draftYearOf(state);
    if (year < now) return false;
    var firsts = (state.picks || []).filter(function (p) {
      return p.owner === team && p.round === 1 && p !== pick;
    });
    function hasFirst(y) {
      return firsts.some(function (p) { return Number(p.year) === y; });
    }
    if (year <= now) return hasFirst(year + 1);
    return hasFirst(year - 1) || hasFirst(year + 1);
  }

  function aiPickChoices(state, team, profile) {
    var now = draftYearOf(state);
    return (state.picks || []).filter(function (p) {
      return p.owner === team && Number(p.year) >= now && Number(p.year) <= now + 3 && aiStepienOk(state, team, p);
    }).sort(function (a, b) {
      return pickValueForTeam(state, b, profile) - pickValueForTeam(state, a, profile);
    });
  }

  function aiTradePlayerEligible(state, p, profile, cfg, side) {
    if (!p || p.o >= cfg.starOvr) return false;
    var c = state.contracts && state.contracts[p.n];
    if (c && c.noTradeClause) return false;
    var age = p.age == null ? 27 : Number(p.age);
    if (side === 'seller') {
      // 重建队不轻易送走 24 岁以下、已经能打的年轻核心；争冠队不把全明星摆上货架。
      if (profile.type === 'rebuild' && age <= 24 && p.o >= 80) return false;
      if ((profile.type === 'contender' || profile.type === 'winNow') && p.o >= cfg.allStarOvr) return false;
    } else {
      // 买方也不送出 89+ 的核心；要靠年轻球员、轮换和选秀权凑包。
      if (p.o >= cfg.allStarOvr) return false;
    }
    return true;
  }

  function aiSellerPlayers(state, ab, profile, cfg) {
    var list = rosterOf(ab).filter(function (p) {
      return aiTradePlayerEligible(state, p, profile, cfg, 'seller');
    });
    var scored = list.map(function (p) {
      var age = p.age == null ? 27 : Number(p.age);
      var sal = contractSalary(state, p);
      var c = state.contracts && state.contracts[p.n];
      var score = 0.2;
      if (profile.type === 'rebuild') score += age >= 30 ? 3.2 : age >= 27 ? 2.2 : 0.25;
      else if (profile.type === 'retool') score += age >= 29 ? 2.3 : age >= 26 ? 1.2 : 0.2;
      else if (profile.type === 'capHell') score += sal >= 12 ? 2.6 : sal >= 6 ? 1.4 : 0.3;
      else score += age >= 30 ? 1.1 : 0.25;
      if (c && c.years <= 1) score += 1.1;
      if (c && c.optionType && c.optionType !== 'NO_OPTION') score += 0.2;
      score += Math.max(0, p.o - 75) * 0.03;
      return { p: p, score: score };
    });
    scored.sort(function (a, b) { return b.score - a.score || b.p.o - a.p.o; });
    return scored.slice(0, 7).map(function (x) { return x.p; });
  }

  function aiBuyerPlayers(state, ab, profile, cfg) {
    var list = rosterOf(ab).filter(function (p) {
      return aiTradePlayerEligible(state, p, profile, cfg, 'buyer');
    });
    var scored = list.map(function (p) {
      var age = p.age == null ? 27 : Number(p.age);
      var c = state.contracts && state.contracts[p.n];
      var need = profile.needs[tradePosOf(p)] || 0;
      var pot = p.pot == null ? p.o : Number(p.pot);
      var score = 0.2;
      if (age <= 23) score += 2.1;
      else if (age <= 26) score += 1.2;
      else if (age >= 30) score += 0.6;
      score += Math.max(0, pot - p.o) * 0.04;
      score += (1 - need) * 1.25;      // 优先动本队不缺的位置
      if (c && c.years <= 1) score += 0.55;
      if (p.o >= 85) score -= 1.0;     // 保护准核心
      return { p: p, score: score };
    });
    scored.sort(function (a, b) { return b.score - a.score || b.p.o - a.p.o; });
    return scored.map(function (x) { return x.p; });
  }

  function aiSalaryFits(state, a, b, pa, pb) {
    var sa = round2(contractSalary(state, pa));
    var sb = round2(contractSalary(state, pb));
    if (salaryRuleForTeam(state, a, sa, sb, 1)) return false;
    if (salaryRuleForTeam(state, b, sb, sa, 1)) return false;
    return true;
  }

  function aiMakeTradeCandidate(state, seller, buyer, s, b, pick, pickFrom, profiles) {
    if (!s || !b || s.n === b.n) return null;
    if (s.t !== seller || b.t !== buyer) return null;
    if (!aiSalaryFits(state, seller, buyer, s, b)) return null;
    if (pick) {
      var owner = pickFrom === 'buyer' ? buyer : seller;
      if (pick.owner !== owner) return null;
      if (!aiStepienOk(state, owner, pick)) return null;
    }
    var ss = round2(contractSalary(state, s));
    var bs = round2(contractSalary(state, b));
    var sellerInPicks = pick && pickFrom === 'buyer' ? [pick] : [];
    var sellerOutPicks = pick && pickFrom === 'seller' ? [pick] : [];
    var buyerInPicks = pick && pickFrom === 'seller' ? [pick] : [];
    var buyerOutPicks = pick && pickFrom === 'buyer' ? [pick] : [];
    var sellerRule = tradeAiRule(state, profiles[seller], [b], [s], sellerInPicks, sellerOutPicks,
      { outSalary: ss, inSalary: bs }, 60);
    var buyerRule = tradeAiRule(state, profiles[buyer], [s], [b], buyerInPicks, buyerOutPicks,
      { outSalary: bs, inSalary: ss }, 60);
    if (!sellerRule.ok || !buyerRule.ok) return null;
    var score = Math.min(sellerRule.ratio / sellerRule.threshold, buyerRule.ratio / buyerRule.threshold);
    if (!isFinite(score)) return null;
    return {
      seller: seller, buyer: buyer, sellerPlayer: s, buyerPlayer: b,
      pick: pick || null, pickFrom: pickFrom || '',
      sellerRule: sellerRule, buyerRule: buyerRule, score: round2(score)
    };
  }

  function aiPairCandidates(state, seller, buyer, profiles, minNeed) {
    minNeed = minNeed == null ? 0.12 : minNeed;
    var cfg = tradeAiConfig(state);
    var sp = profiles[seller], bp = profiles[buyer];
    if (!sp || !bp) return [];
    var sellerPlayers = aiSellerPlayers(state, seller, sp, cfg);
    var buyerPlayers = aiBuyerPlayers(state, buyer, bp, cfg);
    var buyerPicks = aiPickChoices(state, buyer, bp).slice(0, 2);
    var sellerPicks = aiPickChoices(state, seller, sp).slice(0, 1);
    var out = [];
    sellerPlayers.forEach(function (s) {
      var pos = tradePosOf(s);
      var need = bp.needs[pos] || 0;
      if (need < minNeed) return;
      buyerPlayers.forEach(function (b) {
        if (!aiSalaryFits(state, seller, buyer, s, b)) return;
        var variants = [{ pick: null, pickFrom: '' }];
        buyerPicks.forEach(function (p) { variants.push({ pick: p, pickFrom: 'buyer' }); });
        sellerPicks.forEach(function (p) { variants.push({ pick: p, pickFrom: 'seller' }); });
        variants.forEach(function (v) {
          var c = aiMakeTradeCandidate(state, seller, buyer, s, b, v.pick, v.pickFrom, profiles);
          if (c) out.push(c);
        });
      });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 6);
  }

  function aiTradePairPool(state, profiles, used) {
    var teams = Object.keys(profiles).filter(function (ab) {
      return ab !== state.user && !used[ab];
    });
    var sellers = teams.filter(function (ab) {
      var t = profiles[ab] && profiles[ab].type;
      return t === 'rebuild' || t === 'retool' || t === 'capHell';
    });
    if (!sellers.length) sellers = teams.slice();
    var buyers = teams.filter(function (ab) {
      var t = profiles[ab] && profiles[ab].type;
      return t === 'contender' || t === 'winNow' || t === 'retool';
    });
    if (!buyers.length) buyers = teams.slice();
    var pairs = [];
    sellers.forEach(function (s) {
      buyers.forEach(function (b) {
        if (s !== b) pairs.push({ seller: s, buyer: b });
      });
    });
    return pairs;
  }

  function aiFindTrade(state, profiles, rnd, used) {
    var pairs = aiTradePairPool(state, profiles, used);
    if (!pairs.length) return null;
    for (var i = pairs.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp;
    }
    var best = null;
    var tries = Math.min(42, pairs.length);
    for (var k = 0; k < tries; k++) {
      var pair = pairs[k];
      var cands = aiPairCandidates(state, pair.seller, pair.buyer, profiles, k < Math.ceil(tries / 2) ? 0.12 : 0.02);
      if (!cands.length) continue;
      var pick = cands[Math.floor(rnd() * Math.min(3, cands.length))];
      if (!best || pick.score > best.score) best = pick;
      if (best && best.score >= 1.03) break;
    }
    // 放宽需求门槛再扫一轮，避免某天完全没有成交。
    if (!best) {
      for (var m = tries; m < Math.min(pairs.length, tries + 80); m++) {
        var p2 = pairs[m];
        var c2 = aiPairCandidates(state, p2.seller, p2.buyer, profiles, 0);
        if (c2.length) { best = c2[0]; break; }
      }
    }
    return best;
  }

  function executeAITrade(state, cand) {
    if (!cand) return { ok: false, msg: '没有可执行的 AI 交易' };
    var seller = cand.seller, buyer = cand.buyer;
    if (!state.teams[seller] || !state.teams[buyer] || seller === state.user || buyer === state.user) {
      return { ok: false, msg: 'AI 交易球队无效' };
    }
    var s = cand.sellerPlayer, b = cand.buyerPlayer, pick = cand.pick;
    if (!s || s.t !== seller || !b || b.t !== buyer) return { ok: false, msg: '交易球员归属已变化' };
    if (rosterOf(seller).length < 12 || rosterOf(buyer).length < 12) return { ok: false, msg: '阵容人数不足' };
    if (pick) {
      var owner = cand.pickFrom === 'buyer' ? buyer : seller;
      if (pick.owner !== owner) return { ok: false, msg: '选秀权归属已变化' };
      if (!aiStepienOk(state, owner, pick)) return { ok: false, msg: '不符合 Stepien 规则' };
    }
    if (!state.assignments) buildAssignments(state);
    state.assignments[s.n] = buyer;
    state.assignments[b.n] = seller;
    state.trades = state.trades || [];
    state.trades.push({
      n: s.n, from: seller, to: buyer, season: state.season, day: state.day,
      salary: round2(contractSalary(state, s)), ai: true
    });
    state.trades.push({
      n: b.n, from: buyer, to: seller, season: state.season, day: state.day,
      salary: round2(contractSalary(state, b)), ai: true
    });
    var sellerGets = [assetLabel(state, b)];
    var buyerGets = [assetLabel(state, s)];
    if (pick) {
      var pickFrom = cand.pickFrom === 'buyer' ? buyer : seller;
      var pickTo = cand.pickFrom === 'buyer' ? seller : buyer;
      pick.owner = pickTo;
      state.trades.push({
        pick: pickKey(pick), from: pickFrom, to: pickTo,
        season: state.season, day: state.day, ai: true
      });
      if (pickFrom === buyer) sellerGets.push(assetLabel(state, pick));
      else buyerGets.push(assetLabel(state, pick));
    }
    // 已成交的球员不再留在原队的 AI 货架上。
    if (state.tradeBlock && state.tradeBlock.league) {
      [seller, buyer].forEach(function (ab) {
        var arr = state.tradeBlock.league[ab];
        if (Array.isArray(arr)) {
          state.tradeBlock.league[ab] = arr.filter(function (n) { return n !== s.n && n !== b.n; });
        }
      });
    }
    syncData(state);
    [s.n, b.n].forEach(function (n) {
      if (state.players && state.players[n]) state.players[n].t = state.assignments[n];
    });
    var sellerText = sellerGets.join('、');
    var buyerText = buyerGets.join('、');
    state.transactions = state.transactions || [];
    state.transactions.unshift({
      season: state.season, day: state.day, kind: 'ai', teams: [seller, buyer],
      other: buyer, give: sellerGets, get: buyerGets,
      summary: teamShort(state, seller) + ' 与 ' + teamShort(state, buyer) + ' 完成交易'
    });
    addNews(state, '交易', teamShort(state, seller) + ' 与 ' + teamShort(state, buyer) + ' 完成交易：' +
      teamShort(state, seller) + ' 送出 ' + buyerText + '，得到 ' + sellerText);
    state.lastLeagueTrade = state.day;
    return {
      ok: true, seller: seller, buyer: buyer, sellerPlayer: s.n, buyerPlayer: b.n,
      pick: pick ? pickKey(pick) : null, pickFrom: cand.pickFrom || '',
      msg: teamShort(state, seller) + ' ↔ ' + teamShort(state, buyer) + '：' + buyerText + ' / ' + sellerText,
      sellerRule: cand.sellerRule, buyerRule: cand.buyerRule
    };
  }

  function runLeagueAITrades(state, day) {
    if (!state || state.phase !== 'regular') return [];
    if (state.auto && state.auto.leagueTrade === false) return [];
    day = day == null ? state.day : day;
    if (day > AI_TRADE_DEADLINE_DAY) return [];
    if (day !== AI_TRADE_DEADLINE_DAY && day - (state.lastLeagueTradeCheck || 0) < AI_TRADE_INTERVAL) return [];
    var prevDay = state.day;
    state.day = day;
    state.lastLeagueTradeCheck = day;
    var deals = [];
    try {
      var rnd = aiTradeRng(state, day, 1);
      var profiles = aiLeagueProfiles(state);
      var used = {};
      var maxDeals = day === AI_TRADE_DEADLINE_DAY ? 2 : 1;
      var guard = 0;
      while (deals.length < maxDeals && guard < 5) {
        guard++;
        var cand = aiFindTrade(state, profiles, rnd, used);
        if (!cand) break;
        var r = executeAITrade(state, cand);
        if (!r.ok) break;
        used[cand.seller] = 1;
        used[cand.buyer] = 1;
        deals.push(r);
        profiles = aiLeagueProfiles(state);
      }
    } finally {
      state.day = prevDay;
    }
    return deals;
  }

  function processLeagueAITrades(state, targetDay) {
    if (!state || state.phase !== 'regular') return;
    targetDay = targetDay == null ? state.day : targetDay;
    if (state.auto && state.auto.leagueTrade === false) {
      // 关闭期间不积压：下次开启从当前进度之后重新计算。
      state.lastLeagueTradeCheck = Math.max(state.lastLeagueTradeCheck || 0, Math.min(targetDay, AI_TRADE_DEADLINE_DAY));
      return;
    }
    var d = (state.lastLeagueTradeCheck || 0) + AI_TRADE_INTERVAL;
    if (d < AI_TRADE_INTERVAL) d = AI_TRADE_INTERVAL;
    var guard = 0;
    while (d <= targetDay && d <= AI_TRADE_DEADLINE_DAY && guard++ < 40) {
      runLeagueAITrades(state, d);
      d += AI_TRADE_INTERVAL;
    }
    // 截止日单独开一次窗口，不受 10 天节拍限制。
    if (targetDay >= AI_TRADE_DEADLINE_DAY && (state.lastLeagueTradeCheck || 0) < AI_TRADE_DEADLINE_DAY) {
      runLeagueAITrades(state, AI_TRADE_DEADLINE_DAY);
    }
  }

  function expiringTradeExceptions(state) {
    state.tradeExceptions = (state.tradeExceptions || []).filter(function (x) { return x.expires >= state.season; });
    return state.tradeExceptions;
  }

  function addTradeException(state, amount) {
    amount = Math.round(amount * 10) / 10;
    if (amount <= 0) return;
    state.tradeExceptions = state.tradeExceptions || [];
    state.tradeExceptions.push({ amount: amount, expires: state.season + 1, created: state.day });
  }


  // 长期伤病：type 决定基础缺阵区间，严重程度与是否跨赛季在生成时锁定。
  var INJURY_TYPES = [
    { key: 'ankle', label: '脚踝扭伤', min: 1, max: 4, weight: 30, sev: '轻' },
    { key: 'hamstring', label: '腿筋拉伤', min: 3, max: 9, weight: 20, sev: '中' },
    { key: 'finger', label: '手指骨折', min: 5, max: 12, weight: 12, sev: '中' },
    { key: 'back', label: '背部痉挛', min: 4, max: 10, weight: 10, sev: '中' },
    { key: 'knee', label: '膝关节扭伤', min: 10, max: 22, weight: 8, sev: '重' },
    { key: 'stress', label: '应力性骨折', min: 20, max: 38, weight: 4, sev: '重' },
    { key: 'achilles', label: '跟腱撕裂', min: 40, max: 82, weight: 2, sev: '赛季报销' }
  ];

  function injuryTypeFor(rnd, source) {
    var pool = source === '训练' ? INJURY_TYPES.filter(function (t) { return t.key !== 'achilles' && t.key !== 'stress'; }) : INJURY_TYPES;
    var total = pool.reduce(function (s, t) { return s + t.weight; }, 0);
    var roll = rnd() * total;
    for (var i = 0; i < pool.length; i++) {
      roll -= pool[i].weight;
      if (roll <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function rollInjury(state, rnd, source) {
    var t = injuryTypeFor(rnd, source);
    var games = t.min + Math.floor(rnd() * (t.max - t.min + 1));
    if (source === '训练') games = Math.min(games, 14);
    var seasonEnding = t.key === 'achilles' || (state.day + games * 2 >= 170);
    var severity = seasonEnding ? '赛季报销' : games >= 10 ? '长期' : t.sev;
    // 以“天”为真实恢复单位；games 只是给界面看的队伍场次估算。
    var days = Math.max(1, Math.round(games * (1.8 + rnd() * 0.4)));
    return {
      key: t.key, label: t.label, games: games, severity: severity,
      seasonEnding: seasonEnding, source: source || '比赛',
      startDay: state.day, startSeason: state.season,
      days: days, daysLeft: days,
      returnDay: state.day + days
    };
  }

  function setInjury(state, p, detail, team) {
    state.injuries = state.injuries || {};
    state.injuryDetails = state.injuryDetails || {};
    if (state.injuryDay == null) state.injuryDay = state.day || 0;
    else if ((state.day || 0) > state.injuryDay) tickInjuries(state, state.day);
    detail = detail || {};
    detail.team = team || detail.team || state.user;
    detail.days = detail.days != null ? detail.days : Math.max(1, (detail.games || 1) * 2);
    detail.daysLeft = detail.daysLeft != null ? detail.daysLeft : detail.days;
    detail.games = Math.max(1, detail.games || Math.ceil(detail.daysLeft / 2));
    detail.returnDay = detail.returnDay || ((detail.startDay || state.day) + detail.daysLeft);
    state.injuries[p.n] = detail.games;
    state.injuryDetails[p.n] = detail;
    state.injuryHistory = state.injuryHistory || [];
    state.injuryHistory.unshift({
      n: p.n, day: state.day, season: state.season, games: detail.games,
      type: detail.source === '训练' ? '训练伤病' : '比赛伤病',
      label: detail.label, severity: detail.severity, source: detail.source,
      returnDay: detail.returnDay, seasonEnding: detail.seasonEnding, team: detail.team
    });
    if (state.injuryHistory.length > 80) state.injuryHistory.length = 80;
    addNews(state, '伤病', p.n + ' ' + detail.label + '，预计缺阵 ' + detail.games + ' 场 / ' + detail.daysLeft + ' 天' +
      (detail.seasonEnding ? '（赛季报销）' : detail.games >= 10 ? '（长期）' : ''));
  }

  function injuryRecoveryFactor(state, detail) {
    var med = state.facilities && state.facilities.medical ? state.facilities.medical : 1;
    var f = 1 + 0.035 * (med - 1);
    if (detail && detail.team !== state.user) f = 1.02; // AI 医疗组按联盟平均
    else f += staffEffects(state).recovery;
    var p = DATA.players.filter(function (x) { return x.n === (detail && detail.n); })[0];
    if (p && p.age >= 34) f *= 0.92;
    else if (p && p.age <= 24) f *= 1.05;
    return f;
  }

  function tickInjuries(state, day) {
    state.injuries = state.injuries || {};
    state.injuryDetails = state.injuryDetails || {};
    var d = day == null ? (state.day || 0) + 1 : +day;
    var last = state.injuryDay == null ? (state.day || 0) : state.injuryDay;
    if (d <= last) return [];
    var delta = d - last;
    state.injuryDay = d;
    var healed = [];
    Object.keys(state.injuryDetails).forEach(function (n) {
      var x = state.injuryDetails[n];
      if (!x) { delete state.injuries[n]; return; }
      x.n = n;
      x.daysLeft = x.daysLeft != null ? x.daysLeft : Math.max(1, (x.games || 1) * 2);
      x.daysLeft = Math.max(0, x.daysLeft - delta * injuryRecoveryFactor(state, x));
      if (x.daysLeft <= 0) {
        if ((x.games || 0) >= 5) healed.push((x.team || state.user) + ' ' + n);
        delete state.injuries[n];
        delete state.injuryDetails[n];
      } else {
        x.games = Math.max(1, Math.ceil(x.daysLeft / 2));
        state.injuries[n] = x.games;
      }
    });
    // 兼容旧档：只在 injuries 里、没有详情的记录
    Object.keys(state.injuries).forEach(function (n) {
      if (state.injuryDetails[n]) return;
      state.injuries[n] = Math.max(0, state.injuries[n] - delta);
      if (!state.injuries[n]) delete state.injuries[n];
    });
    if (healed.length) addNews(state, '伤病', healed.join('、') + ' 伤愈复出');
    return healed;
  }

  function maybeInjureTeam(state, team, game, chance) {
    state.injuries = state.injuries || {};
    var rnd = rngFrom((state.seed + state.n * 3571 + team.charCodeAt(0) * 131 + ((game && game.d) || state.day || 0)) >>> 0);
    var med = team === state.user && state.facilities && state.facilities.medical ? state.facilities.medical : 1;
    var pChance = chance != null ? chance : clamp(0.062 - 0.005 * (med - 1), 0.038, 0.07);
    if (team === state.user) pChance *= (1 - staffEffects(state).injury);
    var teamInj = Object.keys(state.injuryDetails || {}).filter(function (n) {
      return (state.injuryDetails[n].team || '') === team;
    }).length;
    if (teamInj >= 4) return null;
    if (rnd() > pChance) return null;
    var pool = rosterOf(team).filter(function (p) {
      return !state.injuries[p.n] && !(state.injuryDetails || {})[p.n];
    }).slice(0, 12);
    if (pool.length < 8) return null;
    var p = pool[Math.floor(rnd() * pool.length)];
    var detail = rollInjury(state, rnd, '比赛');
    detail.team = team;
    detail.startDay = (game && game.d) || state.day;
    detail.returnDay = detail.startDay + detail.days;
    setInjury(state, p, detail, team);
    return { n: p.n, team: team, games: detail.games, days: detail.daysLeft, label: detail.label, severity: detail.severity, seasonEnding: detail.seasonEnding };
  }

  function maybeInjure(state, game) {
    return maybeInjureTeam(state, state.user, game);
  }

  function injuryList(state, team) {
    state.injuries = state.injuries || {};
    state.injuryDetails = state.injuryDetails || {};
    var ab = team == null ? state.user : team;
    var all = ab === 'ALL';
    return Object.keys(state.injuryDetails).map(function (n) {
      var d = state.injuryDetails[n] || {};
      var owner = d.team == null ? state.user : d.team;
      if (!all && owner !== ab) return null;
      var p = rosterOf(owner).filter(function (x) { return x.n === n; })[0];
      return {
        n: n, o: p ? p.o : 0, games: state.injuries[n] || d.games || 1,
        label: d.label || '伤病', severity: d.severity || ((state.injuries[n] || 0) >= 10 ? '长期' : '短期'),
        startDay: d.startDay, returnDay: d.returnDay, source: d.source || '比赛',
        seasonEnding: !!d.seasonEnding, team: owner,
        days: d.days, daysLeft: Math.max(0, Math.round((d.daysLeft || 0) * 10) / 10),
        progress: d.days ? clamp(1 - (d.daysLeft || 0) / d.days, 0, 1) : 0
      };
    }).filter(Boolean).sort(function (a, b) {
      return (a.team === state.user ? -1 : 0) - (b.team === state.user ? -1 : 0) ||
        ((a.returnDay || 999) - (b.returnDay || 999));
    });
  }

  function makeGoals(state) {
    var ovr = teamOvr(state.user);
    var wins = clamp(Math.round(41 + (ovr - 82) * 1.6), 20, 62);
    var po = wins >= 56 ? '分区决赛' : wins >= 49 ? '分区半决赛' : wins >= 43 ? '首轮' : '打进季后赛';
    return { wins: wins, playoff: po };
  }

  var TACTIC_MAP = {
    pace: { fast: 0.94, normal: 1, slow: 1.06 },
    offense: {
      balanced: {},
      three: { three: 1.22, rim: 0.90, shot: -0.001 },
      inside: { rim: 1.20, three: 0.84, shot: 0.001 }
    },
    defense: {
      man: {},
      zone: { threeDef: -0.024, def: -0.008 },
      press: { steal: 0.018, foul: 1.12, def: -0.004 }
    },
    star: { high: 1.16, normal: 1, low: 0.86 }
  };

  function styleOf(state, abbr) {
    var isUser = abbr === state.user;
    var t = isUser ? state.tactics : (state.aiStyles && state.aiStyles[abbr]);
    t = t || {};
    var pace = TACTIC_MAP.pace[t.pace] || 1;
    var off = TACTIC_MAP.offense[t.offense] || {};
    var def = TACTIC_MAP.defense[t.defense] || {};
    var star = TACTIC_MAP.star[t.star] || 1;
    var st = {
      pace: pace, three: off.three || 1, rim: off.rim || 1, shot: off.shot || 0,
      def: def.def || 0, threeDef: def.threeDef || 0, steal: def.steal || 0,
      foul: def.foul || 1, star: star, fatigue: 1, rotation: t.rotation || 'auto'
    };
    if (isUser) {
      var fx = staffEffects(state);
      st.shot += fx.team * 0.05;
      st.def -= fx.team * 0.05;
      st.boost = fx.team;
      (state.training.buffs || []).forEach(function (b) {
        if (b.key === 'shot') st.shot += b.val;
        else if (b.key === 'def') st.def -= b.val;
        else if (b.key === 'fatigue') st.fatigue *= (1 - b.val);
        else if (b.key === 'ft') st.ft = (st.ft || 0) + b.val;
      });
      var med = state.facilities.medical;
      st.fatigue *= (1.08 - 0.03 * (med - 1));

      // 员工徽章
      var sb = (state.staff.badges && state.staff.badges.coach) || [];
      if (sb.indexOf('off') >= 0) st.shot += 0.004;
      if (sb.indexOf('def') >= 0) st.def -= 0.004;
      if (sb.indexOf('fit') >= 0) st.fatigue *= 0.97;
      if (sb.indexOf('analytics') >= 0) st.shot += 0.002;

      // 球员角色
      var roles = state.roles || {};
      var usage = null;
      Object.keys(roles).forEach(function (nm) {
        var m = ROLE_USAGE[roles[nm]];
        if (!m) return;
        usage = usage || {};
        usage[nm] = m;
      });
      if (usage) st.usage = usage;

      // 自定义轮换分钟
      if (st.rotation === 'custom' && state.minutes) st.minutes = state.minutes;

      // 周训练重点
      var focus = state.training && state.training.focus;
      if (focus === 'off') st.shot += 0.008;
      else if (focus === 'def') st.def -= 0.008;
      else if (focus === 'cond') st.fatigue *= 0.93;
      else if (focus === 'rec') st.fatigue *= 0.90;

      // 体系熟练度
      var system = state.training && state.training.system != null ? state.training.system : 50;
      st.shot += (system - 50) * 0.00012;
      st.def -= (system - 50) * 0.00010;

      // 团队发展方向
      var td = state.teamDevelopment || {};
      if (td.focus === 'offense') st.shot += 0.004;
      else if (td.focus === 'defense') st.def -= 0.004;
      else if (td.focus === 'young') st.fatigue *= 0.98;
    }
    // 伤停：按球队过滤，AI 与用户各自独立
    var inj = state.injuries || {};
    var out = Object.keys(inj).filter(function (n) {
      if (!(inj[n] > 0)) return false;
      var d = (state.injuryDetails || {})[n];
      if (d && d.team) return d.team === abbr;
      return rosterOf(abbr).some(function (p) { return p.n === n; });
    });
    if (out.length) st.out = out;
    var era = eraOf(state);
    st.pace *= (era.pace || 1);
    st.three *= (era.three || 1);
    st.foul *= (era.foul || 1);
    return st;
  }

  function devMods(state) {
    var out = null;
    var dev = state.training && state.training.dev;
    if (!dev) return null;
    Object.keys(dev).forEach(function (name) {
      var m = dev[name];
      if (!m) return;
      var team = null;
      DATA.players.forEach(function (p) { if (p.n === name) team = p.t; });
      if (team !== state.user) return;
      out = out || {};
      out[name] = m;
    });
    return out;
  }

  function simEngine(state, h, a, opts) {
    opts = opts || {};
    var hs = styleOf(state, h), as = styleOf(state, a);
    // 对位安排：用户指定防守人主防对手头号球员
    var userIsHome = state.user === h, userIsAway = state.user === a;
    if (userIsHome || userIsAway) {
      var opp = userIsHome ? a : h;
      var oppStyle = userIsHome ? as : hs;
      var userStyle = userIsHome ? hs : as;
      var defName = (state.matchups || {})[opp];
      if (defName) {
        var defP = rosterOf(state.user).filter(function (p) { return p.n === defName; })[0];
        var starP = rosterOf(opp).slice().sort(function (x, y) { return y.o - x.o; })[0];
        if (defP && starP) {
          var gap = (defP.a.pdf || defP.a.idf || 70) - starP.o;
          var effect = gap >= 0 ? 0.86 : gap > -12 ? 0.94 : 1.04;
          oppStyle.star *= effect;
          oppStyle.shot += gap >= 0 ? 0.002 : -0.002;
          userStyle.def -= gap >= 0 ? 0.002 : -0.002;
        }
      }
      // 条件执教：赛前按对手/主客场/休息天数/伤员数触发
      (state.conditionRules || []).forEach(function (r) {
        if (!conditionMatches(state, r, opp, userIsHome)) return;
        var act = CONDITION_ACTIONS[r.action];
        if (act) act.apply(userStyle);
      });
    }
    // 比赛计划：只影响用户下一场的对手
    var plan = state.plan;
    if (plan && plan.opp && plan.focus && plan.focus !== 'none') {
      var apply = function (s) {
        if (plan.focus === 'star') { s.star *= 0.86; s.shot += 0.004; }
        else if (plan.focus === 'paint') { s.rim *= 0.88; s.three *= 1.10; }
        else if (plan.focus === 'shooter') { s.three *= 0.88; s.rim *= 1.06; }
      };
      if (state.user === h && plan.opp === a) apply(as);
      else if (state.user === a && plan.opp === h) apply(hs);
    }
    opts.style = { home: hs, away: as };
    opts.playerMods = devMods(state);
    return E.simGame(h, a, opts);
  }

  /* 财务 / 满意度 */
  function moneyTick(state, game) {
    var ut = state.teams[state.user];
    var wl = ut.w + ut.l;
    var wp = wl ? ut.w / wl : 0.5;
    var isHome = game.h === state.user;
    var arena = state.facilities.arena;
    // 经营金额按时代货币尺度缩放：工资帽 12.5M 的 1991 年不可能有一场 115 万美元的门票收入
    var ms = (eraOf(state).cap || 180) / 180;
    // 门票/商品/运营这些面向球迷与场馆的现金流按平方根尺度（真实票价涨幅远慢于工资帽），
    // 这样单场门票与 office-model 的 seasonFinance 口径保持一致（1991 约 0.3M/场）
    var ps = Math.sqrt(ms);
    var gate = 1.15 * ps * (1 + 0.12 * (arena - 1)) * (0.82 + 0.36 * wp);
    // 票价：以本时代默认票价（85×√ms）为基准，超过基准 10% 后上座率下降
    var baseTicket = Math.max(1, 85 * Math.sqrt(ms));
    var ticket = (state.office && state.office.pricing && state.office.pricing.ticket) || Math.round(baseTicket);
    var priceFactor = 1 + (ticket - baseTicket) / baseTicket * 0.4;
    var demand = clamp(1 - Math.max(0, ticket - baseTicket * 1.1) / baseTicket * 0.9, 0.55, 1.08);
    gate *= priceFactor * demand;
    var fx = staffEffects(state);
    var income = isHome ? gate * (1 + fx.revenue) : 0.32 * ps;
    var jersey = isHome ? (0.16 + wp * 0.22) * ps * (1 + (state.office.upgrades.analytics || 0) * 0.04) * (1 + fx.revenue) : 0.05 * ps;
    var cost = (0.62 + 0.02 * (state.facilities.training + state.facilities.medical + state.facilities.scouting - 3)) * ps;
    var staffCost = 0;
    Object.keys((state.staff && state.staff.contracts) || {}).forEach(function (k) { staffCost += state.staff.contracts[k].salary || 0; });
    cost += staffCost / 82;
    state.money = Math.round((state.money + income + jersey - cost) * 100) / 100;
    if (state.office) {
      state.office.revenue = state.office.revenue || { tickets: 0, jerseys: 0, total: 0 };
      state.office.revenue.tickets = Math.round((state.office.revenue.tickets + (isHome ? gate : 0)) * 100) / 100;
      state.office.revenue.jerseys = Math.round((state.office.revenue.jerseys + jersey) * 100) / 100;
      state.office.revenue.total = Math.round((state.office.revenue.total + income + jersey - cost) * 100) / 100;
    }
  }

  /* 行政办公室：任务 / 票价 / 升级 */
  var OFFICE_TASK_TYPES = {
    wins: { label: '赢下比赛', unit: '胜' },
    revenue: { label: '经营收入', unit: 'M' },
    scout: { label: '完成球探报告', unit: '份' },
    train: { label: '完成球员特训', unit: '次' },
    trade: { label: '完成交易', unit: '笔' }
  };

  function buildCombine(state) {
    var list = ((state.draftPreview && state.draftPreview.prospects) || []).slice(0, 40);
    return list.map(function (p) {
      return { n: p.n, p: p.p, h: p.h, wt: p.wt, ws: p.ws, o: p.o, pot: p.pot, from: p.from, rank: p.rank };
    });
  }

  function computeRivals(state) {
    state.rivals = state.rivals || {};
    var myDiv = DIV[state.user];
    Object.keys(state.teams).forEach(function (ab) {
      if (ab === state.user) return;
      var t = state.teams[ab], sameDiv = DIV[ab] === myDiv, sameConf = t.conf === state.teams[state.user].conf;
      var level = sameDiv ? 3 : sameConf ? 1 : 0;
      var hist = (state.history || []).filter(function (h) { return h.champion === ab; }).length;
      if (hist >= 2) level += 1;
      state.rivals[ab] = { level: level, label: level >= 4 ? '死敌' : level >= 3 ? '分区死敌' : level >= 1 ? '同区对手' : '普通对手' };
    });
    return state.rivals;
  }


  function officeMetric(state, type) {
    if (type === 'wins') return state.teams[state.user].w;
    if (type === 'revenue') return (state.office.revenue && state.office.revenue.total) || 0;
    if (type === 'scout') return Object.keys(state.scout.progress || {}).filter(function (n) { return state.scout.progress[n] >= 2; }).length;
    if (type === 'train') return (state.training.log || []).length;
    if (type === 'trade') return (state.trades || []).length;
    return 0;
  }

  function ensureOfficeTasks(state) {
    state.office = state.office || {};
    state.office.tasks = state.office.tasks || [];
    if (state.office.tasks.filter(function (t) { return !t.done && !t.failed; }).length >= 2) return state.office.tasks;
    var rnd = rngFrom((state.seed + state.day * 31 + state.season * 7) >>> 0);
    var types = ['wins', 'revenue', 'scout', 'train', 'trade'];
    var tms = (eraOf(state).cap || 180) / 180;
    for (var i = 0; i < 3; i++) {
      var type = types[Math.floor(rnd() * types.length)];
      var need = type === 'wins' ? 3 + Math.floor(rnd() * 3)
        : type === 'revenue' ? Math.max(0.3, Math.round((3 + rnd() * 4) * tms * 10) / 10)
        : type === 'scout' ? 2 + Math.floor(rnd() * 3)
        : type === 'train' ? 2 + Math.floor(rnd() * 3)
        : 1;
      state.office.tasks.push({
        id: 't' + state.season + '_' + state.day + '_' + i,
        type: type, need: need, baseline: officeMetric(state, type),
        due: state.day + 6 + Math.floor(rnd() * 8),
        reward: { money: Math.max(0.1, Math.round((1 + rnd() * 3) * tms * 10) / 10), approval: 1 + Math.floor(rnd() * 3), trust: 1 + Math.floor(rnd() * 2) },
        done: false, failed: false
      });
    }
    return state.office.tasks;
  }

  function officeTaskProgress(state, task) {
    return Math.max(0, Math.round((officeMetric(state, task.type) - task.baseline) * 10) / 10);
  }

  function completeOfficeTask(state, id) {
    ensureOfficeTasks(state);
    var t = state.office.tasks.filter(function (x) { return x.id === id; })[0];
    if (!t || t.done || t.failed) return { ok: false, msg: '任务不存在或已结束' };
    var prog = officeTaskProgress(state, t);
    if (prog < t.need) return { ok: false, msg: '尚未达标（' + prog + '/' + t.need + ' ' + OFFICE_TASK_TYPES[t.type].unit + '）' };
    t.done = true;
    state.money = Math.round((state.money + t.reward.money) * 100) / 100;
    state.approval = clamp(state.approval + t.reward.approval, 5, 99);
    if (state.trust) state.trust.owner = clamp(state.trust.owner + t.reward.trust, 0, 100);
    state.office.history.unshift({ season: state.season, day: state.day, txt: '完成任务：' + OFFICE_TASK_TYPES[t.type].label + ' ' + t.need + OFFICE_TASK_TYPES[t.type].unit });
    addNews(state, '球队', '行政任务完成：' + OFFICE_TASK_TYPES[t.type].label + '，老板追加 ' + t.reward.money + 'M 预算');
    return { ok: true, msg: '任务完成，获得 ' + t.reward.money + 'M 预算与老板信任' };
  }

  function failExpiredOfficeTasks(state) {
    ensureOfficeTasks(state);
    state.office.tasks.forEach(function (t) {
      if (t.done || t.failed || t.due > state.day) return;
      if (officeTaskProgress(state, t) >= t.need) return;
      t.failed = true;
      state.approval = clamp(state.approval - 1, 5, 99);
      state.office.history.unshift({ season: state.season, day: state.day, txt: '任务超期：' + OFFICE_TASK_TYPES[t.type].label });
    });
  }

  function setTicketPrice(state, price) {
    var ps = Math.sqrt((eraOf(state).cap || 180) / 180);
    var lo = Math.max(1, Math.round(20 * ps)), hi = Math.max(lo + 10, Math.round(150 * ps));
    var base = Math.round(85 * ps);
    var p = clamp(Math.round(+price || base), lo, hi);
    state.office.pricing.ticket = p;
    return { ok: true, msg: '票价设为 ' + p + '（本时代基准 ' + base + '）' };
  }

  function upgradeOffice(state, key) {
    var meta = {
      scouting: { label: '球探升级', cost: 4, max: 5, effect: '每周考察点 +1' },
      training: { label: '训练升级', cost: 4, max: 5, effect: '训练点 +1 / 周' },
      negotiation: { label: '谈判升级', cost: 3, max: 5, effect: '自由市场要价 -2%' },
      analytics: { label: '数据升级', cost: 3, max: 5, effect: '主场商品收入 +4%' }
    }[key];
    if (!meta) return { ok: false, msg: '升级项无效' };
    var cur = (state.office.upgrades[key] || 0);
    if (cur >= meta.max) return { ok: false, msg: '已满级' };
    var cost = Math.round(meta.cost * ((eraOf(state).cap || 180) / 180) * 10) / 10;
    if (state.money < cost) return { ok: false, msg: '资金不足（需要 ' + cost + 'M）' };
    state.money = Math.round((state.money - cost) * 100) / 100;
    state.office.upgrades[key] = cur + 1;
    addNews(state, '球队', meta.label + ' 完成，等级 ' + (cur + 1));
    return { ok: true, msg: meta.label + ' 升到 ' + (cur + 1) + ' 级：' + meta.effect };
  }

  function officeSummary(state) {
    var rev = state.office.revenue || { tickets: 0, jerseys: 0, total: 0 };
    var payroll = payrollOf(state, state.user);
    var staffCost = 0;
    Object.keys(state.staff.contracts || {}).forEach(function (k) { staffCost += state.staff.contracts[k].salary || 0; });
    return {
      ticket: state.office.pricing.ticket, revenue: rev, payroll: payroll,
      staffCost: Math.round(staffCost * 10) / 10, money: state.money,
      profit: Math.round((rev.total - payroll / 82 * (state.teams[state.user].w + state.teams[state.user].l)) * 10) / 10
    };
  }


  function approvalTick(state, game) {
    var ut = state.teams[state.user];
    var win = (game.h === state.user ? game.hs > game.as : game.as > game.hs);
    state.approval = clamp(state.approval + (win ? 0.35 : -0.4), 5, 99);
    var gp = ut.w + ut.l;
    if (gp > 0 && gp % 10 === 0) {
      var paceWins = state.goals.wins * gp / 82;
      if (ut.w < paceWins - 3) state.approval = clamp(state.approval - 2, 5, 99);
      else if (ut.w > paceWins + 2) state.approval = clamp(state.approval + 1.5, 5, 99);
    }
  }

  function addNews(state, cat, txt) {
    state.news = state.news || [];
    state.news.unshift({ d: state.day, s: state.season, cat: cat, txt: txt });
    if (state.news.length > 260) state.news.length = 260;
  }

  // 流言板模板：{p} 球员、{t} 主队、{t2} 另一球队；口吻参考社区流言板（消息人士/队记/美媒/记者）。
  var RUMOR_TEMPLATES = [
    // 交易询价
    '消息人士：{t} 已经开始听取其他球队对 {p} 的报价，围绕这名球员的交易讨论正在升温。',
    '多支季后赛球队向 {p} 的经纪团队询价，但 {t} 目前倾向于继续留下他。',
    '{t2} 被曝对 {t} 的 {p} 有意，双方私下已有过初步接触。',
    '据队记报道，{t} 愿意用 {p} 作为筹码，换取一名更适配体系的后场球员。',
    '联盟内部传言，{p} 的合同结构让他成为多队选秀权打包方案中的主要筹码。',
    '有消息称 {t} 正在探索通过交易补强内线，{p} 是他们内部讨论过的目标之一。',
    '经纪人放出风声：{p} 对目前在 {t} 的角色感到不满，休赛期动向值得关注。',
    '{t2} 与 {t} 就涉及 {p} 的一笔交易进行过电话沟通，但尚未深入实质。',
    '美媒分析，{p} 在交易市场上的吸引力被低估，至少有四支球队对他表现出兴趣。',
    '不愿具名的消息源透露，{t} 考虑送走 {p} 以腾挪薪资空间，为后续引援留出余地。',
    '流言称 {p} 与队内年轻核心的地位出现微妙竞争，球队或将在赛季中期做出取舍。',
    '{t2} 一直在观察 {p} 的使用情况，若 {t} 提高要价，他们可能转向其他目标。',
    // 续约 / 合同
    '据报道，{t} 计划在休赛期与 {p} 谈续约，双方对合同年限存在一定分歧。',
    '消息人士：{p} 希望拿到一份长期顶薪待遇，{t} 内部对是否满足这份报价持保留意见。',
    '{p} 的资质报价窗口临近，{t} 尚未决定是否匹配其他球队开出的条件。',
    '经纪人暗示 {p} 对现有合同的性价比不满，认为自己的表现配得上更高一档的薪水。',
    '美媒推测 {t} 可能在赛季结束后与 {p} 提前续约，避免他在明年进入自由市场。',
    '流言：{p} 的合同即将到期，他在多支重建球队的引援清单上排名靠前。',
    '有消息称 {t} 对 {p} 的长期规划并不明确，续约谈判可能拖到自由市场开启之后。',
    '记者透露，{p} 愿意为争冠球队适当降薪，但前提是拿到明确的角色定位。',
    // 更衣室 / 帅位 / 体系
    '消息人士：{t} 更衣室内部出现不满情绪，部分球员对近期战术安排表达了质疑。',
    '队记透露，{t} 主帅的帅位已经受到管理层关注，若战绩持续下滑可能面临调整。',
    '据报道，{t} 内部对 {p} 的出场时间分配存在分歧，教练组与球员之间有过沟通。',
    '美媒讨论：{t} 的首发阵容近期成为累赘，管理层被要求重新考虑轮转思路。',
    '流言称 {p} 与教练组在训练理念上不合，两人在队内地位问题上产生摩擦。',
    '消息源表示，{t} 球队化学反应出现波动，老将与年轻球员之间尚未找到平衡点。',
    '有记者观察到 {p} 近期在场上情绪偏急躁，赛后采访中对球队局势的表态耐人寻味。',
    '队记：{t} 担心队内老将的存在会挤压年轻核心的成长空间，阵容结构需要重新评估。',
    '美媒分析，围绕 {p} 的球权分配矛盾正在影响 {t} 的进攻流畅度。',
    '流言：{t} 管理层已经联系过外部教练人选，为可能的帅位变动做准备。',
    // 球员状态 / 伤病 / 成长
    '消息人士：{p} 的身体状态正在逐步恢复，复出时间表比预期提前了一些。',
    '美媒注意到 {p} 近期末节表现下滑，球队和球迷对他的关键时刻发挥感到担忧。',
    '据队记，{p} 正在加练投射，希望在赛季后半程提升自己在 {t} 的效率产出。',
    '流言称 {p} 的训练态度得到教练组肯定，有望在轮转中获得更多表现机会。',
    '有消息表示，{p} 与球队医疗组保持密切沟通，伤势恢复情况将决定他能否赶上关键阶段。',
    '美媒复盘：{p} 最近一段时间在攻防两端都在调整定位，数据波动属于成长阵痛。',
    '记者透露，{p} 对自己在 {t} 的角色定位有过沟通，希望承担更多关键回合。',
    '消息人士：{p} 在休赛期加强了体能储备，新赛季开局状态比往年更为出色。',
    '流言称 {t} 内部正在评估 {p} 的长期定位，是作为核心培养还是交易资产看待。',
    '美媒讨论 {p} 是否已经跻身联盟同位置前列，部分观点认为他仍被低估。',
    // 排名 / 战绩 / 策略 / 场下
    '美媒预测：{t} 接下来的赛程偏软，这段时间是他们冲击排名的关键窗口。',
    '消息人士：{t} 内部对本赛季目标存在讨论，是继续冲刺季后赛还是着眼未来选秀顺位。',
    '流言：{t} 对一名在 {t2} 表现平平的球员产生兴趣，希望以低廉代价补强深度。',
    '队记透露，{t} 管理层正在囤积未来选秀权，为下一阶段的阵容重建做准备。',
    '据报道，{p} 在个人社交媒体上的动态引发球迷猜测，他与球队的关系成为讨论话题。',
    '美媒分析，{t} 的攻防体系进入调整期，主教练可能在剩余赛季改变战术重心。',
    '消息源表示，{t} 已经把目光投向自由市场中与 {p} 同位置类型的球员，提前做好预案。',
    '流言称 {t} 老板对近期战绩并不满意，向管理层施加了明确的成绩压力。',
    '记者：{p} 赛后采访时谈及球队现状，留下了一些值得玩味的发言，被媒体反复解读。',
    '美媒盘点：{t} 休赛期的补强思路围绕 {p} 展开，能否留住这名球员将决定下赛季的上限。',
    // 奖项 / 荣誉 / 里程碑 / 焦点对位
    '美媒更新本赛季 MVP 讨论，{p} 的表现把他推进了竞争者行列，{t} 的战绩是他最大的砝码。',
    '队记统计，{p} 正在冲击队史单赛季得分纪录，后半程球队还会继续向他倾斜出手权。',
    '联盟内部讨论，{p} 有机会角逐年度最佳防守球员，他在 {t} 内线的护框数据排在联盟前列。',
    '美媒分析，{p} 的新秀赛季数据足够亮眼，目前在最佳新秀的讨论中处于第一梯队。',
    '消息人士透露，{t} 把 {p} 视作最佳阵容候选人，希望他在关键战中延续近期的高效产出。',
    '{p} 距离生涯一万分里程碑仅差寥寥数场，{t} 的队友与媒体都在期待这一数据节点到来。',
    '美媒盘点本赛季得分王之争，{p} 的场均得分稳居前列，但出场稳定性仍是变数。',
    '记者观察，{p} 正在竞争年度最快进步球员，相比上赛季他的效率与球权都有明显提升。',
    '队记透露，{t} 几位核心入选全明星的呼声很高，最终名额取决于投票窗口前的排名走势。',
    '美媒复盘，{p} 本季在关键球回合的命中率排名联盟前列，是 {t} 末节最信赖的选项。',
    '消息源表示，{p} 有望打破队史单赛季三分球命中数纪录，剩余赛程球队会为他创造出手空间。',
    '联盟奖项预测中，{t} 的主帅凭借球队超预期战绩，进入了年度最佳教练的候选讨论。',
    '{p} 与 {t2} 的当家中锋将在本场焦点战正面交锋，媒体赛前把两人的对位视为最大看点。',
    '美媒列出本赛季黑马球队，{t} 的战绩超出外界预期，{p} 的成长是主要原因之一。',
    '记者统计，{p} 已连续多场送出两双数据，延续着个人生涯最好的一段输出表现。'
  ];

  function fillRumor(state, tpl, rnd, opts) {
    opts = opts || {};
    var teams = Object.keys(state.teams);
    var t = opts.team || teams[Math.floor(rnd() * teams.length)];
    var t2 = opts.team2 || teams[Math.floor(rnd() * teams.length)];
    if (t2 === t) t2 = teams[(teams.indexOf(t) + 1) % teams.length];
    var players = allActivePlayers(state);
    var p = opts.player || players[Math.floor(rnd() * players.length)];
    var pn = (p && p.n) ? p.n : (p || teamName(state, t));
    return tpl
      .replace(/\{t2\}/g, teamName(state, t2))
      .replace(/\{t\}/g, teamName(state, t))
      .replace(/\{p\}/g, pn);
  }

  // 流言统一冷却：事件触发的流言（连败 / 高分询价）同样遵守最小间隔，避免同日或连日刷屏。
  function rumorCooldownOk(state, minGap) {
    return state._rumorDay == null || state.day - state._rumorDay >= (minGap || 5);
  }
  function markRumor(state) { state._rumorDay = state.day; }

  function maybeRumor(state, day) {
    if (!state || !state.teams) return;
    if (state.phase && state.phase !== 'regular') return;
    // 5–7 天一条：记录上次流言日与下一条间隔；跨赛季 day 回绕时重新计时。
    if (state._rumorDay == null || day < state._rumorDay) {
      var r0 = aiTradeRng(state, day, 905);
      state._rumorDay = day;
      state._rumorGap = 5 + Math.floor(r0() * 3); // 5 / 6 / 7 天
      return;
    }
    if (day - state._rumorDay < state._rumorGap) return;
    var rnd = aiTradeRng(state, day, 902 + ((state.news ? state.news.length : 0) % 1000));
    var tpl = RUMOR_TEMPLATES[Math.floor(rnd() * RUMOR_TEMPLATES.length)];
    addNews(state, '流言', fillRumor(state, tpl, rnd));
    state._rumorDay = day;
    state._rumorGap = 5 + Math.floor(rnd() * 3);
  }

  function maybeNews(state, game, res) {
    var all = res.box.home.map(function (r) { return Object.assign({}, r, { _t: game.h }); })
      .concat(res.box.away.map(function (r) { return Object.assign({}, r, { _t: game.a }); }));
    all.forEach(function (r) {
      if (r.pts >= 50) addNews(state, '联盟', r.n + ' 砍下 ' + r.pts + ' 分，' + game.a + ' @ ' + game.h);
      else if (r.pts >= 40 && r.ast >= 10) addNews(state, '联盟', r.n + ' 得到 ' + r.pts + ' 分 ' + r.ast + ' 助攻');
      if (r.pts >= 15 && r.reb >= 10 && r.ast >= 10) addNews(state, '联盟', r.n + ' 打出三双：' + r.pts + ' 分 ' + r.reb + ' 板 ' + r.ast + ' 助');
    });
    [game.h, game.a].forEach(function (ab) {
      var t = state.teams[ab];
      if (t.streak === 7) addNews(state, '联盟', teamName(state, ab) + ' 豪取 7 连胜');
      if (t.streak === -7) addNews(state, '联盟', teamName(state, ab) + ' 遭遇 7 连败');
      if (t.streak === -5 && rumorCooldownOk(state, 5)) {
        var rndCoat = aiTradeRng(state, state.day, 903 + ((state.news ? state.news.length : 0) % 1000));
        var coatPool = RUMOR_TEMPLATES.slice(20, 30); // 更衣室 / 帅位 / 体系类
        var coatTpl = coatPool[Math.floor(rndCoat() * coatPool.length)];
        addNews(state, '流言', fillRumor(state, coatTpl, rndCoat, { team: ab }));
        markRumor(state);
      }
    });
    var best = all.slice().sort(function (a, b) { return b.pts - a.pts; })[0];
    if (best && best.pts >= 45 && (game.h === state.user || game.a === state.user) && rumorCooldownOk(state, 5)) {
      var rndBid = aiTradeRng(state, state.day, 904);
      addNews(state, '流言', fillRumor(state, RUMOR_TEMPLATES[1], rndBid, { player: best, team: best._t || game.h }));
      markRumor(state);
    }
  }

  function grantWeekly(state, newDay) {
    var w = Math.floor(newDay / 7);
    if (state.lastGrantWeek == null) state.lastGrantWeek = Math.floor(state.day / 7);
    if (w <= state.lastGrantWeek) return;
    var weeks = w - state.lastGrantWeek;
    state.lastGrantWeek = w;
    var tp = (2 + Math.floor((state.facilities.training - 1) / 2)) * weeks;
    var sp = (2 + Math.floor((state.facilities.scouting - 1) / 2)) * weeks;
    var sd = state.staff && (state.staff.chiefScout || (state.staff.assist && state.staff.assist.scout));
    if (sd && sd.rating >= 80) sp += weeks;
    state.training.points = Math.min(20, state.training.points + tp);
    state.scout.points = Math.min(9, state.scout.points + sp);
  }

  var DRILLS = {
    off: { label: '进攻特训', cost: 3, games: 6, val: 0.022, key: 'shot', desc: '接下来 6 场全队命中率 +2.2%' },
    def: { label: '防守特训', cost: 3, games: 6, val: 0.020, key: 'def', desc: '接下来 6 场对手命中率 -2.0%' },
    cond: { label: '体能特训', cost: 2, games: 6, val: 0.15, key: 'fatigue', desc: '接下来 6 场体力衰减 -15%' },
    ft: { label: '罚球特训', cost: 2, games: 6, val: 0.03, key: 'ft', desc: '接下来 6 场罚球命中率 +3%' }
  };

  function buyDrill(state, key) {
    var d = DRILLS[key];
    if (!d) return { ok: false, msg: '没有这个训练项目' };
    if (state.training.points < d.cost) return { ok: false, msg: '训练点不足' };
    state.training.points -= d.cost;
    state.training.buffs.push({ key: d.key, games: d.games, val: d.val, label: d.label });
    state.training.system = clamp((state.training.system || 50) + 2, 0, 100);
    state.training.log.unshift({ d: state.day, txt: '全队' + d.label + '（' + d.games + ' 场）' });
    addNews(state, '球队', teamName(state, state.user) + ' 安排了' + d.label);
    return { ok: true, msg: d.label + '已生效' };
  }

  var TRAIN_GROUPS = {
    shoot: { label: '投篮', attrs: ['tp', 'mid', 'lay', 'ft'] },
    play: { label: '组织', attrs: ['bhd', 'pas', 'pvs', 'piq'] },
    def: { label: '防守', attrs: ['stl', 'blk', 'idf', 'pdf'] },
    body: { label: '身体', attrs: ['spd', 'str', 'sta', 'agi'] }
  };

  var TRAIN_INTENSITY = {
    light: { label: '轻负荷', gain: 1, maxGain: 2, risk: 0, fatigue: 0 },
    normal: { label: '常规', gain: 1, maxGain: 2, risk: 2, fatigue: 0.02 },
    heavy: { label: '高强度', gain: 2, maxGain: 3, risk: 7, fatigue: 0.07 }
  };

  function trainPlayer(state, name, group, intensity) {
    var g = TRAIN_GROUPS[group];
    if (!g) return { ok: false, msg: '训练方向无效' };
    var inten = TRAIN_INTENSITY[intensity] || TRAIN_INTENSITY.normal;
    var p = null;
    DATA.players.forEach(function (x) { if (x.n === name) p = x; });
    if (!p || p.t !== state.user) return { ok: false, msg: '只能训练自己队的球员' };
    if (state.injuries && state.injuries[name] > 0) return { ok: false, msg: name + ' 正在伤停，不能特训' };
    if (state.training.points < 2) return { ok: false, msg: '训练点不足（需要 2 点）' };
    state.training.points -= 2;
    var dev = state.training.dev[name] || {};
    var gained = [];
    var mentor = state.training.mentor && state.training.mentor[name];
    var maxGain = inten.maxGain + (mentor ? 1 : 0);
    for (var i = 0; i < g.attrs.length && gained.length < maxGain; i++) {
      var k = g.attrs[(i + state.n) % g.attrs.length];
      if ((dev[k] || 0) >= 5) continue;
      dev[k] = (dev[k] || 0) + inten.gain;
      gained.push(k);
    }
    if (!gained.length) return { ok: false, msg: '这个方向的属性已经练到上限' };
    state.training.dev[name] = dev;
    // 特训属性提升后按加权模型同步更新总评，避免“属性涨了、总评不动”。
    var ovrDelta = 0;
    if (gained.length) {
      var ovrChanges = {};
      gained.forEach(function (k) { ovrChanges[k] = { delta: inten.gain }; });
      ovrDelta = ratingDeltaOfChanges(p, ovrChanges, p.o, null).delta;
      if (ovrDelta) p.o = clamp((Number(p.o) || 70) + ovrDelta, 25, 99);
    }
    var trainGain = gained.length * inten.gain;
    state.training.seasonDev = state.training.seasonDev || {};
    state.training.seasonDev[name] = (state.training.seasonDev[name] || 0) + trainGain;
    state.training.load = state.training.load || {};
    state.training.load[name] = { intensity: intensity || 'normal', day: state.day, risk: inten.risk };
    state.training.system = clamp((state.training.system || 50) + (intensity === 'heavy' ? 1 : 0), 0, 100);
    state.training.log.unshift({ d: state.day, n: name, group: group, gain: trainGain, txt: name + ' ' + g.label + '特训 +' + inten.gain + '（' + inten.label + '，' + gained.join('/') + '）' });
    // 高强度训练有伤病风险；轻负荷为 0
    if (inten.risk > 0) {
      var rnd = rngFrom((state.seed + nameHash(name) * 131 + state.day * 17) >>> 0);
      if (rnd() * 100 < inten.risk) {
        var detail = rollInjury(state, rnd, '训练');
        setInjury(state, { n: name }, detail);
      }
    }
    return { ok: true, msg: name + ' 提升了 ' + gained.join('、') + '（' + inten.label + '）' + (ovrDelta > 0 ? '，总评 +' + ovrDelta : ''), risk: inten.risk, ovrDelta: ovrDelta };
  }

  function setMentor(state, young, veteran) {
    state.training.mentor = state.training.mentor || {};
    if (!young || !veteran) { if (young) delete state.training.mentor[young]; return { ok: true, msg: '已取消导师' }; }
    var rs = rosterOf(state.user);
    var y = rs.filter(function (p) { return p.n === young; })[0];
    var v = rs.filter(function (p) { return p.n === veteran; })[0];
    if (!y || !v) return { ok: false, msg: '导师和学员都必须在本队' };
    if (young === veteran) return { ok: false, msg: '不能自己指导自己' };
    if ((v.age || 25) < 29 && v.o < 84) return { ok: false, msg: '导师需要 29 岁以上或评分 84+' };
    state.training.mentor[young] = veteran;
    return { ok: true, msg: v.n + ' 成为 ' + y.n + ' 的导师，特训额外 +1 项属性' };
  }
  function scoutLevelOf(state, name) {
    state.scout.progress = state.scout.progress || {};
    return state.scout.progress[name] || 0;
  }

  function scoutPlayer(state, name) {
    var lvl = scoutLevelOf(state, name);
    if (lvl >= 3) return { ok: false, msg: '已经拿到完整球探报告' };
    if (state.scout.points < 1) return { ok: false, msg: '考察次数不足' };
    state.scout.points -= 1;
    state.scout.progress[name] = lvl + 1;
    if (lvl + 1 >= 1) {
      state.scout.seen[name] = true;
      if (state.scout.watch.indexOf(name) < 0) state.scout.watch.unshift(name);
    }
    var p = DATA.players.filter(function (x) { return x.n === name; })[0];
    var label = lvl + 1 >= 3 ? '完整报告' : lvl + 1 === 2 ? '属性报告' : '基础资料';
    addNews(state, '球队', '球探更新 ' + name + '：' + label + '（' + (lvl + 1) + '/3）');
    return { ok: true, msg: '完成 ' + name + ' 的' + label + '（' + (lvl + 1) + '/3）', level: lvl + 1, p: p };
  }

  function hireCoach(state, coach) {
    if (state.money < coach.salary) return { ok: false, msg: '资金不足，签不下这份合同' };
    state.money = Math.round((state.money - coach.salary) * 10) / 10;
    state.staff.coach = { name: coach.name, off: coach.off, def: coach.def, dev: coach.dev, salary: coach.salary };
    state.staff.contracts = state.staff.contracts || {};
    state.staff.contracts.coach = { salary: coach.salary, years: 3 };
    state.staff.badges = state.staff.badges || {};
    state.staff.badges.coach = makeStaffBadges(rngFrom((state.seed + state.n * 71 + state.day) >>> 0), 2);
    state.market = newMarket(state.seed + state.n * 37 + state.day);
    addNews(state, '球队', teamName(state, state.user) + ' 聘请 ' + coach.name + ' 出任主教练');
    return { ok: true, msg: '已聘请 ' + coach.name };
  }

  function newMarket(seed) {
    var rnd = rngFrom(seed >>> 0);
    var out = [];
    for (var i = 0; i < 3; i++) out.push(makeCoach(rnd, 60, 95));
    return out;
  }

  var ROLE_LABEL = { off: '进攻助教', def: '防守助教', fit: '体能教练', scout: '球探主管', assistantGM: '总经理助理', cfo: '首席财务官' };
  function makeExecutiveStaff(rnd, role) {
    var v = 66 + Math.floor(rnd() * 24);
    return {
      role: role,
      name: FIRST[Math.floor(rnd() * FIRST.length)] + ' ' + LAST[Math.floor(rnd() * LAST.length)],
      rating: v,
      salary: Math.round((1.2 + (v - 60) * 0.075) * 10) / 10
    };
  }
  function ensureStaff(state) {
    state.staff = state.staff || {};
    state.staff.contracts = state.staff.contracts || {};
    state.staff.badges = state.staff.badges || {};
    var rnd = rngFrom(((state.seed || 1) + 7717) >>> 0);
    if (state.staff.coach) {
      if (!state.staff.contracts.coach) state.staff.contracts.coach = { salary: state.staff.coach.salary, years: 2 };
      if (!state.staff.badges.coach) state.staff.badges.coach = makeStaffBadges(rnd, 2);
    }
    ['assistantGM', 'cfo'].forEach(function (role) {
      if (!state.staff[role]) state.staff[role] = makeExecutiveStaff(rnd, role);
      if (!state.staff.contracts[role]) state.staff.contracts[role] = { salary: state.staff[role].salary, years: 3 };
    });
    Object.keys(state.staff.assist || {}).forEach(function (r) {
      if (!state.staff.contracts[r]) state.staff.contracts[r] = { salary: state.staff.assist[r].salary, years: 2 };
      if (!state.staff.badges[r]) state.staff.badges[r] = makeStaffBadges(rnd, 1);
    });
    var assist = state.staff.assist || {};
    if (!state.staff.assistantCoach) {
      var off = assist.off || {}, def = assist.def || {};
      state.staff.assistantCoach = {
        name: off.name || def.name || '助理主教练',
        rating: (off.rating) || 70,
        salary: (off.salary) || 0
      };
    }
    if (!state.staff.chiefScout && assist.scout) state.staff.chiefScout = { name: assist.scout.name, rating: assist.scout.rating, salary: assist.scout.salary };
    if (!state.staff.doctor && assist.fit) state.staff.doctor = { name: assist.fit.name, rating: assist.fit.rating, salary: assist.fit.salary };
    return state.staff;
  }

  function makeAssistStaff(rnd) {
    var out = {};
    ['off', 'def', 'fit', 'scout'].forEach(function (r) {
      var v = 64 + Math.floor(rnd() * 28);
      out[r] = {
        role: r, name: FIRST[Math.floor(rnd() * FIRST.length)] + ' ' + LAST[Math.floor(rnd() * LAST.length)],
        rating: v, salary: Math.round((0.5 + (v - 60) * 0.07) * 10) / 10
      };
    });
    return out;
  }
  function makeAssistMarket(seed) {
    var rnd = rngFrom(seed >>> 0), out = {};
    ['off', 'def', 'fit', 'scout'].forEach(function (r) {
      var v = 62 + Math.floor(rnd() * 33);
      out[r] = {
        role: r, name: FIRST[Math.floor(rnd() * FIRST.length)] + ' ' + LAST[Math.floor(rnd() * LAST.length)],
        rating: v, salary: Math.round((0.5 + (v - 60) * 0.07) * 10) / 10
      };
    });
    return out;
  }

  function hireAssist(state, role) {
    var cand = state.assistMarket[role];
    if (!cand) return { ok: false, msg: '没有候选人' };
    var fee = Math.round(cand.salary * 2 * 10) / 10;
    if (state.money < fee) return { ok: false, msg: '资金不足（签约费 ' + fee + 'M）' };
    state.money = Math.round((state.money - fee) * 10) / 10;
    state.staff.assist[role] = { role: role, name: cand.name, rating: cand.rating, salary: cand.salary };
    if (role === 'off') state.staff.assistantCoach = { name: cand.name, rating: cand.rating, salary: cand.salary };
    else if (role === 'scout') state.staff.chiefScout = { name: cand.name, rating: cand.rating, salary: cand.salary };
    else if (role === 'fit') state.staff.doctor = { name: cand.name, rating: cand.rating, salary: cand.salary };
    state.staff.contracts = state.staff.contracts || {};
    state.staff.contracts[role] = { salary: cand.salary, years: 2 };
    state.staff.badges = state.staff.badges || {};
    state.staff.badges[role] = makeStaffBadges(rngFrom((state.seed + state.n * 37 + state.day + role.length) >>> 0), 1);
    state.assistMarket = makeAssistMarket(state.seed + state.n * 13 + state.day);
    addNews(state, '球队', ROLE_LABEL[role] + ' ' + cand.name + ' 加入教练组');
    return { ok: true, msg: '已聘请 ' + cand.name };
  }

  var ROLE_USAGE = { core: 1.28, starter: 1.06, rotation: 0.92, bench: 0.72 };
  var ROLE_CN = { core: '核心', starter: '首发', rotation: '轮换', bench: '替补' };

  function ensureRoles(state) {
    if (state.roles && Object.keys(state.roles).length) return state.roles;
    var roster = rosterOf(state.user);
    state.roles = {};
    roster.slice(0, 11).forEach(function (p, i) {
      state.roles[p.n] = i === 0 ? 'core' : i < 5 ? 'starter' : i < 8 ? 'rotation' : 'bench';
    });
    return state.roles;
  }

  function setRole(state, name, role) {
    ensureRoles(state);
    if (rosterOf(state.user).every(function (p) { return p.n !== name; })) return { ok: false, msg: '不是本队球员' };
    var count = { core: 0 };
    Object.keys(state.roles).forEach(function (k) { count[state.roles[k]] = (count[state.roles[k]] || 0) + 1; });
    if (role === 'core' && (count.core || 0) >= 2 && state.roles[name] !== 'core') return { ok: false, msg: '核心最多 2 人' };
    state.roles[name] = role;
    return { ok: true, msg: name + ' 的角色改为' + ROLE_CN[role] };
  }

  function ensureMinutes(state) {
    if (state.minutes && Object.keys(state.minutes).length) return state.minutes;
    var rot = E.buildRotation(rosterOf(state.user), 'auto');
    state.minutes = {};
    rot.slice(0, 10).forEach(function (p) {
      state.minutes[p.n] = clamp(Math.round(p._min), 4, 40);
    });
    return state.minutes;
  }

  function minutesTotal(state) {
    var total = 0;
    Object.keys(state.minutes || {}).forEach(function (n) { total += (+state.minutes[n] || 0); });
    return Math.round(total * 10) / 10;
  }

  function setMinutes(state, name, delta) {
    ensureMinutes(state);
    var roster = rosterOf(state.user);
    if (roster.every(function (p) { return p.n !== name; })) {
      return { ok: false, msg: '不是本队球员', value: state.minutes[name] == null ? 0 : state.minutes[name] };
    }
    state.minutes = state.minutes || {};
    var cur = state.minutes[name] == null ? 0 : +state.minutes[name];
    var next = Math.round(cur + delta);
    if (delta > 0) {
      if (cur >= 40) return { ok: false, msg: '单人上限 40 分钟', value: cur };
      var free = Math.max(0, Math.round(240 - minutesTotal(state)));
      var target = Math.min(40, Math.round(cur + delta));
      var want = target - cur;
      if (want <= 0) return { ok: false, msg: '单人上限 40 分钟', value: cur };
      if (want > free) {
        // 空闲不足：从其他上场球员等额腾挪时间（优先分钟多的，扣到 0 为止）
        var need = want - free;
        var others = Object.keys(state.minutes)
          .filter(function (n) { return n !== name && state.minutes[n] > 0; })
          .map(function (n) { return { n: n, m: state.minutes[n] }; })
          .sort(function (a, b) { return b.m - a.m; });
        var movable = others.reduce(function (s, x) { return s + x.m; }, 0);
        if (movable < need) {
          target = Math.min(target, cur + free);
          want = target - cur;
          need = 0;
        } else {
          for (var oi = 0; oi < others.length && need > 0; oi++) {
            var take = Math.min(others[oi].m, need);
            state.minutes[others[oi].n] = Math.round((others[oi].m - take) * 10) / 10;
            if (state.minutes[others[oi].n] <= 0) {
              state.minutes[others[oi].n] = 0;
              if (state.rotationGrid) delete state.rotationGrid[others[oi].n];
            }
            need -= take;
          }
        }
      }
      state.minutes[name] = Math.round(target * 10) / 10;
      return { ok: true, msg: name + ' 设为 ' + state.minutes[name] + ' 分钟', value: state.minutes[name], total: minutesTotal(state) };
    }
    next = clamp(next, 0, 40);
    state.minutes[name] = next;
    return { ok: true, msg: name + ' 设为 ' + next + ' 分钟', value: next, total: minutesTotal(state) };
  }

  function rotationGridOf(state, name) {
    state.rotationGrid = state.rotationGrid || {};
    if (state.rotationGrid[name]) return state.rotationGrid[name];
    var total = (state.minutes && state.minutes[name]) || 24;
    return [total / 4, total / 4, total / 4, total / 4];
  }

  function setRotationGrid(state, name, quarters) {
    if (rosterOf(state.user).every(function (p) { return p.n !== name; })) return { ok: false, msg: '不是本队球员' };
    var q = (quarters || []).slice(0, 4).map(function (v) { return clamp(Math.round((+v || 0) * 10) / 10, 0, 12); });
    while (q.length < 4) q.push(0);
    state.rotationGrid = state.rotationGrid || {};
    state.rotationGrid[name] = q;
    state.minutes = state.minutes || {};
    state.minutes[name] = Math.round(q.reduce(function (s, v) { return s + v; }, 0) * 10) / 10;
    state.tactics.rotation = 'custom';
    return { ok: true, msg: name + ' 四节轮换已更新（' + q.join('/') + ' 分钟）', total: state.minutes[name] };
  }

  function rotationGridTotal(state) {
    var total = 0;
    Object.keys(state.minutes || {}).forEach(function (n) {
      var grid = (state.rotationGrid || {})[n];
      total += grid ? grid.reduce(function (s, v) { return s + v; }, 0) : (state.minutes[n] || 0);
    });
    return Math.round(total * 10) / 10;
  }

  function setMatchup(state, opp, defender) {
    if (!state.teams[opp] || opp === state.user) return { ok: false, msg: '对手无效' };
    state.matchups = state.matchups || {};
    if (!defender) { delete state.matchups[opp]; return { ok: true, msg: '已取消对位安排' }; }
    if (rosterOf(state.user).every(function (p) { return p.n !== defender; })) return { ok: false, msg: '防守人不在本队' };
    state.matchups[opp] = defender;
    return { ok: true, msg: teamShort(state, opp) + ' 由 ' + defender + ' 主防' };
  }

  var CONDITION_ACTIONS = {
    off: { label: '加强进攻', apply: function (s) { s.shot += 0.008; } },
    def: { label: '加强防守', apply: function (s) { s.def -= 0.008; } },
    pace: { label: '提速', apply: function (s) { s.pace *= 1.04; } },
    star: { label: '增加球星使用', apply: function (s) { s.star *= 1.06; } },
    bench: { label: '多用替补', apply: function (s) { s.star *= 0.94; s.fatigue *= 0.96; } }
  };

  function addConditionRule(state, rule) {
    rule = rule || {};
    if (!CONDITION_ACTIONS[rule.action]) return { ok: false, msg: '动作无效' };
    if (!['opp', 'home', 'rest', 'injury'].includes(rule.when)) return { ok: false, msg: '条件无效' };
    state.conditionRules = state.conditionRules || [];
    if (state.conditionRules.length >= 8) return { ok: false, msg: '最多 8 条条件规则' };
    var r = {
      id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
      when: rule.when, value: String(rule.value == null ? '' : rule.value),
      action: rule.action, note: rule.note || ''
    };
    state.conditionRules.push(r);
    return { ok: true, msg: '已添加条件：' + conditionLabel(state, r), rule: r };
  }

  function removeConditionRule(state, id) {
    state.conditionRules = (state.conditionRules || []).filter(function (r) { return r.id !== id; });
    return { ok: true, msg: '条件已删除' };
  }

  function conditionLabel(state, r) {
    var when = r.when === 'opp' ? ('对手 ' + r.value)
      : r.when === 'home' ? (r.value === 'home' ? '主场' : '客场')
      : r.when === 'rest' ? ('休息 ≤ ' + r.value + ' 天')
      : ('伤员 ≥ ' + r.value + ' 人');
    return when + ' → ' + (CONDITION_ACTIONS[r.action] || {}).label;
  }

  function conditionMatches(state, r, opp, home) {
    if (r.when === 'opp') return opp === r.value;
    if (r.when === 'home') return (r.value === 'home') === !!home;
    if (r.when === 'rest') {
      var last = state.lastGameDay || 0;
      return (state.day - last) <= (+r.value || 0);
    }
    if (r.when === 'injury') return Object.keys(state.injuries || {}).filter(function (n) { return state.injuries[n] > 0; }).length >= (+r.value || 0);
    return false;
  }

  function setTeamDevelopment(state, focus) {
    var allowed = { balanced: '均衡', offense: '进攻养成', defense: '防守养成', young: '年轻球员' };
    if (!allowed[focus]) return { ok: false, msg: '发展方向无效' };
    state.teamDevelopment = state.teamDevelopment || { level: 1, points: 0 };
    state.teamDevelopment.focus = focus;
    return { ok: true, msg: '团队发展方向改为' + allowed[focus] };
  }

  var PLAN_META = {
    none: { label: '常规应对', desc: '不做特殊布置，按现有防守策略打。' },
    star: { label: '限制球星', desc: '包夹对方头号得分手：他的使用率下降，但其他人会得到更多空位。' },
    paint: { label: '收缩内线', desc: '堵禁区、放三分：对手内线出手和效率下降，三分出手增加。' },
    shooter: { label: '扑防三分', desc: '外线贴身：对手三分出手减少，但内线防守会松动。' }
  };

  function setPlan(state, opp, focus) {
    state.plan = { opp: opp, focus: focus };
    return PLAN_META[focus] ? PLAN_META[focus].label : '常规应对';
  }

  /* 球探任务 */
  function assignScoutTask(state, pos) {
    if (state.scout.points < 2) return { ok: false, msg: '考察点不足（需要 2 点）' };
    state.scout.points -= 2;
    state.scout.tasks = state.scout.tasks || [];
    state.scout.tasks.push({ pos: pos, due: state.day + 3 });
    return { ok: true, msg: '已派出球探考察' + (pos === 'ALL' ? '全位置' : pos) + '，3 天后回报' };
  }

  function resolveScoutTasks(state, day) {
    if (!state.scout.tasks || !state.scout.tasks.length) return;
    var left = [];
    state.scout.tasks.forEach(function (tk) {
      if (tk.due > day) { left.push(tk); return; }
      var pool = DATA.players.filter(function (p) {
        return scoutLevelOf(state, p.n) < 3 && (tk.pos === 'ALL' || p.p.indexOf(tk.pos) >= 0);
      }).sort(function (a, b) { return b.o - a.o; });
      var picks = pool.slice(0, 2).concat(pool.slice(-1));
      picks.forEach(function (p) {
        state.scout.progress[p.n] = Math.max(2, scoutLevelOf(state, p.n));
        state.scout.seen[p.n] = true;
        if (state.scout.watch.indexOf(p.n) < 0) state.scout.watch.push(p.n);
      });
      if (picks.length) addNews(state, '球队', '球探回报：完成 ' + picks.map(function (p) { return p.n; }).join('、') + ' 的属性报告');
    });
    state.scout.tasks = left;
  }

  /* 奖项榜 */
  function mvpBoard(state, n) {
    var arr = [];
    Object.keys(state.players).forEach(function (k) {
      var p = state.players[k];
      if (p.gp < 1) return;
      var t = state.teams[p.t];
      var val = (p.pts + 0.7 * p.reb + 0.9 * p.ast + 1.5 * p.stl + 1.5 * p.blk - p.to) / p.gp + 12 * pct(t);
      arr.push({ n: p.n, t: p.t, gp: p.gp, val: val, pts: p.pts / p.gp, reb: p.reb / p.gp, ast: p.ast / p.gp });
    });
    arr.sort(function (a, b) { return b.val - a.val; });
    return arr.slice(0, n || 8);
  }

  function dpoyBoard(state, n) {
    var arr = [];
    Object.keys(state.players).forEach(function (k) {
      var p = state.players[k];
      if (p.gp < 1) return;
      var val = (2.2 * p.stl + 2.8 * p.blk + 0.12 * p.reb) / p.gp;
      arr.push({ n: p.n, t: p.t, gp: p.gp, val: val, stl: p.stl / p.gp, blk: p.blk / p.gp, reb: p.reb / p.gp });
    });
    arr.sort(function (a, b) { return b.val - a.val; });
    return arr.slice(0, n || 8);
  }

  function coachBoard(state, n) {
    var arr = Object.keys(state.teams).map(function (ab) {
      var t = state.teams[ab];
      var gp = t.w + t.l;
      var exp = 41 + (teamOvr(ab) - 82) * 1.5;
      var over = gp ? t.w - exp * gp / 82 : 0;
      return { abbr: ab, cn: t.cn, w: t.w, l: t.l, ovr: teamOvr(ab), over: over };
    });
    arr.sort(function (a, b) { return b.over - a.over; });
    return arr.slice(0, n || 5);
  }

  /* 财务 */
  function payrollTable(state) {
    return rosterOf(state.user).map(function (p) {
      var c = (state.contracts || {})[p.n] || {};
      return { n: p.n, o: p.o, age: p.age, salary: contractSalary(state, p), years: c.years || 1, type: c.type || 'veteran' };
    }).sort(function (a, b) { return b.salary - a.salary; });
  }

  function rotationPlan(state) {
    var roster = rosterOf(state.user).filter(function (p) {
      return !(state.injuries && state.injuries[p.n] > 0);
    });
    var st = styleOf(state, state.user);
    ensureRoles(state);
    var rot = E.buildRotation(roster, st.rotation, st.minutes);
    return rot.map(function (p) {
      return { n: p.n, o: p.o, min: Math.round(p._min * 10) / 10, role: (state.roles || {})[p.n] || 'rotation' };
    });
  }


  function upgradeFacility(state, key) {
    var cost = [0, 8, 16, 28, 45][state.facilities[key]] || 45;
    if (state.facilities[key] >= 5) return { ok: false, msg: '已经满级' };
    if (state.money < cost) return { ok: false, msg: '资金不足（需要 ' + cost + 'M）' };
    state.money = Math.round((state.money - cost) * 10) / 10;
    state.facilities[key]++;
    var names = { training: '训练馆', medical: '医疗中心', scouting: '球探部', arena: '主场馆' };
    addNews(state, '球队', names[key] + '升级到 ' + state.facilities[key] + ' 级');
    return { ok: true, msg: names[key] + ' 升到 ' + state.facilities[key] + ' 级' };
  }

  /* 数据榜 */
  function playerBoard(state, key, n) {
    var arr = Object.keys(state.players).map(function (k) { return state.players[k]; })
      .filter(function (p) { return p.gp > 0; })
      .map(function (p) {
        var v;
        if (key === 'fgp') v = p.fga >= 100 ? p.fgm / p.fga : -1;
        else if (key === 'tpp') v = p.tpa >= 60 ? p.tpm / p.tpa : -1;
        else if (key === 'ftp') v = p.fta >= 50 ? p.ftm / p.fta : -1;
        else if (key === 'min') v = p.min / p.gp;
        else v = p[key] / p.gp;
        return { n: p.n, t: p.t, gp: p.gp, v: v, raw: p };
      })
      .filter(function (r) { return r.v >= 0; });
    arr.sort(function (a, b) { return b.v - a.v; });
    return arr.slice(0, n || 15);
  }

  function teamBoard(state) {
    var rows = [];
    Object.keys(state.teams).forEach(function (k) {
      var t = state.teams[k];
      var gp = t.w + t.l;
      var agg = { fgm: 0, fga: 0, tpm: 0, tpa: 0, reb: 0, ast: 0, to: 0 };
      Object.keys(state.players).forEach(function (pn) {
        var p = state.players[pn];
        if (p.t !== k) return;
        agg.fgm += p.fgm; agg.fga += p.fga; agg.tpm += p.tpm; agg.tpa += p.tpa;
        agg.reb += p.reb; agg.ast += p.ast; agg.to += p.to;
      });
      rows.push({
        abbr: k, cn: t.cn, gp: gp, w: t.w, l: t.l,
        pts: gp ? t.pf / gp : 0, opp: gp ? t.pa / gp : 0, diff: gp ? (t.pf - t.pa) / gp : 0,
        fgp: agg.fga ? agg.fgm / agg.fga : 0, tpp: agg.tpa ? agg.tpm / agg.tpa : 0,
        reb: gp ? agg.reb / gp : 0, ast: gp ? agg.ast / gp : 0, to: gp ? agg.to / gp : 0,
        isUser: k === state.user
      });
    });
    return rows;
  }

  function dailyView(state, day) {
    var games = gamesOnDay(state, day).filter(function (g) { return g.done; });
    return games.map(function (g) {
      var box = g.box || { home: [], away: [] };
      var all = (box.home || []).map(function (r) { return Object.assign({}, r, { team: g.h }); })
        .concat((box.away || []).map(function (r) { return Object.assign({}, r, { team: g.a }); }));
      var top = all.slice().sort(function (a, b) { return b.pts - a.pts; }).slice(0, 3);
      return { h: g.h, a: g.a, hs: g.hs, as: g.as, quarters: g.quarters || [], top: top };
    });
  }

  function dayLeaders(state, day) {
    var rows = [];
    dailyView(state, day).forEach(function (g) {
      (g.top || []).forEach(function (r) { rows.push({ n: r.n, t: r.team || '', pts: r.pts, reb: r.orb + r.drb, ast: r.ast }); });
    });
    return rows.sort(function (a, b) { return b.pts - a.pts; }).slice(0, 5);
  }

  function injuryHistoryList(state) {
    return (state.injuryHistory || []).slice(0, 60);
  }

  function seasonRecap(state, season) {
    var h = (state.history || []).filter(function (x) { return x.season === season; })[0] || null;
    var a = awardsOf(state, season);
    var finals = null;
    if (state.playoffs && state.playoffs.finals) {
      var f = state.playoffs.finals;
      finals = { hi: f.hi, lo: f.lo, wins: [f.hw || 0, f.lw || 0], champion: state.champion };
    }
    return { history: h, awards: a, finals: finals, champion: state.champion };
  }


  function powerRank(state) {
    var rows = teamBoard(state).map(function (r) {
      var wp = (r.w + 2) / (r.gp + 4);
      var diffA = r.diff * r.gp / (r.gp + 6);
      var l10 = state.teams[r.abbr].last10;
      var l10w = l10.filter(function (x) { return x === 'W'; }).length;
      var score = wp * 100 + diffA * 1.5 + l10w * 0.8 + (teamOvr(r.abbr) - 80) * 0.4;
      return { abbr: r.abbr, cn: r.cn, w: r.w, l: r.l, diff: r.diff, l10: l10w, ovr: teamOvr(r.abbr), score: score, isUser: r.isUser };
    });
    rows.sort(function (a, b) { return b.score - a.score; });
    return rows.map(function (r, i) { r.rank = i + 1; return r; });
  }

  /* ================= 新秀生成 / 选秀 ================= */
  var ATTR_KEYS = ['tp', 'mid', 'csh', 'ft', 'ofc', 'siq', 'lay', 'dnk', 'sdk', 'phk', 'pfd', 'pct',
    'drf', 'hnd', 'spd', 'str', 'agi', 'vrt', 'hst', 'sta', 'dur', 'bhd', 'swb', 'pas', 'pvs', 'piq',
    'blk', 'stl', 'ppr', 'idf', 'pdf', 'dfc', 'hiq', 'drb', 'orb', 'int'];
  var P_FIRST = ['Jalen', 'Tyrese', 'Cameron', 'Devin', 'Marcus', 'Isaiah', 'Omar', 'Nico', 'Dante', 'Elijah',
    'Kobe', 'Amari', 'Trey', 'Zion', 'Luka', 'Mateo', 'Hugo', 'Yuki', 'Nikola', 'Bilal', 'Aidan', 'Jared',
    'Caleb', 'Noah', 'Ethan', 'Malik', 'Darius', 'Kendrick', 'Sasha', 'Ivan', 'Andre', 'Julian'];
  var P_LAST = ['Carter', 'Brooks', 'Reed', 'Vaughn', 'Ellis', 'Hayes', 'Grant', 'Boyd', 'Mercer', 'Sloan',
    'Price', 'Knight', 'Dawson', 'Fleming', 'Banks', 'Hale', 'Cross', 'Vega', 'Marin', 'Petrov', 'Okafor',
    'Mensah', 'Silva', 'Ito', 'Kang', 'Novak', 'Hassan', 'Bauer', 'Ricci', 'Duval', 'Frost', 'Yates'];
  var COLLEGES = ['Duke', 'Kentucky', 'Kansas', 'UNC', 'UCLA', 'Michigan', 'Baylor', 'Gonzaga', 'Houston',
    'Arizona', 'Texas', 'USC', 'Tennessee', 'Auburn', 'Purdue', 'Connecticut', 'Villanova', 'Syracuse',
    '国际球员', 'G League Ignite', 'OTE', '塞尔维亚', '法国', '西班牙', '澳大利亚', '加拿大'];

  var ARCHETYPES = [
    { k: 'creator', label: '持球创造者', pos: ['PG', 'SG'], o: [72, 84], pot: [86, 99], attr: { bhd: 11, swb: 10, pas: 9, pvs: 8, mid: 7, tp: 5, lay: 6 }, dna: { usage: 90, three: 58, rim: 62, mid: 76, pass: 72, reb: 24, def: 42 } },
    { k: 'sharpshooter', label: '神射手', pos: ['SG', 'SF'], o: [70, 82], pot: [84, 98], attr: { tp: 14, mid: 10, ft: 8, siq: 7, ofc: 5 }, dna: { usage: 68, three: 94, rim: 38, mid: 72, pass: 45, reb: 28, def: 45 } },
    { k: 'slasher', label: '突破手', pos: ['SG', 'SF'], o: [71, 83], pot: [85, 98], attr: { lay: 12, dnk: 11, spd: 9, swb: 8, agi: 8, ft: 4 }, dna: { usage: 82, three: 40, rim: 92, mid: 48, pass: 45, reb: 32, def: 48 } },
    { k: 'wing', label: '全能锋线', pos: ['SF', 'PF'], o: [70, 83], pot: [85, 98], attr: { lay: 7, dnk: 7, tp: 7, idf: 8, pdf: 8, str: 6, spd: 5 }, dna: { usage: 70, three: 66, rim: 68, mid: 62, pass: 50, reb: 50, def: 76 } },
    { k: 'post', label: '低位核心', pos: ['PF', 'C'], o: [72, 84], pot: [86, 99], attr: { lay: 10, dnk: 10, str: 11, pfd: 10, ofc: 9, orb: 8, blk: 5 }, dna: { usage: 84, three: 22, rim: 88, mid: 55, pass: 40, reb: 82, def: 62 } },
    { k: 'rim', label: '护框吃饼', pos: ['C'], o: [68, 80], pot: [82, 96], attr: { blk: 13, idf: 11, dnk: 10, str: 9, orb: 9, drb: 8, pdf: 6 }, dna: { usage: 48, three: 12, rim: 90, mid: 30, pass: 28, reb: 86, def: 90 } },
    { k: 'stretch', label: '空间内线', pos: ['PF', 'C'], o: [69, 81], pot: [83, 97], attr: { tp: 12, mid: 9, ft: 7, drb: 7, idf: 6, str: 5 }, dna: { usage: 58, three: 88, rim: 48, mid: 68, pass: 40, reb: 68, def: 58 } },
    { k: 'playmaker', label: '组织后卫', pos: ['PG'], o: [70, 82], pot: [84, 98], attr: { pas: 14, pvs: 13, bhd: 10, piq: 10, swb: 6, stl: 5 }, dna: { usage: 62, three: 55, rim: 45, mid: 58, pass: 96, reb: 22, def: 48 } }
  ];

  function pickOne(arr, rnd) { return arr[Math.floor(rnd() * arr.length)]; }
  function heightFor(pos, rnd) {
    var ranges = { PG: [72, 77], SG: [75, 79], SF: [78, 82], PF: [81, 84], C: [82, 87] };
    var r = ranges[pos] || [78, 82];
    var inch = r[0] + Math.floor(rnd() * (r[1] - r[0] + 1));
    return Math.floor(inch / 12) + '-' + (inch % 12);
  }
  function heightInches(h) {
    var m = String(h || '6-6').split('-');
    return (+m[0] || 6) * 12 + (+m[1] || 6);
  }
  function calcOverall(a, pos) {
    var g = pos === 'PG' || pos === 'SG';
    var b = pos === 'PF' || pos === 'C';
    var keys = g ? ['bhd', 'swb', 'spd', 'tp', 'mid', 'pas', 'pvs', 'stl', 'piq']
      : b ? ['lay', 'dnk', 'str', 'blk', 'idf', 'drb', 'orb', 'pfd', 'ofc']
        : ['lay', 'dnk', 'tp', 'mid', 'idf', 'pdf', 'spd', 'str', 'piq'];
    return Math.round(keys.reduce(function (s, k) { return s + (a[k] || 55); }, 0) / keys.length);
  }
  var BIG_SHOOTING = {
    rim: { tp: [26, 42], mid: [36, 54], ft: [42, 60] },
    post: { tp: [30, 48], mid: [52, 70], ft: [58, 76] },
    stretch: { tp: [78, 92], mid: [74, 88], ft: [76, 90] },
    wing: { tp: [56, 74], mid: [60, 78], ft: [65, 82] }
  };

  function makeAttrs(rnd, pos, arch, targetO) {
    var a = {};
    var guard = pos === 'PG' || pos === 'SG';
    var big = pos === 'PF' || pos === 'C';
    ATTR_KEYS.forEach(function (k) {
      var v = targetO - 5 + (rnd() * 10 - 5);
      if (guard && ['bhd', 'swb', 'spd', 'pas', 'pvs', 'piq', 'stl'].indexOf(k) >= 0) v += 5;
      if (big && ['str', 'blk', 'idf', 'pdf', 'drb', 'orb', 'pfd', 'ofc', 'dnk', 'lay'].indexOf(k) >= 0) v += 5;
      if (guard && ['blk', 'idf', 'drb', 'orb', 'str'].indexOf(k) >= 0) v -= 4;
      if (big && ['bhd', 'swb', 'tp', 'pas'].indexOf(k) >= 0) v -= 5;
      a[k] = clamp(Math.round(v + (arch.attr[k] || 0)), 25, 95);
    });
    // 内线的外线投篮按原型单独定档，避免高总评中锋被均匀生成成“五外”：
    // 护框/低位中锋的 tp、mid、ft 明显下压；空间内线保留高射程。
    if (big) {
      var shoot = BIG_SHOOTING[arch.k];
      if (shoot) {
        Object.keys(shoot).forEach(function (k) {
          var range = shoot[k];
          var base = range[0] + rnd() * (range[1] - range[0]);
          a[k] = clamp(Math.round(base + (targetO - 75) * 0.15), 25, 95);
        });
      }
    }
    a.int = clamp(Math.round(targetO + rnd() * 6 - 3), 30, 99);
    return a;
  }
  function copyBadges(list) {
    if (!Array.isArray(list) || !list.length) return null;
    return list.map(function (b) {
      if (typeof b === 'string') return { id: b, level: 1 };
      if (!b || b.id == null) return null;
      return { id: String(b.id), level: Math.max(1, Math.min(4, Math.round(Number(b.level) || 1))) };
    }).filter(Boolean);
  }
  function makeProspect(rnd, opts) {
    opts = opts || {};
    var arch = opts.arch || pickOne(ARCHETYPES, rnd);
    var pos = opts.pos || pickOne(arch.pos, rnd);
    var targetO = opts.o != null ? opts.o : Math.round(arch.o[0] + rnd() * (arch.o[1] - arch.o[0]));
    var age = opts.age != null ? opts.age : 19 + Math.floor(rnd() * 5);
    var pot = opts.pot != null ? opts.pot : Math.min(99, Math.round(targetO + 6 + rnd() * (arch.pot[1] - targetO)));
    var a = makeAttrs(rnd, pos, arch, targetO);
    var dna = {};
    Object.keys(arch.dna).forEach(function (k) { dna[k] = clamp(Math.round(arch.dna[k] + (rnd() * 16 - 8)), 5, 99); });
    var name;
    if (opts.name) {
      name = opts.name;
    } else {
      do {
        name = pickOne(P_FIRST, rnd) + ' ' + pickOne(P_LAST, rnd);
        if (DATA && DATA.players.some(function (p) { return p.n === name || p.en === name; })) name += ' II';
      } while (opts.used && opts.used[name]);
    }
    if (opts.used) opts.used[name] = 1;
    var enName = name;
    var zhUsed = opts.zhUsed || (opts.zhUsed = {});
    var displayName = zhUniqueOf(enName, enName, zhUsed, opts.pos || pos);
    var h = heightFor(pos, rnd);
    var wt = Math.round(({ PG: 86, SG: 92, SF: 101, PF: 108, C: 116 }[pos] || 100) - 6 + rnd() * 14);
    var ws = (heightInches(h) + (pos === 'C' ? 3 : pos === 'PF' ? 2 : 1) + (rnd() < 0.25 ? 1 : 0));
    var p = {
      n: displayName, en: enName, first: String(displayName).split('·')[0] || displayName,
      last: String(displayName).split('·').slice(1).join('·') || displayName,
      t: opts.t || null, p: opts.pos || pos, h: h, wt: wt, ws: ws,
      o: targetO, pot: pot, age: age, arch: arch.k, archLabel: arch.label,
      dna: dna, from: opts.from || pickOne(COLLEGES, rnd), a: a, rookie: true,
      scoutProgress: 0, scoutRank: 0, expertRank: 0, projection: '', workout: false, interview: false
    };
    // 新秀也抽一次“巅峰年龄 / 潜力”范围：范围固定、数值随本次生成随机。
    var peakRange = peakRangeFor(p);
    p.peakMin = peakRange[0];
    p.peakMax = peakRange[1];
    p.peakAge = randIntBetween(rnd, p.peakMin, p.peakMax);
    p.peakEnd = p.peakAge;
    var potRange = potentialRangeFor(p);
    p.potMin = potRange[0];
    p.potMax = potRange[1];
    p.pot = opts.pot != null ? clamp(opts.pot, p.potMin, p.potMax) : randIntBetween(rnd, p.potMin, p.potMax);
    p.pot = clamp(Math.max(p.o, p.pot), 65, 99);
    p.potMin = Math.min(p.potMin, p.pot);
    p.potMax = Math.max(p.potMax, p.pot);
    if (opts.badges) p.badges = copyBadges(opts.badges);
    return p;
  }
  function gradeOf(pot) {
    if (pot >= 97) return 'A+';
    if (pot >= 94) return 'A';
    if (pot >= 90) return 'A-';
    if (pot >= 87) return 'B+';
    if (pot >= 84) return 'B';
    if (pot >= 81) return 'B-';
    if (pot >= 78) return 'C+';
    if (pot >= 75) return 'C';
    return 'C-';
  }

  /* ---------- 2K27 存档名单 → 时代混入 ---------- */
  function archByKey(k) {
    for (var i = 0; i < ARCHETYPES.length; i++) if (ARCHETYPES[i].k === k) return ARCHETYPES[i];
    return ARCHETYPES[3];
  }
  function archiveSource() {
    var src = null;
    if (typeof window !== 'undefined' && window.NBA_ROSTER_2K27) src = window.NBA_ROSTER_2K27;
    else if (typeof global !== 'undefined' && global.NBA_ROSTER_2K27) src = global.NBA_ROSTER_2K27;
    if (!src || !src.players || !src.players.length) return [];
    return src.players;
  }
  function archiveProfile(name, eraKey) {
    var h = nameHash(name + '|' + (eraKey || ''));
    var pos = ['PG', 'SG', 'SF', 'PF', 'C'][h % 5];
    var arch = { PG: 'playmaker', SG: 'sharpshooter', SF: 'wing', PF: 'post', C: 'rim' }[pos];
    var known = knownAgeFor(eraKey, name);
    return { p: pos, o: 68 + (h % 15), arch: arch, age: known != null ? known : 23 + (h % 12), generated: !known };
  }
  function archiveStarDef(name, eraKey) {
    var arr = ARCHIVE_STARS[eraKey] || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].n === name) return arr[i];
    return null;
  }
  function eraRosterSource() {
    var src = null;
    if (typeof window !== 'undefined' && window.ERA_ROSTERS_2K27) src = window.ERA_ROSTERS_2K27;
    else if (typeof global !== 'undefined' && global.ERA_ROSTERS_2K27) src = global.ERA_ROSTERS_2K27;
    return src || null;
  }
  function archForPos(pos) {
    if (pos === 'PG') return 'playmaker';
    if (pos === 'SG') return 'sharpshooter';
    if (pos === 'SF') return 'wing';
    if (pos === 'PF') return 'post';
    return 'rim';
  }
  function normalizeHeight(h) {
    var m = String(h || '').match(/(\d+)\s*['′]\s*(\d+)/);
    if (m) return m[1] + '-' + m[2];
    m = String(h || '').match(/^(\d+)-(\d+)$/);
    return m ? (m[1] + '-' + m[2]) : '6-6';
  }

  function makeArchivePlayer(name, team, prof, era, rnd) {
    if (prof && prof.age == null) {
      var known = knownAgeFor(era && era.key, name);
      prof.age = known != null ? known : 25;
    }
    var p = makeProspect(rnd, {
      name: name,
      pos: prof.p, o: prof.o, age: prof.age, arch: archByKey(prof.arch),
      pot: Math.min(99, prof.o + (prof.age <= 24 ? 3 : 0)), from: prof.from || '现役档案',
      badges: prof.badges
    });
    // 历史时代也按本次存档抽取潜力；范围由实际姓名和档案评分决定，
    // 不能沿用 makeProspect 内部临时生成的姓名，否则同一球员在不同存档的范围会漂移。
    p.pot = clamp(Math.max(p.o, randIntBetween(rnd, p.potMin, p.potMax)), 65, 99);
    p.potMin = Math.min(p.potMin, p.pot);
    p.potMax = Math.max(p.potMax, p.pot);
    var displayName = zhUniqueOf(name, name, (prof && prof.usedZh) || {}, prof && prof.p);
    p.n = displayName;
    p.en = name;
    p.first = String(displayName).split('·')[0] || displayName;
    p.last = String(displayName).split('·').slice(1).join('·') || displayName;
    p.t = team;
    p.from = prof.from || ('现役档案 · ' + (era ? era.label : ''));
    p.historic = true;
    p.archiveEra = era ? era.key : null;
    p.rookie = false;
    p.cur = false;
    if (prof.pz) p.pz = prof.pz;
    if (prof.h) {
      p.h = normalizeHeight(prof.h);
      var inch = heightInches(p.h);
      p.wt = Math.round(({ PG: 86, SG: 92, SF: 101, PF: 108, C: 116 }[p.p] || 100) - 6 + rnd() * 14);
      p.ws = inch + (p.p === 'C' ? 3 : p.p === 'PF' ? 2 : 1) + (rnd() < 0.25 ? 1 : 0);
    }
    return p;
  }

  // 2kAuction MyNBA Era 名单：首发/轮换全部来自对应年代；不再保留现役底座。
  function buildEraRoster(era, seed) {
    var src = eraRosterSource();
    var data = src && src[era.key];
    if (!data || !data.teams) return null;
    var rnd = rngFrom(((seed || 1) ^ nameHash(era.key + '|era-roster')) >>> 0);
    var used = {}, base = [], extra = [], zhUsed = {};
    var teamKeys = Object.keys(data.teams);
    teamKeys.forEach(function (ab) {
      var tp = data.teams[ab];
      var list = (tp && tp.players) || [];
      var take = 0;
      list.forEach(function (pl) {
        if (take >= 15 || !pl || !pl.n || used[pl.n]) return;
        used[pl.n] = 1;
        var pos = pl.p || 'SF';
        var o = pl.o || 68;
        var star = archiveStarDef(pl.n, era.key);
        if (star) {
          pos = star.p || pos;
          o = star.o || o;
        }
        var known = knownAgeFor(era.key, pl.n);
        var age = star && star.age != null ? star.age
          : (known != null ? known : (23 + (nameHash(pl.n + '|' + era.key) % 12)));
        var prof = {
          p: pos, o: o, age: age, arch: (star && star.arch) || archForPos(pos),
          h: pl.h, pz: pl.pz || pos, usedZh: zhUsed,
          from: 'MyNBA · ' + (data.note || era.label)
        };
        base.push(makeArchivePlayer(pl.n, ab, prof, era, rnd));
        take++;
      });
    });
    return {
      base: base, extras: extra,
      info: {
        used: base.length, pool: base.length, perTeam: teamKeys.length ? Math.round(base.length / teamKeys.length) : 0,
        reserve: 0, teams: teamKeys.length, eras: {}, label: 'MyNBA 年代名单',
        source: data.source || '', note: data.note || '', filled: []
      }
    };
  }

  function buildArchiveRoster(era, basePlayers, seed) {
    if (!era || era.key === 'modern2026') return null;
    var eraData = eraRosterSource() && eraRosterSource()[era.key];
    if (eraData) return buildEraRoster(era, seed);
    var src = archiveSource();
    if (!src.length) return null;
    var current = {};
    (basePlayers || []).forEach(function (p) { current[p.en || p.n] = 1; });
    var pool = src.filter(function (p) { return p && p.n && !p.cur && !current[p.n]; });
    if (!pool.length) return null;

    var starMap = {};
    ARCHIVE_ERAS.forEach(function (k) {
      (ARCHIVE_STARS[k] || []).forEach(function (d) { if (!starMap[d.n]) starMap[d.n] = { era: k, def: d }; });
    });
    var byEra = {};
    ARCHIVE_ERAS.forEach(function (k) { byEra[k] = []; });
    var seen = {};
    pool.forEach(function (p) {
      if (seen[p.n]) return;
      seen[p.n] = 1;
      var fixed = starMap[p.n];
      var k = fixed ? fixed.era : ARCHIVE_ERAS[nameHash(p.n) % ARCHIVE_ERAS.length];
      byEra[k].push(p.n);
    });

    var extras = [], allExtras = {}, usedTeams = {}, eraStats = {};
    var rnd = rngFrom(((seed || 1) ^ nameHash(era.key)) >>> 0);

    ARCHIVE_ERAS.forEach(function (k) {
      var names = byEra[k] || [];
      var stars = (ARCHIVE_STARS[k] || []).filter(function (d) { return names.indexOf(d.n) >= 0; });
      var rest = names.filter(function (n) {
        return !stars.some(function (d) { return d.n === n; });
      });
      rest.sort(function (a, b) {
        var pa = archiveProfile(a, k), pb = archiveProfile(b, k);
        return pb.o - pa.o || a.localeCompare(b);
      });

      var teamCount = {};
      var zhUsed = {};
      TEAM_ORDER.forEach(function (t) { teamCount[t] = 0; });
      var chosen = [];
      stars.forEach(function (d) {
        chosen.push({ n: d.n, t: d.t, prof: d });
        teamCount[d.t] = (teamCount[d.t] || 0) + 1;
      });
      for (var i = 0; i < rest.length && chosen.length < ARCHIVE_TOTAL; i++) {
        var n = rest[i];
        var open = TEAM_ORDER.slice().sort(function (a, b) {
          if (teamCount[a] !== teamCount[b]) return teamCount[a] - teamCount[b];
          return (nameHash(n + a) % 97) - (nameHash(n + b) % 97);
        })[0];
        if (!open || teamCount[open] >= ARCHIVE_PER_TEAM) {
          // 30 队各 3 人已满，余下的档案球员做“档案自由球员”，不占球队名额。
          chosen.push({ n: n, t: '', prof: archiveProfile(n, k) });
          continue;
        }
        chosen.push({ n: n, t: open, prof: archiveProfile(n, k) });
        teamCount[open]++;
      }
      var arr = chosen.map(function (c) {
        var prof = Object.assign({}, c.prof || archiveProfile(c.n, k), { usedZh: zhUsed });
        return makeArchivePlayer(c.n, c.t, prof, ERAS[k], rnd);
      });
      allExtras[k] = arr;
      if (k === era.key) extras = arr;
      usedTeams[k] = teamCount;
      eraStats[k] = chosen.length;
    });

    // 每队保留 12 名现役；若该队档案超过 3 人，再少留 1 人，保证总人数 15 左右。
    var base = [];
    var selectedCount = usedTeams[era.key] || {};
    TEAM_ORDER.forEach(function (ab) {
      var count = selectedCount[ab] || 0;
      var keep = Math.max(5, 15 - count); // 保证 15 人；档案多的队自动少留现役
      var ps = (basePlayers || []).filter(function (p) { return p.t === ab; })
        .sort(function (a, b) { return b.o - a.o; });
      base = base.concat(ps.slice(0, keep));
    });

    return {
      base: base, extras: extras, byEra: allExtras,
      info: {
        used: extras.length, pool: pool.length, perTeam: ARCHIVE_PER_TEAM,
        reserve: extras.filter(function (p) { return !p.t; }).length,
        eras: eraStats, label: '档案混入'
      }
    };
  }

  function archivePlan(eraKey) {
    var era = ERAS[eraKey];
    if (!era || era.key === 'modern2026') return null;
    var r = buildArchiveRoster(era, ORIGINAL || (DATA && DATA.players) || [], 20261128);
    if (!r) return null;
    var teams = {};
    var reserve = [];
    (r.byEra[era.key] || []).forEach(function (p) {
      if (!p.t) { reserve.push({ n: p.n, o: p.o, p: p.p, age: p.age }); return; }
      teams[p.t] = teams[p.t] || [];
      teams[p.t].push({ n: p.n, o: p.o, p: p.p, age: p.age });
    });
    Object.keys(teams).forEach(function (t) { teams[t].sort(function (a, b) { return b.o - a.o; }); });
    return { era: era.key, info: r.info, teams: teams, reserve: reserve };
  }

  /* ---------- 现实选秀名单 / 动态补全 ---------- */
  var DRAFT_DATA_CACHE = null, DRAFT_NAME_CACHE = null, DRAFT_ROSTER_CACHE = null, DRAFT_ERA_POS_CACHE = null, DRAFT_BASELINE_CACHE = null;

  function draftDataSet() {
    if (DRAFT_DATA_CACHE) return DRAFT_DATA_CACHE;
    var src = null;
    if (typeof window !== 'undefined' && window.NBA_DRAFT_CLASSES) src = window.NBA_DRAFT_CLASSES;
    else if (typeof global !== 'undefined' && global.NBA_DRAFT_CLASSES) src = global.NBA_DRAFT_CLASSES;
    if (!src || !src.classes) return null;
    DRAFT_DATA_CACHE = src;
    return src;
  }

  function draftMeta() {
    var d = draftDataSet();
    if (!d) return null;
    var meta = d.meta || {};
    var years = Object.keys(d.classes || {}).map(function (y) { return +y; }).filter(function (y) { return y > 0; });
    return {
      source: meta.source || 'NBA Stats DraftHistory',
      url: meta.url || '',
      updated: meta.updated || '',
      firstYear: meta.firstYear || Math.min.apply(null, years),
      lastYear: meta.lastYear || Math.max.apply(null, years),
      total: meta.total || 0,
      note: meta.note || ''
    };
  }

  function draftNormName(name) {
    var s = String(name || '');
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function draftRosterLookup() {
    if (DRAFT_ROSTER_CACHE) return DRAFT_ROSTER_CACHE;
    var map = {};
    (archiveSource() || []).forEach(function (p) {
      if (!p || !p.n) return;
      var k = draftNormName(p.n);
      if (!map[k] || (map[k].o == null && p.o != null)) map[k] = p;
    });
    DRAFT_ROSTER_CACHE = map;
    return map;
  }

  // 2kAuction 时代名单里有大量历史球员的位置；选秀档案里没位置时用它补。
  function draftEraPosLookup() {
    if (DRAFT_ERA_POS_CACHE) return DRAFT_ERA_POS_CACHE;
    var map = {}, src = eraRosterSource();
    if (src) {
      Object.keys(src).forEach(function (k) {
        var data = src[k];
        if (!data || !data.teams) return;
        Object.keys(data.teams).forEach(function (ab) {
          ((data.teams[ab] && data.teams[ab].players) || []).forEach(function (p) {
            if (p && p.n && p.p && !map[draftNormName(p.n)]) map[draftNormName(p.n)] = p.p;
          });
        });
      });
    }
    DRAFT_ERA_POS_CACHE = map;
    return map;
  }

  // 少数高顺位历史球员既不在 2K27 名单、也不在 era-rosters；补一层人工位置，
  // 避免姓名哈希把控卫生成成中锋。只影响位置，不改姓名、顺位和评分来源。
  var DRAFT_POS_HINTS = {
    'Allen Iverson': 'PG', 'Kobe Bryant': 'SG', 'Steve Nash': 'PG',
    'Yao Ming': 'C', 'Kwame Brown': 'PF', 'LeBron James': 'SF',
    'Darko Milicic': 'C', 'Carmelo Anthony': 'SF', 'Chris Bosh': 'PF',
    'Dwyane Wade': 'SG', 'Dwight Howard': 'C', 'Deron Williams': 'PG',
    'Chris Paul': 'PG', 'Andrea Bargnani': 'C', 'Greg Oden': 'C',
    'Kevin Durant': 'SF', 'Derrick Rose': 'PG', 'Michael Beasley': 'SF',
    'Blake Griffin': 'PF', 'John Wall': 'PG', 'Kyrie Irving': 'PG',
    'Anthony Davis': 'PF', 'Bradley Beal': 'SG', 'Damian Lillard': 'PG',
    'Anthony Bennett': 'PF', 'Andrew Wiggins': 'SF', 'Jabari Parker': 'SF',
    'Karl-Anthony Towns': 'C', "D'Angelo Russell": 'PG', 'Ben Simmons': 'PG',
    'Brandon Ingram': 'SF', 'Markelle Fultz': 'PG', 'Lonzo Ball': 'PG',
    'Jayson Tatum': 'SF', 'Josh Jackson': 'SF', "De'Aaron Fox": 'PG',
    'Frank Ntilikina': 'PG', 'Deandre Ayton': 'C', 'Marvin Bagley III': 'PF',
    'Luka Doncic': 'PG', 'Trae Young': 'PG', 'Zion Williamson': 'PF',
    'Ja Morant': 'PG', 'RJ Barrett': 'SG', 'Anthony Edwards': 'SG',
    'James Wiseman': 'C', 'LaMelo Ball': 'PG', 'Cade Cunningham': 'PG',
    'Jalen Green': 'SG', 'Evan Mobley': 'C', 'Paolo Banchero': 'PF',
    'Chet Holmgren': 'C', 'Jabari Smith Jr.': 'PF', 'Victor Wembanyama': 'C',
    'Scoot Henderson': 'PG', 'Zaccharie Risacher': 'SF', 'Alex Sarr': 'C',
    'Reed Sheppard': 'SG', 'Cooper Flagg': 'SF', 'Dylan Harper': 'PG',
    'VJ Edgecombe': 'SG', 'Kon Knueppel': 'SG', 'Ace Bailey': 'SF',
    'Darryn Peterson': 'SG', 'AJ Dybantsa': 'SF', 'Cameron Boozer': 'PF',
    'Caleb Wilson': 'SF'
  };
  var DRAFT_POS_HINT_CACHE = null;
  function draftPosHint(name) {
    if (!DRAFT_POS_HINT_CACHE) {
      DRAFT_POS_HINT_CACHE = {};
      Object.keys(DRAFT_POS_HINTS).forEach(function (k) {
        DRAFT_POS_HINT_CACHE[draftNormName(k)] = DRAFT_POS_HINTS[k];
      });
    }
    return DRAFT_POS_HINT_CACHE[draftNormName(name)] || '';
  }

  // 同名球员跨年份会出现（如两个 Patrick Ewing、两个 Glen Rice）；引擎以姓名为键，这里给后来者加年份后缀。
  function draftNameMap() {
    if (DRAFT_NAME_CACHE) return DRAFT_NAME_CACHE;
    var d = draftDataSet(), map = {}, used = {}, all = [];
    if (d) {
      Object.keys(d.classes).forEach(function (y) {
        (d.classes[y] || []).forEach(function (e) { all.push({ year: +y, e: e }); });
      });
    }
    all.sort(function (a, b) { return a.year - b.year || (+a.e.ov) - (+b.e.ov); });
    all.forEach(function (x) {
      var base = String(x.e.n || '').trim();
      var name = base;
      if (used[name]) name = base + ' (' + x.year + ')';
      var n = 2;
      while (used[name]) name = base + ' (' + x.year + '-' + (n++) + ')';
      used[name] = 1;
      map[x.year + '|' + (+x.e.ov)] = name;
    });
    DRAFT_NAME_CACHE = map;
    return map;
  }

  function draftAllNames() {
    var names = {}, map = draftNameMap();
    Object.keys(map).forEach(function (k) { names[map[k]] = 1; });
    return names;
  }

  function draftClassEntries(year) {
    var d = draftDataSet();
    if (!d || !d.classes) return null;
    return d.classes[String(year)] || null;
  }

  function draftPickBucket(pick) {
    pick = +pick || 60;
    if (pick <= 5) return 'top5';
    if (pick <= 14) return 'lottery';
    if (pick <= 30) return 'first';
    if (pick <= 60) return 'second';
    return 'third';
  }

  function draftPickTarget(pick) {
    var table = [[1, 84], [2, 82], [3, 80], [5, 78], [8, 76], [14, 72], [20, 69], [30, 65], [40, 62], [50, 59], [60, 56], [90, 52]];
    pick = +pick || 60;
    for (var i = 0; i < table.length; i++) {
      if (pick <= table[i][0]) {
        if (i === 0) return table[0][1];
        var prev = table[i - 1], cur = table[i];
        var t = (pick - prev[0]) / Math.max(1, cur[0] - prev[0]);
        return Math.round(prev[1] + t * (cur[1] - prev[1]));
      }
    }
    return table[table.length - 1][1];
  }

  function draftPotentialFor(pick, o) {
    var bonus = +pick <= 5 ? 12 : +pick <= 14 ? 9 : +pick <= 30 ? 7 : +pick <= 60 ? 6 : 5;
    return clamp(Math.round(o + bonus), o, 99);
  }

  function draftPosFromRoster(p) {
    var s = String(p || '').toUpperCase();
    if (s.indexOf('PG') >= 0) return 'PG';
    if (s.indexOf('SG') >= 0) return 'SG';
    if (s.indexOf('SF') >= 0) return 'SF';
    if (s.indexOf('PF') >= 0) return 'PF';
    if (s.indexOf('C') >= 0) return 'C';
    return '';
  }

  function makeDraftProspect(rnd, entry, year, used, opts) {
    opts = opts || {};
    var roster = opts.noRoster ? null : draftRosterLookup()[draftNormName(entry.n)];
    var starPos = archiveStarDef(entry.n);
    var pos = draftPosFromRoster(draftEraPosLookup()[draftNormName(entry.n)])
      || (starPos && starPos.p)
      || draftPosFromRoster(roster && roster.p)
      || draftPosHint(entry.n)
      || ['PG', 'SG', 'SF', 'PF', 'C'][nameHash(entry.n + '|' + year) % 5];
    var arch = archByKey(archForPos(pos));
    var target = draftPickTarget(entry.ov);
    var age = 19 + (nameHash(entry.n + '|age|' + year) % 4);
    var pot = draftPotentialFor(entry.ov, target);
    var oSource = 'generated';
    if (roster && roster.o != null) {
      target = roster.o;
      pot = Math.min(99, Math.round(target + (age <= 21 ? 6 : age <= 23 ? 3 : 1)));
      oSource = 'roster';
    }
    var display = opts.name || draftNameMap()[year + '|' + (+entry.ov)] || entry.n;
    var zhUsed = opts.zhUsed || (opts.zhUsed = {});
    var p = makeProspect(rnd, {
      name: display, arch: arch, pos: pos, o: target, pot: pot, age: age,
      from: entry.c || ('选秀 · ' + year), used: used, zhUsed: zhUsed
    });
    p.first = String(p.n).split('·')[0] || p.n;
    p.last = String(p.n).split('·').slice(1).join('·') || p.n;
    p.real = true;
    p.realName = entry.n;
    p.realPick = +entry.ov;
    p.draftRound = +entry.r;
    p.realTeam = entry.t || '';
    p.college = entry.c || '';
    p.draftYear = +year;
    p.oSource = oSource;
    return p;
  }

  function draftAccumulator() {
    var a = { n: 0, o: 0, pot: 0, age: 0, a: {} };
    ATTR_KEYS.forEach(function (k) { a.a[k] = 0; });
    return a;
  }

  function draftAddSample(acc, p) {
    if (!acc || !p) return;
    acc.n++;
    acc.o += p.o;
    acc.pot += p.pot;
    acc.age += p.age;
    ATTR_KEYS.forEach(function (k) { acc.a[k] += (p.a && p.a[k]) || 0; });
  }

  function draftFinalizeSample(acc) {
    if (!acc || !acc.n) return null;
    var out = { o: Math.round(acc.o / acc.n), pot: Math.round(acc.pot / acc.n), age: Math.round(acc.age / acc.n), a: {}, n: acc.n };
    ATTR_KEYS.forEach(function (k) { out.a[k] = Math.round(acc.a[k] / acc.n); });
    return out;
  }

  // 用 1984–2026 的现实选秀球员（有 2K27 评分的直接用评分，没有的按顺位生成）
  // 计算未来年份的逐顺位平均值；2027 年之后的新秀按对应顺位均值附近生成。
  function draftBaseline() {
    if (DRAFT_BASELINE_CACHE) return DRAFT_BASELINE_CACHE;
    var d = draftDataSet(), slots = {}, buckets = {}, allAcc = draftAccumulator();
    if (d) {
      Object.keys(d.classes).forEach(function (y) {
        var rnd = rngFrom(((20261128 + (+y) * 7919) >>> 0));
        var used = {}, zhUsed = {};
        (d.classes[y] || []).forEach(function (entry) {
          var p = makeDraftProspect(rnd, entry, +y, used, { forBaseline: true, zhUsed: zhUsed });
          var slot = +entry.ov;
          if (!slot || slot > 90) return;
          if (!slots[slot]) slots[slot] = draftAccumulator();
          draftAddSample(slots[slot], p);
          draftAddSample(allAcc, p);
          var bk = draftPickBucket(slot);
          if (!buckets[bk]) buckets[bk] = draftAccumulator();
          draftAddSample(buckets[bk], p);
        });
      });
    }
    var bucketOut = {};
    Object.keys(buckets).forEach(function (k) {
      bucketOut[k] = draftFinalizeSample(buckets[k]);
    });
    var all = draftFinalizeSample(allAcc);
    var slotOut = {};
    for (var slot = 1; slot <= 90; slot++) {
      slotOut[slot] = draftFinalizeSample(slots[slot]) || bucketOut[draftPickBucket(slot)] || all || { o: 60, pot: 70, age: 21, a: {}, n: 0 };
    }
    DRAFT_BASELINE_CACHE = { slots: slotOut, buckets: bucketOut, all: all, total: d ? (d.meta && d.meta.total) || 0 : 0 };
    return DRAFT_BASELINE_CACHE;
  }

  function draftBaselineForSlot(slot) {
    var b = draftBaseline();
    return b.slots[Math.max(1, Math.min(90, +slot || 60))] || b.all || { o: 60, pot: 70, age: 21, a: {} };
  }

  function makeDynamicDraftProspect(rnd, slot, used, opts) {
    opts = opts || {};
    var base = draftBaselineForSlot(slot);
    var arch = ARCHETYPES[(Math.max(1, +slot) - 1) % ARCHETYPES.length];
    var pos = pickOne(arch.pos, rnd);
    var target = clamp(Math.round(base.o + (rnd() * 4 - 2)), 45, 95);
    var pot = clamp(Math.round(base.pot + (rnd() * 4 - 2)), target, 99);
    var p = makeProspect(rnd, {
      arch: arch, pos: pos, o: target, pot: pot,
      age: 19 + Math.floor(rnd() * 4), used: used, zhUsed: opts.zhUsed,
      from: opts.from || ('动态新秀 · ' + (opts.year || '') + ' 届')
    });
    ATTR_KEYS.forEach(function (k) {
      if (base.a && base.a[k] != null) p.a[k] = clamp(Math.round(p.a[k] * 0.35 + base.a[k] * 0.65), 25, 95);
    });
    p.o = clamp(Math.round(p.o * 0.55 + base.o * 0.45), 45, 95);
    p.pot = clamp(Math.round(p.pot * 0.55 + base.pot * 0.45), p.o, 99);
    p.dynamic = true;
    p.baselinePick = +slot;
    p.baselineFrom = '1984–2026 现实选秀平均';
    p.draftYear = opts.year || null;
    p.real = false;
    return p;
  }

  function finalizeDraftProspects(list, count) {
    var byAbility = list.slice().sort(function (a, b) {
      return (b.o + b.pot * 0.45) - (a.o + a.pot * 0.45);
    });
    byAbility.forEach(function (p, i) {
      p.expertRank = i + 1;
      var noise = (nameHash(p.n + '|scout') % 7) - 3;
      p.scoutRank = Math.max(1, Math.min(count, i + 1 + noise));
    });
    list.forEach(function (p) {
      p.rank = p.rank || 0;
      p.grade = gradeOf(p.pot);
      p.projection = p.rank <= 5 ? '乐透前 5' : p.rank <= 14 ? '乐透' : p.rank <= 30 ? '首轮' : p.rank <= 60 ? '次轮' : '落选边缘';
      p.scoutProgress = 0;
    });
    return list;
  }

  function buildRealDraftClass(state, year, count) {
    var entries = draftClassEntries(year) || [];
    var names = draftNameMap(), bySlot = {}, used = {}, zhUsed = {}, realCount = 0, rnd = rngFrom(((state.seed || 1) + year * 7919) >>> 0);
    var classSize = count;
    entries.forEach(function (entry) {
      var slot = +entry.ov;
      if (!slot) return;
      // 现实名单可能比当前时代可选的签位多（例如 1983 时代 23 队 ×3 轮 =69 签，
      // 但 1988 届真实名单有 75 人）；名单文件保留完整现实球员，选秀时多出的自然落选。
      if (slot > classSize) classSize = slot;
      bySlot[slot] = entry;
      used[names[year + '|' + slot] || entry.n] = 1;
      realCount++;
    });
    var list = [];
    for (var slot = 1; slot <= classSize; slot++) {
      var entry = bySlot[slot], p;
      if (entry) {
        p = makeDraftProspect(rnd, entry, year, used, { zhUsed: zhUsed });
        p.rank = slot;
        p.realPick = slot;
      } else {
        p = makeDynamicDraftProspect(rnd, slot, used, { year: year, from: '动态补齐 · ' + year + ' 届', zhUsed: zhUsed });
        p.rank = slot;
        p.realPick = slot;
        p.dynamic = true;
        p.draftYear = year;
      }
      list.push(p);
    }
    finalizeDraftProspects(list, classSize);
    list.sort(function (a, b) { return a.rank - b.rank; });
    var meta = draftMeta() || {};
    return {
      year: year, prospects: list, source: 'real', label: '现实选秀名单',
      realCount: realCount, generatedCount: classSize - realCount,
      sourceLabel: (meta.source || 'NBA Stats DraftHistory') + ' · ' + (meta.firstYear || 1984) + '–' + (meta.lastYear || 2026),
      baselineRange: null
    };
  }

  function buildFutureDraftClass(state, year, count) {
    var rnd = rngFrom(((state.seed || 1) + year * 7919) >>> 0);
    var used = draftAllNames(), zhUsed = {};
    var list = [];
    for (var slot = 1; slot <= count; slot++) {
      list.push(makeDynamicDraftProspect(rnd, slot, used, { year: year, zhUsed: zhUsed }));
    }
    list.sort(function (a, b) { return (b.o + b.pot * 0.45) - (a.o + a.pot * 0.45); });
    list.forEach(function (p, i) { p.rank = i + 1; });
    finalizeDraftProspects(list, count);
    var meta = draftMeta() || {};
    return {
      year: year, prospects: list, source: 'future', label: '真实年份后动态生成',
      realCount: 0, generatedCount: count,
      sourceLabel: '动态新秀 · 参考 ' + (meta.firstYear || 1984) + '–' + (meta.lastYear || 2026) + ' 现实选秀平均',
      baselineRange: [(meta.firstYear || 1984), (meta.lastYear || 2026)]
    };
  }

  function legacyDraftClass(state, year, count) {
    var rnd = rngFrom(((state.seed || 1) + year * 7919) >>> 0);
    var used = {}, list = [];
    for (var i = 0; i < count; i++) {
      var arch = ARCHETYPES[i % ARCHETYPES.length];
      var p = makeProspect(rnd, { arch: arch, used: used });
      p.rank = 0;
      p.grade = gradeOf(p.pot);
      list.push(p);
    }
    list.sort(function (a, b) { return (b.o + b.pot * 0.45) - (a.o + a.pot * 0.45); });
    list.forEach(function (p, i) {
      p.rank = i + 1;
      p.expertRank = p.rank;
      var noise = (nameHash(p.n + '|scout') % 7) - 3;
      p.scoutRank = Math.max(1, Math.min(count, p.rank + noise));
      p.projection = p.rank <= 5 ? '乐透前 5' : p.rank <= 14 ? '乐透' : p.rank <= 30 ? '首轮' : p.rank <= 60 ? '次轮' : '落选边缘';
      p.scoutProgress = 0;
    });
    return { year: year, prospects: list, source: 'generated', label: '动态生成', realCount: 0, generatedCount: count, sourceLabel: '动态生成' };
  }

  function draftClassSize(state) {
    var e = eraOf(state);
    var teams = state && state.teams ? Object.keys(state.teams).length : 30;
    return (e.draftRounds || 2) * Math.max(1, teams);
  }

  function generateDraftClass(state, year, count) {
    count = count || draftClassSize(state);
    year = +year;
    var d = draftDataSet();
    if (d) {
      if (draftClassEntries(year) && draftClassEntries(year).length) return buildRealDraftClass(state, year, count);
      var meta = draftMeta();
      var last = meta ? meta.lastYear : 2026;
      if (year > last) return buildFutureDraftClass(state, year, count);
    }
    return legacyDraftClass(state, year, count);
  }

  function makePicks(state) {
    var e = eraOf(state), out = [], y;
    for (y = 0; y < 3; y++) {
      var year = (e.startYear || 2026) + state.season + y;
      for (var r = 1; r <= (e.draftRounds || 2); r++) {
        Object.keys(state.teams).forEach(function (ab) {
          out.push({ year: year, round: r, orig: ab, owner: ab, protection: 'none' });
        });
      }
    }
    return out;
  }
  function ensurePicks(state) {
    state.picks = state.picks || [];
    var current = draftYearOf(state);
    state.picks = state.picks.filter(function (p) { return p.year >= current; });
    state.picks.forEach(function (p) { if (!p.protection) p.protection = 'none'; });
    makePicks(state).forEach(function (p) {
      var exists = state.picks.some(function (q) {
        return q.year === p.year && q.round === p.round && q.orig === p.orig;
      });
      if (!exists) state.picks.push(p);
    });
    state.picks.sort(function (a, b) {
      return a.year - b.year || a.round - b.round || a.orig.localeCompare(b.orig);
    });
    ensurePickSwaps(state);
    return state.picks;
  }

  function ensurePickSwaps(state) {
    state.pickSwaps = state.pickSwaps || [];
    // 过期互换权在选秀结束后保留为历史，但不再参与下一次选秀
    return state.pickSwaps;
  }

  function draftYearOf(state) { return (eraOf(state).startYear || 2026) + state.season; }

  var PICK_PROTECTIONS = { none: 0, lottery: 14, top2: 2, top4: 4, top6: 6, top10: 10, top14: 14, top20: 20 };
  var PICK_PROTECTION_CN = { none: '无保护', lottery: '乐透保护', top2: '前 2 保护', top4: '前 4 保护', top6: '前 6 保护', top10: '前 10 保护', top14: '前 14 保护', top20: '前 20 保护' };

  function pickRec(state, year, round, orig) {
    return (state.picks || []).filter(function (p) {
      return p.year === +year && p.round === +round && p.orig === orig;
    })[0];
  }

  function setPickProtection(state, year, round, orig, protection) {
    if (!PICK_PROTECTIONS.hasOwnProperty(protection)) return { ok: false, msg: '保护类型无效' };
    ensurePicks(state);
    var rec = pickRec(state, year, round, orig);
    if (!rec) return { ok: false, msg: '找不到这个选秀权' };
    rec.protection = protection;
    rec.chain = null;
    return { ok: true, msg: year + ' 年 ' + (round === 1 ? '首轮' : '次轮') + '（' + orig + '）改为' + PICK_PROTECTION_CN[protection] };
  }

  /**
   * 复杂保护链：protections 可传 ['top4','top10','none']，依次对应 year、year+1、year+2。
   * 也可传 [{year,round,protection}]，用于“保护未兑现转次轮/再顺延”的真实结构。
   */
  function setPickProtectionChain(state, year, round, orig, protections) {
    ensurePicks(state);
    var rec = pickRec(state, year, round, orig);
    if (!rec) return { ok: false, msg: '找不到这个选秀权' };
    if (!Array.isArray(protections) || !protections.length) return { ok: false, msg: '保护链不能为空' };
    var chain = protections.map(function (x, i) {
      var item = typeof x === 'string' ? { protection: x } : (x || {});
      return {
        year: +(item.year || (+year + i)),
        round: +(item.round || round),
        protection: item.protection || 'none'
      };
    });
    for (var i = 0; i < chain.length; i++) {
      if (!PICK_PROTECTIONS.hasOwnProperty(chain[i].protection)) return { ok: false, msg: '保护类型无效：' + chain[i].protection };
    }
    chain.sort(function (a, b) { return a.year - b.year || a.round - b.round; });
    rec.chain = chain;
    rec.protection = chain[0].protection;
    // 预建后续年份的签位，确保兑现/顺延时不会丢资产
    for (var j = 1; j < chain.length; j++) {
      var c = chain[j], q = pickRec(state, c.year, c.round, orig);
      if (!q) {
        q = { year: c.year, round: c.round, orig: orig, owner: rec.owner, protection: c.protection, chain: chain.slice(j) };
        state.picks.push(q);
      } else {
        if (q.owner === orig) q.owner = rec.owner;
        q.protection = c.protection;
        q.chain = chain.slice(j);
      }
    }
    ensurePicks(state);
    return { ok: true, msg: '已设置保护链：' + chain.map(function (c) {
      return c.year + ' ' + PICK_PROTECTION_CN[c.protection] + (c.round === 2 ? '→次轮' : '');
    }).join(' / ') };
  }

  function pickChainText(p) {
    if (!p) return '';
    if (p.chain && p.chain.length) {
      return p.chain.map(function (c) {
        return c.year + ' ' + (PICK_PROTECTION_CN[c.protection] || c.protection) + (c.round === 2 ? '次轮' : '');
      }).join(' → ');
    }
    return PICK_PROTECTION_CN[p.protection || 'none'] || '无保护';
  }

  function resolvePickProtection(state, rec, pickNo, orig) {
    var owed = rec ? (rec.owner || orig) : orig;
    if (!rec || owed === orig) return { team: orig, protected: false, chain: null };
    var chain = (rec.chain && rec.chain.length) ? rec.chain : [{ year: rec.year, round: rec.round, protection: rec.protection || 'none' }];
    var idx = 0;
    for (var i = 0; i < chain.length; i++) {
      if (chain[i].year === rec.year && chain[i].round === rec.round) { idx = i; break; }
    }
    var cur = chain[idx] || chain[0];
    var limit = PICK_PROTECTIONS[cur.protection] || 0;
    if (cur.protection === 'none' || pickNo > limit) {
      rec.conveyed = true;
      rec.resolvedSeason = state.season;
      rec.resolvedPick = pickNo;
      return { team: owed, protected: false, chain: chain };
    }
    // 保护命中：原球队保留今年的签，欠方获得保护链的下一段
    rec.conveyed = false;
    rec.protectedCount = (rec.protectedCount || 0) + 1;
    rec.owner = orig;
    rec.resolvedSeason = state.season;
    var next = chain[idx + 1] || null;
    if (next) {
      var future = pickRec(state, next.year, next.round, orig);
      if (!future) {
        future = { year: next.year, round: next.round, orig: orig, owner: owed, protection: next.protection, chain: chain.slice(idx + 1) };
        state.picks.push(future);
      } else {
        if (future.owner === orig) future.owner = owed;
        future.protection = next.protection;
        future.chain = chain.slice(idx + 1);
      }
      rec.nextPick = { year: next.year, round: next.round, orig: orig, owner: owed, protection: next.protection };
    }
    return { team: orig, protected: true, chain: chain, next: next };
  }

  function createPickSwap(state, holder, other, year, round) {
    ensurePicks(state);
    if (!state.teams[holder] || !state.teams[other] || holder === other) return { ok: false, msg: '球队无效' };
    var hp = pickRec(state, year, round, holder), op = pickRec(state, year, round, other);
    if (!hp || !op) return { ok: false, msg: '该年份/轮次没有双方签位' };
    if (hp.owner !== holder || op.owner !== other) return { ok: false, msg: '双方必须仍持有自己的首轮/次轮签才能设置互换' };
    if ((state.pickSwaps || []).some(function (s) { return s.year === +year && s.round === +round && s.holder === holder && s.a === holder && s.b === other; }))
      return { ok: false, msg: '这个互换权已经存在' };
    if (holder === state.user && state.money < 2) return { ok: false, msg: '需要 2M 现金补偿才能谈成互换权' };
    if (holder === state.user) state.money = Math.round((state.money - 2) * 100) / 100;
    var sw = {
      id: 'SW' + state.season + '-' + year + '-' + round + '-' + holder + '-' + other,
      year: +year, round: +round, a: holder, b: other, holder: holder,
      active: true, createdSeason: state.season, used: false
    };
    state.pickSwaps.push(sw);
    addNews(state, '交易', holder + ' 获得与 ' + other + ' 的 ' + year + ' 年' + (round === 1 ? '首轮' : '次轮') + '互换权');
    return { ok: true, msg: '已获得 ' + year + ' 年' + (round === 1 ? '首轮' : '次轮') + '与 ' + other + ' 的互换权（2M 现金补偿）', swap: sw };
  }

  function applyPickSwaps(state, picks, year) {
    ensurePickSwaps(state).filter(function (s) {
      return s.active && s.year === +year;
    }).forEach(function (s) {
      var pa = picks.filter(function (p) { return p.round === s.round && p.orig === s.a; })[0];
      var pb = picks.filter(function (p) { return p.round === s.round && p.orig === s.b; })[0];
      if (!pa || !pb || pa.team === pb.team) return;
      if (s.holder !== pa.team && s.holder !== pb.team) return;
      var mine = s.holder === pa.team ? pa : pb;
      var theirs = mine === pa ? pb : pa;
      if (mine.pick > theirs.pick) {
        var t = mine.team;
        mine.team = theirs.team;
        theirs.team = t;
        mine.swapped = true; theirs.swapped = true;
        s.result = { holder: s.holder, got: Math.min(pa.pick, pb.pick), gave: Math.max(pa.pick, pb.pick) };
      }
      s.used = true;
      s.usedSeason = state.season;
    });
  }

  function pickSwapList(state) {
    ensurePickSwaps(state);
    return state.pickSwaps.slice().sort(function (a, b) { return b.year - a.year || b.round - a.round; });
  }

  function draftOrder(state, year) {
    ensurePicks(state);
    var rows = standings(state).slice().sort(function (a, b) {
      if (a.pct !== b.pct) return a.pct - b.pct;
      return a.w - b.w;
    });
    var lot = rows.slice(0, 6);
    var rnd = rngFrom(((state.seed || 1) + year * 3571) >>> 0);
    // 简化乐透：倒数前 6 加权抽签
    var weighted = [];
    lot.forEach(function (r, i) { for (var k = 0; k < (6 - i) * 2; k++) weighted.push(r); });
    var lottery = [];
    while (weighted.length && lottery.length < lot.length) {
      var pick = weighted[Math.floor(rnd() * weighted.length)];
      if (lottery.indexOf(pick) < 0) lottery.push(pick);
      weighted = weighted.filter(function (x) { return x !== pick; });
    }
    var orderTeams = lottery.concat(rows.slice(6));
    var e = eraOf(state), picks = [];
    for (var r = 1; r <= (e.draftRounds || 2); r++) {
      orderTeams.forEach(function (row) {
        var rec = pickRec(state, year, r, row.abbr);
        var pickNo = picks.length + 1;
        var inRound = picks.filter(function (x) { return x.round === r; }).length + 1;
        var res = resolvePickProtection(state, rec, inRound, row.abbr);
        var protection = rec && rec.chain && rec.chain.length ? rec.chain[0].protection : (rec ? (rec.protection || 'none') : 'none');
        picks.push({
          pick: pickNo, round: r, team: res.team, orig: row.abbr,
          protection: protection, protected: !!res.protected,
          chain: rec && rec.chain ? rec.chain : null,
          swap: false
        });
      });
    }
    applyPickSwaps(state, picks, year);
    return picks;
  }

  function rookieSalary(state, pickNo) {
    return rookieScaleSalary(state, pickNo);
  }

  function currentDraftPick(state) {
    if (!state.draft || state.draft.done) return null;
    return state.draft.order[state.draft.idx] || null;
  }
  function bestProspect(state, team) {
    var roster = rosterOf(team);
    var need = {};
    ['PG', 'SG', 'SF', 'PF', 'C'].forEach(function (pos) {
      need[pos] = roster.filter(function (p) { return (p.p || '').indexOf(pos) >= 0; }).length;
    });
    var avail = state.draft.prospects.filter(function (p) { return !p.selectedBy; });
    avail.sort(function (a, b) {
      var sa = a.o + a.pot * 0.45 + (need[(a.p || 'SF').slice(0, 2)] < 3 ? 3 : 0);
      var sb = b.o + b.pot * 0.45 + (need[(b.p || 'SF').slice(0, 2)] < 3 ? 3 : 0);
      return sb - sa;
    });
    return avail[0] || null;
  }

  function assignProspect(state, prospect, team, pick) {
    if (!prospect || prospect.selectedBy) return null;
    prospect.selectedBy = team;
    prospect.draftPick = pick ? pick.pick : null;
    prospect.t = team;
    state.extraPlayers = state.extraPlayers || [];
    if (!state.extraPlayers.some(function (p) { return p.n === prospect.n; })) state.extraPlayers.push(prospect);
    state.assignments = state.assignments || {};
    state.assignments[prospect.n] = team;
    state.players[prospect.n] = state.players[prospect.n] || {
      n: prospect.n, t: team, gp: 0, gs: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, pf: 0,
      fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0
    };
    state.contracts = state.contracts || {};
    var pickNo = pick ? pick.pick : 60;
    var firstRound = !!(pick && pick.round === 1);
    var e0 = eraOf(state);
    state.contracts[prospect.n] = {
      // 首轮：真实 rookie scale（4 年，前 2 年保障，第 3/4 年球队选项）；二轮/落选：底薪
      salary: firstRound ? rookieScaleSalary(state, pickNo) : e0.minSalary,
      years: firstRound ? 4 : 1 + (pickNo <= 40 ? 1 : 0),
      type: firstRound ? 'rookie' : 'min',
      bird: true, option: firstRound, guaranteed: firstRound ? 2 : 0,
      signedSeason: state.season
    };
    state.draft.log.push({ pick: pick ? pick.pick : null, round: pick ? pick.round : null, team: team, n: prospect.n, o: prospect.o, pot: prospect.pot });
    addNews(state, '选秀', teamShort(state, team) + ' 在第 ' + (pick ? pick.pick : '?') + ' 顺位选中 ' + prospect.n + '（' + prospect.p + '，潜力 ' + prospect.grade + '）');
    return prospect;
  }

  function draftAiPick(state) {
    var pick = currentDraftPick(state);
    if (!pick) return { done: true };
    var p = bestProspect(state, pick.team);
    if (!p) { state.draft.idx++; return { done: state.draft.idx >= state.draft.order.length }; }
    assignProspect(state, p, pick.team, pick);
    state.draft.idx++;
    return { done: state.draft.idx >= state.draft.order.length, pick: pick, prospect: p };
  }

  function finishDraft(state) {
    if (!state.draft) return;
    state.draft.done = true;
    state.offseasonStage = 'freeAgency';
    prepareFreeAgency(state);
    addNews(state, '选秀', '选秀大会结束，共 ' + state.draft.log.length + ' 名新秀被选中');
  }

  function ensureDraftPreview(state) {
    if (!state) return null;
    var year = draftYearOf(state);
    if (!state.draftPreview || state.draftPreview.year !== year) {
      state.draftPreview = generateDraftClass(state, year);
      state.scout.combine = buildCombine(state);
    }
    return state.draftPreview;
  }

  function startDraft(state) {
    var year = draftYearOf(state);
    ensureDraftPreview(state);
    state.draft = {
      year: year, prospects: state.draftPreview.prospects, order: draftOrder(state, year),
      idx: 0, log: [], done: false,
      source: state.draftPreview.source, sourceLabel: state.draftPreview.sourceLabel,
      label: state.draftPreview.label,
      realCount: state.draftPreview.realCount, generatedCount: state.draftPreview.generatedCount
    };
    state.phase = 'offseason';
    state.offseasonStage = 'draft';
    return state.draft;
  }

  function draftUserPick(state, name) {
    var pick = currentDraftPick(state);
    if (!pick || pick.team !== state.user) return { ok: false, msg: '现在不是你的选秀权' };
    var p = state.draft.prospects.filter(function (x) { return x.n === name && !x.selectedBy; })[0];
    if (!p) return { ok: false, msg: '这名新秀已经不在可选名单' };
    assignProspect(state, p, state.user, pick);
    state.draft.idx++;
    // 手动选中后只模拟到下一次自己的签，不替用户续选。
    runDraft(state, true);
    return { ok: true, msg: '选中 ' + p.n + '（' + p.p + '，潜力 ' + p.grade + '）' };
  }

  // 用户明确选择“让 AI 选”时，只替当前这个签选人；随后仍停在下一个用户签。
  function draftAiUserPick(state) {
    var pick = currentDraftPick(state);
    if (!pick || pick.team !== state.user) return { ok: false, msg: '现在不是你的选秀权' };
    var r = draftAiPick(state);
    runDraft(state, true);
    if (r.prospect) return { ok: true, msg: 'AI 替你选中 ' + r.prospect.n + '（' + r.prospect.p + '，潜力 ' + r.prospect.grade + '）' };
    return { ok: true, msg: 'AI 已处理当前签位' };
  }

  function runDraft(state, stopAtUser) {
    if (!state.draft) return { done: true };
    var guard = 0;
    while (state.draft.idx < state.draft.order.length && guard++ < 200) {
      var pick = currentDraftPick(state);
      if (!pick) break;
      if (pick.team === state.user && (stopAtUser || !(state.auto && state.auto.draft))) break;
      draftAiPick(state);
    }
    if (state.draft.idx >= state.draft.order.length) finishDraft(state);
    return { done: state.draft.done, idx: state.draft.idx };
  }

  /* ================= 自由市场 ================= */
  function faPlayerByName(name) {
    var list = DATA.players || [];
    var p = list.filter(function (x) { return x.n === name; })[0];
    return p || null;
  }
  function faCatalog() {
    if (typeof window !== 'undefined' && window.NBA_FREE_AGENTS) return window.NBA_FREE_AGENTS;
    if (typeof globalThis !== 'undefined' && globalThis.NBA_FREE_AGENTS) return globalThis.NBA_FREE_AGENTS;
    return null;
  }
  function copyFaPlayer(p, usedZh) {
    var c = {};
    Object.keys(p).forEach(function (k) { c[k] = p[k]; });
    if (p.a) c.a = Object.assign({}, p.a);
    if (p.badges) c.badges = p.badges.map(function (b) { return typeof b === 'string' ? b : Object.assign({}, b); });
    if (p.badgeSnapshot) c.badgeSnapshot = p.badgeSnapshot.map(function (b) { return Object.assign({}, b); });
    var en = p.en || decodeName(p.n);
    c.en = en;
    c.n = zhUniqueOf(en, en, usedZh || {}, p.p);
    c.first = String(c.n).split('·')[0] || c.n;
    c.last = String(c.n).split('·').slice(1).join('·') || c.n;
    return c;
  }
  // 本次从六时代初始名单中删除的 5 名球员。只用于旧存档的一次性清理，
  // 之后不会再按评分阈值删除任何自由球员。
  var FA_ONE_TIME_REMOVED = {
    'Thodoris Karagiannis': 1,
    'Filip Dragić': 1,
    'Marcus McCollum': 1,
    'Amani Gabriel': 1,
    'Len Frazier': 1
  };
  function purgeOneTimeRemovedFreeAgents(state) {
    if (!state || state.faOneTimeRemoved83) return 0;
    var fa = state.freeAgency;
    var removed = {};
    var removedZh = {};
    Object.keys(FA_ONE_TIME_REMOVED).forEach(function (n) { removedZh[zhNameOf(n)] = 1; });
    function consider(n) {
      if (!n || (!FA_ONE_TIME_REMOVED[n] && !removedZh[n])) return;
      var p = faPlayerByName(n);
      if (!p || p.t || (state.assignments && state.assignments[n])) return;
      removed[n] = 1;
    }
    (state.unaffiliated || []).forEach(consider);
    if (fa && !fa.done) (fa.pool || []).forEach(consider);
    var names = Object.keys(removed);
    if (names.length) {
      state.unaffiliated = (state.unaffiliated || []).filter(function (n) { return !removed[n]; });
      state.extraPlayers = (state.extraPlayers || []).filter(function (p) { return !p || !removed[p.n]; });
      names.forEach(function (n) {
        if (state.assignments) delete state.assignments[n];
        if (state.players) delete state.players[n];
        if (state.contracts) delete state.contracts[n];
      });
      if (fa) {
        fa.pool = (fa.pool || []).filter(function (n) { return !removed[n]; });
        fa.pending = (fa.pending || []).filter(function (o) { return !removed[o.n]; });
        if (fa.counterOffers) names.forEach(function (n) { delete fa.counterOffers[n]; });
        if (fa.capHolds) names.forEach(function (n) { delete fa.capHolds[n]; });
        fa.eligibleCount = fa.pool.length;
      }
    }
    state.faOneTimeRemoved83 = true;
    return names.length;
  }
  function addUnaffiliated(state, name, reason, formerTeam) {
    if (!name) return;
    state.unaffiliated = state.unaffiliated || [];
    if (state.unaffiliated.indexOf(name) < 0) state.unaffiliated.push(name);
    var p = faPlayerByName(name);
    if (p) {
      p.t = '';
      if (reason) p.faReason = reason;
      if (formerTeam != null && formerTeam !== '') p.formerTeam = formerTeam;
    }
    if (state.assignments) state.assignments[name] = '';
    if (state.players && state.players[name]) state.players[name].t = '';
    var fa = state.freeAgency;
    if (fa && !fa.done && fa.pool && fa.pool.indexOf(name) < 0) fa.pool.push(name);
  }
  function removeUnaffiliated(state, name) {
    if (!name) return;
    state.unaffiliated = (state.unaffiliated || []).filter(function (n) { return n !== name; });
    var fa = state.freeAgency;
    if (fa && fa.pool) fa.pool = fa.pool.filter(function (n) { return n !== name; });
  }
  function mergeInitialFreeAgents(state) {
    if (state.faInitialAdded) return 0;
    var catalog = faCatalog();
    var src = catalog && catalog[state.era] ? catalog[state.era] : [];
    if (!src.length) { state.faInitialAdded = true; return 0; }
    state.unaffiliated = state.unaffiliated || [];
    state.extraPlayers = state.extraPlayers || [];
    state.assignments = state.assignments || {};
    var exists = {}, zhUsed = {};
    (state.basePlayers || []).concat(state.extraPlayers || []).forEach(function (p) {
      if (p && p.n) { exists[p.n] = 1; zhUsed[p.n] = p.en || p.n; }
    });
    var retired = {};
    (state.retired || []).forEach(function (x) {
      if (!x) return;
      if (typeof x === 'string') retired[x] = 1;
      else { if (x.n) retired[x.n] = 1; if (x.en) retired[x.en] = 1; }
    });
    var added = 0;
    src.forEach(function (p) {
      if (!p || !p.n) return;
      var en = p.en || decodeName(p.n);
      var zh = zhNameOf(en);
      if (exists[zh] || retired[en] || retired[zh]) return;
      var c = copyFaPlayer(p, zhUsed);
      c.t = '';
      c.intlFA = true;
      c.faReason = 'intl';
      c.formerTeam = '';
      state.extraPlayers.push(c);
      exists[c.n] = 1;
      state.assignments[c.n] = '';
      if (state.players && state.players[c.n]) state.players[c.n].t = '';
      addUnaffiliated(state, c.n, 'intl', '');
      added++;
    });
    state.faInitialAdded = true;
    return added;
  }

  /* 伯德年限：2 年及以上=全额伯德，1 年=早伯德，0 年=非伯德。
   * IPA 用 BirdYears / HasQualifyingOffer / NonBirdExceptionAvailable 表达同一组状态。 */
  function faBirdRights(state, p, team) {
    if (!p || !team) return null;
    var fa = state.freeAgency;
    var saved = fa && fa.birdRights && fa.birdRights[p.n];
    if (saved && saved.team === team) return saved;
    var c = state.contracts && state.contracts[p.n];
    if (!c || !state.assignments || state.assignments[p.n] !== team) return null;
    var years = c.birdYears != null ? c.birdYears : (c.type === 'rookie' ? 2 : (c.bird === false ? 1 : 2));
    return {
      n: p.n, team: team, years: years, salary: c.salary, type: c.type,
      bird: years >= FA_RULES.fullBirdYears,
      earlyBird: years === FA_RULES.earlyBirdYears,
      nonBird: years <= 0
    };
  }
  function faBirdLabel(years) {
    return years >= FA_RULES.fullBirdYears ? '伯德条款' : years === FA_RULES.earlyBirdYears ? '早伯德条款' : '非伯德条款';
  }
  function faMaxContractLength(state, p, team) {
    var r = faBirdRights(state, p, team);
    return r && r.bird ? FA_RULES.maxBirdContractLength : FA_RULES.maxContractLength;
  }
  function faCapHoldAmount(state, p, c) {
    var e = eraOf(state);
    var years = c && c.birdYears != null ? c.birdYears : (c && c.bird ? 2 : 1);
    var rate = c && c.type === 'rookie' ? FA_RULES.capHoldRookieRate
      : years >= FA_RULES.fullBirdYears ? FA_RULES.capHoldBirdRate
      : years === FA_RULES.earlyBirdYears ? FA_RULES.capHoldEarlyRate
      : FA_RULES.capHoldNonBirdRate;
    var salary = c && c.salary != null ? c.salary : freeAgentAsk(state, p);
    return round2(Math.max(e.minSalary, Math.min(e.maxSalary, salary * rate)));
  }
  function faCapHoldsForTeam(state, team, excludeName) {
    var fa = state.freeAgency;
    if (!fa || !fa.capHolds || team !== state.user) return 0;
    return round2(Object.keys(fa.capHolds).reduce(function (s, n) {
      if (n === excludeName) return s;
      return s + (fa.capHolds[n] || 0);
    }, 0));
  }
  function faExceptionLabel(how) {
    return {
      '工资帽空间': '空间', '伯德条款': '伯德', '早伯德条款': '早伯德', '非伯德条款': '非伯德',
      '中产特例': '全额中产', '迷你中产': '迷你中产', '空间特例': '空间特例', '底薪': '底薪'
    }[how] || how;
  }

  function freeAgentAsk(state, p) {
    return negotiationBand(state, p, { freeAgent: true }).ask;
  }
  function freeAgentInterest(state, p, salary, years, role, team, birdInfo) {
    team = team || state.user;
    var e = eraOf(state);
    var band = negotiationBand(state, p, { freeAgent: true });
    var ask = band.ask, floor = band.floor;
    var ratio = salary / Math.max(0.01, ask);
    var roleBonus = { core: 8, starter: 4, rotation: 0, bench: -5 }[role] || 0;
    var t = state.trust || { players: 60, agents: 55 };
    var teamRecord = state.teams && state.teams[team] ? state.teams[team] : null;
    var winPct = teamRecord && (teamRecord.w + teamRecord.l) > 0 ? teamRecord.w / (teamRecord.w + teamRecord.l) : 0.5;
    var appeal = team === state.user
      ? (teamOvr(team) - 80) * 0.55 + (state.approval - 60) * 0.18 + (t.players - 50) * 0.16 + (t.agents - 50) * 0.1
      : (teamOvr(team) - 80) * 0.45 + (winPct - 0.5) * 18;
    var winnerBonus = (winPct - FA_RULES.winnerMin) / Math.max(0.01, FA_RULES.winnerMax - FA_RULES.winnerMin) * 4;
    var yearsBonus = years >= 5 ? 5 : years >= 4 ? 4 : years >= 3 ? 3 : years === 2 ? 1 : -1;
    var rights = birdInfo || faBirdRights(state, p, team);
    var birdBonus = rights ? (rights.bird ? 7 : rights.earlyBird ? 4 : 1) : 0;
    // 报价落在「底线 floor ~ 要价 ask」之间线性折算兴趣；低于底线直接负分，可触发还价。
    var span = Math.max(0.01, ask - floor);
    var pos = (salary - floor) / span;
    var score = pos * 70 + roleBonus + appeal + winnerBonus + yearsBonus + birdBonus;
    // 低能力（<78）且年满 26 岁的实用球员，对底薪报价有中等概率接受（掷骰）；本就愿意的自然接受。
    var ovr = Number(p.o) || 70;
    var age = Number(p.age) || 27;
    var minDeal = salary <= e.minSalary + 0.01;
    var veteranMin = ovr < FA_RULES.minVeteranOvr && age > FA_RULES.minVeteranAge;
    var counter = state.freeAgency && state.freeAgency.counterOffers && state.freeAgency.counterOffers[p.n];
    var counterRound = counter ? counter.round || 1 : 0;
    var canCounter = score >= FA_RULES.counterMinInterest && score < 0 && counterRound < FA_RULES.counterRound;
    var boost = clamp(0.02 + (0 - score) / 100, FA_RULES.counterMinWageBoost, FA_RULES.counterMaxWageBoost);
    var counterSalary = canCounter ? round2(Math.min(e.maxSalary, Math.max(ask, salary * (1 + boost)))) : null;
    var accepted = score >= 0;
    var minVeteranRoll = false;
    if (minDeal && veteranMin) {
      minVeteranRoll = Math.random() < FA_RULES.minVeteranMinChance;
      accepted = accepted || minVeteranRoll;
    }
    var label = score >= 18 ? '很感兴趣' : score >= 4 ? '愿意谈' : score >= -8 ? '犹豫' : canCounter ? '可还价' : '无意';
    if (accepted && minVeteranRoll && label === '无意') label = '愿意谈';
    return {
      ask: ask, floor: floor, fair: band.fair, ratio: ratio, score: score, label: label, accepted: accepted,
      minVeteran: veteranMin && minDeal, minVeteranRoll: minVeteranRoll,
      counter: canCounter, counterSalary: counterSalary, counterYears: years,
      bird: !!(rights && rights.bird), birdLabel: rights ? faBirdLabel(rights.years) : '无伯德权'
    };
  }

  function capRoomFor(state, p, salary, team, opts) {
    team = team || state.user;
    var e = eraOf(state);
    var payroll = payrollOf(team, state);
    var holds = faCapHoldsForTeam(state, team, p ? p.n : null);
    var space = round2(e.cap - payroll - holds);
    var post = round2(payroll + salary);
    var min = e.minSalary;
    var max = e.maxSalary;
    var taxpayerMle = e.taxpayerMle != null ? e.taxpayerMle : Math.min(e.mle || 0, e.cap * 0.04);
    var roomMle = e.roomMle != null ? e.roomMle : Math.min((e.mle || 0) * 0.65, e.cap * 0.06);
    var own = !!(p && state.assignments && state.assignments[p.n] === team);
    var rights = p ? faBirdRights(state, p, team) : null;
    own = own || !!rights;

    // 底薪永远可用；这也是第二土豪线以上球队唯一的口子。
    if (salary <= min + 0.01) return { ok: true, how: '底薪', exception: 'minimum', space: space, payroll: payroll };
    if (salary <= space + 0.01) return { ok: true, how: '工资帽空间', exception: 'space', space: space, payroll: payroll };

    // 伯德 / 早伯德 / 非伯德：母队可以超帽续约，但早伯德和非伯德受第一土豪线约束。
    if (rights) {
      if (rights.bird && salary <= max + 0.01) {
        return { ok: true, how: '伯德条款', exception: 'bird', space: space, payroll: payroll, rights: rights };
      }
      if (rights.earlyBird) {
        var earlyMax = round2(Math.max(min, (rights.salary || min) * 1.75));
        if (salary <= earlyMax + 0.01 && (!e.firstApron || post <= e.firstApron + 0.01)) {
          return { ok: true, how: '早伯德条款', exception: 'earlyBird', space: space, payroll: payroll, maxSalary: earlyMax, rights: rights };
        }
      }
      if (rights.nonBird) {
        var nonMax = round2(Math.max(min, (rights.salary || min) * 1.2));
        if (salary <= nonMax + 0.01 && (!e.firstApron || post <= e.firstApron + 0.01)) {
          return { ok: true, how: '非伯德条款', exception: 'nonBird', space: space, payroll: payroll, maxSalary: nonMax, rights: rights };
        }
      }
    }

    if (e.secondApron && payroll > e.secondApron) {
      return { ok: false, msg: '已过第二土豪线，只能签底薪', space: space, payroll: payroll };
    }
    if (e.firstApron && payroll > e.firstApron) {
      if (salary <= taxpayerMle + 0.01) {
        return { ok: true, how: '迷你中产', exception: 'taxpayerMle', space: space, payroll: payroll, maxSalary: taxpayerMle };
      }
      return { ok: false, msg: '已过第一土豪线，只能用迷你中产（≤' + round1(taxpayerMle) + 'M）或底薪', space: space, payroll: payroll };
    }

    // 全额中产和空间特例会触发第一土豪线硬帽；超过硬帽的报价直接拒绝。
    if (salary <= (e.mle || 0) + 0.01) {
      if (e.firstApron && post > e.firstApron + 0.01) {
        return { ok: false, msg: '使用全额中产会触发第一土豪线硬帽（签约后 ' + round1(post) + 'M > ' + round1(e.firstApron) + 'M）', space: space, payroll: payroll };
      }
      return { ok: true, how: '中产特例', exception: 'mle', space: space, payroll: payroll, maxSalary: e.mle };
    }
    if (salary <= roomMle + 0.01) {
      if (e.firstApron && post > e.firstApron + 0.01) {
        return { ok: false, msg: '使用空间特例会触发第一土豪线硬帽', space: space, payroll: payroll };
      }
      return { ok: true, how: '空间特例', exception: 'roomMle', space: space, payroll: payroll, maxSalary: roomMle };
    }
    return {
      ok: false,
      msg: '薪资空间不足（可用空间 ' + round1(space) + 'M，全额中产 ' + round1(e.mle || 0) + 'M，迷你中产 ' + round1(taxpayerMle) + 'M）',
      space: space, payroll: payroll
    };
  }

  function unsignedPlayers(state) {
    var names = [];
    var seen = {};
    function push(n) {
      if (!n || seen[n]) return;
      seen[n] = 1;
      names.push(n);
    }
    (state.unaffiliated || []).forEach(push);
    if (state.freeAgency && !state.freeAgency.done) (state.freeAgency.pool || []).forEach(push);
    return names.map(function (n) {
      var p = faPlayerByName(n);
      if (!p || p.t) return null;
      var reason = p.faReason || (p.intlFA ? 'intl' : 'expired');
      return Object.assign({}, p, {
        ask: freeAgentAsk(state, p),
        faReason: reason,
        formerTeam: p.formerTeam || '',
        statusLabel: reason === 'intl' ? '国际球员' : reason === 'released' ? '被裁' : reason === 'undrafted' ? '落选新秀' : '到期未签'
      });
    }).filter(Boolean).sort(function (a, b) { return b.o - a.o || b.pot - a.pot; });
  }

  function signUnsigned(state, name, salary, years, role, optionType, noTradeClause) {
    var p = faPlayerByName(name);
    if (!p) return { ok: false, msg: '球员不存在' };
    if (p.t) return { ok: false, msg: '该球员已经签约' };
    if ((state.unaffiliated || []).indexOf(name) < 0) return { ok: false, msg: '该球员不在未签约名单中' };
    if (state.freeAgency && !state.freeAgency.done) {
      return offerFreeAgent(state, name, salary, years, role, optionType, noTradeClause);
    }
    if (state.phase !== 'regular') return { ok: false, msg: '只能在常规赛期间签约未签约球员' };
    if (rosterOf(state.user).length >= 18) return { ok: false, msg: '阵容已满 18 人，请先裁掉或交易腾出名额' };
    var e = eraOf(state);
    var sal = round2(Math.max(e.minSalary, Math.min(e.maxSalary, +salary || 0)));
    var maxYears = faMaxContractLength(state, p, state.user);
    var yrs = clamp(Math.round(+years || 1), 1, maxYears);
    optionType = faOptionType(optionType);
    if (yrs < 2) optionType = 'NO_OPTION';
    var room = capRoomFor(state, p, sal, state.user);
    if (!room.ok) return { ok: false, msg: room.msg, room: room };
    var it = freeAgentInterest(state, p, sal, yrs, role || 'rotation', state.user, null);
    if (!it.accepted) {
      return {
        ok: false, msg: it.counter ? '球员还价 ' + it.counterSalary.toFixed(2) + 'M / ' + (it.counterYears || yrs) + ' 年，可以接受还价或提高报价' : '球员无意接受这份报价，市场要价约 ' + it.ask.toFixed(2) + 'M',
        interest: it
      };
    }
    var res = faApplySigning(state, {
      n: name, team: state.user, salary: sal, years: yrs, role: role || 'rotation',
      how: room.how + '（赛季中）', exception: room.exception || 'space', birdYears: 0, stage: 'inSeason',
      optionType: optionType, noTradeClause: !!noTradeClause
    });
    if (!res || res.ok === false) return res || { ok: false, msg: '签约失败' };
    syncData(state);
    return { ok: true, msg: '赛季中签下 ' + name + '：' + sal.toFixed(2) + 'M × ' + yrs + ' 年（' + room.how + '）' + (optionType !== 'NO_OPTION' ? ' · ' + faOptionLabel(optionType) : '') };
  }

  function clearExtensionFields(c) {
    if (!c) return;
    c.extensionLength = 0;
    c.extensionSalary = null;
    c.extensionOption = 'NO_OPTION';
    c.extensionNoTradeClause = false;
    c.extensionStartSeason = null;
    c.extensionStatus = '';
  }

  function extensionSalaryValue(c) {
    var sal = Number(c && c.extensionSalary);
    return isFinite(sal) && sal > 0 ? round2(sal) : 0;
  }

  // 提前续约在当前合同最后一年结束后接续。原实现只在 office-model 里推进合同，
  // 联盟层的 prepareFreeAgency 会把到期合同直接清空，导致续约薪水从未进入工资帽。
  function activateExtensionContract(state, name, team, c) {
    if (!state || !c) return false;
    var years = Math.max(0, Math.round(Number(c.extensionLength) || 0));
    var salary = extensionSalaryValue(c);
    if (!years || !salary) { clearExtensionFields(c); return false; }
    var option = c.extensionOption || 'NO_OPTION';
    var start = Number(c.extensionStartSeason);
    if (!isFinite(start) || start <= 0) start = state.season || 1;
    c.salary = salary;
    c.years = years;
    c.type = 'extension';
    c.optionType = option;
    c.option = option === 'TEAM_OPTION' || option === 'PLAYER_OPTION';
    c.noTradeClause = !!c.extensionNoTradeClause;
    c.bird = true;
    c.qo = false;
    c.signedSeason = start;
    clearExtensionFields(c);
    if (team) {
      state.assignments = state.assignments || {};
      state.assignments[name] = team;
      var p = faPlayerByName(name);
      if (p) p.t = team;
      if (state.players[name]) state.players[name].t = team;
      addNews(state, '续约', teamShort(state, team) + ' 与 ' + name + ' 的提前续约生效：' +
        salary.toFixed(1) + 'M × ' + years + ' 年');
    }
    return true;
  }

  // 读档时修复旧版本留下的“续约已签、但球员已被放进自由市场”的存档。
  function reconcileExtensions(state) {
    if (!state || !state.contracts) return 0;
    var season = Number(state.season) || 1;
    var fa = state.freeAgency && !state.freeAgency.done ? state.freeAgency : null;
    var signed = {};
    if (fa) (fa.signings || []).forEach(function (x) { if (x && x.n) signed[x.n] = 1; });
    var restored = 0;
    Object.keys(state.contracts).forEach(function (n) {
      var c = state.contracts[n];
      if (!c || !(Number(c.extensionLength) > 0)) return;
      if (signed[n]) { clearExtensionFields(c); return; }
      if (!extensionSalaryValue(c)) { clearExtensionFields(c); return; }
      var team = state.assignments[n] || '';
      var inPool = !!(fa && (fa.pool || []).indexOf(n) >= 0);
      var yearsLeft = Number(c.years) || 0;
      if (team && yearsLeft <= 0) {
        if (activateExtensionContract(state, n, team, c)) restored++;
        return;
      }
      if (!team && inPool) {
        var rights = fa.birdRights && fa.birdRights[n];
        var rteam = rights && rights.team;
        if (rteam && state.teams && state.teams[rteam]) {
          fa.pool = (fa.pool || []).filter(function (x) { return x !== n; });
          fa.options = (fa.options || []).filter(function (x) { return x.n !== n; });
          fa.qo = (fa.qo || []).filter(function (x) { return x.n !== n; });
          fa.pending = (fa.pending || []).filter(function (x) { return x.n !== n; });
          if (fa.counterOffers) delete fa.counterOffers[n];
          if (fa.capHolds) delete fa.capHolds[n];
          fa.eligibleCount = fa.pool.length;
          if (activateExtensionContract(state, n, rteam, c)) restored++;
        }
        return;
      }
      if (!team && !inPool && yearsLeft <= 0) {
        // 已被裁掉/退役，待生效的续约随之作废。
        clearExtensionFields(c);
      }
    });
    if (restored) syncData(state);
    return restored;
  }

  function prepareFreeAgency(state) {
    purgeOneTimeRemovedFreeAgents(state);
    if (state.freeAgency && !state.freeAgency.done) {
      reconcileExtensions(state);
      return state.freeAgency;
    }
    ensureContracts(state);
    var e = eraOf(state);
    var expired = [];
    var rightsLog = {};
    var priorTeam = {};
    Object.keys(state.contracts).forEach(function (n) {
      var c = state.contracts[n], p = faPlayerByName(n);
      if (!p || !c) return;
      var team = state.assignments[n] || '';
      priorTeam[n] = team;
      if (c.birdYears == null) c.birdYears = c.type === 'rookie' ? 2 : (c.bird === false ? 1 : 2);
      // 当前赛季结束后，球员在同一支球队的伯德年限 +1。
      c.birdYears = Math.min(6, (c.birdYears || 0) + 1);
      var yearsLeft = c.years == null ? 1 : Math.max(0, Math.round(Number(c.years) || 0));
      // 最后一年结束：有提前续约就直接接续新合同，不能把球员放进自由市场。
      if (yearsLeft <= 1 && Number(c.extensionLength) > 0) {
        if (team && activateExtensionContract(state, n, team, c)) return;
        if (!team) clearExtensionFields(c);
      }
      c.years = yearsLeft - 1;
      if (c.years <= 0) {
        expired.push(n);
        if (team) {
          rightsLog[n] = {
            n: n, team: team, years: c.birdYears, salary: c.salary, type: c.type,
            bird: c.birdYears >= FA_RULES.fullBirdYears,
            earlyBird: c.birdYears === FA_RULES.earlyBirdYears,
            nonBird: c.birdYears <= 0
          };
        }
      }
    });
    // 先建立完整的到期球员池：全联盟所有到期合同都先进入市场，
    // 不在 prepare 阶段替任何球队（包括 AI）提前续约。
    var pool = expired.slice();
    // 未签约球员区：国际队初始名单、被裁球员、往年到期无人签约者常驻。
    state.unaffiliated = (state.unaffiliated || []).filter(function (n) { return !!faPlayerByName(n); });
    state.unaffiliated.forEach(function (n) {
      if (pool.indexOf(n) < 0) pool.push(n);
    });
    expired.forEach(function (n) {
      var p = faPlayerByName(n);
      if (!p) return;
      if (!p.faReason || p.faReason === 'intl') p.faReason = 'expired';
      if (p.formerTeam == null) p.formerTeam = priorTeam[n] || '';
    });
    var options = [];
    var qo = [];
    var capHolds = {};
    expired.forEach(function (n) {
      var c = state.contracts[n], p = faPlayerByName(n);
      if (!c || !p) return;
      var team = priorTeam[n] || state.assignments[n] || '';
      var rights = rightsLog[n];
      if (team === state.user && c.option) {
        options.push({ n: n, salary: c.salary, age: p.age, o: p.o, pot: p.pot, decision: null, optionType: c.optionType || 'TEAM_OPTION' });
      }
      if (team === state.user && p.age <= 25 && (c.type === 'rookie' || (rights && rights.years <= 2))) {
        qo.push({
          n: n, salary: round2(Math.min(e.maxSalary, Math.max(e.minSalary, (c.salary || e.minSalary) * FA_RULES.qualifyingOfferRate))),
          status: '未报价', ask: freeAgentAsk(state, p), birdYears: rights ? rights.years : 0
        });
      }
      if (team === state.user) capHolds[n] = faCapHoldAmount(state, p, c);
    });
    // 只有现实选秀名单里的落选新秀进入自由市场；动态生成的新秀不伪装成真实自由球员。
    if (state.draft && state.draft.source === 'real') {
      (state.draft.prospects || []).forEach(function (p) {
        if (p.selectedBy) return;
        p.t = '';
        p.faReason = 'undrafted';
        p.formerTeam = '';
        p.intlFA = false;
        state.extraPlayers = state.extraPlayers || [];
        if (!state.extraPlayers.some(function (x) { return x.n === p.n; })) state.extraPlayers.push(p);
        state.assignments[p.n] = '';
        state.players[p.n] = state.players[p.n] || { n: p.n, t: '', gp: 0, gs: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, pf: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 };
        state.contracts[p.n] = { salary: e.minSalary, years: 1, type: 'min', bird: false, birdYears: 0, option: false, signedSeason: state.season };
        pool.push(p.n);
      });
    }
    pool = pool.filter(function (v, i, a) { return a.indexOf(v) === i; });
    // 到期球员先全部清空归属；伯德权和薪资占位留在 freeAgency 里。
    // 这样工资帽计算看到的是“自由球员”，而不是仍然占着母队名额。
    pool.forEach(function (n) {
      state.assignments[n] = '';
      var p = faPlayerByName(n);
      if (p) p.t = '';
      if (state.players[n]) state.players[n].t = '';
    });
    state.freeAgency = {
      pool: pool, eligibleCount: pool.length, realPool: true,
      signings: [], pending: [], counterOffers: {}, birdRights: rightsLog,
      stage: FA_RULES.phaseMoratorium, stageLabel: FA_PHASE_CN.moratorium,
      done: false, options: options, qo: qo, capHolds: capHolds
    };
    syncData(state);
    return state.freeAgency;
  }

  function faContractType(room) {
    if (room && room.exception === 'minimum') return 'min';
    if (room && (room.exception === 'bird' || room.exception === 'earlyBird' || room.exception === 'nonBird')) return 'bird';
    return 'veteran';
  }

  function faOptionType(value) {
    return value === 'TEAM_OPTION' || value === 'PLAYER_OPTION' ? value : 'NO_OPTION';
  }
  function faOptionLabel(value) {
    return value === 'TEAM_OPTION' ? '球队选项' : value === 'PLAYER_OPTION' ? '球员选项' : '无选项';
  }

  function faApplySigning(state, offer) {
    var p = faPlayerByName(offer.n);
    if (!p) return { ok: false, msg: '球员不存在' };
    var team = offer.team || state.user;
    var birdYears = offer.birdYears != null ? offer.birdYears
      : offer.exception === 'bird' ? 2 : offer.exception === 'earlyBird' ? 1 : 0;
    var optionType = faOptionType(offer.optionType || (offer.option ? 'TEAM_OPTION' : 'NO_OPTION'));
    if ((+offer.years || 1) < 2) optionType = 'NO_OPTION';
    state.assignments[offer.n] = team;
    p.t = team;
    p.faReason = '';
    p.formerTeam = '';
    removeUnaffiliated(state, offer.n);
    state.contracts[offer.n] = {
      salary: offer.salary, years: offer.years, type: faContractType(offer),
      bird: birdYears >= FA_RULES.fullBirdYears, birdYears: birdYears,
      option: optionType !== 'NO_OPTION', optionType: optionType,
      noTradeClause: !!offer.noTradeClause, signedSeason: state.season
    };
    if (state.players[offer.n]) state.players[offer.n].t = team;
    var fa = state.freeAgency;
    if (fa) {
      if (fa.pool) fa.pool = fa.pool.filter(function (n) { return n !== offer.n; });
      if (fa.capHolds) delete fa.capHolds[offer.n];
      if (fa.counterOffers) delete fa.counterOffers[offer.n];
      if (fa.birdRights) delete fa.birdRights[offer.n];
      fa.signings = fa.signings || [];
      fa.signings.push({
        n: offer.n, team: team, salary: offer.salary, years: offer.years,
        role: offer.role, how: offer.how, exception: offer.exception || 'space', stage: offer.stage || '',
        optionType: optionType, noTradeClause: !!offer.noTradeClause
      });
    }
    if (team === state.user) {
      state.trust = state.trust || { owner: 60, players: 60, agents: 55 };
      state.trust.players = clamp(state.trust.players + (offer.role === 'core' || offer.role === 'starter' ? 2 : 0.8), 5, 99);
      state.trust.agents = clamp(state.trust.agents + 1, 5, 99);
      addNews(state, offer.pending ? '口头协议' : '签约',
        teamShort(state, team) + (offer.pending ? ' 与 ' : ' 签下 ') + offer.n +
        '：' + offer.salary + 'M × ' + offer.years + ' 年（' + offer.how + '）' +
        (optionType !== 'NO_OPTION' ? ' · ' + faOptionLabel(optionType) : '') +
        (offer.noTradeClause ? ' · NTC' : ''));
    }
    return { ok: true };
  }

  function offerFreeAgent(state, name, salary, years, role, optionType, noTradeClause) {
    var fa = state.freeAgency;
    if (!fa || fa.done) return { ok: false, msg: '自由市场尚未开启' };
    if (fa.pool.indexOf(name) < 0) {
      if ((fa.pending || []).some(function (x) { return x.n === name; })) return { ok: false, msg: name + ' 已在口头协议名单，等待莫拉托里姆确认' };
      return { ok: false, msg: '这名球员不在自由市场' };
    }
    var q = (fa.qo || []).filter(function (x) { return x.n === name; })[0];
    if (q && q.status === '未报价') return { ok: false, msg: name + ' 是受限制自由球员，必须先开出资质报价' };
    var p = faPlayerByName(name);
    if (!p) return { ok: false, msg: '球员不存在' };
    var e = eraOf(state);
    salary = round2(Math.max(e.minSalary, Math.min(e.maxSalary, +salary || 0)));
    years = clamp(Math.round(+years || 1), 1, faMaxContractLength(state, p, state.user));
    optionType = faOptionType(optionType);
    if (years < 2) optionType = 'NO_OPTION';
    if (rosterOf(state.user).length >= 18) return { ok: false, msg: '阵容已满（18 人）' };
    var room = capRoomFor(state, p, salary, state.user);
    if (!room.ok) return { ok: false, msg: room.msg, room: room };
    var rights = faBirdRights(state, p, state.user);
    var it = freeAgentInterest(state, p, salary, years, role, state.user, rights);
    if (!it.accepted) {
      if (it.counter) {
        var prev = fa.counterOffers && fa.counterOffers[name];
        fa.counterOffers = fa.counterOffers || {};
        fa.counterOffers[name] = {
          n: name, salary: it.counterSalary, years: it.counterYears, role: role,
          round: (prev ? prev.round : 0) + 1, ask: it.ask
        };
        return {
          ok: false, counter: true, interest: it,
          msg: p.n + ' 还价 ' + it.counterSalary + 'M/年（第 ' + fa.counterOffers[name].round + ' 轮；你出 ' + salary + 'M，' + it.label + '）'
        };
      }
      return { ok: false, msg: p.n + ' 拒绝：要价 ' + it.ask + 'M/年（你出 ' + salary + 'M，' + it.label + '）', interest: it };
    }
    var offer = {
      n: name, team: state.user, salary: salary, years: years, role: role,
      how: room.how, exception: room.exception,
      birdYears: room.exception === 'bird' ? Math.max(2, rights ? rights.years : 2)
        : room.exception === 'earlyBird' ? 1 : 0,
      pending: fa.stage === FA_RULES.phaseMoratorium,
      optionType: optionType, noTradeClause: !!noTradeClause
    };
    if (fa.stage === FA_RULES.phaseMoratorium) {
      fa.pending = fa.pending || [];
      fa.pending.push(offer);
      fa.pool = fa.pool.filter(function (n) { return n !== name; });
      if (fa.capHolds) delete fa.capHolds[name];
      addNews(state, '口头协议', teamShort(state, state.user) + ' 与 ' + name + ' 达成口头协议：' + salary + 'M × ' + years + ' 年' + (optionType !== 'NO_OPTION' ? ' · ' + faOptionLabel(optionType) : '') + '，等待莫拉托里姆确认');
      syncData(state);
      return { ok: true, pending: true, msg: '与 ' + name + ' 达成口头协议，确认莫拉托里姆后正式签约', interest: it, room: room };
    }
    var applied = faApplySigning(state, offer);
    if (!applied.ok) return applied;
    syncData(state);
    return { ok: true, msg: '签下 ' + name + '：' + salary + 'M × ' + years + ' 年（' + room.how + '）' + (optionType !== 'NO_OPTION' ? ' · ' + faOptionLabel(optionType) : ''), interest: it, room: room };
  }

  function acceptCounterOffer(state, name) {
    var fa = state.freeAgency;
    if (!fa || fa.done) return { ok: false, msg: '自由市场尚未开启' };
    var c = fa.counterOffers && fa.counterOffers[name];
    if (!c) return { ok: false, msg: '没有这名球员的还价' };
    var p = faPlayerByName(name);
    if (!p) return { ok: false, msg: '球员不存在' };
    var room = capRoomFor(state, p, c.salary, state.user);
    if (!room.ok) return { ok: false, msg: room.msg };
    var maxYears = faMaxContractLength(state, p, state.user);
    var years = clamp(c.years || 1, 1, maxYears);
    var offer = {
      n: name, team: state.user, salary: c.salary, years: years, role: c.role || 'rotation',
      how: room.how, exception: room.exception,
      birdYears: room.exception === 'bird' ? Math.max(2, (faBirdRights(state, p, state.user) || {}).years || 2)
        : room.exception === 'earlyBird' ? 1 : 0,
      pending: fa.stage === FA_RULES.phaseMoratorium
    };
    if (fa.stage === FA_RULES.phaseMoratorium) {
      fa.pending = fa.pending || [];
      fa.pending.push(offer);
      fa.pool = fa.pool.filter(function (n) { return n !== name; });
      if (fa.capHolds) delete fa.capHolds[name];
      delete fa.counterOffers[name];
      addNews(state, '口头协议', teamShort(state, state.user) + ' 接受 ' + name + ' 的还价，达成口头协议');
      syncData(state);
      return { ok: true, pending: true, msg: '接受还价，口头协议等待莫拉托里姆确认' };
    }
    var applied = faApplySigning(state, offer);
    if (!applied.ok) return applied;
    syncData(state);
    return { ok: true, msg: '接受 ' + name + ' 的还价：' + c.salary + 'M × ' + years + ' 年' };
  }

  function confirmMoratorium(state) {
    var fa = state.freeAgency;
    if (!fa || fa.done) return { ok: false, msg: '自由市场尚未开启' };
    if (fa.stage !== FA_RULES.phaseMoratorium) return { ok: false, msg: '已经过了莫拉托里姆阶段' };
    var pending = (fa.pending || []).slice();
    fa.pending = [];
    var signed = 0, failed = [];
    pending.forEach(function (o) {
      var p = faPlayerByName(o.n);
      var room = p ? capRoomFor(state, p, o.salary, o.team) : { ok: false, msg: '球员不存在' };
      if (!room.ok) {
        failed.push(o.n + '：' + (room.msg || '签约失败'));
        fa.pool.push(o.n);
        return;
      }
      o.how = room.how;
      o.exception = room.exception;
      o.pending = false;
      var r = faApplySigning(state, o);
      if (r.ok) signed++; else { failed.push(o.n + '：' + r.msg); fa.pool.push(o.n); }
    });
    fa.stage = FA_RULES.phaseOffers;
    fa.stageLabel = FA_PHASE_CN.offers;
    fa.pool = fa.pool.filter(function (v, i, a) { return a.indexOf(v) === i; });
    addNews(state, '联盟', '莫拉托里姆结束：' + signed + ' 份口头协议正式生效，进入自由市场报价阶段');
    syncData(state);
    return {
      ok: true, signed: signed, failed: failed,
      msg: '莫拉托里姆结束，正式签约 ' + signed + ' 人' + (failed.length ? '；' + failed.length + ' 人因空间/规则失败回到市场' : '')
    };
  }

  function cancelPendingSigning(state, name) {
    var fa = state.freeAgency;
    if (!fa || !fa.pending) return { ok: false, msg: '没有待确认协议' };
    var o = fa.pending.filter(function (x) { return x.n === name; })[0];
    if (!o) return { ok: false, msg: '没有这名球员的口头协议' };
    fa.pending = fa.pending.filter(function (x) { return x.n !== name; });
    if (fa.pool.indexOf(name) < 0) fa.pool.push(name);
    var p = faPlayerByName(name), c = state.contracts[name];
    if (p && c && faBirdRights(state, p, state.user)) fa.capHolds[name] = faCapHoldAmount(state, p, c);
    syncData(state);
    return { ok: true, msg: '已撤回 ' + name + ' 的口头协议' };
  }

  function resolveTeamOption(state, name, accept) {
    var fa = state.freeAgency;
    if (!fa || !fa.options) return { ok: false, msg: '没有球队选项' };
    var o = fa.options.filter(function (x) { return x.n === name; })[0];
    if (!o || o.decision) return { ok: false, msg: '选项不存在或已决定' };
    o.decision = !!accept;
    if (accept) {
      state.assignments[name] = state.user;
      var p = DATA.players.filter(function (x) { return x.n === name; })[0];
      if (p) p.t = state.user;
      var rights = faBirdRights(state, p, state.user);
      var birdYears = Math.max(2, rights ? rights.years : 2);
      var prev = state.contracts[name] || {};
      state.contracts[name] = Object.assign({}, prev, {
        salary: Math.max(eraOf(state).minSalary, round2(o.salary * 1.05)), years: 1,
        type: 'option', bird: true, birdYears: birdYears, option: false, optionType: 'NO_OPTION',
        signedSeason: state.season
      });
      fa.pool = fa.pool.filter(function (n) { return n !== name; });
      if (fa.capHolds) delete fa.capHolds[name];
      addNews(state, '续约', teamShort(state, state.user) + ' 执行 ' + name + ' 的球队选项');
    } else {
      var p2 = DATA.players.filter(function (x) { return x.n === name; })[0];
      state.assignments[name] = '';
      if (p2) p2.t = '';
      if (state.players[name]) state.players[name].t = '';
      if (state.contracts[name]) clearExtensionFields(state.contracts[name]);
      if (fa.capHolds) delete fa.capHolds[name];
      addNews(state, '流言', teamShort(state, state.user) + ' 拒绝执行 ' + name + ' 的球队选项，球员进入自由市场');
    }
    syncData(state);
    return { ok: true, msg: accept ? '已执行 ' + name + ' 的球队选项' : '已放弃 ' + name + ' 的球队选项' };
  }

  function makeQualifyingOffer(state, name) {
    var fa = state.freeAgency;
    if (!fa || !fa.qo) return { ok: false, msg: '没有资质报价名单' };
    var q = fa.qo.filter(function (x) { return x.n === name; })[0];
    if (!q || q.status !== '未报价') return { ok: false, msg: '已经报过价' };
    q.status = '已报价';
    q.offeredDay = state.day;
    if (state.contracts[name]) state.contracts[name].qo = true;
    addNews(state, '签约', teamShort(state, state.user) + ' 向 ' + name + ' 开出资质报价 ' + q.salary + 'M，成为受限制自由球员');
    return { ok: true, msg: name + ' 已获得资质报价，成为 RFA' };
  }

  function capHoldTotal(state) {
    var fa = state.freeAgency;
    if (!fa || !fa.capHolds) return 0;
    return round2(Object.keys(fa.capHolds).reduce(function (s, n) { return s + (fa.capHolds[n] || 0); }, 0));
  }

  function aiReSignOwn(state, includeUser) {
    var fa = state.freeAgency;
    if (!fa || fa.done) return 0;
    var e = eraOf(state);
    var signed = 0;
    Object.keys(state.teams).forEach(function (ab) {
      var isUser = ab === state.user;
      if (isUser && !(includeUser && state.auto && state.auto.reSign)) return;
      var maxKeep = isUser ? 3 : 5;
      var own = Object.keys(fa.birdRights || {}).filter(function (n) {
        return fa.birdRights[n].team === ab && fa.pool.indexOf(n) >= 0;
      }).sort(function (a, b) {
        var pa = faPlayerByName(a), pb = faPlayerByName(b);
        return (pb ? pb.o : 0) - (pa ? pa.o : 0);
      });
      own.slice(0, maxKeep).forEach(function (n) {
        if (fa.pool.indexOf(n) < 0) return;
        // 超过 18 人的硬上限不再续约；AI 也不能靠自由市场无限堆人。
        if (rosterOf(ab).length >= 18) return;
        var p = faPlayerByName(n);
        var rights = p ? faBirdRights(state, p, ab) : null;
        if (!p || !rights) return;
        var salary = Math.max(e.minSalary, round2(Math.min(e.maxSalary, freeAgentAsk(state, p) * 0.98)));
        var room = capRoomFor(state, p, salary, ab);
        if (!room.ok) return;
        var applied = faApplySigning(state, {
          n: n, team: ab, salary: salary, years: rights.bird ? 3 : 2, role: 'rotation',
          how: room.how, exception: room.exception,
          birdYears: room.exception === 'bird' ? Math.max(2, rights.years || 2)
            : room.exception === 'earlyBird' ? 1 : 0,
          stage: 'resign'
        });
        if (applied.ok) signed++;
      });
    });
    return signed;
  }

  function aiFreeAgency(state, includeUser) {
    var fa = state.freeAgency;
    if (!fa || fa.done) return 0;
    if (fa.stage === FA_RULES.phaseMoratorium) return 0;
    // 先让各队处理自己的伯德权到期球员：不是提前续约，而是在自由市场阶段
    // 球员已经完整出现在市场后，AI 才做出留人决定。
    var resigned = aiReSignOwn(state, includeUser);
    var e = eraOf(state);
    var signed = 0, teamSigns = {};
    var names = fa.pool.slice().sort(function (a, b) {
      var pa = faPlayerByName(a), pb = faPlayerByName(b);
      return (pb ? pb.o : 0) - (pa ? pa.o : 0);
    });
    function teamNeed(ab) {
      var rs = rosterOf(ab);
      var need = 0;
      ['PG', 'SG', 'SF', 'PF', 'C'].forEach(function (pos) {
        var count = rs.filter(function (p) { return (p.p || '').indexOf(pos) >= 0; }).length;
        if (count < 3) need += 3 - count;
      });
      return need;
    }
    names.forEach(function (n) {
      if (fa.pool.indexOf(n) < 0) return;
      if ((fa.options || []).some(function (x) { return x.n === n && !x.decision; })) return;
      if ((fa.qo || []).some(function (x) { return x.n === n; })) return;
      var p = faPlayerByName(n);
      if (!p) return;
      var teams = Object.keys(state.teams).filter(function (ab) {
        return ab !== state.user || (includeUser && state.auto && state.auto.freeAgency);
      });
      teams.sort(function (a, b) {
        var needDiff = teamNeed(b) - teamNeed(a);
        if (needDiff) return needDiff;
        return payrollOf(a, state) - payrollOf(b, state);
      });
      for (var i = 0; i < teams.length; i++) {
        var ab = teams[i];
        if (rosterOf(ab).length >= FA_RULES.targetRosterSize) continue;
        if ((teamSigns[ab] || 0) >= FA_RULES.faTargetNumPlayers) continue;
        var ask = freeAgentAsk(state, p);
        var sal = Math.min(e.maxSalary, ask);
        var room = capRoomFor(state, p, sal, ab);
        if (!room.ok) continue;
        var rights = faBirdRights(state, p, ab);
        var years = 1 + Math.floor((state.n + i) % 3);
        var applied = faApplySigning(state, {
          n: n, team: ab, salary: sal, years: years, role: 'rotation',
          how: room.how, exception: room.exception,
          birdYears: room.exception === 'bird' ? Math.max(2, rights ? rights.years : 2)
            : room.exception === 'earlyBird' ? 1 : 0,
          stage: 'offers'
        });
        if (!applied.ok) continue;
        teamSigns[ab] = (teamSigns[ab] || 0) + 1;
        signed++;
        break;
      }
    });
    syncData(state);
    return signed + resigned;
  }

  function releasePlayer(state, name) {
    var p = DATA.players.filter(function (x) { return x.n === name; })[0];
    if (!p || p.t !== state.user) return { ok: false, msg: '只能裁掉自己队的球员' };
    if (rosterOf(state.user).length <= 12) return { ok: false, msg: '阵容不能少于 12 人' };
    state.assignments[name] = '';
    p.t = '';
    if (state.players[name]) state.players[name].t = '';
    if (state.contracts[name]) {
      state.contracts[name].years = 0;
      clearExtensionFields(state.contracts[name]);
    }
    addUnaffiliated(state, name, 'released', state.user);
    if (state.roles) delete state.roles[name];
    if (state.minutes) delete state.minutes[name];
    if (state.injuries) delete state.injuries[name];
    if (state.injuryDetails) delete state.injuryDetails[name];
    addNews(state, '球队', teamShort(state, state.user) + ' 裁掉 ' + name + '，球员进入自由市场');
    syncData(state);
    return { ok: true, msg: '已裁掉 ' + name };
  }

  function trimRoster(state, abbr, max) {    var rs = rosterOf(abbr);
    if (rs.length <= max) return [];
    var cut = rs.slice(max);
    cut.forEach(function (p) {
      state.assignments[p.n] = '';
      p.t = '';
      if (state.players[p.n]) state.players[p.n].t = '';
      if (state.contracts[p.n]) {
        state.contracts[p.n].years = 0;
        clearExtensionFields(state.contracts[p.n]);
      }
      addUnaffiliated(state, p.n, 'released', abbr);
    });
    if (abbr === state.user) addNews(state, '球队', teamName(state, abbr) + ' 阵容超过 ' + max + ' 人，裁掉/下放 ' + cut.map(function (p) { return p.n; }).join('、'));
    return cut.map(function (p) { return p.n; });
  }

  function fillRoster(state, abbr) {    var e = eraOf(state), rnd = rngFrom(((state.seed || 1) + abbr.charCodeAt(0) * 131 + state.season) >>> 0);
    var guard = 0;
    var have = Object.keys(state.assignments || {}).filter(function (n) { return state.assignments[n] === abbr; }).length;
    while (have < 12 && guard++ < 8) {
      var p = makeProspect(rnd, { age: 23 + Math.floor(rnd() * 7), o: 62 + Math.floor(rnd() * 8) });
      p.t = abbr; p.pot = p.o + 2; p.from = '补强';
      state.extraPlayers = state.extraPlayers || [];
      state.extraPlayers.push(p);
      state.assignments[p.n] = abbr;
      have++;
      state.players[p.n] = { n: p.n, t: abbr, gp: 0, gs: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, pf: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 };
      state.contracts[p.n] = { salary: e.minSalary, years: 1, type: 'min', bird: false, option: false };
    }
  }

  function finishFreeAgency(state) {
    if (state.freeAgency && !state.freeAgency.done) {
      if (state.freeAgency.stage === FA_RULES.phaseMoratorium) confirmMoratorium(state);
      (state.freeAgency.options || []).forEach(function (o) {
        if (!o.decision) resolveTeamOption(state, o.n, (o.o || 0) >= 75);
      });
      (state.freeAgency.qo || []).forEach(function (q) {
        var p = faPlayerByName(q.n);
        var c = state.contracts[q.n];
        if (q.status === '已报价' && c && !(c.years > 0) && c.qo) {
          // 资质报价到期未收到外部报价：按 QO 年薪自动留队一年，避免到期合同悬空。
          c.salary = q.salary;
          c.years = 1;
          c.type = 'qualifying';
          c.qo = false;
          c.birdYears = q.birdYears || c.birdYears || 0;
          c.bird = c.birdYears >= FA_RULES.fullBirdYears;
          c.signedSeason = state.season;
          state.assignments[q.n] = state.user;
          if (p) p.t = state.user;
          if (state.players[q.n]) state.players[q.n].t = state.user;
          state.freeAgency.pool = state.freeAgency.pool.filter(function (n) { return n !== q.n; });
          state.freeAgency.signings.push({
            n: q.n, team: state.user, salary: q.salary, years: 1,
            role: 'rotation', how: '资质报价留队', exception: 'qualifying', stage: 'offers'
          });
          addNews(state, '签约', teamShort(state, state.user) + ' 的受限制自由球员 ' + q.n + ' 接受资质报价，留队一年');
          return;
        }
        if (q.status !== '未报价') return;
        state.assignments[q.n] = '';
        if (p) p.t = '';
        if (state.players[q.n]) state.players[q.n].t = '';
        if (state.freeAgency.capHolds) delete state.freeAgency.capHolds[q.n];
      });
      aiFreeAgency(state, true);
      Object.keys(state.teams).forEach(function (ab) { fillRoster(state, ab); });
      // 仍未签约的到期/国际球员继续留在“未签约球员”区，下一季不会凭空消失。
      (state.freeAgency.pool || []).forEach(function (n) {
        var p = faPlayerByName(n);
        if (!p || p.t) return;
        var reason = p.faReason === 'released' || p.faReason === 'undrafted' || p.faReason === 'intl'
          ? p.faReason : 'expired';
        addUnaffiliated(state, n, reason, p.formerTeam || '');
      });
      state.freeAgency.pending = [];
      state.freeAgency.stage = 'done';
      state.freeAgency.stageLabel = '已结束';
      state.freeAgency.done = true;
      state.offseasonStage = 'ready';
      syncData(state);
      // 自由市场结束即结算下一季成长/衰退，供“球员进步”界面在休赛期直接展示。
      if (!state.progressionApplied) {
        state.progressionApplied = true;
        state.progressionSeason = state.season + 1;
        agePlayers(state, state.progressionSeason);
      }
    }
    return state.freeAgency;
  }

  /* ================= GM 场景 / 信任 / 自动化 ================= */
  function scenarioFor(state, abbr) {
    var e = eraOf(state);
    var payroll = payrollOf(abbr, state);
    var ovr = teamOvr(abbr);
    var star = rosterOf(abbr)[0];
    var space = round1(e.cap - payroll);
    var picks = (state.picks || []).filter(function (p) { return p.owner === abbr; }).length;
    var type, title, objective;
    if (e.secondApron && payroll > e.secondApron) {
      type = 'capHell'; title = '第二土豪线困局';
      objective = '在不越过第二土豪线的前提下，把薪资降到第一土豪线以下，并保住季后赛席位。';
    } else if (ovr >= 88) {
      type = 'contender'; title = '争冠窗口';
      objective = '阵容已是争冠级，老板要求至少打进分区决赛；补强只能用中产和底薪。';
    } else if (ovr >= 84) {
      type = 'winNow'; title = '赢在当下';
      objective = '围绕 ' + (star ? star.n : '核心') + ' 冲击第二轮，必要时用未来选秀权换即战力。';
    } else if (ovr >= 80) {
      type = 'retool'; title = '重塑轮换';
      objective = '清理溢价合同，给年轻球员时间，目标附加赛/季后赛。';
    } else {
      type = 'rebuild'; title = '重建起步';
      objective = '积累选秀权与年轻资产，不追求本季战绩，保护乐透签。';
    }
    return {
      team: abbr, type: type, title: title, objective: objective,
      payroll: payroll, capSpace: space, ovr: ovr, star: star ? star.n : '—', picks: picks,
      difficulty: type === 'capHell' ? '地狱' : type === 'rebuild' ? '困难' : type === 'contender' ? '普通' : '进阶'
    };
  }

  function previewScenario(abbr, eraKey) {
    var e = ERAS[eraKey] || ERAS.modern2026;
    var ps = (DATA.players || []).filter(function (p) { return p.t === abbr; });
    var ovr = Math.round(ps.slice(0, 5).reduce(function (a, p) { return a + p.o; }, 0) / Math.max(1, Math.min(5, ps.length)));
    var payroll = round1(ps.reduce(function (s, p) { return s + marketValueForEra(eraKey, p); }, 0));
    var star = ps.slice().sort(function (a, b) { return b.o - a.o; })[0];
    var space = round1(e.cap - payroll);
    var type = e.secondApron && payroll > e.secondApron ? 'capHell'
      : ovr >= 88 ? 'contender' : ovr >= 84 ? 'winNow' : ovr >= 80 ? 'retool' : 'rebuild';
    var title = { capHell: '第二土豪线困局', contender: '争冠窗口', winNow: '赢在当下', retool: '重塑轮换', rebuild: '重建起步' }[type];
    var objective = {
      capHell: '薪资已越过第二土豪线：先把总薪资压下来，交易与签约才活得过来。',
      contender: '阵容已是争冠级，老板要求至少打进分区决赛；补强只能靠中产和底薪。',
      winNow: '围绕 ' + (star ? star.n : '核心') + ' 冲击第二轮，必要时用未来选秀权换即战力。',
      retool: '清理溢价合同，给年轻球员时间，目标附加赛/季后赛。',
      rebuild: '积累年轻人与选秀权，先把薪资表和轮换都理顺。'
    }[type];
    return { team: abbr, type: type, title: title, objective: objective, ovr: ovr, payroll: payroll, capSpace: space, star: star ? star.n : '—', era: e };
  }

  function trustTick(state, game) {
    state.trust = state.trust || { owner: 60, players: 60, agents: 55 };
    var win = game.h === state.user ? game.hs > game.as : game.as > game.hs;
    state.trust.owner = clamp(state.trust.owner + (win ? 0.2 : -0.25), 5, 99);
    state.trust.players = clamp(state.trust.players + (win ? 0.25 : -0.3), 5, 99);
  }

  function setAuto(state, key, val) {
    state.auto = state.auto || {};
    if (!(key in DEFAULT_AUTO)) return { ok: false, msg: '未知自动化项' };
    state.auto[key] = !!val;
    return { ok: true, msg: '自动化已更新' };
  }

  function enterOffseason(state) {
    if (state.phase !== 'done') return { ok: false, msg: '赛季还没结束' };
    var win = prepareRetirementWindow(state);
    // 每个时代、每个赛季都必须先确认退役窗口；没有候选人也要走一次确认。
    if (!win.done) return { ok: false, msg: '请先完成退役流程，再进入休赛期' };
    state.phase = 'offseason';
    state.offseasonStage = 'draft';
    state.draftPreview = null;
    state.scout.combine = {};
    ensurePicks(state);
    addNews(state, '联盟', '进入休赛期：选秀大会与自由市场即将开启');
    return { ok: true, msg: '进入休赛期' };
  }

  function create(userTeam, opt) {
    opt = opt || {};
    var era = ERAS[opt.era] || ERAS.modern2026;
    var seed = (opt.seed || 20261128) >>> 0;
    var rnd = rngFrom(seed ^ 0x9e3779b9);
    var teams = {};
    var eraRoster = eraRosterSource() && eraRosterSource()[era.key];
    var teamMeta = {};
    DATA.teams.forEach(function (t) { teamMeta[t.abbr] = t; });
    var teamKeys = eraRoster && eraRoster.teams ? Object.keys(eraRoster.teams) : DATA.teams.map(function (t) { return t.abbr; });
    teamKeys.forEach(function (ab) {
      var t = teamMeta[ab] || { abbr: ab, cn: ab };
      var label = eraRoster && eraRoster.teamLabels && eraRoster.teamLabels[ab];
      teams[ab] = {
        abbr: ab, cn: label || t.cn, city: label ? '' : (CITY[ab] || ''), conf: CONF[ab], div: DIV[ab],
        w: 0, l: 0, hw: 0, hl: 0, aw: 0, al: 0, pf: 0, pa: 0, streak: 0, last10: []
      };
    });
    if (!teams[userTeam]) userTeam = teamKeys[0];
    // 历史时代强制使用年代名单：不再允许“关闭档案”后回落到现代现役阵容。
    var archive = (era.key !== 'modern2026')
      ? buildArchiveRoster(era, ORIGINAL || DATA.players, seed) : null;
    function clonePlayer(p, team) {
      var c = {};
      Object.keys(p).forEach(function (k) { c[k] = p[k]; });
      if (p.badges) c.badges = p.badges.map(function (b) {
        return typeof b === 'string' ? { id: b, level: 1 } : { id: b.id, level: b.level };
      });
      if (p.badgeSnapshot) c.badgeSnapshot = p.badgeSnapshot.map(function (b) { return { id: b.id, level: b.level, origin: b.origin }; });
      if (team != null) c.t = team;
      return c;
    }
    var basePlayers = archive
      ? archive.base.map(function (p) { return clonePlayer(p, p.t); })
      : (ORIGINAL || DATA.players).map(function (p) { return clonePlayer(p, PRISTINE[p.n] || p.t); });
    var extraPlayers = archive ? archive.extras.map(function (p) { return clonePlayer(p, p.t); }) : [];
    var assignments = {};
    basePlayers.forEach(function (p) { assignments[p.n] = p.t; });
    extraPlayers.forEach(function (p) { assignments[p.n] = p.t; });
    var aiStyles = {};
    var paces = ['fast', 'normal', 'normal', 'slow'];
    var offs = ['balanced', 'three', 'inside', 'balanced'];
    var defs = ['man', 'man', 'zone', 'press'];
    Object.keys(teams).forEach(function (ab) {
      if (ab === userTeam) return;
      aiStyles[ab] = {
        pace: paces[Math.floor(rnd() * paces.length)],
        offense: offs[Math.floor(rnd() * offs.length)],
        defense: defs[Math.floor(rnd() * defs.length)]
      };
    });
    var state = {
      v: 7, season: 1, day: 0, phase: 'regular', user: userTeam, seed: seed, n: 0,
      lastAutoTrade: 0, lastLeagueTrade: 0, lastLeagueTradeCheck: 0,
      era: era.key, eraInfo: era, startYear: era.startYear, salaryScale: era.cap / BASE_CAP, capScale: 1,
      teams: teams, sched: buildSchedule(seed, teams), players: {},
      playoffs: null, champion: null, history: [],
      news: [],
      money: Math.round(10 * Math.sqrt(era.cap / BASE_CAP) * 100) / 100, approval: 62,
      facilities: { training: 1, medical: 1, scouting: 1, arena: 1 },
      staff: { coach: makeCoach(rnd, 66, 86), assist: makeAssistStaff(rnd), contracts: {}, badges: {} },
      assistMarket: makeAssistMarket(seed + 29),
      tactics: { pace: 'normal', offense: 'balanced', defense: 'man', star: 'normal', rotation: 'auto' },
      aiStyles: aiStyles,
      training: { points: 2, buffs: [], dev: {}, seasonDev: {}, log: [], load: {}, system: 50, mentor: {} },
      scout: { points: 3, seen: {}, watch: [], progress: {}, reports: {}, board: [], combine: {} },
      trades: [], multiTrades: [], injuries: {}, injuryDetails: {}, injuryDay: 0, assignments: assignments,
      basePlayers: basePlayers, extraPlayers: extraPlayers,
      archive: !!archive, archiveInfo: archive ? archive.info : null,
      auto: Object.assign({}, DEFAULT_AUTO, opt.auto || {}),
      trust: { owner: 60, players: 60, agents: 55 },
      contracts: {}, picks: [], draft: null, draftPreview: null, freeAgency: null,
      unaffiliated: [], faInitialAdded: false, faOneTimeRemoved83: false,
      offseasonStage: null, scenarios: {},
      rotationGrid: {}, matchups: {}, conditionRules: [],
      teamDevelopment: { focus: 'balanced', level: 1, points: 0 },
      tradeBlock: { mine: [], league: {} }, tradeExceptions: [], transactions: [],
      tradeAi: {},
      office: {
        tasks: [], pricing: { ticket: Math.round(85 * Math.sqrt(era.cap / BASE_CAP)) }, revenue: { tickets: 0, jerseys: 0, total: 0 },
        history: [], admin: { tradeVeto: false, forceTrade: false, editPlayers: false, advanceDay: false },
        upgrades: { scouting: 0, training: 0, negotiation: 0, analytics: 0 },
        // 新档已经是本时代刻度，记下尺度基准，避免 bridge 把它当成现代刻度老存档再乘一遍
        moneyScaleAt: Math.round((era.cap / BASE_CAP) * 10000) / 10000
      },
      rivals: {}, hallOfFame: [], injuryHistory: [], agingLog: [], awardsHistory: [], seasonAwards: null, prevSeasonStats: {}, daily: {},
      progressionApplied: false, progressionSeason: null,
      careers: {}, retired: [], pickSwaps: [], retirementWindow: null
    };
    syncData(state);
    mergeInitialFreeAgents(state);
    syncData(state);
    purgeOneTimeRemovedFreeAgents(state);
    syncData(state);
    DATA.players.forEach(function (p) {
      state.players[p.n] = {
        n: p.n, t: p.t, gp: 0, gs: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, pf: 0,
        fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0
      };
    });
    ensurePlayerMeta(state);
    ensureCareers(state);
    ensureContracts(state);
    ensurePicks(state);
    // 首屏不生成下届选秀班：近 60 名新秀的攻击/模板/基准计算在手机上可达 100ms+。
    // 进入选秀/球探大榜/联合试训时再按需生成，create() 只负责开局必需的赛程与阵容。
    state.draftPreview = null;
    state.goals = makeGoals(state);
    state.market = newMarket(seed + 11);
    Object.keys(teams).forEach(function (ab) { state.scenarios[ab] = scenarioFor(state, ab); });
    state.scenario = state.scenarios[userTeam];
    addNews(state, '球队', '新赛季开始，' + teamName(state, userTeam) + ' 的目标是 ' + state.goals.wins + ' 胜并' + state.goals.playoff);
    addNews(state, '联盟', era.label + '（' + era.years + '）开局：工资帽 ' + era.cap + 'M，' + era.note);
    if (archive) addNews(state, '联盟', (archive.info.source || 'MyNBA 年代名单') + '：' + archive.info.used + ' 名年代球员进入 ' + (archive.info.teams || Object.keys(teams).length) + ' 队，每队约 ' + archive.info.perTeam + ' 人；现役球员不混入历史时代。');
    var pre = Object.keys(teams).map(function (ab) { return { ab: ab, o: teamOvr(ab) }; })
      .sort(function (a, b) { return b.o - a.o; }).slice(0, 5);
    addNews(state, '联盟', '季前战力榜：' + pre.map(function (x, i) { return (i + 1) + '. ' + x.ab; }).join('　'));
    ensureRoles(state);
    ensureStaff(state);
    ensureOfficeTasks(state);
    computeRivals(state);
    state.scout.combine = buildCombine(state);
    return state;
  }

  function teamName(state, abbr) {
    var t = state.teams[abbr];
    if (!t) return abbr;
    return (t.city || '') + t.cn;
  }
  function teamShort(state, abbr) {
    var t = state.teams[abbr];
    return t ? t.city + t.cn : abbr;
  }

  /* ---------- 比赛 ---------- */
  function applyResult(state, game, res) {
    var home = state.teams[game.h], away = state.teams[game.a];
    var hs = res.score[1], as = res.score[0];
    game.hs = hs; game.as = as; game.done = true;
    game.quarters = res.quarters || [];
    game.box = { home: res.box.home, away: res.box.away };
    home.pf += hs; home.pa += as; away.pf += as; away.pa += hs;
    var winner = hs > as ? home : away, loser = hs > as ? away : home;
    winner.w++; loser.l++;
    if (winner === home) { home.hw++; away.al++; } else { home.hl++; away.aw++; }
    // 连胜为正、连败为负
    [home, away].forEach(function (t) {
      var isWin = t === winner;
      if (t.streak === 0) t.streak = isWin ? 1 : -1;
      else if (isWin) t.streak = t.streak > 0 ? t.streak + 1 : 1;
      else t.streak = t.streak < 0 ? t.streak - 1 : -1;
    });
    home.last10.push(hs > as ? 'W' : 'L'); if (home.last10.length > 10) home.last10.shift();
    away.last10.push(as > hs ? 'W' : 'L'); if (away.last10.length > 10) away.last10.shift();

    function addBox(box, abbr) {
      box.forEach(function (row) {
        var p = state.players[row.n];
        if (!p) return;
        p.gp++; p.min += row.min; p.pts += row.pts;
        p.reb += row.orb + row.drb; p.ast += row.ast; p.stl += row.stl; p.blk += row.blk;
        p.to += row.to; p.pf += row.pf;
        p.fgm += row.fgm; p.fga += row.fga; p.tpm += row.tpm; p.tpa += row.tpa; p.ftm += row.ftm; p.fta += row.fta;
      });
    }
    addBox(res.box.home, game.h);
    addBox(res.box.away, game.a);
  }

  function playGame(state, game, light) {
    state.n++;
    var seed = (state.seed + state.n * 7919 + game.d * 131) >>> 0;
    grantWeekly(state, Math.max(state.day, game.d));
    resolveScoutTasks(state, Math.max(state.day, game.d));
    tickInjuries(state, game.d);
    var res = simEngine(state, game.h, game.a, { seed: seed, light: light !== false });
    applyResult(state, game, res);
    maybeInjureTeam(state, game.h, game);
    maybeInjureTeam(state, game.a, game);
    var mine = game.h === state.user || game.a === state.user;
    if (mine) {
      moneyTick(state, game);
      approvalTick(state, game);
      trustTick(state, game);
      var myBox = game.h === state.user ? res.box.home : res.box.away;
      var top = myBox.slice().sort(function (a, b) { return b.pts - a.pts; })[0];
      var win = (game.h === state.user ? game.hs > game.as : game.as > game.hs);
      var oppAb = game.h === state.user ? game.a : game.h;
      addNews(state, '战报', teamShort(state, state.user) + ' ' +
        (game.h === state.user ? game.hs + '-' + game.as : game.as + '-' + game.hs) + ' ' +
        (win ? '击败 ' : '不敌 ') + teamShort(state, oppAb) +
        (top ? '，' + top.n + ' 拿下 ' + top.pts + ' 分' : ''));
      state.training.buffs = (state.training.buffs || []).map(function (b) {
        return { key: b.key, games: b.games - 1, val: b.val, label: b.label };
      }).filter(function (b) { return b.games > 0; });
      if (state.plan && state.plan.opp === oppAb) state.plan = { opp: null, focus: 'none' };
      state.lastGameDay = game.d;
      state.daily = state.daily || {};
      state.daily[game.d] = state.daily[game.d] || [];
      state.daily[game.d].unshift({
        h: game.h, a: game.a, hs: game.hs, as: game.as,
        quarters: res.quarters || [], top: top ? { n: top.n, pts: top.pts, reb: top.orb + top.drb, ast: top.ast } : null
      });
      if (state.daily[game.d].length > 40) state.daily[game.d].length = 40;
      (res.box.home || []).concat(res.box.away || []).forEach(function (row) {
        var gp = state.players[row.n];
        if (!gp) return;
        gp.games = gp.games || [];
        gp.games.unshift({ d: game.d, s: state.season, opp: row.n === top.n ? oppAb : oppAb, pts: row.pts, reb: row.orb + row.drb, ast: row.ast, min: row.min });
        if (gp.games.length > 20) gp.games.length = 20;
      });
    }
    maybeNews(state, game, res);
    return res;
  }

  function nextUserGame(state) {
    for (var i = 0; i < state.sched.length; i++) {
      var g = state.sched[i];
      if (!g.done && (g.h === state.user || g.a === state.user)) return g;
    }
    return null;
  }
  function gamesOnDay(state, d) {
    return state.sched.filter(function (g) { return g.d === d; });
  }
  function lastPlayedDay(state) {
    var max = 0;
    state.sched.forEach(function (g) { if (g.done && g.d > max) max = g.d; });
    return max;
  }
  // 模拟到指定日期（含）之前的所有比赛
  function simThrough(state, day) {
    var played = 0;
    grantWeekly(state, day);
    var simDay = state.day || 0;
    state.sched.forEach(function (g) {
      if (g.done || g.d > day) return;
      // 比赛按天推进；AI 交易在当天比赛前处理，交易后的阵容会影响后续比赛。
      if (g.d !== simDay) {
        simDay = g.d;
        if (simDay > state.day) state.day = simDay;
        processLeagueAITrades(state, simDay);
        maybeAiOffer(state, simDay);
        maybeRumor(state, simDay);
      }
      playGame(state, g, true);
      played++;
    });
    tickInjuries(state, day);
    resolveScoutTasks(state, day);
    if (day > state.day) state.day = day;
    // 没有比赛的日子也要补上交易节拍与截止日。
    processLeagueAITrades(state, day);
    maybeAiOffer(state, day);
    maybeRumor(state, day);
    runAutoTrade(state);
    failExpiredOfficeTasks(state);
    return played;
  }

  function finishDay(state, day) {
    var n = 0;
    state.sched.forEach(function (g) {
      if (!g.done && g.d === day) { playGame(state, g, true); n++; }
    });
    tickInjuries(state, day);
    return n;
  }
  // 模拟到用户下一场之前（不含该场）
  function simToUserGame(state) {
    var g = nextUserGame(state);
    if (!g) return 0;
    return simThrough(state, g.d - 1);
  }
  function simDay(state) {
    var d = state.day + 1;
    var played = simThrough(state, d);
    return { day: d, played: played };
  }
  function regularSeasonDone(state) {
    return state.sched.every(function (g) { return g.done; });
  }
  // 用户自己的最后一场已经打完，但联盟其他球队可能还有补赛；此时也应允许进入季后赛。
  function userSeasonDone(state) {
    return !state.sched.some(function (g) {
      return !g.done && (g.h === state.user || g.a === state.user);
    });
  }
  function finishRegularSeason(state) {
    state.sched.forEach(function (g) {
      if (!g.done) playGame(state, g, true);
    });
    return regularSeasonDone(state);
  }

  /* ---------- 榜单 ---------- */
  function pct(t) { if (!t) return 0; var n = t.w + t.l; return n ? t.w / n : 0; }
  function gb(t, leader) { return ((leader.w - t.w) + (t.l - leader.l)) / 2; }
  function standings(state, conf) {
    var list = Object.keys(state.teams).map(function (k) { return state.teams[k]; })
      .filter(function (t) { return !conf || t.conf === conf; });
    list.sort(function (a, b) {
      var d = pct(b) - pct(a);
      if (Math.abs(d) > 1e-9) return d;
      if (b.w !== a.w) return b.w - a.w;
      return (b.pf - b.pa) - (a.pf - a.pa);
    });
    var leader = list[0];
    return list.map(function (t, i) {
      return {
        rank: i + 1, abbr: t.abbr, name: teamName(state, t.abbr), cn: t.cn,
        w: t.w, l: t.l, pct: pct(t), gb: leader ? gb(leader, t) * 1 : 0,
        pf: t.w ? (t.pf / (t.w + t.l)).toFixed(1) : '0.0',
        pa: t.w ? (t.pa / (t.w + t.l)).toFixed(1) : '0.0',
        diff: ((t.pf - t.pa) / Math.max(1, t.w + t.l)).toFixed(1),
        streak: t.streak, last10: t.last10.join(''), div: t.div, conf: t.conf, isUser: t.abbr === state.user
      };
    }).map(function (row, i, arr) {
      row.gb = i === 0 ? 0 : ((arr[0].w - row.w) + (row.l - arr[0].l)) / 2;
      return row;
    });
  }

  function playerLeaders(state, key, n) {
    var arr = Object.keys(state.players).map(function (k) { return state.players[k]; })
      .filter(function (p) { return p.gp > 0; })
      .map(function (p) { return { n: p.n, t: p.t, gp: p.gp, val: p[key] / p.gp, total: p[key] }; });
    arr.sort(function (a, b) { return b.val - a.val; });
    return arr.slice(0, n || 10);
  }

  function mvp(state) {
    var best = null;
    Object.keys(state.players).forEach(function (k) {
      var p = state.players[k];
      if (p.gp < 20) return;
      var t = state.teams[p.t];
      if (!t) return;
      var val = (p.pts + 0.7 * p.reb + 0.9 * p.ast + 1.5 * p.stl + 1.5 * p.blk - p.to) / p.gp + 12 * pct(t);
      if (!best || val > best.val) best = { n: p.n, t: p.t, val: val, pts: p.pts / p.gp, reb: p.reb / p.gp, ast: p.ast / p.gp, gp: p.gp };
    });
    return best;
  }

  /* ---------- 季后赛 ---------- */
  function packBoxRow(s) {
    return [s.n, s.pos || '', Math.round((s.min || 0) * 10) / 10, s.pts || 0,
      s.fgm || 0, s.fga || 0, s.tpm || 0, s.tpa || 0, s.ftm || 0, s.fta || 0,
      s.orb || 0, s.drb || 0, s.ast || 0, s.stl || 0, s.blk || 0, s.to || 0, s.pf || 0];
  }
  function packBox(box) {
    if (!box) return null;
    return {
      home: (box.home || []).map(packBoxRow),
      away: (box.away || []).map(packBoxRow)
    };
  }
  function unpackBoxRow(r) {
    if (!Array.isArray(r)) return r || {};
    return {
      n: r[0], pos: r[1] || '', min: +r[2] || 0, pts: +r[3] || 0,
      fgm: +r[4] || 0, fga: +r[5] || 0, tpm: +r[6] || 0, tpa: +r[7] || 0,
      ftm: +r[8] || 0, fta: +r[9] || 0, orb: +r[10] || 0, drb: +r[11] || 0,
      ast: +r[12] || 0, stl: +r[13] || 0, blk: +r[14] || 0, to: +r[15] || 0, pf: +r[16] || 0
    };
  }
  function finalsMVP(state) {
    var po = state.playoffs, f = po && po.finals;
    if (!f || !f.winner) return null;
    var totals = {}, seriesGames = 0;
    (f.games || []).forEach(function (g) {
      if (!g.box) return;
      var side = g.h === f.winner ? 'home' : (g.a === f.winner ? 'away' : null);
      if (!side) return;
      seriesGames++;
      (g.box[side] || []).forEach(function (raw) {
        var r = unpackBoxRow(raw), n = r.n, a;
        if (!n) return;
        a = totals[n] || (totals[n] = { n: n, gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0 });
        a.gp++; a.pts += r.pts; a.reb += r.orb + r.drb; a.ast += r.ast; a.stl += r.stl; a.blk += r.blk; a.to += r.to;
      });
    });
    var list = Object.keys(totals).map(function (n) {
      var a = totals[n];
      a.score = a.pts + 0.7 * a.reb + 0.9 * a.ast + 2 * a.stl + 2 * a.blk - a.to;
      a.avg = a.gp ? a.score / a.gp : 0;
      return a;
    });
    if (!list.length) return null;
    list.sort(function (a, b) {
      return b.score - a.score || b.pts - a.pts || b.gp - a.gp || a.n.localeCompare(b.n);
    });
    var best = list[0], gp = best.gp || 1;
    return {
      n: best.n, t: f.winner, gp: best.gp, seriesGames: seriesGames,
      pts: best.pts / gp, reb: best.reb / gp, ast: best.ast / gp,
      stl: best.stl / gp, blk: best.blk / gp, to: best.to / gp,
      score: best.score, avg: best.avg
    };
  }
  function makeSeries(a, b) {
    return { hi: a, lo: b, hs: 0, ls: 0, games: [], done: false, winner: null };
  }
  function seriesHome(s, idx) {
    var order = ['hi', 'hi', 'lo', 'lo', 'hi', 'lo', 'hi'];
    return s[order[Math.min(idx, 6)]];
  }
  function playSeriesGame(state, s, light) {
    if (s.done) return null;
    var idx = s.hs + s.ls;
    var h = seriesHome(s, idx), a = h === s.hi ? s.lo : s.hi;
    state.n++;
    // 季后赛按两天一场推进日历，让伤病每日恢复在系列赛中继续生效
    state.day = (state.day || 0) + 2;
    tickInjuries(state, state.day);
    var res = simEngine(state, h, a, { seed: (state.seed + state.n * 7919 + 17) >>> 0, light: light !== false });
    maybeInjureTeam(state, h, { d: state.day }, 0.028);
    maybeInjureTeam(state, a, { d: state.day }, 0.028);
    var hs = res.score[1], as = res.score[0];
    s.games.push({ no: idx + 1, d: state.day, h: h, a: a, hs: hs, as: as,
      box: packBox(res.box),
      quarters: (res.quarters || []).map(function (q) { return [q.q, q.away, q.home]; }),
      poss: res.possessions });
    // 注意：hs/as 是主队/客队得分，不是 hi/lo 两队的得分。
    // 第 3/4/6 场由低种子主场，若只看主队是否赢球会把胜负记到错误一方。
    var winner = hs > as ? h : a;
    if (winner === s.hi) s.hs++; else s.ls++;
    if (s.hs === 4) { s.done = true; s.winner = s.hi; }
    if (s.ls === 4) { s.done = true; s.winner = s.lo; }
    if (h === state.user || a === state.user) {
      moneyTick(state, { h: h, hs: hs, as: as });
      approvalTick(state, { h: h, hs: hs, as: as });
      trustTick(state, { h: h, hs: hs, as: as });
      state.training.buffs = (state.training.buffs || []).map(function (b) {
        return { key: b.key, games: b.games - 1, val: b.val, label: b.label };
      }).filter(function (b) { return b.games > 0; });
    }
    if (s.done) {
      var win = state.teams[s.winner], lose = state.teams[s.winner === s.hi ? s.lo : s.hi];
      addNews(state, '季后赛', teamName(state, s.winner) + ' 以 4-' + (s.winner === s.hi ? s.ls : s.hs) + ' 淘汰 ' + teamName(state, lose.abbr));
    }
    return { res: res, h: h, a: a, hs: hs, as: as };
  }
  function autoSeries(state, s) {
    while (!s.done) playSeriesGame(state, s, true);
    return s.winner;
  }

  /* ---------- 附加赛（现代联盟 7-10 名） ---------- */
  function playInEnabled(state) {
    return !!eraOf(state).playIn;
  }

  function makePlayinGame(label, hi, lo) {
    return { label: label, hi: hi || null, lo: lo || null, hs: 0, as: 0, done: false, winner: null, loser: null };
  }

  function buildPlayin(state, rows) {
    var r = (rows || []).slice(0, 10);
    return {
      seeds: r,
      games: [
        makePlayinGame('7/8 名赛', r[6] && r[6].abbr, r[7] && r[7].abbr),
        makePlayinGame('9/10 名赛', r[8] && r[8].abbr, r[9] && r[9].abbr),
        makePlayinGame('8 号种子赛', null, null)
      ],
      done: false
    };
  }

  function playPlayinGame(state, conf, idx, light) {
    var po = state.playoffs;
    if (!po || !po.playinActive) return null;
    var p = po[conf].playin, g = p.games[idx];
    if (!g || g.done) return null;
    if (idx === 2) {
      if (!p.games[0].done || !p.games[1].done) return null;
      g.hi = p.games[0].loser;
      g.lo = p.games[1].winner;
    }
    if (!g.hi || !g.lo) return null;
    state.n++;
    // 附加赛同样按两天一场推进，避免伤病在整个附加赛阶段停滞
    state.day = (state.day || 0) + 2;
    tickInjuries(state, state.day);
    var res = simEngine(state, g.hi, g.lo, { seed: (state.seed + state.n * 7919 + 101) >>> 0, light: light !== false });
    maybeInjureTeam(state, g.hi, { d: state.day }, 0.02);
    maybeInjureTeam(state, g.lo, { d: state.day }, 0.02);
    var hs = res.score[1], as = res.score[0];
    g.hs = hs; g.as = as; g.done = true;
    g.box = packBox(res.box);
    g.quarters = (res.quarters || []).map(function (q) { return [q.q, q.away, q.home]; });
    g.poss = res.possessions;
    g.h = g.hi; g.a = g.lo;
    g.winner = hs > as ? g.hi : g.lo;
    g.loser = hs > as ? g.lo : g.hi;
    addNews(state, '附加赛', teamName(state, g.winner) + ' 在' + g.label + '击败 ' + teamName(state, g.loser) + '（' + hs + '-' + as + '）');
    if (g.hi === state.user || g.lo === state.user) {
      moneyTick(state, { h: g.hi, hs: hs, as: as });
      approvalTick(state, { h: g.hi, hs: hs, as: as });
      trustTick(state, { h: g.hi, hs: hs, as: as });
    }
    return { res: res, h: g.hi, a: g.lo, hs: hs, as: as, game: g };
  }

  function simPlayin(state) {
    var po = state.playoffs;
    if (!po || !po.playinActive) return { ok: false, msg: '当前不是附加赛阶段' };
    ['E', 'W'].forEach(function (c) {
      var p = po[c].playin;
      if (!p.games[0].done) playPlayinGame(state, c, 0, true);
      if (!p.games[1].done) playPlayinGame(state, c, 1, true);
      if (!p.games[2].done) playPlayinGame(state, c, 2, true);
      p.seed7 = p.games[0].winner;
      p.seed8 = p.games[2].winner;
      p.done = true;
      var by = {};
      (p.seeds || []).forEach(function (r) { by[r.abbr] = r; });
      var bracketRows = (p.seeds || []).slice(0, 6).concat([by[p.seed7], by[p.seed8]]).filter(Boolean);
      po[c].seeds = bracketRows;
      po[c].rounds = bracketForRows(bracketRows);
    });
    po.playinActive = false;
    po.playinDone = true;
    po.stage = 0;
    state.phase = 'playoffs';
    addNews(state, '附加赛', '东西部附加赛结束，季后赛 1-8 种子确定');
    return { ok: true, msg: '附加赛结束：东部 7 号 ' + po.E.playin.seed7 + ' / 8 号 ' + po.E.playin.seed8 + '，西部 7 号 ' + po.W.playin.seed7 + ' / 8 号 ' + po.W.playin.seed8 };
  }

  function currentPlayinGame(state) {
    var po = state.playoffs;
    if (!po || !po.playinActive) return null;
    var out = null;
    ['E', 'W'].forEach(function (c) {
      var p = po[c].playin;
      for (var i = 0; i < p.games.length; i++) {
        var g = p.games[i];
        if (i === 2 && (!p.games[0].done || !p.games[1].done)) continue;
        var hi = i === 2 ? p.games[0].loser : g.hi;
        var lo = i === 2 ? p.games[1].winner : g.lo;
        if (g.done || !hi || !lo) continue;
        if (hi === state.user || lo === state.user) out = { conf: c, idx: i, game: g, hi: hi, lo: lo };
      }
    });
    return out;
  }

  function bracketForRows(rows) {
    var s = (rows || []).map(function (r) { return r.abbr; });
    if (s.length === 6) {
      return [
        { name: '首轮', series: [makeSeries(s[2], s[5]), makeSeries(s[3], s[4])] },
        { name: '分区半决赛', series: [] },
        { name: '分区决赛', series: [] }
      ];
    }
    if (s.length < 8) return [
      { name: '首轮', series: [] }, { name: '分区半决赛', series: [] }, { name: '分区决赛', series: [] }
    ];
    return [
      { name: '首轮', series: [makeSeries(s[0], s[7]), makeSeries(s[3], s[4]), makeSeries(s[2], s[5]), makeSeries(s[1], s[6])] },
      { name: '分区半决赛', series: [] },
      { name: '分区决赛', series: [] }
    ];
  }

  function buildPlayoffs(state) {
    // 进入季后赛之前先结算常规赛奖项，保证 MVP/最佳阵容等在首轮开打前可见。
    recordAwards(state);
    var per = Math.max(4, Math.min(8, Math.round((eraOf(state).playoffTeams || 16) / 2)));
    var playIn = playInEnabled(state);
    var e = standings(state, 'E').slice(0, playIn ? 10 : per);
    var w = standings(state, 'W').slice(0, playIn ? 10 : per);
    var po = {
      E: { seeds: e.slice(0, per), rounds: [] },
      W: { seeds: w.slice(0, per), rounds: [] },
      stage: 0, perConf: per,
      finals: null, champion: null, playinActive: false
    };
    if (playIn) {
      po.E.playin = buildPlayin(state, e);
      po.W.playin = buildPlayin(state, w);
      po.playinActive = true;
      po.stage = -1;
    } else {
      po.E.rounds = bracketForRows(e);
      po.W.rounds = bracketForRows(w);
    }
    state.playoffs = po;
    state.phase = 'playoffs';
    state.champion = null;
    return state.playoffs;
  }

  function currentSeries(state) {
    var po = state.playoffs, out = [];
    if (!po || po.playinActive || po.stage < 0) return out;
    if (po.stage < 3) {
      ['E', 'W'].forEach(function (c) {
        var r = po[c].rounds[po.stage];
        if (r) r.series.forEach(function (s) { if (!s.done) out.push({ conf: c, series: s, name: r.name }); });
      });
    } else if (po.stage === 3 && po.finals && !po.finals.done) {
      out.push({ conf: 'F', series: po.finals, name: '总决赛' });
    }
    return out;
  }

  function advanceRoundIfDone(state) {
    var po = state.playoffs;
    if (!po) return false;
    if (po.stage < 0 || po.playinActive) return false;
    if (po.stage < 3) {
      var allDone = true;
      ['E', 'W'].forEach(function (c) {
        po[c].rounds[po.stage].series.forEach(function (s) { if (!s.done) allDone = false; });
      });
      if (!allDone) return false;
      var stage = po.stage;
      ['E', 'W'].forEach(function (c) {
        var r = po[c].rounds[stage];
        if (stage < 2) {
          var nxt = po[c].rounds[stage + 1].series;
          nxt.length = 0;
          if (po.perConf === 6 && stage === 0) {
            var seeds = po[c].seeds.map(function (x) { return x.abbr; });
            var winners = r.series.map(function (s) { return s.winner; })
              .sort(function (a, b) { return seeds.indexOf(a) - seeds.indexOf(b); });
            nxt.push(makeSeries(seeds[0], winners[1]));
            nxt.push(makeSeries(seeds[1], winners[0]));
          } else {
            for (var i = 0; i < r.series.length; i += 2) {
              nxt.push(makeSeries(r.series[i].winner, r.series[i + 1].winner));
            }
          }
        }
      });
      po.stage++;
      if (po.stage === 3) {
        var eChamp = po.E.rounds[2].series[0].winner, wChamp = po.W.rounds[2].series[0].winner;
        var eRec = state.teams[eChamp], wRec = state.teams[wChamp];
        var hi = pct(eRec) >= pct(wRec) ? eChamp : wChamp;
        var lo = hi === eChamp ? wChamp : eChamp;
        po.finals = makeSeries(hi, lo);
      }
      return true;
    }
    if (po.stage === 3 && po.finals && po.finals.done) {
      po.champion = po.finals.winner;
      state.champion = po.finals.winner;
      state.phase = 'done';
      po.stage = 4;
      return true;
    }
    return false;
  }

  // 修复旧版系列赛计分：第 3/4/6 场由低种子主场，旧代码把“主队赢球”
  // 直接记成 hi 的胜场，导致 2-2 显示成 0-4。读档时按每场 h/a/hs/as 重新计数，
  // 再从首轮按真实胜者推进，避免错误晋级留下的第二轮幽灵对阵。
  function repairPlayoffSeries(state) {
    var po = state && state.playoffs;
    if (!po || po.playinActive || !po.E || !po.W) return false;
    if (state.phase !== 'playoffs' && state.phase !== 'done') return false;
    if (!Array.isArray(po.E.rounds) || !Array.isArray(po.W.rounds)) return false;
    var firstGames = false;
    ['E', 'W'].forEach(function (c) {
      ((po[c].rounds[0] || {}).series || []).forEach(function (s) {
        if (s && Array.isArray(s.games) && s.games.length) firstGames = true;
      });
    });
    // 极旧存档没有逐场比分，无法可靠重算；不要凭空的 hs/ls 把已完成的赛季推翻。
    if (!firstGames) return false;
    var names = ['首轮', '分区半决赛', '分区决赛'];
    var touched = false;

    function actual(s) {
      if (!s || !Array.isArray(s.games) || !s.games.length) return null;
      var hs = 0, ls = 0;
      var valid = 0;
      s.games.forEach(function (g) {
        var h = g && g.h, a = g && g.a;
        var sh = Number(g && g.hs), sa = Number(g && g.as);
        if (!h || !a || !isFinite(sh) || !isFinite(sa) || sh === sa) return;
        valid++;
        var winner = sh > sa ? h : a;
        if (winner === s.hi) hs++;
        else if (winner === s.lo) ls++;
      });
      if (!valid) return null;
      return { hs: hs, ls: ls, done: hs >= 4 || ls >= 4, winner: hs >= 4 ? s.hi : (ls >= 4 ? s.lo : null) };
    }
    function refresh(s) {
      var a = actual(s);
      if (!a) return;
      if (s.hs !== a.hs || s.ls !== a.ls || !!s.done !== a.done || s.winner !== a.winner) touched = true;
      s.hs = a.hs; s.ls = a.ls; s.done = a.done; s.winner = a.winner;
    }
    function allDone(list) {
      return !!(list && list.length && list.every(function (s) { return s && s.done; }));
    }
    function round(rounds, i) {
      if (!rounds[i]) rounds[i] = { name: names[i] || ('第 ' + (i + 1) + ' 轮'), series: [] };
      if (!Array.isArray(rounds[i].series)) rounds[i].series = [];
      return rounds[i];
    }
    function setPairs(r, pairs) {
      var old = r.series || [], next = [];
      pairs.forEach(function (pair) {
        if (!pair || !pair.hi || !pair.lo) return;
        var found = null;
        for (var i = 0; i < old.length; i++) {
          if (old[i] && old[i].hi === pair.hi && old[i].lo === pair.lo) { found = old[i]; break; }
        }
        next.push(found || makeSeries(pair.hi, pair.lo));
      });
      if (next.length !== old.length) touched = true;
      r.series = next;
    }
    function rebuild(c) {
      var rounds = po[c].rounds;
      var first = round(rounds, 0).series;
      first.forEach(refresh);
      if (!allDone(first)) {
        for (var z = 1; z < 3; z++) {
          if (round(rounds, z).series.length) touched = true;
          rounds[z].series = [];
        }
        return { stage: 0, champion: null };
      }
      var seeds = (po[c].seeds || []).map(function (x) { return x.abbr; });
      var pairs = [];
      if (po.perConf === 6) {
        var winners = first.map(function (s) { return s.winner; }).sort(function (a, b) {
          return seeds.indexOf(a) - seeds.indexOf(b);
        });
        pairs = [{ hi: seeds[0], lo: winners[1] }, { hi: seeds[1], lo: winners[0] }];
      } else {
        for (var i = 0; i + 1 < first.length; i += 2) {
          pairs.push({ hi: first[i].winner, lo: first[i + 1].winner });
        }
      }
      var secondRound = round(rounds, 1);
      setPairs(secondRound, pairs);
      secondRound.series.forEach(refresh);
      if (!allDone(secondRound.series)) {
        if (round(rounds, 2).series.length) touched = true;
        rounds[2].series = [];
        return { stage: 1, champion: null };
      }
      var thirdRound = round(rounds, 2);
      setPairs(thirdRound, [{ hi: secondRound.series[0].winner, lo: secondRound.series[1].winner }]);
      thirdRound.series.forEach(refresh);
      if (!allDone(thirdRound.series)) return { stage: 2, champion: null };
      return { stage: 3, champion: thirdRound.series[0].winner };
    }

    var east = rebuild('E'), west = rebuild('W');
    if (!east.champion || !west.champion) {
      if (po.finals) touched = true;
      po.finals = null;
      po.champion = null;
      if (state.champion) touched = true;
      state.champion = null;
      po.stage = Math.min(east.stage, west.stage);
      if (state.phase !== 'playoffs') touched = true;
      state.phase = 'playoffs';
      if (state.offseasonStage) { state.offseasonStage = null; touched = true; }
      return touched;
    }
    var eRec = state.teams[east.champion], wRec = state.teams[west.champion];
    if (!eRec || !wRec) return touched;
    var hi = pct(eRec) >= pct(wRec) ? east.champion : west.champion;
    var lo = hi === east.champion ? west.champion : east.champion;
    if (!po.finals || po.finals.hi !== hi || po.finals.lo !== lo) {
      po.finals = makeSeries(hi, lo);
      touched = true;
    }
    refresh(po.finals);
    if (po.finals.done) {
      po.stage = 4;
      po.champion = po.finals.winner;
      state.champion = po.finals.winner;
      state.phase = 'done';
    } else {
      po.stage = 3;
      if (po.champion) touched = true;
      po.champion = null;
      if (state.champion) touched = true;
      state.champion = null;
      if (state.phase !== 'playoffs') touched = true;
      state.phase = 'playoffs';
      if (state.offseasonStage) { state.offseasonStage = null; touched = true; }
    }
    return touched;
  }

  function isSeasonOver(state) {
    return state.phase === 'done';
  }
  /* ---------- 赛季滚动 ---------- */
  function deepestRound(state) {
    var po = state.playoffs;
    if (!po) return 0;
    var seeded = (po.E.seeds || []).concat(po.W.seeds || []).some(function (r) {
      return (r && r.abbr ? r.abbr : r) === state.user;
    });
    if (!seeded) return 0;
    if (po.champion === state.user) return 5;
    var d = 1;
    ['E', 'W'].forEach(function (c) {
      po[c].rounds.forEach(function (r, i) {
        r.series.forEach(function (s) {
          if (s.hi === state.user || s.lo === state.user) d = Math.max(d, i + 1);
        });
      });
    });
    var f = po.finals;
    if (f && (f.hi === state.user || f.lo === state.user)) d = 4;
    return d;
  }

  function computeAwards(state) {
    var list = [];
    Object.keys(state.players).forEach(function (n) {
      var p = state.players[n];
      if (!p || p.gp < 20) return;
      var meta = (DATA.players || []).filter(function (x) { return x.n === n; })[0] || {};
      var age = meta.age != null ? meta.age : 25;
      var rookie = !!meta.rookie;
      var gp = p.gp || 1;
      var pts = p.pts / gp, reb = p.reb / gp, ast = p.ast / gp, stl = p.stl / gp, blk = p.blk / gp, to = p.to / gp;
      var tp = (p.tpm || 0) / gp;
      var teamPct = pct(state.teams[p.t]);
      var impact = pts + 0.7 * reb + 0.9 * ast + 1.5 * stl + 1.5 * blk - to + 12 * teamPct;
      var defScore = stl * 2.4 + blk * 3.0 + reb * 0.18 + teamPct * 2.2;
      var da = meta.a || {};
      if (da.idf != null) defScore += da.idf * 0.035;
      if (da.pdf != null) defScore += da.pdf * 0.025;
      list.push({
        n: n, t: p.t, gp: gp, gs: p.gs || 0, min: (p.min || 0) / gp,
        o: meta.o || 70, age: age, rookie: rookie,
        pts: pts, reb: reb, ast: ast, stl: stl, blk: blk, to: to, tpm: tp,
        impact: impact, defScore: defScore, teamPct: teamPct, rank: 0
      });
    });
    // 同队出场时间排序：用于最佳第六人，避免把首发误判成替补。
    var byTeam = {};
    list.forEach(function (p) { (byTeam[p.t] = byTeam[p.t] || []).push(p); });
    Object.keys(byTeam).forEach(function (t) {
      byTeam[t].sort(function (a, b) { return b.min - a.min || b.impact - a.impact; })
        .forEach(function (p, i) { p.teamRank = i + 1; });
    });
    var byImpact = list.slice().sort(function (a, b) { return b.impact - a.impact; });
    byImpact.forEach(function (p, i) { p.rank = i + 1; });
    var mvp = byImpact[0] || null;
    var dpoy = list.slice().sort(function (a, b) { return b.defScore - a.defScore; })[0] || null;
    var royPool = list.filter(function (p) { return p.rookie || (p.age <= 20 && p.gp >= 25); });
    var roy = royPool.slice().sort(function (a, b) { return b.impact - a.impact; })[0] || null;
    var benchPool = list.filter(function (p) { return p.gp >= 30 && p.teamRank > 5; });
    if (!benchPool.length) benchPool = list.filter(function (p) { return p.gp >= 30 && p.teamRank > 3; });
    var sixth = benchPool.slice().sort(function (a, b) {
      return (b.pts + b.reb * 0.5 + b.ast * 0.7 + b.tpm * 1.5) - (a.pts + a.reb * 0.5 + a.ast * 0.7 + a.tpm * 1.5);
    })[0] || null;
    var allNba = byImpact.slice(0, 15);
    var allDef = list.slice().sort(function (a, b) { return b.defScore - a.defScore; }).slice(0, 15);
    var allNba1 = allNba.slice(0, 5), allNba2 = allNba.slice(5, 10), allNba3 = allNba.slice(10, 15);
    var allDef1 = allDef.slice(0, 5), allDef2 = allDef.slice(5, 10), allDef3 = allDef.slice(10, 15);
    var allRookie = royPool.slice().sort(function (a, b) { return b.impact - a.impact; }).slice(0, 10);
    // 进步最快：优先与上赛季场均 impact 比较；首个赛季用“表现 - 评分预期”作为等效基线。
    var mipPool = list.filter(function (p) {
      return p.gp >= 30 && !p.rookie && p.age <= 30 && byImpact.slice(0, 5).indexOf(p) < 0;
    });
    mipPool.forEach(function (p) {
      var prev = state.prevSeasonStats && state.prevSeasonStats[p.n];
      var prevImpact = prev && prev.impact != null ? +prev.impact : null;
      var expected = (p.o - 72) * 0.35 + (p.age <= 23 ? 4 : 0);
      var improvement = prevImpact != null ? p.impact - prevImpact : p.impact - expected;
      p.mipScore = improvement + p.impact * 0.08 - (p.age >= 29 ? 3 : 0);
    });
    var mip = mipPool.slice().sort(function (a, b) { return b.mipScore - a.mipScore; })[0] || null;
    return {
      season: state.season, mvp: mvp, dpoy: dpoy, roy: roy, sixth: sixth, mip: mip,
      allNba: allNba, allDef: allDef, allRookie: allRookie,
      allNba1: allNba1, allNba2: allNba2, allNba3: allNba3,
      allDef1: allDef1, allDef2: allDef2, allDef3: allDef3
    };
  }

  function recordAwards(state) {
    var existing = awardsOf(state, state.season);
    if (existing) {
      // 旧版本结算过的赛季可能没有 MIP / 最佳防守三阵，补齐而不重复写入历史。
      if (!existing.mip || !existing.allDef3) {
        var fresh = computeAwards(state);
        if (!existing.mip) existing.mip = fresh.mip;
        if (!existing.allDef3) existing.allDef3 = fresh.allDef3;
      }
      state.seasonAwards = existing;
      return existing;
    }
    var a = computeAwards(state);
    state.awardsHistory = state.awardsHistory || [];
    state.awardsHistory.unshift(a);
    state.seasonAwards = a;
    if (a.mvp) addNews(state, '奖项', '第 ' + state.season + ' 赛季 MVP：' + a.mvp.n + '（' + a.mvp.t + '）');
    if (a.dpoy) addNews(state, '奖项', '最佳防守球员：' + a.dpoy.n + '（' + a.dpoy.t + '）');
    if (a.roy) addNews(state, '奖项', '最佳新秀：' + a.roy.n + '（' + a.roy.t + '）');
    if (a.mip) addNews(state, '奖项', '进步最快球员：' + a.mip.n + '（' + a.mip.t + '）');
    if (a.sixth) addNews(state, '奖项', '最佳第六人：' + a.sixth.n + '（' + a.sixth.t + '）');
    // 名人堂只在球员退役时由 retirePlayer 按生涯荣誉/评分判定，现役球员不在此入选。
    return a;
  }

  function snapshotSeasonStats(state) {
    var prev = {};
    Object.keys(state.players || {}).forEach(function (n) {
      var p = state.players[n] || {};
      var gp = p.gp || 0;
      if (gp < 1) return;
      prev[n] = {
        gp: gp,
        min: (p.min || 0) / gp,
        pts: (p.pts || 0) / gp,
        reb: (p.reb || 0) / gp,
        ast: (p.ast || 0) / gp,
        stl: (p.stl || 0) / gp,
        blk: (p.blk || 0) / gp,
        to: (p.to || 0) / gp,
        impact: ((p.pts || 0) + 0.7 * (p.reb || 0) + 0.9 * (p.ast || 0) + 1.5 * (p.stl || 0) + 1.5 * (p.blk || 0) - (p.to || 0)) / gp + 12 * pct(state.teams[p.t])
      };
    });
    state.prevSeasonStats = prev;
  }

  function awardsOf(state, season) {
    return (state.awardsHistory || []).filter(function (a) { return a.season === season; })[0] || null;
  }

  function staffSeasonTick(state) {
    ensureStaff(state);
    Object.keys(state.staff.contracts).forEach(function (k) {
      var c = state.staff.contracts[k];
      c.years = (c.years || 1) - 1;
      if (c.years > 0) return;
      c.years = 2;
      c.salary = Math.round(c.salary * 1.05 * 10) / 10;
      if (k === 'coach' && state.staff.coach) state.staff.coach.salary = c.salary;
      else if (state.staff.assist && state.staff.assist[k]) {
        state.staff.assist[k].salary = c.salary;
        if (k === 'off' && state.staff.assistantCoach) state.staff.assistantCoach.salary = c.salary;
        else if (k === 'scout' && state.staff.chiefScout) state.staff.chiefScout.salary = c.salary;
        else if (k === 'fit' && state.staff.doctor) state.staff.doctor.salary = c.salary;
      }
      else if (state.staff[k]) state.staff[k].salary = c.salary;
      addNews(state, '球队', '员工续约：' + (k === 'coach' ? '主教练' : (ROLE_LABEL[k] || k)) + ' 新合同 ' + c.salary + 'M × 2 年');
    });
  }

  /* 总评权重：不再“一项属性 +1 = 总评 +1”。
     基础权重按 PG/SG、SF、PF/C 三类位置分组，再按原型微调；
     权重归一化后，单项普通属性 +1 对总评的贡献通常小于 0.5，
     只有多项关键属性同时提升，总评才会跨过整数线。
     `int`（综评补偿 / Intangibles）不参与普通权重汇总，
     由 INTANGIBLES_OVR_RATE 单独计入 ratingDeltaOfChanges()。 */
  var RATING_BASE_WEIGHTS = {
    guard: {
      tp: 11, mid: 7, csh: 2, ft: 1, ofc: 1, siq: 1, lay: 8, dnk: 3, sdk: .5, phk: .5, pfd: .5, pct: .5,
      drf: .5, hnd: 1, spd: 8, str: .5, agi: 2, vrt: .5, hst: .5, sta: 1, dur: .5,
      bhd: 16, swb: 12, pas: 13, pvs: 3, piq: 6, blk: .5, stl: 5, ppr: .5, idf: .5, pdf: 1, dfc: .5,
      hiq: .5, drb: 1, orb: .5, int: 1.5
    },
    wing: {
      tp: 11, mid: 8, csh: 2, ft: 1, ofc: 1, siq: 1, lay: 15, dnk: 12, sdk: .5, phk: .5, pfd: 2, pct: 1,
      drf: .5, hnd: 1, spd: 8, str: 6, agi: 2, vrt: 1, hst: .5, sta: 2, dur: .5,
      bhd: 2, swb: 1, pas: 2, pvs: 1, piq: 5, blk: 2, stl: 3, ppr: 2, idf: 10, pdf: 8, dfc: 1,
      hiq: 1, drb: 3, orb: 1, int: 1.5
    },
    big: {
      tp: 4, mid: 3, csh: 2, ft: 1, ofc: 4, siq: 1, lay: 13, dnk: 12, sdk: 1, phk: 2, pfd: 5, pct: 1,
      drf: .5, hnd: .5, spd: 2, str: 12, agi: 2, vrt: 2, hst: 1, sta: 2, dur: 1,
      bhd: .5, swb: .5, pas: 1, pvs: .5, piq: 5, blk: 12, stl: 2, ppr: 1, idf: 12, pdf: 6, dfc: 1,
      hiq: 1, drb: 9, orb: 7, int: 1.5
    }
  };
  var RATING_ARCH_MODS = {
    sharpshooter: { tp: 6, mid: 3, csh: 2, ft: 1, lay: -2, dnk: -2, str: -1 },
    slasher: { lay: 4, dnk: 3, spd: 2, swb: 2, agi: 1, tp: -3, mid: -2 },
    post: { lay: 3, dnk: 2, str: 4, pfd: 2, ofc: 2, pct: 1, tp: -2, mid: -1 },
    rim: { blk: 5, idf: 4, drb: 3, orb: 3, str: 2, tp: -2, mid: -1, pas: -1 },
    stretch: { tp: 7, mid: 4, ft: 2, csh: 2, lay: -3, dnk: -3, str: -2, orb: -1 },
    playmaker: { pas: 5, pvs: 4, bhd: 3, swb: 1, piq: 1, str: -2, blk: -1, orb: -1 },
    creator: { bhd: 4, swb: 3, pas: 2, mid: 2, tp: 1, str: -1, blk: -1 },
    wing: {}
  };

  /* 2K27 的潜力是字母评级，不是 0–99 的精确值；这里把名单里的数字潜力
     映射成同一套档位，作为成长预算的硬门槛。 */
  var POTENTIAL_BANDS = [
    { label: 'A+', min: 95, factor: 1.25 },
    { label: 'A', min: 90, factor: 1.15 },
    { label: 'A-', min: 85, factor: 1.05 },
    { label: 'B+', min: 80, factor: .90 },
    { label: 'B', min: 75, factor: .75 },
    { label: 'B-', min: 70, factor: .58 },
    { label: 'C+', min: 65, factor: .38 },
    { label: 'C', min: 60, factor: .20 },
    { label: 'C-', min: 0, factor: .08 }
  ];
  var INTANGIBLES_OVR_RATE = .08; // 2K 的 Intangibles 约每点影响 0.08 OVR
  var ATHLETIC_KEYS = { spd: 1, agi: 1, dnk: 1, vrt: 1, sta: 1, dur: 1, hst: 1 };
  var MENTAL_KEYS = { siq: 1, piq: 1, pvs: 1, hiq: 1, int: 1 };

  function potentialGrade(pot) {
    var v = Number(pot);
    if (!isFinite(v)) v = 70;
    for (var i = 0; i < POTENTIAL_BANDS.length; i++) {
      if (v >= POTENTIAL_BANDS[i].min) return POTENTIAL_BANDS[i];
    }
    return POTENTIAL_BANDS[POTENTIAL_BANDS.length - 1];
  }

  function ratingAttrGroup(k) {
    if (ATHLETIC_KEYS[k]) return 'ath';
    if (MENTAL_KEYS[k]) return 'mental';
    return 'skill';
  }

  function canGrowRatingKey(p, k, phase) {
    var group = ratingAttrGroup(k);
    if (phase === 'growth') {
      if (group === 'ath') return p.age <= (p.peakAge || 27) - 2;
      if (group === 'mental') return true;
      return p.age <= (p.peakEnd || 33) + 1;
    }
    if (phase === 'peak') {
      // 到达巅峰年龄的这一年不再成长；下一年才进入衰退。
      return false;
    }
    if (phase === 'decline') {
      if (group === 'ath') return false;
      if (k === 'int') return true;
      return p.age <= (p.peakEnd || 33) + 2 && (p.workEthic || 3) >= 3;
    }
    return false;
  }

  function canDeclineRatingKey(p, k, phase) {
    var group = ratingAttrGroup(k);
    if (group === 'ath') return p.age >= (p.peakAge || 27) - 1;
    if (phase !== 'decline') return false;
    if (group === 'mental') return k !== 'int' && p.age >= (p.peakEnd || 33) + 3;
    return p.age >= (p.peakEnd || 33) + 1;
  }

  function ratingPosGroup(p) {
    var pos = String(p && p.p || 'SF');
    if (pos.indexOf('PG') === 0 || pos.indexOf('SG') === 0) return 'guard';
    if (pos.indexOf('SF') === 0) return 'wing';
    if (pos.indexOf('PF') === 0 || pos.indexOf('C') === 0) return 'big';
    return 'wing';
  }

  function ratingArchetype(p) {
    var known = p && p.arch;
    if (known && RATING_ARCH_MODS[known]) return known;
    var a = p && p.a || {};
    var pos = String(p && p.p || '');
    var big = pos.indexOf('PF') === 0 || pos.indexOf('C') === 0;
    var guard = pos.indexOf('PG') === 0 || pos.indexOf('SG') === 0;
    if (big) {
      if ((a.tp || 0) >= 74 && (a.mid || 0) >= 62) return 'stretch';
      if ((a.blk || 0) >= 78 && (a.idf || 0) >= 70) return 'rim';
      return 'post';
    }
    if ((a.tp || 0) >= 84 && (a.tp || 0) >= (a.lay || 0) + 3) return 'sharpshooter';
    if (guard && (a.pas || 0) >= 84 && (a.pvs || 0) >= 78) return 'playmaker';
    if ((a.lay || 0) >= 84 || (a.dnk || 0) >= 86) return 'slasher';
    if (guard && (a.bhd || 0) >= 86 && (a.swb || 0) >= 80) return 'creator';
    return 'wing';
  }

  function ratingWeights(p) {
    var group = ratingPosGroup(p);
    var raw = {};
    var base = RATING_BASE_WEIGHTS[group] || RATING_BASE_WEIGHTS.wing;
    ATTR_KEYS.forEach(function (k) { raw[k] = base[k] || 0; });
    var mods = RATING_ARCH_MODS[ratingArchetype(p)] || {};
    Object.keys(mods).forEach(function (k) {
      if (raw[k] != null) raw[k] = Math.max(0, raw[k] + mods[k]);
    });
    var sum = ATTR_KEYS.reduce(function (s, k) { return s + (raw[k] || 0); }, 0) || 1;
    var out = {};
    ATTR_KEYS.forEach(function (k) { out[k] = (raw[k] || 0) / sum; });
    return out;
  }

  // 70 总评附近每点加权属性约 3.0 OVR；越高总评越难涨，99 附近约 2.4。
  function ratingSensitivity(o) {
    var high = clamp((o - 70) / 29, 0, 1);
    return 3.0 - high * 0.6;
  }

  function ratingDeltaOfChanges(p, changes, oldO, weights) {
    var w = weights || ratingWeights(p);
    var raw = 0, intangibles = 0;
    Object.keys(changes || {}).forEach(function (k) {
      var d = changes[k].delta || 0;
      if (k === 'int') {
        intangibles += d;
        return;
      }
      raw += d * (w[k] || 0);
    });
    // 综评补偿 / Intangibles 不按普通 36 项权重走，它是总评的独立修正项。
    var score = raw * ratingSensitivity(oldO == null ? 70 : oldO) +
      intangibles * INTANGIBLES_OVR_RATE;
    var delta = score > 0 ? Math.round(score) : score < 0 ? -Math.round(-score) : 0;
    return { raw: raw, score: score, delta: delta, intangibles: intangibles };
  }

  // 2K27 式属性成长：年龄/阶段/潜力/训练/出场先决定“属性点预算”，
  // 再集中加到少数属性上；总评由属性变化反推，不再按“总评 +N 就 N 个属性 +1”。
  function attributePointBudget(p, phase, ctx) {
    var age = Number(p && p.age) || 25;
    var peak = p && p.peakAge || 27;
    var end = p && p.peakEnd || 33;
    var grade = potentialGrade(p && p.pot == null ? p.o : p.pot);
    var training = Math.max(0, Number(ctx && ctx.training) || 0);
    var mpg = Math.max(0, Math.min(48, Number(ctx && ctx.mpg) || 0));
    var gap = ctx && ctx.gap != null ? Math.max(0, Number(ctx.gap) || 0) :
      Math.max(0, Number(p && p.pot || p && p.o || 70) - Number(p && p.o || 70));
    var base;
    if (phase === 'growth') {
      var runway = Math.max(0, peak - age);
      base = 8 + runway * 2.2;
      base *= 0.55 + grade.factor * 0.55;
      base += Math.min(7, training * 0.8);
      base += Math.min(4, Math.max(0, (mpg - 16) / 8));
      // 低潜力或潜力缺口很小时，2K 可能整季不涨；不要为了“有变化”硬塞属性点。
      if (gap <= 1) base = 0;
      else if (gap < 5) base *= 0.55 + gap * 0.09;
    } else if (phase === 'peak') {
      // 巅峰年只维持，不再分配成长点；下一年才进入衰退。
      base = 0;
    } else {
      var past = Math.max(1, age - end);
      // 衰退也先给“属性点预算”，但预算明显小于成长档，避免 35+ 一季掉 7–8 点总评。
      base = 3.5 + past * 1.4 + training * 0.2;
      base *= 0.78 + (p.workEthic || 3) * 0.07;
    }
    return Math.max(0, Math.min(40, Math.round(base)));
  }

  function applyAttributeDelta(p, targetDelta, phase, seasonNo, ctx) {
    if (!p || !p.a) return null;
    var target = Number(targetDelta) || 0;
    if (!target) return null;
    var oldO = p.o == null ? 70 : p.o;
    var gap = ctx && ctx.gap != null ? Math.max(0, Number(ctx.gap) || 0) :
      Math.max(0, Number(p.pot == null ? oldO : p.pot) - oldO);
    var budget = attributePointBudget(p, phase, ctx || { gap: gap });
    if (!budget) return null;
    var w = ratingWeights(p);
    var grade = potentialGrade(p.pot == null ? oldO : p.pot);
    var sign = target < 0 ? -1 : 1;
    var sens = Math.max(0.1, ratingSensitivity(oldO));
    var maxPoints = budget;
    var perKeyCap = phase === 'decline'
      ? Math.min(12, Math.max(3, Math.round(maxPoints * 0.32)))
      : Math.min(14, Math.max(3, Math.round(maxPoints * 0.38)));
    var rnd = rngFrom((nameHash(p.n + ':attr2:' + (seasonNo == null ? 0 : seasonNo) + ':' +
      (p.age || 0) + ':' + target + ':' + phase) ^ 0x9e3779b9) >>> 0);
    var out = {}, used = {}, focus = {}, raw = 0, points = 0;

    function usable(key) {
      return typeof p.a[key] === 'number' && p.a[key] >= 25 && p.a[key] <= 99;
    }
    function applyPoint(key, delta) {
      if (!usable(key)) return 0;
      var cap = key === 'int' ? Math.min(3, perKeyCap) : perKeyCap;
      if ((used[key] || 0) >= cap) return 0;
      var old = p.a[key];
      var next = clamp(old + delta, 25, 99);
      var d = next - old;
      if (!d) return 0;
      p.a[key] = next;
      if (!out[key]) out[key] = { from: old, to: next, delta: d };
      else {
        out[key].to = next;
        out[key].delta = next - out[key].from;
      }
      used[key] = (used[key] || 0) + Math.abs(d);
      points += Math.abs(d);
      // int 用独立的总评修正率参与循环，避免被普通 36 项权重淹没。
      raw += d * (key === 'int' ? INTANGIBLES_OVR_RATE / sens : (w[key] || 0));
      return Math.abs(d);
    }
    function pickKey(keys, direction) {
      var cand = [], total = 0;
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!usable(k)) continue;
        var cap = k === 'int' ? Math.min(3, perKeyCap) : perKeyCap;
        if ((used[k] || 0) >= cap) continue;
        var old = p.a[k];
        var next = clamp(old + direction, 25, 99);
        if (next === old) continue;
        var room = direction > 0
          ? Math.max(0.10, Math.min(1, (99 - old) / 35))
          : Math.max(0.30, Math.min(1.2, (old - 25) / 45));
        var shape = Math.pow(Math.max(0.0001, w[k] || 0), 0.55);
        var group = ratingAttrGroup(k);
        var cat = direction > 0
          ? (group === 'mental' ? 1.15 : group === 'ath' ? 1.0 : 1.0)
          : (group === 'ath' ? 1.8 : group === 'skill' ? 0.9 : 0.6);
        if (k === 'int' && direction > 0) cat *= p.age >= 27 ? 1.4 : 1.0;
        var q = shape * room * (focus[k] || 1) * cat * (0.85 + rnd() * 0.3);
        if (!isFinite(q) || q <= 0) continue;
        cand.push({ k: k, q: q });
        total += q;
      }
      if (!cand.length || total <= 0) return null;
      var r = rnd() * total, pick = cand[cand.length - 1];
      for (var j = 0; j < cand.length; j++) {
        r -= cand[j].q;
        if (r <= 0) { pick = cand[j]; break; }
      }
      focus[pick.k] = (focus[pick.k] || 1) * 2.2;
      return pick.k;
    }

    var allKeys = Object.keys(p.a).filter(usable);
    // 年轻球员的“身体变化”：即使整体在成长，也可能有一两项运动能力掉点。
    if (phase === 'growth' && rnd() < (p.age >= (p.peakAge || 27) - 2 ? 0.55 : 0.26)) {
      var bodyKeys = allKeys.filter(function (k) { return ratingAttrGroup(k) === 'ath' && p.a[k] > 30; });
      var bodyKey = bodyKeys.length ? bodyKeys[Math.floor(rnd() * bodyKeys.length)] : null;
      if (bodyKey) applyPoint(bodyKey, -(1 + Math.floor(rnd() * 2)));
    }
    // 老将即使整体衰退，技术/智商/综评补偿仍可能小幅上涨。
    if (sign < 0) {
      var posKeys = allKeys.filter(function (k) {
        return canGrowRatingKey(p, k, phase) && (k === 'int' || ratingAttrGroup(k) !== 'ath');
      });
      var posBudget = (p.age >= (p.peakEnd || 33) + 1 ? 1 : 0) + ((p.workEthic || 3) >= 4 ? 1 : 0);
      if (p.age >= 30) posBudget = Math.max(1, posBudget);
      for (var pi = 0; pi < posBudget && points < maxPoints; pi++) {
        var pk = pickKey(posKeys, 1);
        if (!pk) break;
        applyPoint(pk, 1 + Math.floor(rnd() * 2));
      }
    }

    // 主方向：成长集中加到高权重/高剩余空间属性，衰退集中掉运动能力和部分技术。
    var mainKeys = allKeys.filter(function (k) {
      return sign > 0 ? canGrowRatingKey(p, k, phase) : canDeclineRatingKey(p, k, phase);
    });
    function focusScore(k) {
      var group = ratingAttrGroup(k);
      var room = sign > 0
        ? Math.max(0.10, Math.min(1, (99 - p.a[k]) / 35))
        : Math.max(0.30, Math.min(1.2, (p.a[k] - 25) / 45));
      var cat = sign > 0
        ? (group === 'mental' ? 1.15 : 1)
        : (group === 'ath' ? 2.2 : group === 'skill' ? 0.9 : 0.6);
      return Math.pow(Math.max(0.0001, w[k] || 0), 0.55) * room * cat;
    }
    mainKeys.sort(function (a, b) { return focusScore(b) - focusScore(a); });
    // 2K 的单项大跳通常集中在 3–5 个“招牌属性”上；再带 4–6 个配套属性小改。
    var picks = mainKeys.slice(0, 9);
    if (!picks.length) return null;
    function spendOn(k, amount) {
      if (!amount) return 0;
      var cap = k === 'int' ? Math.min(3, perKeyCap) : perKeyCap;
      var room = cap - (used[k] || 0);
      if (room <= 0) return 0;
      return applyPoint(k, sign * Math.min(amount, room));
    }
    var shares = [0.38, 0.15, 0.12, 0.10, 0.08, 0.06, 0.05, 0.03, 0.03];
    var left = Math.max(0, maxPoints - points), assigned = 0;
    for (var si = 0; si < picks.length && assigned < left; si++) {
      var amt = si === picks.length - 1 ? left - assigned : Math.round(left * shares[si]);
      if (amt <= 0) continue;
      assigned += spendOn(picks[si], amt);
    }
    // 主属性触顶/接近 99 时，把剩余预算分给次选属性，避免预算凭空消失。
    var guard = 0;
    while (assigned < left && guard++ < 12) {
      var moved = 0;
      for (var qi = 0; qi < picks.length && assigned < left; qi++) {
        var extra = Math.min(2, left - assigned);
        var got = spendOn(picks[qi], extra);
        assigned += got;
        moved += got;
      }
      if (!moved) break;
    }
    if (!points) return null;
    var clean = {};
    Object.keys(out).forEach(function (k) {
      if (out[k] && out[k].delta) clean[k] = out[k];
    });
    out = clean;
    if (!Object.keys(out).length) return null;
    points = Object.keys(out).reduce(function (s, k) { return s + Math.abs(out[k].delta); }, 0);
    var rating = ratingDeltaOfChanges(p, out, oldO, w);
    // 年轻球员的成长不能突破“潜力 + 1”；超出的部分从低权重属性上回退，
    // 保证 devHistory.attrs 重放时和 rec.delta 一致。
    if (sign > 0) {
      var growthCap = phase === 'growth' ? Math.min(8, Math.max(1, gap), oldO >= 90 ? 6 : 8) : 2;
      var trimGuard = 0;
      while (rating.delta > growthCap && trimGuard++ < 120) {
        var posKeys = Object.keys(out).filter(function (k) { return out[k].delta > 0; });
        if (!posKeys.length) break;
        posKeys.sort(function (a, b) {
          return (w[a] || 0) - (w[b] || 0) || (out[a].delta - out[b].delta);
        });
        var cut = posKeys[0], old = p.a[cut], next = old - 1;
        if (next < 25) { delete out[cut]; continue; }
        p.a[cut] = next;
        out[cut].to = next;
        out[cut].delta = next - out[cut].from;
        if (!out[cut].delta) delete out[cut];
        points--;
        rating = ratingDeltaOfChanges(p, out, oldO, w);
      }
    } else {
      // 40 是数据下限；如果属性反推会跌破 40，回退一两点，保证记录可重放。
      var floorGuard = 0;
      while (rating.delta < 0 && oldO + rating.delta < 40 && floorGuard++ < 80) {
        var negKeys = Object.keys(out).filter(function (k) { return out[k].delta < 0; });
        if (!negKeys.length) break;
        negKeys.sort(function (a, b) {
          return (w[b] || 0) - (w[a] || 0) || (out[b].delta - out[a].delta);
        });
        var cutN = negKeys[0], oldN = p.a[cutN], nextN = oldN + 1;
        if (nextN > 99) { delete out[cutN]; continue; }
        p.a[cutN] = nextN;
        out[cutN].to = nextN;
        out[cutN].delta = nextN - out[cutN].from;
        if (!out[cutN].delta) delete out[cutN];
        points--;
        rating = ratingDeltaOfChanges(p, out, oldO, w);
      }
    }
    return {
      changes: out, points: points, budget: maxPoints, perKeyCap: perKeyCap,
      target: target, potentialGrade: grade.label,
      raw: rating.raw, score: rating.score, delta: rating.delta,
      overall: clamp(oldO + rating.delta, 40, 99)
    };
  }

  function agingDelta(p, gap, roll, phase, ctx) {
    var ethic = p.workEthic || 3;
    var progRate = p.progRate || 2;
    var regRate = p.regRate || 2;
    var grade = potentialGrade(p.pot == null ? p.o : p.pot);
    var factor = grade.factor;
    var training = ctx && ctx.training || 0;
    var mpg = ctx && ctx.mpg || 0;
    if (phase === 'growth') {
      var runway = Math.max(0, (p.peakAge || 27) - p.age);
      var base = runway >= 5 ? 2.6 : runway >= 3 ? 1.8 : 1.0;
      var gapBonus = Math.min(1.8, gap * 0.18);
      var raw = (base + gapBonus) * factor +
        (ethic - 3) * 0.14 + (progRate - 2) * 0.14 + (roll - 0.5) * 1.0 +
        Math.min(1.2, training * 0.04);
      if (ctx && ctx.gp) raw += clamp((mpg - 22) / 20 * 0.6, -0.3, 0.7);
      if (factor <= 0.25 && gap < 4) raw -= 0.5;
      return Math.min(Math.max(0, Math.round(raw)), Math.max(0, gap));
    }
    if (phase === 'peak') {
      // 巅峰年停止成长，也不在本年衰退；PeakAge+1 才进入 decline。
      return 0;
    }
    var past = Math.max(1, p.age - (p.peakAge || p.peakEnd || 33));
    var baseDecline = 1 + Math.floor((past - 1) / 2);
    if (p.age >= 36) baseDecline += 1;
    if (p.age >= 39) baseDecline += 1;
    var rawDecline = baseDecline + (3 - ethic) * 0.18 + (regRate - 2) * 0.15 + (roll - 0.5) * 0.8;
    return -Math.min(5, Math.max(1, Math.round(rawDecline)));
  }

  /* 徽章成长：显式 badges 在赛季结算时按年龄阶段、赛季特训、出场表现升降级。
     推导徽章不单独加等级，只记录由属性/特训带来的变化；原始徽章不会凭空重算。 */
  function badgesReady() {
    return !!(BADGES && BADGES.resolve && BADGES.normalizeBadges);
  }

  function explicitBadgesOf(p) {
    if (!badgesReady() || !p || !Array.isArray(p.badges) || !p.badges.length) return [];
    return BADGES.normalizeBadges(p.badges);
  }

  function badgeTrainingGain(state, name) {
    var tr = state && state.training || {};
    if (tr.seasonDev && tr.seasonDev[name] != null) {
      return clamp(Number(tr.seasonDev[name]) || 0, 0, 40);
    }
    var gain = 0, log = tr.log || [];
    for (var i = 0; i < log.length; i++) {
      var e = log[i];
      if (!e) continue;
      if (e.n === name && e.gain != null) gain += Number(e.gain) || 0;
      else if (e.txt && String(e.txt).indexOf(name + ' ') === 0) {
        var m = String(e.txt).match(/特训\s*\+(\d+)/);
        if (m) gain += Number(m[1]) || 0;
      }
    }
    return clamp(gain, 0, 40);
  }

  function badgeStatLine(state, name) {
    var s = state && state.players && state.players[name] || {};
    var gp = Number(s.gp) || 0;
    var totalMin = Number(s.min) || 0;
    return {
      gp: gp,
      mpg: gp ? totalMin / gp : 0,
      pts: gp ? (Number(s.pts) || 0) / gp : 0,
      reb: gp ? (Number(s.reb) || 0) / gp : 0,
      ast: gp ? (Number(s.ast) || 0) / gp : 0,
      stl: gp ? (Number(s.stl) || 0) / gp : 0,
      blk: gp ? (Number(s.blk) || 0) / gp : 0,
      to: gp ? (Number(s.to) || 0) / gp : 0,
      fgm: Number(s.fgm) || 0,
      fga: Number(s.fga) || 0,
      tpm: Number(s.tpm) || 0,
      tpa: Number(s.tpa) || 0
    };
  }

  function badgePerformanceScore(state, p, id, st) {
    var o = Number(p && p.o) || 70;
    if (!st || !st.gp) return clamp((o - 65) / 45 + 0.15, 0.12, 0.62);
    var cat = badgesReady() ? BADGES.meta(id).cat : '';
    var fg = st.fga ? clamp(st.fgm / st.fga, 0, 1) : 0.45;
    var three = st.tpa ? clamp(st.tpm / st.tpa, 0, 1) : 0.35;
    var v;
    if (cat === '投篮') v = 0.75 * (st.pts / 24) + 0.25 * (three * 1.25);
    else if (cat === '终结') v = 0.80 * (st.pts / 24) + 0.20 * (fg * 1.2);
    else if (cat === '组织') v = (st.ast / 9) + 0.10 * (st.mpg / 34);
    else if (cat === '防守') v = ((st.stl + st.blk) / 2.8) + 0.15 * (st.mpg / 34);
    else if (cat === '篮板') v = (st.reb / 11);
    else if (cat === '体能' || cat === '运动') v = 0.70 * (st.mpg / 34) + 0.30 * ((st.reb + st.stl + st.blk) / 15);
    else v = 0.60 * (st.pts / 24) + 0.40 * (st.mpg / 34);
    return clamp(0.68 * clamp(v, 0, 1.4) + 0.32 * clamp(st.mpg / 34, 0, 1.1), 0, 1.35);
  }

  function badgeSnapshotOf(p, dev) {
    if (!badgesReady()) return [];
    var subject = p;
    if (dev && typeof dev === 'object' && Object.keys(dev).length) {
      subject = { n: p.n, p: p.p, h: p.h, arch: p.arch, dna: p.dna, badges: p.badges, a: {} };
      Object.keys(p.a || {}).forEach(function (k) { subject.a[k] = p.a[k]; });
      Object.keys(dev).forEach(function (k) {
        if (typeof subject.a[k] === 'number') subject.a[k] = clamp(subject.a[k] + (Number(dev[k]) || 0), 25, 99);
      });
    }
    return BADGES.resolve(subject).map(function (b) {
      return { id: b.id, level: b.level, origin: b.origin };
    });
  }

  function badgeDiffOf(before, after, reason) {
    var bm = {}, am = {}, ids = [], seen = {};
    (before || []).forEach(function (b) {
      bm[b.id] = b.level;
      if (!seen[b.id]) { seen[b.id] = 1; ids.push(b.id); }
    });
    (after || []).forEach(function (b) {
      am[b.id] = b.level;
      if (!seen[b.id]) { seen[b.id] = 1; ids.push(b.id); }
    });
    var out = [];
    ids.forEach(function (id) {
      var from = bm[id] || 0, to = am[id] || 0;
      if (from === to) return;
      out.push({
        id: id,
        name: badgesReady() ? BADGES.meta(id).cn : id,
        from: from,
        to: to,
        reason: reason || (from && !to ? '不再满足条件' : !from && to ? '达到徽章条件' : '属性变化')
      });
    });
    return out;
  }

  function badgeDerivedReason(state, p, phase) {
    var parts = [];
    if (phase === 'growth') parts.push('属性成长');
    else if (phase === 'decline') parts.push('年龄衰退');
    if (badgeTrainingGain(state, p.n) > 0) parts.push('特训');
    return parts.join('+') || '属性变化';
  }

  function progressExplicitBadges(state, p, phase, seasonNo) {
    if (!badgesReady() || !Array.isArray(p.badges) || !p.badges.length) return null;
    var list = BADGES.normalizeBadges(p.badges);
    if (!list.length) return null;
    var st = badgeStatLine(state, p.n);
    var trainScore = clamp(badgeTrainingGain(state, p.n) / 8, 0, 1);
    var changes = [], out = [];
    list.forEach(function (b) {
      var level = b.level;
      var perf = badgePerformanceScore(state, p, b.id, st);
      var upBase = phase === 'growth' ? 0.20 : phase === 'peak' ? 0.09 : 0.015;
      var upChance = clamp(upBase + 0.24 * trainScore + 0.22 * perf - (b.level - 1) * 0.035, 0, 0.52);
      var upRoll = (nameHash(p.n + ':badge:' + seasonNo + ':' + b.id + ':up') % 1000) / 1000;
      var downBase = phase === 'decline' ? 0.24 : phase === 'peak' ? 0.03 : 0.004;
      var downChance = clamp(downBase + 0.18 * (1 - Math.min(1, perf)) + (phase === 'decline' ? 0.06 : 0) - 0.06 * trainScore, 0, 0.55);
      var reason = '';
      if (level < 4 && upRoll < upChance) {
        level++;
        var parts = [];
        if (phase === 'growth') parts.push('成长');
        if (trainScore >= 0.2) parts.push('特训');
        if (perf >= 0.55) parts.push('表现');
        reason = parts.join('+') || '赛季评估';
      } else if (level > 1) {
        var downRoll = (nameHash(p.n + ':badge:' + seasonNo + ':' + b.id + ':down') % 1000) / 1000;
        if (downRoll < downChance) {
          level--;
          reason = phase === 'decline' ? '年龄衰退' : st.gp < 10 ? '出场不足' : '表现下滑';
        }
      }
      out.push({ id: b.id, level: level });
      if (level !== b.level) {
        changes.push({
          id: b.id,
          name: BADGES.meta(b.id).cn,
          from: b.level,
          to: level,
          reason: reason
        });
      }
    });
    if (changes.length) p.badges = out;
    return { list: list, out: out, changes: changes };
  }


  function agePlayers(state, seasonNo) {
    var changes = [];
    var seen = {};
    var logSeason = seasonNo == null ? state.season : seasonNo;
    function one(p) {
      if (!p || seen[p.n]) return;
      seen[p.n] = true;
      ensureProgressionMeta(p);
      if (p.age == null) p.age = 25;
      var dev = state.training && state.training.dev && state.training.dev[p.n];
      var explicit = explicitBadgesOf(p).length > 0;
      var beforeSnap = explicit ? badgeSnapshotOf(p, dev) :
        (p.badgeSnapshot && p.badgeSnapshot.length ? p.badgeSnapshot.slice() : badgeSnapshotOf(p, dev));
      // 先按“当前年龄”判断阶段，再年龄 +1：26 岁、巅峰 27 的球员还能完成最后一次成长；
      // 27 岁打完巅峰季后，下一次休赛期（28 岁）立刻进入衰退。
      var phase = progressionPhase(p);
      if (phase === 'peak') phase = 'decline';
      p.age++;
      var oldO = p.o, oldPot = p.pot == null ? p.o : p.pot;
      var gap = Math.max(0, oldPot - oldO);
      var roll = (nameHash(p.n + ':' + logSeason + ':age') % 1000) / 1000;
      var stat = state.players && state.players[p.n] || {};
      var training = badgeTrainingGain(state, p.n);
      var mpg = stat.gp ? (stat.min || 0) / stat.gp : 0;
      var delta = agingDelta(p, gap, roll, phase, {
        gp: stat.gp || 0,
        mpg: mpg,
        training: training
      });
      if (p.o < 55 && delta < 0) delta = Math.max(delta, -1);
      // 先按年龄/阶段/潜力/训练/出场分配属性点，再由属性变化反推总评；
      // 不再用“总评 +N 就只给 N 个单项 +1”的线性写法。
      var attrResult = applyAttributeDelta(p, delta, phase, logSeason, {
        gp: stat.gp || 0, mpg: mpg, training: training, gap: gap
      });
      var newO = attrResult ? attrResult.overall :
        (delta < 0 ? clamp(oldO + delta, 40, 99) : oldO);
      p.o = newO;
      if (phase === 'decline') p.pot = Math.max(newO, Math.min(oldPot, newO + 1));
      else p.pot = Math.max(newO, oldPot);
      var attrChanges = attrResult ? attrResult.changes : null;
      var badgeProg = progressExplicitBadges(state, p, phase, logSeason);
      var afterSnap = badgeSnapshotOf(p, dev);
      var badgeChanges = badgeProg && badgeProg.changes.length ? badgeProg.changes :
        (explicit ? [] : badgeDiffOf(beforeSnap, afterSnap, badgeDerivedReason(state, p, phase)));
      var rec = {
        season: logSeason, n: p.n, age: p.age, phase: phase, peakAge: p.peakAge, peakEnd: p.peakEnd,
        peakMin: p.peakMin, peakMax: p.peakMax, potMin: p.potMin, potMax: p.potMax,
        from: oldO, to: newO, delta: newO - oldO, pot: p.pot, potFrom: oldPot, team: p.t,
        targetDelta: delta, attrPoints: attrResult ? attrResult.points : 0,
        attrBudget: attrResult ? attrResult.budget : 0,
        potentialGrade: attrResult ? attrResult.potentialGrade : potentialGrade(oldPot).label,
        ratingModel: 'weighted', attrs: attrChanges
      };
      if (badgeChanges.length) {
        rec.badges = {
          source: explicit ? 'data' : 'derived',
          before: beforeSnap,
          after: afterSnap,
          changes: badgeChanges
        };
      }
      p.badgeSnapshot = afterSnap;
      p.devHistory = (p.devHistory || []).concat([rec]).slice(-8);
      if (newO !== oldO || (rec.badges && rec.badges.changes.length)) changes.push(rec);
    }
    (DATA.players || []).forEach(one);
    (state.extraPlayers || []).forEach(one);
    state.agingLog = (state.agingLog || []).concat(changes).slice(-400);
    var mine = changes.filter(function (c) { return c.team === state.user && c.delta !== 0; });
    var up = mine.filter(function (c) { return c.delta > 0; }).sort(function (a, b) { return b.delta - a.delta; }).slice(0, 3);
    var down = mine.filter(function (c) { return c.delta < 0; }).sort(function (a, b) { return a.delta - b.delta; }).slice(0, 3);
    if (up.length || down.length) {
      addNews(state, '发展', '休赛期年龄 +1：' +
        (up.length ? '成长 ' + up.map(function (c) { return c.n + ' ' + c.from + '→' + c.to; }).join('、') : '无明显成长') +
        (down.length ? '；衰退 ' + down.map(function (c) { return c.n + ' ' + c.from + '→' + c.to; }).join('、') : ''));
    }
    return changes;
  }

  function agingLog(state) {
    return (state.agingLog || []).slice(-80).reverse();
  }

  /* ---------- 生涯轨迹 / 退役 ---------- */
  function ensureCareers(state) {
    state.careers = state.careers || {};
    (DATA.players || []).forEach(function (p) {
      var c = state.careers[p.n];
      if (!c) {
        c = state.careers[p.n] = {
          n: p.n, firstSeason: state.season, seasons: 0, age: p.age, o: p.o, bestO: p.o || 0,
          teams: [], teamLog: [], totals: { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0 },
          awards: { mvp: 0, dpoy: 0, roy: 0, sixth: 0, allNba: 0, allDef: 0, champ: 0 },
          retired: false, retiredSeason: null, retireAge: null, lastTeam: p.t || ''
        };
      }
      c.age = p.age; c.o = p.o; c.bestO = Math.max(c.bestO || 0, p.o || 0);
      if (!c.teams || !c.teams.length) {
        c.teams = c.teams || [];
        c.teamLog = c.teamLog || [];
        if (p.t) {
          c.teams.push(p.t);
          c.teamLog.push({ season: c.firstSeason || state.season, team: p.t });
          c.lastTeam = p.t;
        }
      }
      if (c.retired) {
        c.age = c.retireAge || c.age;
        c.o = c.retiredO != null ? c.retiredO : c.o;
        return;
      }
      if (p.t && c.lastTeam !== p.t) {
        c.lastTeam = p.t;
        c.teams.push(p.t);
        c.teamLog.push({ season: state.season, team: p.t });
      }
    });
    return state.careers;
  }

  function careerTick(state, awards) {
    ensureCareers(state);
    var a = awards || (state.awardsHistory || [])[0] || {};
    var ids = { mvp: a.mvp && a.mvp.n, dpoy: a.dpoy && a.dpoy.n, roy: a.roy && a.roy.n, sixth: a.sixth && a.sixth.n, mip: a.mip && a.mip.n };
    var allNba = (a.allNba || []).map(function (x) { return x.n; });
    var allDef = (a.allDef || []).map(function (x) { return x.n; });
    (DATA.players || []).forEach(function (p) {
      var c = state.careers[p.n];
      if (!c || c.retired) return;
      var ps = (state.players || {})[p.n] || {};
      c.seasons++;
      c.totals.gp += ps.gp || 0;
      c.totals.pts += ps.pts || 0;
      c.totals.reb += ps.reb || 0;
      c.totals.ast += ps.ast || 0;
      c.totals.stl += ps.stl || 0;
      c.totals.blk += ps.blk || 0;
      c.age = p.age; c.o = p.o; c.bestO = Math.max(c.bestO || 0, p.o || 0);
      if (ids.mvp === p.n) c.awards.mvp++;
      if (ids.dpoy === p.n) c.awards.dpoy++;
      if (ids.roy === p.n) c.awards.roy++;
      if (ids.sixth === p.n) c.awards.sixth++;
      if (ids.mip === p.n) c.awards.mip = (c.awards.mip || 0) + 1;
      if (allNba.indexOf(p.n) >= 0) c.awards.allNba++;
      if (allDef.indexOf(p.n) >= 0) c.awards.allDef++;
      if (state.champion && p.t === state.champion) c.awards.champ++;
    });
  }

  function careerScore(c) {
    if (!c) return 0;
    var aw = c.awards || {};
    return (c.seasons || 0) * 2 + (aw.mvp || 0) * 26 + (aw.dpoy || 0) * 13 +
      (aw.allNba || 0) * 5 + (aw.allDef || 0) * 3 + (aw.champ || 0) * 8 + (aw.mip || 0) * 3 +
      Math.max(0, (c.bestO || 0) - 78);
  }

  function lastSeasonDecline(p) {
    var hist = (p && p.devHistory) || [];
    for (var i = hist.length - 1; i >= 0; i--) {
      var r = hist[i];
      if (!r) continue;
      var delta = Number(r.delta);
      if (!isFinite(delta) && r.from != null && r.to != null) delta = Number(r.to) - Number(r.from);
      if (!isFinite(delta)) continue;
      return delta < 0 ? Math.abs(delta) : 0;
    }
    return 0;
  }

  // 退役判定：42 岁及以上默认强制退役；38 岁及以上且能力值低于 74 的球员有 80% 概率退役；
  // 其余球员只看上一年的评分衰退幅度。8 分及以上高概率、7 分中概率、6 分小概率。
  function retirementChance(p) {
    var age = (p && p.age) || 0;
    var o = Number(p && p.o);
    if (age >= 42) {
      return { chance: 1, forced: true, drop: lastSeasonDecline(p), tier: 'force', reason: '年满 42 岁，默认强制退役' };
    }
    var drop = lastSeasonDecline(p);
    var base;
    if (drop >= 8) base = { chance: 0.82, forced: false, drop: drop, tier: 'high', reason: '上一年评分衰退 ' + drop + ' 分（高概率）' };
    else if (drop >= 7) base = { chance: 0.48, forced: false, drop: drop, tier: 'mid', reason: '上一年评分衰退 ' + drop + ' 分（中等概率）' };
    else if (drop >= 6) base = { chance: 0.18, forced: false, drop: drop, tier: 'low', reason: '上一年评分衰退 ' + drop + ' 分（小概率）' };
    else base = { chance: 0, forced: false, drop: drop, tier: 'none', reason: '' };
    if (isFinite(o) && o > 0 && o < 74 && age >= 38) {
      if (base.chance >= 0.8) {
        return Object.assign({}, base, { reason: base.reason + '；38 岁以上且能力值低于 74（80% 保底）' });
      }
      return { chance: 0.8, forced: false, drop: drop, tier: 'age-low', reason: '38 岁以上且能力值低于 74（80% 概率）' };
    }
    return base;
  }

  function prepareRetirementWindow(state) {
    ensureCareers(state);
    var existing = state.retirementWindow;
    if (existing && existing.season === state.season) {
      // 旧存档里 empty window 曾直接 done=true，导致历史时代看不到退役流程。
      // 只有真正执行过 resolveRetirements 的窗口才算已完成。
      if (existing.done && !existing.resolvedAt) existing.done = false;
      return existing;
    }
    var rnd = rngFrom(((state.seed || 1) + (state.season || 1) * 7717) >>> 0);
    var candidates = [], teamCount = {};
    (DATA.players || []).forEach(function (p) {
      if (!p || !state.careers[p.n] || state.careers[p.n].retired) return;
      var info = retirementChance(p);
      if (!info.chance) return;
      var roll = rnd();
      if (!info.forced && roll >= info.chance) return;
      var team = p.t || '';
      var mine = team && team === state.user;
      // 玩家本队不设人数上限；AI 每队最多 2 人，避免一次休赛期名单被抽空。
      if (!mine && team && (teamCount[team] || 0) >= 2) return;
      if (!mine && team) teamCount[team] = (teamCount[team] || 0) + 1;
      candidates.push({
        n: p.n, team: team, mine: !!mine, age: p.age, o: p.o, pos: p.p || '',
        drop: info.drop || 0, tier: info.tier, chance: info.chance,
        forced: !!info.forced, reason: info.reason, keep: false
      });
    });
    candidates.sort(function (a, b) {
      if (a.mine !== b.mine) return a.mine ? -1 : 1;
      return (b.age - a.age) || (a.o - b.o);
    });
    state.retirementWindow = {
      season: state.season,
      candidates: candidates,
      // 即使没有候选人，也要保留一个待确认窗口，保证每个时代每一年都有退役流程。
      done: false,
      popupShown: false,
      resolvedAt: null,
      stayed: []
    };
    return state.retirementWindow;
  }

  function resolveRetirements(state) {
    ensureCareers(state);
    var win = prepareRetirementWindow(state);
    if (win.done) return { ok: true, retired: [], stayed: win.stayed || [], already: true };
    var retired = [], stayed = [];
    win.candidates.forEach(function (c) {
      var p = (DATA.players || []).filter(function (x) { return x && x.n === c.n; })[0];
      if (!p) return;
      if (c.mine && c.keep) {
        stayed.push(c.n);
        return;
      }
      var rec = retirePlayer(state, p);
      if (rec) retired.push(rec);
    });
    win.done = true;
    win.resolvedAt = { season: state.season, day: state.day };
    win.stayed = stayed;
    if (retired.length) addNews(state, '联盟', '退役流程完成：' + retired.length + ' 名球员退役' + (stayed.length ? '，' + stayed.length + ' 名球员留队' : ''));
    else if (stayed.length) addNews(state, '球队', '退役申请已处理：' + stayed.length + ' 名球员选择继续征战');
    return { ok: true, retired: retired, stayed: stayed, already: false };
  }

  function processRetirements(state) {
    return resolveRetirements(state);
  }

  function retirePlayer(state, p) {
    state.hallOfFame = state.hallOfFame || [];
    state.injuries = state.injuries || {};
    state.injuryDetails = state.injuryDetails || {};
    var c = state.careers[p.n];
    if (!c) return null;
    c.retired = true;
    c.retiredSeason = state.season;
    c.retireAge = p.age;
    c.retiredO = p.o;
    c.lastTeam = p.t || c.lastTeam || '';
    state.retired = state.retired || [];
    var rec = {
      n: p.n, season: state.season, age: p.age, o: p.o, team: p.t || '',
      seasons: c.seasons, totals: c.totals, awards: c.awards, score: Math.round(careerScore(c))
    };
    state.retired.unshift(rec);
    if (state.retired.length > 200) state.retired.length = 200;
    // 名人堂（退役后判定，满足任一即可）：MVP/DPOY、两次以上最佳阵、生涯综合评分达标，或年满 36 岁且评分/场次达标；随队夺冠的边缘轮换不单独入选。
    var aw = c.awards || {};
    var hofByHonor = (aw.mvp || 0) > 0 || (aw.dpoy || 0) > 0 || (aw.allNba || 0) >= 2;
    var hofByScore = careerScore(c) >= 45;
    var hofByVeteran = (p.age || 0) >= 36 && ((p.o - 75) * 2 + (c.totals.gp || 0) / 82 * 10) >= 26;
    if (!state.hallOfFame.some(function (x) { return x.n === p.n; }) && (hofByHonor || hofByScore || hofByVeteran)) {
      state.hallOfFame.push({ n: p.n, season: state.season, o: p.o, gp: c.totals.gp, note: '生涯荣誉、综合评分或老将资历达到入选标准' });
    }
    state.assignments = state.assignments || {};
    state.assignments[p.n] = '';
    state.basePlayers = (state.basePlayers || []).filter(function (x) { return x.n !== p.n; });
    state.extraPlayers = (state.extraPlayers || []).filter(function (x) { return x.n !== p.n; });
    delete state.contracts[p.n];
    delete state.players[p.n];
    if (state.roles) delete state.roles[p.n];
    if (state.minutes) delete state.minutes[p.n];
    delete state.injuries[p.n];
    delete state.injuryDetails[p.n];
    addNews(state, '退役', p.n + ' 宣布退役：' + c.seasons + ' 个赛季，生涯 ' + c.totals.gp + ' 场，评分 ' + p.o);
    syncData(state);
    return rec;
  }

  function careerList(state) {
    ensureCareers(state);
    return Object.keys(state.careers).map(function (n) {
      var c = state.careers[n];
      return {
        n: n, age: c.age, o: c.o, seasons: c.seasons, teams: c.teams || [],
        teamLog: (c.teamLog || []).slice(-6), totals: c.totals, awards: c.awards,
        retired: !!c.retired, retiredSeason: c.retiredSeason, score: Math.round(careerScore(c))
      };
    }).sort(function (a, b) { return (b.retired - a.retired) || (b.score - a.score) || (b.o - a.o); });
  }

  function careerOf(state, name) {
    ensureCareers(state);
    return state.careers[name] || null;
  }

  function newSeason(state) {
    state.history = state.history || [];
    var ut = state.teams[state.user];
    var winsMet = ut.w >= state.goals.wins;
    var need = { '打进季后赛': 1, '首轮': 1, '分区半决赛': 2, '分区决赛': 3 }[state.goals.playoff] || 1;
    var poMet = deepestRound(state) >= need;
    var delta = (winsMet ? 8 : -6) + (poMet ? 6 : -6);
    state.approval = clamp(state.approval + delta, 5, 99);
    staffSeasonTick(state);
    var awards = recordAwards(state);
    careerTick(state, awards);
    state.history.push({
      season: state.season, champion: state.champion, user: state.user,
      uw: ut.w, ul: ut.l, mvp: (mvp(state) || {}).n || null,
      goalWins: state.goals.wins, winsMet: winsMet, poMet: poMet
    });
    addNews(state, '联盟', '第 ' + state.season + ' 赛季结束，总冠军：' + (state.champion || '—') + '；' +
      teamName(state, state.user) + ' ' + ut.w + '-' + ut.l + (poMet ? '，完成季后赛目标' : '，未完成季后赛目标'));

    // 在重置赛季统计前保存一份场均快照，供下赛季“进步最快球员”比较。
    snapshotSeasonStats(state);
    state.season++;
    state.seasonAwards = null;
    // 工资帽随年份推进：增长率按时代各自设定（80 年代 10% 左右，现代 5% 左右）
    state.capScale = Math.round((state.capScale || 1) * (1 + capGrowthNext(state)) * 10000) / 10000;
    capScaleApply(state);
    state.day = 0;
    state.lastGrantWeek = 0;
    state.lastAutoTrade = 0;
    state.lastLeagueTrade = 0;
    state.lastLeagueTradeCheck = 0;
    state.deadlinePromptedSeason = null;
    state.aiOffer = null;
    state.aiOfferBan = null;
    state.aiOfferBanSeason = null;
    state.phase = 'regular';
    state.offseasonStage = null;
    state.draft = null;
    state.freeAgency = null;
    state.playoffs = null;
    state.champion = null;
    state.training.buffs = [];
    state.training.points = Math.max(state.training.points, 3);
    state.scout.points = Math.max(state.scout.points, 3);
    state.scout.tasks = [];
    state.injuries = {};
    state.injuryDetails = {};
    state.injuryDay = 0;
    if (!state.progressionApplied) agePlayers(state, state.season);
    state.progressionApplied = false;
    // 赛季结算用完训练日志后再清空；seasonDev 是本赛季特训投入，供徽章成长判定。
    state.training.log = [];
    state.training.seasonDev = {};
    state.plan = { opp: null, focus: 'none' };
    state.assistMarket = makeAssistMarket(state.seed + state.season * 131);
    state.market = newMarket(state.seed + state.season * 97);
    Object.keys(state.teams).forEach(function (k) {
      var t = state.teams[k];
      t.w = t.l = t.hw = t.hl = t.aw = t.al = 0; t.pf = t.pa = 0; t.streak = 0; t.last10 = [];
    });
    // 选秀/自由市场新增的球员也要有赛季统计条目
    (DATA.players || []).forEach(function (p) {
      if (!state.players[p.n]) {
        state.players[p.n] = { n: p.n, t: p.t, gp: 0, gs: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, pf: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 };
      }
      state.players[p.n].t = p.t;
    });
    Object.keys(state.players).forEach(function (k) {
      var p = state.players[k];
      ['gp', 'min', 'pts', 'reb', 'ast', 'stl', 'blk', 'to', 'pf', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta'].forEach(function (f) { p[f] = 0; });
    });
    state.sched = buildSchedule((state.seed + state.season * 7919) >>> 0);
    trimRoster(state, state.user, 18);
    Object.keys(state.teams).forEach(function (ab) { if (ab !== state.user) trimRoster(state, ab, 18); });
    Object.keys(state.teams).forEach(function (ab) { fillRoster(state, ab); });
    syncData(state);
    ensureCareers(state);
    state.goals = makeGoals(state);
    ensurePicks(state);
    state.draftPreview = null;
    state.scout.combine = {};
    addNews(state, '球队', '新赛季目标：' + state.goals.wins + ' 胜，' + state.goals.playoff);
    return state;
  }

  /* ---------- 存档 ---------- */
  var KEY = 'nba_league_save_v1';
  var SLOT_INDEX_KEY = 'nba_league_slots_v2';
  var SLOT_PREFIX = 'nba_league_slot_v2_';
  var ACTIVE_SLOT_KEY = 'nba_league_active_slot_v2';
  var SAVE_COMPRESS_PREFIX = 'lz1:';
  var activeSlot = null;
  var autoSaveSuspended = false;
  var saveError = '';
  var saveNotice = '';
  var MAX_SAVE_SLOTS = 6;
  var lastStorageError = '';

  function readRaw(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeRaw(key, value) {
    try { localStorage.setItem(key, value); lastStorageError = ''; return true; }
    catch (e) { lastStorageError = (e && e.name) || 'StorageError'; return false; }
  }
  function saveErrorText() {
    if (lastStorageError === 'QuotaExceededError') return '浏览器存档空间不足，请删除不用的存档槽或清理站点数据后重试';
    if (lastStorageError === 'SecurityError') return '浏览器禁止本地存储，请关闭无痕模式或允许本站保存数据';
    if (!lastStorageError) return '浏览器存储不可用';
    return '浏览器存储不可用（' + lastStorageError + '）';
  }
  function getSaveError() { return saveError; }
  // 存档 JSON 里有大量重复的球员/赛程字段，压缩后再写入 localStorage。
  // 旧存档仍是明文，读取时自动识别；新存档带 lz1: 前缀。
  function packedFromRaw(raw) {
    if (typeof LZString !== 'undefined' && LZString.compressToUTF16) {
      try {
        var packed = LZString.compressToUTF16(raw);
        if (packed && packed.length < raw.length) return SAVE_COMPRESS_PREFIX + packed;
      } catch (e) {}
    }
    return raw;
  }
  function encodeSave(state) {
    var raw;
    try { raw = JSON.stringify(state); } catch (e) { return null; }
    return packedFromRaw(raw);
  }
  // 存档压缩放到 Worker 里做：LZString 压缩 1MB 级状态在主线程会占 100ms+，
  // 手机上接近 500ms，正是“开始联盟/自动保存”卡顿的来源。先立即写明文保证
  // 存档不丢，再由 Worker 压缩后原位替换；Worker 不可用时保留明文存档。
  var saveCompressWorker = null, saveCompressSeq = 0, saveCompressPending = {};
  function saveCompressLzUrl() {
    try { return new URL('lz-string.min.js', location.href).href; } catch (e) { return 'lz-string.min.js'; }
  }
  function ensureSaveCompressWorker() {
    if (saveCompressWorker) return saveCompressWorker;
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return null;
    try {
      var code = "self.onmessage=function(e){var d=e.data;if(!d||d.cmd!=='compress')return;try{importScripts(d.lz);var p=LZString.compressToUTF16(d.raw);self.postMessage({id:d.id,packed:p})}catch(err){self.postMessage({id:d.id,error:String((err&&err.message)||err)})}};";
      var url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      var w = new Worker(url);
      w.onmessage = function (e) {
        var d = e.data || {}, rec = saveCompressPending[d.id];
        if (!rec) return;
        delete saveCompressPending[d.id];
        if (d.error || !d.packed || d.packed.length >= rec.raw.length) return;
        var key = SLOT_PREFIX + rec.id;
        // 只有当前仍是最新明文时才替换，避免覆盖刚写入的新进度。
        if (readRaw(key) !== rec.raw) return;
        writeRaw(key, SAVE_COMPRESS_PREFIX + d.packed);
      };
      w.onerror = function () {
        try { w.terminate(); } catch (e) {}
        saveCompressWorker = null;
        saveCompressPending = {};
      };
      saveCompressWorker = w;
      return w;
    } catch (e) { return null; }
  }
  function compressSlotInBackground(id, raw) {
    var w = ensureSaveCompressWorker();
    if (!w) return;
    var seq = ++saveCompressSeq;
    saveCompressPending[seq] = { id: id, raw: raw };
    try { w.postMessage({ cmd: 'compress', id: seq, raw: raw, lz: saveCompressLzUrl() }); }
    catch (e) { delete saveCompressPending[seq]; }
  }
  function decodeSave(raw) {    if (typeof raw !== 'string') return null;
    if (raw.indexOf(SAVE_COMPRESS_PREFIX) === 0) {
      if (typeof LZString === 'undefined' || !LZString.decompressFromUTF16) return null;
      try {
        var plain = LZString.decompressFromUTF16(raw.slice(SAVE_COMPRESS_PREFIX.length));
        return typeof plain === 'string' && plain ? plain : null;
      } catch (e) { return null; }
    }
    return raw;
  }
  function isCompressedSave(raw) {
    return typeof raw === 'string' && raw.indexOf(SAVE_COMPRESS_PREFIX) === 0;
  }
  function compactLegacyKey() {
    var raw = readRaw(KEY);
    if (!raw || isCompressedSave(raw)) return false;
    try { JSON.parse(raw); } catch (e) { return false; }
    var packed = packedFromRaw(raw);
    if (packed && packed.length < raw.length && writeRaw(KEY, packed)) return true;
    return false;
  }
  function compactSlotPayloads(exceptId) {
    var idx = loadIndex();
    var changed = false;
    for (var i = 0; i < idx.slots.length; i++) {
      var id = idx.slots[i] && idx.slots[i].id;
      if (!id || id === exceptId) continue;
      var key = SLOT_PREFIX + id;
      var raw = readRaw(key);
      if (!raw || isCompressedSave(raw)) continue;
      try { JSON.parse(raw); } catch (e) { continue; }
      var packed = packedFromRaw(raw);
      if (packed && packed.length < raw.length && writeRaw(key, packed)) changed = true;
    }
    if (compactLegacyKey()) changed = true;
    return changed;
  }
  function pruneSlotForSpace(exceptId) {
    var idx = ensureSlots();
    var active = getActiveSlot();
    var list = idx.slots.filter(function (s) {
      return s && s.id !== exceptId && s.id !== active;
    }).sort(function (a, b) { return (a.updatedAt || 0) - (b.updatedAt || 0); });
    if (!list.length) {
      list = idx.slots.filter(function (s) { return s && s.id !== exceptId; })
        .sort(function (a, b) { return (a.updatedAt || 0) - (b.updatedAt || 0); });
    }
    if (!list.length) return false;
    return deleteSlot(list[0].id);
  }
  function getSaveNotice() { return saveNotice; }
  function getSlotLimit() { return MAX_SAVE_SLOTS; }
  function writeSlotPayload(state, id) {
    var raw;
    try { raw = JSON.stringify(state); } catch (e) { saveError = '存档序列化失败'; return false; }
    if (!raw) { saveError = '存档序列化失败'; return false; }
    // 大赛季状态明文约 0.5~0.8MB；直接写明文会让几个存档迅速吃满 5MB 配额。
    // 超过阈值就先同步压缩再写，既减少占用，也避免“看起来保存成功、下次却打不开”。
    var payload = raw.length > 180000 ? packedFromRaw(raw) : raw;
    var key = SLOT_PREFIX + id;
    var oldRaw = readRaw(key);
    // 覆盖当前槽时 localStorage 需要同时容纳新旧两份；存档越接近配额上限，
    // 越容易出现“明明只改了一场却保存失败”。失败时先压缩其他槽，再腾出当前槽重试。
    if (writeRaw(key, payload)) {
      saveError = '';
      if (payload === raw) compressSlotInBackground(id, raw);
      return true;
    }
    var packed = packedFromRaw(raw);
    if (packed !== payload && writeRaw(key, packed)) {
      saveError = '';
      return true;
    }
    if (compactSlotPayloads(id) && writeRaw(key, packed)) { saveError = ''; return true; }
    if (pruneSlotForSpace(id) && writeRaw(key, packed)) {
      saveError = '';
      saveNotice = '存档空间不足，已自动清理最旧的非当前存档';
      return true;
    }
    // 最后手段：先删掉当前槽的旧 payload，腾出完整空间再写；失败则恢复旧档。
    if (oldRaw) {
      removeRaw(key);
      if (writeRaw(key, packed)) { saveError = ''; return true; }
      writeRaw(key, oldRaw);
    }
    saveError = saveErrorText();
    return false;
  }
  function removeRaw(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
  function readJSON(key) {
    var raw = readRaw(key);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function slotMeta(state, id, createdAt) {
    var t = (state.teams && state.teams[state.user]) || {};
    var era = eraOf(state);
    var team = ((t.city || '') + (t.cn || state.user || '')).trim() || state.user;
    return {
      id: id,
      user: state.user,
      team: team,
      abbr: state.user,
      era: era.key,
      eraLabel: era.label,
      eraYears: era.years,
      season: state.season || 1,
      seasonLabel: seasonLabel(state),
      w: t.w || 0,
      l: t.l || 0,
      day: state.day || 0,
      phase: state.phase || 'regular',
      title: team + ' · ' + seasonLabel(state),
      createdAt: createdAt || Date.now(),
      updatedAt: Date.now()
    };
  }
  function loadIndex() {
    var idx = readJSON(SLOT_INDEX_KEY);
    if (!idx || !Array.isArray(idx.slots)) idx = { v: 2, slots: [] };
    return idx;
  }
  function writeIndex(idx) { return writeRaw(SLOT_INDEX_KEY, JSON.stringify(idx)); }
  function writeIndexSafe(idx) {
    if (writeIndex(idx)) { saveError = ''; return true; }
    saveError = saveErrorText();
    if (compactSlotPayloads(null) && writeIndex(idx)) { saveError = ''; return true; }
    saveError = saveErrorText();
    return false;
  }
  function ensureSlots() {
    var idx = loadIndex();
    // 索引键一旦存在（哪怕是 {"slots":[]}），就表示用户已经初始化/删除过存档，
    // 不能再把旧版单存档迁回来，否则“删除最后一个存档”会立刻复活成 legacy。
    var indexInitialized = false;
    var indexRaw = readRaw(SLOT_INDEX_KEY);
    if (indexRaw) {
      try {
        var parsedIndex = JSON.parse(indexRaw);
        indexInitialized = !!(parsedIndex && Array.isArray(parsedIndex.slots));
      } catch (e) {}
    }
    // 旧版单存档自动搬进多存档列表，原 KEY 保留作为回滚备份。
    if (!idx.slots.length && !indexInitialized) {
      var legacyRaw = readRaw(KEY);
      if (legacyRaw) {
        var legacy = null;
        try { legacy = JSON.parse(legacyRaw); } catch (e) {}
        if (legacy && legacy.sched && legacy.teams) {
          var id = 'legacy';
          var legacyPayload = encodeSave(legacy) || legacyRaw;
          if (writeRaw(SLOT_PREFIX + id, legacyPayload)) {
            idx.slots.push(slotMeta(legacy, id, Date.now()));
            writeIndex(idx);
            activeSlot = id;
            writeRaw(ACTIVE_SLOT_KEY, id);
            // 旧 KEY 只作为回滚备份保留；压缩它，避免和正式槽位一起吃掉配额。
            if (legacyPayload.length < legacyRaw.length) writeRaw(KEY, legacyPayload);
          }
        }
      }
    }
    compactLegacyKey();
    return idx;
  }
  function putSlot(state, id) {
    var idx = ensureSlots();
    var old = null;
    for (var i = 0; i < idx.slots.length; i++) {
      if (idx.slots[i].id === id) { old = idx.slots[i]; break; }
    }
    var meta = slotMeta(state, id, old ? old.createdAt : Date.now());
    if (!writeSlotPayload(state, id)) return null;
    var next = idx.slots.filter(function (s) { return s.id !== id; });
    next.unshift(meta);
    idx.slots = next;
    if (!writeIndexSafe(idx)) {
      // 新槽已经写入了 payload 但索引失败时，清掉孤儿数据，避免继续占空间。
      if (!old) removeRaw(SLOT_PREFIX + id);
      return null;
    }
    activeSlot = id;
    writeRaw(ACTIVE_SLOT_KEY, id);
    autoSaveSuspended = false;
    return meta;
  }
  function newSlotId() {
    return 'save_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }
  function createSlot(state) {
    saveNotice = '';
    var idx = ensureSlots();
    if (idx.slots.length >= MAX_SAVE_SLOTS) {
      saveError = '存档位已满（最多 ' + MAX_SAVE_SLOTS + ' 个），请先删除不用的存档，或使用「保存到当前槽」';
      return null;
    }
    return putSlot(state, newSlotId());
  }
  function save(state, slotId) {
    // 删掉当前存档后，自动保存必须停手：否则关闭游戏时会把内存里的进度
    // 又写成一个新槽位（或覆盖剩下的另一个槽），看起来像“删了没效果”。
    if (!slotId && autoSaveSuspended) return false;
    saveNotice = '';
    var id = slotId || activeSlot || readRaw(ACTIVE_SLOT_KEY);
    if (!id) {
      var idx = ensureSlots();
      if (idx.slots.length === 1) id = idx.slots[0].id;
      else return false;
    }
    return !!putSlot(state, id);
  }
  function listSaves() {
    var idx = ensureSlots();
    return idx.slots.slice().sort(function (a, b) {
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }
  function loadSlot(id) {
    if (!id) return null;
    var raw = readRaw(SLOT_PREFIX + id);
    if (!raw && id === 'legacy') raw = readRaw(KEY);
    if (!raw) return null;
    try {
      var plain = decodeSave(raw);
      if (!plain) return null;
      var s = JSON.parse(plain);
      if (!s || !s.sched || !s.teams) return null;
      activeSlot = id;
      writeRaw(ACTIVE_SLOT_KEY, id);
      autoSaveSuspended = false;
      return migrate(s);
    } catch (e) { return null; }
  }
  function load() {
    var id = activeSlot || readRaw(ACTIVE_SLOT_KEY);
    if (id) {
      var active = loadSlot(id);
      if (active) return active;
    }
    var idx = ensureSlots();
    if (idx.slots.length) return loadSlot(idx.slots[0].id);
    return null;
  }
  function deleteSlot(id) {
    if (!id) return false;
    var idx = ensureSlots();
    var wasActive = getActiveSlot() === id;
    idx.slots = idx.slots.filter(function (s) { return s.id !== id; });
    if (!writeIndex(idx)) return false;
    removeRaw(SLOT_PREFIX + id);
    if (id === 'legacy') removeRaw(KEY);
    // 删掉最后一个槽后清掉旧版单存档备份，避免以后索引丢失时又迁回来。
    if (!idx.slots.length) removeRaw(KEY);
    if (wasActive) {
      activeSlot = null;
      autoSaveSuspended = true;
      removeRaw(ACTIVE_SLOT_KEY);
    }
    return true;
  }
  function setActiveSlot(id) {
    activeSlot = id || null;
    if (activeSlot) {
      writeRaw(ACTIVE_SLOT_KEY, activeSlot);
      autoSaveSuspended = false;
    } else removeRaw(ACTIVE_SLOT_KEY);
  }
  function getActiveSlot() {
    if (!activeSlot) activeSlot = readRaw(ACTIVE_SLOT_KEY);
    return activeSlot;
  }
  function clearSave() {
    var idx = ensureSlots();
    idx.slots.slice().forEach(function (s) { deleteSlot(s.id); });
    removeRaw(KEY);
    autoSaveSuspended = true;
  }
  function hasSave() { return listSaves().length > 0; }

  function migrateChineseNames(s) {
    if (!s) return s;
    var hasEnglish = false;
    var isEn = function (n) { return /^[A-Za-z]/.test(decodeName(String(n || ''))); };
    if (s.players) Object.keys(s.players).forEach(function (k) { if (isEn(k)) hasEnglish = true; });
    (s.basePlayers || []).forEach(function (p) { if (p && isEn(p.en || p.n)) hasEnglish = true; });
    (s.extraPlayers || []).forEach(function (p) { if (p && isEn(p.en || p.n)) hasEnglish = true; });
    if (!hasEnglish) return s;
    // 新数据里的中文名已经由 setData 生成；旧存档优先对齐这些名字，避免重名后缀不一致。
    var knownByEn = {};
    (DATA && DATA.players ? DATA.players : []).forEach(function (p) {
      if (p && p.en && p.n) knownByEn[p.en] = p.n;
    });
    var map = {}, used = {};
    function mapName(name) {
      if (name == null || name === '') return name;
      var en = decodeName(String(name));
      if (/[\u4e00-\u9fff]/.test(en)) return en;
      if (knownByEn[en]) { map[en] = knownByEn[en]; used[knownByEn[en]] = 1; return knownByEn[en]; }
      if (map[en]) return map[en];
      var zh = zhUniqueOf(en, en, used, '');
      if (used[zh]) {
        var i = 2;
        while (used[zh + '（' + i + '）']) i++;
        zh = zh + '（' + i + '）';
      }
      used[zh] = 1;
      map[en] = zh;
      return zh;
    }
    function renamePlayer(p) {
      if (!p) return;
      var en = p.en || (isEn(p.n) ? p.n : '');
      if (en) p.en = en;
      if (isEn(p.n)) p.n = mapName(p.n);
    }
    function renamePlayers(list) { (list || []).forEach(renamePlayer); }
    function renameKeyed(obj) {
      if (!obj || typeof obj !== 'object') return obj;
      var out = {};
      Object.keys(obj).forEach(function (k) {
        var nk = isEn(k) ? mapName(k) : k;
        if (out[nk] == null) out[nk] = obj[k];
        else if (obj[k] && out[nk] && typeof obj[k] === 'object' && typeof out[nk] === 'object') Object.assign(out[nk], obj[k]);
      });
      return out;
    }
    function renameNames(list) { return (list || []).map(function (n) { return isEn(n) ? mapName(n) : n; }); }
    function renameAward(a) {
      if (!a) return;
      ['mvp', 'dpoy', 'roy', 'sixth', 'mip'].forEach(function (k) { if (a[k] && a[k].n) a[k].n = mapName(a[k].n); });
      ['allNba', 'allDef', 'allRookie', 'allNba1', 'allNba2', 'allNba3', 'allDef1', 'allDef2', 'allDef3'].forEach(function (k) {
        (a[k] || []).forEach(function (x) { if (x && x.n) x.n = mapName(x.n); });
      });
    }
    renamePlayers(s.basePlayers);
    renamePlayers(s.extraPlayers);
    if (s.players) {
      var np = {};
      Object.keys(s.players).forEach(function (k) {
        var p = s.players[k] || {};
        var en = p.en || (isEn(k) ? k : (isEn(p.n) ? p.n : ''));
        if (en) p.en = en;
        var nk = isEn(k) ? mapName(k) : (isEn(p.n) ? mapName(p.n) : k);
        p.n = nk;
        if (np[nk] == null) np[nk] = p;
        else if (p.gp > (np[nk].gp || 0)) np[nk] = p;
      });
      s.players = np;
    }
    ['contracts', 'roles', 'minutes', 'assignments', 'injuries', 'injuryDetails', 'careers'].forEach(function (f) {
      s[f] = renameKeyed(s[f]);
    });
    if (s.training) s.training.dev = renameKeyed(s.training.dev);
    if (s.scout) {
      s.scout.seen = renameKeyed(s.scout.seen);
      s.scout.watch = renameNames(s.scout.watch);
    }
    s.unaffiliated = renameNames(s.unaffiliated);
    s.retired = renameNames(s.retired);
    (s.retired || []).forEach(function (x) { if (x && typeof x === 'object' && x.n) x.n = mapName(x.n); });
    (s.trades || []).forEach(function (t) { if (t && t.n) t.n = mapName(t.n); });
    (s.hallOfFame || []).forEach(function (h) { if (h && h.n) h.n = mapName(h.n); });
    (s.history || []).forEach(function (h) { if (h && h.mvp) h.mvp = mapName(h.mvp); });
    if (s.retirementWindow) {
      (s.retirementWindow.candidates || []).forEach(function (c) { if (c && c.n) c.n = mapName(c.n); });
      s.retirementWindow.stayed = renameNames(s.retirementWindow.stayed);
    }
    (s.awardsHistory || []).forEach(renameAward);
    renameAward(s.seasonAwards);
    if (s.tradeBlock) {
      s.tradeBlock.mine = renameNames(s.tradeBlock.mine);
      if (s.tradeBlock.league) {
        Object.keys(s.tradeBlock.league).forEach(function (t) { s.tradeBlock.league[t] = renameNames(s.tradeBlock.league[t]); });
      }
    }
    if (s.freeAgency) {
      var fa = s.freeAgency;
      fa.pool = renameNames(fa.pool);
      ['signings', 'pending', 'options'].forEach(function (k) {
        (fa[k] || []).forEach(function (x) { if (x && x.n) x.n = mapName(x.n); });
      });
      ['counterOffers', 'birdRights', 'capHolds', 'qo'].forEach(function (k) { fa[k] = renameKeyed(fa[k]); });
    }
    if (s.draft) {
      if (s.draft.prospects) renamePlayers(s.draft.prospects);
      if (s.draft.pool) renamePlayers(s.draft.pool);
    }
    if (s.draftPreview && s.draftPreview.prospects) renamePlayers(s.draftPreview.prospects);
    return s;
  }

  function normalizeStateNames(s) {
    migrateChineseNames(s);
    var ren = function (obj) {
      if (!obj) return obj;
      Object.keys(obj).forEach(function (k) {
        var nk = decodeName(k);
        if (nk !== k) { obj[nk] = obj[k]; delete obj[k]; }
      });
      return obj;
    };
    if (s.players) {
      Object.keys(s.players).forEach(function (k) {
        var nk = decodeName(k);
        if (nk !== k) { s.players[nk] = s.players[k]; s.players[nk].n = nk; delete s.players[k]; }
      });
    }
    ['roles', 'minutes', 'injuries'].forEach(function (f) { ren(s[f]); });
    if (s.training) ren(s.training.dev);
    if (s.scout) {
      ren(s.scout.seen);
      s.scout.watch = (s.scout.watch || []).map(decodeName);
    }
    (s.trades || []).forEach(function (t) { t.n = decodeName(t.n); });
    return s;
  }

  function repairActiveFreeAgency(s) {
    var fa = s.freeAgency;
    if (!fa || fa.done || fa.realPool) return;
    var baseNames = {};
    (s.basePlayers || []).forEach(function (p) { baseNames[p.n] = 1; });
    var logged = {};
    (fa.signings || []).forEach(function (x) { logged[x.n] = 1; });
    (fa.pending || []).forEach(function (x) { logged[x.n] = 1; });
    (fa.options || []).forEach(function (x) { if (x.decision) logged[x.n] = 1; });

    // 旧版 prepare 会把 AI/自动续约球员提前签掉，导致到期球员没有出现在市场。
    // 这里只回滚“没有签约记录的当季续约”，保留玩家在自由市场里已经完成的签约。
    Object.keys(fa.birdRights || {}).forEach(function (n) {
      if (logged[n] || fa.pool.indexOf(n) >= 0) return;
      var p = faPlayerByName(n);
      var c = s.contracts && s.contracts[n];
      if (!p || !c) return;
      var team = s.assignments[n] || '';
      if (team) {
        if (!(c.years > 0 && c.signedSeason === s.season)) return;
        s.assignments[n] = '';
        p.t = '';
        if (s.players[n]) s.players[n].t = '';
        c.years = 0;
        c.option = false;
        c.qo = false;
      }
      fa.pool.push(n);
    });

    // 去掉旧版为了“保证市场不空”生成的老兵；真实名单和选秀球员保留。
    fa.pool = fa.pool.filter(function (n) {
      var p = faPlayerByName(n);
      if (!p || baseNames[n]) return true;
      if (p.from === '自由球员') {
        s.extraPlayers = (s.extraPlayers || []).filter(function (x) { return x.n !== n; });
        delete s.contracts[n];
        delete s.players[n];
        return false;
      }
      return true;
    });
    fa.pool = fa.pool.filter(function (v, i, a) { return a.indexOf(v) === i; });
    fa.realPool = true;
    fa.eligibleCount = fa.pool.length;
  }

  function migrate(s) {
    normalizeStateNames(s);
    s.tradeAi = s.tradeAi || {};
    s.news = s.news || [];
    s.money = s.money == null ? 10 : s.money;
    s.approval = s.approval == null ? 62 : s.approval;
    s.facilities = s.facilities || { training: 1, medical: 1, scouting: 1, arena: 1 };
    s.staff = s.staff || {};
    if (!s.staff.coach) s.staff.coach = makeCoach(rngFrom((s.seed || 1) + 3), 66, 86);
    if (!s.staff.assist) s.staff.assist = makeAssistStaff(rngFrom((s.seed || 1) + 41));
    s.assistMarket = s.assistMarket || makeAssistMarket((s.seed || 1) + 29);
    s.roles = s.roles || {};
    s.minutes = s.minutes || {};
    s.plan = s.plan || { opp: null, focus: 'none' };
    s.tactics = s.tactics || { pace: 'normal', offense: 'balanced', defense: 'man', star: 'normal', rotation: 'auto' };
    s.training = s.training || { points: 2, buffs: [], dev: {}, log: [] };
    s.training.dev = s.training.dev || {};
    s.training.seasonDev = s.training.seasonDev || {};
    s.training.focus = s.training.focus || null;
    s.scout = s.scout || { points: 3, seen: {}, watch: [] };
    s.scout.tasks = s.scout.tasks || [];
    s.lastGrantWeek = Math.floor((s.day || 0) / 7);
    s.goals = s.goals || makeGoals(s);
    s.market = s.market && s.market.length ? s.market : newMarket((s.seed || 1) + 11);
    if (!s.aiStyles) {
      var rnd = rngFrom((s.seed || 1) ^ 0x51ed270b);
      var paces = ['fast', 'normal', 'normal', 'slow'];
      var offs = ['balanced', 'three', 'inside', 'balanced'];
      var defs = ['man', 'man', 'zone', 'press'];
      s.aiStyles = {};
      Object.keys(s.teams).forEach(function (ab) {
        if (ab === s.user) return;
        s.aiStyles[ab] = {
          pace: paces[Math.floor(rnd() * 4)], offense: offs[Math.floor(rnd() * 4)], defense: defs[Math.floor(rnd() * 4)]
        };
      });
    }
    // v7: IPA 风格自由市场规则、伯德年限与莫拉托里姆
    s.progressionApplied = !!s.progressionApplied;
    s.progressionSeason = s.progressionSeason || null;
    s.v = 7;
    s.rotationGrid = s.rotationGrid || {};
    s.matchups = s.matchups || {};
    s.conditionRules = s.conditionRules || [];
    s.teamDevelopment = s.teamDevelopment || { focus: 'balanced', level: 1, points: 0 };
    s.tradeBlock = s.tradeBlock || { mine: [], league: {} };
    s.tradeExceptions = s.tradeExceptions || [];
    s.transactions = s.transactions || [];
    s.office = s.office || { tasks: [], pricing: null, revenue: { tickets: 0, jerseys: 0, total: 0 }, history: [], admin: {}, upgrades: {} };
    s.office.tasks = s.office.tasks || [];
    s.office.pricing = s.office.pricing || { ticket: Math.round(85 * Math.sqrt(((s.eraInfo || {}).cap || 180) / 180)) };
    s.office.revenue = s.office.revenue || { tickets: 0, jerseys: 0, total: 0 };
    s.office.history = s.office.history || [];
    s.office.admin = Object.assign({ tradeVeto: false, forceTrade: false, editPlayers: false, advanceDay: false }, s.office.admin || {});
    s.office.upgrades = Object.assign({ scouting: 0, training: 0, negotiation: 0, analytics: 0 }, s.office.upgrades || {});
    s.rivals = s.rivals || {};
    s.hallOfFame = s.hallOfFame || [];
    s.injuryHistory = s.injuryHistory || [];
    s.agingLog = s.agingLog || [];
    s.awardsHistory = s.awardsHistory || [];
    s.seasonAwards = s.seasonAwards || null;
    s.prevSeasonStats = s.prevSeasonStats || {};
    s.careers = s.careers || {};
    s.retired = s.retired || [];
    s.pickSwaps = s.pickSwaps || [];
    s.daily = s.daily || {};
    // 名人堂只收录已退役球员：清掉旧存档里被旧逻辑误入选的现役球员
    s.hallOfFame = (s.hallOfFame || []).filter(function (h) {
      if (!h || !h.n) return false;
      if ((s.players || {})[h.n]) return false;
      var cc = (s.careers || {})[h.n];
      if (cc && !cc.retired) return false;
      return true;
    });
    if (s.staff) {
      s.staff.contracts = s.staff.contracts || {};
      s.staff.badges = s.staff.badges || {};
    }
    if (s.training) {
      s.training.load = s.training.load || {};
      s.training.system = s.training.system == null ? 50 : s.training.system;
      s.training.mentor = s.training.mentor || {};
    }
    if (s.scout) {
      s.scout.progress = s.scout.progress || {};
      s.scout.reports = s.scout.reports || {};
      s.scout.board = s.scout.board || [];
      s.scout.combine = s.scout.combine || {};
    }
    // v5: 时代 / 合同 / 选秀 / 自由市场 / 自动化 / GM 信任
    s.era = ERAS[s.era] ? s.era : 'modern2026';
    s.capScale = s.capScale || 1;
    s.eraInfo = ERAS[s.era];
    capScaleApply(s);
    s.startYear = s.eraInfo.startYear;
    s.salaryScale = s.salaryScale || (s.eraInfo.cap / BASE_CAP);
    s.auto = Object.assign({}, DEFAULT_AUTO, s.auto || {});
    s.lastLeagueTrade = s.lastLeagueTrade || 0;
    s.lastLeagueTradeCheck = s.lastLeagueTradeCheck || 0;
    s.trust = s.trust || { owner: Math.round(s.approval || 60), players: 60, agents: 55 };
    s.trades = s.trades || [];
    s.multiTrades = s.multiTrades || [];
    s.injuries = s.injuries || {};
    s.injuryDetails = s.injuryDetails || {};
    if (s.injuryDay == null) s.injuryDay = s.day || 0;
    // 旧版只有“剩余场次”，迁移成按天恢复，避免读档后伤病页为空
    Object.keys(s.injuries).forEach(function (n) {
      if (s.injuryDetails[n]) return;
      var g = Math.max(1, +s.injuries[n] || 1);
      s.injuryDetails[n] = {
        key: 'legacy', label: '旧版伤病', games: g, days: g * 2, daysLeft: g * 2,
        severity: g >= 10 ? '长期' : '短期', source: '比赛', team: s.user,
        startSeason: s.season, startDay: s.day, returnDay: (s.day || 0) + g * 2
      };
    });
    s.extraPlayers = s.extraPlayers || [];
    s.unaffiliated = s.unaffiliated || [];
    s.faInitialAdded = !!s.faInitialAdded;
    s.faOneTimeRemoved83 = !!s.faOneTimeRemoved83;
    s.contracts = s.contracts || {};
    Object.keys(s.contracts).forEach(function (n) {
      var c = s.contracts[n];
      if (c && c.birdYears == null) c.birdYears = c.type === 'rookie' ? 2 : (c.bird === false ? 1 : 2);
    });
    if (s.freeAgency) {
      var fa = s.freeAgency;
      fa.pool = fa.pool || [];
      fa.signings = fa.signings || [];
      fa.options = fa.options || [];
      fa.qo = fa.qo || [];
      fa.capHolds = fa.capHolds || {};
      fa.pending = fa.pending || [];
      fa.counterOffers = fa.counterOffers || {};
      fa.birdRights = fa.birdRights || {};
      // 旧存档已经处在自由市场里，直接沿用“报价阶段”，不强制回到莫拉托里姆。
      if (!fa.stage) fa.stage = fa.done ? 'done' : FA_RULES.phaseOffers;
      fa.stageLabel = fa.done ? '已结束' : (FA_PHASE_CN[fa.stage] || FA_PHASE_CN.offers);
    }
    s.basePlayers = s.basePlayers && s.basePlayers.length ? s.basePlayers : (ORIGINAL ? ORIGINAL.slice() : null);
    // 旧存档会保留建库时的位置编码；现役名单位置修正后，读档时按最新原始名单刷新，
    // 否则旧存档仍会显示勒布朗 = 控卫等过期位置。历史时代保留各自名单的位置，不做覆盖。
    if (s.era === 'modern2026' && ORIGINAL) {
      var freshPos = {};
      ORIGINAL.forEach(function (p) { if (p && p.n) freshPos[p.n] = p.p; });
      (s.basePlayers || []).forEach(function (p) {
        if (p && freshPos[p.n] && p.p !== freshPos[p.n]) p.p = freshPos[p.n];
      });
    }
    s.archive = !!s.archive;
    s.archiveInfo = s.archiveInfo || null;
    if (!s.assignments) buildAssignments(s);
    syncData(s);
    mergeInitialFreeAgents(s);
    syncData(s);
    purgeOneTimeRemovedFreeAgents(s);
    syncData(s);
    ensurePlayerMeta(s);
    repairKnownAges(s);
    ensureCareers(s);
    ensureContracts(s);
    repairActiveFreeAgency(s);
    reconcileExtensions(s);
    syncData(s);
    ensurePicks(s);
    // 旧存档的选秀预览没有 source 字段，或还是旧的 generated 随机名单；读档时重建。
    if (s.draftPreview && s.draftPreview.source !== 'real' && s.draftPreview.source !== 'future') s.draftPreview = null;
    // 不在读档时同步生成下届选秀班；进入选秀/球探页时由 ensureDraftPreview 懒生成。
    if (!s.draftPreview) s.draftPreview = null;
    if (!s.scenarios || !Object.keys(s.scenarios).length) {
      s.scenarios = {};
      Object.keys(s.teams).forEach(function (ab) { s.scenarios[ab] = scenarioFor(s, ab); });
      s.scenario = s.scenarios[s.user];
    }
    if (!s.offseasonStage) s.offseasonStage = null;
    if (s.phase === 'done' && !s.offseasonStage) s.offseasonStage = 'draft';
    if (!Object.keys(s.roles || {}).length) ensureRoles(s);
    ensureStaff(s);
    ensureOfficeTasks(s);
    computeRivals(s);
    s.scout.combine = s.scout.combine && s.scout.combine.length ? s.scout.combine : [];
    repairPlayoffSeries(s);
    return s;
  }

  function resetData() {
    if (!DATA || !ORIGINAL) return;
    DATA.players = ORIGINAL.slice();
    ORIGINAL.forEach(function (p) { p.t = PRISTINE[p.n] || p.t; });
    if (E && E.setData) E.setData(DATA);
  }

  return {
    setData: setData, create: create, teamName: teamName, teamShort: teamShort,
    CONF: CONF, DIV: DIV, CITY: CITY,
    ERAS: ERAS, ERA_ORDER: ERA_ORDER, DEFAULT_AUTO: DEFAULT_AUTO,
    ARCHIVE_ERAS: ARCHIVE_ERAS, ARCHIVE_PER_TEAM: ARCHIVE_PER_TEAM, archivePlan: archivePlan,
    seasonLabel: seasonLabel, yearLabelFor: yearLabelFor, eraOf: eraOf,
    playGame: playGame, nextUserGame: nextUserGame, gamesOnDay: gamesOnDay,
    simThrough: simThrough, simToUserGame: simToUserGame, simDay: simDay,
    finishDay: finishDay,
    regularSeasonDone: regularSeasonDone, lastPlayedDay: lastPlayedDay,
    standings: standings, playerLeaders: playerLeaders, mvp: mvp, finalsMVP: finalsMVP,
    buildPlayoffs: buildPlayoffs, currentSeries: currentSeries, playSeriesGame: playSeriesGame,
    autoSeries: autoSeries, advanceRoundIfDone: advanceRoundIfDone, repairPlayoffSeries: repairPlayoffSeries, isSeasonOver: isSeasonOver,
    simPlayin: simPlayin, playPlayinGame: playPlayinGame, currentPlayinGame: currentPlayinGame, buildPlayin: buildPlayin, playInEnabled: playInEnabled,
    save: save, load: load, clearSave: clearSave, hasSave: hasSave, resetData: resetData, newSeason: newSeason,
    encodeSave: encodeSave, decodeSave: decodeSave,
    createSlot: createSlot, listSaves: listSaves, loadSlot: loadSlot, deleteSlot: deleteSlot,
    setActiveSlot: setActiveSlot, getActiveSlot: getActiveSlot,
    getSaveError: getSaveError, compactSaves: function () { return compactSlotPayloads(null); },
    getSaveNotice: getSaveNotice, getSlotLimit: getSlotLimit,
    migrate: migrate,
    // 经营 / 教练 / 训练 / 球探 / 数据
    styleOf: styleOf, rosterOf: rosterOf, teamOvr: teamOvr, payrollOf: payrollOf,
    DRILLS: DRILLS, TRAIN_GROUPS: TRAIN_GROUPS,
    buyDrill: buyDrill, trainPlayer: trainPlayer, scoutPlayer: scoutPlayer, setMentor: setMentor,
    releasePlayer: releasePlayer,
    hireCoach: hireCoach, upgradeFacility: upgradeFacility, newMarket: newMarket,
    playerBoard: playerBoard, teamBoard: teamBoard, powerRank: powerRank,
    addNews: addNews, deepestRound: deepestRound, makeGoals: makeGoals,
    hireAssist: hireAssist, setRole: setRole, setMinutes: setMinutes, minutesTotal: minutesTotal,
    staffEffects: staffEffects,
    ensureRoles: ensureRoles, ensureMinutes: ensureMinutes, setPlan: setPlan,
    assignScoutTask: assignScoutTask, resolveScoutTasks: resolveScoutTasks,
    mvpBoard: mvpBoard, dpoyBoard: dpoyBoard, coachBoard: coachBoard,
    payrollTable: payrollTable, ROLE_CN: ROLE_CN, ROLE_LABEL: ROLE_LABEL, PLAN_META: PLAN_META,
    rotationPlan: rotationPlan,
    salaryOf: salaryOf, contractSalary: contractSalary, contractYears: contractYears,
    capSheet: capSheet, taxBillOf: taxBillOf,
    tradeValue: tradeValue, tradeProposal: tradeProposal, tradeLog: tradeLog,
    runLeagueAITrades: runLeagueAITrades, processLeagueAITrades: processLeagueAITrades,
    AI_TRADE_INTERVAL: AI_TRADE_INTERVAL, AI_TRADE_DEADLINE_DAY: AI_TRADE_DEADLINE_DAY,
    tradeAiConfig: tradeAiConfig, teamTradeProfile: teamTradeProfile,
    tradeValueFor: tradeValueFor, pickValueForTeam: pickValueForTeam,
    tradeAiThreshold: tradeAiThreshold, tradeAiRule: tradeAiRule, tradeAiInfo: tradeAiInfo,
    TRADE_AI: TRADE_AI, TRADE_POS_CN: TRADE_POS_CN,
    applyTrades: applyTrades, injuryList: injuryList,
    // v5 时代 / 选秀 / 自由市场 / 自动化 / GM
    generateDraftClass: generateDraftClass, ensureDraftPreview: ensureDraftPreview, draftClassSize: draftClassSize, previewScenario: previewScenario,
    ensurePicks: ensurePicks, draftYearOf: draftYearOf,
    scenarioFor: scenarioFor, startDraft: startDraft, runDraft: runDraft,
    draftUserPick: draftUserPick, draftAiUserPick: draftAiUserPick, currentDraftPick: currentDraftPick,
    bestProspect: bestProspect, draftOrder: draftOrder, rookieSalary: rookieSalary,
    prepareFreeAgency: prepareFreeAgency, offerFreeAgent: offerFreeAgent,
    unsignedPlayers: unsignedPlayers, signUnsigned: signUnsigned,
    freeAgentAsk: freeAgentAsk, freeAgentInterest: freeAgentInterest,
    fairSalary: fairSalary, negotiationBand: negotiationBand, marketValueForEra: marketValueForEra,
    realSalaryOf: realSalaryOf, rookieScaleSalary: rookieScaleSalary, contractSalary: contractSalary,
    aiFreeAgency: aiFreeAgency, finishFreeAgency: finishFreeAgency,
    confirmMoratorium: confirmMoratorium, acceptCounterOffer: acceptCounterOffer,
    cancelPendingSigning: cancelPendingSigning, faBirdRights: faBirdRights,
    faBirdLabel: faBirdLabel, faMaxContractLength: faMaxContractLength,
    capRoomFor: capRoomFor, FA_RULES: FA_RULES, FA_PHASE_CN: FA_PHASE_CN,
    enterOffseason: enterOffseason, finishDraft: finishDraft,
    setAuto: setAuto, trustTick: trustTick,
    // v6 全模块
    scoutLevelOf: scoutLevelOf, buildCombine: buildCombine,
    rotationGridOf: rotationGridOf, setRotationGrid: setRotationGrid, rotationGridTotal: rotationGridTotal,
    setMatchup: setMatchup, addConditionRule: addConditionRule, removeConditionRule: removeConditionRule,
    conditionLabel: conditionLabel, CONDITION_ACTIONS: CONDITION_ACTIONS,
    setTeamDevelopment: setTeamDevelopment,
    ensureStaff: ensureStaff, STAFF_BADGES: STAFF_BADGES,
    ensureOfficeTasks: ensureOfficeTasks, officeTaskProgress: officeTaskProgress,
    completeOfficeTask: completeOfficeTask, failExpiredOfficeTasks: failExpiredOfficeTasks,
    setTicketPrice: setTicketPrice, upgradeOffice: upgradeOffice, officeSummary: officeSummary,
    computeRivals: computeRivals, OFFICE_TASK_TYPES: OFFICE_TASK_TYPES,
    pickKey: pickKey, pickValue: pickValue, setPickProtection: setPickProtection,
    PICK_PROTECTIONS: PICK_PROTECTIONS, PICK_PROTECTION_CN: PICK_PROTECTION_CN,
    setPickProtectionChain: setPickProtectionChain, pickChainText: pickChainText,
    resolvePickProtection: resolvePickProtection,
    createPickSwap: createPickSwap, pickSwapList: pickSwapList, ensurePickSwaps: ensurePickSwaps,
    tradeFinder: tradeFinder, tradeFinderSearch: tradeFinderSearch, toggleTradeBlock: toggleTradeBlock, runAutoTrade: runAutoTrade,
    multiTradePreview: multiTradePreview, multiTradeProposal: multiTradeProposal, multiTradeLog: multiTradeLog,
    salaryRuleForTeam: salaryRuleForTeam,
    expiringTradeExceptions: expiringTradeExceptions, addTradeException: addTradeException,
    resolveTeamOption: resolveTeamOption, makeQualifyingOffer: makeQualifyingOffer, capHoldTotal: capHoldTotal,
    computeAwards: computeAwards, recordAwards: recordAwards, awardsOf: awardsOf,
    userSeasonDone: userSeasonDone, finishRegularSeason: finishRegularSeason,
    dailyView: dailyView, dayLeaders: dayLeaders, injuryHistoryList: injuryHistoryList, seasonRecap: seasonRecap,
    agingLog: agingLog, agePlayers: agePlayers, ensureProgressionMeta: ensureProgressionMeta, progressionPhase: progressionPhase, peakRangeFor: peakRangeFor, potentialRangeFor: potentialRangeFor, potentialGradeFor: potentialGradeFor, INJURY_TYPES: INJURY_TYPES,
    applyAttributeDelta: applyAttributeDelta, attributePointBudget: attributePointBudget,
    ratingWeights: ratingWeights, ratingDeltaOfChanges: ratingDeltaOfChanges,
    aiOfferBanTeam: aiOfferBanTeam, maybeAiOffer: maybeAiOffer, resolveAiOffer: resolveAiOffer, maybeRumor: maybeRumor, RUMOR_TEMPLATES: RUMOR_TEMPLATES, AI_TRADE_DEADLINE_DAY: AI_TRADE_DEADLINE_DAY,
    ratingSensitivity: ratingSensitivity, potentialGrade: potentialGrade,
    progressExplicitBadges: progressExplicitBadges, badgeSnapshotOf: badgeSnapshotOf, badgeTrainingGain: badgeTrainingGain,
    rollInjury: rollInjury, setInjury: setInjury, tickInjuries: tickInjuries, maybeInjure: maybeInjure, maybeInjureTeam: maybeInjureTeam,
    ensureCareers: ensureCareers, careerTick: careerTick, careerList: careerList, careerOf: careerOf,
    retirementChance: retirementChance, lastSeasonDecline: lastSeasonDecline,
    prepareRetirementWindow: prepareRetirementWindow, resolveRetirements: resolveRetirements,
    processRetirements: processRetirements, retirePlayer: retirePlayer, careerScore: careerScore
  };
});
