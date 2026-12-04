/* 2K27 风格徽章目录与解析
 * 设计目标：
 * 1. 球员数据可以直接写 badges: [{ id: 'deadeye', level: 3 }]；
 * 2. level 1–4 = 铜 / 银 / 金 / 名人堂；
 * 3. 没有原始徽章数据的球员，按现有十项细项/位置/身高推导；
 * 4. engine.js 只读取这里的目录与效果，避免 UI 和模拟各维护一套。
 * 说明：这是按 2K27 IPA 徽章名称/等级/效果方向做的可玩等效实现，
 * 不是从 IPA 还原出的官方数值表。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NBABadges = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LEVELS = [
    { level: 0, key: 'none', cn: '未装备', cls: '' },
    { level: 1, key: 'bronze', cn: '铜', cls: 'bronze' },
    { level: 2, key: 'silver', cn: '银', cls: 'silver' },
    { level: 3, key: 'gold', cn: '金', cls: 'gold' },
    { level: 4, key: 'hof', cn: '名人堂', cls: 'hof' }
  ];

  // 说明：eff 里的数值是“每级”的修正量，engine 会乘以 level。
  // shot/def 是命中率概率增量；reb 是篮板权重倍率；ast/to/steal 是概率增量；
  // block 是盖帽概率增量；fatigue 是体力衰减乘数；boxout 是对方前场篮板概率减量。
  var CATALOG = {
    deadeye: { cn: '神射手', cat: '投篮', desc: '中远投受防守干扰更小', eff: { shot: { mid: 0.004, three: 0.004 } } },
    catchAndShoot: { cn: '接球投篮', cat: '投篮', desc: '接球后的中远投更稳', eff: { shot: { mid: 0.002, three: 0.002 } } },
    limitlessRange: { cn: '无限射程', cat: '投篮', desc: '超远三分射程', eff: { shot: { three: 0.004 }, threeTendency: 0.05 } },
    middyMagician: { cn: '中距离魔术师', cat: '投篮', desc: '中距离抗干扰', eff: { shot: { mid: 0.004 } } },
    cornerSpecialist: { cn: '底角专家', cat: '投篮', desc: '底角三分更稳', eff: { shot: { three: 0.002 } } },
    greenMachine: { cn: '绿色机器', cat: '投篮', desc: '投篮释放更稳定', eff: { shot: { mid: 0.002, three: 0.002 } } },
    volumeShooter: { cn: '量産射手', cat: '投篮', desc: '高出手下保持手感', eff: { shot: { mid: 0.001, three: 0.001 }, usage: 0.02 } },
    clutchShooter: { cn: '关键射手', cat: '投篮', desc: '关键回合投篮提升', eff: { clutch: 0.005 } },

    posterizer: { cn: '内线终结者', cat: '终结', desc: '篮下强起终结', eff: { shot: { rim: 0.004 } } },
    slithery: { cn: '灵蛇突破', cat: '终结', desc: '篮下躲避封盖', eff: { shot: { rim: 0.003 } } },
    acrobat: { cn: '杂技上篮', cat: '终结', desc: '空中调整终结', eff: { shot: { rim: 0.002 } } },
    fastTwitch: { cn: '快速启动', cat: '终结', desc: '篮下快速起跳', eff: { shot: { rim: 0.002 } } },
    fearlessFinisher: { cn: '无畏终结者', cat: '终结', desc: '对抗中完成终结', eff: { shot: { rim: 0.002 } } },
    bully: { cn: '碾压者', cat: '终结', desc: '背身与强推', eff: { shot: { rim: 0.002 } } },
    giantSlayer: { cn: '巨人杀手', cat: '终结', desc: '面对高大防守者终结', eff: { shot: { rim: 0.002 } } },

    dimer: { cn: '组织核心', cat: '组织', desc: '助攻队友命中率提升', eff: { ast: 0.02 } },
    floorGeneral: { cn: '场上将军', cat: '组织', desc: '全队进攻更稳', eff: { ast: 0.01, shot: { mid: 0.001, three: 0.001 } } },
    needleThreader: { cn: '传球大师', cat: '组织', desc: '穿透防守的传球', eff: { ast: 0.015 } },
    unpluckable: { cn: '控球大师', cat: '组织', desc: '降低被抢断', eff: { to: -0.004 } },
    handlesForDays: { cn: '控球好手', cat: '组织', desc: '运球更稳', eff: { to: -0.002 } },
    breakStarter: { cn: '快攻发动机', cat: '组织', desc: '推进与快攻', eff: { ast: 0.005 } },

    anchor: { cn: '护框者', cat: '防守', desc: '篮下防守与盖帽', eff: { def: { rim: 0.005 }, block: 0.02 } },
    clamps: { cn: '外线大闸', cat: '防守', desc: '外线单防干扰', eff: { def: { mid: 0.004, three: 0.004 } } },
    interceptor: { cn: '拦截者', cat: '防守', desc: '抢断与破坏传球', eff: { steal: 0.004, toOpp: 0.004 } },
    challenger: { cn: '挑战者', cat: '防守', desc: '干扰外线投篮', eff: { def: { mid: 0.002, three: 0.003 } } },
    brickWall: { cn: '铜墙铁壁', cat: '防守', desc: '内线对抗与护框', eff: { def: { rim: 0.003 } } },
    postLockdown: { cn: '低位防守', cat: '防守', desc: '低位单防', eff: { def: { rim: 0.004, mid: 0.002 } } },
    offBallPest: { cn: '无球缠斗', cat: '防守', desc: '无球抢断', eff: { steal: 0.002 } },
    glove: { cn: '手套', cat: '防守', desc: '抢断', eff: { steal: 0.003 } },

    reboundChaser: { cn: '篮板手', cat: '篮板', desc: '争抢篮板', eff: { reb: 0.08 } },
    boxoutBeast: { cn: '卡位野兽', cat: '篮板', desc: '卡位与团队篮板', eff: { boxout: 0.004 } },
    workHorse: { cn: '拼命三郎', cat: '体能', desc: '体力消耗降低', eff: { fatigue: -0.04 } },
    aerialWizard: { cn: '运动天赋', cat: '运动', desc: '弹跳与空中作业', eff: { block: 0.01, shot: { rim: 0.002 } } },
    pogoStick: { cn: '弹跳怪', cat: '运动', desc: '连续起跳盖帽', eff: { block: 0.012 } }
  };

  var ALIASES = {
    rimprotector: 'anchor',
    rimprotectorbadge: 'anchor',
    anchorbadge: 'anchor',
    deadeyebadge: 'deadeye',
    reboundchaserbadge: 'reboundChaser',
    catchandshootbadge: 'catchAndShoot',
    limitlessrangebadge: 'limitlessRange',
    posterizerbadge: 'posterizer',
    clampsbadge: 'clamps',
    interceptor: 'interceptor'
  };

  var NORM = {};
  Object.keys(CATALOG).forEach(function (id) { NORM[id.toLowerCase()] = id; });
  Object.keys(ALIASES).forEach(function (k) { NORM[k] = ALIASES[k]; });

  function num(v, d) {
    var n = Number(v);
    return isFinite(n) ? n : (d == null ? 0 : d);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function attr(p, key) { return num(p && p.a && p.a[key], 0); }
  function avgAttr(p, keys, weights) {
    var sum = 0, weight = 0;
    for (var i = 0; i < keys.length; i++) {
      var v = Number(p && p.a && p.a[keys[i]]);
      if (!isFinite(v)) continue;
      var w = weights && weights[i] != null ? weights[i] : 1;
      sum += v * w; weight += w;
    }
    return weight ? Math.round(sum / weight) : 0;
  }

  // 与 office-league-ui.js 的 GRADE_DEFS 保持一致；这里保留一份纯数据副本，
  // 让 engine 在 Node 环境也能独立推导，不依赖 UI。
  var GRADE_DEFS = [
    { key: 'inside', keys: ['lay', 'dnk', 'csh', 'ofc', 'phk', 'pfd'], weights: [.30, .25, .15, .10, .10, .10] },
    { key: 'mid', keys: ['mid', 'siq', 'pfd'], weights: [.75, .15, .10] },
    { key: 'three', keys: ['tp', 'sdk', 'ft'], weights: [.80, .12, .08] },
    { key: 'intDef', keys: ['idf', 'blk', 'drb', 'str'], weights: [.45, .30, .15, .10] },
    { key: 'perDef', keys: ['pdf', 'ppr', 'stl', 'agi'], weights: [.45, .25, .20, .10] },
    { key: 'play', keys: ['pas', 'bhd', 'pvs', 'piq'], weights: [.35, .25, .25, .15] },
    { key: 'reb', keys: ['orb', 'drb', 'str'], weights: [.45, .45, .10] },
    { key: 'ath', keys: ['spd', 'agi', 'vrt', 'hst', 'sta'], weights: [.25, .20, .20, .20, .15] },
    { key: 'iq', keys: ['hiq', 'piq', 'pvs', 'dfc'], weights: [.35, .25, .25, .15] }
  ];
  function gradeMap(p) {
    var out = {};
    GRADE_DEFS.forEach(function (d) { out[d.key] = avgAttr(p, d.keys, d.weights); });
    return out;
  }

  function heightInches(p) {
    var raw = p && p.h;
    if (typeof raw === 'number' && isFinite(raw)) return raw > 0 && raw < 120 ? raw : raw / 2.54;
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return 0;
    var m = s.match(/^(\d+)\s*[-'′]\s*(\d+)/);
    if (m) return (+m[1]) * 12 + (+m[2]);
    m = s.match(/(\d+(?:\.\d+)?)\s*(?:cm|厘米)/i);
    if (m) return (+m[1]) / 2.54;
    m = s.match(/(\d+(?:\.\d+)?)\s*(?:m|米)$/i);
    if (m) return (+m[1]) * 100 / 2.54;
    m = s.match(/^(\d+(?:\.\d+)?)$/);
    if (m) { var n = +m[1]; return n > 120 ? n / 2.54 : n; }
    return 0;
  }
  function isBigPlayer(p) {
    var s = String(p && p.p || '').toUpperCase();
    return s.indexOf('C') >= 0 || s.indexOf('PF') >= 0 || heightInches(p) >= 82;
  }
  function dnaValue(p, key) {
    var v = p && p.dna && p.dna[key];
    var n = Number(v);
    return v != null && isFinite(n) ? n : null;
  }
  function threeTendency(p) {
    var d = dnaValue(p, 'three');
    if (d != null) return d;
    var arch = String(p && p.arch || '').toLowerCase();
    if (arch === 'rim') return 20;
    if (arch === 'post') return 28;
    if (arch === 'stretch') return 82;
    if (arch === 'sharpshooter') return 90;
    if (arch === 'slasher') return 42;
    if (arch === 'creator') return 60;
    if (arch === 'playmaker') return 56;
    if (arch === 'wing') return 66;
    return clamp(Math.round((attr(p, 'tp') - 40) * 1.6), 5, 99);
  }
  function midTendency(p) {
    var d = dnaValue(p, 'mid');
    return d != null ? d : clamp(attr(p, 'mid'), 5, 99);
  }
  function passTendency(p) {
    var d = dnaValue(p, 'pass');
    return d != null ? d : clamp(attr(p, 'pas'), 5, 99);
  }
  function isThreePointThreat(p) {
    if (isBigPlayer(p)) return false;
    var tp = attr(p, 'tp'), tend = threeTendency(p);
    return (tp >= 84 && tend >= 65) || (tp >= 80 && tend >= 78);
  }
  function isStretchBig(p) {
    if (!isBigPlayer(p)) return false;
    return String(p && p.arch || '').toLowerCase() === 'stretch' ||
      (dnaValue(p, 'three') != null && dnaValue(p, 'three') >= 60 && attr(p, 'tp') >= 80);
  }

  function normId(id) {
    var s = String(id == null ? '' : id).replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').replace(/Badge$/i, '').replace(/[\s_-]/g, '').toLowerCase();
    return NORM[s] || NORM[String(id).replace(/[\s_-]/g, '').toLowerCase()] || null;
  }

  function normLevel(v) {
    if (typeof v === 'string') {
      var s = v.toLowerCase();
      if (s === 'bronze' || s === '铜') return 1;
      if (s === 'silver' || s === '银') return 2;
      if (s === 'gold' || s === '金') return 3;
      if (s === 'hof' || s === 'halloffame' || s === 'hall_of_fame' || s === '名人堂') return 4;
    }
    var n = Math.round(num(v, 0));
    return n >= 1 ? clamp(n, 1, 4) : 0;
  }

  function normalizeBadges(list) {
    if (!Array.isArray(list)) return [];
    var out = [], seen = {};
    for (var i = 0; i < list.length; i++) {
      var raw = list[i];
      var id = null, level = 0;
      if (typeof raw === 'string') {
        var parts = raw.split(':');
        id = normId(parts[0]);
        level = parts.length > 1 ? normLevel(parts[1]) : 1;
      } else if (raw && typeof raw === 'object') {
        id = normId(raw.id || raw.key || raw.name);
        level = normLevel(raw.level != null ? raw.level : raw.tier);
      }
      if (!id || !level || seen[id]) continue;
      seen[id] = 1;
      out.push({ id: id, level: level });
      if (out.length >= 12) break;
    }
    return out;
  }

  function tier(v, a, b, c, d) {
    if (v >= d) return 4;
    if (v >= c) return 3;
    if (v >= b) return 2;
    if (v >= a) return 1;
    return 0;
  }

  // 没有原始徽章时的回退：沿用现有“位置/身高 + 十项细项”的推导方向，
  // 但输出 2K 徽章 id + 等级，让 UI 和 engine 使用同一套结果。
  function derive(p) {
    var g = gradeMap(p), big = isBigPlayer(p), out = [], seen = {};
    function add(id, level) {
      level = clamp(Math.round(num(level, 1)), 1, 4);
      if (!CATALOG[id] || seen[id]) return;
      seen[id] = 1;
      out.push({ id: id, level: level });
    }
    var tp = attr(p, 'tp'), mid = attr(p, 'mid'), play = g.play;
    if (!big && isThreePointThreat(p)) {
      add('deadeye', tier(tp, 84, 88, 92, 96));
      add('limitlessRange', tier(tp, 86, 90, 94, 97));
      if (threeTendency(p) >= 75) add('catchAndShoot', tier(g.three, 82, 87, 92, 96));
    }
    if (!big && mid >= 82 && midTendency(p) >= 60) add('middyMagician', tier(mid, 82, 87, 92, 96));
    if (big && isStretchBig(p)) {
      add('limitlessRange', tier(tp, 80, 85, 90, 94));
      add('middyMagician', tier(mid, 78, 84, 89, 94));
    }
    if (big && g.inside >= 82) add('posterizer', tier(g.inside, 82, 87, 92, 96));
    if (!big && g.inside >= 84 && g.ath >= 84) add('slithery', tier(g.inside, 84, 88, 92, 96));
    if (!big && play >= 78 && (passTendency(p) >= 65 || attr(p, 'pas') >= 85)) {
      add('dimer', tier(play, 78, 84, 89, 94));
      if (g.iq >= 85) add('floorGeneral', tier(g.iq, 85, 89, 93, 96));
    }
    if (g.reb >= 78 && (big || g.reb >= 85)) {
      add('reboundChaser', tier(g.reb, 78, 84, 90, 95));
      if (big && g.reb >= 85) add('boxoutBeast', tier(g.reb, 85, 89, 93, 97));
    }
    if (!big && g.perDef >= 75) add('clamps', tier(g.perDef, 75, 82, 88, 93));
    if (big && g.intDef >= 78) add('anchor', tier(g.intDef, 78, 84, 90, 95));
    if (!big && ((attr(p, 'stl') + attr(p, 'agi')) / 2) >= 80) {
      add('interceptor', tier((attr(p, 'stl') + attr(p, 'agi')) / 2, 80, 85, 90, 94));
    }
    if (g.ath >= 78) add('aerialWizard', tier(g.ath, 78, 84, 89, 94));
    if (big && attr(p, 'str') >= 82) add('brickWall', tier(attr(p, 'str'), 82, 87, 92, 96));
    if (attr(p, 'sta') >= 84) add('workHorse', tier(attr(p, 'sta'), 84, 88, 92, 96));
    if (!out.length) add('workHorse', 1);
    // 优先保留等级高的徽章；同一等级按目录顺序，避免列表过长。
    out.sort(function (a, b) { return b.level - a.level; });
    return out.slice(0, 7);
  }

  function resolve(p) {
    if (p && Array.isArray(p.badges) && p.badges.length) {
      var explicit = normalizeBadges(p.badges);
      if (explicit.length) return explicit.map(function (b) {
        return { id: b.id, level: b.level, origin: 'data' };
      });
    }
    return derive(p).map(function (b) {
      return { id: b.id, level: b.level, origin: 'derived' };
    });
  }

  function meta(id) {
    return CATALOG[id] || { cn: String(id || '未知徽章'), cat: '其他', desc: '效果未接入', eff: {} };
  }
  function levelMeta(level) {
    var n = normLevel(level);
    return LEVELS[n] || LEVELS[0];
  }
  function levelOf(list, id) {
    var key = normId(id) || id;
    for (var i = 0; i < (list || []).length; i++) {
      if (list[i].id === key) return list[i].level || 0;
    }
    return 0;
  }
  function has(list, id) { return levelOf(list, id) > 0; }
  function effect(list, key, sub) {
    var total = 0;
    for (var i = 0; i < (list || []).length; i++) {
      var b = list[i], e = CATALOG[b.id] && CATALOG[b.id].eff;
      if (!e) continue;
      var v = e[key];
      if (sub != null) v = v && v[sub];
      if (typeof v === 'number') total += v * (b.level || 0);
    }
    return total;
  }
  function label(b) {
    var m = meta(b && b.id), l = levelMeta(b && b.level);
    return m.cn + (l.level ? ' · ' + l.cn : '');
  }

  return {
    LEVELS: LEVELS,
    CATALOG: CATALOG,
    normalizeBadges: normalizeBadges,
    resolve: resolve,
    derive: derive,
    meta: meta,
    levelMeta: levelMeta,
    levelOf: levelOf,
    has: has,
    effect: effect,
    label: label,
    normId: normId,
    heightInches: heightInches,
    isBigPlayer: isBigPlayer
  };
});
