/* NBA 文字模拟引擎 —— 回合制，数据来自 NBA 2K27 公开评分
 * 供个人自用。纯函数式，可在浏览器与 Node 中运行。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./badges.js'));
  else root.NBAEngine = factory(root.NBABadges);
})(typeof self !== 'undefined' ? self : this, function (BADGES) {
  'use strict';

  var DATA = null;
  function setData(d) { DATA = d; }

  // ---------- 基础工具 ----------
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function avg() { var s = 0; for (var i = 0; i < arguments.length; i++) s += arguments[i] || 0; return s / arguments.length; }

  // ---------- 徽章 ----------
  // badges.js 提供目录/等级/推导；这里只负责取等级和累加效果，避免模拟层再维护一套表。
  var B = BADGES || null;
  function badgesOf(p) { return B && B.resolve ? B.resolve(p) : []; }
  function bLevel(list, id) { return B ? B.levelOf(list, id) : 0; }
  function bEffect(list, key, sub) { return B ? B.effect(list, key, sub) : 0; }
  function teamBadgeAvg(team, key) {
    if (!team || !team.court || !team.court.length) return 0;
    var sum = 0;
    for (var i = 0; i < team.court.length; i++) {
      var p = team.court[i];
      sum += bEffect(team.badges && team.badges[p.n], key);
    }
    return sum / team.court.length;
  }

  var rnd = Math.random;
  function seedRng(seed) {
    var s = (seed >>> 0) || 1;
    rnd = function () {
      s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function resetRng() { rnd = Math.random; }

  function pickWeighted(arr, weightFn) {
    var total = 0, i, w = [];
    for (i = 0; i < arr.length; i++) { w[i] = Math.max(0, weightFn(arr[i], i)); total += w[i]; }
    if (total <= 0) return arr[0];
    var r = rnd() * total;
    for (i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; }
    return arr[arr.length - 1];
  }

  // ---------- 阵容与轮换 ----------
  function posList(p) {
    var s = p.p || '', out = [], map = ['PG', 'SG', 'SF', 'PF', 'C'];
    for (var i = 0; i < map.length; i++) if (s.indexOf(map[i]) >= 0) out.push(map[i]);
    return out.length ? out : ['SF'];
  }

  function buildRotation(players, mode, customMinutes) {
    var pool = players.slice().sort(function (a, b) { return b.o - a.o; });
    var used = {}, starters = [];
    var need = ['C', 'PG', 'SG', 'SF', 'PF'];
    for (var k = 0; k < need.length; k++) {
      var best = null;
      for (var i = 0; i < pool.length; i++) {
        var p = pool[i];
        if (used[p.n]) continue;
        if (posList(p).indexOf(need[k]) >= 0) { best = p; break; }
      }
      if (!best) for (var j = 0; j < pool.length; j++) { if (!used[pool[j].n]) { best = pool[j]; break; } }
      if (best) { used[best.n] = 1; starters.push(best); }
    }
    var size = mode === 'deep' ? 11 : 10;
    var bench = pool.filter(function (p) { return !used[p.n]; }).slice(0, size - 5);
    var rot = starters.concat(bench).slice(0, size);

    // 自定义轮换：按给定分钟数分配（总量补足/压缩到 240，单人 0~40 分钟；0 为坐板凳）
    if (mode === 'custom' && customMinutes) {
      var inRot = {};
      rot.forEach(function (p) { inRot[p.n] = 1; });
      // 并入被手动设定 >0 分钟、但不在默认轮换池里的本队球员
      Object.keys(customMinutes).forEach(function (n) {
        var cm = +customMinutes[n];
        if (!cm || inRot[n]) return;
        var host = null;
        for (var pi = 0; pi < players.length; pi++) if (players[pi].n === n) { host = players[pi]; break; }
        if (host) { rot.push(host); inRot[n] = 1; }
      });
      var raw = rot.map(function (p) {
        var m = customMinutes[p.n];
        return m == null ? 22 : Math.max(0, Math.min(40, +m || 0));
      });
      var sum = raw.reduce(function (a, b) { return a + b; }, 0) || 1;
      if (sum > 240) {
        for (var c0 = 0; c0 < raw.length; c0++) raw[c0] = raw[c0] * 240 / sum;
      } else {
        for (var pass = 0; pass < 4 && sum < 239.5; pass++) {
          var head = raw.map(function (v) { return v > 0 ? Math.max(0, 40 - v) : 0; });
          var hs = head.reduce(function (a, b) { return a + b; }, 0);
          if (hs < 0.01) break;
          var add = 240 - sum;
          for (var c1 = 0; c1 < raw.length; c1++) raw[c1] += add * head[c1] / hs;
          sum = raw.reduce(function (a, b) { return a + b; }, 0);
        }
      }
      for (var c = 0; c < rot.length; c++) rot[c]._min = raw[c];
      return rot;
    }

    // 目标上场时间：按能力加权；不同轮换策略改变球星与替补的时间倾斜
    var expo = mode === 'star' ? 2.9 : mode === 'deep' ? 1.8 : 2.3;
    var lo = mode === 'deep' ? 6 : 9;
    var hi = mode === 'star' ? 40 : 36;
    var w = rot.map(function (p) { return Math.pow(Math.max(p.o - 50, 4), expo); });
    var sum = w.reduce(function (a, b) { return a + b; }, 0);
    var mins = w.map(function (x) { return 240 * x / sum; });
    for (var it = 0; it < 8; it++) {
      mins = mins.map(function (m) { return clamp(m, lo, hi); });
      var s2 = mins.reduce(function (a, b) { return a + b; }, 0);
      var diff = 240 - s2;
      if (Math.abs(diff) < 0.5) break;
      var flex = [];
      for (var q = 0; q < mins.length; q++) {
        if (diff > 0 ? mins[q] < hi - 0.01 : mins[q] > lo + 0.01) flex.push(q);
      }
      if (!flex.length) break;
      for (var f = 0; f < flex.length; f++) mins[flex[f]] += diff / flex.length;
    }
    for (var z = 0; z < rot.length; z++) rot[z]._min = mins[z];
    return rot;
  }

  function normStyle(s) {
    s = s || {};
    return {
      pace: s.pace || 1,
      three: s.three || 1,
      rim: s.rim || 1,
      shot: s.shot || 0,
      def: s.def || 0,
      threeDef: s.threeDef || 0,
      steal: s.steal || 0,
      foul: s.foul || 1,
      star: s.star || 1,
      fatigue: s.fatigue || 1,
      rotation: s.rotation || 'auto',
      ft: s.ft || 0,
      usage: s.usage || null,
      minutes: s.minutes || null,
      out: s.out || null,
      boost: Math.max(0, Math.min(0.25, Number(s.boost) || 0))
    };
  }

  function makeTeam(abbr, style, attrs) {
    var roster = DATA.players.filter(function (p) { return p.t === abbr; });
    if (!roster.length) throw new Error('no roster: ' + abbr);
    var st = normStyle(style);
    if (st.out && st.out.length) {
      roster = roster.filter(function (p) { return st.out.indexOf(p.n) < 0; });
      if (roster.length < 8) roster = DATA.players.filter(function (p) { return p.t === abbr; });
    }
    if (attrs) {
      roster = roster.map(function (p) {
        var add = attrs[p.n];
        if (!add) return p;
        var a = {};
        for (var k in p.a) a[k] = p.a[k];
        for (var k2 in add) a[k2] = clamp((a[k2] || 0) + add[k2], 25, 99);
        var q = {};
        for (var k3 in p) q[k3] = p[k3];
        q.a = a;
        return q;
      });
    }
    if (st.boost) {
      roster = roster.map(function (p) {
        var q = {};
        for (var k in p) q[k] = p[k];
        q.o = clamp(Math.round(p.o * (1 + st.boost)), 25, 99);
        return q;
      });
    }
    var rot = buildRotation(roster, st.rotation, st.minutes);
    var badges = {};
    rot.forEach(function (p) { badges[p.n] = badgesOf(p); });
    var team = {
      abbr: abbr,
      rot: rot,
      badges: badges,
      style: st,
      played: {}, court: [],
      stats: {},
      score: 0,
      teamOvr: Math.round(rot.slice(0, 5).reduce(function (a, p) { return a + p.o; }, 0) / 5)
    };
    rot.forEach(function (p) {
      team.stats[p.n] = { n: p.n, o: p.o, pos: p.p, min: 0, pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, orb: 0, drb: 0, ast: 0, stl: 0, blk: 0, to: 0, pf: 0 };
      team.played[p.n] = 0;
    });
    return team;
  }

  function refreshCourt(team) {
    var avail = team.rot.filter(function (p) { return team.played[p.n] < p._min - 0.4; });
    if (avail.length < 5) avail = team.rot.slice().sort(function (a, b) { return (b._min - team.played[b.n]) - (a._min - team.played[a.n]); }).slice(0, 5);
    var chosen = [], used = {};
    function take(filter) {
      var best = null;
      for (var i = 0; i < avail.length; i++) {
        var p = avail[i];
        if (used[p.n]) continue;
        if (filter && !filter(p)) continue;
        var rem = p._min - team.played[p.n];
        if (!best || rem > (best._min - team.played[best.n])) best = p;
      }
      if (best) { used[best.n] = 1; chosen.push(best); }
      return !!best;
    }
    take(function (p) { return posList(p).indexOf('C') >= 0; });
    take(function (p) { return posList(p).indexOf('PG') >= 0; });
    take(function (p) { return posList(p).indexOf('SG') >= 0 || posList(p).indexOf('PG') >= 0; });
    while (chosen.length < 5 && take(null)) { }
    // 保证场上至少有两名首发，避免整节替补阵容
    var startersOn = chosen.filter(function (p) { return team.rot.indexOf(p) < 5; }).length;
    if (startersOn < 2) {
      var cand = null;
      for (var s = 0; s < 5; s++) {
        var cp = team.rot[s];
        if (chosen.indexOf(cp) >= 0) continue;
        var crem = cp._min - team.played[cp.n];
        if (!cand || crem > (cand._min - team.played[cand.n])) cand = cp;
      }
      if (cand) {
        var worst = null;
        for (var w = 0; w < chosen.length; w++) {
          if (team.rot.indexOf(chosen[w]) < 5) continue;
          var wrem = chosen[w]._min - team.played[chosen[w].n];
          if (!worst || wrem < (worst._min - team.played[worst.n])) worst = chosen[w];
        }
        if (worst) chosen[chosen.indexOf(worst)] = cand;
      }
    }
    team.court = chosen;
  }

  function addMinute(team, sec, sink) {
    var m = sec / 60;
    for (var i = 0; i < team.court.length; i++) {
      var p = team.court[i];
      team.played[p.n] += m;
      team.stats[p.n].min += m;
      if (sink) sink.push([team.abbr, p.n, 'min', m]);
    }
  }

  // ---------- 球员倾向 ----------
  function usageW(p, style, badges) {
    var a = p.a;
    var shot = avg(a.siq, a.ofc, a.tp, a.lay, a.mid);
    var star = Math.pow(Math.max(p.o - 58, 3), 1.22);
    var create = 0.7 + avg(a.bhd, a.swb) / 160;
    var role = style && style.usage && style.usage[p.n] ? style.usage[p.n] : 1;
    var volume = 1 + bEffect(badges || badgesOf(p), 'usage');
    return star * create * (0.7 + shot / 200) * (style ? style.star : 1) * role * volume;
  }

  function zoneWeights(p, style, badges) {
    var a = p.a, pos = posList(p), big = pos.indexOf('C') >= 0 || pos.indexOf('PF') >= 0;
    // 三分倾向高度依赖投篮能力，避免中锋乱投；无限射程只会把已有三分倾向再拉开。
    var t = Math.pow(Math.max((a.tp || 50) - 45, 0) / 60, 1.6);
    var three = 0.10 + t * 0.80;
    var rim = 0.30 + ((avg(a.lay, a.dnk) - 65) / 100) * 0.50 + (big ? 0.08 : 0);
    var mid = 0.28 + ((a.mid - 65) / 100) * 0.40;
    three *= 1 + Math.max(0, bEffect(badges || badgesOf(p), 'threeTendency'));
    if (style) { three *= style.three; rim *= style.rim; }
    rim = Math.max(0.12, rim); mid = Math.max(0.10, mid); three = Math.max(0.05, three);
    var sum = rim + mid + three;
    return { rim: rim / sum, mid: mid / sum, three: three / sum };
  }

  function pickZone(p, style, badges) {
    var w = zoneWeights(p, style, badges), r = rnd();
    if (r < w.rim) return 'rim';
    if (r < w.rim + w.mid) return 'mid';
    return 'three';
  }

// 半场坐标：篮筐在 (0.5, 0.055)，x 0~1，y 0~1（0 为底线）
  function shotXY(zone) {
    var a = rnd() * Math.PI, r;
    if (zone === 'rim') return { x: 0.5 + (rnd() - 0.5) * 0.13, y: 0.03 + rnd() * 0.07 };
    if (zone === 'mid') { r = 0.16 + rnd() * 0.20; return { x: 0.5 + Math.cos(a) * r * 0.9, y: 0.055 + Math.sin(a) * r }; }
    r = 0.44 + rnd() * 0.10;
    if (rnd() < 0.22) return { x: rnd() < 0.5 ? 0.09 : 0.91, y: 0.10 + rnd() * 0.10 };
    return { x: 0.5 + Math.cos(a) * r * 0.92, y: 0.055 + Math.sin(a) * r * 0.95 };
  }

  var BASE = { rim: 0.620, mid: 0.426, three: 0.334 };

  function shotProb(shooter, zone, defender, fatigue, offStyle, defStyle, shooterBadges, defenderBadges, isClutch) {
    var a = shooter.a, d = defender ? defender.a : a;
    var sb = shooterBadges || badgesOf(shooter);
    var db = defenderBadges || (defender ? badgesOf(defender) : []);
    var att = zone === 'rim' ? avg(a.lay, a.dnk) : zone === 'mid' ? avg(a.mid, a.pfd) : a.tp;
    var dfn = zone === 'rim' ? avg(d.idf, d.blk) : zone === 'mid' ? avg(d.pdf, d.dfc) : avg(d.pdf, d.dfc);
    var p = BASE[zone] + (att - 70) * 0.0030 - (dfn - 70) * 0.0018;
    p -= fatigue * 0.06;
    // 徽章按等级生效：投篮徽章加命中，防守徽章减命中；不是另起一套总体评分。
    p += bEffect(sb, 'shot', zone) - bEffect(db, 'def', zone);
    if (isClutch) p += bEffect(sb, 'clutch');
    if (offStyle) p += offStyle.shot;
    if (defStyle) { p += defStyle.def; if (zone === 'three') p += defStyle.threeDef; }
    return clamp(p, zone === 'three' ? 0.12 : 0.16, zone === 'three' ? 0.48 : zone === 'rim' ? 0.78 : 0.56);
  }

  function pickDefender(defTeam, shooter) {
    var sPos = posList(shooter);
    return pickWeighted(defTeam.court, function (p) {
      var dPos = posList(p);
      var match = 0;
      for (var i = 0; i < sPos.length; i++) if (dPos.indexOf(sPos[i]) >= 0) match = 1;
      return (match ? 3 : 1) * (0.5 + p.a.pdf / 200 + (sPos.indexOf('C') >= 0 ? p.a.idf / 200 : 0));
    });
  }

  // ---------- 比赛 ----------
  function simGame(homeAbbr, awayAbbr, opts) {
    opts = opts || {};
    if (opts.seed != null) seedRng(opts.seed * 7919 + 13); else resetRng();

    var LIGHT = !!opts.light;
    var home = makeTeam(homeAbbr, opts.style && opts.style.home, opts.playerMods);
    var away = makeTeam(awayAbbr, opts.style && opts.style.away, opts.playerMods);
    var box = {};
    var events = [], shots = [], pend = [];
    var period = 1, clock = 720, qLabel = 'Q1';
    var segClock = 720;
    var totalPoss = 0;

    refreshCourt(home); refreshCourt(away);

    function label() {
      var m = Math.floor(clock / 60), s = Math.floor(clock % 60);
      return qLabel + ' ' + m + ':' + (s < 10 ? '0' + s : s);
    }

    function log(txt, key) {
      if (LIGHT) { pend = []; return; }
      events.push({ t: label(), txt: txt, s: [away.score, home.score], key: !!key, d: pend });
      pend = [];
    }

    function addStat(team, name, field, v) {
      var s = team.stats[name];
      var d = (v == null ? 1 : v);
      if (s) { s[field] += d; if (!LIGHT) pend.push([team.abbr, name, field, d]); }
    }

    function fatigueOf(team, p) {
      var played = team.stats[p.n].min;
      var sta = p.a.sta || 75;
      var limit = (22 + (sta - 60) * 0.35) * (team.style ? team.style.fatigue : 1);
      var f = Math.max(0, (played - limit) / 24);
      // 拼命三郎等体能徽章降低体力衰减，不会直接把体力回满。
      return Math.max(0, f * (1 + bEffect(team.badges[p.n], 'fatigue')));
    }

    function doPossession(off, def, isClutch) {
      var handler = pickWeighted(off.court, function (p) {
        var w = usageW(p, off.style, off.badges[p.n]);
        if (isClutch) w *= 1 + Math.max(0, p.o - 80) / 40;
        return w;
      });
      var handlerBadges = off.badges[handler.n] || badgesOf(handler);
      var fat = fatigueOf(off, handler);

      // 失误
      var toP = clamp(0.132 + (70 - avg(handler.a.bhd, handler.a.piq)) * 0.0013 + (def.stealRating - 70) * 0.0012 + (def.style ? def.style.steal : 0) + bEffect(handlerBadges, 'to'), 0.06, 0.26);
      if (rnd() < toP) {
        addStat(off, handler.n, 'to');
        var stealer = rnd() < 0.55 ? pickWeighted(def.court, function (p) {
          return ((p.a.stl || 60) / 60) * (1 + Math.max(0, bEffect(def.badges[p.n], 'steal')) * 20);
        }) : null;
        if (stealer) addStat(def, stealer.n, 'stl');
        log(handler.n + ' 失误' + (stealer ? '，被 ' + stealer.n + ' 抢断' : ''));
        return { pts: 0, offReb: false };
      }

      if (rnd() < 0.062) {
        var fouler = pickWeighted(def.court, function (p2) { return 1; });
        if (def.stats[fouler.n].pf < 5) {
          addStat(def, fouler.n, 'pf');
          log(fouler.n + ' 防守犯规');
        }
      }

      var zone = pickZone(handler, off.style, handlerBadges);
      var defender = pickDefender(def, handler);
      var defenderBadges = def.badges[defender.n] || badgesOf(defender);
      var p = shotProb(handler, zone, defender, fat, off.style, def.style, handlerBadges, defenderBadges, isClutch);
      var made = rnd() < p;
      var pts = zone === 'three' ? 3 : 2;

      // 犯规
      var foulP = (zone === 'rim' ? 0.225 : zone === 'mid' ? 0.075 : 0.028) * (def.style ? def.style.foul : 1);
      if (rnd() < foulP) {
        addStat(def, defender.n, 'pf');
        var fts = zone === 'three' ? 3 : 2;
        var ftP = clamp(0.775 + (handler.a.ft - 75) * 0.0042 + (off.style ? (off.style.ft || 0) : 0), 0.45, 0.95);
        var ftMade = 0;
        for (var i = 0; i < fts; i++) if (rnd() < ftP) ftMade++;
        addStat(off, handler.n, 'fta', fts);
        addStat(off, handler.n, 'ftm', ftMade);
        off.score += ftMade;
        addStat(off, handler.n, 'pts', ftMade);
        if (zone !== 'three' && rnd() < 0.09 && made) {
          // 打三分
          addStat(off, handler.n, 'fgm'); addStat(off, handler.n, 'fga');
          addStat(off, handler.n, 'pts', 2); off.score += 2;
          log(handler.n + ' 打成 2+1！', true);
          return { pts: 2 + ftMade, offReb: false };
        }
        log(handler.n + ' 造成犯规，' + fts + '罚' + ftMade + '中', ftMade >= 2);
        return { pts: ftMade, offReb: false };
      }

      addStat(off, handler.n, 'fga');
      if (zone === 'three') addStat(off, handler.n, 'tpa');
      var zoneName = zone === 'three' ? '三分' : zone === 'mid' ? '中投' : '上篮';

      if (made) {
        addStat(off, handler.n, 'fgm');
        if (zone === 'three') addStat(off, handler.n, 'tpm');
        addStat(off, handler.n, 'pts', pts);
        off.score += pts;
        var assist = null;
        var assistChance = clamp(0.60 + bEffect(handlerBadges, 'ast'), 0.45, 0.84);
        if (rnd() < assistChance) {
          var mates = off.court.filter(function (p2) { return p2.n !== handler.n; });
          if (mates.length) {
            assist = pickWeighted(mates, function (p2) { return 0.05 + Math.pow(((p2.a.pas + p2.a.pvs) / 2) / 65, 6); });
            addStat(off, assist.n, 'ast');
          }
        }
        var xy = shotXY(zone);
        if (!LIGHT) shots.push({ x: xy.x, y: xy.y, made: true, zone: zone, team: off.abbr, name: handler.n, i: events.length });
        log(handler.n + ' ' + zoneName + '命中' + (zone === 'three' ? '！' : '') + (assist ? '（' + assist.n + ' 助攻）' : ''), pts === 3);
        return { pts: pts, offReb: false };
      }

var xyMiss = shotXY(zone);
      if (!LIGHT) shots.push({ x: xyMiss.x, y: xyMiss.y, made: false, zone: zone, team: off.abbr, name: handler.n, i: events.length });
      // 盖帽
      var blocker = pickWeighted(def.court, function (p2) { return Math.pow(Math.max(p2.a.blk, 20) / 55, 3); });
      var blockerBadges = def.badges[blocker.n] || badgesOf(blocker);
      var blockP = (zone === 'rim' ? 0.50 : zone === 'mid' ? 0.12 : 0.02) * clamp((blocker.a.blk - 40) / 50, 0.25, 1.8);
      var blockBadge = bEffect(blockerBadges, 'block');
      if (zone !== 'rim') blockBadge *= 0.25;
      blockP = clamp(blockP + blockBadge, 0, 0.92);
      if (rnd() < blockP) {
        addStat(def, blocker.n, 'blk');
        log(handler.n + ' 的' + zoneName + '被 ' + blocker.n + ' 盖掉！', true);
      } else {
        log(handler.n + ' ' + zoneName + '不中');
      }

      // 篮板
      var missTeamOrb = off.court.reduce(function (a, p2) { return a + (p2.a.orb || 50); }, 0) / 5;
      var defTeamDrb = def.court.reduce(function (a, p2) { return a + (p2.a.drb || 60); }, 0) / 5;
      var orbP = clamp(0.265 + (missTeamOrb - defTeamDrb) * 0.0016 + teamBadgeAvg(off, 'reb') * 0.05 - teamBadgeAvg(def, 'boxout'), 0.15, 0.40);
      if (rnd() < orbP) {
        var reb = pickWeighted(off.court, function (p2) {
          return Math.pow((p2.a.orb || 50) / 50, 1.5) * (posList(p2).indexOf('C') >= 0 ? 1.35 : 1) * (1 + Math.max(0, bEffect(off.badges[p2.n], 'reb')));
        });
        addStat(off, reb.n, 'orb');
        log('　└ ' + reb.n + ' 抢到前场篮板', true);
        return { pts: 0, offReb: true };
      } else {
        var dreb = pickWeighted(def.court, function (p2) {
          return Math.pow((p2.a.drb || 60) / 55, 1.5) * (posList(p2).indexOf('C') >= 0 ? 1.4 : 1) * (1 + Math.max(0, bEffect(def.badges[p2.n], 'reb')));
        });
        addStat(def, dreb.n, 'drb');
        log('　└ ' + dreb.n + ' 保护后场篮板');
        return { pts: 0, offReb: false };
      }
    }

    // 球队抢断强度：基础抢断均值 + 拦截者/手套等徽章
    function stealRating(t) {
      var base = t.court.reduce(function (a, p) { return a + (p.a.stl || 60); }, 0) / 5;
      return base + teamBadgeAvg(t, 'steal') * 200;
    }

    function playPeriod(seconds) {
      var remaining = seconds;
      var lastSeg = -1;
      var posA = rnd() < 0.5;
      while (remaining > 0) {
        home.stealRating = stealRating(home);
        away.stealRating = stealRating(away);
        // 每 4 分钟换一次人
        var seg = Math.ceil(remaining / 240);
        if (seg !== lastSeg) { refreshCourt(home); refreshCourt(away); lastSeg = seg; }

        var offT = posA ? home : away, defT = posA ? away : home;
        var pace = offT.style ? offT.style.pace : 1;
        var use = clamp((15.0 + (rnd() * 2 - 1) * 2.2) * pace, 6, 24);
        use = Math.min(use, remaining);
        remaining -= use;
        clock = remaining;

        addMinute(home, use, LIGHT ? null : pend); addMinute(away, use, LIGHT ? null : pend);

        var clutch = period >= 4 && remaining < 180 && Math.abs(home.score - away.score) < 8;
        var res = doPossession(offT, defT, clutch);
        totalPoss++;
        var guard = 0;
        while (res.offReb && guard++ < 3) {
          res = doPossession(offT, defT, clutch);
          totalPoss++;
        }
        posA = !posA;
        if (rnd() < 0.10) posA = !posA;
      }
    }

    var quarters = [];
    for (var qi = 0; qi < 4; qi++) {
      period = qi + 1; qLabel = 'Q' + period; clock = 720;
      playPeriod(720);
      quarters.push({ q: qLabel, away: away.score, home: home.score });
    }
    // 加时
    var ot = 0;
    while (home.score === away.score && ot < 4) {
      ot++; period = 4 + ot; qLabel = 'OT' + ot; clock = 300;
      playPeriod(300);
      quarters.push({ q: qLabel, away: away.score, home: home.score });
    }

    function finalize(t) {
      var rows = t.rot.map(function (p) { return t.stats[p.n]; }).filter(function (s) { return s.min > 0.5; });
      rows.sort(function (a, b) { return b.min - a.min; });
      return rows;
    }

    return {
      home: home.abbr, away: away.abbr,
      score: [away.score, home.score],
      box: { home: finalize(home), away: finalize(away) },
      events: events,
      shots: shots,
      possessions: totalPoss,
      quarters: quarters
    };
  }

  return {
    setData: setData,
    simGame: simGame,
    buildRotation: buildRotation,
    makeTeam: makeTeam,
    _internal: { shotProb: shotProb, zoneWeights: zoneWeights, usageW: usageW }
  };
});
