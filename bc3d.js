/* MyNBA 3D broadcast court.
 * A self-contained canvas renderer used by the virtual live broadcast overlay.
 * It draws a perspective arena, five-a-side figures, a live ball, shot arcs,
 * rim/net reactions and broadcast camera feedback without external assets.
 */
(function (global) {
  'use strict';

  var API = {};
  var cv = null, ctx = null, st = null;
  var view = { w: 1200, h: 700, dpr: 1, f: 900 };
  var COURT = { l: 94, w: 50, rim: 41.75, board: 46.6 };
  var HORIZON = 0.585;
  var SKIN = ['#b97854', '#8e573d', '#d39a70', '#6f412f', '#c98b63'];

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function shortName(n) {
    var a = String(n || '').trim().split(/\s+/);
    if (a.length > 2 && /^(jr\.?|sr\.?|ii|iii|iv)$/i.test(a[a.length - 1])) {
      return a[a.length - 2] + ' ' + a[a.length - 1];
    }
    return a.length > 1 ? a[a.length - 1] : (a[0] || '');
  }
  function initials(n) {
    return String(n || '?').trim().split(/\s+/).map(function (x) { return x[0] || ''; }).join('').slice(0, 2).toUpperCase();
  }
  function hash(n) {
    var x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function makeCrowd() {
    var arr = [];
    for (var i = 0; i < 340; i++) {
      arr.push({
        x: hash(i * 1.37 + 2),
        y: 0.035 + hash(i * 2.11 + 8) * 0.335,
        r: 0.7 + hash(i * 3.17 + 5) * 1.7,
        a: 0.16 + hash(i * 4.7 + 3) * 0.42,
        c: i % 11 === 0 ? '#ffd479' : (i % 7 === 0 ? '#86c9d0' : (i % 5 === 0 ? '#c47d80' : '#d7e1e4'))
      });
    }
    return arr;
  }

  function project(x, y, z) {
    var camY = 74, camZ = 66;
    var pitch = Math.atan2(camY, camZ);
    var dy = y - camY, dz = z - camZ;
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var yc = dy * cp - dz * sp;
    var zc = dy * sp + dz * cp;
    var d = Math.max(1, -zc);
    return { x: view.w / 2 + x * view.f / d, y: view.h * HORIZON - yc * view.f / d, d: d, s: view.f / d };
  }

  function toScreen(p) { return project(p[0], p[1], p[2]); }

  function path3(points, close) {
    ctx.beginPath();
    for (var i = 0; i < points.length; i++) {
      var p = toScreen(points[i]);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    if (close !== false) ctx.closePath();
  }

  function line3(a, b, color, width, alpha) {
    var pa = toScreen(a), pb = toScreen(b);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width == null ? 1 : width;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
    ctx.restore();
  }

  function arc3(cx, cz, radius, start, end, color, width, alpha) {
    var pts = [];
    var steps = Math.max(18, Math.round(Math.abs(end - start) * 18));
    for (var i = 0; i <= steps; i++) {
      var a = lerp(start, end, i / steps);
      pts.push([cx + Math.cos(a) * radius, 0, cz + Math.sin(a) * radius]);
    }
    path3(pts, false);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width == null ? 1.5 : width;
    ctx.stroke();
    ctx.restore();
  }

  function circle3(cx, cz, radius, color, width, alpha) {
    arc3(cx, cz, radius, 0, Math.PI * 2, color, width, alpha);
  }

  function fillPoly3(points, fill, stroke, width, alpha) {
    path3(points);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width == null ? 1 : width; ctx.stroke(); }
    ctx.restore();
  }

  function resize() {
    if (!cv) return;
    var r = cv.getBoundingClientRect();
    var w = Math.max(320, Math.round(r.width || cv.clientWidth || 1200));
    var h = Math.max(200, Math.round(r.height || cv.clientHeight || 700));
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    view.w = w; view.h = h; view.dpr = dpr;
    view.f = Math.min(h * 1.55, w * 0.90);
  }

  function buildPlayers(box, game, colors) {
    var players = [];
    function add(list, side) {
      (list || []).slice(0, 5).forEach(function (p, i) {
        var team = side === 'home' ? game.h : game.a;
        players.push({
          name: p.n, short: shortName(p.n), init: initials(p.n), side: side, team: team,
          color: (colors && colors[team]) || '#7ee2a8', skin: SKIN[(i + (side === 'home' ? 1 : 3)) % SKIN.length],
          i: i, x: 0, z: 0, tx: 0, tz: 0, phase: i * 1.7 + (side === 'home' ? 0 : 2.4),
          hot: false, shooting: false
        });
      });
    }
    add(box && box.home, 'home');
    add(box && box.away, 'away');
    return players;
  }

  function basePositions(side) {
    return side === 'home'
      ? [[69, 26], [78, 39], [83, 55], [68, 72], [55, 51]]
      : [[31, 26], [22, 39], [17, 55], [32, 72], [45, 51]];
  }

  function layout(shot) {
    if (!st) return;
    st.eventNo = (st.eventNo || 0) + 1;
    var attack = st.offense === st.game.h ? 'home' : 'away';
    ['home', 'away'].forEach(function (side) {
      var base = basePositions(side);
      var dir = side === 'home' ? 1 : -1;
      st.players.filter(function (p) { return p.side === side; }).forEach(function (p, i) {
        var bp = base[i] || [50, 50];
        var bx = (bp[0] - 50) / 50 * 47;
        var bz = (bp[1] - 50) / 50 * 25;
        var attacking = side === attack;
        var shift = dir * (attacking ? 4.7 : -2.6);
        var jx = (((st.eventNo + i * 3) % 5) - 2) * 0.55;
        var jz = (((st.eventNo + i * 5) % 5) - 2) * 0.8;
        p.tx = clamp(bx + shift + jx, -44, 44);
        p.tz = clamp(bz + jz, -23, 23);
        p.hot = !!(shot && shot.name === p.name);
        p.shooting = false;
      });
    });
  }

  function resetBall() {
    if (!st) return;
    st.shot = null;
    st.players.forEach(function (p) { p.shooting = false; });
    var holder = st.players.filter(function (p) { return p.team === st.offense; })[0] || st.players[0];
    st.ballHolder = holder;
    if (holder) {
      st.ball = { x: holder.x, y: 3.1, z: holder.z, trail: [] };
    }
  }

  function courtCall(text, tone) {
    if (!st || !st.callout || !text) return;
    st.callout.textContent = text;
    st.callout.className = 'bc-court-call ' + (tone || '');
    void st.callout.offsetWidth;
    st.callout.classList.add('on');
    clearTimeout(st.callTimer);
    st.callTimer = setTimeout(function () {
      if (st && st.callout) st.callout.classList.remove('on');
    }, 1050);
  }

  function cancel() {
    if (!st) return;
    st.shot = null;
    if (st.players) st.players.forEach(function (p) { p.shooting = false; });
    resetBall();
  }

  function shoot(shot, speed) {
    if (!st || !shot) return;
    var sign = shot.team === st.game.h ? 1 : -1;
    var dist = clamp(Number(shot.y) || 0.1, 0.035, 0.48);
    var sx = sign * (47 - dist * 94 * 0.5);
    var sz = clamp((Number(shot.x) - 0.5) * 50, -23, 23);
    var shooter = null;
    st.players.forEach(function (p) {
      if (p.name === shot.name && p.team === shot.team) shooter = p;
    });
    if (shooter) {
      shooter.tx = sx; shooter.tz = sz; shooter.shooting = true; shooter.hot = true;
      st.ballHolder = shooter;
    }
    var hoop = { x: sign * COURT.rim, y: 10, z: 0 };
    var start = { x: shooter ? shooter.x : sx, y: 6.4, z: shooter ? shooter.z : sz };
    var dur = clamp((Number(speed) || 380) / 650, 0.46, 0.78);
    st.offense = shot.team;
    st.shot = {
      t: 0, dur: dur, start: start, end: hoop,
      arc: shot.zone === 'three' ? 5.2 : shot.zone === 'mid' ? 3.4 : 2.1,
      made: !!shot.made, zone: shot.zone, name: shot.name, team: shot.team,
      shooter: shooter, done: false, hold: 0, sign: sign
    };
    st.ball = { x: start.x, y: start.y, z: start.z, trail: [] };
    st.net = 0;
    st.netX = hoop.x;
    courtCall(shot.zone === 'three' ? 'THREE!' : shot.zone === 'rim' ? 'RIM ATTACK!' : 'SHOOT!', 'key');
  }

  function update(dt) {
    if (!st) return;
    st.time += dt;
    st.net = Math.max(0, (st.net || 0) - dt * 2.5);
    st.shake = Math.max(0, (st.shake || 0) - dt * 20);
    st.zoom += (1 - st.zoom) * Math.min(1, dt * 5);
    st.camX = Math.sin(st.time * 0.38) * 1.8;
    st.camY = Math.cos(st.time * 0.52) * 1.1;
    st.players.forEach(function (p) {
      var k = Math.min(1, dt * 9);
      p.x += (p.tx - p.x) * k;
      p.z += (p.tz - p.z) * k;
      if (!p.shooting) p.phase += dt * (3.4 + (p.side === 'home' ? 0.3 : 0));
    });
    if (st.shot) {
      var s = st.shot;
      s.t += dt;
      var raw = Math.min(1, s.t / s.dur);
      st.ball.x = lerp(s.start.x, s.end.x, raw);
      st.ball.z = lerp(s.start.z, s.end.z, raw);
      st.ball.y = lerp(s.start.y, s.end.y, raw) + Math.sin(Math.PI * raw) * s.arc;
      st.ball.trail.push({ x: st.ball.x, y: st.ball.y, z: st.ball.z });
      if (st.ball.trail.length > 10) st.ball.trail.shift();
      if (raw >= 1 && !s.done) {
        s.done = true;
        s.hold = 0;
        st.net = s.made ? 1 : 0.35;
        st.shake = s.made ? 8 : 3.2;
        st.zoom = s.made ? 1.065 : 1.025;
        if (s.made && st.onScore) st.onScore();
        courtCall(s.made ? (s.zone === 'three' ? 'FROM DEEP!' : s.zone === 'rim' ? 'SLAM!' : 'BUCKET!') : 'NO GOOD',
          s.made ? 'key' : 'bad');
      }
      if (s.done) {
        s.hold += dt;
        if (s.hold > 0.62) {
          st.shot = null;
          if (st.shot === null) resetBall();
        }
      }
    } else {
      var holder = st.ballHolder || st.players.filter(function (p) { return p.team === st.offense; })[0];
      if (holder) {
        st.ball.x += (holder.x - st.ball.x) * Math.min(1, dt * 7);
        st.ball.z += (holder.z - st.ball.z) * Math.min(1, dt * 7);
        st.ball.y = 2.9 + Math.sin(st.time * 4.2) * 0.9;
      }
    }
  }

  function drawArena() {
    var w = view.w, h = view.h;
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#03060a');
    g.addColorStop(0.38, '#07131b');
    g.addColorStop(1, '#020508');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Overhead arena lights
    [[0.15, '#3c8fa1', 0.15], [0.85, '#e0a75e', 0.12]].forEach(function (v) {
      var lg = ctx.createRadialGradient(w * v[0], -h * 0.04, 2, w * v[0], h * 0.28, h * 0.72);
      lg.addColorStop(0, v[1]);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.globalAlpha = v[2]; ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h); ctx.restore();
    });

    // Crowd bokeh
    if (!st.crowd) st.crowd = makeCrowd();
    st.crowd.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = p.a * (0.74 + 0.26 * Math.sin(st.time * 1.7 + p.x * 26 + p.y * 31));
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.ellipse(p.x * w, p.y * h, p.r, p.r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Dark stand bands
    ctx.save();
    ctx.globalAlpha = 0.32;
    for (var i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#12242b' : '#0b171d';
      ctx.fillRect(0, h * (0.08 + i * 0.052), w, h * 0.024);
    }
    ctx.restore();

    // LED ribbon
    var bandY = h * 0.345, bandH = Math.max(8, h * 0.024);
    ctx.save();
    ctx.fillStyle = '#08171d';
    ctx.fillRect(0, bandY, w, bandH);
    ctx.globalAlpha = 0.9;
    for (var k = 0; k < 16; k++) {
      ctx.fillStyle = k % 3 === 0 ? 'rgba(255,196,91,.45)' : (k % 3 === 1 ? 'rgba(93,204,210,.3)' : 'rgba(255,255,255,.08)');
      ctx.fillRect((k / 16) * w, bandY + 1, w / 16 - 2, bandH - 2);
    }
    var scanX = ((st.time * 0.075) % 1) * w;
    var scan = ctx.createLinearGradient(scanX - w * 0.09, 0, scanX + w * 0.09, 0);
    scan.addColorStop(0, 'rgba(255,240,190,0)');
    scan.addColorStop(0.5, 'rgba(255,240,190,.2)');
    scan.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = scan;
    ctx.fillRect(0, bandY, w, bandH);
    ctx.fillStyle = 'rgba(255,255,255,.42)';
    ctx.font = '700 ' + Math.max(6, Math.round(h * 0.013)) + 'px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var x = w * 0.08; x < w; x += w * 0.24) ctx.fillText('MYNBA LIVE', x, bandY + bandH / 2);
    ctx.restore();
  }

  function drawCourtFloor() {
    var corners = [[-47, 0, -25], [47, 0, -25], [47, 0, 25], [-47, 0, 25]];
    var p = corners.map(toScreen);
    var grad = ctx.createLinearGradient(0, p[0].y, 0, p[3].y);
    grad.addColorStop(0, '#8b5732');
    grad.addColorStop(0.52, '#5f351d');
    grad.addColorStop(1, '#351d11');
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p[0].x, p[0].y);
    for (var i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    // Wood plank seams
    for (var x = -44; x <= 44; x += 3.8) {
      line3([x, 0, -25], [x, 0, 25], 'rgba(24,12,6,.19)', 1, 0.9);
    }
    for (var z = -22; z <= 22; z += 4.2) {
      line3([-47, 0, z], [47, 0, z], 'rgba(255,223,177,.045)', 1, 0.8);
    }
    // A soft center-court light
    var cx = project(0, 0, 0);
    var lg = ctx.createRadialGradient(cx.x, cx.y, 4, cx.x, cx.y, view.w * 0.34);
    lg.addColorStop(0, 'rgba(255,235,191,.15)');
    lg.addColorStop(1, 'rgba(255,235,191,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();

    // Court markings
    fillPoly3([[-47, 0, -8], [-28, 0, -8], [-28, 0, 8], [-47, 0, 8]], 'rgba(9,64,69,.72)', 'rgba(232,255,250,.5)', 1.5, 1);
    fillPoly3([[28, 0, -8], [47, 0, -8], [47, 0, 8], [28, 0, 8]], 'rgba(9,64,69,.72)', 'rgba(232,255,250,.5)', 1.5, 1);
    path3([[-47, 0, -25], [47, 0, -25], [47, 0, 25], [-47, 0, 25]], true);
    ctx.strokeStyle = 'rgba(236,255,250,.62)'; ctx.lineWidth = 1.6; ctx.stroke();
    line3([0, 0, -25], [0, 0, 25], 'rgba(236,255,250,.55)', 1.6, 1);
    circle3(0, 0, 6, 'rgba(236,255,250,.55)', 1.6, 1);
    circle3(0, 0, 0.72, 'rgba(236,255,250,.5)', 1.3, 1);

    [-1, 1].forEach(function (sign) {
      circle3(sign * 28, 0, 6, 'rgba(236,255,250,.55)', 1.5, 1);
      arc3(sign * COURT.rim, 0, 4, sign > 0 ? Math.PI / 2 : -Math.PI / 2, sign > 0 ? Math.PI * 1.5 : Math.PI / 2,
        'rgba(236,255,250,.44)', 1.3, 1);
      // Three-point line: the arc opens toward midcourt.
      arc3(sign * COURT.rim, 0, 23.75, sign > 0 ? Math.PI / 2 : Math.PI * 1.5, sign > 0 ? Math.PI * 1.5 : Math.PI * 0.5,
        'rgba(236,255,250,.58)', 1.7, 1);
      line3([sign * 47, 0, -22], [sign * 47, 0, -22], 'rgba(236,255,250,0)', 1, 0);
    });

    // Center-court mark
    var c = project(0, 0.01, 0);
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = '#f6e2bc';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(9, c.s * 3.4), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f6e2bc';
    ctx.font = '800 ' + Math.max(6, Math.round(c.s * 2.1)) + 'px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('MYNBA', c.x, c.y + c.s * 0.1);
    ctx.restore();

    // Sideline sheen
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#e5fbf3';
    ctx.fillRect(0, p[2].y, view.w, 2);
    ctx.restore();
  }

  function drawHoop(sign, opts) {
    var board = [[sign * COURT.board, 9.4, -3], [sign * COURT.board, 13.2, -3], [sign * COURT.board, 13.2, 3], [sign * COURT.board, 9.4, 3]];
    var bp = board.map(toScreen);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bp[0].x, bp[0].y);
    for (var i = 1; i < bp.length; i++) ctx.lineTo(bp[i].x, bp[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(207,238,240,.11)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(235,255,255,.78)';
    ctx.lineWidth = 1.7;
    ctx.stroke();
    // Inner square
    var inner = [[sign * COURT.board, 10.4, -1.1], [sign * COURT.board, 11.9, -1.1], [sign * COURT.board, 11.9, 1.1], [sign * COURT.board, 10.4, 1.1]].map(toScreen);
    ctx.beginPath();
    ctx.moveTo(inner[0].x, inner[0].y);
    for (var j = 1; j < inner.length; j++) ctx.lineTo(inner[j].x, inner[j].y);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Stanchion / pole / floor pad
    fillPoly3([[sign * 47.4, 0, -2.4], [sign * 49.2, 0, -2.4], [sign * 49.2, 0, 2.4], [sign * 47.4, 0, 2.4]],
      'rgba(7,13,16,.92)', 'rgba(139,169,172,.32)', 1, 1);
    line3([sign * 48.2, 0, 0], [sign * 48.2, 9.2, 0], 'rgba(164,190,195,.62)', 3.6, 0.95);
    line3([sign * 48.2, 5.8, 0], [sign * 46.9, 8.4, 0], 'rgba(164,190,195,.45)', 2, 0.8);

    // Rim
    var rim = [], net = [], wobble = (st.net || 0) * 0.5;
    for (var a = 0; a < Math.PI * 2; a += Math.PI / 12) {
      rim.push([sign * COURT.rim + Math.cos(a) * 0.78, 10, Math.sin(a) * 0.78]);
      net.push([sign * COURT.rim + Math.cos(a) * (0.6 + Math.sin(st.time * 18 + a) * 0.08 * wobble), 8.55 + Math.sin(st.time * 15 + a) * 0.12 * wobble, Math.sin(a) * (0.6 + Math.sin(st.time * 17 + a) * 0.08 * wobble)]);
    }
    rim.push(rim[0]);
    path3(rim, false);
    ctx.save();
    ctx.strokeStyle = opts && opts.far ? 'rgba(255,177,77,.78)' : '#ffb95c';
    ctx.lineWidth = Math.max(2.2, view.h * 0.0045);
    ctx.shadowColor = 'rgba(255,178,78,.65)'; ctx.shadowBlur = st.net > 0.2 ? 15 : 6;
    ctx.stroke();
    ctx.restore();

    // Net strands
    ctx.save();
    ctx.strokeStyle = 'rgba(240,255,255,.66)';
    ctx.lineWidth = 1;
    for (var n = 0; n < 12; n++) {
      var p = rim[n], q = net[n];
      line3([p[0], p[1], p[2]], [q[0], q[1], q[2]], 'rgba(240,255,255,.62)', 1, 0.72);
    }
    ctx.restore();
  }

  function drawPlayers() {
    var sorted = st.players.slice().sort(function (a, b) { return a.z - b.z; });
    sorted.forEach(drawPlayer);
  }

  function drawPlayer(p) {
    var foot = project(p.x, 0, p.z);
    var head = project(p.x, 6.35, p.z);
    var h = Math.max(15, foot.y - head.y);
    var w = h * 0.38;
    var stride = p.shooting ? 0 : Math.sin(p.phase) * h * 0.10;
    var arm = p.shooting ? 0 : Math.sin(p.phase + Math.PI) * h * 0.055;

    ctx.save();
    // Floor shadow
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#05080a';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y + h * 0.035, w * 0.9, h * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.translate(foot.x, foot.y);
    // Hot glow
    if (p.hot) {
      ctx.save();
      ctx.globalAlpha = 0.32 + Math.sin(st.time * 6) * 0.08;
      ctx.strokeStyle = '#ffd36e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 1.0, h * 0.14, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Legs
    ctx.lineCap = 'round';
    ctx.strokeStyle = p.skin;
    ctx.lineWidth = Math.max(2.4, h * 0.085);
    ctx.beginPath(); ctx.moveTo(-w * 0.18, -h * 0.42); ctx.lineTo(-w * 0.24 + stride, -h * 0.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.18, -h * 0.42); ctx.lineTo(w * 0.24 - stride, -h * 0.02); ctx.stroke();
    // Shoes
    ctx.strokeStyle = '#f4f7f5';
    ctx.lineWidth = Math.max(2, h * 0.055);
    ctx.beginPath(); ctx.moveTo(-w * 0.24 + stride, -h * 0.025); ctx.lineTo(-w * 0.34 + stride, -h * 0.01); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.24 - stride, -h * 0.025); ctx.lineTo(w * 0.34 - stride, -h * 0.01); ctx.stroke();

    // Shorts
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, -h * 0.48);
    ctx.lineTo(w * 0.34, -h * 0.48);
    ctx.lineTo(w * 0.27, -h * 0.30);
    ctx.lineTo(-w * 0.27, -h * 0.30);
    ctx.closePath(); ctx.fill();

    // Torso / jersey
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, -h * 0.76);
    ctx.quadraticCurveTo(-w * 0.48, -h * 0.62, -w * 0.30, -h * 0.43);
    ctx.lineTo(w * 0.30, -h * 0.43);
    ctx.quadraticCurveTo(w * 0.48, -h * 0.62, w * 0.35, -h * 0.76);
    ctx.closePath();
    ctx.fillStyle = p.color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.76)'; ctx.lineWidth = Math.max(1, h * 0.025); ctx.stroke();

    // Jersey text
    ctx.fillStyle = '#fff';
    ctx.font = '900 ' + Math.max(6, Math.round(h * 0.15)) + 'px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.init, 0, -h * 0.59);
    ctx.strokeStyle = 'rgba(255,255,255,.26)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-w * 0.22, -h * 0.48); ctx.lineTo(w * 0.22, -h * 0.48); ctx.stroke();

    // Arms
    ctx.strokeStyle = p.skin;
    ctx.lineWidth = Math.max(2, h * 0.075);
    if (p.shooting) {
      ctx.beginPath(); ctx.moveTo(-w * 0.28, -h * 0.70); ctx.lineTo(-w * 0.18, -h * 0.94); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.28, -h * 0.70); ctx.lineTo(w * 0.18, -h * 0.94); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-w * 0.30, -h * 0.70); ctx.lineTo(-w * 0.44, -h * 0.48 + arm); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.30, -h * 0.70); ctx.lineTo(w * 0.44, -h * 0.48 - arm); ctx.stroke();
    }

    // Head
    var hx = 0, hy = -h * 0.86;
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(hx, hy, h * 0.115, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1310';
    ctx.beginPath(); ctx.arc(hx, hy - h * 0.035, h * 0.115, Math.PI, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Name plate
    ctx.save();
    ctx.globalAlpha = p.hot ? 0.98 : 0.66;
    ctx.fillStyle = '#f2faf6';
    ctx.font = '700 ' + Math.max(6, Math.round(view.h * 0.0125)) + 'px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = p.side === 'away' ? 'bottom' : 'top';
    ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 3;
    var label = p.short;
    if (label.length > 12) label = label.slice(0, 11) + '…';
    ctx.fillText(label, foot.x, p.side === 'away' ? foot.y - h - 3 : foot.y + h * 0.055 + 2);
    ctx.restore();
  }

  function drawBall() {
    var b = st.ball;
    if (!b) return;
    var p = project(b.x, b.y, b.z);
    var floor = project(b.x, 0, b.z);
    var height = Math.max(0, b.y);
    ctx.save();
    ctx.globalAlpha = clamp(0.34 - height * 0.018, 0.08, 0.3);
    ctx.fillStyle = '#020507';
    ctx.beginPath(); ctx.ellipse(floor.x, floor.y, Math.max(3, floor.s * 0.4), Math.max(1.4, floor.s * 0.16), 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Trail
    if (st.shot) {
      var trail = st.ball.trail || [];
      for (var i = 0; i < trail.length; i++) {
        var q = project(trail[i].x, trail[i].y, trail[i].z);
        var a = (i + 1) / trail.length;
        ctx.save();
        ctx.globalAlpha = a * 0.23;
        ctx.fillStyle = '#ffc25e';
        ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.4, q.s * 0.15 * a), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    var r = clamp(p.s * 0.38, 3.2, 9);
    var bg = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
    bg.addColorStop(0, '#ffd59a');
    bg.addColorStop(0.55, '#ef8c2e');
    bg.addColorStop(1, '#9b4314');
    ctx.save();
    ctx.shadowColor = 'rgba(255,164,55,.8)'; ctx.shadowBlur = 10;
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(72,28,6,.7)'; ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.92, -1.1, 1.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.92, Math.PI - 1.1, Math.PI + 1.1); ctx.stroke();
    ctx.restore();
  }

  function drawShotArc() {
    if (!st.shot) return;
    var s = st.shot;
    var raw = clamp(s.t / s.dur, 0, 1);
    function point(t) {
      return [lerp(s.start.x, s.end.x, t),
        lerp(s.start.y, s.end.y, t) + Math.sin(Math.PI * t) * s.arc,
        lerp(s.start.z, s.end.z, t)];
    }
    ctx.save();
    // Faint full flight path, so the viewer can read the shot before it lands.
    ctx.strokeStyle = s.made ? 'rgba(255,219,133,.30)' : 'rgba(255,167,137,.26)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    for (var i = 0; i <= 28; i++) {
      var p = project.apply(null, point(i / 28));
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    // Bright segment already travelled.
    ctx.setLineDash([]);
    ctx.strokeStyle = s.made ? 'rgba(255,226,150,.88)' : 'rgba(255,174,139,.76)';
    ctx.lineWidth = 2;
    ctx.shadowColor = s.made ? 'rgba(255,208,102,.8)' : 'rgba(255,132,100,.65)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    var steps = Math.max(1, Math.round(28 * raw));
    for (var j = 0; j <= steps; j++) {
      var q = project.apply(null, point((j / steps) * raw));
      if (j === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawEffects() {
    if (st.net > 0.02) {
      var c = project(st.shot ? st.shot.end.x : (st.netX || COURT.rim), 10, 0);
      var r = Math.max(6, c.s * 0.8);
      ctx.save();
      ctx.globalAlpha = st.net * 0.55;
      ctx.strokeStyle = '#ffe5a6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, c.y, r * (1.2 + (1 - st.net) * 2.2), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  function draw() {
    if (!st || !ctx) return;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    drawArena();
    ctx.save();
    var zoom = st.zoom || 1;
    var sx = (st.shake ? (Math.random() - 0.5) * st.shake : 0) + (st.camX || 0);
    var sy = (st.shake ? (Math.random() - 0.5) * st.shake : 0) + (st.camY || 0);
    ctx.translate(view.w / 2 + sx, view.h * HORIZON + sy);
    ctx.scale(zoom, zoom);
    ctx.translate(-view.w / 2, -view.h * HORIZON);
    drawCourtFloor();
    drawHoop(-1, { far: true });
    drawHoop(1, { far: false });
    drawShotArc();
    // Courtside foreground falloff: gives the lower-third a broadcast camera frame.
    var fg = ctx.createLinearGradient(0, view.h * 0.88, 0, view.h);
    fg.addColorStop(0, 'rgba(2,7,10,0)');
    fg.addColorStop(1, 'rgba(0,2,4,.78)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, view.h * 0.88, view.w, view.h * 0.12);
    drawPlayers();
    drawBall();
    drawEffects();
    ctx.restore();
  }

  function frame(ts) {
    if (!st) return;
    if (!st.last) st.last = ts;
    var dt = Math.min(0.05, Math.max(0, (ts - st.last) / 1000));
    st.last = ts;
    update(dt);
    draw();
    st.raf = global.requestAnimationFrame(frame);
  }

  function start() {
    if (!st) return;
    if (st.raf) global.cancelAnimationFrame(st.raf);
    st.last = 0;
    st.running = true;
    st.raf = global.requestAnimationFrame(frame);
  }

  function stop() {
    if (st && st.raf) global.cancelAnimationFrame(st.raf);
    if (st) { st.raf = 0; st.last = 0; st.running = false; }
  }

  API.init = function (opts) {
    stop();
    cv = opts.canvas;
    ctx = cv && cv.getContext ? cv.getContext('2d') : null;
    st = {
      game: opts.game, players: buildPlayers(opts.box, opts.game, opts.colors),
      offense: opts.game.h, ball: { x: 0, y: 3, z: 0, trail: [] }, ballHolder: null,
      shot: null, eventNo: 0, time: 0, net: 0, netX: 0, shake: 0, zoom: 1, camX: 0, camY: 0, running: false,
      callout: opts.callout || null, callTimer: null, onScore: opts.onScore || null,
      crowd: null, raf: 0, last: 0
    };
    layout(null);
    resetBall();
    resize();
    start();
    return st;
  };
  API.resize = function () { resize(); };
  API.layout = function (shot) { layout(shot); };
  API.shoot = function (shot, speed) { shoot(shot, speed); };
  API.resetBall = function () { resetBall(); };
  API.cancel = function () { cancel(); };
  API.call = function (text, tone) { courtCall(text, tone); };
  API.stop = function () { stop(); };
  API.state = function () { return st; };
  global.BC3D = API;
})(window);
