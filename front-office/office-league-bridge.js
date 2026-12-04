/* 把现有 NBALeague 存档 S 适配成 FrontOffice 模型状态，并在操作后写回。
 * 只做数据映射，不复制球队/球员；所有写回都落在当前 S 上。
 */
(function (root) {
  'use strict';
  var FO = root.FrontOffice;
  if (!FO) throw new Error('office-league-bridge.js 需要先加载 office-model.js');

  function num(v, d) {
    return typeof v === 'number' && isFinite(v) ? v : (d == null ? 0 : d);
  }
  function round2(v) { return Math.round(num(v) * 100) / 100; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function cityKeyFor(name) {
    var list = FO.CITIES || [];
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i].key;
    return null;
  }

  /* 把存档里以「现代美元」记账的经营数值，按当前时代一次性换算到时代货币。
   * - 工资/预算/运营成本按工资帽比例（线性）
   * - 票价/人均消费按平方根
   * 记录 S.office.moneyScaleAt，之后每年工资帽上涨时按差额比例同步上调。 */
  function migrateMoneyScale(S, of, ms, ps) {
    var at = Number(of.moneyScaleAt);
    var legacy = !(at > 0);
    if (legacy) at = 1; // 老存档按现代基准处理
    var rm = ms / at, rp = ps / Math.sqrt(at);
    // 老版本的默认票价是 50，新基准是 85；一次性换个刻度
    if (legacy && of.pricing && of.pricing.ticket != null && num(of.pricing.ticket, 0) <= 60) {
      of.pricing.ticket = Math.round(num(of.pricing.ticket, 50) * 1.7);
    }
    if (Math.abs(rm - 1) < 0.001 && Math.abs(rp - 1) < 0.001) { of.moneyScaleAt = ms; return; }
    of.moneyScaleAt = ms;
    var st = S.staff || {};
    ['coach', 'assistantCoach', 'chiefScout', 'doctor', 'assistantGM', 'cfo'].forEach(function (k) {
      var p = st[k];
      if (p && p.salary != null) p.salary = round2(num(p.salary, 0) * rm);
    });
    if (st.assist) ['off', 'def', 'scout', 'fit'].forEach(function (k) {
      var p = st.assist[k];
      if (p && p.salary != null) p.salary = round2(num(p.salary, 0) * rm);
    });
    Object.keys(st.contracts || {}).forEach(function (k) {
      var c = st.contracts[k];
      if (c && c.salary != null) c.salary = round2(num(c.salary, 0) * rm);
    });
    if (of.pricing && of.pricing.ticket != null) {
      // 换算后夹回本时代滑杆范围（20~150 × priceScale），避免老存档带着现代 $85 落在 1991 的第 22 档之外
      var lo = Math.max(1, 20 * ps), hi = Math.max(lo + 1, 150 * ps);
      of.pricing.ticket = Math.min(hi, Math.max(lo, Math.round(num(of.pricing.ticket, 50) * rp)));
    }
    var fin = (of.fo27 || {}).finances;
    if (fin) {
      if (fin.ticket != null) fin.ticket = Math.min(150 * ps, Math.max(Math.max(1, 20 * ps), Math.round(num(fin.ticket, 85) * rp)));
      ['concessions', 'merch', 'parking'].forEach(function (k) {
        if (fin[k] != null) fin[k] = round2(num(fin[k], 0) * rp);
      });
      Object.keys(fin.budget || {}).forEach(function (k) {
        fin.budget[k] = round2(num(fin.budget[k], 0) * rm);
      });
    }
  }

  function currentSourcePlayers(S) {
    // GAME_DATA.players 由 syncData 写回，但切换/新建存档后可能短暂落后于 S.assignments。
    // 这里以当前存档的 assignments 为准覆盖球队归属，避免办公室名单和存档对不上。
    var list = root.GAME_DATA && root.GAME_DATA.players ? root.GAME_DATA.players : null;
    if (!list || !list.length) {
      list = [];
      var seen = {};
      (S.basePlayers || []).concat(S.extraPlayers || []).forEach(function (p) {
        if (p && p.n && !seen[p.n]) { seen[p.n] = 1; list.push(p); }
      });
    }
    var assignments = S.assignments || {};
    return list.map(function (p) {
      if (!p || !p.n || !Object.prototype.hasOwnProperty.call(assignments, p.n)) return p;
      var copy = {};
      Object.keys(p).forEach(function (k) { copy[k] = p[k]; });
      copy.t = assignments[p.n];
      return copy;
    });
  }

  function build(S) {
    if (!S) return null;
    S.office = S.office || {};
    var of = S.office;
    var saved = of.fo27 || {};
    var era = S.eraInfo || {};
    var capRef = Number(era.cap) > 0 ? Number(era.cap) : 180;
    var ms = capRef / 180, ps = Math.sqrt(ms);
    migrateMoneyScale(S, of, ms, ps);
    var sc = function (v) { return round2(v * ms); };
    var user = S.user;
    var state = {
      seed: S.seed || 20261128,
      season: S.season || 1,
      day: S.day || 0,
      startYear: S.startYear || (S.eraInfo && S.eraInfo.startYear) || 2026,
      draftYear: (S.startYear || (S.eraInfo && S.eraInfo.startYear) || 2026) + (S.season || 1),
      userTeam: user,
      era: S.era || 'modern2026',
      constants: Object.assign({}, FO.CBA),
      contractRules: Object.assign({}, FO.CONTRACT_RULES || {}, (S.office || {}).contractRules || {}),
      relocationScale: 0.06,
      teams: [],
      players: [],
      trust: {
        owner: num(S.approval, num((S.trust || {}).owner, 60)),
        players: num((S.trust || {}).players, 60),
        agents: num((S.trust || {}).agents, 55),
        fans: num((S.trust || {}).fans, 55)
      },
      money: num(S.money, 0),
      finances: {
        ticket: Math.round(num((of.pricing || {}).ticket, 85 * ps)),
        concessions: round2(12 * ps),
        merch: round2(6 * ps),
        parking: round2(30 * ps),
        budget: Object.assign({ operations: sc(20), training: sc(10), medical: sc(8), scouting: sc(6), marketing: sc(6), facilities: sc(8) }, (saved.finances || {}).budget || {}),
        revenue: Object.assign({ tickets: 0, concessions: 0, merch: 0, parking: 0, sponsorship: 0, nationalTV: 0, total: 0 }, (saved.finances || {}).revenue || {}),
        history: ((saved.finances || {}).history || []).slice(),
        lastGame: (saved.finances || {}).lastGame || null
      },
      staff: (function () {
        var st = S.staff || {};
        var assist = st.assist || {};
        var coach = Object.assign({ name: '主教练', off: 72, def: 72, dev: 72, salary: sc(5) }, st.coach || {});
        var off = assist.off || {};
        var def = assist.def || {};
        var assistant = Object.assign({
          name: off.name || def.name || '助理主教练',
          rating: num(off.rating, 72),
          salary: num(off.salary, sc(2.4))
        }, st.assistantCoach || {});
        var chief = Object.assign({
          name: (assist.scout && assist.scout.name) || '首席球探',
          rating: num(assist.scout && assist.scout.rating, 72),
          salary: num(assist.scout && assist.scout.salary, sc(2))
        }, st.chiefScout || {});
        var doctor = Object.assign({
          name: (assist.fit && assist.fit.name) || '球队医生',
          rating: num(assist.fit && assist.fit.rating, 72),
          salary: num(assist.fit && assist.fit.salary, sc(1.8))
        }, st.doctor || {});
        var agm = Object.assign({ name: '总经理助理', rating: 72, salary: sc(1.6) }, st.assistantGM || {});
        var cfo = Object.assign({ name: '首席财务官', rating: 72, salary: sc(1.5) }, st.cfo || {});
        var contracts = st.contracts || {};
        function contractOf(key, person) {
          if (person && person.vacant) return { salary: 0, years: 0 };
          var c = contracts[key] || {};
          return { salary: num(c.salary, person.salary), years: num(c.years, 2) };
        }
        return {
          coach: coach,
          assistantCoach: Object.assign({}, assistant, { contract: contractOf('off', assistant) }),
          chiefScout: Object.assign({}, chief, { contract: contractOf('scout', chief) }),
          doctor: Object.assign({}, doctor, { contract: contractOf('fit', doctor) }),
          assistantGM: Object.assign({}, agm, { contract: contractOf('assistantGM', agm) }),
          cfo: Object.assign({}, cfo, { contract: contractOf('cfo', cfo) }),
          market: (st.market || []).map(function (x) { return Object.assign({}, x); }),
          marketSeason: num(st.marketSeason, 0),
          contracts: {
            coach: contractOf('coach', coach),
            assistantCoach: contractOf('off', assistant),
            chiefScout: contractOf('scout', chief),
            doctor: contractOf('fit', doctor),
            assistantGM: contractOf('assistantGM', agm),
            cfo: contractOf('cfo', cfo)
          },
          scouts: (function () {
            var list = ['off', 'def', 'scout'].filter(function (r) { return assist[r]; }).map(function (r) {
              return { name: assist[r].name, rating: num(assist[r].rating, 70), salary: num(assist[r].salary, 1.5), role: r };
            });
            return list.length ? list : [{ name: '首席球探', rating: 72, salary: 2 }];
          })(),
          trainer: doctor
        };
      })(),
      rules: {
        proposals: ((saved.rules || {}).proposals || []).slice(),
        history: ((saved.rules || {}).history || []).slice()
      },
      gm: (function () {
        var g = saved.gm || {};
        var at = g.attributes || {};
        return {
          level: num(g.level, 1),
          xp: num(g.xp, 6),
          attributes: {
            negotiation: num(at.negotiation, 1 + num((of.upgrades || {}).negotiation, 0)),
            scouting: num(at.scouting, 1 + num((of.upgrades || {}).scouting, 0)),
            analytics: num(at.analytics, 1 + num((of.upgrades || {}).analytics, 0)),
            culture: num(at.culture, 1),
            finance: num(at.finance, 1),
            training: num(at.training, 1 + num((of.upgrades || {}).training, 0))
          },
          perks: (g.perks || []).slice()
        };
      })(),
      relocation: Object.assign({ city: null, stadium: null, moved: false }, saved.relocation || {}),
      ownerGoal: {
        wins: num((S.goals || {}).wins, 45),
        netIncome: 0,
        morale: 55
      },
      log: (saved.log || []).slice(),
      // 选秀权直接引用存档数组：交易成交后由 office-model 改 owner，存档即时生效。
      picks: S.picks || [],
      record: {
        wins: num((S.teams[user] || {}).w, 0),
        losses: num((S.teams[user] || {}).l, 0)
      },
      seasonSettled: !!saved.seasonSettled,
      repeater: !!saved.repeater
    };
    if (state.staff && FO.ensureStaffMarket) FO.ensureStaffMarket(state);

    // 时代工资帽/税线优先于默认 CBA 常数
    ['cap', 'tax', 'firstApron', 'secondApron', 'minSalary', 'maxSalary', 'mle'].forEach(function (k) {
      if (era[k] != null) state.constants[k] = era[k];
    });
    if (era.tax == null) state.constants.tax = null;

    Object.keys(S.teams || {}).forEach(function (ab) {
      var t = S.teams[ab];
      state.teams.push({
        abbr: ab,
        name: t.cn,
        city: t.city || '',
        market: (FO.TEAM_MARKET && FO.TEAM_MARKET[ab]) || 5.5,
        wins: num(t.w, 0),
        losses: num(t.l, 0),
        stadium: t.stadium || (t.city || '') + ' 球馆'
      });
    });

    var contracts = S.contracts || {};
    currentSourcePlayers(S).forEach(function (p) {
      if (!p || !p.n || !p.t) return;
      var c = contracts[p.n] || {};
      var age = num(p.age, 25);
      var pot = num(p.pot, Math.min(99, p.o + 2));
      var salary = c.salary != null ? c.salary : FO.fairSalary({ n: p.n, o: p.o, age: age, pot: pot }, state);
      state.players.push({
        n: p.n,
        en: p.en || p.n,
        t: p.t,
        p: p.p || 'SF',
        pz: p.pz || '',
        h: p.h || 0,
        arch: p.arch || '',
        archLabel: p.archLabel || '',
        dna: Object.assign({}, p.dna || {}),
        badges: Array.isArray(p.badges) ? p.badges.map(function (b) {
          if (typeof b === 'string') return { id: b, level: 1 };
          return { id: b && b.id, level: b && b.level };
        }) : undefined,
        // 特训在 league.js 里以 training.dev 的形式参与比赛属性修正；
        // UI 徽章页也用同一份有效属性推导，避免“比赛里升级、页面没变”。
        badgeA: (function () {
          var dev = S.training && S.training.dev && S.training.dev[p.n];
          if (!dev) return null;
          var a = Object.assign({}, p.a || {});
          Object.keys(dev).forEach(function (k) {
            a[k] = clamp(num(a[k], 0) + num(dev[k], 0), 25, 99);
          });
          return a;
        })(),
        o: num(p.o, 70),
        a: Object.assign({}, p.a || {}),
        age: age,
        pot: pot,
        potMin: num(p.potMin, Math.max(65, Math.min(pot, num(p.o, 70)))),
        potMax: num(p.potMax, Math.max(pot, num(p.o, 70))),
        peakAge: num(p.peakAge, 27),
        peakMin: num(p.peakMin, 25),
        peakMax: num(p.peakMax, 33),
        morale: clamp(Math.round(55 + (num(p.o, 70) - 75) * 0.35), 30, 95),
        health: 94,
        minutes: num(p.o, 70) >= 86 ? 33 : num(p.o, 70) >= 80 ? 28 : num(p.o, 70) >= 74 ? 22 : 15,
        contract: (function () {
          var birdYears = c.birdYears != null ? c.birdYears : (c.bird === false ? 0 : (c.type === 'rookie' ? 2 : 2));
          var optionType = c.optionType || (c.option ? 'TEAM_OPTION' : 'NO_OPTION');
          return {
            salary: round2(salary),
            years: num(c.years, 1),
            type: c.type || 'veteran',
            birdYears: Math.max(0, Math.min(6, Math.round(num(birdYears, 2)))),
            bird: num(birdYears, 2) >= 2,
            optionType: optionType,
            option: optionType !== 'NO_OPTION',
            noTradeClause: !!c.noTradeClause,
            extensionLength: Math.max(0, Math.round(num(c.extensionLength, 0))),
            extensionSalary: c.extensionSalary != null ? round2(c.extensionSalary) : null,
            extensionOption: c.extensionOption || 'NO_OPTION',
            extensionNoTradeClause: !!c.extensionNoTradeClause,
            extensionStartSeason: c.extensionStartSeason != null ? c.extensionStartSeason : null,
            resignStatus: c.resignStatus || 'NONE',
            signedViaWaiver: !!c.signedViaWaiver,
            pendingAcquired: !!c.pendingAcquired,
            daysSinceDeclarationToExtend: Math.max(0, num(c.daysSinceDeclarationToExtend, 0)),
            pissedOffLevel: Math.max(0, Math.min(1, num(c.pissedOffLevel, 0))),
            negotiationLevel: Math.max(0, Math.round(num(c.negotiationLevel, 0)))
          };
        })(),
        growthHistory: (saved.growth && saved.growth[p.n]) || [],
        badgeHistory: (p.devHistory || []).filter(function (r) {
          return r && r.badges && r.badges.changes && r.badges.changes.length;
        }).slice(-6).map(function (r) {
          return {
            season: r.season,
            phase: r.phase,
            source: r.badges.source,
            changes: r.badges.changes.map(function (c) {
              return { id: c.id, name: c.name, from: c.from, to: c.to, reason: c.reason };
            })
          };
        })
      });
    });

    // 当前球队必须在 players 里有对应 t；缺失时保留现状即可。
    if (!state.players.some(function (p) { return p.t === user; })) {
      state.userTeam = user;
    }
    return state;
  }

  function sync(fo, S) {
    if (!fo || !S) return S;
    if (fo.picks) S.picks = fo.picks;
    S.money = round2(fo.money);
    S.approval = round2(fo.trust.owner);
    S.trust = Object.assign({}, S.trust || {}, {
      owner: round2(fo.trust.owner),
      players: round2(fo.trust.players),
      agents: round2(fo.trust.agents),
      fans: round2(fo.trust.fans)
    });

    S.office = S.office || {};
    S.office.pricing = S.office.pricing || {};
    S.office.pricing.ticket = Math.round(fo.finances.ticket);
    var oldRev = S.office.revenue || {};
    S.office.revenue = {
      tickets: round2((fo.finances.revenue || {}).tickets),
      jerseys: round2((fo.finances.revenue || {}).merch),
      total: round2((fo.finances.revenue || {}).total)
    };
    if (!S.office.revenue.tickets && oldRev.tickets) S.office.revenue.tickets = oldRev.tickets;
    if (!S.office.revenue.jerseys && oldRev.jerseys) S.office.revenue.jerseys = oldRev.jerseys;
    if (!S.office.revenue.total && oldRev.total) S.office.revenue.total = oldRev.total;

    S.office.fo27 = {
      gm: fo.gm,
      rules: fo.rules,
      relocation: fo.relocation,
      log: fo.log,
      seasonSettled: !!fo.seasonSettled,
      repeater: !!fo.repeater,
      finances: fo.finances,
      growth: (function () {
        var g = {};
        (fo.players || []).forEach(function (p) { g[p.n] = p.growthHistory || []; });
        return g;
      })()
    };
    S.office.contractRules = Object.assign({}, S.office.contractRules || {}, fo.contractRules || {});
    // 让旧版经典经营页面的 GM 升级等级与新模型保持一致。
    S.office.upgrades = Object.assign({}, S.office.upgrades || {}, {
      negotiation: Math.max(0, Math.round(fo.gm.attributes.negotiation - 1)),
      scouting: Math.max(0, Math.round(fo.gm.attributes.scouting - 1)),
      analytics: Math.max(0, Math.round(fo.gm.attributes.analytics - 1)),
      training: Math.max(0, Math.round(fo.gm.attributes.training - 1))
    });

    if (S.goals) S.goals.wins = fo.ownerGoal.wins;

    var byName = {};
    var pool = (root.GAME_DATA && root.GAME_DATA.players) || [];
    if (!pool.length) pool = (S.basePlayers || []).concat(S.extraPlayers || []);
    pool.forEach(function (p) { if (p && p.n) byName[p.n] = p; });
    S.contracts = S.contracts || {};
    S.assignments = S.assignments || {};
    (fo.players || []).forEach(function (p) {
      var sp = byName[p.n];
      if (sp) {
        sp.o = p.o;
        sp.age = p.age;
        sp.pot = p.pot;
        sp.potMin = p.potMin;
        sp.potMax = p.potMax;
        sp.peakAge = p.peakAge;
        sp.peakMin = p.peakMin;
        sp.peakMax = p.peakMax;
        sp.t = p.t;
      }
      S.assignments[p.n] = p.t;
      var c = S.contracts[p.n] || {};
      c.salary = round2(p.contract.salary);
      c.years = Math.max(0, Math.round(p.contract.years));
      c.type = p.contract.type || c.type || 'veteran';
      c.birdYears = Math.max(0, Math.min(6, Math.round(num(p.contract.birdYears, c.birdYears != null ? c.birdYears : 2))));
      c.bird = c.birdYears >= 2;
      c.optionType = p.contract.optionType || (p.contract.option ? 'TEAM_OPTION' : 'NO_OPTION');
      c.option = c.optionType !== 'NO_OPTION';
      if (p.contract.noTradeClause != null) c.noTradeClause = !!p.contract.noTradeClause;
      c.extensionLength = Math.max(0, Math.round(num(p.contract.extensionLength, 0)));
      c.extensionSalary = p.contract.extensionSalary != null ? round2(p.contract.extensionSalary) : null;
      c.extensionOption = p.contract.extensionOption || 'NO_OPTION';
      c.extensionNoTradeClause = !!p.contract.extensionNoTradeClause;
      c.extensionStartSeason = p.contract.extensionStartSeason != null ? p.contract.extensionStartSeason : null;
      c.resignStatus = p.contract.resignStatus || 'NONE';
      c.signedViaWaiver = !!p.contract.signedViaWaiver;
      c.pendingAcquired = !!p.contract.pendingAcquired;
      c.daysSinceDeclarationToExtend = Math.max(0, num(p.contract.daysSinceDeclarationToExtend, 0));
      c.pissedOffLevel = Math.max(0, Math.min(1, num(p.contract.pissedOffLevel, 0)));
      c.negotiationLevel = Math.max(0, Math.round(num(p.contract.negotiationLevel, 0)));
      S.contracts[p.n] = c;
    });

    var ut = S.teams[fo.userTeam];
    if (ut) {
      ut.w = fo.record.wins;
      ut.l = fo.record.losses;
      // 只有真正执行过搬迁才写回城市/球馆；初始映射到未收录城市时不能覆盖原城市。
      if (fo.relocation && fo.relocation.moved) {
        var city = (FO.CITIES || []).filter(function (c) { return c.key === fo.relocation.city; })[0];
        if (city) ut.city = city.name;
        var stadium = (FO.STADIUMS || []).filter(function (s) { return s.key === fo.relocation.stadium; })[0];
        if (stadium) ut.stadium = stadium.name;
      }
    }

    if (S.staff && fo.staff) {
      S.staff.contracts = S.staff.contracts || {};
      S.staff.assist = S.staff.assist || {};
      if (S.staff.coach && fo.staff.coach) {
        S.staff.coach = Object.assign({}, S.staff.coach, fo.staff.coach);
        S.staff.coach.off = fo.staff.coach.vacant ? 0 : fo.staff.coach.off;
        S.staff.coach.def = fo.staff.coach.vacant ? 0 : fo.staff.coach.def;
        S.staff.coach.dev = fo.staff.coach.vacant ? 0 : fo.staff.coach.dev;
        S.staff.coach.salary = fo.staff.coach.vacant ? 0 : fo.staff.coach.salary;
        S.staff.contracts.coach = Object.assign({}, S.staff.contracts.coach, staffContract(fo.staff.coach, fo.staff.contracts, 'coach'));
      }
      if (fo.staff.assistantCoach) {
        S.staff.assistantCoach = Object.assign({}, S.staff.assistantCoach, fo.staff.assistantCoach);
        S.staff.assist.off = Object.assign({}, S.staff.assist.off, {
          name: fo.staff.assistantCoach.name, rating: fo.staff.assistantCoach.rating, salary: fo.staff.assistantCoach.salary
        });
        S.staff.contracts.off = Object.assign({}, S.staff.contracts.off, staffContract(fo.staff.assistantCoach, fo.staff.contracts, 'assistantCoach'));
      }
      if (fo.staff.chiefScout) {
        S.staff.chiefScout = Object.assign({}, S.staff.chiefScout, fo.staff.chiefScout);
        S.staff.assist.scout = Object.assign({}, S.staff.assist.scout, {
          name: fo.staff.chiefScout.name, rating: fo.staff.chiefScout.rating, salary: fo.staff.chiefScout.salary
        });
        S.staff.contracts.scout = Object.assign({}, S.staff.contracts.scout, staffContract(fo.staff.chiefScout, fo.staff.contracts, 'chiefScout'));
      }
      if (fo.staff.doctor) {
        S.staff.doctor = Object.assign({}, S.staff.doctor, fo.staff.doctor);
        S.staff.assist.fit = Object.assign({}, S.staff.assist.fit, {
          name: fo.staff.doctor.name, rating: fo.staff.doctor.rating, salary: fo.staff.doctor.salary
        });
        S.staff.contracts.fit = Object.assign({}, S.staff.contracts.fit, staffContract(fo.staff.doctor, fo.staff.contracts, 'doctor'));
      }
      ['assistantGM', 'cfo'].forEach(function (key) {
        if (!fo.staff[key]) return;
        S.staff[key] = Object.assign({}, S.staff[key], fo.staff[key]);
        S.staff.contracts[key] = Object.assign({}, S.staff.contracts[key], staffContract(fo.staff[key], fo.staff.contracts, key));
      });
      // Object.assign 不会删除旧的 vacant 标记；重新雇佣后必须显式清掉。
      ['coach', 'assistantCoach', 'chiefScout', 'doctor', 'assistantGM', 'cfo'].forEach(function (key) {
        if (S.staff[key] && fo.staff[key] && !fo.staff[key].vacant) delete S.staff[key].vacant;
      });
      if (S.staff.assist) {
        if (S.staff.assist.off && !(fo.staff.assistantCoach && fo.staff.assistantCoach.vacant)) delete S.staff.assist.off.vacant;
        if (S.staff.assist.scout && !(fo.staff.chiefScout && fo.staff.chiefScout.vacant)) delete S.staff.assist.scout.vacant;
        if (S.staff.assist.fit && !(fo.staff.doctor && fo.staff.doctor.vacant)) delete S.staff.assist.fit.vacant;
      }
      S.staff.market = (fo.staff.market || []).map(function (x) { return Object.assign({}, x); });
      S.staff.marketSeason = fo.staff.marketSeason || S.season;
    }
    return S;
  }

  function staffContract(person, contracts, key) {
    if (person && person.vacant) return { salary: 0, years: 0 };
    var c = contracts && contracts[key] || {};
    return {
      salary: round2(c.salary != null ? c.salary : person.salary),
      years: Math.max(0, Math.round(c.years != null ? c.years : 2))
    };
  }

  root.OfficeLeagueBridge = { build: build, sync: sync, cityKeyFor: cityKeyFor };
})(typeof self !== 'undefined' ? self : this);
