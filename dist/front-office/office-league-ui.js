/* 行政办公室 2K27 外壳 · 联赛内嵌 UI
 * 布局按 2K27 页面资源里的控件层级重排：
 *   左侧固定办公室菜单、顶部状态条、单页工作区。
 * 7 个核心页 + 经营页；经营页在同一工作区渲染经典经营内容（卡片/KPI 栅格）。
 */
(function (root) {
  'use strict';

  var FO = root.FrontOffice;
  var fo = null;
  var ctx = { container: null, S: null, opts: null };
  // 全联盟交易搜索器套用的报价：下次 render 时落到交易页的勾选状态
  var pendingOffer = null;

  /* 时代货币尺度：票价/预算/员工费用都跟着当前工资帽走，历史时代不再显示美元口径的现代数字 */
  function mScale() { return FO.moneyScale ? FO.moneyScale(fo) : 1; }
  function pScale() { return FO.priceScale ? FO.priceScale(fo) : 1; }
  function money2(v) { return Math.round((Number(v) || 0) * 10) / 10; }
  function staffFee() { return Math.max(0.1, money2(3 * mScale())); }
  function ticketBand() {
    var ps = pScale();
    return { min: Math.max(1, Math.round(20 * ps)), max: Math.max(30, Math.round(150 * ps)) };
  }

  var ui = {
    page: 'roster',
    selected: null,
    tradeTeam: 'BOS',
    give: [],
    get: [],
    givePicks: [],
    getPicks: [],
    tradeResult: null,
    fa: null,
    offerSalary: 0,
    offerYears: 1,
    offerBonus: 0,
    offerOption: 'NO_OPTION',
    offerNtc: false,
    contractResult: null,
    city: 'seattle',
    stadium: 'climate',
    relocationResult: null,
    financeTab: 'budget',
    rulesTab: 'active',
    rosterTab: 'list',
    rosterTeam: null,
    rosterPos: 'all',
    rosterSortKey: null,
    rosterSortDir: 0,
    editPlayer: null,
    _editPoints: {},
    _foUser: null,
    _foEra: null
  };

  var PAGES = [
    { id: 'roster', label: '阵容名单', icon: '▤' },
    { id: 'classic', label: '经营', icon: '▦' },
    { id: 'trade', label: '交易', icon: '⇄' },
    { id: 'multi', label: '多队交易', icon: '⇆' },
    { id: 'contracts', label: '合约与我的员工', icon: '✎' },
    { id: 'gm', label: '总经理', icon: '★' },
    { id: 'finance', label: '财务', icon: '▥' },
    { id: 'coach', label: '执教', icon: '◈', view: 'vCoach' },
    { id: 'train', label: '训练', icon: '▲', view: 'vTrain' }
  ];

  var TEAM_COLORS = {
    ATL: '#e03a3e', BOS: '#007a33', BKN: '#ffffff', CHA: '#1d1160', CHI: '#ce1141',
    CLE: '#860038', DAL: '#00538c', DEN: '#0e2240', DET: '#c8102e', GSW: '#1d428a',
    HOU: '#ce1141', IND: '#002d62', LAC: '#c8102e', LAL: '#552583', MEM: '#5d76a9',
    MIA: '#98002e', MIL: '#00471b', MIN: '#0c2340', NOP: '#0c2340', NYK: '#f58426',
    OKC: '#007ac1', ORL: '#0077c0', PHI: '#006bb6', PHX: '#e56020', POR: '#e03a3e',
    SAC: '#5a2d81', SAS: '#c4ced4', TOR: '#ce1141', UTA: '#002b5c', WAS: '#002b5c'
  };

  /* 历史时代的搬迁/改名球队保留当时的配色，避免超音速、子弹、黄蜂等继续用现代队色。 */
  var ERA_TEAM_COLORS = {
    magic1983: { BKN: '#c8102e', LAC: '#c8102e', OKC: '#00653a', SAC: '#5a2d81', WAS: '#c8102e' },
    jordan1991: { BKN: '#c8102e', LAC: '#c8102e', OKC: '#00653a', SAC: '#5a2d81', WAS: '#c8102e' },
    kobe2002: { BKN: '#002b5c', MEM: '#00b2a9', NOP: '#00778b', OKC: '#00653a', WAS: '#002b5c' },
    lebron2012: { NOP: '#00778b', MEM: '#5d76a9' },
    curry2016: { NOP: '#0c2340', MEM: '#5d76a9' }
  };
  var eraKey = 'modern2026';

  /* 2kAuction 的 2010-11 热火页给詹姆斯返回的是骑士时期头像；宁可用姓名缩写，也不显示错误球衣。 */
  var ERA_PHOTO_BLOCK = { lebron2012: { 'LeBron James': 1 } };

  var BUDGET_LABELS = {
    operations: ['运营', '差旅、比赛日与日常开销'],
    training: ['训练', '训练馆、设备与教练支持'],
    medical: ['医疗', '康复、体检与伤病预防'],
    scouting: ['球探', '大学/海外考察与报告'],
    marketing: ['市场', '票务推广、社区与赞助'],
    facilities: ['设施', '球馆维护与后勤']
  };

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(v, digits) {
    var d = digits == null ? 1 : digits;
    return (v >= 0 ? '' : '-') + Math.abs(Number(v) || 0).toFixed(d) + 'M';
  }

  function pct(v) { return (Number(v || 0) * 100).toFixed(0) + '%'; }
  function signed(v, digits) {
    var d = digits == null ? 1 : digits;
    return (v >= 0 ? '+' : '') + Number(v || 0).toFixed(d);
  }

  function initials(name) {
    var s = String(name || '?').trim();
    if (s.indexOf('·') >= 0) return s.split('·').map(function (x) { return x.charAt(0); }).join('').slice(0, 2).toUpperCase();
    if (/[\u4e00-\u9fff]/.test(s)) return s.slice(0, 2);
    var parts = s.split(/\s+/);
    if (parts.length >= 2) return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    return s.slice(0, 2).toUpperCase();
  }

  function teamColor(abbr) {
    var historical = ERA_TEAM_COLORS[eraKey];
    return (historical && historical[abbr]) || TEAM_COLORS[abbr] || '#555f70';
  }
  function teamLogoSrc(abbr) { return (window.TEAM_LOGOS && window.TEAM_LOGOS[abbr]) || assetUrl('assets/teams/' + encodeURIComponent(abbr) + '.svg'); }
  function teamLogoBadge(abbr, cls) {
    return '<span class="' + cls + ' fo27-logo" style="--tc:' + teamColor(abbr) + '">' +
      '<img src="' + teamLogoSrc(abbr) + '" alt="" loading="lazy" onerror="this.remove()">' +
      '<b>' + esc(abbr) + '</b></span>';
  }
  function assetUrl(src) {
    if (!src) return '';
    if (/^assets\//.test(src) && /\/front-office\//.test(location.pathname)) return '../' + src;
    return src;
  }

  function playerPhotoSrc(p) {
    if (!p) return '';
    var key = p.en || p.n || '';
    var blocked = ERA_PHOTO_BLOCK[eraKey] && ERA_PHOTO_BLOCK[eraKey][key];
    if (blocked) return '';
    var eraPhotos = window.ERA_PLAYER_PHOTOS && window.ERA_PLAYER_PHOTOS[eraKey];
    var src = '';
    if (eraKey !== 'modern2026' && eraPhotos && eraPhotos[key]) src = eraPhotos[key];
    else src = (window.PLAYER_PHOTOS && window.PLAYER_PHOTOS[key]) || (eraPhotos && eraPhotos[key]) || '';
    return assetUrl(src);
  }
  function playerPhotoFrame(p) {
    var src = playerPhotoSrc(p);
    var key = String(src || '').replace(/^\.\.\//, '');
    return window.PLAYER_PHOTO_SPRITES && window.PLAYER_PHOTO_SPRITES[key] || null;
  }
  function playerPhotoMarkup(p, cls) {
    var sp = playerPhotoFrame(p);
    if (sp) {
      var left = (-sp.x / sp.sw * 100).toFixed(3) + '%';
      var top = (-sp.y / sp.sh * 100).toFixed(3) + '%';
      var width = (sp.sw / sp.cw * 100).toFixed(3) + '%';
      return '<span class="' + cls + ' sprite-photo" role="img" aria-label="' + esc(p.n || '') + '">' +
        '<img src="' + esc(assetUrl(sp.s)) + '" alt="" style="left:0;top:0;width:' + width + ';height:auto;transform:translate(' + left + ',' + top + ')" loading="lazy" decoding="async"></span>';
    }
    var src = playerPhotoSrc(p);
    return src ? '<img class="' + cls + '" src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' : '';
  }
  function pageMeta(id) {
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i].id === id) return PAGES[i];
    return PAGES[0];
  }

  function selectedPlayer() {
    return ui.selected ? FO.playerByName(fo, ui.selected) : null;
  }

  function userRoster() {
    return FO.rosterOf(fo, fo.userTeam).slice().sort(function (a, b) { return b.o - a.o; });
  }

  function viewRoster() {
    return FO.rosterOf(fo, ui.rosterTeam || fo.userTeam).slice().sort(function (a, b) { return b.o - a.o; });
  }

  function rosterSortValue(p, key) {
    if (key === 'age') return numberOr(p.age, 0);
    if (key === 'rating') return numberOr(p.o, 0);
    if (key === 'pos') {
      var at = ROSTER_POS.indexOf(posKey(p.p));
      return at < 0 ? 99 : at;
    }
    if (key === 'name') return p.n || '';
    return gradeMap(p)[key] || 0;
  }

  function sortRoster(list) {
    if (!ui.rosterSortKey || !ui.rosterSortDir) return list;
    var key = ui.rosterSortKey, dir = ui.rosterSortDir;
    return list.slice().sort(function (a, b) {
      var cmp = key === 'name'
        ? String(a.n || '').localeCompare(String(b.n || ''), 'zh')
        : rosterSortValue(a, key) - rosterSortValue(b, key);
      if (!cmp) cmp = numberOr(b.o, 0) - numberOr(a.o, 0);
      return dir > 0 ? -cmp : cmp;
    });
  }

  function sortHeader(key, label, cls) {
    var active = ui.rosterSortKey === key && ui.rosterSortDir;
    var arrow = active ? (ui.rosterSortDir > 0 ? '▼' : '▲') : '';
    return '<th class="' + (cls || '') + (active ? ' fo27-rz-sort' : '') + '"' +
      ' data-fo27-sort="' + esc(key) + '"' +
      ' aria-sort="' + (active ? (ui.rosterSortDir > 0 ? 'descending' : 'ascending') : 'none') + '"' +
      ' title="点击排序：降序 → 升序 → 复原">' + esc(label) +
      (active ? ' <i>' + arrow + '</i>' : '') + '</th>';
  }

  function cycleRosterSort(key) {
    if (ui.rosterSortKey !== key) {
      ui.rosterSortKey = key;
      ui.rosterSortDir = 1;
    } else if (ui.rosterSortDir > 0) {
      ui.rosterSortDir = -1;
    } else {
      ui.rosterSortKey = null;
      ui.rosterSortDir = 0;
    }
    render(ctx.container, ctx.S, ctx.opts);
  }

  function filterRoster(list) {
    var key = ui.rosterPos || 'all';
    if (key === 'all') return list;
    return list.filter(function (p) { return posKey(p.p) === key; });
  }

  function posFilterLabel(key) {
    return key === 'all' ? '所有位置' : (POS_CN[key] || '所有位置');
  }

  function otherTeams() {
    return fo.teams.filter(function (t) { return t.abbr !== fo.userTeam; });
  }

  function teamRecord(abbr) {
    var t = null;
    for (var i = 0; i < fo.teams.length; i++) if (fo.teams[i].abbr === abbr) t = fo.teams[i];
    if (!t) return '—';
    return t.wins + '-' + t.losses;
  }

  function teamName(abbr) {
    var t = null;
    for (var i = 0; i < fo.teams.length; i++) if (fo.teams[i].abbr === abbr) t = fo.teams[i];
    return t ? (t.city + t.name) : abbr;
  }

  function teamOptions(selected, excludeUser) {
    return fo.teams.filter(function (t) { return !excludeUser || t.abbr !== fo.userTeam; }).map(function (t) {
      return '<option value="' + esc(t.abbr) + '"' + (t.abbr === selected ? ' selected' : '') + '>' +
        esc(t.city + t.name) + ' · ' + esc(t.abbr) + '</option>';
    }).join('');
  }

  function cityOptions(selected) {
    return FO.CITIES.map(function (c) {
      return '<option value="' + esc(c.key) + '"' + (c.key === selected ? ' selected' : '') + '>' +
        esc(c.name) + ' · 市场 ' + c.market.toFixed(1) + '</option>';
    }).join('');
  }

  function stadiumOptions(selected) {
    return FO.STADIUMS.map(function (s) {
      return '<option value="' + esc(s.key) + '"' + (s.key === selected ? ' selected' : '') + '>' +
        esc(s.name) + ' · ' + s.capacity.toLocaleString() + ' 人</option>';
    }).join('');
  }

  function bar(value, max, cls) {
    var p = Math.max(0, Math.min(100, (Number(value) / (max || 100)) * 100));
    return '<div class="fo27-meter ' + (cls || '') + '"><i style="width:' + p.toFixed(1) + '%"></i></div>';
  }

  function pageHead(title, sub, actions) {
    return '<div class="mod-head"><div><h2>' + esc(title) + '</h2><p>' + sub + '</p></div>' +
      '<div class="fo27-actions">' + (actions || '') + '</div></div>';
  }

  function metric(k, v, cls) {
    return '<div class="fo27-metric"><span>' + esc(k) + '</span><b class="' + (cls || '') + '">' + v + '</b></div>';
  }

  function chip(text, cls) { return '<span class="fo27-chip ' + (cls || '') + '">' + esc(text) + '</span>'; }

  function defChip(p) {
    var v = Number(p && p.a && (p.a.pdf != null ? p.a.pdf : p.a.pfd));
    if (!isFinite(v) || !v) return '<span class="fo27-sub">—</span>';
    var grade = v >= 85 ? 'A' : v >= 78 ? 'B+' : v >= 72 ? 'B' : v >= 65 ? 'C+' : 'C';
    var cls = v >= 78 ? 'green' : v >= 65 ? '' : 'red';
    return '<span class="fo27-chip ' + cls + '" title="外线防守 ' + v + '">' + grade + '</span>';
  }

  /* ---------- 2K27 阵容页：十项能力与评级 ---------- */

  var POS_CN = { PG: '控卫', SG: '分卫', SF: '小前', PF: '大前', C: '中锋' };
  var ROSTER_POS = ['all', 'PG', 'SG', 'SF', 'PF', 'C'];

  var GRADE_DEFS = [
    { key: 'inside', label: '内线', keys: ['lay', 'dnk', 'csh', 'ofc', 'phk', 'pfd'], weights: [.30, .25, .15, .10, .10, .10] },
    { key: 'mid', label: '中投', keys: ['mid', 'siq', 'pfd'], weights: [.75, .15, .10] },
    { key: 'three', label: '三分', keys: ['tp', 'sdk', 'ft'], weights: [.80, .12, .08] },
    { key: 'intDef', label: '内线防守', keys: ['idf', 'blk', 'drb', 'str'], weights: [.45, .30, .15, .10] },
    { key: 'perDef', label: '外线防守', keys: ['pdf', 'ppr', 'stl', 'agi'], weights: [.45, .25, .20, .10] },
    { key: 'play', label: '组织', keys: ['pas', 'bhd', 'pvs', 'piq'], weights: [.35, .25, .25, .15] },
    { key: 'reb', label: '篮板', keys: ['orb', 'drb', 'str'], weights: [.45, .45, .10] },
    { key: 'ath', label: '运动能力', keys: ['spd', 'agi', 'vrt', 'hst', 'sta'], weights: [.25, .20, .20, .20, .15] },
    { key: 'iq', label: '智商', keys: ['hiq', 'piq', 'pvs', 'dfc'], weights: [.35, .25, .25, .15] },
    { key: 'pot', label: '潜力', keys: [], weights: [] }
  ];

  var ATTR_LABELS = {
    tp: '三分', mid: '中投', csh: '近投', ft: '罚球', ofc: '进攻稳定性', siq: '投篮智商',
    lay: '上篮', dnk: '扣篮', sdk: '投篮稳定性', phk: '勾手', pfd: '背身进攻', pct: '投篮覆盖',
    drf: '防守篮板', hnd: '持球', spd: '速度', str: '力量', agi: '敏捷', vrt: '弹跳',
    hst: '体力', sta: '耐力', dur: '耐久', bhd: '控球', swb: '变向', pas: '传球',
    pvs: '传球视野', piq: '传球智商', blk: '盖帽', stl: '抢断', ppr: '防守干扰',
    idf: '内线防守', pdf: '外线防守', dfc: '防守稳定性', hiq: '篮球智商',
    drb: '后场篮板', orb: '前场篮板', int: '无形资产'
  };

  var ATTR_GROUPS = [
    { label: '投篮', keys: ['tp', 'mid', 'csh', 'ft', 'siq', 'lay', 'dnk', 'phk', 'pfd', 'sdk'] },
    { label: '组织', keys: ['bhd', 'hnd', 'swb', 'pas', 'pvs', 'piq'] },
    { label: '防守', keys: ['idf', 'pdf', 'ppr', 'stl', 'blk', 'dfc', 'hiq'] },
    { label: '身体', keys: ['spd', 'str', 'agi', 'vrt', 'hst', 'sta', 'dur'] },
    { label: '其他', keys: ['ofc', 'pct', 'drf', 'drb', 'orb', 'int'] }
  ];

  function numberOr(v, d) {
    var n = Number(v);
    return isFinite(n) ? n : (d == null ? 0 : d);
  }

  function clampNum(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function attrValue(p, key) {
    return numberOr(p && p.a && p.a[key], 0);
  }

  function avgAttr(p, keys, weights) {
    var sum = 0, weight = 0;
    for (var i = 0; i < keys.length; i++) {
      var v = Number(p && p.a && p.a[keys[i]]);
      if (!isFinite(v)) continue;
      var w = weights && weights[i] != null ? weights[i] : 1;
      sum += v * w;
      weight += w;
    }
    return weight ? Math.round(sum / weight) : 0;
  }

  function gradeMap(p) {
    var out = {};
    GRADE_DEFS.forEach(function (d) {
      out[d.key] = d.key === 'pot'
        ? Math.round(numberOr(p && p.pot, numberOr(p && p.o, 0)))
        : avgAttr(p, d.keys, d.weights);
    });
    return out;
  }

  function tenGrades(p) {
    var g = gradeMap(p);
    return GRADE_DEFS.map(function (d) {
      return { key: d.key, label: d.label, v: g[d.key] };
    });
  }

  function gradeFor(v) {
    v = numberOr(v, 0);
    if (v >= 95) return 'A+';
    if (v >= 90) return 'A';
    if (v >= 85) return 'A-';
    if (v >= 80) return 'B+';
    if (v >= 75) return 'B';
    if (v >= 70) return 'B-';
    if (v >= 65) return 'C+';
    if (v >= 60) return 'C';
    if (v >= 55) return 'C-';
    if (v >= 50) return 'D+';
    if (v >= 45) return 'D';
    return 'D-';
  }

  function gradeClass(v) {
    v = numberOr(v, 0);
    return v >= 85 ? 'a' : v >= 75 ? 'b' : v >= 65 ? 'c' : 'd';
  }

  function positionCodes(pos) {
    var s = String(pos || '').toUpperCase().replace(/[^A-Z]/g, '');
    var out = [];
    for (var i = 0; i < s.length;) {
      var two = s.slice(i, i + 2);
      if (POS_CN[two]) { out.push(two); i += 2; continue; }
      var one = s.charAt(i);
      if (POS_CN[one]) { out.push(one); i += 1; continue; }
      i += 1;
    }
    return out;
  }

  function posCn(pos) {
    var codes = positionCodes(pos);
    return codes.length ? codes.map(function (c) { return POS_CN[c]; }).join('/') : '锋线';
  }

  function posText(p) {
    var pz = p && String(p.pz || '').trim();
    return pz || posCn(p && p.p);
  }

  function posKey(pos) {
    return positionCodes(pos)[0] || 'SF';
  }

  function playerHeightInches(p) {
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

  function heightText(p) {
    var inch = playerHeightInches(p);
    return inch ? Math.round(inch * 2.54) + 'cm' : '—';
  }

  function isBigPlayer(p) {
    var key = posKey(p && p.p);
    return key === 'C' || key === 'PF' || playerHeightInches(p) >= 82;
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
    var tp = attrValue(p, 'tp');
    return tp ? clampNum(Math.round((tp - 40) * 1.6), 5, 99) : 50;
  }

  function midTendency(p) {
    var d = dnaValue(p, 'mid');
    if (d != null) return d;
    return clampNum(attrValue(p, 'mid'), 5, 99);
  }

  function passTendency(p) {
    var d = dnaValue(p, 'pass');
    if (d != null) return d;
    return clampNum(attrValue(p, 'pas'), 5, 99);
  }

  function isThreePointThreat(p) {
    if (isBigPlayer(p)) return false;
    var tp = attrValue(p, 'tp'), tend = threeTendency(p);
    return (tp >= 84 && tend >= 65) || (tp >= 80 && tend >= 78);
  }

  function isStretchBig(p) {
    if (!isBigPlayer(p)) return false;
    var arch = String(p && p.arch || '').toLowerCase();
    if (arch === 'stretch') return true;
    var d = dnaValue(p, 'three');
    return d != null && d >= 60 && attrValue(p, 'tp') >= 80;
  }

  function topGradeLabels(p) {
    var big = isBigPlayer(p), lowThree = threeTendency(p) < 60;
    return tenGrades(p).filter(function (x) {
      if (x.key === 'pot') return false;
      if (big && lowThree && x.key === 'three') return false;
      return true;
    }).sort(function (a, b) { return b.v - a.v; }).slice(0, 3)
      .map(function (x) { return x.label; });
  }

  // 评价先锁定位置/身高，再看三分倾向（DNA）与细分项；
  // 不再用被罚球、投篮稳定性拉高的十项“三分”直接给内线贴射手标签。
  function playerArchetype(p) {
    var g = gradeMap(p);
    var big = isBigPlayer(p);
    var arch = String(p && p.arch || '').toLowerCase();
    if (big) {
      if (isStretchBig(p)) return '空间内线';
      if ((arch === 'rim' || g.intDef >= 84) && g.reb >= 80) return '护框型内线';
      if (g.inside >= 84 && g.reb >= 78) return '内线终结者';
      if (g.reb >= 84) return '篮板核心';
      if (g.intDef >= 82) return '护框型内线';
      if (g.inside >= 82) return '内线终结者';
      if (g.ath >= 84) return '运动型内线';
      if (g.iq >= 84) return '高球商内线';
      return '内线轮换';
    }
    if (isThreePointThreat(p) && g.perDef >= 80) return '攻防俱佳型神射手';
    if (isThreePointThreat(p)) return '神射手';
    if (g.play >= 84 && (passTendency(p) >= 65 || attrValue(p, 'pas') >= 85)) return '组织核心';
    if (g.perDef >= 84) return '外线防守大闸';
    if (g.inside >= 84 && g.ath >= 84) return '运动型锋线';
    if (g.ath >= 84) return '运动型锋线';
    if (g.iq >= 84) return '高球商轮换';
    return '全能轮换';
  }

  function fatigueText(p) {
    var h = numberOr(p && p.health, 94);
    return h >= 90 ? '活力十足' : h >= 80 ? '状态良好' : h >= 65 ? '略有疲劳' : '疲惫';
  }

  function moodText(p) {
    var m = numberOr(p && p.morale, 58);
    return m >= 65 ? '积极' : m >= 50 ? '平淡' : '低落';
  }

  function contractText(p) {
    var c = p && p.contract;
    if (!c) return '—';
    var years = numberOr(c.years, 0);
    return (years > 0 ? years + '年' : '到期') + ' | $' + numberOr(c.salary, 0).toFixed(2) + 'M';
  }

  function potentialRangeText(p) {
    if (!p) return '—';
    var pot = Math.round(numberOr(p.pot, numberOr(p.o, 0)));
    if (p.potMin == null || p.potMax == null) return String(pot);
    return pot + '（' + Math.round(p.potMin) + '–' + Math.round(p.potMax) + '）';
  }

  function peakRangeText(p) {
    if (!p) return '—';
    var peak = Math.round(numberOr(p.peakAge, 0));
    if (!peak) return '—';
    if (p.peakMin == null || p.peakMax == null) return peak + ' 岁';
    return peak + ' 岁（' + Math.round(p.peakMin) + '–' + Math.round(p.peakMax) + '）';
  }

  function contractTypeCn(type) {
    var map = { max: '顶薪', veteran: '老将', min: '底薪', rookie: '新秀', freeAgent: '自由球员', extension: '提前续约' };
    return map[type] || type || '合同';
  }

  function contractOptionCn(type) {
    return {
      NO_OPTION: '无',
      PLAYER_OPTION: '球员选项',
      TEAM_OPTION: '球队选项',
      TEAM_OPTION_2: '球队选项 2'
    }[type] || (type ? type : '无');
  }

  function trendOf(p) {
    var h = (p && p.growthHistory) || [];
    if (!h.length) return '';
    var d = numberOr(h[h.length - 1].delta, 0);
    if (!d) return '';
    return '<em class="' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '▲' : '▼') + Math.abs(d).toFixed(0) + '</em>';
  }

  function gradeCells(p) {
    return tenGrades(p).map(function (x) {
      return '<td class="fo27-rz-grade ' + gradeClass(x.v) + '" title="' + esc(x.label + ' ' + x.v) + '">' + gradeFor(x.v) + '</td>';
    }).join('');
  }

  function tendencyValue(p, key) {
    var g = gradeMap(p);
    if (key === 'usage') {
      var usage = dnaValue(p, 'usage');
      return usage != null ? Math.round(usage) : clampNum(Math.round((numberOr(p.o, 60) - 60) * 2.2 + 25), 0, 99);
    }
    if (key === 'three') return Math.round(threeTendency(p));
    if (key === 'rim') {
      var rim = dnaValue(p, 'rim');
      return rim != null ? Math.round(rim) : g.inside;
    }
    if (key === 'mid') return Math.round(midTendency(p));
    if (key === 'pass') return Math.round(passTendency(p));
    if (key === 'reb') {
      var reb = dnaValue(p, 'reb');
      return reb != null ? Math.round(reb) : g.reb;
    }
    if (key === 'def') {
      var def = dnaValue(p, 'def');
      return def != null ? Math.round(def) : Math.round((g.intDef + g.perDef) / 2);
    }
    return 0;
  }

  var TENDENCY_DEFS = [
    { key: 'usage', label: '使用率' },
    { key: 'three', label: '三分' },
    { key: 'rim', label: '篮下' },
    { key: 'mid', label: '中距离' },
    { key: 'pass', label: '传球' },
    { key: 'reb', label: '篮板' },
    { key: 'def', label: '防守' }
  ];

  function tendencyList(p) {
    return TENDENCY_DEFS.map(function (d) {
      return { label: d.label, key: d.key, v: tendencyValue(p, d.key) };
    });
  }

  function legacyBadgeList(p) {
    var g = gradeMap(p), out = [], big = isBigPlayer(p);
    function add(name, desc, cls) { out.push({ name: name, desc: desc, cls: cls || '' }); }
    if (!big && isThreePointThreat(p)) add('神射手', '三分 ' + gradeFor(attrValue(p, 'tp')), 'gold');
    if (!big && attrValue(p, 'mid') >= 82 && midTendency(p) >= 60) add('中距离专家', '中投 ' + gradeFor(attrValue(p, 'mid')), 'gold');
    if (!big && g.play >= 78 && (passTendency(p) >= 65 || attrValue(p, 'pas') >= 85)) add('组织核心', '组织 ' + gradeFor(g.play), 'gold');
    if (big && g.inside >= 82) add('内线终结者', '内线 ' + gradeFor(g.inside), 'gold');
    if (big && isStretchBig(p)) add('空间内线', '三分 ' + gradeFor(attrValue(p, 'tp')), 'gold');
    if (g.reb >= 78 && (big || g.reb >= 85)) add('篮板手', '篮板 ' + gradeFor(g.reb), '');
    if (!big && g.perDef >= 75) add('外线大闸', '外线防守 ' + gradeFor(g.perDef), 'green');
    if (big && g.intDef >= 78) add('护框者', '内线防守 ' + gradeFor(g.intDef), 'green');
    if (g.ath >= 78) add('运动天赋', '运动能力 ' + gradeFor(g.ath), '');
    if (g.iq >= 78) add('高球商', '智商 ' + gradeFor(g.iq), '');
    if (g.pot >= 85 && numberOr(p.age, 99) <= 25) add('潜力新星', '潜力 ' + gradeFor(g.pot), 'green');
    if (!out.length) add('轮换拼图', '综合 ' + gradeFor(p.o), '');
    return out;
  }

  function badgeList(p) {
    var B = root.NBABadges;
    if (!B || !B.resolve) return legacyBadgeList(p);
    // league.js 的特训加成保存在 S.training.dev，bridge 以 badgeA 传入有效属性；
    // 只给徽章推导使用，不改球员原始 a，避免和比赛/成长页重复写回。
    var subject = p;
    if (p && p.badgeA) {
      subject = {};
      Object.keys(p).forEach(function (k) { subject[k] = p[k]; });
      subject.a = p.badgeA;
    }
    var list = B.resolve(subject);
    if (!list.length) return legacyBadgeList(p);
    return list.map(function (b) {
      var m = B.meta(b.id), lm = B.levelMeta(b.level);
      return {
        id: b.id,
        level: b.level,
        origin: b.origin,
        name: m.cn,
        desc: (b.origin === 'data' ? '原始' : '按细项推导') + ' · ' + lm.cn + ' · ' + m.desc,
        cls: lm.level >= 4 ? 'hof' : lm.level === 3 ? 'gold' : lm.level === 2 ? 'silver' : 'bronze'
      };
    });
  }

  function attributeGroups(p) {
    return ATTR_GROUPS.map(function (g) {
      return {
        label: g.label,
        rows: g.keys.map(function (k) {
          return { label: ATTR_LABELS[k] || k, value: attrValue(p, k) };
        })
      };
    });
  }

  /* ============================== 球员修改页 ============================== */

  function heightCm(p) {
    var inch = playerHeightInches(p);
    return inch ? Math.round(inch * 2.54) : 0;
  }

  function weightOf(p) {
    var raw = Number(p && p.wt);
    if (isFinite(raw) && raw > 0) return Math.round(raw);
    var cm = heightCm(p) || 198;
    var pos = posKey(p && p.p);
    var base = 82 + (cm - 190) * 0.75 + (pos === 'C' ? 12 : pos === 'PF' ? 6 : pos === 'SF' ? 3 : pos === 'SG' ? 0 : -2);
    return clampNum(Math.round(base), 50, 180);
  }

  function editPointsStore() {
    if (ctx.S) {
      ctx.S.office = ctx.S.office || {};
      ctx.S.office.playerEditPoints = ctx.S.office.playerEditPoints || {};
      return ctx.S.office.playerEditPoints;
    }
    ui._editPoints = ui._editPoints || {};
    return ui._editPoints;
  }

  function editPointsFor(p) {
    return Math.max(0, Math.round(numberOr(editPointsStore()[p.n], 0)));
  }

  function grantEditPoints(p, amount) {
    var store = editPointsStore();
    store[p.n] = editPointsFor(p) + Math.max(0, Math.round(numberOr(amount, 0)));
  }

  function spendEditPoint(p) {
    var points = editPointsFor(p);
    if (points <= 0) return false;
    editPointsStore()[p.n] = points - 1;
    return true;
  }

  function copyPlain(o) {
    var out = {};
    if (!o || typeof o !== 'object') return out;
    Object.keys(o).forEach(function (k) { out[k] = o[k]; });
    return out;
  }

  function playerEditPatch(p) {
    var patch = {
      a: copyPlain(p.a),
      dna: copyPlain(p.dna),
      h: p.h,
      wt: weightOf(p),
      age: numberOr(p.age, 0),
      o: numberOr(p.o, 0)
    };
    if (Array.isArray(p.badges)) {
      patch.badges = p.badges.map(function (b) {
        return { id: b && b.id, level: numberOr(b && b.level, 1) };
      });
    }
    return patch;
  }

  function persistPlayer(p) {
    if (ctx.opts && ctx.opts.onPlayerEdit) ctx.opts.onPlayerEdit(p, playerEditPatch(p));
  }

  function persistPoints(p) {
    if (ctx.opts && ctx.opts.onPlayerEdit) ctx.opts.onPlayerEdit(p, { pointsOnly: true });
  }

  function editingPlayer() {
    return ui.editPlayer ? FO.playerByName(fo, ui.editPlayer) : null;
  }

  function refreshEditor() {
    var y = window.scrollY || 0;
    render(ctx.container, ctx.S, ctx.opts);
    if (y) window.scrollTo(0, y);
  }

  function attrEditValue(p, key) {
    var v = Number(p && p.a && p.a[key]);
    return isFinite(v) ? v : 25;
  }

  function attrOverall(p) {
    var pos = posKey(p && p.p);
    var guard = pos === 'PG' || pos === 'SG';
    var big = pos === 'PF' || pos === 'C';
    var keys = guard ? ['bhd', 'swb', 'spd', 'tp', 'mid', 'pas', 'pvs', 'stl', 'piq']
      : big ? ['lay', 'dnk', 'str', 'blk', 'idf', 'drb', 'orb', 'pfd', 'ofc']
        : ['lay', 'dnk', 'tp', 'mid', 'idf', 'pdf', 'spd', 'str', 'piq'];
    var sum = 0;
    keys.forEach(function (k) { sum += attrEditValue(p, k); });
    return sum / keys.length;
  }

  function weightedOvrStep(p, key, delta) {
    // 优先用引擎的加权总评模型（league.js 的 ratingDeltaOfChanges），
    // 让修改球员与训练/成长共用同一套总评变化；不可用时退回位置平均。
    var LG = root.NBALeague;
    if (LG && typeof LG.ratingDeltaOfChanges === 'function' && typeof LG.ratingWeights === 'function') {
      try {
        var changes = {};
        changes[key] = { delta: delta };
        var r = LG.ratingDeltaOfChanges(p, changes, numberOr(p.o, 70), LG.ratingWeights(p));
        if (r && isFinite(r.score)) return r.score;
      } catch (e) { /* 回退到位置平均 */ }
    }
    return null;
  }

  function editAttribute(key) {
    var p = editingPlayer();
    if (!p) return;
    var old = attrEditValue(p, key);
    if (old >= 99 || !spendEditPoint(p)) return;
    var before = attrOverall(p);
    var step = weightedOvrStep(p, key, 1);
    p.a = p.a || {};
    p.a[key] = Math.min(99, old + 1);
    var after = attrOverall(p);
    if (step == null || !isFinite(step)) step = after - before;
    p.o = Math.round(clampNum(numberOr(p.o, after) + step, 25, 99) * 10) / 10;
    if (p.badgeA && isFinite(Number(p.badgeA[key]))) {
      p.badgeA[key] = clampNum(numberOr(p.badgeA[key], 0) + 1, 25, 99);
    }
    persistPlayer(p);
    refreshEditor();
  }

  function editTendency(key) {
    var p = editingPlayer();
    if (!p) return;
    var old = tendencyValue(p, key);
    if (old >= 99 || !spendEditPoint(p)) return;
    p.dna = p.dna || {};
    p.dna[key] = Math.min(99, old + 1);
    persistPlayer(p);
    refreshEditor();
  }

  function materializeBadges(p) {
    if (Array.isArray(p.badges) && p.badges.length) return true;
    var current = badgeList(p).filter(function (b) { return b && b.id; });
    if (!current.length) return false;
    p.badges = current.map(function (b) {
      return { id: b.id, level: clampNum(Math.round(numberOr(b.level, 1)), 1, 4) };
    });
    return true;
  }

  function editBadge(id) {
    var p = editingPlayer();
    if (!p || !id) return;
    var current = badgeList(p).filter(function (b) { return b && b.id === id; })[0];
    if (!current || numberOr(current.level, 1) >= 4 || !spendEditPoint(p)) return;
    if (!materializeBadges(p)) return;
    var badge = p.badges.filter(function (b) { return b && b.id === id; })[0];
    if (!badge) return;
    badge.level = clampNum(Math.round(numberOr(badge.level, 1)) + 1, 1, 4);
    persistPlayer(p);
    refreshEditor();
  }

  function editBody(field, dir) {
    var p = editingPlayer();
    if (!p) return;
    var step = dir < 0 ? -1 : 1;
    if (field === 'height') {
      var cm = heightCm(p) || 198;
      p.h = clampNum(cm + step, 120, 250) / 2.54;
    } else if (field === 'weight') {
      p.wt = clampNum(weightOf(p) + step, 30, 200);
    } else if (field === 'age') {
      p.age = clampNum(Math.round(numberOr(p.age, 25)) + step, 1, 99);
    } else {
      return;
    }
    persistPlayer(p);
    refreshEditor();
  }

  function editAttributePanel(p) {
    var points = editPointsFor(p);
    var groups = ATTR_GROUPS.map(function (g) {
      var rows = g.keys.map(function (k) {
        var v = attrEditValue(p, k);
        var disabled = points <= 0 || v >= 99;
        return '<div class="fo27-edit-row">' +
          '<span>' + esc(ATTR_LABELS[k] || k) + '</span>' +
          '<b class="' + (v >= 85 ? 'hi' : v < 60 ? 'lo' : '') + '">' + v + '</b>' +
          '<button type="button" class="fo27-edit-plus" data-fo27-edit-attr="' + esc(k) + '"' +
            (disabled ? ' disabled' : '') + ' aria-label="' + esc((ATTR_LABELS[k] || k) + ' +1') + '">+1</button>' +
        '</div>';
      }).join('');
      return '<div class="fo27-edit-group"><h4>' + esc(g.label) + '<span>' + g.keys.length + ' 项</span></h4>' +
        '<div class="fo27-edit-rows">' + rows + '</div></div>';
    }).join('');
    return '<section class="fo27-edit-panel wide">' +
      '<div class="fo27-edit-panel-h"><b>属性</b><span>36 项 · 每 +1 消耗 1 点</span></div>' +
      '<div class="fo27-edit-attrs">' + groups + '</div>' +
    '</section>';
  }

  function editTendencyPanel(p) {
    var points = editPointsFor(p);
    var rows = TENDENCY_DEFS.map(function (d) {
      var v = tendencyValue(p, d.key);
      var disabled = points <= 0 || v >= 99;
      return '<div class="fo27-edit-row">' +
        '<span>' + esc(d.label) + '</span>' +
        '<b>' + v + '</b>' +
        '<button type="button" class="fo27-edit-plus" data-fo27-edit-tendency="' + esc(d.key) + '"' +
          (disabled ? ' disabled' : '') + ' aria-label="' + esc(d.label + ' +1') + '">+1</button>' +
      '</div>';
    }).join('');
    return '<section class="fo27-edit-panel">' +
      '<div class="fo27-edit-panel-h"><b>倾向</b><span>每 +1 消耗 1 点</span></div>' +
      '<div class="fo27-edit-rows">' + rows + '</div>' +
    '</section>';
  }

  function editBodyPanel(p) {
    var stats = [
      { key: 'height', label: '身高', value: heightText(p) },
      { key: 'weight', label: '体重', value: weightOf(p) + 'kg' },
      { key: 'age', label: '年龄', value: Math.round(numberOr(p.age, 0)) + ' 岁' }
    ];
    var rows = stats.map(function (s) {
      return '<div class="fo27-edit-stat">' +
        '<div class="fo27-edit-stat-h"><span>' + esc(s.label) + '</span><b>' + esc(s.value) + '</b></div>' +
        '<div class="fo27-edit-stepper">' +
          '<button type="button" data-fo27-edit-body="' + s.key + '" data-dir="-1" aria-label="' + esc(s.label + ' -1') + '">−</button>' +
          '<button type="button" data-fo27-edit-body="' + s.key + '" data-dir="1" aria-label="' + esc(s.label + ' +1') + '">+</button>' +
        '</div>' +
      '</div>';
    }).join('');
    return '<section class="fo27-edit-panel">' +
      '<div class="fo27-edit-panel-h"><b>身体</b><span>不消耗点数</span></div>' +
      '<div class="fo27-edit-bodygrid">' + rows + '</div>' +
    '</section>';
  }

  function editBadgePanel(p) {
    var badges = badgeList(p);
    var points = editPointsFor(p);
    var levelNames = ['未装备', '铜', '银', '金', '名人堂'];
    var rows = badges.length ? badges.map(function (b) {
      var level = clampNum(Math.round(numberOr(b.level, 1)), 1, 4);
      var disabled = points <= 0 || level >= 4 || !b.id;
      return '<div class="fo27-edit-badge">' +
        '<div class="fo27-edit-badge-copy"><b>' + esc(b.name || b.id || '徽章') + '</b>' +
          '<span>' + esc(b.desc || '') + '</span></div>' +
        '<em class="fo27-edit-blvl ' + esc(b.cls || '') + '">' + esc(levelNames[level] || ('Lv ' + level)) + '</em>' +
        (b.id ? '<button type="button" class="fo27-edit-plus" data-fo27-edit-badge="' + esc(b.id) + '"' +
          (disabled ? ' disabled' : '') + ' aria-label="' + esc((b.name || b.id) + ' 升一级') + '">+1</button>' : '') +
      '</div>';
    }).join('') : '<div class="fo27-edit-empty">该球员暂无徽章。</div>';
    return '<section class="fo27-edit-panel wide">' +
      '<div class="fo27-edit-panel-h"><b>徽章</b><span>每次升级消耗 1 点 · 最高名人堂</span></div>' +
      '<div class="fo27-edit-badges">' + rows + '</div>' +
      '<div class="fo27-edit-note">徽章当前由属性细项推导；第一次升级会把当前徽章固化为该球员的显式徽章列表，之后按列表显示和生效。</div>' +
    '</section>';
  }

  function playerEditPage() {
    var p = editingPlayer();
    if (!p) {
      ui.editPlayer = null;
      return pageRoster();
    }
    var points = editPointsFor(p);
    var photo = playerPhotoSrc(p);
    var badges = badgeList(p);
    var abbr = ui.rosterTeam || fo.userTeam;
    return '<div class="fo27-edit">' +
      '<div class="fo27-edit-head">' +
        '<button type="button" class="fo27-edit-back" data-fo27-act="close-editor">← 返回阵容</button>' +
        '<div class="fo27-edit-title"><b>修改球员</b><span>属性 / 倾向 / 徽章 / 身高 / 体重 / 年龄</span></div>' +
        '<div class="fo27-edit-points' + (points <= 0 ? ' off' : '') + '">' +
          '<span>可用点数</span><b>' + points + '</b><small>每次点击“修改球员”+10</small>' +
        '</div>' +
      '</div>' +
      '<div class="fo27-edit-hero">' +
        '<div class="fo27-edit-photo">' + teamLogoBadge(abbr, 'fo27-edit-crest') +
          '<div class="fo27-edit-avatar"><span class="fo27-edit-initials">' + esc(initials(p.n)) + '</span>' +
            (photo ? playerPhotoMarkup(p, 'fo27-edit-photo-img') : '') +
          '</div>' +
        '</div>' +
        '<div class="fo27-edit-info">' +
          '<div class="fo27-edit-kicker">' + esc(posText(p)) + ' · ' + Math.round(numberOr(p.age, 0)) + ' 岁 · ' + esc(heightText(p)) + ' · ' + weightOf(p) + 'kg</div>' +
          '<h2>' + esc(p.n) + '</h2>' +
          '<div class="fo27-edit-meta"><span>' + esc(contractText(p)) + '</span><span>徽章 ' + badges.length + '</span><span>位置 ' + esc(posText(p)) + '</span></div>' +
        '</div>' +
        '<div class="fo27-edit-ovr"><b>' + Math.round(numberOr(p.o, 0)) + '</b><span>总评</span></div>' +
      '</div>' +
      '<div class="fo27-edit-rule">属性、倾向每点 +1；徽章每次升 1 级；身高、体重、年龄不消耗点数。修改会立即写入当前联盟存档。</div>' +
      '<div class="fo27-edit-grid">' +
        editAttributePanel(p) +
        editTendencyPanel(p) +
        editBodyPanel(p) +
        editBadgePanel(p) +
      '</div>' +
    '</div>';
  }

  /* ============================== 外壳 ============================== */

  // 把赛季编号（1、2、3…）换算成真实年份区间（如 2026-27）；引擎不可用时退回 S 编号。
  function seasonTag(seasonNum) {
    var E = root.NBALeague;
    if (ctx.S && E && typeof E.yearLabelFor === 'function') {
      try { return E.yearLabelFor(ctx.S, seasonNum); } catch (e) { /* 回退 */ }
    }
    return 'S' + seasonNum;
  }

  function render(container, S, opts) {
    ctx = { container: container, S: S, opts: opts || ctx.opts || {} };
    fo = ctx.opts.fo || (root.OfficeLeagueBridge && root.OfficeLeagueBridge.build(S));
    if (!fo) throw new Error('OfficeLeagueUI.render 需要 S 或 opts.fo');
    eraKey = fo.era || (S && S.era) || 'modern2026';
    if (ui._foUser !== fo.userTeam || ui._foEra !== eraKey) {
      ui.rosterTeam = null;
      ui.selected = null;
      ui._foUser = fo.userTeam;
      ui._foEra = eraKey;
    }
    if (ctx.opts.rosterOnly) ui.page = 'roster';
    if (pendingOffer) {
      ui.page = 'trade';
      if (pendingOffer.team) ui.tradeTeam = pendingOffer.team;
      ui.give = (pendingOffer.give || []).slice();
      ui.get = (pendingOffer.get || []).slice();
      ui.givePicks = (pendingOffer.givePicks || []).map(function (p) { return typeof p === 'string' ? p : pickKey(p); });
      ui.getPicks = (pendingOffer.getPicks || []).map(function (p) { return typeof p === 'string' ? p : pickKey(p); });
      ui.tradeResult = null;
      pendingOffer = null;
    }
    if (ctx.opts.initialPage) {
      ui.page = ctx.opts.initialPage;
      delete ctx.opts.initialPage;
    }
    if (!PAGES.some(function (p) { return p.id === ui.page; })) ui.page = 'roster';
    var prevPage = ui._lastRenderPage;
    var prevWinY = window.scrollY || 0;
    var prevBoxY = container.scrollTop || 0;
    const shellFrag = document.createRange().createContextualFragment(shell());
    container.replaceChildren(shellFrag);
    bind(container);
    // 同一页签内的按钮/编辑操作只重绘内容，不应把页面拽回顶部；
    // 真正切换页签时才回到顶部。
    if (prevPage && prevPage === ui.page) {
      requestAnimationFrame(function () {
        try { window.scrollTo(0, prevWinY); } catch (e) { /* ignore */ }
        try { container.scrollTop = prevBoxY; } catch (e2) { /* ignore */ }
      });
    } else if (prevPage && prevPage !== ui.page) {
      requestAnimationFrame(function () {
        try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
      });
    }
    ui._lastRenderPage = ui.page;
    if (ui.page === 'classic' && ctx.opts.mountClassic) {
      var classicHost = container.querySelector('[data-fo27-classic]');
      if (classicHost) ctx.opts.mountClassic(classicHost);
    }
    if (ui.page === 'multi' && ctx.opts.mountMultiTrade) {
      var multiHost = container.querySelector('[data-fo27-multi]');
      if (multiHost) ctx.opts.mountMultiTrade(multiHost);
    }
  }

  function shell() {
    if (ctx.opts && ctx.opts.rosterOnly) {
      return '<div class="fo27-app fo27-app-embed"><main class="fo27-main">' +
        '<div class="fo27-page fo27-page-embed">' + renderPage() + '</div>' +
        '</main></div>';
    }
    return '<div class="fo27-app">' + renderSide() + '<main class="fo27-main">' +
      renderTop() + '<div class="fo27-page">' + renderPage() + '</div></main></div>';
  }

  function renderSide() {
    var cap = FO.capSheet(fo);
    var ev = FO.ownerEvaluation(fo);
    var t = fo.teams.filter(function (x) { return x.abbr === fo.userTeam; })[0];
    var roster = FO.rosterOf(fo, fo.userTeam);
    var extendable = roster.filter(function (p) { return FO.extensionEligible(p, fo); }).length;
    var hints = {
      roster: roster.length + ' 人',
      classic: '资金',
      trade: '估值',
      contracts: extendable + ' 人',
      gm: 'Lv ' + fo.gm.level,
      finance: '税',
      coach: '战术',
      train: '成长'
    };
    var menu = PAGES.map(function (p, i) {
      return '<button type="button" class="' + (ui.page === p.id ? 'on' : '') + '" data-fo27-page="' + p.id + '">' +
        '<span class="fo27-menu-idx">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="fo27-menu-label">' + esc(p.label) + '</span>' +
        '<span class="fo27-menu-hint">' + esc(hints[p.id] || '') + '</span></button>';
    }).join('');
    var log = (fo.log || []).slice(0, 4);
    return '<aside class="fo27-side">' +
      '<div class="fo27-club">' + teamLogoBadge(fo.userTeam, 'fo27-crest') +
        '<div><b>' + esc(t ? t.city + t.name : fo.userTeam) + '</b>' +
        '<span>' + seasonTag(fo.season) + ' 赛季 · ' + fo.record.wins + '-' + fo.record.losses + ' · 市场 ' + (t ? t.market.toFixed(1) : '—') + '</span></div></div>' +
      '<div class="fo27-side-label">行政办公室 / Front Office</div>' +
      '<nav class="fo27-menu" aria-label="行政办公室菜单">' + menu + '</nav>' +
      '<div class="fo27-side-stats">' +
        '<div><span>可用资金</span><b class="' + (fo.money >= 0 ? 'good' : 'bad') + '">' + money(fo.money) + '</b></div>' +
        '<div><span>薪资总额</span><b>' + money(cap.payroll) + '</b></div>' +
        '<div><span>薪资空间</span><b class="' + (cap.space >= 0 ? 'good' : 'bad') + '">' + money(cap.space) + '</b></div>' +
        '<div><span>老板信任</span><b class="' + (ev.score >= 60 ? 'good' : ev.score >= 40 ? 'warn' : 'bad') + '">' + ev.score + '</b></div>' +
      '</div>' +
      '<div class="fo27-ticker"><div class="fo27-side-label">最近动态</div>' +
        (log.length ? log.map(function (x) { return '<div class="fo27-ticker-item">' + esc(x.text) + '</div>'; }).join('') : '<div class="fo27-ticker-item">暂无动态</div>') +
      '</div></aside>';
  }

  function renderTop() {
    var cap = FO.capSheet(fo);
    var p = pageMeta(ui.page);
    var crumbLabel = ui.editPlayer ? '球员修改' : p.label;
    return '<div class="fo27-top"><div class="fo27-crumb">MyNBA <i>/</i> 行政办公室 <i>/</i> <b>' + esc(crumbLabel) + '</b></div>' +
      '<div class="fo27-topmeta">' +
        '<span>赛季 <b>' + seasonTag(fo.season) + '</b></span>' +
        '<span>战绩 <b>' + fo.record.wins + '-' + fo.record.losses + '</b></span>' +
        '<span>薪资 <b>' + money(cap.payroll) + '</b></span>' +
        '<span>空间 <b class="' + (cap.space >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + money(cap.space) + '</b></span>' +
      '</div></div>';
  }

  function renderPage() {
    if (ui.editPlayer) {
      if (editingPlayer()) return playerEditPage();
      ui.editPlayer = null;
    }
    switch (ui.page) {
      case 'roster': return pageRoster();
      case 'classic': return '<div class="fo27-classic-host" data-fo27-classic></div>';
      case 'trade': return pageTrade();
      case 'multi': return '<div class="fo27-classic-host" data-fo27-multi></div>';
      case 'contracts': return pageContracts();
      case 'gm': return pageGM();
      case 'finance': return pageFinance();
      default: return pageRoster();
    }
  }

  /* ============================== 1. 阵容名单 ============================== */

  function rosterTeamSwitch() {
    var current = ui.rosterTeam || fo.userTeam;
    var list = fo.teams.slice().sort(function (a, b) {
      return (a.city + a.name).localeCompare(b.city + b.name, 'zh');
    });
    var options = list.map(function (t) {
      return '<option value="' + esc(t.abbr) + '"' + (t.abbr === current ? ' selected' : '') + '>' +
        esc(t.city + t.name) + ' · ' + esc(t.abbr) + '</option>';
    }).join('');
    return '<div class="fo27-rz-teamswitch">' +
      '<button type="button" class="fo27-rz-teamstep" data-fo27-team-step="-1" title="上一支球队">◀</button>' +
      '<select data-fo27-roster-team aria-label="切换球队">' + options + '</select>' +
      teamLogoBadge(current, 'fo27-rz-teamswitch-logo') +
      '<button type="button" class="fo27-rz-teamstep" data-fo27-team-step="1" title="下一支球队">▶</button>' +
    '</div>';
  }

  function rosterFilterBar(shown, total) {
    var key = ui.rosterPos || 'all';
    var idx = ROSTER_POS.indexOf(key);
    if (idx < 0) idx = 0;
    var dots = ROSTER_POS.map(function (k, i) {
      return '<i class="' + (i === idx ? 'on' : '') + '"></i>';
    }).join('');
    return '<div class="fo27-rz-listbar">' +
      '<div class="fo27-rz-posfilter">' +
        '<span class="fo27-rz-posicon" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M1 2h10L7.2 7v3.6L4.8 9V7z" fill="currentColor"/></svg></span>' +
        '<button type="button" class="fo27-rz-posstep" data-fo27-pos-step="-1" title="上一位置" aria-label="上一位置"></button>' +
        '<button type="button" class="fo27-rz-posstep" data-fo27-pos-step="1" title="下一位置" aria-label="下一位置"></button>' +
        '<b>' + esc(posFilterLabel(key)) + '</b>' +
        '<span class="fo27-rz-posdots">' + dots + '</span>' +
      '</div>' +
      '<span class="fo27-rz-listcount">' + shown + ' / ' + total + ' 人</span>' +
    '</div>';
  }

  function pageRoster() {
    if (!ui.rosterTeam || !fo.teams.some(function (t) { return t.abbr === ui.rosterTeam; })) ui.rosterTeam = fo.userTeam;
    var isMine = ui.rosterTeam === fo.userTeam;
    var fullRoster = sortRoster(viewRoster());
    var roster = filterRoster(fullRoster);
    var selected = selectedPlayer();
    if (!selected || selected.t !== ui.rosterTeam || !roster.some(function (x) { return x.n === selected.n; })) {
      ui.selected = roster[0] ? roster[0].n : null;
    }
    var p = selectedPlayer();
    var cap = FO.capSheet(fo);
    var team = fo.teams.filter(function (x) { return x.abbr === ui.rosterTeam; })[0];
    var teamFull = team ? (team.city + team.name) : ui.rosterTeam;
    var record = team ? (team.wins + '-' + team.losses) : (fo.record.wins + '-' + fo.record.losses);
    var tab = ui.rosterTab || 'list';
    var tabs = [['list', '查看名单'], ['data', '球员数据'], ['detail', '详情'], ['tendency', '倾向'], ['badges', '徽章'], ['roster', '球员名单']];
    var tabHtml = tabs.map(function (x) {
      return '<button type="button" class="fo27-rz-tab' + (tab === x[0] ? ' on' : '') + '" data-fo27-roster-tab="' + x[0] + '">' + x[1] + '</button>';
    }).join('');

    var content;
    if (!p) {
      content = '<div class="fo27-rz-empty">该位置没有球员，使用上方位置筛选切换。</div>';
    } else if (tab === 'detail') content = rosterDetail(p);
    else if (tab === 'data') content = rosterDataTable(roster, p);
    else if (tab === 'tendency') content = rosterTendency(p);
    else if (tab === 'badges') content = rosterBadges(p);
    else if (tab === 'roster') content = rosterDepth(fullRoster, p);
    else content = rosterTable(roster, p) + rosterTicker();
    var listBar = (tab === 'list' || tab === 'data') ? rosterFilterBar(roster.length, fullRoster.length) : '';

    var metaHtml = isMine
      ? '<div class="fo27-rz-teammeta">' +
          '<span>薪资 <b>' + money(cap.payroll) + '</b></span>' +
          '<span>空间 <b class="' + (cap.space >= 0 ? 'good' : 'bad') + '">' + money(cap.space) + '</b></span>' +
        '</div>'
      : '<div class="fo27-rz-teammeta"><span class="fo27-rz-viewflag">查看模式</span><span>阵容 <b>' + fullRoster.length + '</b> 人</span></div>';

    return '<div class="fo27-rz" style="--tc:' + teamColor(ui.rosterTeam) + '">' +
      '<div class="fo27-rz-teamline">' +
        teamLogoBadge(ui.rosterTeam, 'fo27-rz-teamcrest') +
        '<div class="fo27-rz-teamname"><b>' + esc(teamFull) + '</b><span>' + seasonTag(fo.season) + ' 赛季 · ' + record + ' · ' + fullRoster.length + ' 人</span></div>' +
        rosterTeamSwitch() +
        metaHtml +
        (ctx.opts && ctx.opts.rosterOnly ? '' : '<button class="fo27-btn sm" type="button" data-fo27-act="goto-trade">前往交易</button>') +
      '</div>' +
      (p ? rosterHero(p) : '') +
      listBar +
      '<div class="fo27-rz-tabs">' + tabHtml + '</div>' +
      '<div class="fo27-rz-content">' + content + '</div>' +
    '</div>';
  }

  function rosterHero(p) {
    var g = gradeMap(p);
    var pos = posText(p);
    var overall = Math.round(numberOr(p.o, 0));
    var tags = topGradeLabels(p);
    var arch = playerArchetype(p);
    var abbr = ui.rosterTeam || fo.userTeam;
    var photo = playerPhotoSrc(p);
    var badges = badgeList(p);
    var canEdit = abbr === fo.userTeam;
    return '<div class="fo27-rz-hero">' +
      '<img class="fo27-rz-watermark" src="' + teamLogoSrc(abbr) + '" alt="" onerror="this.remove()">' +
      '<div class="fo27-rz-idcard">' +
        '<div class="fo27-rz-portrait">' +
          '<div class="fo27-rz-avatar">' +
            '<span class="fo27-rz-initials">' + esc(initials(p.n)) + '</span>' +
            (photo ? playerPhotoMarkup(p, 'fo27-rz-photo') : '') +
          '</div>' +
          '<span class="fo27-rz-posbadge">' + esc(pos) + '</span>' +
        '</div>' +
        '<div class="fo27-rz-ring" style="--pct:' + clampNum(overall, 0, 100) + '"><div><b>' + overall + '</b><span>总评</span></div></div>' +
      '</div>' +
      '<div class="fo27-rz-bio">' +
        '<div class="fo27-rz-kicker">' + esc(pos) + ' · ' + Math.round(numberOr(p.age, 0)) + ' 岁 · ' + esc(heightText(p)) + '</div>' +
        '<h2>' + esc(p.n) + '</h2>' +
        '<div class="fo27-rz-arch"><span class="fo27-rz-shield"><b>' + badges.length + '</b><small>徽章</small></span>' +
          '<div><b>' + esc(arch) + '</b><small>' + tags.map(esc).join(' · ') + '</small></div></div>' +
        '<div class="fo27-rz-pills"><span>36 项细项</span><span>巅峰 ' + esc(peakRangeText(p)) + '</span><span>' + esc(contractText(p)) + '</span><span>健康 ' + Math.round(numberOr(p.health, 0)) + '</span></div>' +
      '</div>' +
      '<div class="fo27-rz-status">' +
        '<div><span>疲劳度</span><b>' + esc(fatigueText(p)) + '</b></div>' +
        '<div><span>心情</span><b>' + esc(moodText(p)) + '</b></div>' +
        '<div><span>合约</span><b>' + esc(contractText(p)) + '</b></div>' +
      '</div>' +
      (canEdit ? '<button type="button" class="fo27-rz-editbtn ad-use" data-fo27-act="edit-player">' +
        '<b>修改球员</b><span>属性 · 倾向 · 徽章 · 身体</span>' +
      '</button>' : '') +
    '</div>';
  }

  function rosterTable(roster, p) {
    var head = '<thead><tr>' + sortHeader('name', '姓名', 'l') +
      sortHeader('pos', '位置', 'l') +
      sortHeader('age', '年龄', '') +
      sortHeader('rating', '评级', '') +
      GRADE_DEFS.map(function (d) { return sortHeader(d.key, d.label, ''); }).join('') +
      '</tr></thead>';
    var rows = roster.map(function (x) {
      return '<tr class="' + (p && x.n === p.n ? 'on' : '') + '" data-fo27-player="' + esc(x.n) + '">' +
        '<td class="l fo27-rz-namecell">' + esc(x.n) + '</td>' +
        '<td class="l fo27-rz-pos">' + esc(posText(x)) + '</td>' +
        '<td>' + Math.round(numberOr(x.age, 0)) + '</td>' +
        '<td class="fo27-rz-rating">' + Math.round(numberOr(x.o, 0)) + trendOf(x) + '</td>' +
        gradeCells(x) +
      '</tr>';
    }).join('');
    return '<div class="fo27-rz-scrollhint">左右滑动查看完整评级</div>' +
      '<div class="fo27-rz-table-wrap"><table class="fo27-rz-table">' + head + '<tbody>' + rows + '</tbody></table></div>';
  }

  function rosterDataTable(roster, p) {
    var hasState = !!(ctx.S && ctx.S.players);
    var anyGames = hasState && roster.some(function (x) {
      var row = ctx.S.players[x.n];
      return !!(row && (Number(row.gp) || 0) > 0);
    });
    var rows = roster.map(function (x) {
      var s = hasState ? (ctx.S.players[x.n] || null) : null;
      var gp = s ? (Number(s.gp) || 0) : 0;
      var avg = function (key) { return gp ? ((Number(s && s[key]) || 0) / gp).toFixed(1) : '—'; };
      var pctCell = function (made, att) {
        var a = s ? (Number(s[att]) || 0) : 0;
        return gp && a ? pct((Number(s[made]) || 0) / a) : '—';
      };
      return '<tr class="' + (p && x.n === p.n ? 'on' : '') + '" data-fo27-player="' + esc(x.n) + '">' +
        '<td class="l fo27-rz-namecell">' + esc(x.n) + '</td>' +
        '<td class="l fo27-rz-pos">' + esc(posText(x)) + '</td>' +
        '<td>' + (s ? gp : '—') + '</td>' +
        '<td>' + avg('min') + '</td>' +
        '<td class="fo27-rz-data-hot">' + avg('pts') + '</td>' +
        '<td>' + avg('reb') + '</td>' +
        '<td>' + avg('ast') + '</td>' +
        '<td>' + avg('stl') + '</td>' +
        '<td>' + avg('blk') + '</td>' +
        '<td>' + avg('to') + '</td>' +
        '<td>' + pctCell('fgm', 'fga') + '</td>' +
        '<td>' + pctCell('tpm', 'tpa') + '</td>' +
        '<td>' + pctCell('ftm', 'fta') + '</td>' +
      '</tr>';
    }).join('');
    var head = '<thead><tr><th class="l">球员</th><th class="l">位置</th><th>场次</th><th>分钟</th>' +
      '<th>得分</th><th>篮板</th><th>助攻</th><th>抢断</th><th>盖帽</th><th>失误</th>' +
      '<th>投篮%</th><th>三分%</th><th>罚球%</th></tr></thead>';
    return '<div class="fo27-rz-scrollhint">左右滑动查看完整数据 · 赛季场均</div>' +
      (hasState ? (anyGames ? '' : '<div class="fo27-rz-data-note">赛季尚未开始，完成比赛后这里会显示球员场均数据。</div>') +
        '<div class="fo27-rz-table-wrap"><table class="fo27-rz-table fo27-rz-data-table">' + head + '<tbody>' + rows + '</tbody></table></div>'
        : '<div class="fo27-rz-empty">赛季数据尚未生成，开始比赛后这里会显示球员场均数据。</div>');
  }

  function rosterTicker() {
    var msg = (fo.log && fo.log[0] && fo.log[0].text) || '阵容已同步，点击球员查看十项评级与 36 项细项。';
    return '<div class="fo27-rz-ticker"><b>阵容报告</b><span>' + esc(msg) + '</span></div>';
  }

  function rosterDetail(p) {
    var coachDev = fo.staff.coach && !fo.staff.coach.vacant ? fo.staff.coach.dev : 0;
    var proj = FO.projectCareer(p, 3, {
      coachDev: coachDev,
      training: fo.gm.attributes.training,
      morale: p.morale,
      health: p.health,
      minutes: p.minutes
    });
    var groups = attributeGroups(p).map(function (g) {
      var rows = g.rows.map(function (r) {
        var cls = r.value >= 80 ? 'green' : r.value < 60 ? 'red' : '';
        return '<div class="fo27-rz-attr"><div><span>' + esc(r.label) + '</span><b>' + r.value + '</b></div>' +
          bar(r.value, 99, cls) + '</div>';
      }).join('');
      return '<div class="fo27-rz-attrgroup"><div class="fo27-rz-attrgroup-h"><b>' + esc(g.label) + '</b><span>' + g.rows.length + ' 项</span></div>' +
        '<div class="fo27-rz-attrgrid">' + rows + '</div></div>';
    }).join('');
    var growthRows = proj.map(function (x) {
      var cls = x.delta >= 0 ? 'green' : 'red';
      return '<div class="fo27-rz-proj"><span>' + x.age + ' 岁</span>' + bar(x.rating, 100, cls) +
        '<b>' + x.rating.toFixed(1) + ' <em class="' + (x.delta >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + signed(x.delta) + '</em></b></div>';
    }).join('');
    var actions = ui.rosterTeam === fo.userTeam
      ? '<div class="fo27-form-actions"><button class="fo27-btn sm" type="button" data-fo27-act="shop">加入交易报价</button></div>'
      : '<div class="fo27-rz-readonly">查看模式 · 其他球队阵容不可直接报价</div>';

    return '<div class="fo27-rz-detail">' +
      '<div class="fo27-rz-detail-main">' + groups + '</div>' +
      '<aside class="fo27-rz-detail-side">' +
        '<div class="fo27-rz-side-h"><b>合同与状态</b>' + chip(contractTypeCn(p.contract.type), 'gold') + '</div>' +
        '<div class="fo27-rz-kv">' +
          '<div><span>潜力</span><b>' + potentialRangeText(p) + '</b></div>' +
          '<div><span>巅峰年龄</span><b>' + peakRangeText(p) + '</b></div>' +
          '<div><span>交易价值</span><b>' + FO.tradeValue(p, fo).toFixed(1) + '</b></div>' +
          '<div><span>年薪</span><b>' + money(p.contract.salary) + '</b></div>' +
          '<div><span>剩余合同</span><b>' + p.contract.years + ' 年' + (p.contract.option ? ' · 选项' : '') + '</b></div>' +
          '<div><span>公平年薪</span><b>' + money(FO.fairSalary(p, fo)) + '</b></div>' +
          '<div><span>场均时间</span><b>' + p.minutes + ' 分钟</b></div>' +
          '<div><span>外线防守</span><b>' + attrValue(p, 'pdf') + '</b></div>' +
          '<div><span>内线防守</span><b>' + attrValue(p, 'idf') + '</b></div>' +
        '</div>' +
        '<div class="fo27-rz-side-h" style="margin-top:12px"><b>三年成长投影</b><span>教练 ' + coachDev + ' · 训练 ' + fo.gm.attributes.training + '</span></div>' +
        '<div>' + growthRows + '</div>' +
        '<div class="fo27-rz-badge-note">徽章在赛季结算时按年龄阶段、特训投入和出场表现升降级，详见徽章页成长记录。</div>' + actions +
      '</aside>' +
    '</div>';
  }

  function rosterTendency(p) {
    var rows = tendencyList(p).map(function (x) {
      var cls = x.v >= 80 ? 'green' : x.v < 55 ? 'red' : '';
      return '<div class="fo27-rz-tendency-row"><div><span>' + esc(x.label) + '</span><b>' + x.v + '</b></div>' + bar(x.v, 100, cls) + '</div>';
    }).join('');
    return '<div class="fo27-rz-subpage"><div class="fo27-rz-subhead"><b>球员倾向</b><span>由 36 项细项推导</span></div>' +
      '<div class="fo27-rz-tendency">' + rows + '</div></div>';
  }

  function rosterBadges(p) {
    var list = badgeList(p);
    var hasData = list.some(function (b) { return b.origin === 'data'; });
    var hasDerived = list.some(function (b) { return b.origin !== 'data'; });
    var source = hasData && hasDerived ? '数据 + 细项推导' : hasData ? '原始数据' : '按细项推导';
    source += ' · 已参与模拟';
    var cards = list.map(function (b) {
      return '<div class="fo27-rz-badge ' + b.cls + '"><b>' + esc(b.name) + '</b><span>' + esc(b.desc) + '</span></div>';
    }).join('');
    var B = root.NBABadges;
    var phaseCn = { growth: '成长', peak: '巅峰', decline: '衰退' };
    var levelCn = function (lv) {
      var m = B && B.levelMeta ? B.levelMeta(lv) : null;
      return m && m.level ? m.cn : '—';
    };
    var hist = (p && p.badgeHistory || []).slice().reverse();
    var histRows = hist.length ? hist.map(function (r) {
      var changes = (r.changes || []).map(function (c) {
        var text = c.from > 0 && c.to > 0
          ? c.name + ' ' + levelCn(c.from) + ' → ' + levelCn(c.to)
          : c.to > 0 ? '获得 ' + c.name + ' · ' + levelCn(c.to)
          : '失去 ' + c.name;
        return '<div class="fo27-rz-badge-change"><span>' + esc(text) + '</span><em>' + esc(c.reason || '赛季结算') + '</em></div>';
      }).join('');
      return '<div class="fo27-rz-badge-log"><div class="fo27-rz-badge-log-h"><b>' + seasonTag(r.season) + '</b>' +
        '<span>' + esc(phaseCn[r.phase] || r.phase || '结算') + ' · ' + (r.source === 'data' ? '原始徽章' : '推导徽章') + '</span></div>' +
        changes + '</div>';
    }).join('') : '<div class="fo27-rz-badge-empty">暂无跨赛季徽章变化。特训或赛季结算后，这里会记录升级/降级。</div>';
    return '<div class="fo27-rz-subpage"><div class="fo27-rz-subhead"><b>能力徽章</b><span>' + esc(source) + '</span></div>' +
      '<div class="fo27-rz-badges">' + cards + '</div>' +
      '<div class="fo27-rz-badge-history"><div class="fo27-rz-subhead"><b>徽章成长记录</b><span>年龄阶段 · 特训投入 · 出场表现</span></div>' +
      histRows + '</div></div>';
  }

  function rosterDepth(roster, p) {
    var groups = [['PG', '控卫'], ['SG', '分卫'], ['SF', '小前'], ['PF', '大前'], ['C', '中锋']];
    var map = { PG: [], SG: [], SF: [], PF: [], C: [] };
    roster.forEach(function (x) { map[posKey(x.p)].push(x); });
    var cols = groups.map(function (g) {
      var list = map[g[0]] || [];
      var players = list.length ? list.map(function (x) {
        return '<button type="button" class="fo27-rz-depth-player' + (p && x.n === p.n ? ' on' : '') + '" data-fo27-player="' + esc(x.n) + '">' +
          '<b>' + esc(x.n) + '</b><span>' + Math.round(numberOr(x.o, 0)) + ' · ' + Math.round(numberOr(x.age, 0)) + '岁</span></button>';
      }).join('') : '<div class="fo27-rz-empty">—</div>';
      return '<div class="fo27-rz-depth-col"><div class="fo27-rz-depth-h"><b>' + g[1] + '</b><span>' + list.length + ' 人</span></div>' + players + '</div>';
    }).join('');
    return '<div class="fo27-rz-subpage"><div class="fo27-rz-subhead"><b>位置深度</b><span>点击球员查看</span></div>' +
      '<div class="fo27-rz-depth">' + cols + '</div></div>';
  }

  /* ============================== 2. 交易 ============================== */

  function pageTrade() {
    if (ui.tradeTeam === fo.userTeam) ui.tradeTeam = otherTeams()[0].abbr;
    var other = fo.teams.filter(function (t) { return t.abbr === ui.tradeTeam; })[0] || otherTeams()[0];
    var mine = userRoster();
    var theirs = FO.rosterOf(fo, ui.tradeTeam).slice().sort(function (a, b) { return b.o - a.o; });
    var d = ui.tradeResult;
    var cap = FO.capSheet(fo);
    var hardRoom = cap.firstApron - cap.payroll;
    var taxRoom = cap.tax - cap.payroll;

    var teamRows = otherTeams().map(function (t) {
      var payroll = FO.payrollOf(fo, t.abbr);
      return '<div class="fo27-team-row ' + (t.abbr === ui.tradeTeam ? 'on' : '') + '" data-fo27-team="' + esc(t.abbr) + '">' +
        '<i class="fo27-team-dot" style="--tc:' + teamColor(t.abbr) + '"></i><div><b>' + esc(t.city + t.name) + '</b><span>' + esc(t.abbr) + ' · ' + t.wins + '-' + t.losses + '</span></div>' +
        '<em>' + money(payroll) + '</em></div>';
    }).join('');

    var giveRows = mine.map(function (p) { return checkRow(p, 'give'); }).join('');
    var getRows = theirs.map(function (p) { return checkRow(p, 'get'); }).join('');
    var giveAssets = ui.give.concat(pickAssets(ui.givePicks));
    var getAssets = ui.get.concat(pickAssets(ui.getPicks));
    var giveValue = FO.packageValue(fo, giveAssets);
    var getValue = FO.packageValue(fo, getAssets);
    var giveSalary = FO.packageSalary(fo, giveAssets);
    var getSalary = FO.packageSalary(fo, getAssets);
    var ratio = giveValue / Math.max(1, getValue);

    return pageHead('交易', 'TRADE · 价值 / 需求 / 薪资配平 / 阵容上限',
      '<button class="fo27-btn" type="button" data-fo27-act="trade-finder">全联盟交易搜索器</button>' +
      '<button class="fo27-btn" type="button" data-fo27-act="goto-roster">查看名单</button>') +
      '<div class="fo27-trade">' +
        '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>交易对象</b><span class="fo27-spacer"></span><span class="fo27-sub">' + otherTeams().length + ' 队</span></div>' +
          '<div class="fo27-form" style="padding:7px 8px"><label>对方球队<select data-fo27-change="team">' + teamOptions(ui.tradeTeam, true) + '</select></label></div>' +
          '<div class="fo27-team-list">' + teamRows + '</div></div>' +
        '<div class="fo27-assets">' +
          '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>球员搜索器</b><span class="fo27-spacer"></span><span class="fo27-sub">实时筛选两侧名单</span></div>' +
            '<div class="fo27-form" style="padding:7px 8px"><input type="search" data-fo27-trade-search placeholder="输入球员姓名 / 位置，两侧名单同时过滤" style="width:100%;padding:7px 9px"></div></div>' +
          '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>送出 · 我的资产</b><span class="fo27-spacer"></span><span class="fo27-sub">对方得到</span></div>' +
            '<div class="fo27-check-list">' + giveRows + '</div>' + pickStrip(fo.userTeam, '我的选秀权', 'give') + '</div>' +
          '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>得到 · 对方资产</b><span class="fo27-spacer"></span><span class="fo27-sub">对方送出</span></div>' +
            '<div class="fo27-check-list">' + getRows + '</div>' + pickStrip(ui.tradeTeam, '对方选秀权', 'get') + '</div>' +
        '</div>' +
        '<div class="fo27-trade-meta">' +
          '<div><span>薪资空间</span><b class="' + (cap.space >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + money(cap.space) + '</b></div>' +
          '<div><span>硬帽空间</span><b class="' + (hardRoom >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + money(hardRoom) + '</b></div>' +
          '<div><span>奢侈税空间</span><b class="' + (taxRoom >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + money(taxRoom) + '</b></div>' +
          '<div><span>球员数</span><b class="' + (cap.roster > 18 ? 'fo27-no' : '') + '">' + cap.roster + ' / 18</b></div>' +
        '</div>' +
        '<div class="fo27-panel"><div class="fo27-panel-h"><b>报价评估</b><span class="fo27-spacer"></span><span class="fo27-sub">' + esc(other ? other.city + other.name : '') + '</span></div><div class="fo27-panel-b">' +
          '<div class="fo27-kv" style="margin-top:0">' +
            '<div><span>送出价值</span><b>' + giveValue.toFixed(1) + '</b></div>' +
            '<div><span>得到价值</span><b>' + getValue.toFixed(1) + '</b></div>' +
            '<div><span>价值比</span><b class="' + (ratio >= 1.03 ? 'fo27-ok' : 'fo27-no') + '">' + ratio.toFixed(2) + '</b></div>' +
            '<div><span>薪资差</span><b>' + money(giveSalary - getSalary) + '</b></div>' +
            '<div><span>送出薪资</span><b>' + money(giveSalary) + '</b></div>' +
            '<div><span>得到薪资</span><b>' + money(getSalary) + '</b></div>' +
          '</div>' +
          '<div class="fo27-form-actions"><button class="fo27-btn primary" type="button" data-fo27-act="eval">评估交易</button>' +
            '<button class="fo27-btn" type="button" data-fo27-act="execute">执行交易</button>' +
            '<button class="fo27-btn force ad-use" type="button" data-fo27-act="force" title="跳过价值、薪资和阵容规则，直接完成交易">强制交易</button></div>' +
          (d ? decisionHtml(d) : '<div class="fo27-empty" style="padding:14px 4px 4px;text-align:left">选择双方资产后评估。门槛约 1.03，薪资必须配平；强制交易会跳过全部校验。</div>') +
        '</div></div>' +
      '</div>';
  }

  function pickKey(p) {
    return p && (p.key || (p.year + '-R' + p.round + '-' + p.orig));
  }

  function pickAssets(keys) {
    var all = (fo && fo.picks) || (ctx.S && ctx.S.picks) || [];
    return (keys || []).map(function (key) {
      var p = all.filter(function (x) { return pickKey(x) === key; })[0];
      if (!p) return null;
      return {
        type: 'pick', year: p.year, round: p.round, orig: p.orig,
        protection: p.protection, chain: p.chain, key: key, num: p.num
      };
    }).filter(Boolean);
  }

  var PICK_PROT_CN = { lottery: '乐透保护', top2: '前2保护', top4: '前4保护', top6: '前6保护', top10: '前10保护', top14: '前14保护', top20: '前20保护' };

  function pickStrip(abbr, label, side) {
    var all = (fo && fo.picks) || (ctx.S && ctx.S.picks) || [];
    var picks = all.filter(function (p) { return p.owner === abbr; })
      .sort(function (a, b) { return a.year - b.year || a.round - b.round; })
      .slice(0, 8);
    var selected = side === 'give' ? ui.givePicks : ui.getPicks;
    var selectedValue = selected.reduce(function (sum, key) {
      var p = all.filter(function (x) { return pickKey(x) === key; })[0];
      if (!p) return sum;
      var asset = { type: 'pick', year: p.year, round: p.round, orig: p.orig, protection: p.protection, chain: p.chain, num: p.num };
      return sum + (FO.pickAssetValue ? FO.pickAssetValue(fo, asset) : 0);
    }, 0);
    var html = picks.length ? picks.map(function (p) {
      var key = pickKey(p);
      var on = selected.indexOf(key) >= 0;
      var asset = { type: 'pick', year: p.year, round: p.round, orig: p.orig, protection: p.protection, chain: p.chain, num: p.num };
      var slot = FO.projectedPickSlot ? FO.projectedPickSlot(fo, asset) : (Number(p.round) === 2 ? 45 : 15);
      var value = FO.pickAssetValue ? FO.pickAssetValue(fo, asset) : 0;
      var prot = p.protection && p.protection !== 'none' ? ' · ' + (PICK_PROT_CN[p.protection] || '保护') : '';
      var title = (p.year || '—') + ' ' + (Number(p.round) === 1 ? '首轮' : '次轮') + (p.orig ? ' · ' + p.orig : '') + prot + ' · 预计 ' + slot + ' 顺位 · 估值 ' + value.toFixed(1);
      return '<button type="button" class="fo27-pick' + (on ? ' on' : '') + '" data-fo27-pick="' + esc(key) + '" data-fo27-pick-side="' + side + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(title) + '">' +
        '<span>' + (p.year || '—') + '</span><b>R' + (p.round || '?') + '</b><small>' + esc(p.orig || '') + '</small><i>' + (on ? '✓' : '+') + '</i></button>';
    }).join('') : '<span class="fo27-pick empty">暂无登记</span>';
    return '<div class="fo27-pick-strip"><span class="fo27-pick-label">' + esc(label) + '<em>已选 ' + selected.length + (selected.length ? ' · 估值 ' + selectedValue.toFixed(1) : '') + '</em></span>' + html + '</div>';
  }

  function checkRow(p, side) {
    var arr = side === 'give' ? ui.give : ui.get;
    var checked = arr.indexOf(p.n) >= 0;
    return '<label class="fo27-check"><input type="checkbox" data-fo27-check="' + side + '" data-name="' + esc(p.n) + '"' + (checked ? ' checked' : '') + '>' +
      '<span class="fo27-grow"><b>' + esc(p.n) + '</b><small>' + esc(posText(p)) + ' · ' + p.age + ' 岁 · ' + p.o.toFixed(0) + '</small></span>' +
      '<em>' + money(p.contract.salary) + '</em></label>';
  }

  var TRADE_TALK = {
    rob: ['你这是在打劫！', '把我们当慈善机构了？想都别想', '经理看完这份报价直接摔了电话', '这话术再练练，这是明抢啊'],
    low: ['就这诚意？回去再加点筹码吧', '这笔买卖我们亏到姥姥家了，免谈', '这数字像是在侮辱我们的球探', '差点意思，太轻了'],
    close: ['差一口气，再添点零头就聊得下去', '再加一个次轮签，这事今晚就能定', '就差一点点诚意了，改改再打过来'],
    ok: ['成交！握手愉快', '痛快！就这么定了', '这笔双赢，签字吧', '好买卖，成交！']
  };
  function tradeTalkLocal(kind) {
    var pool = TRADE_TALK[kind] || TRADE_TALK.low;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function decisionHtml(d) {
    var cls = d.forced ? 'forced' : d.accepted ? 'ok' : 'no';
    var title = d.forced ? '强制完成' : d.accepted ? '对方接受' : '对方拒绝';
    var talk = d.forced ? '' : '「' + tradeTalkLocal(d.accepted ? 'ok' : (d.score < d.threshold * 0.7 ? 'rob' : d.score < d.threshold * 0.95 ? 'low' : 'close')) + '」';
    return '<div class="fo27-decision ' + cls + '"><b>' + title + '</b>' +
      '<span>' + talk + (d.forced ? '已跳过价值、薪资和阵容校验' : '评分 ' + d.score.toFixed(2) + ' / 门槛 ' + d.threshold.toFixed(2) + ' · 接受率 ' + (d.probability * 100).toFixed(0) + '%') + '</span></div>' +
      d.reasons.map(function (r) { return '<div class="fo27-decision ' + cls + '" style="margin-top:4px;padding:5px 7px"><span>' + esc(r) + '</span></div>'; }).join('') +
      (d.forced ? '' : '<div class="fo27-sub" style="margin-top:5px">接收 ' + money(d.incomingSalary) + ' / 允许 ' + money(d.allowedSalary) + ' · 阵容 ' + (d.rosterOK ? '通过' : '失败') + '</div>');
  }

  /* ============================== 3. 合约与我的员工 ============================== */

  function pageContracts() {
    var roster = userRoster();
    var eligible = roster.filter(function (p) { return FO.extensionEligible(p, fo); });
    var prev = ui.fa;
    var p = ui.fa ? FO.playerByName(fo, ui.fa) : null;
    if (!p || roster.indexOf(p) < 0) p = eligible[0] || roster[0];
    ui.fa = p ? p.n : null;
    var check = p ? FO.extensionCheck(p, fo) : null;
    var ask = check && check.eligible ? FO.extensionAsk(p, fo) : null;
    if (ask && (prev !== p.n || !ui.offerSalary)) {
      ui.offerSalary = ask.salary;
      ui.offerYears = ask.years;
      ui.offerOption = ask.option || 'NO_OPTION';
      ui.offerNtc = !!ask.noTradeClause;
      ui.offerBonus = 0;
      ui.contractResult = null;
    }
    var fx = FO.staffEffects(fo);
    var sh = FO.capSheet(fo);
    var expiring = roster.filter(function (x) { return x.contract.years <= 1; }).length;

    return pageHead('合约与我的员工', 'CONTRACTS · 我的员工、提前续约与球员合同',
      '<span class="fo27-chip gold">可提前续约 ' + eligible.length + ' 人</span>' +
      '<span class="fo27-chip">截止 第 ' + FO.contractRulesFor(fo).extensionDeadlineDay + ' 天</span>' +
      '<span class="fo27-chip">仅本队 · 不可切换</span>') +
      '<div class="fo27-contracts-page">' +
        '<section class="fo27-contracts-section">' +
          contractSectionHead('我的员工', '六大关键岗位 · 属性越高，加成就越接近上限',
            '<span class="fo27-chip">收入效率 +' + pct(fx.revenue) + ' / 上限 20%</span>' +
            '<span class="fo27-chip">球队实力 +' + pct(fx.team) + ' / 上限 20%</span>' +
            '<span class="fo27-chip">医疗恢复 +' + pct(fx.recovery) + ' / 上限 50%</span>') +
          staffCards(fx) +
          staffMarketSection() +
        '</section>' +
        '<section class="fo27-contracts-section">' +
          contractSectionHead('续约 / 球员合同', '薪资 / 选项 / 伯德 / 截止日',
            '<span class="fo27-chip gold">合同短于 1 年 ' + expiring + ' 人</span>' +
            '<span class="fo27-chip">薪资总额 ' + money(sh.payroll) + '</span>') +
          '<div class="fo27-contracts-grid">' +
            contractTable(roster, p, sh) +
            contractPanel(p, ask, fx, check) +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function contractSectionHead(title, sub, chips) {
    return '<div class="fo27-contracts-head"><div><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></div>' +
      '<div class="fo27-contracts-chips">' + (chips || '') + '</div></div>';
  }

  function staffPctLocal(rating) {
    return Math.max(0, Math.min(1, ((Number(rating) || 60) - 60) / 39));
  }

  function staffCards(fx) {
    var coach = fo.staff.coach || {};
    var coachRating = FO.staffRatingOf(coach, 'coach');
    var asst = fo.staff.assistantCoach || {};
    var chief = fo.staff.chiefScout || {};
    var doctor = fo.staff.doctor || {};
    var agm = fo.staff.assistantGM || {};
    var cfo = fo.staff.cfo || {};
    var contracts = fo.staff.contracts || {};
    function ct(key, person) {
      if (FO.isVacant(person)) return { salary: 0, years: 0 };
      var c = contracts[key] || (person && person.contract) || {};
      return { salary: c.salary != null ? c.salary : (person.salary || 0), years: c.years != null ? c.years : 2 };
    }
    function vac(p) { return FO.isVacant(p); }
    var cards = [
      { key: 'assistantGM', role: '总经理助理', icon: 'AG', color: '#5c8ff0', person: agm, contract: ct('assistantGM', agm), rating: FO.staffRatingOf(agm, 'assistantGM'),
        effect: '收入效率', current: vac(agm) ? 0 : staffPctLocal(agm.rating) * 0.12, max: '上限 +12%', detail: '赞助、门票与商品收入' },
      { key: 'cfo', role: '首席财务官', icon: 'CF', color: '#c69a4b', person: cfo, contract: ct('cfo', cfo), rating: FO.staffRatingOf(cfo, 'cfo'),
        effect: '收入效率', current: vac(cfo) ? 0 : staffPctLocal(cfo.rating) * 0.08, max: '上限 +8%', detail: '预算与经营效率' },
      { key: 'coach', role: '主教练', icon: 'HC', color: '#e05a4f', person: coach, contract: ct('coach', coach), rating: coachRating,
        effect: '球队实力', current: vac(coach) ? 0 : staffPctLocal(coachRating) * 0.12, max: '上限 +12%', detail: vac(coach) ? '岗位空缺' : '进攻 ' + (coach.off || 70) + ' / 防守 ' + (coach.def || 70) + ' / 培养 ' + (coach.dev || 70) },
      { key: 'assistantCoach', role: '助理主教练', icon: 'AC', color: '#a978d1', person: asst, contract: ct('assistantCoach', asst), rating: FO.staffRatingOf(asst, 'assistantCoach'),
        effect: '球队实力', current: vac(asst) ? 0 : staffPctLocal(asst.rating) * 0.08, max: '上限 +8%', detail: '临场调整与训练执行' },
      { key: 'chiefScout', role: '首席球探', icon: 'SC', color: '#3aa6a0', person: chief, contract: ct('chiefScout', chief), rating: FO.staffRatingOf(chief, 'chiefScout'),
        effect: '潜力预估', current: null, max: '满级 ±7', detail: vac(chief) ? '岗位空缺' : '当前预估浮动 ±' + Math.round(14 - 7 * staffPctLocal(chief.rating)) },
      { key: 'doctor', role: '球队医生', icon: 'MD', color: '#4fb36b', person: doctor, contract: ct('doctor', doctor), rating: FO.staffRatingOf(doctor, 'doctor'),
        effect: '伤病恢复', current: vac(doctor) ? 0 : staffPctLocal(doctor.rating) * 0.50, max: '上限 +50% / 受伤 -20%', detail: vac(doctor) ? '岗位空缺' : '恢复 +' + pct(staffPctLocal(doctor.rating) * 0.50) + ' · 受伤 -' + pct(staffPctLocal(doctor.rating) * 0.20) }
    ];
    return '<div class="fo27-staff-grid">' + cards.map(function (c) {
      var vacant = FO.isVacant(c.person);
      var pctText = vacant ? '岗位空缺 · 效果归零' :
        c.current == null ? (c.effect + ' · ' + c.detail) : (c.effect + ' +' + pct(c.current));
      var ratingText = vacant ? '—' : c.rating;
      var contractText = vacant ? '岗位空缺 · 0M' : ((c.contract.years || 0) + ' 年 · ' + money(c.contract.salary));
      var actions = vacant
        ? '<div class="fo27-staff-actions"><button class="fo27-btn sm" type="button" data-fo27-act="goto-staff-market">去市场雇佣</button></div>'
        : '<div class="fo27-staff-actions"><button class="fo27-btn ghost sm" type="button" data-fo27-act="renew-staff" data-staff="' + c.key + '"' + (fo.money < staffFee() ? ' disabled' : '') + '>续约 <em>' + staffFee() + 'M</em></button>' +
          '<button class="fo27-btn ghost sm danger" type="button" data-fo27-act="fire-staff" data-staff="' + c.key + '">解雇</button></div>';
      return '<article class="fo27-staff-card' + (vacant ? ' vacant' : '') + '">' +
        '<div class="fo27-staff-top"><span class="fo27-staff-avatar" style="--sc:' + c.color + '">' + c.icon + '</span>' +
          '<div class="fo27-staff-id"><b>' + esc(vacant ? '岗位空缺' : (c.person.name || c.role)) + '</b><small>' + esc(c.role) + '</small></div>' +
          '<span class="fo27-staff-rating">' + ratingText + '</span></div>' +
        '<div class="fo27-staff-meter">' + bar(vacant ? 0 : c.rating, 100, 'gold') + '<span>' + (vacant ? '0 / 99' : c.rating + ' / 99') + '</span></div>' +
        '<div class="fo27-staff-contract"><span>合同</span><b>' + contractText + '</b></div>' +
        '<div class="fo27-staff-effect"><span>' + esc(pctText) + '</span><small>' + esc(c.max) + '</small></div>' +
        actions +
      '</article>';
    }).join('') + '</div>';
  }

  function staffMarketSection() {
    var market = FO.ensureStaffMarket(fo);
    var rows = market.map(function (c) {
      var slot = FO.staffPersonOf(fo, c.role);
      var occupied = slot && !FO.isVacant(slot);
      return '<tr class="' + (occupied ? 'fo27-market-full' : '') + '">' +
        '<td class="l"><b>' + esc(c.name) + '</b><small>' + esc(c.roleLabel) + '</small></td>' +
        '<td>' + c.rating + '</td>' +
        '<td>' + money(c.salary) + ' / ' + (c.years || 2) + ' 年</td>' +
        '<td class="r"><button class="fo27-btn sm" type="button" data-fo27-act="hire-staff" data-id="' + esc(c.id) + '"' +
          (occupied ? ' disabled title="岗位已有员工，请先解雇"' : (fo.money < staffFee() ? ' disabled title="资金不足，签约费 ' + staffFee() + 'M"' : '')) + '>' +
          (occupied ? '岗位已满' : '雇佣 <em>' + staffFee() + 'M</em>') + '</button></td></tr>';
    }).join('');
    return '<div class="fo27-staff-market" id="staffMarket">' +
      '<div class="fo27-staff-market-h"><div><b>员工市场</b><small>每个岗位 2 名候选人 · 签约费 ' + staffFee() + 'M · 雇佣前需保证岗位空缺</small></div>' +
      '<span class="fo27-chip gold">资金 ' + money(fo.money) + '</span></div>' +
      '<div class="fo27-staff-market-table"><table class="fo27-table tight"><thead><tr><th class="l">候选人 / 岗位</th><th>评分</th><th>薪资 / 年限</th><th class="r">操作</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</div>';
  }

  function contractTable(roster, selected, sh) {
    var rows = roster.map(function (x) {
      var check = FO.extensionCheck(x, fo);
      var status = check.label;
      var statusCls = check.eligible ? 'green' : status === '已续约' ? 'gold' :
        (status === '无伯德权' || status === '已过截止日' || status === '拒绝续约' || status === '试水自由市场') ? 'red' : '';
      var eligible = check.eligible;
      var ext = x.contract.extensionLength > 0 ? ' +' + x.contract.extensionLength : '';
      var extSalary = x.contract.extensionLength > 0 && x.contract.extensionSalary != null
        ? '<div class="fo27-sub">续约 ' + money(x.contract.extensionSalary) + '</div>' : '';
      return '<tr class="fo27-contract-row' + (selected && selected.n === x.n ? ' on' : '') + '" data-fo27-fa="' + esc(x.n) + '">' +
        '<td class="l"><div class="fo27-player"><span class="fo27-avatar">' + esc(initials(x.n)) + '</span><div><b>' + esc(x.n) + '</b><small>' + esc(posText(x)) + ' · ' + x.age + ' 岁</small></div></div></td>' +
        '<td>' + x.o.toFixed(0) + '</td>' +
        '<td>' + money(x.contract.salary) + extSalary + '</td>' +
        '<td>' + contractOptionCn(x.contract.optionType) + '</td>' +
        '<td>' + x.contract.years + ' 年' + ext + '</td>' +
        '<td><span class="fo27-chip ' + statusCls + '">' + esc(status) + '</span><div class="fo27-sub">B' + check.birdYears + ' · 最长 ' + check.maxYears + ' 年</div></td>' +
        '<td>' + (eligible ? '<button class="fo27-btn ghost sm" type="button" data-fo27-act="select-extension" data-name="' + esc(x.n) + '">续约</button>' : '<span class="fo27-sub">—</span>') + '</td></tr>';
    }).join('');
    return '<div class="fo27-panel flush fo27-contract-table-panel">' +
      '<div class="fo27-panel-h"><b>本队阵容合同</b><span class="fo27-spacer"></span><span class="fo27-sub">薪资 / 选项 / 伯德 / 提前续约 · 点击球员查看</span></div>' +
      '<div class="fo27-table-wrap" style="max-height:430px"><table class="fo27-table fo27-contract-table"><thead><tr>' +
        '<th class="l">球员</th><th>评分</th><th>薪资</th><th>选项</th><th>合同</th><th>续约状态</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="fo27-contract-foot"><span>薪资总额 <b>' + money(sh.payroll) + '</b></span><span title="按现有合同和续约生效赛季估算，不含自由球员占位">下季薪资 <b>' + money(sh.nextPayroll) + '</b><small> 按合同估算</small></span><span>工资帽空间 <b class="' + (sh.space >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + money(sh.space) + '</b></span><span>税线 ' + (sh.tax ? money(sh.tax) : '无') + '</span></div></div>';
  }

  function contractPanel(p, ask, fx, check) {
    if (!p) return '<div class="fo27-panel"><div class="fo27-empty">阵容里没有球员。</div></div>';
    check = check || FO.extensionCheck(p, fo);
    var status = check.label;
    var eligible = check.eligible;
    var statusCls = eligible ? 'green' : status === '已续约' ? 'gold' :
      (status === '无伯德权' || status === '已过截止日' || status === '拒绝续约' || status === '试水自由市场') ? 'red' : '';
    var hero = '<div class="fo27-contract-hero"><span class="fo27-contract-avatar">' + esc(initials(p.n)) + '</span>' +
      '<div><b>' + esc(p.n) + '</b><small>' + esc(posText(p)) + ' · ' + p.age + ' 岁 · 评分 ' + p.o.toFixed(0) + ' · 潜力 ' + p.pot + '</small></div>' +
      '<span class="fo27-chip ' + statusCls + '">' + esc(status) + '</span></div>';
    var info = '<div class="fo27-kv" style="margin-top:8px">' +
      '<div><span>当前年薪</span><b>' + money(p.contract.salary) + '</b></div><div><span>当前剩余</span><b>' + p.contract.years + ' 年</b></div>' +
      '<div><span>合同选项</span><b>' + contractOptionCn(p.contract.optionType) + '</b></div><div><span>伯德权</span><b>' + esc(check.birdLabel) + ' · B' + check.birdYears + '</b></div>' +
      '<div><span>续约截止</span><b>第 ' + check.deadlineDay + ' 天（剩 ' + check.daysLeft + ' 天）</b></div><div><span>续约上限</span><b>' + check.maxYears + ' 年</b></div></div>';
    var extLine = '';
    if (p.contract.extensionLength > 0 && p.contract.extensionSalary != null) {
      extLine = '<div class="fo27-contract-ask" style="margin-top:8px"><span>已达成提前续约</span><b>' +
        money(p.contract.extensionSalary) + ' × ' + p.contract.extensionLength + ' 年</b><small>' +
        seasonTag(p.contract.extensionStartSeason || (fo.season || 1)) + ' 生效 · 当前合同结束后自动接续</small></div>';
    }
    var body;
    if (eligible && ask) {
      body = info + extLine +
        '<div class="fo27-contract-ask"><span>提前续约要价</span><b>' + money(ask.salary) + ' × ' + ask.years + ' 年</b><small>公平价 ' + money(ask.fair) + ' · ' + esc(ask.birdLabel) + ' · 最长 ' + ask.maxYears + ' 年</small></div>' +
        '<div class="fo27-form" style="margin-top:9px"><div class="fo27-form-row">' +
          '<label>年薪 (M)<input id="fo27Salary" type="number" min="' + ask.minSalary.toFixed(2) + '" max="' + ask.maxSalary.toFixed(2) + '" step="0.01" value="' + ui.offerSalary + '"></label>' +
          '<label>年限<select id="fo27Years">' + Array.apply(null, { length: ask.maxYears }).map(function (_, i) { return i + 1; }).map(function (y) { return '<option value="' + y + '"' + (Number(ui.offerYears) === y ? ' selected' : '') + '>' + y + ' 年</option>'; }).join('') + '</select></label>' +
          '<label>续约选项<select id="fo27Option">' +
            '<option value="NO_OPTION"' + (ui.offerOption === 'NO_OPTION' ? ' selected' : '') + '>无选项</option>' +
            '<option value="PLAYER_OPTION"' + (ui.offerOption === 'PLAYER_OPTION' ? ' selected' : '') + '>球员选项</option>' +
            '<option value="TEAM_OPTION"' + (ui.offerOption === 'TEAM_OPTION' ? ' selected' : '') + '>球队选项</option>' +
          '</select></label>' +
        '</div>' +
        '<div class="fo27-range-wrap"><div class="fo27-range-head"><span>拖动年薪</span><b id="fo27SalaryShow">' + money(ui.offerSalary, 2) + '</b></div>' +
          '<input id="fo27SalaryRange" type="range" min="' + ask.minSalary.toFixed(2) + '" max="' + ask.maxSalary.toFixed(2) + '" step="0.01" value="' + ui.offerSalary + '">' +
          '<div class="fo27-range-scale"><span>' + money(ask.minSalary) + '</span><span>公平价 ' + money(ask.fair) + '</span><span>' + money(ask.maxSalary) + '</span></div>' +
        '</div>' +
        '<label class="fo27-check" style="padding:5px 0;border:0"><input id="fo27Ntc" type="checkbox"' + (ui.offerNtc ? ' checked' : '') + '><span>无交易条款（NTC）</span></label>' +
        '</div>' +
        '<div class="fo27-form-actions"><button class="fo27-btn primary" type="button" data-fo27-act="extend">提交提前续约报价</button>' +
        '<button class="fo27-btn ghost" type="button" data-fo27-act="shop">加入交易报价</button></div>' +
        '<div class="fo27-sub" style="margin-top:7px">规则：需在截止日前、合同剩 1–2 年、无待处理选项且有伯德权；续约从当前合同结束后生效。报价接近要价会接受，偏低会还价或拒绝。</div>' +
        (ui.contractResult ? '<div class="fo27-decision ' + (ui.contractResult.status === 'accepted' ? 'ok' : ui.contractResult.status === 'counter' ? 'warn' : 'no') + '">' + esc(ui.contractResult.msg) + '</div>' : '');
    } else {
      body = info + extLine + '<div class="fo27-empty" style="margin-top:10px">' + esc(check.reason || '该球员当前没有提前续约资格。') + '</div>' +
        '<div class="fo27-sub" style="margin-top:8px">可续约条件：合同剩 1–2 年、无待处理选项、有伯德权、未过截止日、非双向/困难特例/十天合同、非裁掉重签。' + (fx ? ' 球探预估浮动 ±' + Math.round(14 - 7 * staffPctLocal(fx.ratings.chiefScout)) : '') + '</div>' +
        (ui.contractResult ? '<div class="fo27-decision ' + (ui.contractResult.status === 'accepted' ? 'ok' : ui.contractResult.status === 'counter' ? 'warn' : 'no') + '">' + esc(ui.contractResult.msg) + '</div>' : '');
    }
    return '<div class="fo27-panel fo27-contract-panel"><div class="fo27-panel-h"><b>提前续约详情</b><span class="fo27-spacer"></span><span class="fo27-sub">不可切换球队</span></div>' +
      '<div class="fo27-panel-b">' + hero + body + '</div></div>';
  }

  /* ============================== 4. 总经理 ============================== */

  function pageGM() {
    var ev = FO.ownerEvaluation(fo);
    var band = ev.band;
    var attrs = FO.GM_ATTRIBUTES.map(function (a) {
      var lv = fo.gm.attributes[a.key], cost = FO.gmUpgradeCost(lv);
      return '<div class="fo27-attr-row"><div><b>' + esc(a.label) + '</b><small>' + esc(a.desc) + '</small></div>' +
        '<div class="fo27-pips">' + [1, 2, 3, 4, 5].map(function (i) { return '<i class="' + (i <= lv ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
        '<b class="fo27-sub">Lv ' + lv + ' / 5</b>' +
        '<button class="fo27-btn ghost sm" type="button" data-fo27-act="upgrade" data-key="' + a.key + '"' + (lv >= 5 || fo.gm.xp < cost ? ' disabled' : '') + '>' + (lv >= 5 ? '满级' : '升级 ' + cost + ' XP') + '</button></div>';
    }).join('');
    var perks = FO.GM_PERKS.map(function (p) {
      var owned = fo.gm.perks.indexOf(p.key) >= 0;
      return '<div class="fo27-attr-row"><div><b>' + esc(p.label) + '</b><small>' + esc(p.desc) + '</small></div>' +
        '<div>' + chip(owned ? '已解锁' : '未解锁', owned ? 'green' : '') + '</div>' +
        '<b class="fo27-sub">' + (owned ? '已拥有' : p.cost + ' XP') + '</b>' +
        '<button class="fo27-btn ghost sm" type="button" data-fo27-act="perk" data-key="' + p.key + '"' + (owned || fo.gm.xp < p.cost ? ' disabled' : '') + '>' + (owned ? '已拥有' : '解锁') + '</button></div>';
    }).join('');

    return pageHead('总经理', 'GM · 老板信任、属性与特长',
      '<span class="fo27-chip gold">XP ' + fo.gm.xp + '</span><span class="fo27-chip">Lv ' + fo.gm.level + '</span>' +
      '<button class="fo27-btn sm ad-use" type="button" data-fo27-act="gm-xp">增加经验 4 点</button>') +
      '<div class="fo27-gm">' +
        '<div class="fo27-stack"><div class="fo27-panel"><div class="fo27-panel-h"><b>老板信任</b><span class="fo27-spacer"></span><span class="fo27-sub">' + esc(band.label) + '</span></div><div class="fo27-panel-b">' +
          '<div class="fo27-trust-big"><b style="color:' + band.color + '">' + ev.score + '</b><div><span>' + esc(band.label) + '</span><small>目标 ' + ev.goalWins + ' 胜 · 胜率 ' + (ev.winPct * 100).toFixed(0) + '% · 净收入 ' + money(ev.net) + '</small></div></div>' +
          bar(ev.score, 100, 'gold') +
          '<div class="fo27-trust-list"><div><span>球员</span><b>' + Math.round(fo.trust.players) + '</b></div><div><span>经纪人</span><b>' + Math.round(fo.trust.agents) + '</b></div>' +
          '<div><span>球迷</span><b>' + Math.round(fo.trust.fans) + '</b></div><div><span>GM XP</span><b>' + fo.gm.xp + '</b></div></div>' +
          '<div class="fo27-sub" style="margin-top:8px">' + (ev.fired ? '老板耐心耗尽。' : ev.warning ? '进入热座，需要连胜或补强。' : '帅位安全，按计划推进。') + '</div>' +
        '</div></div></div>' +
        '<div class="fo27-stack"><div class="fo27-panel flush"><div class="fo27-panel-h"><b>GM 属性</b><span class="fo27-spacer"></span><span class="fo27-sub">升级消耗 XP</span></div><div class="fo27-attr-list">' + attrs + '</div></div>' +
          '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>GM 特长</b><span class="fo27-spacer"></span><span class="fo27-sub">XP 解锁</span></div><div class="fo27-attr-list">' + perks + '</div></div></div>' +
      '</div>';
  }

  /* ============================== 5. 财务 ============================== */

  function pageFinance() {
    var f = FO.seasonFinance(fo);
    var g = FO.gameRevenue(fo);
    var sh = FO.capSheet(fo);
    var tax = FO.taxBill(fo);
    var body = ui.financeTab === 'pricing' ? financePricing(g, sh, tax) : ui.financeTab === 'history' ? financeHistory() : financeBudget(f, sh, tax);

    return pageHead('财务', 'FINANCE · 预算 / 定价 / 历史',
      '<span class="fo27-chip ' + (f.net >= 0 ? 'green' : 'red') + '">赛季净额 ' + money(f.net) + '</span>') +
      '<div class="fo27-fin-strip">' +
        metric('预计收入', money(f.revenue), 'fo27-ok') +
        metric('总支出', money(f.expenses), 'fo27-warn') +
        metric('净收入', money(f.net), f.net >= 0 ? 'fo27-ok' : 'fo27-no') +
        metric('奢侈税', money(tax.bill), tax.bill ? 'fo27-no' : '') +
        '<div class="fo27-ticket"><label>平均票价</label><input id="fo27Ticket" type="range" min="' + ticketBand().min + '" max="' + ticketBand().max + '" step="1" value="' + fo.finances.ticket + '"><b id="fo27TicketVal">$' + fo.finances.ticket + '</b></div>' +
      '</div>' +
      '<div class="fo27-tabs">' +
        '<button type="button" class="' + (ui.financeTab === 'budget' ? 'on' : '') + '" data-fo27-finance="budget">预算</button>' +
        '<button type="button" class="' + (ui.financeTab === 'pricing' ? 'on' : '') + '" data-fo27-finance="pricing">定价</button>' +
        '<button type="button" class="' + (ui.financeTab === 'history' ? 'on' : '') + '" data-fo27-finance="history">历史</button>' +
      '</div>' + body;
  }

  function financeBudget(f, sh, tax) {
    var budget = fo.finances.budget || {};
    var rows = Object.keys(BUDGET_LABELS).map(function (k) {
      var item = BUDGET_LABELS[k];
      return '<div class="fo27-budget-row"><div><b>' + esc(item[0]) + '</b><small>' + esc(item[1]) + '</small></div>' +
        '<input type="number" min="0" max="' + Math.max(1, Math.round(60 * mScale())) + '" step="1" value="' + (budget[k] || 0) + '" data-fo27-budget="' + k + '">' +
        '<em>' + money(budget[k] || 0) + '</em></div>';
    }).join('');
    var expenseRows = [
      ['球员薪资', f.payroll], ['员工薪资', f.staff], ['运营预算', f.ops], ['差旅', f.travel], ['奢侈税', f.tax]
    ].map(function (r) { return '<tr><td class="l">' + r[0] + '</td><td>' + money(r[1]) + '</td></tr>'; }).join('');
    var revenueRows = [
      ['主场门票', f.gate], ['赞助', f.sponsorship], ['联盟分成', f.shared], ['全国转播', f.nationalTV], ['季后赛奖金', f.playoffBonus]
    ].map(function (r) { return '<tr><td class="l">' + r[0] + '</td><td class="fo27-ok">' + money(r[1]) + '</td></tr>'; }).join('');

    return '<div class="fo27-fin-grid">' +
      '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>赛季收支</b><span class="fo27-spacer"></span><span class="fo27-sub">41 个主场</span></div>' +
        '<div class="fo27-panel-b" style="padding:0"><table class="fo27-table tight"><thead><tr><th class="l">收入项</th><th>金额</th></tr></thead><tbody>' + revenueRows +
          '<tr class="fo27-total"><td class="l">收入合计</td><td>' + money(f.revenue) + '</td></tr></tbody></table>' +
          '<table class="fo27-table tight" style="margin-top:2px"><thead><tr><th class="l">支出项</th><th>金额</th></tr></thead><tbody>' + expenseRows +
          '<tr class="fo27-total"><td class="l">支出合计</td><td>' + money(f.expenses) + '</td></tr></tbody></table></div></div>' +
      '<div class="fo27-stack"><div class="fo27-panel flush"><div class="fo27-panel-h"><b>运营预算</b><span class="fo27-spacer"></span><span class="fo27-sub">可直接调整</span></div>' + rows + '</div>' +
        '<div class="fo27-panel"><div class="fo27-panel-h"><b>工资帽 / 税线</b><span class="fo27-spacer"></span><span class="fo27-sub">' + esc(sh.statusCn) + '</span></div><div class="fo27-panel-b">' +
          '<div class="fo27-kv" style="margin-top:0"><div><span>薪资总额</span><b>' + money(sh.payroll) + '</b></div><div><span>空间</span><b class="' + (sh.space >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + money(sh.space) + '</b></div>' +
          '<div><span>工资帽</span><b>' + money(sh.cap) + '</b></div><div><span>税线</span><b>' + (sh.tax ? money(sh.tax) : '无') + '</b></div>' +
          '<div><span>第一土豪线</span><b>' + money(sh.firstApron) + '</b></div><div><span>第二土豪线</span><b>' + money(sh.secondApron) + '</b></div></div>' +
          (tax.brackets.length ? '<div class="fo27-sub" style="margin-top:6px">' + tax.brackets.map(function (b) { return b.from.toFixed(1) + '→' + b.to.toFixed(1) + 'M · ' + b.rate.toFixed(1) + '× · ' + money(b.amount); }).join('<br>') + '</div>' : '<div class="fo27-sub" style="margin-top:6px">未超过奢侈税线。</div>') +
        '</div></div></div></div>';
  }

  function financePricing(g, sh, tax) {
    return '<div class="fo27-fin-grid">' +
      '<div class="fo27-panel"><div class="fo27-panel-h"><b>单场收入</b><span class="fo27-spacer"></span><span class="fo27-sub">上座 ' + g.attendance.toLocaleString() + ' 人</span></div><div class="fo27-panel-b">' +
        '<div class="fo27-kv" style="margin-top:0"><div><span>门票</span><b>' + money(g.tickets) + '</b></div><div><span>餐饮</span><b>' + money(g.concessions) + '</b></div>' +
        '<div><span>商品</span><b>' + money(g.merch) + '</b></div><div><span>停车</span><b>' + money(g.parking) + '</b></div></div>' +
        '<div class="fo27-panel-h" style="margin:9px -10px 7px;padding:0 10px"><b>单场合计</b><span class="fo27-spacer"></span><b class="fo27-gold">' + money(g.total) + '</b></div>' +
        '<div class="fo27-sub">按当前票价，41 个主场门票约 ' + money(g.total * 41) + '；票价越高上座越低。</div>' +
      '</div></div>' +
      '<div class="fo27-stack"><div class="fo27-panel"><div class="fo27-panel-h"><b>票价弹性</b><span class="fo27-spacer"></span><span class="fo27-sub">$' + fo.finances.ticket + '</span></div><div class="fo27-panel-b">' +
        '<div class="fo27-sub">当前上座 ' + g.attendance.toLocaleString() + ' / ' + FO.FIN.capacity.toLocaleString() + '，上座率 ' + pct(g.attendance / FO.FIN.capacity) + '。</div>' +
        '<div style="margin-top:8px">' + bar(g.attendance, FO.FIN.capacity, 'gold') + '</div>' +
        '<div class="fo27-kv"><div><span>每场上座</span><b>' + g.attendance.toLocaleString() + '</b></div><div><span>票价</span><b>$' + fo.finances.ticket + '</b></div></div>' +
      '</div></div>' +
      '<div class="fo27-panel"><div class="fo27-panel-h"><b>税与空间</b><span class="fo27-spacer"></span><span class="fo27-sub">' + esc(sh.statusCn) + '</span></div><div class="fo27-panel-b">' +
        '<div class="fo27-kv" style="margin-top:0"><div><span>薪资</span><b>' + money(sh.payroll) + '</b></div><div><span>空间</span><b class="' + (sh.space >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + money(sh.space) + '</b></div>' +
        '<div><span>税单</span><b class="' + (tax.bill ? 'fo27-no' : '') + '">' + money(tax.bill) + '</b></div><div><span>重复税</span><b>' + (tax.repeater ? '是 ×1.25' : '否') + '</b></div></div>' +
      '</div></div></div></div>';
  }

  function financeHistory() {
    var hist = (fo.finances.history || []).slice(0, 16);
    var rows = hist.length ? hist.map(function (h) {
      return '<tr><td class="l">' + seasonTag(h.season) + (h.day === 999 ? ' · 结算' : ' · D' + h.day) + '</td><td class="l">' + esc(h.type || '主场') + '</td>' +
        '<td>' + (h.attendance ? Number(h.attendance).toLocaleString() : '—') + '</td><td class="fo27-ok">' + money(h.revenue) + '</td><td class="fo27-warn">' + money(h.cost) + '</td>' +
        '<td class="' + (h.net >= 0 ? 'fo27-ok' : 'fo27-no') + '">' + money(h.net) + '</td></tr>';
    }).join('') : '<tr><td class="l" colspan="6"><span class="fo27-sub">还没有比赛或结算记录。</span></td></tr>';
    return '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>财务历史</b><span class="fo27-spacer"></span><span class="fo27-sub">最近 ' + hist.length + ' 条</span></div>' +
      '<div class="fo27-table-wrap" style="max-height:calc(100vh - 330px)"><table class="fo27-table"><thead><tr><th class="l">时间</th><th class="l">类型</th><th>上座</th><th>收入</th><th>成本</th><th>净额</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  /* ============================== 6. 球队搬迁 ============================== */

  function pageRelocation() {
    var q = FO.relocationQuote(fo, ui.city, ui.stadium);
    var t = fo.teams.filter(function (x) { return x.abbr === fo.userTeam; })[0];
    var cityRows = FO.CITIES.map(function (c) {
      return '<div class="fo27-city-row ' + (c.key === ui.city ? 'on' : '') + '" data-fo27-city="' + esc(c.key) + '">' +
        '<div><b>' + esc(c.name) + '</b><small>球迷基础 ' + c.fans + '</small></div>' +
        '<div class="fo27-end"><b>市场 ' + c.market.toFixed(1) + '</b><span>' + money(c.cost * (fo.relocationScale || 1)) + '</span></div></div>';
    }).join('');

    return pageHead('球队搬迁', 'RELOCATION · 城市市场 / 球馆容量 / 老板批准',
      '<span class="fo27-chip ' + (q.can ? 'green' : 'red') + '">' + (q.can ? '可提交' : '条件不足') + '</span>') +
      '<div class="fo27-reloc">' +
        '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>候选城市</b><span class="fo27-spacer"></span><span class="fo27-sub">市场 / 成本</span></div>' +
          '<div class="fo27-city-list">' + cityRows + '</div></div>' +
        '<div class="fo27-stack"><div class="fo27-panel"><div class="fo27-panel-h"><b>当前主场</b><span class="fo27-spacer"></span><span class="fo27-sub">市场 ' + (t ? t.market.toFixed(1) : '—') + '</span></div><div class="fo27-panel-b">' +
          '<div class="fo27-kv" style="margin-top:0"><div><span>城市</span><b>' + esc(t ? t.city : '—') + '</b></div><div><span>球馆</span><b>' + esc(t ? t.stadium : '—') + '</b></div>' +
          '<div><span>可用现金</span><b class="' + (fo.money >= q.cost ? 'fo27-ok' : 'fo27-no') + '">' + money(fo.money) + '</b></div><div><span>搬迁成本</span><b>' + money(q.cost) + '</b></div></div>' +
        '</div></div>' +
        '<div class="fo27-panel"><div class="fo27-panel-h"><b>选择城市与球馆</b><span class="fo27-spacer"></span><span class="fo27-sub">成本 / 收益 / 支持度</span></div><div class="fo27-panel-b">' +
          '<div class="fo27-form"><label>城市<select data-fo27-change="city">' + cityOptions(ui.city) + '</select></label>' +
          '<label>球馆<select data-fo27-change="stadium">' + stadiumOptions(ui.stadium) + '</select></label></div>' +
          '<div class="fo27-kv" style="margin-top:8px"><div><span>城市市场</span><b>' + q.city.market.toFixed(1) + '</b></div><div><span>球馆容量</span><b>' + q.stadium.capacity.toLocaleString() + '</b></div>' +
          '<div><span>收入提升</span><b class="fo27-ok">' + money(q.revenueBoost) + ' / 季</b></div><div><span>老板支持度</span><b class="' + (q.approval >= 55 ? 'fo27-ok' : 'fo27-no') + '">' + q.approval + ' / 100</b></div></div>' +
          '<div class="fo27-sub" style="margin-top:7px">' + q.reasons.map(esc).join('；') + '</div>' +
          '<div class="fo27-form-actions"><button class="fo27-btn primary" type="button" data-fo27-act="relocate"' + (q.can ? '' : ' disabled') + '>提交搬迁</button></div>' +
          (ui.relocationResult ? '<div class="fo27-decision ' + (ui.relocationResult.ok ? 'ok' : 'no') + '">' + esc(ui.relocationResult.msg) + '</div>' : '') +
        '</div></div></div>' +
        '<div class="fo27-panel"><div class="fo27-panel-h"><b>报价预览</b><span class="fo27-spacer"></span><span class="fo27-sub">' + esc(q.city.name) + '</span></div><div class="fo27-panel-b fo27-quote">' +
          '<div class="fo27-quote-big"><span>搬迁总成本</span><b>' + money(q.cost) + '</b></div>' +
          '<div class="fo27-kv" style="margin-top:0"><div><span>球馆</span><b>' + esc(q.stadium.name) + '</b></div><div><span>容量</span><b>' + q.stadium.capacity.toLocaleString() + '</b></div>' +
          '<div><span>市场</span><b>' + q.city.market.toFixed(1) + '</b></div><div><span>球迷</span><b>' + q.city.fans + '</b></div>' +
          '<div><span>收入提升</span><b class="fo27-ok">' + money(q.revenueBoost) + '</b></div><div><span>支持度</span><b>' + q.approval + '</b></div></div>' +
          '<div class="fo27-sub" style="margin-top:8px">搬迁会重置球迷基础与部分本地赞助；仅当搬迁标记为已完成时才写回球队城市。</div>' +
        '</div></div>' +
      '</div>';
  }

  /* ============================== 7. 联盟变更 ============================== */

  function pageRules() {
    var weights = FO.proposalWeights();
    var max = Math.max.apply(null, weights.map(function (w) { return w.weight; }));
    var wrows = weights.map(function (w) {
      return '<div class="fo27-weight"><span>' + esc(w.label) + '</span>' + bar(w.weight / max * 100, 100, 'gold') + '<b>' + (w.weight * 100).toFixed(0) + '%</b></div>';
    }).join('');
    var active = ui.rulesTab !== 'history';
    var body;
    if (active) {
      var proposals = (fo.rules.proposals || []).filter(function (p) { return p.status === 'pending'; });
      body = proposals.length ? proposals.map(function (p) { return proposalHtml(p); }).join('') : '<div class="fo27-empty">还没有待投票提案。</div>';
    } else {
      var hist = (fo.rules.history || []).slice(0, 18);
      body = hist.length ? '<div class="fo27-table-wrap" style="max-height:calc(100vh - 330px)"><table class="fo27-table"><thead><tr><th class="l">赛季</th><th class="l">提案</th><th>赞成</th><th>反对</th><th class="l">结果</th></tr></thead><tbody>' +
        hist.map(function (h) { return '<tr><td class="l">' + seasonTag(h.season) + '</td><td class="l">' + esc(h.title) + '</td><td class="fo27-ok">' + h.yes + '</td><td class="fo27-no">' + h.no + '</td><td class="l">' + chip(h.status === 'approved' ? '通过' : '否决', h.status === 'approved' ? 'green' : 'red') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '<div class="fo27-empty">还没有表决记录。</div>';
    }

    return pageHead('联盟变更', 'LEAGUE MEETINGS · 30 队投票 · 23 票通过',
      '<button class="fo27-btn primary" type="button" data-fo27-act="proposal">生成一条</button>') +
      '<div class="fo27-rules">' +
        '<div class="fo27-stack"><div class="fo27-panel flush"><div class="fo27-panel-h"><b>提案生成权重</b><span class="fo27-spacer"></span><span class="fo27-sub">按类别加权</span></div>' + wrows + '</div>' +
          '<div class="fo27-panel"><div class="fo27-panel-b"><div class="fo27-sub">劳资协议/选秀最常出现，比赛规则最少；每次先抽类别，再抽具体模板。</div></div></div></div>' +
        '<div class="fo27-panel flush"><div class="fo27-panel-h"><b>联盟会议</b><span class="fo27-spacer"></span>' +
          '<button class="fo27-btn ghost sm" type="button" data-fo27-rules-tab="active" ' + (active ? 'style="color:var(--fo-gold2);border-color:rgba(214,179,106,.4)"' : '') + '>待投票</button>' +
          '<button class="fo27-btn ghost sm" type="button" data-fo27-rules-tab="history" ' + (!active ? 'style="color:var(--fo-gold2);border-color:rgba(214,179,106,.4)"' : '') + '>表决记录</button>' +
        '</div>' + body + '</div>' +
      '</div>';
  }

  function proposalHtml(p) {
    var status = p.status === 'pending' ? chip('待投票', 'orange') : p.status === 'approved' ? chip('已通过', 'green') : chip('已否决', 'red');
    var total = Math.max(1, p.votesFor + p.votesAgainst);
    return '<div class="fo27-proposal"><div class="fo27-proposal-top">' + chip(p.categoryLabel, 'gold') + status + '<span class="fo27-sub">' + esc(p.id) + ' · ' + seasonTag(p.season) + '</span></div>' +
      '<b>' + esc(p.title) + '</b><p>' + esc(p.desc) + '</p><div class="fo27-effect">' + esc(p.effect) + '</div>' +
      (p.status === 'pending' ?
        '<div class="fo27-form-actions"><button class="fo27-btn primary sm" type="button" data-fo27-act="vote-yes" data-id="' + esc(p.id) + '">投赞成</button>' +
        '<button class="fo27-btn ghost sm" type="button" data-fo27-act="vote-no" data-id="' + esc(p.id) + '">投反对</button></div>' :
        '<div class="fo27-votes">' + p.votesFor + ' 赞成 · ' + p.votesAgainst + ' 反对 · 门槛 ' + p.threshold + ' · ' + Math.round(p.votesFor / total * 100) + '% 支持</div>') +
      '</div>';
  }

  /* ============================== 事件 ============================== */

  function bind(container) {
    container.querySelectorAll('[data-fo27-page]').forEach(function (b) {
      b.onclick = function () {
        var target = pageMeta(b.dataset.fo27Page);
        if (target && target.view) {
          if (root.__NBA_NAV__ && typeof root.__NBA_NAV__.go === 'function') root.__NBA_NAV__.go(target.view);
          else if (root.toast) root.toast('页面导航未加载');
          return;
        }
        ui.page = b.dataset.fo27Page;
        ui.editPlayer = null;
        render(container, ctx.S, ctx.opts);
      };
    });
    container.querySelectorAll('[data-fo27-sort]').forEach(function (th) {
      th.onclick = function () { cycleRosterSort(th.dataset.fo27Sort); };
    });
    container.querySelectorAll('[data-fo27-edit-attr]').forEach(function (b) {
      b.onclick = function () { editAttribute(b.dataset.fo27EditAttr); };
    });
    container.querySelectorAll('[data-fo27-edit-tendency]').forEach(function (b) {
      b.onclick = function () { editTendency(b.dataset.fo27EditTendency); };
    });
    container.querySelectorAll('[data-fo27-edit-badge]').forEach(function (b) {
      b.onclick = function () { editBadge(b.dataset.fo27EditBadge); };
    });
    container.querySelectorAll('[data-fo27-edit-body]').forEach(function (b) {
      b.onclick = function () { editBody(b.dataset.fo27EditBody, Number(b.dataset.dir)); };
    });
    container.querySelectorAll('[data-fo27-roster-tab]').forEach(function (b) {
      b.onclick = function () { ui.rosterTab = b.dataset.fo27RosterTab; render(container, ctx.S, ctx.opts); };
    });
    container.querySelectorAll('[data-fo27-roster-team]').forEach(function (el) {
      el.onchange = function () {
        ui.rosterTeam = el.value;
        ui.selected = null;
        render(container, ctx.S, ctx.opts);
      };
    });
    container.querySelectorAll('[data-fo27-team-step]').forEach(function (b) {
      b.onclick = function () {
        var list = fo.teams.slice().sort(function (a, c) {
          return (a.city + a.name).localeCompare(c.city + c.name, 'zh');
        });
        var dir = Number(b.dataset.fo27TeamStep) < 0 ? -1 : 1;
        var at = -1;
        for (var i = 0; i < list.length; i++) if (list[i].abbr === (ui.rosterTeam || fo.userTeam)) at = i;
        if (at < 0) at = 0;
        ui.rosterTeam = list[(at + dir + list.length) % list.length].abbr;
        ui.selected = null;
        render(container, ctx.S, ctx.opts);
      };
    });
    container.querySelectorAll('[data-fo27-pos-step]').forEach(function (b) {
      b.onclick = function () {
        var dir = Number(b.dataset.fo27PosStep) < 0 ? -1 : 1;
        var at = ROSTER_POS.indexOf(ui.rosterPos || 'all');
        if (at < 0) at = 0;
        ui.rosterPos = ROSTER_POS[(at + dir + ROSTER_POS.length) % ROSTER_POS.length];
        ui.selected = null;
        render(container, ctx.S, ctx.opts);
      };
    });
    container.querySelectorAll('[data-fo27-player]').forEach(function (tr) {
      tr.onclick = function () { ui.selected = tr.dataset.fo27Player; render(container, ctx.S, ctx.opts); };
    });
    container.querySelectorAll('[data-fo27-fa]').forEach(function (tr) {
      tr.onclick = function () { ui.fa = tr.dataset.fo27Fa; ui.offerSalary = 0; ui.contractResult = null; render(container, ctx.S, ctx.opts); };
    });
    container.querySelectorAll('[data-fo27-team]').forEach(function (row) {
      row.onclick = function () { ui.tradeTeam = row.dataset.fo27Team; ui.get = []; ui.getPicks = []; ui.tradeResult = null; render(container, ctx.S, ctx.opts); };
    });
    var tradeSearch = container.querySelector('[data-fo27-trade-search]');
    if (tradeSearch) {
      tradeSearch.oninput = function () {
        var q = tradeSearch.value.trim().toLowerCase();
        container.querySelectorAll('.fo27-check').forEach(function (row) {
          var hit = !q || (row.textContent || '').toLowerCase().indexOf(q) >= 0;
          row.style.display = hit ? '' : 'none';
        });
      };
    }
    container.querySelectorAll('[data-fo27-city]').forEach(function (row) {
      row.onclick = function () {
        ui.city = row.dataset.fo27City;
        if (ui.city !== 'atlanta' && ui.stadium === 'statefarm') ui.stadium = 'newarena';
        ui.relocationResult = null; render(container, ctx.S, ctx.opts);
      };
    });
    container.querySelectorAll('[data-fo27-finance]').forEach(function (b) {
      b.onclick = function () { ui.financeTab = b.dataset.fo27Finance; render(container, ctx.S, ctx.opts); };
    });
    container.querySelectorAll('[data-fo27-rules-tab]').forEach(function (b) {
      b.onclick = function () { ui.rulesTab = b.dataset.fo27RulesTab; render(container, ctx.S, ctx.opts); };
    });
    container.querySelectorAll('[data-fo27-check]').forEach(function (cb) {
      cb.onchange = function () {
        var arr = cb.dataset.fo27Check === 'give' ? ui.give : ui.get;
        var i = arr.indexOf(cb.dataset.name);
        if (cb.checked && i < 0) arr.push(cb.dataset.name);
        if (!cb.checked && i >= 0) arr.splice(i, 1);
        ui.tradeResult = null;
        render(container, ctx.S, ctx.opts);
      };
    });
    container.querySelectorAll('[data-fo27-pick]').forEach(function (btn) {
      btn.onclick = function (e) {
        if (e) e.preventDefault();
        var arr = btn.dataset.fo27PickSide === 'give' ? ui.givePicks : ui.getPicks;
        var key = btn.dataset.fo27Pick;
        var i = arr.indexOf(key);
        if (i >= 0) arr.splice(i, 1); else arr.push(key);
        ui.tradeResult = null;
        render(container, ctx.S, ctx.opts);
      };
    });
    container.querySelectorAll('[data-fo27-change]').forEach(function (el) {
      el.onchange = function () {
        if (el.dataset.fo27Change === 'team') {
          ui.tradeTeam = el.value; ui.get = []; ui.getPicks = []; ui.tradeResult = null; render(container, ctx.S, ctx.opts);
        } else if (el.dataset.fo27Change === 'city') {
          ui.city = el.value;
          if (ui.city !== 'atlanta' && ui.stadium === 'statefarm') ui.stadium = 'newarena';
          ui.relocationResult = null; render(container, ctx.S, ctx.opts);
        } else if (el.dataset.fo27Change === 'stadium') {
          ui.stadium = el.value; ui.relocationResult = null; render(container, ctx.S, ctx.opts);
        }
      };
    });
    container.querySelectorAll('[data-fo27-budget]').forEach(function (el) {
      el.onchange = function () {
        FO.setBudget(fo, el.dataset.fo27Budget, el.value);
        after('预算已更新：' + (BUDGET_LABELS[el.dataset.fo27Budget] || [el.dataset.fo27Budget])[0]);
      };
    });
    container.querySelectorAll('[data-fo27-act]').forEach(function (b) {
      b.onclick = function () { action(b.dataset.fo27Act, b); };
    });
    var salary = container.querySelector('#fo27Salary');
    var salaryRange = container.querySelector('#fo27SalaryRange');
    var salaryShow = container.querySelector('#fo27SalaryShow');
    if (salary && salaryRange) {
      var minSalary = Number(salaryRange.min), maxSalary = Number(salaryRange.max);
      var syncSalary = function (fromRange, formatNumber) {
        var value = fromRange ? Number(salaryRange.value) : Number(salary.value);
        if (!isFinite(value)) value = fromRange ? minSalary : (Number(ui.offerSalary) || minSalary);
        value = Math.max(minSalary, Math.min(maxSalary, value));
        if (fromRange) salary.value = value.toFixed(2);
        else salaryRange.value = String(value);
        if (formatNumber && !fromRange) salary.value = value.toFixed(2);
        if (salaryShow) salaryShow.textContent = money(value, 2);
        ui.offerSalary = Math.round(value * 100) / 100;
      };
      salary.oninput = function () { syncSalary(false, false); };
      salary.onchange = function () { syncSalary(false, true); };
      salaryRange.oninput = function () { syncSalary(true, false); };
      syncSalary(false, false);
    }
    var ticket = container.querySelector('#fo27Ticket');
    if (ticket) {
      ticket.oninput = function () {
        var out = container.querySelector('#fo27TicketVal');
        if (out) out.textContent = '$' + ticket.value;
      };
      ticket.onchange = function () {
        FO.setTicket(fo, ticket.value);
        after('票价已调整为 $' + fo.finances.ticket);
      };
    }
  }

  function action(act, el) {
    var p;
    if (act === 'edit-player') {
      p = selectedPlayer();
      if (!p) return;
      var editTarget = p;
      adUnlock('editPlayer', '修改球员', function () {
        ui.editPlayer = editTarget.n;
        grantEditPoints(editTarget, 10);
        persistPoints(editTarget);
        render(ctx.container, ctx.S, ctx.opts);
      });
      return;
    }
    if (act === 'close-editor') {
      ui.editPlayer = null;
      render(ctx.container, ctx.S, ctx.opts);
      return;
    }
    if (act === 'goto-trade') {
      if (ui.rosterTeam && ui.rosterTeam !== fo.userTeam) {
        ui.tradeTeam = ui.rosterTeam;
        ui.get = [];
        ui.getPicks = [];
      }
      ui.page = 'trade';
      render(ctx.container, ctx.S, ctx.opts);
      return;
    }
    if (act === 'trade-finder') {
      if (root.openTradeFinder) root.openTradeFinder();
      else if (root.toast) root.toast('交易搜索器未加载');
      return;
    }
    if (act === 'goto-roster') {
      ui.page = 'roster';
      render(ctx.container, ctx.S, ctx.opts);
      return;
    }
    if (act === 'shop') {
      p = selectedPlayer();
      if (!p) return;
      if (ui.give.indexOf(p.n) < 0) ui.give.push(p.n);
      ui.page = 'trade';
      ui.tradeResult = null;
      render(ctx.container, ctx.S, ctx.opts);
      return;
    }
    if (act === 'eval') {
      ui.tradeResult = FO.tradeDecision(fo, ui.tradeTeam,
        ui.give.concat(pickAssets(ui.givePicks)),
        ui.get.concat(pickAssets(ui.getPicks)));
      render(ctx.container, ctx.S, ctx.opts);
      return;
    }
    if (act === 'execute') {
      var tr = FO.executeTrade(fo, ui.tradeTeam,
        ui.give.concat(pickAssets(ui.givePicks)),
        ui.get.concat(pickAssets(ui.getPicks)));
      ui.tradeResult = tr.decision;
      if (tr.ok) { ui.give = []; ui.get = []; ui.givePicks = []; ui.getPicks = []; }
      after(tr.msg);
      return;
    }
    if (act === 'force') {
      var tradeTeam = ui.tradeTeam;
      var giveList = ui.give.concat(pickAssets(ui.givePicks));
      var getList = ui.get.concat(pickAssets(ui.getPicks));
      adUnlock('forceTrade', '强制交易', function () {
        var ft = FO.forceTrade(fo, tradeTeam, giveList, getList);
        ui.tradeResult = ft.decision;
        if (ft.ok) { ui.give = []; ui.get = []; ui.givePicks = []; ui.getPicks = []; }
        after(ft.msg);
      });
      return;
    }
    if (act === 'select-extension') {
      ui.fa = el.dataset.name;
      ui.offerSalary = 0;
      ui.offerOption = 'NO_OPTION';
      ui.offerNtc = false;
      ui.contractResult = null;
      after('已选择 ' + el.dataset.name);
      return;
    }
    if (act === 'extend') {
      p = ui.fa ? FO.playerByName(fo, ui.fa) : null;
      if (!p) return;
      var es = Number((ctx.container.querySelector('#fo27Salary') || {}).value || 0);
      var ey = Number((ctx.container.querySelector('#fo27Years') || {}).value || 1);
      var eo = (ctx.container.querySelector('#fo27Option') || {}).value || 'NO_OPTION';
      var en = !!(ctx.container.querySelector('#fo27Ntc') || {}).checked;
      var er = FO.extendPlayer(fo, p.n, { salary: es, years: ey, optionType: eo, noTradeClause: en });
      ui.contractResult = er.result || { status: er.ok ? 'accepted' : 'rejected', msg: er.msg };
      after(er.msg);
      return;
    }
    if (act === 'offer') {
      p = ui.fa ? FO.playerByName(fo, ui.fa) : null;
      if (!p) return;
      var salary = Number((ctx.container.querySelector('#fo27Salary') || {}).value || 0);
      var years = Number((ctx.container.querySelector('#fo27Years') || {}).value || 1);
      var bonus = Number((ctx.container.querySelector('#fo27Bonus') || {}).value || 0);
      var r = FO.negotiateFA(fo, p, { salary: salary, years: years, bonus: bonus });
      ui.contractResult = r;
      if (r.status === 'accepted') {
        FO.signFA(fo, p.n, r.offer);
        after('签约完成：' + p.n);
      } else {
        after(r.msg);
      }
      return;
    }
    if (act === 'renew-staff') {
      var rn = FO.renewStaff(fo, el.dataset.staff || 'coach');
      after(rn.msg);
      return;
    }
    if (act === 'fire-staff') {
      var fireKey = el.dataset.staff || '';
      var firePerson = FO.staffPersonOf(fo, fireKey);
      if (!firePerson || FO.isVacant(firePerson)) return;
      var doFire = function () {
        var rf = FO.fireStaff(fo, fireKey);
        after(rf.msg);
      };
      if (window.muConfirm) {
        window.muConfirm({
          title: '解雇 ' + (firePerson.name || '该员工') + '？',
          message: '岗位会立即空缺，员工效果归零。',
          okText: '解雇'
        }).then(function (ok) { if (ok) doFire(); });
      } else if (confirm('解雇 ' + (firePerson.name || '该员工') + '？岗位会立即空缺，员工效果归零。')) {
        doFire();
      }
      return;
    }
    if (act === 'hire-staff') {
      var rh = FO.hireStaff(fo, el.dataset.id || '');
      after(rh.msg);
      return;
    }
    if (act === 'goto-staff-market') {
      var marketEl = document.getElementById('staffMarket');
      if (marketEl) marketEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (act === 'upgrade') {
      var up = FO.upgradeGM(fo, el.dataset.key);
      after(up.msg);
      return;
    }
    if (act === 'gm-xp') {
      adUnlock('gmXp', '增加经验 4 点', function () {
        var gx = FO.addGMXP(fo, 4);
        after(gx.msg);
      });
      return;
    }
    if (act === 'perk') {
      var un = FO.unlockPerk(fo, el.dataset.key);
      after(un.msg);
      return;
    }
    if (act === 'relocate') {
      var q = FO.executeRelocation(fo, ui.city, ui.stadium);
      ui.relocationResult = { ok: q.ok, msg: q.msg };
      after(q.msg);
      return;
    }
    if (act === 'proposal') {
      var prop = FO.generateProposal(fo);
      ui.rulesTab = 'active';
      after('生成提案：' + prop.title);
      return;
    }
    if (act === 'vote-yes' || act === 'vote-no') {
      var pr = FO.voteProposal(fo, el.dataset.id, act === 'vote-yes');
      ui.rulesTab = 'history';
      after(pr ? (pr.status === 'approved' ? '提案通过' : '提案否决') : '提案不存在');
      return;
    }
  }

  /* 广告解锁入口：完整看完激励视频才执行 fn。
     优先虎扑 vatask 激励视频；不可用时回退 TapTap 广告网关 / 本地 mock。 */
  function adUnlock(key, label, fn) {
    var vt = root.VATASK;
    if (vt && typeof vt.isAvailable === 'function' && vt.isAvailable() && typeof vt.rewardVideo === 'function') {
      vt.rewardVideo(fn, function (msg) { after(msg || '广告未完成，请完整观看后再领取'); });
      return;
    }
    var gate = root.AD_GATE;
    /* file:// 本地调试：明确告知是测试放行 */
    if (gate && typeof gate.isMock === 'function' && gate.isMock()) {
      fn();
      after('本地测试：已跳过广告（广告仅在虎扑 App 内展示）');
      return;
    }
    if (gate && gate.hasTap && typeof gate.unlock === 'function') {
      gate.unlock(key, label, fn);
      return;
    }
    if (root.console && console.warn) console.warn('[AD_GATE] missing, blocked:', key);
    after('未检测到广告组件：请在虎扑 App 内打开');
  }

  function after(msg) {
    if (!ctx.opts.standalone && root.OfficeLeagueBridge && ctx.S) root.OfficeLeagueBridge.sync(fo, ctx.S);
    if (ctx.opts && ctx.opts.afterAction) ctx.opts.afterAction(msg);
    else if (ctx.opts && ctx.opts.after) ctx.opts.after(msg);
  }

  root.OfficeLeagueUI = { render: render };
  // 供 league.html 的交易搜索器调用：套用一笔报价并直接落到交易页
  root.OfficeLeagueUI.applyTradeOffer = function (o) { pendingOffer = o || null; };
})(typeof self !== 'undefined' ? self : this);
