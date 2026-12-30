// The pond garden: the bank, a guava branch, the visitors, the cat, and the light of the viewer's clock.
(function () {
  var pond = window.koiPond, CL = window.SceneClock, BD = window.SceneBirds, CT = window.SceneCat;
  if (!pond || !CL || !BD || !CT) return;
  var root = document.documentElement, box = document.getElementById('garden'), $ = function (id) { return document.getElementById(id); };
  var bk = $('bank'), bx = bk.getContext('2d'), lf = $('life'), lx = lf.getContext('2d'), gw = $('glow'), gx = gw.getContext('2d');
  var q = new URLSearchParams(location.search), wall = q.has('wallpaper') || root.hasAttribute('data-wallpaper');
  var fixed = /^(\d\d?):(\d\d)$/.exec(q.get('time') || ''), speed = Math.max(1, +q.get('speed') || 1), t0 = Date.now(), previewMin = null;
  var TAU = Math.PI * 2, PI = Math.PI, W = 0, H = 0, DPR = 1, u = 60, bh = 120, L = {}, birds = [], cat = null, flies = [], S = CL.sky(720), prev = 0, glowOn = false, names = true;
  var br = document.createElement('canvas'), brs = document.createElement('canvas'), shadeCv = document.createElement('canvas'), shb = document.createElement('canvas'), flu = document.createElement('canvas'), sway = 0, seed = 11;
  var butterflies = [], damsel = null, petals = [], motes = [], bowlPetals = [];
  var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  if (wall) root.classList.add('wall');
  root.dataset.look = window.SceneArt.style || 'plate';

  function css(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k | 0, a[1] + (b[1] - a[1]) * k | 0, a[2] + (b[2] - a[2]) * k | 0]; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function minute() {
    if (previewMin !== null) return previewMin;
    var e = (Date.now() - t0) / 6e4 * speed;
    return fixed ? (+fixed[1] * 60 + +fixed[2] + e) % 1440 : CL.minute(new Date(t0 + e * 6e4));
  }
  // Waterline of the two corner banks; below the screen where the pond is open.
  function shore(x) {
    var l = L.landL, r = L.landR, h = Math.max(l.h * (1 - ease((x - l.x) / l.run)), r.h * (1 - ease((r.x - x) / r.run)));
    return H - h + Math.max(0, 40 - h) * 1.2 + Math.min(1, h / 40) * (6 * Math.sin(x * .031) + 3 * Math.sin(x * .093));
  }
  function moving() { return pond.playing() && !document.hidden && !pond.hold; }

  // ---------- layout and the baked bank ----------
  function layout() {
    var b = pond.box(); W = b[0]; H = b[1]; DPR = b[2];
    var narrow = W < 640;
    u = clamp(Math.min(W, H * 1.48) * (narrow ? .165 : W < 900 ? .13 : .175), 48, 114);
    bh = clamp(H * (narrow ? .07 : .055), 36, 58);
    seed = 11;

    var shrubW = u * (narrow ? 1.1 : 1.62);
    L.shrub = { x: Math.max(narrow ? 28 : 36, shrubW * .62), w: shrubW, h: u * (narrow ? 1.05 : 1.35) };
    var lift = narrow ? 156 : 86;
    var diyaX = Math.max(L.shrub.x + L.shrub.w * .78, W * (narrow ? .28 : .18));
    L.diya = { x: diyaX, y: H - lift + (narrow ? 8 : 4) };
    var bowlR = u * (narrow ? .42 : .58), bowlX = narrow ? W * .42 : Math.max(W * .28, diyaX + bowlR + u * .45);
    L.bowl = { x: bowlX, r: bowlR };
    L.bowl.y = H - lift - (narrow ? 6 : 10);
    var catX = W - Math.max(u * (narrow ? 1.55 : 2.15), narrow ? 132 : 210);
    L.cat = { x: catX, y: H - lift - (narrow ? 4 : 8), s: u * (narrow ? .92 : 1.14) };
    L.landL = { x: L.bowl.x + L.bowl.r * .5, h: H - L.bowl.y - L.bowl.r * .15, run: u * 1.9 };
    L.landR = { x: L.cat.x - L.cat.s * .9, h: H - L.cat.y + L.cat.s * .1, run: u * 1.9 };
    pond.shore = shore;
    L.urn = W >= 540 ? { x: Math.min(W - u * .42, catX + u * .92), y: shore(W - u * .42) + bh * .16, s: u * .3 } : null;
    L.blooms = [];

    [bk, lf, gw].forEach(function (c) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); });
    bake(); branchArt();
    if (!cat) cat = { x: L.cat.x, y: L.cat.y, s: L.cat.s, f: -1, down: .2, eyes: 1, yaw: 0, pitch: 0, tail: 0, flick: 0, blink: 0, mode: 'awake', mt: 8, look: null, bt: 3, pet: 0, zt: 2 };
    cat.x = L.cat.x; cat.y = L.cat.y; cat.s = L.cat.s;

    // Ambient night fireflies
    flies = [];
    var nFlies = narrow ? 11 : 18;
    for (var i = 0; i < nFlies; i++) flies.push({ x: rnd() * W, y: H - bh * (.18 + rnd() * 1.65), a: rnd() * TAU, ph: rnd() * TAU, r: .6 + rnd() * .9 });

    // Drifting blossom petals & golden sunlit pollen motes
    petals = [];
    var nPetals = narrow ? 7 : 14;
    for (i = 0; i < nPetals; i++) {
      var isPetal = i < (narrow ? 3 : 6);
      petals.push({
        x: rnd() * W, y: rnd() * (H - bh * .2),
        vx: (8 + rnd() * 12), vy: (3 + rnd() * 6),
        rot: rnd() * TAU, vr: (rnd() - .5) * 1.1,
        ph: rnd() * TAU, sz: isPetal ? (2.6 + rnd() * 2.2) : (1.1 + rnd() * 1.2),
        kind: isPetal ? (i % 3 === 0 ? 'gold' : 'pink') : 'pollen'
      });
    }

    // Floating petals inside the terracotta birdbath
    bowlPetals = [
      { ang: .5, dist: .36, col: [232, 86, 94], r: u * .055, ph: 0 },
      { ang: 3.4, dist: .48, col: [248, 186, 52], r: u * .048, ph: 2.1 }
    ];

    // Painted courtyard butterflies (Plain Tiger amber + Common Lime cream-gold)
    butterflies = [];
    var nBfly = narrow ? 1 : 2;
    var bCols = [
      { main: [236, 134, 48], rim: [42, 30, 24], dot: [252, 248, 236] },
      { main: [244, 232, 166], rim: [64, 52, 38], dot: [216, 152, 54] }
    ];
    for (i = 0; i < nBfly; i++) {
      var home = L.blooms[i % Math.max(1, L.blooms.length)] || { x: W * .3, y: H - bh * .5 };
      butterflies.push({
        x: home.x + (i ? u * 1.4 : -u * .5), y: home.y - u * .8,
        tx: home.x, ty: home.y - 4,
        vx: 0, vy: 0, ang: 0, flap: rnd() * TAU,
        st: 'fly', t: 1.5 + rnd() * 2.5, sz: u * (.115 + i * .01),
        col: bCols[i % bCols.length], ph: rnd() * TAU
      });
    }

    // Iridescent teal-sapphire pond damselfly
    damsel = {
      x: W * .62, y: H * .42,
      tx: W * .48, ty: H * .52,
      vx: 0, vy: 0, ang: 0, wing: 0,
      st: 'hover', t: 1.8 + rnd() * 2, ph: rnd() * TAU
    };

    birds.forEach(function (o) { if (o.perch && o.perch.k === 'ground') o.perch = null, leave(o, 1); });
  }

  function soft(c, x, y, r, col, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

  // Dual-layer ground-hue shadow (cool blue-teal cast + tight darkest contact AO crease)
  function contactAO(c, x, y, rx, ry, castAlpha, coreAlpha) {
    // 1. Soft directional cast shadow tinted from grass toward cool blue-teal
    c.save(); c.translate(x + rx * .12, y + ry * .22); c.scale(1, ry / rx);
    soft(c, 0, 0, rx * 1.24, [18, 42, 34], castAlpha == null ? .3 : castAlpha);
    c.restore();
    // 2. Tight darkest contact crease directly beneath footprint
    c.save(); c.translate(x, y + ry * .05); c.scale(1, (ry * .68) / (rx * .94));
    soft(c, 0, 0, rx * .94, [12, 24, 18], coreAlpha == null ? .48 : coreAlpha);
    c.restore();
  }

  // Foreground grass, clover & fallen petal tuck drawn OVER the lower rim of grounded props
  function tuckGrass(c, x, y, span, count, scale) {
    var G = [[78, 114, 46], [106, 144, 58], [134, 168, 74], [62, 94, 38], [156, 182, 88]];
    var sc = scale || 1, i;
    for (i = 0; i < count; i++) {
      var u0 = (i / Math.max(1, count - 1) - .5) * 2 + (rnd() - .5) * .18;
      var gx = x + u0 * span * .52;
      var gy = y + Math.sqrt(Math.max(0, 1 - Math.min(1, u0 * u0))) * span * .11 + (rnd() - .5) * 3.5;
      var len = (6 + rnd() * 9) * sc * (1 - Math.abs(u0) * .22);
      var lean = u0 * .42 + (rnd() - .5) * .55;
      c.strokeStyle = css(G[rnd() * G.length | 0], .72 + rnd() * .25);
      c.lineWidth = (1 + rnd() * .9) * sc;
      c.beginPath();
      c.moveTo(gx, gy + 2);
      c.quadraticCurveTo(gx + lean * len * .35, gy - len * .55, gx + lean * len, gy - len);
      c.stroke();
    }
    // Occasional cute 3-leaf clover tucked in front
    if (span > 26 && rnd() < .85) {
      var cx0 = x + (rnd() - .5) * span * .65, cy0 = y + span * .09;
      clover(c, cx0, cy0, (3.2 + rnd() * 1.8) * sc);
    }
  }

  function clover(c, x, y, r) {
    c.save(); c.translate(x, y);
    for (var k = 0; k < 3; k++) {
      var a = k * TAU / 3 - PI / 2 + (rnd() - .5) * .3;
      c.fillStyle = css(k === 1 ? [116, 156, 66] : [86, 128, 52], .88);
      c.beginPath();
      c.ellipse(Math.cos(a) * r * .72, Math.sin(a) * r * .55, r * .62, r * .46, a, 0, TAU);
      c.fill();
    }
    c.fillStyle = 'rgba(206,226,140,.45)'; c.beginPath(); c.arc(0, 0, r * .22, 0, TAU); c.fill();
    c.restore();
  }

  function stone(c, x, y, r, e, moss, waterEdge) {
    var P = new Path2D(), n0 = rnd() * TAU, n1 = rnd() * TAU, i, a, rr;
    var st = mix([162, 150, 132], [128, 122, 108], rnd());
    var hl = mix(st, [255, 248, 230], .42), dk = mix(st, [24, 34, 28], .48);
    for (i = 0; i <= 36; i++) { a = i * TAU / 36; rr = r * (1 + .065 * Math.sin(2 * a + n0) + .042 * Math.sin(3 * a + n1)); P[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr * e); }
    P.closePath();

    // Soft inverted reflection in the pond water above shoreline boulders
    if (waterEdge) {
      c.save(); c.translate(x, y - r * e * 1.12); c.scale(1, .45);
      soft(c, 0, 0, r * 1.05, [34, 62, 56], .28);
      c.restore();
    }

    // Dual-layer cool ground-hue shadow + tight contact AO crease
    contactAO(c, x, y + r * e * .45, r * 1.02, r * e * .62, .28, .44);

    c.save(); c.clip(P);
    var g = c.createRadialGradient(x - r * .35, y - r * .42 * e, r * .05, x + r * .1, y + r * .1, r * 1.22);
    g.addColorStop(0, css(hl)); g.addColorStop(.52, css(st)); g.addColorStop(1, css(dk)); c.fillStyle = g; c.fill(P);
    for (i = 0; i < 6; i++) soft(c, x + (rnd() - .5) * r * 1.4, y + (rnd() - .5) * r * e * 1.4, r * (.25 + rnd() * .3), rnd() < .5 ? hl : dk, .14);
    if (moss) {
      g = c.createLinearGradient(x, y - r * e, x, y - r * e * .1);
      g.addColorStop(0, 'rgba(116,152,66,.9)'); g.addColorStop(.7, 'rgba(92,126,52,.45)'); g.addColorStop(1, 'rgba(84,116,48,0)');
      c.fillStyle = g; c.fill(P);
      for (i = 0; i < r * 2.2; i++) { a = rnd() * TAU; c.fillStyle = css(rnd() < .5 ? [146, 178, 86] : [68, 102, 44], .55); c.fillRect(x + Math.cos(a) * r * .72 * rnd(), y - r * e * (.35 + rnd() * .55), 1.2, 1.2); }
    }
    // Wet darkening near pond waterline + warm sunlit grass bounce on lower edge
    if (waterEdge) {
      g = c.createLinearGradient(x, y - r * e, x, y - r * e * .35);
      g.addColorStop(0, 'rgba(24,42,38,.36)'); g.addColorStop(1, 'rgba(24,42,38,0)');
      c.fillStyle = g; c.fill(P);
    }
    g = c.createLinearGradient(x, y + r * e * .15, x, y + r * e);
    g.addColorStop(0, 'rgba(20,30,22,0)'); g.addColorStop(.68, 'rgba(20,30,22,.34)'); g.addColorStop(1, 'rgba(120,148,68,.24)');
    c.fillStyle = g; c.fill(P);
    for (i = 0; i < r; i++) { a = rnd() * TAU; var d = Math.sqrt(rnd()) * r * .9; c.fillStyle = css(rnd() < .5 ? dk : hl, .24); c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * e, .9, .9); }
    // The same two-tone shading the animals have: a shaded underside, a lit crown.
    var cut = function (dx, dy) { var Q = new Path2D(); Q.rect(x - r * 3, y - r * 3, r * 6, r * 6); Q.addPath(P, new DOMMatrix().translate(dx, dy)); return Q; };
    c.fillStyle = 'rgba(14,34,42,.24)'; c.fill(cut(-r * .13, -r * e * .24), 'evenodd');
    c.fillStyle = 'rgba(255,246,218,.3)'; c.fill(cut(r * .06, r * e * .13), 'evenodd');
    // Moss lies in one ragged mat over the crown, flecked where the light catches it.
    if (moss) {
      var mat = new Path2D(), lip = [];
      for (i = 0; i <= 16; i++) { var mu = i / 16 * 2 - 1; lip.push([x + mu * r * .94, y - r * e * (.24 + .3 * mu * mu) - rnd() * r * e * .2]); }
      mat.moveTo(x - r, y - r * e * 1.4); mat.lineTo(lip[0][0], lip[0][1]); lip.forEach(function (q, j) { var n = lip[j + 1] || q; mat.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); }); mat.lineTo(x + r, y - r * e * 1.4); mat.closePath();
      g = c.createLinearGradient(x, y - r * e, x, y - r * e * .15);
      g.addColorStop(0, 'rgba(138,166,76,.95)'); g.addColorStop(1, 'rgba(72,104,50,.9)');
      c.fillStyle = g; c.fill(mat);
      for (i = 0; i < r * 1.6; i++) { var mx = x + (rnd() * 2 - 1) * r * .9, my = y - r * e * (.3 + rnd() * .68); c.fillStyle = rnd() < .5 ? 'rgba(188,210,110,.75)' : 'rgba(52,84,40,.6)'; c.fillRect(mx, my, 1.6, 1.2); }
    }
    soft(c, x - r * .36, y - r * .44 * e, r * .24, [255, 252, 240], .32);
    c.restore();
    c.strokeStyle = css(mix(st, [10, 22, 18], .6), .4); c.lineWidth = 1; c.stroke(P);
  }

  // Flat weathered courtyard stepping flagstone deeply recessed into the garden soil
  function flagstone(c, x, y, rx, ry) {
    var P = new Path2D(), n0 = rnd() * TAU, i, a;
    for (i = 0; i <= 32; i++) {
      a = i * TAU / 32;
      var k = 1 + .08 * Math.sin(2 * a + n0) + .05 * Math.cos(3 * a + n0 * 1.4) + .03 * Math.sin(5 * a + n0);
      P[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
    }
    P.closePath();
    // Recessed soil rim around sunken stone (so it reads embedded IN the earth, not sitting on top)
    contactAO(c, x, y + ry * .12, rx * 1.07, ry * 1.04, .24, .42);
    c.save(); c.clip(P);
    var g = c.createRadialGradient(x - rx * .24, y - ry * .32, rx * .08, x, y, rx * 1.15);
    g.addColorStop(0, 'rgb(198,184,154)'); g.addColorStop(.52, 'rgb(168,154,126)'); g.addColorStop(1, 'rgb(112,106,84)');
    c.fillStyle = g; c.fill(P);
    // Warm sandstone mineral speckles + subtle moss encroaching from the edges
    for (i = 0; i < 6; i++) soft(c, x + (rnd() - .5) * rx * 1.35, y + (rnd() - .5) * ry * 1.2, rx * (.22 + rnd() * .26), rnd() < .45 ? [218, 206, 178] : [94, 122, 62], .22);
    g = c.createLinearGradient(x, y - ry, x, y + ry);
    g.addColorStop(0, 'rgba(92,124,56,.42)'); g.addColorStop(.32, 'rgba(92,124,56,0)'); g.addColorStop(.78, 'rgba(28,44,26,0)'); g.addColorStop(1, 'rgba(42,68,36,.38)');
    c.fillStyle = g; c.fill(P);
    // Delicate natural stone hairline fissure
    c.strokeStyle = 'rgba(76,68,52,.28)'; c.lineWidth = .8;
    c.beginPath(); c.moveTo(x - rx * .45, y - ry * .1); c.quadraticCurveTo(x - rx * .05, y + ry * .18, x + rx * .38, y - ry * .05); c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(64,68,48,.34)'; c.lineWidth = .7; c.stroke(P);
    // Grass wrapping front & slight flanks so the slab looks genuinely sunk into the lawn
    tuckGrass(c, x, y + ry * .62, rx * 2.1, 22, .92);
    tuckGrass(c, x - rx * .85, y + ry * .1, rx * .55, 6, .78);
    tuckGrass(c, x + rx * .85, y + ry * .1, rx * .55, 6, .78);
  }

  function leaf(c, x, y, len, wid, a, col, veins) {
    c.save(); c.translate(x, y); c.rotate(a);
    var P = new Path2D(); P.moveTo(0, 0); P.bezierCurveTo(len * .25, -wid, len * .72, -wid * .9, len, 0); P.bezierCurveTo(len * .72, wid * .9, len * .25, wid, 0, 0);
    c.fillStyle = css(col); c.fill(P);
    c.save(); c.clip(P);
    var g = c.createLinearGradient(0, -wid, 0, wid); g.addColorStop(0, 'rgba(255,255,230,.24)'); g.addColorStop(.5, 'rgba(255,255,230,0)'); g.addColorStop(1, 'rgba(10,30,10,.3)'); c.fillStyle = g; c.fill(P);
    c.strokeStyle = css(mix(col, [230, 240, 190], .45), .55); c.lineWidth = Math.max(.6, wid * .07); c.beginPath(); c.moveTo(len * .04, 0); c.quadraticCurveTo(len * .5, -wid * .08, len * .96, 0); c.stroke();
    c.lineWidth = Math.max(.4, wid * .04); c.beginPath();
    for (var i = 1; i <= veins; i++) { var t = i / (veins + 1); [-1, 1].forEach(function (s) { c.moveTo(len * t, -wid * .04 * t); c.quadraticCurveTo(len * (t + .06), s * wid * .45, len * (t + .14), s * wid * .78 * Math.sin(Math.PI * Math.min(1, t + .12))); }); }
    c.stroke();
    c.fillStyle = 'rgba(8,36,26,.2)'; c.fillRect(0, 0, len, wid);
    c.restore();
    c.strokeStyle = css(mix(col, [8, 24, 12], .66), .85); c.lineWidth = 1; c.stroke(P);
    c.restore();
  }

  // Lush arching sword fern frond (adds tropical courtyard softness around rocks & hibiscus)
  function fern(c, x, y, len, ang, col) {
    c.save(); c.translate(x, y); c.rotate(ang);
    var curve = len * .16;
    c.strokeStyle = css(mix(col, [24, 52, 22], .35), .75); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .5, -curve, len, 0); c.stroke();
    var steps = 9;
    for (var i = 1; i < steps; i++) {
      var t = i / steps, px = len * t, py = -curve * 4 * t * (1 - t);
      var pinna = len * .22 * Math.sin(t * PI) * (.85 + (i % 2) * .12);
      var c0 = mix(col, [168, 198, 92], t * .38);
      [-1, 1].forEach(function (sd) {
        c.fillStyle = css(c0, .9);
        c.beginPath();
        c.ellipse(px + pinna * .28, py + sd * pinna * .52, pinna * .62, pinna * .2, sd * .95 - .25, 0, TAU);
        c.fill();
      });
    }
    c.restore();
  }

  // Fluffy golden-saffron Indian marigold (genda) nestled in serrated green leaves
  function marigold(c, x, y, r, deep) {
    contactAO(c, x, y + r * .42, r * 1.1, r * .48, .24, .34);
    for (var j = 0; j < 5; j++) {
      var la = j * TAU / 5 + rnd() * .5;
      leaf(c, x, y + r * .1, r * 1.35, r * .36, la, mix([52, 96, 40], [88, 134, 54], rnd()), 1);
    }
    var outer = deep ? [228, 108, 22] : [244, 152, 26];
    var mid = deep ? [246, 154, 34] : [252, 194, 48];
    var core = [255, 228, 104];
    var ringsN = [[10, r * .92, outer], [8, r * .64, mid], [6, r * .36, core]];
    ringsN.forEach(function (rg, idx) {
      var n = rg[0], rr = rg[1], col = rg[2];
      for (var i = 0; i < n; i++) {
        var a = i * TAU / n + idx * .38;
        c.fillStyle = css(mix(col, [180, 62, 12], (i % 2) * .12), .96);
        c.beginPath();
        c.ellipse(x + Math.cos(a) * rr * .52, y + Math.sin(a) * rr * .42, rr * .44, rr * .3, a, 0, TAU);
        c.fill();
      }
    });
    soft(c, x - r * .18, y - r * .18, r * .42, [255, 248, 196], .45);
    L.blooms.push({ x: x, y: y });
  }

  // Fragrant star jasmine (mogra) cluster
  function jasmine(c, x, y, r) {
    c.save(); c.translate(x, y);
    for (var p = 0; p < 5; p++) {
      var a = p * TAU / 5 - PI / 2;
      c.fillStyle = 'rgba(252,250,240,.94)';
      c.beginPath();
      c.ellipse(Math.cos(a) * r * .72, Math.sin(a) * r * .6, r * .62, r * .28, a, 0, TAU);
      c.fill();
    }
    c.fillStyle = 'rgba(232,208,108,.95)'; c.beginPath(); c.arc(0, 0, r * .24, 0, TAU); c.fill();
    c.restore();
  }

  // Rose-pink Indian periwinkle (sadabahar)
  function periwinkle(c, x, y, r) {
    contactAO(c, x, y + r * .3, r * .9, r * .4, .18, .25);
    for (var k = 0; k < 3; k++) leaf(c, x, y + r * .1, r * 1.15, r * .42, k * 2.1 + .3, [64, 114, 52], 1);
    c.save(); c.translate(x, y);
    for (var p = 0; p < 5; p++) {
      var a = p * TAU / 5 + .2;
      var g = c.createRadialGradient(0, 0, r * .1, Math.cos(a) * r * .6, Math.sin(a) * r * .5, r * .95);
      g.addColorStop(0, 'rgb(206,56,110)'); g.addColorStop(.32, 'rgb(242,148,178)'); g.addColorStop(1, 'rgb(252,196,214)');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(Math.cos(a) * r * .64, Math.sin(a) * r * .54, r * .58, r * .38, a, 0, TAU);
      c.fill();
    }
    c.fillStyle = 'rgb(168,26,76)'; c.beginPath(); c.arc(0, 0, r * .22, 0, TAU); c.fill();
    c.fillStyle = 'rgb(254,238,166)'; c.beginPath(); c.arc(0, 0, r * .09, 0, TAU); c.fill();
    c.restore();
    L.blooms.push({ x: x, y: y });
  }

  // Cozy mossy terracotta pot accent tucked near right-bank ferns
  function gardenUrn(c) {
    if (!L.urn) return;
    var x = L.urn.x, y = L.urn.y, s = L.urn.s;
    contactAO(c, x, y + s * .42, s * 1.05, s * .46, .3, .46);
    c.save(); c.translate(x, y); c.rotate(.14);
    var P = new Path2D();
    P.moveTo(-s * .52, -s * .45);
    P.bezierCurveTo(-s * .82, 0, -s * .68, s * .55, -s * .38, s * .62);
    P.lineTo(s * .38, s * .62);
    P.bezierCurveTo(s * .68, s * .55, s * .82, 0, s * .52, -s * .45);
    P.closePath();
    var g = c.createLinearGradient(-s * .7, 0, s * .7, 0);
    g.addColorStop(0, 'rgb(206,122,78)'); g.addColorStop(.52, 'rgb(174,90,54)'); g.addColorStop(1, 'rgb(112,52,32)');
    c.fillStyle = g; c.fill(P);
    c.save(); c.clip(P);
    soft(c, -s * .35, s * .25, s * .45, [104, 140, 60], .38);
    c.restore();
    c.fillStyle = 'rgb(186,102,62)'; c.beginPath(); c.ellipse(0, -s * .46, s * .58, s * .17, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgb(88,46,28)'; c.beginPath(); c.ellipse(0, -s * .45, s * .44, s * .11, 0, 0, TAU); c.fill();
    c.restore();
    // Tiny trailing jasmine sprigs spilling from the urn rim
    leaf(c, x - s * .2, y - s * .4, s * .65, s * .26, -2.1, [82, 134, 56], 2);
    leaf(c, x + s * .12, y - s * .42, s * .6, s * .24, -.7, [98, 148, 64], 2);
    jasmine(c, x - s * .12, y - s * .54, s * .22);
    jasmine(c, x + s * .22, y - s * .44, s * .19);
    tuckGrass(c, x, y + s * .46, s * 2.1, 16, .95);
  }

  function hibiscus(c, x, y, r, a) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1, .84);
    soft(c, 2, 4, r * 1.15, [18, 44, 24], .26);
    for (var i = 0; i < 5; i++) {
      c.save(); c.rotate(i * TAU / 5 + .3);
      var P = new Path2D(); P.moveTo(0, 0); P.bezierCurveTo(r * .2, -r * .5, r * 1.05, -r * .62, r * 1.02, -r * .05); P.bezierCurveTo(r * 1.05, r * .3, r * .5, r * .42, 0, 0);
      var g = c.createRadialGradient(0, 0, r * .05, 0, 0, r * 1.05); g.addColorStop(0, 'rgb(122,12,36)'); g.addColorStop(.24, 'rgb(202,32,52)'); g.addColorStop(.78, 'rgb(228,58,64)'); g.addColorStop(1, 'rgb(246,118,108)');
      c.fillStyle = g; c.fill(P);
      c.strokeStyle = 'rgba(120,10,30,.32)'; c.lineWidth = .6; c.beginPath();
      for (var k = -2; k <= 2; k++) { c.moveTo(r * .15, 0); c.quadraticCurveTo(r * .5, k * r * .08, r * .92, k * r * .14 - r * .08); }
      c.stroke(); c.strokeStyle = 'rgba(255,186,174,.48)'; c.lineWidth = .75; c.stroke(P); c.restore();
    }
    c.restore();
    var ex = x + Math.cos(a - .5) * r * 1.15, ey = y + Math.sin(a - .5) * r * 1.15 * .82 - r * .2;
    c.strokeStyle = 'rgb(248,220,202)'; c.lineWidth = Math.max(1, r * .07); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 - r * .15, ex, ey); c.stroke();
    for (i = 0; i < 9; i++) { var t = .55 + i * .05; c.fillStyle = 'rgb(252,212,74)'; c.beginPath(); c.arc(x + (ex - x) * t + Math.sin(i * 2) * r * .08, y + (ey - y) * t + Math.cos(i * 2) * r * .08, r * .042, 0, TAU); c.fill(); }
    c.fillStyle = 'rgb(206,32,52)'; for (i = 0; i < 5; i++) { c.beginPath(); c.arc(ex + Math.cos(i * 1.26) * r * .06, ey + Math.sin(i * 1.26) * r * .06, r * .036, 0, TAU); c.fill(); }
    return [ex, ey];
  }

  function bank(c) {
    var i, x, y, edge = [];
    for (x = -8; x <= W + 8; x += 6) edge.push([x, shore(x)]);
    function line(dy) { var P = new Path2D(); edge.forEach(function (p, j) { P[j ? 'lineTo' : 'moveTo'](p[0], p[1] + dy); }); return P; }
    function land(dy) { var P = line(dy); P.lineTo(W + 8, H + 60); P.lineTo(-8, H + 60); P.closePath(); return P; }
    // The shelf seen through the water, darker toward the edge.
    [[-28, .14], [-16, .2], [-7, .3]].forEach(function (s) { c.fillStyle = 'rgba(32,54,36,' + s[1] + ')'; c.fill(land(s[0])); });
    var g = c.createLinearGradient(0, H - Math.max(L.landL.h, L.landR.h), 0, H), P = land(0);
    g.addColorStop(0, 'rgb(112,104,72)'); g.addColorStop(.18, 'rgb(86,110,58)'); g.addColorStop(1, 'rgb(38,66,38)');
    c.fillStyle = g; c.fill(P);
    c.save(); c.clip(P);
    for (i = 0; i < W / 7; i++) { x = rnd() * W; y = shore(x) + rnd() * Math.max(0, H - shore(x)); soft(c, x, y, 8 + rnd() * 20, [[128, 152, 74], [48, 82, 42], [118, 100, 66]][i % 3], .34); }
    for (i = 0; i < W * 1.4; i++) { x = rnd() * W; y = shore(x) + 3 + rnd() * Math.max(0, H - shore(x)); c.fillStyle = i % 2 ? 'rgba(176,196,104,.5)' : 'rgba(30,48,26,.45)'; c.fillRect(x, y, 1.4, 1.4); }
    c.restore();
    c.strokeStyle = 'rgba(30,40,24,.55)'; c.lineWidth = 3; c.stroke(line(1));
    L.edge = line(-2.5);
    // Pebbles and blades break up the waterline.
    for (x = u * .2; x < W; x += u * (.3 + rnd() * .35)) if (shore(x) < H - 8) stone(c, x, shore(x) + 2 + rnd() * 4, u * (.05 + rnd() * .09), .62, rnd() < .35, false);
    for (x = 0; x < W; x += u * (.4 + rnd() * .4)) if (shore(x) < H - 8) tuckGrass(c, x, shore(x) + 9 + rnd() * 5, u * .4, 6, .9);
  }

  function bake() {
    var c = bx, i, x, y;
    var style = window.SceneArt && window.SceneArt.style || 'plate';
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
    if (style === 'tone') c.filter = 'sepia(.58) saturate(.74) contrast(.97)';
    else if (style === 'ink') c.filter = 'grayscale(.8) contrast(1.22)';
    else c.filter = 'none';

    // Deeper water by the near edge, not a lawn: the pond stays open.
    var g = c.createLinearGradient(0, H - bh * 1.4, 0, H);
    g.addColorStop(0, 'rgba(28, 52, 54, 0)');
    g.addColorStop(.7, 'rgba(36, 58, 56, 0.35)');
    g.addColorStop(1, 'rgba(28, 46, 44, 0.55)');
    c.fillStyle = g; c.fillRect(0, H - bh * 1.4, W, bh * 1.4);
    bank(c);

    // Ferns only where a rock hides their roots; on open water they look stuck on.
    var fernSpots = W < 640 ? [.19] : [.17, .93];
    fernSpots.forEach(function (fx0) {
      var fx = W * fx0, fy = shore(fx) + 8;
      fern(c, fx, fy, u * (.52 + rnd() * .24), -PI * .78 + rnd() * .3, [58, 108, 46]);
      fern(c, fx + 4, fy + 2, u * (.46 + rnd() * .22), -PI * .28 + rnd() * .3, [76, 128, 54]);
    });

    // Mossy boulders only in the corners, so the pond stays open like the reference.
    var shoreStones = [];
    function cornerRock(cx0, cy0, rr) {
      stone(c, cx0, cy0, rr, .62, true, true);
      tuckGrass(c, cx0, cy0 + rr * .5, rr * 1.7, 12, .9);
      shoreStones.push([cx0, cy0, rr]);
    }
    var rockY = H - (W < 640 ? 148 : 78);
    cornerRock(u * .42, rockY, u * .58);
    cornerRock(u * .86, rockY + 10, u * .4);
    cornerRock(u * .58, rockY + 22, u * .46);
    cornerRock(W - u * .48, rockY - 4, u * .62);
    cornerRock(W - u * .96, rockY + 12, u * .42);
    cornerRock(W - u * .7, rockY + 24, u * .48);
    if (W > 900) {
      cornerRock(u * 1.2, rockY + 16, u * .32);
      cornerRock(W - u * 1.28, rockY + 14, u * .34);
    }

    marigold(c, L.shrub.x + L.shrub.w * .78, H - bh * .7, u * .12, false);

    // The cat's sun-warmed courtyard sandstone slab, the diya's stone, the terracotta urn, the birdbath, and the hibiscus shrub.
    stone(c, L.cat.x, L.cat.y + L.cat.s * .02, L.cat.s * .78, .42, true, true);
    stone(c, L.cat.x - L.cat.s * .62, L.cat.y + L.cat.s * .08, L.cat.s * .42, .5, true, true);
    jasmine(c, L.cat.x - L.cat.s * .7, L.cat.y + L.cat.s * .02, u * .06);

    stone(c, L.diya.x, L.diya.y, u * .34, .4, true, false);
    tuckGrass(c, L.diya.x, L.diya.y + u * .1, u * .72, 14, .88);
    // Tiny marigold petals scattered around the diya stone
    for (i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? 'rgba(248,184,48,.88)' : 'rgba(232,116,34,.84)';
      c.beginPath(); c.ellipse(L.diya.x + (rnd() - .5) * u * .52, L.diya.y + u * .08 + (rnd() - .5) * u * .12, 3, 1.8, rnd() * PI, 0, TAU); c.fill();
    }

    // Stone under the basin and lamp, so neither floats on open water.
    stone(c, L.bowl.x, L.bowl.y + L.bowl.r * .62, L.bowl.r * 1.45, .4, true, true);
    stone(c, L.diya.x + u * .1, L.diya.y + u * .12, u * .62, .42, true, true);

    // Flowers last on the rocks they grow from, so no stone paints over them.
    periwinkle(c, L.cat.x - L.cat.s * .72, L.cat.y + L.cat.s * .26, u * .1);
    if (W >= 720) jasmine(c, L.bowl.x + L.bowl.r, L.bowl.y + L.bowl.r * .86, u * .07);
    gardenUrn(c);
    bowl(c);
    diya(c);
    c.filter = 'none';

    shb.width = Math.ceil((L.shrub.x + L.shrub.w * 1.5) * DPR); L.shbH = L.shrub.h + u * 1.3; shb.height = Math.ceil(L.shbH * DPR);
    var sc = shb.getContext('2d'); sc.setTransform(DPR, 0, 0, DPR, 0, (L.shbH - H) * DPR); sc.lineJoin = sc.lineCap = 'round'; sc.filter = c.filter; shrub(sc);
  }

  function bowl(c) {
    var B = L.bowl, x = B.x, y = B.y, rx = B.r, ry = rx * .34, d = rx * .31, g;
    // Dual-layer ground-hue shadow + tight darkest contact crease directly under base
    contactAO(c, x, y + d + ry * .28, rx * 1.12, ry * .96, .34, .52);

    // Terracotta outer belly with subtle warm sunlit grass bounce at base
    c.beginPath(); c.moveTo(x - rx, y); c.bezierCurveTo(x - rx * .94, y + d + ry, x + rx * .94, y + d + ry, x + rx, y); c.closePath();
    g = c.createLinearGradient(x - rx, 0, x + rx, 0);
    g.addColorStop(0, 'rgb(214,132,84)'); g.addColorStop(.48, 'rgb(180,96,58)'); g.addColorStop(1, 'rgb(116,54,34)');
    c.fillStyle = g; c.fill();
    // Base contact darkening + soft grass bounce tint on bottom edge
    c.save(); c.clip();
    g = c.createLinearGradient(x, y + d * .4, x, y + d + ry);
    g.addColorStop(0, 'rgba(30,22,16,0)'); g.addColorStop(.72, 'rgba(30,22,16,.36)'); g.addColorStop(1, 'rgba(118,144,68,.26)');
    c.fillStyle = g; c.fillRect(x - rx, y, rx * 2, d + ry + 6);
    c.restore();

    // Carved clay rim ridge
    c.strokeStyle = 'rgba(252,212,172,.32)'; c.lineWidth = 1.1; c.beginPath(); c.ellipse(x, y + d * .55, rx * .92, ry * .88, 0, .2, PI - .2); c.stroke();
    c.fillStyle = 'rgb(200,114,70)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgb(122,56,36)'; c.beginPath(); c.ellipse(x, y + ry * .04, rx * .87, ry * .8, 0, 0, TAU); c.fill();

    // Sky-tinted birdbath water with sunlit specular crescent
    B.water = { x: x, y: y + ry * .1, rx: rx * .8, ry: ry * .7 };
    g = c.createLinearGradient(x, y - ry, x, y + ry); g.addColorStop(0, 'rgb(198,224,224)'); g.addColorStop(.55, 'rgb(142,182,186)'); g.addColorStop(1, 'rgb(96,138,144)');
    c.fillStyle = g; c.beginPath(); c.ellipse(B.water.x, B.water.y, B.water.rx, B.water.ry, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.58)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(B.water.x, B.water.y, B.water.rx * .7, B.water.ry * .55, 0, PI * 1.1, PI * 1.48); c.stroke();
    c.strokeStyle = 'rgba(255,220,182,.72)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y, rx * .99, ry * .97, 0, PI * .95, PI * 1.62); c.stroke();
    leaf(c, x + rx * .3, y + ry * .05, u * .19, u * .075, .4, [152, 144, 62], 3);

    // Small nestled pebbles + foreground grass blades & clover wrapping OVER the bottom terracotta belly!
    stone(c, x - rx * .88, y + d + ry * .15, rx * .18, .55, true, false);
    stone(c, x + rx * .82, y + d + ry * .22, rx * .14, .58, false, false);
    tuckGrass(c, x, y + d + ry * .38, rx * 2.05, 28, 1.05);
    B.perch = [[x - rx * .9, y + ry * .1, 1], [x + rx * .9, y + ry * .1, -1], [x + rx * .25, y + ry * .95, -1]];
  }

  function diya(c) {
    var x = L.diya.x, y = L.diya.y - u * .05, s = u * .21, g;
    contactAO(c, x, y + s * .42, s * 1.05, s * .38, .26, .45);
    c.beginPath(); c.moveTo(x - s, y); c.bezierCurveTo(x - s, y + s * .65, x + s * .6, y + s * .65, x + s * 1.25, y - s * .08); c.quadraticCurveTo(x + s * .3, y - s * .3, x - s, y); c.closePath();
    g = c.createLinearGradient(x - s, y - s * .3, x + s, y + s * .6); g.addColorStop(0, 'rgb(220,134,84)'); g.addColorStop(1, 'rgb(128,58,34)'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,216,174,.5)'; c.lineWidth = .9; c.beginPath(); c.moveTo(x - s * .92, y); c.quadraticCurveTo(x + s * .15, y - s * .24, x + s * 1.15, y - s * .08); c.stroke();
    c.fillStyle = 'rgb(88,48,22)'; c.beginPath(); c.ellipse(x - s * .05, y - s * .05, s * .7, s * .16, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgb(242,228,202)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + s * .7, y - s * .06); c.lineTo(x + s * 1.1, y - s * .2); c.stroke();
    L.diya.wick = [x + s * 1.12, y - s * .24];
  }

  // Lush layered watercolor hibiscus shrub (replaces cropped static 1792 sticker)
  function shrub(c) {
    var S0 = L.shrub, x0 = S0.x, i, lv = [];
    // Soft cool under-canopy cast shadow grounding the whole shrub into the lawn
    contactAO(c, x0 + S0.w * .16, H - bh * .14, S0.w * .74, bh * .32, .34, .46);
    // Arching ferns emerging from behind and around the shrub base
    fern(c, x0 + S0.w * .4, H - bh * .18, u * .86, -.36, [52, 102, 42]);
    fern(c, x0 + S0.w * .3, H - bh * .32, u * .78, -.78, [66, 118, 48]);
    fern(c, x0 + S0.w * .46, H - bh * .06, u * .66, -.12, [46, 92, 38]);

    // Subtle organic woody stems tucked INSIDE the lower canopy (never bare sticks)
    c.strokeStyle = 'rgba(72,56,38,.78)'; c.lineWidth = 2.6;
    for (i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(x0 + (i - 2) * 7, H + 4);
      c.quadraticCurveTo(x0 + (i - 2) * u * .18, H - S0.h * .28, x0 + (i - 1.8) * u * .3, H - S0.h * (.48 + rnd() * .28));
      c.stroke();
    }
    // Deep shaded lower-skirt foliage rooting the bush naturally into the lawn
    for (i = 0; i < 34; i++) {
      var la = -PI / 2 + (rnd() - .5) * 2.6, ld = .32 + rnd() * .68;
      var lx0 = x0 + Math.cos(la) * S0.w * .44 * ld, ly0 = H - bh * .04 - rnd() * S0.h * .42;
      leaf(c, lx0, ly0, u * (.26 + rnd() * .14), u * (.13 + rnd() * .05), la + (rnd() - .5) * .8, mix([28, 64, 30], [66, 114, 48], rnd()), 2);
    }
    // Main sunlit dome of serrated glossy hibiscus leaves
    for (i = 0; i < 78; i++) {
      var a = -PI / 2 + (rnd() - .5) * 2.5, d = Math.sqrt(rnd());
      lv.push([x0 + Math.cos(a) * S0.w * .54 * d, H - S0.h * .44 + Math.sin(a) * S0.h * .5 * d, a + (rnd() - .5) * .9]);
    }
    lv.sort(function (p, q) { return p[1] - q[1]; }).forEach(function (p, idx) {
      var t0 = idx / lv.length;
      leaf(c, p[0], p[1], u * (.28 + rnd() * .15), u * (.14 + rnd() * .055), p[2], mix([36, 78, 36], [108, 162, 68], rnd() * .55 + t0 * .45), 2);
    });

    // Two tight coral-red hibiscus buds for botanical realism
    [[.48, .58, -.4], [-.06, .84, -.9]].forEach(function (bd) {
      var bx0 = x0 + S0.w * .48 * bd[0], by0 = H - S0.h * bd[1];
      c.save(); c.translate(bx0, by0); c.rotate(bd[2]);
      c.fillStyle = 'rgb(212,48,58)'; c.beginPath(); c.ellipse(0, 0, u * .11, u * .055, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgb(64,116,46)'; c.beginPath(); c.ellipse(-u * .08, 0, u * .055, u * .045, 0, 0, TAU); c.fill();
      c.restore();
    });

    L.flowers = [];
    var n = W < 640 ? 2 : 3, spots = [[.28, .76], [-.14, .58], [.44, .42]];
    for (i = 0; i < n; i++) {
      var fx = x0 + S0.w * .5 * spots[i][0], fy = H - S0.h * spots[i][1], fr = u * (.24 + (i === 0 ? .03 : 0));
      var e = hibiscus(c, fx, fy, fr, -.6 + i * .42);
      L.flowers.push({ x: fx, y: fy, tip: e, r: fr });
      L.blooms.push({ x: fx, y: fy });
    }
    // Foreground grass & star jasmine tucking softly around the shrub base
    jasmine(c, x0 + S0.w * .44, H - bh * .14, u * .08);
    jasmine(c, x0 + S0.w * .56, H - bh * .19, u * .068);
    tuckGrass(c, x0 + S0.w * .14, H - bh * .06, S0.w * 1.1, 24, 1.05);
    L.shrubTop = [x0 + S0.w * .18, H - S0.h * .94];
  }

  // Blades in front of the paws, so the cat sits in the moss and not on the picture.
  function tufts(c, x, y, s, t, gust) {
    var side, i;
    for (side = -1; side <= 1; side += 2) for (i = 0; i < 9; i++) {
      var bx0 = x + side * s * (.24 + i * .026), by0 = y + 2 + (i % 3), len = s * (.07 + .05 * ((i * 7) % 5) / 4), bend = side * (i - 3) * len * .12 + Math.sin(t * 1.6 + i) * 1.2 + gust * 5;
      c.strokeStyle = i % 3 ? 'rgb(104,146,62)' : 'rgb(146,178,82)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(bx0, by0); c.quadraticCurveTo(bx0 + bend * .3, by0 - len * .7, bx0 + bend, by0 - len); c.stroke();
    }
  }

  // ---------- the guava branch ----------
  function branchArt() {
    // Low enough that a bird on it keeps its head on screen.
    var drop = u * .65, bw = Math.min(W * .55, u * 6.2), bhh = Math.min(H * .45, u * 4.2) + drop, c, i, pts = [];
    var style = window.SceneArt && window.SceneArt.style || 'plate';
    L.pivot = [-u * .4, -u * .3]; L.bw = bw + u * 2; L.bhh = bhh;
    br.width = Math.ceil(L.bw * DPR); br.height = Math.ceil(bhh * DPR); c = br.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, u * DPR, 0); c.lineCap = c.lineJoin = 'round';
    if (style === 'tone') c.filter = 'sepia(.58) saturate(.74) contrast(.97)';
    else if (style === 'ink') c.filter = 'grayscale(.8) contrast(1.22)';
    else c.filter = 'none';
    var B = [[-u, u * .26 + drop], [bw * .3, u * .05 + drop], [bw * .55, (bhh - drop) * .45 + drop], [bw * .88, (bhh - drop) * .58 + drop]];
    var at = function (t) { var m = 1 - t; return [m * m * m * B[0][0] + 3 * m * m * t * B[1][0] + 3 * m * t * t * B[2][0] + t * t * t * B[3][0], m * m * m * B[0][1] + 3 * m * m * t * B[1][1] + 3 * m * t * t * B[2][1] + t * t * t * B[3][1]]; };
    for (i = 0; i <= 40; i++) pts.push(at(i / 40));
    var twigs = [[.36, u * .3, u * 1.05], [.58, u * .85, -u * .35], [.8, u * .25, u * .85], [.97, u * .55, u * .3]], leaves = [];
    twigs.forEach(function (tw) { var p = at(tw[0]); for (var k = 0; k < 5; k++) leaves.push([p[0] + tw[1] * (k / 4) + (rnd() - .5) * u * .2, p[1] + tw[2] * (k / 4) + (rnd() - .5) * u * .2, Math.atan2(tw[2], tw[1]) + (rnd() - .5) * 1.6 + .4]); });
    for (i = 0; i < 8; i++) { var p = at(.25 + i * .1); leaves.push([p[0], p[1], PI / 2 + (rnd() - .5) * 2]); }
    var L0 = function (f) { leaves.forEach(function (l, n) { if (n % 3 === f) leaf(c, l[0], l[1], u * (.42 + rnd() * .14), u * (.17 + rnd() * .04), l[2], mix([70, 118, 52], [134, 172, 82], rnd()), 6); }); };
    L0(0);
    twigs.forEach(function (tw) { var p = at(tw[0]); c.strokeStyle = 'rgb(104,82,62)'; c.lineWidth = u * .035; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + tw[1] * .5, p[1] + tw[2] * .3, p[0] + tw[1], p[1] + tw[2]); c.stroke(); });
    for (i = 0; i < 40; i++) {
      var a = pts[i], b = pts[i + 1], w = u * (.17 - .13 * i / 40);
      c.strokeStyle = 'rgb(92,70,54)'; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      c.strokeStyle = 'rgba(176,150,120,.55)'; c.lineWidth = w * .3; c.beginPath(); c.moveTo(a[0] - w * .1, a[1] - w * .28); c.lineTo(b[0] - w * .1, b[1] - w * .28); c.stroke();
      c.strokeStyle = 'rgba(40,28,20,.45)'; c.lineWidth = w * .25; c.beginPath(); c.moveTo(a[0], a[1] + w * .3); c.lineTo(b[0], b[1] + w * .3); c.stroke();
      if (i % 3 === 0) { c.strokeStyle = 'rgba(60,44,32,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(a[0], a[1] - w * .3); c.lineTo(a[0] + w * .3, a[1] + w * .25); c.stroke(); }
    }
    L.guava = [];
    [.5, .74].forEach(function (t, n) {
      var p = at(t), fx = p[0] + u * .05, fy = p[1] + u * .42, r = u * .17;
      c.strokeStyle = 'rgb(96,82,52)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + u * .08, p[1] + u * .15, fx, fy - r); c.stroke();
      var g = c.createRadialGradient(fx - r * .35, fy - r * .35, r * .1, fx, fy, r * 1.05); g.addColorStop(0, 'rgb(222,226,140)'); g.addColorStop(.6, 'rgb(178,196,92)'); g.addColorStop(1, 'rgb(112,140,60)');
      c.fillStyle = g; c.beginPath(); c.ellipse(fx, fy, r * .95, r, 0, 0, TAU); c.fill();
      for (var k = 0; k < 14; k++) { c.fillStyle = 'rgba(90,110,40,.45)'; c.fillRect(fx + (rnd() - .5) * r * 1.4, fy + (rnd() - .5) * r * 1.4, 1, 1); }
      c.fillStyle = 'rgb(70,60,40)'; c.beginPath(); for (k = 0; k < 5; k++) { var aa = k * TAU / 5; c.moveTo(fx, fy + r * .92); c.lineTo(fx + Math.cos(aa) * r * .14, fy + r * .92 + Math.sin(aa) * r * .1); } c.lineWidth = 1.2; c.strokeStyle = 'rgb(70,60,40)'; c.stroke();
      L.guava.push({ t: t, p: p, x: fx, y: fy, r: r });
    });
    [.66, .9].forEach(function (t) {
      var p = at(t), fx = p[0] - u * .12, fy = p[1] - u * .08;
      for (var k = 0; k < 5; k++) { c.fillStyle = 'rgba(250,248,240,.95)'; c.beginPath(); c.ellipse(fx + Math.cos(k * 1.26) * u * .07, fy + Math.sin(k * 1.26) * u * .06, u * .06, u * .045, k * 1.26, 0, TAU); c.fill(); }
      for (k = 0; k < 16; k++) { var aa = rnd() * TAU, d = u * .05 * rnd(); c.strokeStyle = 'rgba(255,255,250,.9)'; c.lineWidth = .6; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.cos(aa) * d, fy + Math.sin(aa) * d); c.stroke(); c.fillStyle = 'rgb(240,214,120)'; c.fillRect(fx + Math.cos(aa) * d, fy + Math.sin(aa) * d, 1, 1); }
    });
    L0(1); L0(2);
    L.flutter = twigs.map(function (tw) { var p = at(tw[0]); return [p[0] + tw[1] * .8, p[1] + tw[2] * .8, Math.atan2(tw[2], tw[1]) + .5]; });
    var fl = u * .46, fc = flu.getContext('2d');
    flu.width = Math.ceil(fl * DPR); flu.height = Math.ceil(fl * .5 * DPR); fc.setTransform(DPR, 0, 0, DPR, 0, 0);
    leaf(fc, 1, fl * .25, fl - 2, fl * .2, 0, [122, 164, 76], 6);
    L.perches = [.42, .6, .86].map(function (t) { var p = at(t); return { k: 'branch', x: p[0], y: p[1] - u * .07, f: rnd() < .5 ? 1 : -1 }; });
    L.guava.forEach(function (gv) { L.perches.push({ k: 'branch', x: gv.p[0] - u * .02, y: gv.p[1] - u * .06, f: 1, guava: gv }); });
    brs.width = br.width; brs.height = br.height; c = brs.getContext('2d');
    c.filter = 'blur(' + Math.round(4 * DPR) + 'px)'; c.drawImage(br, 0, 0); c.filter = 'none';
    c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgb(14,30,28)'; c.fillRect(0, 0, brs.width, brs.height);
  }

  function rot(x, y) { var c = Math.cos(sway), s = Math.sin(sway), dx = x - L.pivot[0], dy = y - L.pivot[1]; return [L.pivot[0] + dx * c - dy * s, L.pivot[1] + dx * s + dy * c]; }
  function stampBranch(c, img, ox, oy, a) {
    c.save(); c.translate(L.pivot[0] + ox, L.pivot[1] + oy); c.rotate(sway); c.translate(-L.pivot[0], -L.pivot[1]); c.globalAlpha = a; c.drawImage(img, -u, 0, L.bw, L.bhh); c.restore();
  }

  // ---------- visitors ----------
  var PREF = { bulbul: ['branch', 'rock', 'shrub', 'bowl'], myna: ['rock', 'rock', 'bowl'], sparrow: ['rock', 'bowl', 'rock'], parakeet: ['branch'], robin: ['rock', 'branch', 'bowl'], sunbird: ['flower'] };
  var FQ = { bulbul: 4.5, myna: 3.8, sparrow: 5.5, parakeet: 5, robin: 4.5, sunbird: 9 };
  var STAY = { bulbul: [30, 90], myna: [40, 110], sparrow: [30, 80], parakeet: [35, 90], robin: [35, 100], sunbird: [14, 30] };

  function taken(x, y, r, me) { return birds.some(function (o) { return o !== me && o.st !== 'leave' && o.tx != null && Math.hypot(o.tx - x, o.ty - y) < r; }); }
  function groundSpot() {
    for (var i = 0; i < 30; i++) {
      var x = L.shrub.x + L.shrub.w * .5 + u * .3 + rnd() * (W - L.shrub.w - u * .6), y = shore(x) + 18 + rnd() * 24;
      if (y > H - 14) continue;
      if (Math.hypot((x - L.bowl.x) / (L.bowl.r * 1.35), (y - L.bowl.y) / (L.bowl.r * .85)) < 1) continue;
      if (Math.hypot(x - cat.x, y - cat.y) < cat.s * (cat.mode === 'awake' ? 1.45 : .95)) continue;
      if (x > W - 340 && y > H - 84) continue;
      if (Math.hypot(x - L.diya.x, y - L.diya.y) < u * .55 || taken(x, y, u * .9) || x > W - u * .4) continue;
      return { k: 'ground', x: x, y: y, f: rnd() < .5 ? 1 : -1 };
    }
    return null;
  }
  function perchFor(id) {
    var ks = PREF[id], k = ks[rnd() * ks.length | 0], list = [];
    if (k === 'ground') return groundSpot();
    if (k === 'branch') list = L.perches.filter(function (p) { return id !== 'parakeet' || p.guava || rnd() < .3; });
    if (k === 'bowl') list = L.bowl.perch.map(function (p) { return { k: 'bowl', x: p[0], y: p[1], f: p[2] }; });
    if (k === 'shrub') list = [{ k: 'shrub', x: L.shrubTop[0], y: L.shrubTop[1], f: 1 }];
    if (k === 'rock') list = [
      { k: 'rock', x: L.cat.x - L.cat.s * 1.2, y: L.cat.y - L.cat.s * .08, f: 1 },
      { k: 'rock', x: L.shrub.x + L.shrub.w * .7, y: H - (W < 640 ? 156 : 78), f: -1 }
    ];
    if (k === 'flower') list = L.flowers.map(function (fl, i) { return { k: 'flower', x: fl.tip[0] + u * .38, y: fl.tip[1] + u * .02, f: -1, i: i }; });
    list = list.filter(function (p) { return !taken(p.x, p.y, u * .9) && !onPad(p.x, p.y) && (p.k !== 'bowl' || Math.hypot(p.x - cat.x, p.y - cat.y) > cat.s * 1.45); });
    return list.length ? list[rnd() * list.length | 0] : groundSpot();
  }
  function onPad(x, y) {
    var pads = pond.pads ? pond.pads() : [];
    for (var i = 0; i < pads.length; i++) if (Math.hypot(x - pads[i].x, y - pads[i].y) < pads[i].r * .95) return true;
    return false;
  }
  function where(p) { return p.k === 'branch' ? rot(p.x, p.y) : [p.x, p.y]; }

  function arrive(id, still, quiet) {
    var n = id === 'sparrow' ? 1 + (rnd() * 3 | 0) : id === 'myna' || id === 'parakeet' ? 1 + (rnd() < .5 ? 1 : 0) : 1, made = 0;
    for (var i = 0; i < n; i++) {
      var p = perchFor(id); if (!p) break;
      var sex = (id === 'sparrow' && i) || (id !== 'sparrow' && id !== 'myna' && id !== 'bulbul' && rnd() < .4) ? 'f' : 'm', side = rnd() < .5 ? -1 : 1;
      var o = {
        sp: id, sex: sex, s: u * .58, f: p.f, fx: p.f, seed: rnd() * 10,
        perch: p, tx: p.x, ty: p.y, st: 'fly', k: 0, flap: rnd() * TAU,
        sy: 1, svy: 0, glidePh: rnd() * TAU, bank: 0,
        pose: { fly: 1, sy: 1 }, act: null, at: 1 + rnd() * 2, blink: 1.5 + rnd() * 3, until: 0, delay: i * (.45 + rnd() * .65)
      };
      o.until = STAY[id][0] + rnd() * (STAY[id][1] - STAY[id][0]);
      var w = where(p);
      o.x0 = side < 0 ? -u * 1.5 : W + u * 1.5; o.y0 = Math.max(-u, w[1] - H * (.22 + rnd() * .28)); o.x = o.x0; o.y = o.y0;
      o.dur = Math.max(1.9, Math.hypot(w[0] - o.x0, w[1] - o.y0) / (u * (id === 'parakeet' ? 6.2 : 4.1)));
      o.f = o.fx = w[0] > o.x0 ? 1 : -1;
      if (still) { o.st = p.k === 'flower' ? 'hover' : 'perch'; o.x = w[0]; o.y = w[1]; o.delay = 0; o.pose.fly = p.k === 'flower' ? 1 : 0; if (p.k === 'flower') o.f = o.fx = -1; }
      birds.push(o); made++;
    }
    if (made && !quiet) record(id);
  }

  function leave(o, fast) {
    if (o.st === 'leave') return;
    var side = o.x < W / 2 ? -1 : 1;
    o.st = 'leave'; o.k = 0; o.x0 = o.x; o.y0 = o.y; o.x1 = o.x + side * W * (.55 + rnd() * .3); o.y1 = -u * 2; o.perch = null; o.tx = o.ty = null;
    o.dur = Math.max(1.4, Math.hypot(o.x1 - o.x0, o.y1 - o.y0) / (u * (fast ? 8.2 : 5))); o.f = side;
    o.svy += 2.2; // crisp launch stretch impulse
  }

  function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function smoothKey(pose, key, tgt, rate, dt) {
    var cur = pose[key] || 0;
    pose[key] = dt > 0 ? cur + (tgt - cur) * (1 - Math.exp(-rate * dt)) : tgt;
  }

  function act(o) {
    var k = o.perch.k, id = o.sp, A = [['look', 3], ['preen', 1.2], ['flick', 1.5]], dawn = S.label === 'Dawn';
    if (k === 'ground') A.push(['peck', 3.6], [id === 'myna' ? 'walk' : 'hop', 2.4]);
    if (k === 'bowl') A.push(['drink', 4], [id === 'sparrow' || id === 'bulbul' ? 'bathe' : 'drink', 1.6]);
    if ((id === 'robin' || id === 'bulbul') && k !== 'bowl') A.push(['sing', dawn ? 4.2 : 1.4]);
    if (o.perch.guava) A.push(['nibble', 4.8]);
    var t = A.reduce(function (s, a) { return s + a[1]; }, 0) * rnd(), i = 0;
    while ((t -= A[i][1]) > 0) i++;
    var n = A[i][0], d = { look: .65, preen: 1.9, flick: .65, peck: 1.15, walk: 1.85, hop: .68, drink: 1.65, bathe: 2.6, sing: 2.2, nibble: 1.9 }[n];
    o.act = { n: n, t: 0, d: d };
    if (n === 'hop' || n === 'walk') {
      var g = groundSpot();
      if (!g || Math.hypot(g.x - o.x, g.y - o.y) > u * 1.55) { var dx = (rnd() - .5) * u * 1.15; g = { x: o.x + dx, y: o.y + (rnd() - .5) * bh * .08 }; }
      if (taken(g.x, g.y, u * .45, o) || g.x < L.shrub.x + L.shrub.w * .55 || g.x > W - u * .35 || Math.hypot(g.x - L.bowl.x, g.y - L.bowl.y) < L.bowl.r * 1.25 || Math.hypot(g.x - cat.x, g.y - cat.y) < cat.s * 1.15 || g.y < shore(g.x) + 6) {
        o.act.n = 'look'; o.act.d = .65;
      } else {
        o.act.from = [o.x, o.y]; o.act.to = [g.x, g.y]; o.f = g.x > o.x ? 1 : -1;
        o.act.d = n === 'walk' ? Math.max(.95, Math.hypot(g.x - o.x, g.y - o.y) / (u * .82)) : .66;
      }
    }
  }

  function spawnMote(x, y, kind) {
    if (motes.length > 18) motes.shift();
    motes.push({ x: x, y: y, vx: (rnd() - .5) * 14, vy: -(12 + rnd() * 10), t: 0, dur: kind === 'z' ? 2.4 : 1.7, kind: kind, ph: rnd() * TAU });
  }

  // Silky-smooth koi-grade continuous bird motion: spring squash-stretch, smooth pose blending,
  // smooth horizontal turning, burst-flap + spread-wing glide flight, landing flare & saccadic glances.
  function stepBird(o, dt, now) {
    if ((o.delay -= dt) > 0) return;
    var p = o.pose || (o.pose = {}), w, k, a;
    var target = { fly: 0, glide: 0, hover: 0, bank: 0, peck: 0, preen: 0, sing: 0, fluff: 0, crouch: 0, cock: 0, fan: 0, hx: 0, hy: 0, ba: 0, dt: 0, open: 0, dip: 0, syT: 1 };

    // Smooth horizontal facing glide (eliminates 1-frame mirror snap!)
    if (dt > 0) o.fx = lerp(o.fx == null ? o.f : o.fx, o.f, 1 - Math.exp(-11 * dt));

    if (o.st === 'fly' || o.st === 'leave') {
      o.k += dt / o.dur; k = Math.min(1, o.k);
      // Smooth hermite S-curve for takeoff/landing deceleration (no linear robot path)
      var e = o.st === 'fly' ? 1 - Math.pow(1 - ease(k), 1.6) : ease(k) * ease(k);
      var T = o.st === 'fly' ? where(o.perch) : [o.x1, o.y1];
      var cxp = (o.x0 + T[0]) / 2, cyp = Math.min(o.y0, T[1]) - u * 1.15;
      var m = 1 - e;
      var nx = m * m * o.x0 + 2 * m * e * cxp + e * e * T[0];
      var ny = m * m * o.y0 + 2 * m * e * cyp + e * e * T[1];

      // Natural burst-flap & graceful spread-wing glide alternation (sunbirds always rapid-beat)
      var glideWave = o.sp === 'sunbird' ? -1 : Math.sin(o.k * 10 + o.glidePh);
      var gliding = o.st === 'fly' && k > .2 && k < .74 && glideWave > .35 ? 1 : 0;
      if (gliding) ny += Math.sin(o.k * 18) * 1.8; // subtle buoyant thermal dip

      var dx = nx - o.x, dy = ny - o.y;
      if (Math.abs(dx) > .35) o.f = dx > 0 ? 1 : -1;
      o.x = nx; o.y = ny;

      var flapRate = gliding ? FQ[o.sp] * .16 : FQ[o.sp];
      o.flap += dt * flapRate * TAU;
      o.alt = o.st === 'fly' ? 1 - e : e;

      var flare = o.st === 'fly' && k > .74 ? ease((k - .74) / .26) : 0;
      target.fly = o.st === 'fly' && o.perch.k !== 'flower' && k > .84 ? Math.max(0, 1 - (k - .84) / .16) : 1;
      target.glide = gliding * (1 - flare);
      target.fan = flare * .75;
      target.bank = dt > 0 ? clamp(-dy / Math.max(18, Math.abs(dx) + 22) * .7 + flare * .48, -.45, .58) : 0;
      p.flap = o.flap;
      p.hover = (o.st === 'fly' && o.perch.k === 'flower' && k > .76) ? 1 : 0;

      if (k >= 1) {
        if (o.st === 'leave') { o.gone = true; return; }
        o.st = o.perch.k === 'flower' ? 'hover' : 'perch';
        o.f = o.perch.k === 'bowl' || o.perch.k === 'flower' || o.perch.k === 'rock' ? o.perch.f : o.f;
        o.t = 0;
        if (o.st === 'perch') { o.sy = .86; o.svy = -1.4; } // soft cushioned touchdown squash!
      }
    } else {
      o.t += dt;
      if (o.t > o.until) return leave(o);

      if (o.st === 'hover') {
        var fl = L.flowers[o.perch.i]; o.flap += dt * 32;
        target.fly = 1; target.hover = 1; p.flap = o.flap; o.f = -1;
        // Graceful figure-8 nectar hover
        w = [fl.tip[0] + u * .34 + Math.sin(o.t * 2.4) * u * .035, fl.tip[1] + Math.sin(o.t * 4.8) * u * .022 + u * .02];
        o.x += (w[0] - o.x) * (1 - Math.exp(-5 * dt));
        o.y += (w[1] - o.y) * (1 - Math.exp(-5 * dt));
        target.dt = -.28 + Math.max(0, Math.sin(o.t * 1.9)) * .22;
        if ((o.at -= dt) <= 0) {
          o.at = 2.4 + rnd() * 2.2;
          if (L.flowers.length > 1) o.perch = { k: 'flower', i: (o.perch.i + 1) % L.flowers.length, x: 0, y: 0, f: -1 };
        }
      } else {
        w = where(o.perch);
        if (!o.act || (o.act.n !== 'walk' && o.act.n !== 'hop')) {
          o.x += (w[0] - o.x) * (1 - Math.exp(-12 * dt));
          o.y += (w[1] - o.y) * (1 - Math.exp(-12 * dt));
        }
        p.grip = (o.perch.k === 'branch' || o.perch.k === 'shrub' || o.perch.k === 'bowl' || o.perch.k === 'rock') ? 1 : 0;
        p.noShadow = o.perch.k === 'bowl' ? 1 : 0;
        if ((o.blink -= dt) < 0) { p.blink = 1; if (o.blink < -.12) o.blink = 2.2 + rnd() * 4; } else p.blink = 0;

        if (!o.act) {
          // Subtle attentive idle tail poise
          target.cock = Math.sin((now || 0) / 1400 + o.seed) * .04;
          if ((o.at -= dt) <= 0) act(o);
        } else {
          a = o.act; a.t += dt; k = Math.min(1, a.t / a.d);
          var bump = Math.sin(k * PI);
          if (a.n === 'look') {
            // Saccadic head glance: crisp shift & held stillness
            if (k >= .35 && !a.done) { a.done = 1; o.f = -o.f; o.svy += .6; }
            target.hy = -ease(Math.min(1, k * 3)) * (1 - ease(Math.max(0, (k - .7) * 3.3))) * .035;
            target.ba = (k < .35 ? -.14 : .12) * bump;
          } else if (a.n === 'preen') {
            target.preen = ease(Math.sin(k * PI));
            target.fluff = bump * .55;
            target.hx = Math.sin(a.t * 9) * .018 * bump;
          } else if (a.n === 'flick') {
            target.cock = ease(bump) * .52;
            target.fan = ease(bump) * .45;
            target.syT = 1 - bump * .04;
          } else if (a.n === 'peck') {
            var pk = Math.pow(Math.max(0, Math.sin(k * PI * 2)), 1.5);
            target.peck = pk;
            target.crouch = pk * .25;
            target.syT = 1 - pk * .06;
          } else if (a.n === 'nibble') {
            target.peck = .36 + .32 * Math.sin(k * PI * 3) * Math.sin(k * PI * 3);
            target.ba = .45;
            target.open = .22 * Math.abs(Math.sin(a.t * 14));
          } else if (a.n === 'sing') {
            target.sing = ease(bump);
            target.open = (.35 + .45 * Math.sin(a.t * 22)) * bump;
            target.cock = bump * .24;
            target.syT = 1 + bump * .05;
            if (k > .25 && k < .75 && !a.mote && rnd() < dt * 2.5) { a.mote = 1; spawnMote(o.x + o.f * o.s * .3, o.y - o.s * .72, 'note'); }
          } else if (a.n === 'drink') {
            target.peck = ease(bump); target.dip = -.08;
            if (k > .48 && !a.done) { a.done = 1; ripple(o.x + o.f * o.s * .34, L.bowl.water.y); }
          } else if (a.n === 'bathe') {
            target.fluff = .9; target.crouch = .65; target.fly = .28 * bump;
            p.flap = a.t * 36;
            if (rnd() < dt * 7) { ripple(o.x + (rnd() - .5) * o.s * .45, L.bowl.water.y); drop(o.x, o.y - o.s * .2); }
          } else if (a.n === 'walk') {
            var wk = ease(k);
            o.x = lerp(a.from[0], a.to[0], wk);
            o.y = lerp(a.from[1], a.to[1], wk);
            p.walk = a.t * 8.5;
            target.hx = Math.sin(a.t * 8.5) * .028;
            target.hy = Math.abs(Math.cos(a.t * 8.5)) * -.014;
            if (k >= 1) { o.perch = { k: 'ground', x: a.to[0], y: a.to[1], f: o.f }; o.tx = a.to[0]; o.ty = a.to[1]; }
          } else if (a.n === 'hop') {
            // 3-beat biomechanical hop: 0..0.22 anticipation crouch -> 0.22..0.82 airy arc -> 0.82..1.0 cushioned settle
            if (k < .22) {
              var ck = ease(k / .22);
              target.crouch = ck * .45;
              target.syT = 1 - ck * .14;
            } else if (k < .84) {
              if (!a.launched) { a.launched = 1; o.svy += 2.6; }
              var hk = (k - .22) / .62;
              var arc = Math.sin(hk * PI);
              o.x = lerp(a.from[0], a.to[0], ease(hk));
              o.y = lerp(a.from[1], a.to[1], hk) - arc * u * .19;
              target.syT = 1 + (arc - .4) * .12;
              target.cock = arc * .22;
            } else {
              if (!a.landed) { a.landed = 1; o.x = a.to[0]; o.y = a.to[1]; o.sy = .85; o.svy = -1.6; }
              target.crouch = (1 - (k - .84) / .16) * .25;
            }
            if (k >= 1) { o.perch = { k: 'ground', x: a.to[0], y: a.to[1], f: o.f }; o.tx = a.to[0]; o.ty = a.to[1]; }
          }
          if (k >= 1) { o.act = null; o.at = .85 + rnd() * 2.5; p.walk = null; }
        }
      }
    }

    // Second-order damped spring for organic squash-and-stretch (k=210, c=13)
    if (dt > 0) {
      var accS = (target.syT - o.sy) * 210 - o.svy * 13;
      o.svy += accS * dt;
      o.sy = clamp(o.sy + o.svy * dt, .78, 1.24);
    }
    p.sy = o.sy;

    // Smoothly blend ALL pose channels so no posture ever snaps mechanically
    smoothKey(p, 'fly', target.fly, 10, dt);
    smoothKey(p, 'glide', target.glide, 7, dt);
    smoothKey(p, 'bank', target.bank, 8, dt);
    smoothKey(p, 'peck', target.peck, 13, dt);
    smoothKey(p, 'preen', target.preen, 7, dt);
    smoothKey(p, 'sing', target.sing, 9, dt);
    smoothKey(p, 'fluff', target.fluff, 7, dt);
    smoothKey(p, 'crouch', target.crouch, 11, dt);
    smoothKey(p, 'cock', target.cock, 10, dt);
    smoothKey(p, 'fan', target.fan, 9, dt);
    smoothKey(p, 'hx', target.hx, 14, dt);
    smoothKey(p, 'hy', target.hy, 14, dt);
    smoothKey(p, 'ba', target.ba, 11, dt);
    smoothKey(p, 'dt', target.dt, 9, dt);
    smoothKey(p, 'open', target.open, 18, dt);
    smoothKey(p, 'dip', target.dip, 12, dt);
    p.hover = target.hover || p.hover;
  }

  var rings = [], drops = [];
  function ripple(x, y) { rings.push({ x: x, y: y, t: 0 }); if (rings.length > 12) rings.shift(); }
  function drop(x, y) { for (var i = 0; i < 3; i++) drops.push({ x: x, y: y, vx: (rnd() - .5) * u * 1.2, vy: -u * (.8 + rnd() * .8), t: 0 }); }

  // ---------- the cat ----------
  function stepCat(dt) {
    var c = cat, m = minute(), mid = m > 690 && m < 900;
    if ((c.mt -= dt) <= 0 && c.pet <= 0) {
      var r = rnd(), near = birds.some(function (o) { return o.st === 'perch' && (o.perch.k === 'ground' || o.perch.k === 'bowl'); });
      c.mode = S.night ? (r < .85 ? 'sleep' : 'doze') : mid ? (r < .35 ? 'sleep' : r < .75 ? 'doze' : 'awake') : near && r < .8 ? 'awake' : r < .55 ? 'awake' : r < .85 ? 'doze' : 'sleep';
      c.mt = 18 + rnd() * 40;
    }
    c.pet = Math.max(0, c.pet - dt);
    c.dab = Math.max(0, (c.dab || 0) - dt);
    if (c.mode === 'awake' && c.pet <= 0 && c.dab <= 0 && (c.dabWait = (c.dabWait || 7) - dt) <= 0) {
      c.dabWait = 9 + rnd() * 8;
      c.dab = 1.6;
      var wx = c.x + c.f * c.s * .72, wy = Math.min(H - bh + 8, shore(wx) - 6);
      if (pond.ripple) pond.ripple(wx, wy, 36, .85);
      spawnMote(wx, wy - 8, 'note');
    }
    var tgt = null, best = 1e9;
    if (c.mode !== 'sleep') birds.forEach(function (o) { if (o.delay > 0) return; var d = Math.hypot(o.x - c.x, o.y - c.y) * (o.st === 'perch' ? 1 : .6); if (d < best) { best = d; tgt = [o.x, o.y]; } });
    if (!tgt && (c.bt -= dt) <= 0) { c.bt = 3 + rnd() * 4; c.look = [c.x - (rnd() * .8 + .1) * W * .5, H * (.3 + rnd() * .5)]; }
    if (!tgt) tgt = c.look || [c.x - W * .3, H * .5];
    if (c.pet > 0) tgt = [c.x + c.f * c.s * .2, c.y + c.s];
    var yaw = clamp((tgt[0] - c.x) * c.f / (c.s * 1.6), -1, 1), pit = clamp((tgt[1] - (c.y - c.s * .5)) / (c.s * 2), -1, 1);
    var dn = c.mode === 'sleep' ? 1 : c.mode === 'doze' ? .35 : 0, ey = c.mode === 'sleep' ? 0 : c.mode === 'doze' ? .3 : 1;
    if (c.pet > 0) { dn = 0; ey = c.pet > 1.2 && c.pet < 2.4 ? .08 : 1; }
    var k = 1 - Math.exp(-2.8 * dt);
    c.down += (dn - c.down) * k * .6; c.eyes += (ey - c.eyes) * k; c.yaw += (yaw - c.yaw) * k; c.pitch += (pit - c.pitch) * k;
    c.tail += dt * (c.mode === 'awake' ? (best < c.s * 4 ? 5.2 : 1.5) : .45);
    c.flick *= Math.exp(-6.5 * dt); if (rnd() < dt * .09) c.flick = (rnd() < .5 ? -1 : 1) * .34;
    if ((c.bt2 = (c.bt2 || 3) - dt) < -.16) c.bt2 = rnd() < .2 ? .2 : 3 + rnd() * 5;
    c.blink = c.bt2 < 0 ? Math.sin(Math.min(1, -c.bt2 / .16) * PI) : 0;
    c.wide = best < c.s * 3 ? 1 : 0;
    // Gentle sleepy "z" mote when deeply asleep
    if (c.mode === 'sleep' && c.down > .75 && (c.zt = (c.zt || 4) - dt) <= 0) {
      c.zt = 4.5 + rnd() * 3.5;
      if (c.head) spawnMote(c.head[0] - c.s * .06, c.head[1] - c.s * .22, 'z');
    }
  }

  // ---------- ambient micro-life: butterflies, damselfly, petals, dappled canopy sunlight ----------
  function stepAmbient(dt, t) {
    if (!dt) return;
    var sunny = S.day > .35;
    // Drifting blossom petals & sunlit pollen on a gentle shared courtyard breeze
    petals.forEach(function (pt) {
      pt.x += (pt.vx + Math.sin(t * .6 + pt.ph) * 6) * dt;
      pt.y += (pt.vy + Math.cos(t * .85 + pt.ph) * 3.5) * dt;
      pt.rot += pt.vr * dt;
      if (pt.x > W + 20) { pt.x = -16; pt.y = rnd() * (H - bh * .25); }
      if (pt.y > H + 10) { pt.y = -12; pt.x = rnd() * W; }
    });

    // Painted butterflies visiting real courtyard blooms
    if (sunny) butterflies.forEach(function (bf) {
      bf.t -= dt;
      if (bf.st === 'rest') {
        bf.flap += dt * 2.4;
        if (bf.t <= 0) {
          bf.st = 'fly';
          bf.t = 3.2 + rnd() * 3.5;
          var next = L.blooms.length ? L.blooms[rnd() * L.blooms.length | 0] : { x: W * (.2 + rnd() * .6), y: H - bh * .5 };
          bf.tx = next.x + (rnd() - .5) * 10;
          bf.ty = next.y - 3;
        }
      } else {
        var dx = bf.tx - bf.x, dy = bf.ty - bf.y, dist = Math.hypot(dx, dy);
        var spd = clamp(dist * 1.4, 24, 62);
        var wobX = Math.cos(t * 2.6 + bf.ph) * 18, wobY = Math.sin(t * 3.9 + bf.ph) * 14;
        var desVx = dist > 4 ? (dx / dist) * spd + wobX * Math.min(1, dist / 60) : 0;
        var desVy = dist > 4 ? (dy / dist) * spd + wobY * Math.min(1, dist / 60) : 0;
        bf.vx = lerp(bf.vx, desVx, 1 - Math.exp(-3.4 * dt));
        bf.vy = lerp(bf.vy, desVy, 1 - Math.exp(-3.4 * dt));
        bf.x += bf.vx * dt; bf.y += bf.vy * dt;
        if (Math.hypot(bf.vx, bf.vy) > 4) bf.ang = Math.atan2(bf.vy, bf.vx);
        bf.flap += dt * 15;
        if (dist < 10 || bf.t <= 0) {
          bf.st = 'rest';
          bf.t = 3 + rnd() * 4.5;
          bf.vx = bf.vy = 0;
        }
      }
    });

    // Iridescent pond damselfly skimming & hovering over water
    if (damsel && sunny) {
      damsel.wing += dt * 48;
      damsel.t -= dt;
      if (damsel.st === 'hover') {
        damsel.x += Math.sin(t * 4.2 + damsel.ph) * 6 * dt;
        damsel.y += Math.cos(t * 5.5 + damsel.ph) * 4 * dt;
        if (damsel.t <= 0) {
          damsel.st = 'dart';
          damsel.tx = W * (.16 + rnd() * .68);
          damsel.ty = H * (.16 + rnd() * .48);
          damsel.t = 1.6 + rnd() * 1.6;
        }
      } else {
        var ddx = damsel.tx - damsel.x, ddy = damsel.ty - damsel.y, ddist = Math.hypot(ddx, ddy);
        var dspd = clamp(ddist * 3.1, 45, 165);
        damsel.vx = lerp(damsel.vx, ddist > 2 ? (ddx / ddist) * dspd : 0, 1 - Math.exp(-6.5 * dt));
        damsel.vy = lerp(damsel.vy, ddist > 2 ? (ddy / ddist) * dspd : 0, 1 - Math.exp(-6.5 * dt));
        damsel.x += damsel.vx * dt; damsel.y += damsel.vy * dt;
        if (Math.hypot(damsel.vx, damsel.vy) > 8) damsel.ang = Math.atan2(damsel.vy, damsel.vx);
        if (ddist < 10 || damsel.t <= 0) {
          damsel.st = 'hover';
          damsel.t = 2.4 + rnd() * 3.2;
          damsel.vx = damsel.vy = 0;
        }
      }
    }

    // Floating micro-motes (song notes, purr hearts, sleepy Zs)
    motes = motes.filter(function (m) {
      m.t += dt;
      m.x += (m.vx + Math.sin(m.t * 3 + m.ph) * 8) * dt;
      m.y += m.vy * dt;
      return m.t < m.dur;
    });
  }

  function drawAmbient(c, t) {
    var sunny = S.day;
    var style = window.SceneArt && window.SceneArt.style || 'plate';
    c.filter = 'none';

    // 1. Swaying dappled overhead sunlight across the lawn during daylight/dawn/dusk
    if (sunny > .25) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (var d = 0; d < 4; d++) {
        var dx = W * (.16 + d * .23) + Math.sin(t * .38 + d * 1.6) * u * .35;
        var dy = Math.min(H - bh, shore(dx)) + bh * (.36 + (d % 2) * .22) + Math.cos(t * .31 + d) * 6;
        c.save(); c.translate(dx, dy); c.scale(1.6, .52);
        soft(c, 0, 0, u * (.7 + (d % 2) * .25), [255, 244, 194], .075 * sunny);
        c.restore();
      }
      c.restore();
    }

    // 2. Gently bobbing petals inside the terracotta birdbath
    if (L.bowl && L.bowl.water) {
      var Bw = L.bowl.water;
      bowlPetals.forEach(function (bp) {
        var px = Bw.x + Math.cos(bp.ang + Math.sin(t * .45 + bp.ph) * .18) * Bw.rx * bp.dist;
        var py = Bw.y + Math.sin(bp.ang + Math.cos(t * .38 + bp.ph) * .15) * Bw.ry * bp.dist;
        c.save(); c.translate(px, py); c.rotate(t * .18 + bp.ph);
        c.fillStyle = css(bp.col, .9);
        c.beginPath(); c.ellipse(0, 0, bp.r, bp.r * .58, 0, 0, TAU); c.fill();
        c.restore();
      });
    }

    // 3. Drifting blossom petals & golden sunlit pollen motes
    if (sunny > .15 && (!pond.tune || pond.tune().petals)) {
      petals.forEach(function (pt) {
        if (pt.kind === 'pollen') {
          var gl = .35 + .45 * Math.sin(t * 1.6 + pt.ph);
          c.fillStyle = 'rgba(255,244,196,' + (gl * sunny * .65).toFixed(3) + ')';
          c.beginPath(); c.arc(pt.x, pt.y, pt.sz, 0, TAU); c.fill();
        } else {
          c.save(); c.translate(pt.x, pt.y); c.rotate(pt.rot);
          c.scale(1, .55 + .45 * Math.abs(Math.sin(t * 1.9 + pt.ph)));
          c.fillStyle = pt.kind === 'gold' ? 'rgba(248,186,58,' + (.78 * sunny).toFixed(3) + ')' : 'rgba(248,162,174,' + (.82 * sunny).toFixed(3) + ')';
          c.beginPath(); c.ellipse(0, 0, pt.sz, pt.sz * .62, 0, 0, TAU); c.fill();
          c.restore();
        }
      });
    }

    // 4. Iridescent pond damselfly
    if (damsel && sunny > .35) {
      var al = clamp((sunny - .35) / .4, 0, 1);
      c.save(); c.translate(damsel.x, damsel.y); c.rotate(damsel.ang);
      c.globalAlpha = al * .9;
      // Soft shadow on pond below
      c.fillStyle = 'rgba(12,32,28,.16)'; c.beginPath(); c.ellipse(4, 14, 7, 2.2, 0, 0, TAU); c.fill();
      // Shimmering translucent dual wings
      var wFlap = .65 + .35 * Math.sin(damsel.wing);
      [-1, 1].forEach(function (sd) {
        c.fillStyle = 'rgba(218,248,255,.46)';
        c.beginPath(); c.ellipse(-1, sd * 6.5 * wFlap, 3.2, 7.2 * wFlap, sd * .22, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(-4.5, sd * 5.2 * wFlap, 2.5, 5.8 * wFlap, sd * .35, 0, TAU); c.fill();
      });
      // Slender sapphire-teal body
      c.strokeStyle = 'rgb(34,168,188)'; c.lineWidth = 1.9;
      c.beginPath(); c.moveTo(-11, 0); c.lineTo(3.5, 0); c.stroke();
      c.fillStyle = 'rgb(74,214,226)'; c.beginPath(); c.arc(4.2, 0, 1.8, 0, TAU); c.fill();
      c.restore();
    }

    // 5. Painted butterflies (dual-wing flutter + soft wing-fanning when perched on flowers)
    if (sunny > .35) {
      var ba = clamp((sunny - .35) / .4, 0, 1);
      butterflies.forEach(function (bf) {
        var span = bf.st === 'rest' ? (.32 + .52 * Math.abs(Math.sin(bf.flap))) : (.18 + .82 * Math.abs(Math.sin(bf.flap)));
        var sz = bf.sz;
        c.save(); c.translate(bf.x, bf.y);
        c.globalAlpha = ba * .94;
        if (bf.st === 'fly') {
          c.fillStyle = 'rgba(18,38,28,.16)';
          c.beginPath(); c.ellipse(4, 14, sz * .8, sz * .3, 0, 0, TAU); c.fill();
        }
        c.rotate(bf.ang + PI / 2);
        var rim = css(bf.col.rim), main = css(bf.col.main);
        [-1, 1].forEach(function (sd) {
          c.save(); c.scale(sd * span, 1);
          c.strokeStyle = rim; c.fillStyle = main; c.lineWidth = sz * .2; c.lineJoin = 'round';
          // Hindwing, then the pointed forewing over it.
          c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(sz * .78, -sz * .04, sz, sz * .62, sz * .56, sz * .82); c.bezierCurveTo(sz * .2, sz * .96, 0, sz * .5, 0, sz * .16); c.closePath(); c.stroke(); c.fill();
          c.beginPath(); c.moveTo(0, -sz * .16); c.bezierCurveTo(sz * .3, -sz * .92, sz, -sz * 1.04, sz * 1.16, -sz * .76); c.bezierCurveTo(sz * 1.12, -sz * .28, sz * .72, sz * .06, 0, sz * .04); c.closePath(); c.stroke(); c.fill();
          c.lineWidth = sz * .05; c.beginPath();
          [[.86, -.66], [.8, -.3], [.66, .42], [.4, .66]].forEach(function (v) { c.moveTo(sz * .06, 0); c.quadraticCurveTo(sz * v[0] * .4, sz * v[1] * .7, sz * v[0], sz * v[1]); });
          c.stroke();
          c.fillStyle = rim; c.beginPath(); c.moveTo(sz * .66, -sz * .9); c.quadraticCurveTo(sz * .74, -sz * .48, sz * 1.13, -sz * .46); c.quadraticCurveTo(sz * 1.24, -sz * .98, sz * .66, -sz * .9); c.fill();
          c.fillStyle = css(bf.col.dot, .95);
          [[.94, -.78, .08], [1.02, -.62, .06], [.82, .5, .05], [.62, .7, .05]].forEach(function (d) { c.beginPath(); c.arc(sz * d[0], sz * d[1], sz * d[2], 0, TAU); c.fill(); });
          c.restore();
        });
        c.fillStyle = c.strokeStyle = 'rgb(44,34,28)'; c.lineWidth = Math.max(.8, sz * .06);
        c.beginPath(); c.ellipse(0, sz * .14, sz * .1, sz * .44, 0, 0, TAU); c.fill();
        c.beginPath(); c.arc(0, -sz * .36, sz * .12, 0, TAU); c.fill();
        [-1, 1].forEach(function (sd) {
          c.beginPath(); c.moveTo(0, -sz * .42); c.quadraticCurveTo(sd * sz * .1, -sz * .78, sd * sz * .34, -sz * .92); c.stroke();
          c.beginPath(); c.arc(sd * sz * .34, -sz * .92, sz * .06, 0, TAU); c.fill();
        });
        c.restore();
      });
    }

    // 6. Expressive micro-motes (birdsong notes, cat purr hearts, sleepy Zs)
    motes.forEach(function (m) {
      var k = m.t / m.dur, al = Math.sin(k * PI);
      c.save(); c.translate(m.x, m.y); c.globalAlpha = al * .85;
      if (m.kind === 'heart') {
        c.fillStyle = 'rgb(246,132,140)';
        var s = 4.2 + k * 1.5;
        c.beginPath();
        c.moveTo(0, s * .35);
        c.bezierCurveTo(-s, -s * .35, -s * .55, -s, 0, -s * .3);
        c.bezierCurveTo(s * .55, -s, s, -s * .35, 0, s * .35);
        c.fill();
      } else if (m.kind === 'note') {
        c.fillStyle = 'rgb(252,246,226)'; c.strokeStyle = 'rgb(252,246,226)'; c.lineWidth = 1.2;
        c.beginPath(); c.ellipse(0, 0, 2.8, 2, -.35, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(2.4, 0); c.lineTo(2.4, -8); c.lineTo(6.5, -6.5); c.stroke();
      } else if (m.kind === 'z') {
        c.fillStyle = 'rgba(248,244,232,.9)'; c.font = '600 ' + Math.round(9 + k * 4) + 'px Georgia, serif';
        c.fillText('z', 0, 0);
      }
      c.restore();
    });
    c.filter = 'none';
  }

  // ---------- light: clock grade, mist, moon, diya, fireflies ----------
  function clock(instant) {
    var m = minute();
    S = CL.sky(m);
    var gr = $('grade'), first = !gr.style.backgroundColor;
    if (first || instant) gr.style.transition = instant ? 'background-color 600ms ease' : 'none';
    else gr.style.transition = speed > 1 ? 'background-color 900ms linear' : '';
    gr.style.backgroundColor = 'rgb(' + S.mul + ')';
    if (first) { void gr.offsetWidth; gr.style.transition = ''; }
    $('light').style.background = 'radial-gradient(circle at ' + (S.gx * 100).toFixed(1) + '% ' + (S.gy * 100).toFixed(1) + '%, rgba(' + S.glow + ',' + S.ga.toFixed(3) + '), transparent 62%)';
    root.dataset.sky = S.label.toLowerCase();
    var sl = $('sky-label'), st = $('sky-time');
    if (sl) sl.textContent = previewMin !== null ? S.label + ' preview' : S.label;
    if (st) st.textContent = hm(new Date().setHours(0, m, 0, 0));
    if (S.label === 'Dawn') earn('monsoon-dawn');
    if (S.night) earn('diwali-night');
  }

  // Tints the top layer toward the hour. Multiply turns soft edges the tint's colour, which
  // reads as haze under a light tint and as depth under a dark one.
  function gradeLife() {
    var lo = Math.min(S.mul[0], S.mul[1], S.mul[2]), k = 1 - lo / 255;
    if (lo > 253) return;
    if (lo > 125) {
      var tint = S.mul.map(function (m) { return Math.round(170 * (m - lo) / 255 / k); });
      lx.globalCompositeOperation = 'source-atop'; lx.fillStyle = css(tint, k); lx.fillRect(0, 0, W, H); lx.globalCompositeOperation = 'source-over';
      return;
    }
    if (shadeCv.width !== lf.width || shadeCv.height !== lf.height) { shadeCv.width = lf.width; shadeCv.height = lf.height; }
    var g = shadeCv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, shadeCv.width, shadeCv.height);
    g.drawImage(lf, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = css(S.mul); g.fillRect(0, 0, shadeCv.width, shadeCv.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(lf, 0, 0);
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, lf.width, lf.height); lx.drawImage(shadeCv, 0, 0);
    lx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function glow(now) {
    var night = 1 - S.day, on = night > .25 || S.diya > 0 || S.flies > 0, t = now / 1000, i;
    if (!on && !glowOn) return;
    gx = lx;
    gx.setTransform(DPR, 0, 0, DPR, 0, 0); glowOn = on;
    if (!on) return;
    gx.globalCompositeOperation = 'lighter';
    if (night > .25) {
      var mx = W * .78, my = H * .2, k = (night - .25) / .75;
      soft(gx, mx, my, u * 1.1, [200, 214, 255], .18 * k);
      soft(gx, mx, my, u * .3, [236, 240, 255], .42 * k);
      // A broken glimmer: short bowed strokes that drift and blink, not a ruled stack.
      gx.lineCap = 'round'; gx.lineWidth = 1.5;
      for (i = 0; i < 16; i++) {
        var tw = .6 + .4 * Math.sin(t * 1.1 + i * 2.3), lx0 = mx + Math.sin(i * 7.1 + t * .5) * u * (.08 + i * .02), ly0 = my + u * .12 + i * u * .06 + Math.sin(i * 3.7) * 3, hw = u * (.03 + .09 * Math.abs(Math.sin(i * 5.3))) * tw;
        gx.strokeStyle = 'rgba(230,236,255,' + (.5 * k * tw * (1 - i / 17)).toFixed(3) + ')';
        gx.beginPath(); gx.moveTo(lx0 - hw, ly0); gx.quadraticCurveTo(lx0, ly0 + 2.5, lx0 + hw, ly0); gx.stroke();
      }
    }
    if (S.diya > 0 && L.diya.wick) {
      var w = L.diya.wick, fl = 1 + .08 * Math.sin(t * 13) + .05 * Math.sin(t * 31 + 1), fh = u * .17 * fl;
      soft(gx, w[0], w[1] - fh * .4, u * 2.1, [255, 158, 66], .24 * S.diya);
      soft(gx, w[0], w[1] - fh * .4, u * .52, [255, 200, 118], .38 * S.diya);
      gx.globalCompositeOperation = 'source-over';
      var g = gx.createLinearGradient(w[0], w[1] - fh, w[0], w[1]); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(.35, 'rgba(255,190,80,' + S.diya + ')'); g.addColorStop(1, 'rgba(255,250,220,' + S.diya + ')');
      gx.fillStyle = g; gx.beginPath(); gx.moveTo(w[0], w[1] - fh + Math.sin(t * 9) * 1.5); gx.quadraticCurveTo(w[0] + fh * .32, w[1] - fh * .3, w[0], w[1]); gx.quadraticCurveTo(w[0] - fh * .32, w[1] - fh * .3, w[0], w[1] - fh + Math.sin(t * 9) * 1.5); gx.fill();
      gx.globalCompositeOperation = 'lighter';
    }
    if (S.flies > 0) flies.forEach(function (o, n) {
      if (n > S.flies * flies.length) return;
      o.a += (Math.sin(t * .7 + o.ph) * .9) * .03; o.x += Math.cos(o.a) * .25 * o.r; o.y += Math.sin(o.a) * .18 * o.r;
      if (o.x < 0 || o.x > W) o.a = PI - o.a; if (o.y < H - bh * 2.2 || o.y > H - 8) o.a = -o.a;
      var b = Math.pow(Math.max(0, Math.sin(t * (.9 + o.r * .5) + o.ph)), 4);
      if (b > .02) { soft(gx, o.x, o.y, 7.5 * o.r, [210, 255, 120], .52 * b); gx.fillStyle = 'rgba(240,255,200,' + b.toFixed(3) + ')'; gx.fillRect(o.x - .8, o.y - .8, 1.6, 1.6); }
    });
    if (night > .5 && cat && cat.eyes > .5 && cat.head) { soft(gx, cat.head[0], cat.head[1] - cat.s * .03, cat.s * .06, [200, 255, 140], .25 * cat.eyes * night); }
    gx.globalCompositeOperation = 'source-over';
  }

  // ---------- each frame, after the pond ----------
  function frame(now) {
    var b = pond.box();
    if (!b[0]) return;
    if (b[0] !== W || b[1] !== H || b[2] !== DPR) layout();
    var dt = moving() && prev ? Math.min(.05, (now - prev) / 1000) : 0, t = now / 1000, c = lx; prev = moving() ? now : 0;
    // One wind for the whole garden: a slow drift with the odd gust.
    var gust = Math.pow(Math.max(0, Math.sin(t * .23) * Math.sin(t * .61 + 1)), 2);
    if (dt) { sway = .012 * Math.sin(t * .37) + .007 * Math.sin(t * .91 + 1) + .014 * gust * Math.sin(t * 2.6); sched(dt); }
    birds.forEach(function (o) { if (o.st === 'perch' && onPad(o.x, o.y)) leave(o); });
    birds.forEach(function (o) { stepBird(o, dt, now); }); birds = birds.filter(function (o) { return !o.gone; });
    if (dt) { stepCat(dt); stepAmbient(dt, t); }
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
    // Water lapping the banks; drawn first so the stones hide it.
    if (L.edge) { var lap = Math.sin(t * 1.3); c.save(); c.translate(0, lap * 2); c.strokeStyle = 'rgba(224,246,240,' + (.42 - lap * .16).toFixed(3) + ')'; c.lineWidth = 1.6; c.stroke(L.edge); c.restore(); }
    c.drawImage(bk, 0, 0, W, H);
    if (S.mist > 0) for (var i = 0; i < 4; i++) { var mxx = ((t * (6 + i * 3) + i * W * .3) % (W + u * 8)) - u * 4; c.save(); c.translate(mxx, H * (.25 + i * .14)); c.scale(1, .28); soft(c, 0, 0, u * (3 + i), [244, 240, 236], .22 * S.mist); c.restore(); }
    stampBranch(c, brs, u * .55, u * 1.1, .22);
    stampBranch(c, br, 0, 0, 1);
    L.flutter.forEach(function (f, n) {
      var q = rot(f[0], f[1]), fl = u * .46;
      c.save(); c.translate(q[0], q[1]); c.rotate(f[2] + sway + (moving() ? .1 * Math.sin(t * 2.7 + n * 2) + .3 * gust * Math.sin(t * 8 + n) : 0)); c.drawImage(flu, 0, -fl * .25, fl, fl * .5); c.restore();
    });
    var lean = .011 * Math.sin(t * 1.25) + .03 * gust * Math.sin(t * 3.1);
    c.save(); c.transform(1, 0, moving() ? lean : 0, 1, moving() ? -lean * H : 0, 0); c.drawImage(shb, 0, H - L.shbH, shb.width / DPR, L.shbH); c.restore();
    rings = rings.filter(function (r) { r.t += dt; return r.t < 1.2; });
    rings.forEach(function (r) { var k = r.t / 1.2, B = L.bowl.water; c.strokeStyle = 'rgba(255,255,255,' + (.6 * (1 - k)).toFixed(3) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(r.x, r.y, Math.min(B.rx * .9, 3 + k * u * .35), Math.min(B.ry * .9, (3 + k * u * .35) * .34), 0, 0, TAU); c.stroke(); });
    drops = drops.filter(function (d) { d.t += dt; d.vy += u * 4 * dt; d.x += d.vx * dt; d.y += d.vy * dt; return d.t < .5; });
    c.fillStyle = 'rgba(220,240,250,.8)'; drops.forEach(function (d) { c.beginPath(); c.arc(d.x, d.y, 1.3, 0, TAU); c.fill(); });
    drawAmbient(c, t);
    var rain = pond.tune ? pond.tune().rain : 0;
    if (rain > .02) {
      c.save();
      c.strokeStyle = 'rgba(214, 236, 240,' + (.18 + rain * .38).toFixed(3) + ')';
      c.lineWidth = 1;
      var dropsN = Math.round(18 + rain * 46);
      for (var ri = 0; ri < dropsN; ri++) {
        var rx = ((ri * 97 + t * (180 + rain * 220)) % (W + 40)) - 20;
        var ry = ((ri * 53 + t * (420 + rain * 280)) % (H + 30)) - 15;
        c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 11 + rain * 8); c.stroke();
      }
      c.restore();
    }
    var day = S.day, on = birds.filter(function (o) { return o.delay <= 0; });
    window.SceneRig.sun.tone = S.night ? 'night' : S.label === 'Day' ? 'day' : 'gold';
    on.forEach(function (o) { if ((o.st === 'fly' || o.st === 'leave') && o.alt > .05 && day > .2) { c.save(); c.translate(o.x + o.alt * u * .7, o.y + o.alt * u * 2); c.scale(1, .3); soft(c, 0, 0, o.s * .5, [14, 34, 28], .18 * day * (1 - o.alt * .48)); c.restore(); } });
    var still = on.filter(function (o) { return o.st === 'perch'; }).sort(function (p, q) { return p.y - q.y; }), drawn = false;
    var puss = function () { drawn = true; cat.head = CT.draw(c, cat, now, S.night, S.diya); tufts(c, cat.x, cat.y + 3, cat.s, t, gust); };
    still.forEach(function (o) { if (!drawn && o.y > cat.y) puss(); BD.draw(c, o, now); });
    if (!drawn) puss();
    on.forEach(function (o) { if (o.st !== 'perch') BD.draw(c, o, now); });
    gradeLife();
    glow(now);
  }

  // Arrivals follow the clock: a busy dawn, a quiet noon, a second rush before dusk, nobody at night.
  var acc = 0;
  function sched(dt) {
    acc += dt; if (acc < 1) return;
    var m = minute(), max = W < 700 ? 3 : 4, n = birds.filter(function (o) { return o.st !== 'leave'; }).length;
    if (n < max && rnd() < CL.activity(m) / 3600 * acc * (n ? 1 : 2.2)) arrive(CL.pick(m, rnd));
    acc = 0;
  }

  // Paused or reduced motion: birds come and go between frames, without flying.
  setInterval(function () {
    clock();
    if (moving() || document.hidden) return;
    var m = minute();
    birds.forEach(function (o) { o.t = (o.t || 0) + 20; if (o.t > o.until) o.gone = true; });
    birds = birds.filter(function (o) { return !o.gone; });
    if (birds.length < 3 && rnd() < CL.activity(m) / 180) arrive(CL.pick(m, rnd), true);
    pond.redraw();
  }, 2e4);
  setInterval(function () { if (!document.hidden && previewMin === null) clock(); }, speed > 1 ? 1000 : 10000);

  // ---------- the visit log & collector stamps ----------
  var KEY = 'scenes:pond', STAMP_KEY = 'scenes:stamps', log = null, stamps = {}, capT = 0, lastCap = 0, lastPetCap = 0;
  try { log = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  try { stamps = JSON.parse(localStorage.getItem(STAMP_KEY)) || {}; } catch (e) {}
  log = CL.merge(log, [], Date.now());
  function save() { log.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) {} }
  function earn(id) {
    if (stamps[id]) return;
    stamps[id] = Date.now();
    try { localStorage.setItem(STAMP_KEY, JSON.stringify(stamps)); } catch (e) {}
  }
  function name(id) { return CL.BIRDS.filter(function (b) { return b.id === id; })[0]; }
  function hm(ts) { return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  function count() { var n = $('count'); if (n) n.textContent = log.v.length ? String(log.v.length) : ''; }
  function caption(text, ms) {
    var c = $('caption'); if (!c || (!names && wall)) return;
    c.textContent = text; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(function () { c.classList.remove('on'); }, ms || 5000);
  }
  function record(id) {
    log = CL.merge(log, [[id, Date.now(), 0]], Date.now()); save(); count();
    earn('first-visitor');
    if (CL.BIRDS.every(function (b) { return log.seen[b.id]; })) earn('global-birder');
    var b = name(id), now = Date.now();
    if (now - lastCap > 12000) { lastCap = now; caption(b.name + ' · ' + b.hi); }
  }

  var PEAK = {
    bulbul: 'All day',
    myna: 'Morning & afternoon',
    sparrow: 'Morning & afternoon',
    parakeet: 'Dawn & dusk',
    robin: 'Dawn & dusk',
    sunbird: 'Morning & midday'
  };
  var STAMPS = [
    { id: 'first-visitor', title: 'First Visitor', hint: 'Spot a garden bird' },
    { id: 'koi-keeper', title: 'Koi Keeper', hint: 'Feed the koi' },
    { id: 'cat-whisperer', title: 'Cat Friend', hint: 'Pet the sleeping cat' },
    { id: 'monsoon-dawn', title: 'Dawn Chorus', hint: 'Visit at dawn' },
    { id: 'diwali-night', title: 'Diya Light', hint: 'Visit after dark' },
    { id: 'global-birder', title: 'Full Flock', hint: 'See all 6 species' }
  ];

  // Optional high-res natural-history portraits & collector medallions (falls back cleanly on file://)
  var portraitSheet = { img: null, meta: null }, badgeSheet = { img: null, meta: null };
  if (location.protocol !== 'file:') {
    var loadImg = function (src) { return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; }); };
    var loadJson = function (src) { return fetch(src).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    Promise.all([loadJson('assets/3d/portraits-birds-india-atlas.json'), loadImg('assets/3d/portraits-birds-india-atlas.webp')]).then(function (pair) {
      if (pair[0] && pair[1]) { portraitSheet.meta = pair[0]; portraitSheet.img = pair[1]; if ($('log') && $('log').open) render(); }
    });
    Promise.all([loadJson('assets/3d/badges-achievements-atlas.json'), loadImg('assets/3d/badges-achievements-atlas.webp')]).then(function (pair) {
      if (pair[0] && pair[1]) { badgeSheet.meta = pair[0]; badgeSheet.img = pair[1]; if ($('log') && $('log').open) render(); }
    });
  }

  function render() {
    var ul = $('visitors'), today = {};
    log = CL.merge(log, [], Date.now());
    log.v.forEach(function (e) { (today[e[0]] = today[e[0]] || []).push(e); });
    if (Object.keys(log.seen).length) earn('first-visitor');
    if (CL.BIRDS.every(function (b) { return log.seen[b.id]; })) earn('global-birder');
    ul.textContent = '';
    CL.BIRDS.forEach(function (b) {
      var li = document.createElement('li'), cv = document.createElement('canvas'), v = today[b.id] || [], d = document.createElement('div'), away = v.filter(function (e) { return e[2]; }).length;
      cv.width = 136; cv.height = 116; cv.setAttribute('aria-hidden', 'true');
      var spr = portraitSheet.meta && portraitSheet.meta.sprites && portraitSheet.meta.sprites[b.id];
      if (portraitSheet.img && spr) {
        var ctx = cv.getContext('2d');
        var sc = Math.min((cv.width - 8) / spr.w, (cv.height - 8) / spr.h);
        var dw = spr.w * sc, dh = spr.h * sc;
        ctx.drawImage(portraitSheet.img, spr.x, spr.y, spr.w, spr.h, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
      } else {
        BD.portrait(cv, b.id);
      }
      d.innerHTML = '<div class="sp-line"><strong></strong><span lang="hi"></span><span class="sp-peak"></span></div><em class="sp-latin"></em><small></small>';
      var line = d.children[0];
      line.children[0].textContent = b.name;
      line.children[1].textContent = b.hi;
      line.children[2].textContent = PEAK[b.id] || 'Daytime';
      d.children[1].textContent = b.latin;
      d.children[2].textContent = v.length ? v.length + (v.length > 1 ? ' visits' : ' visit') + ', last at ' + hm(v[v.length - 1][1]) + (away ? ' (' + away + ' while you were away)' : '') : log.seen[b.id] ? 'Not yet today. First seen ' + new Date(log.seen[b.id]).toLocaleDateString([], { day: 'numeric', month: 'short' }) + '.' : 'Not seen yet.';
      if (!v.length) li.className = 'none';
      li.appendChild(cv); li.appendChild(d); ul.appendChild(li);
    });
    var seen = CL.BIRDS.filter(function (b) { return log.seen[b.id]; }).length;
    $('seen').textContent = seen + ' of ' + CL.BIRDS.length + ' species seen · ' + S.label + ', ' + hm(new Date().setHours(0, minute(), 0, 0));
    var fill = $('seen-fill');
    if (fill) fill.style.width = Math.round((seen / CL.BIRDS.length) * 100) + '%';

    var sul = $('stamps');
    if (sul) {
      sul.textContent = '';
      var earnedN = 0;
      STAMPS.forEach(function (st) {
        var unlocked = !!stamps[st.id];
        if (unlocked) earnedN++;
        var li = document.createElement('li');
        if (!unlocked) li.className = 'locked';
        var cv = document.createElement('canvas');
        cv.width = 96; cv.height = 96; cv.setAttribute('aria-hidden', 'true');
        var bspr = badgeSheet.meta && badgeSheet.meta.sprites && badgeSheet.meta.sprites[st.id];
        var g = cv.getContext('2d');
        if (badgeSheet.img && bspr) {
          var sc = Math.min(90 / bspr.w, 90 / bspr.h);
          var dw = bspr.w * sc, dh = bspr.h * sc;
          g.drawImage(badgeSheet.img, bspr.x, bspr.y, bspr.w, bspr.h, (96 - dw) / 2, (96 - dh) / 2, dw, dh);
        } else {
          g.strokeStyle = '#6c7c78'; g.lineWidth = 3; g.beginPath(); g.arc(48, 48, 36, 0, TAU); g.stroke();
          g.fillStyle = '#6c7c78'; g.font = '600 28px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(st.title.charAt(0), 48, 50);
        }
        var t = document.createElement('strong'); t.textContent = st.title;
        var sm = document.createElement('small'); sm.textContent = unlocked ? 'Earned' : st.hint;
        li.appendChild(cv); li.appendChild(t); li.appendChild(sm);
        sul.appendChild(li);
      });
      var scEl = $('stamps-count');
      if (scEl) scEl.textContent = earnedN + ' / ' + STAMPS.length;
    }
  }

  function back() {
    var now = Date.now();
    if (log.last && now - log.last > 6e5) {
      var v = CL.away(log.last, now, Math.random);
      if (v.length) { log = CL.merge(log, v, now); count(); caption(v.length + (v.length > 1 ? ' visits' : ' visit') + ' while you were away. Open Visitors to see who came.', 7000); }
    }
    save();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); else { back(); clock(); } });
  addEventListener('pagehide', save);
  setInterval(function () { if (!document.hidden) save(); }, 6e4);

  // ---------- input and hosts ----------
  pond.water = function (x, y) { return y < shore(x) - 6 && !(x < L.shrub.x + L.shrub.w * .55 && y > H - L.shrub.h); };
  pond.after = frame;
  box.addEventListener('pointerdown', function (e) {
    var r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (pond.water(x, y)) earn('koi-keeper');
    birds.forEach(function (o) { if (o.delay <= 0 && Math.hypot(o.x - x, o.y - o.s * .3 - y) < u * 1.1) leave(o, 1); });
    if (cat && Math.hypot(x - cat.x, y - (cat.y - cat.s * .35)) < cat.s * .65) {
      cat.pet = 3; cat.mode = 'awake'; cat.mt = 25;
      earn('cat-whisperer');
      var hx0 = cat.head ? cat.head[0] : cat.x, hy0 = cat.head ? cat.head[1] - cat.s * .2 : cat.y - cat.s * .6;
      spawnMote(hx0 - 6, hy0, 'heart');
      spawnMote(hx0 + 8, hy0 - 6, 'heart');
      var now = Date.now();
      if (now - lastPetCap > 8000) { lastPetCap = now; caption('The cat stretches on its warm stone.', 3600); }
    } else if (L.bowl && L.bowl.water && Math.hypot((x - L.bowl.water.x) / L.bowl.water.rx, (y - L.bowl.water.y) / L.bowl.water.ry) < 1.05) {
      ripple(x, y);
      drop(x, y - 4);
    }
    if (!moving()) pond.redraw();
  });
  var pb = $('pause');
  function playing(v) { pond.play(v); if (pb) { pb.setAttribute('aria-pressed', String(!v)); pb.querySelector('span').textContent = v ? 'Pause' : 'Play'; } }
  if (pb) pb.addEventListener('click', function () { playing(!pond.playing()); });
  if (pb && !pond.playing()) playing(false);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function (e) { playing(!e.matches); });
  var dl = $('log');
  if ($('feed')) $('feed').addEventListener('click', function () { earn('koi-keeper'); if (pond.feed) pond.feed(); });

  var quiet = 0;
  function wake() {
    root.classList.remove('idle');
    clearTimeout(quiet);
    quiet = setTimeout(function () { root.classList.add('idle'); }, 4000);
  }
  ['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach(function (n) { document.addEventListener(n, wake, { passive: true }); });
  wake();
  if ($('log-open')) $('log-open').addEventListener('click', function () { clock(); render(); dl.showModal(); });
  if ($('log-close')) $('log-close').addEventListener('click', function () { dl.close(); });
  if (dl) dl.addEventListener('click', function (e) { if (e.target === dl) dl.close(); });

  // Accessible roving tablist inside Field Guide (WAI-ARIA APG: ArrowLeft/Right/Home/End)
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.sheet-tabs [role="tab"]'));
  function selectTab(tab) {
    tabs.forEach(function (t) {
      var active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
      var panel = $(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !active;
    });
  }
  tabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') next = tabs[(idx + tabs.length - 1) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next); next.focus(); }
    });
  });

  function setLook(val) {
    window.SceneArt.style = val;
    root.dataset.look = val;
    try { localStorage.setItem('scenes:style', val); } catch (e) {}
    document.querySelectorAll('input[name="look"]').forEach(function (r) { r.checked = r.value === val; });
    layout(); render();
  }
  document.querySelectorAll('input[name="look"]').forEach(function (r) {
    r.checked = r.value === window.SceneArt.style;
    r.addEventListener('change', function () { setLook(r.value); });
  });

  // Sky / time-of-day live preview buttons
  var skyBtns = Array.prototype.slice.call(document.querySelectorAll('.sky-btn'));
  function setSkyPreview(val) {
    previewMin = val === '' || val == null ? null : +val;
    skyBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-sky-min') === String(val || ''))); });
    clock(true);
    if (dl && dl.open) render();
    if (!moving()) pond.redraw();
  }
  skyBtns.forEach(function (b) {
    b.addEventListener('click', function () { setSkyPreview(b.getAttribute('data-sky-min')); });
  });

  if ($('copy-plash')) $('copy-plash').addEventListener('click', function () {
    var btn = $('copy-plash'), st = $('copy-status');
    var url = 'https://scenes.anmshpndy.com/?wallpaper';
    function done() {
      btn.textContent = 'Copied';
      if (st) st.textContent = 'Plash wallpaper URL copied to clipboard.';
      setTimeout(function () { btn.textContent = 'Copy URL'; if (st) st.textContent = ''; }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) {}
    }
  });

  // Global keyboard shortcuts (instant, zero animation delay)
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'f' || e.key === 'F') {
      if (!dl || !dl.open) { e.preventDefault(); earn('koi-keeper'); if (pond.feed) pond.feed(); }
    } else if (e.key === 'v' || e.key === 'V') {
      e.preventDefault();
      if (dl && dl.open) dl.close(); else if (dl) { clock(); render(); dl.showModal(); }
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault(); playing(!pond.playing());
    } else if (e.key === '1') { setLook('plate'); }
      else if (e.key === '2') { setLook('tone'); }
      else if (e.key === '3') { setLook('ink'); }
  });
  window.wallpaperPropertyListener = {
    applyGeneralProperties: function (p) { if (p.fps) pond.fps = Math.max(10, Math.min(60, p.fps)); },
    applyUserProperties: function (p) { if (p.shownames) names = !!p.shownames.value; },
    setPaused: function (v) { pond.hold = !!v; pond.tick(); }
  };
  window.livelyPropertyListener = function (n, v) { if (n === 'shownames') names = !!v; if (n === 'fps') pond.fps = [20, 30, 60][v] || 30; };
  if (q.get('fps')) pond.fps = Math.max(10, Math.min(60, +q.get('fps')));

  (function pondControls() {
    var defaults = { fish: 12, size: 100, light: 72, waves: 64, rain: 0, lilies: true, petals: true };
    var saved = defaults;
    try { saved = Object.assign({}, defaults, JSON.parse(localStorage.getItem('scenes:pond') || '{}')); } catch (e) {}
    function show(id, text) { var el = $(id); if (el) el.textContent = text; }
    function apply(next, persist) {
      if ($('set-fish')) $('set-fish').value = next.fish;
      if ($('set-size')) $('set-size').value = next.size;
      if ($('set-light')) $('set-light').value = next.light;
      if ($('set-waves')) $('set-waves').value = next.waves;
      if ($('set-rain')) $('set-rain').value = next.rain;
      show('out-fish', String(next.fish));
      show('out-size', (next.size / 100).toFixed(1));
      show('out-light', (next.light / 100).toFixed(1));
      show('out-waves', (next.waves / 100).toFixed(1));
      show('out-rain', (next.rain / 100).toFixed(1));
      if ($('set-lilies')) $('set-lilies').setAttribute('aria-pressed', String(!!next.lilies));
      if ($('set-petals')) $('set-petals').setAttribute('aria-pressed', String(!!next.petals));
      if (pond.setFish) pond.setFish(+next.fish);
      if (pond.tune) pond.tune({ size: next.size / 100, light: next.light / 100, waves: next.waves / 100, rain: next.rain / 100, lilies: next.lilies, petals: next.petals });
      if (persist !== false) try { localStorage.setItem('scenes:pond', JSON.stringify(next)); } catch (e) {}
      saved = next;
    }
    function read() {
      return {
        fish: +($('set-fish') && $('set-fish').value) || defaults.fish,
        size: +($('set-size') && $('set-size').value) || defaults.size,
        light: +($('set-light') && $('set-light').value) || 0,
        waves: +($('set-waves') && $('set-waves').value) || 0,
        rain: +($('set-rain') && $('set-rain').value) || 0,
        lilies: !$('set-lilies') || $('set-lilies').getAttribute('aria-pressed') !== 'false',
        petals: !$('set-petals') || $('set-petals').getAttribute('aria-pressed') !== 'false'
      };
    }
    ['set-fish', 'set-size', 'set-light', 'set-waves', 'set-rain'].forEach(function (id) {
      if ($(id)) $(id).addEventListener('input', function () { apply(read()); });
    });
    if ($('set-lilies')) $('set-lilies').addEventListener('click', function () {
      var next = read(); next.lilies = this.getAttribute('aria-pressed') !== 'true'; apply(next);
    });
    if ($('set-petals')) $('set-petals').addEventListener('click', function () {
      var next = read(); next.petals = this.getAttribute('aria-pressed') !== 'true'; apply(next);
    });
    if ($('set-reset')) $('set-reset').addEventListener('click', function () { apply(Object.assign({}, defaults)); });
    function setSettings(open) {
      var panel = $('settings-panel');
      if (!panel) return;
      if (open && dl && dl.open) dl.close();
      panel.hidden = !open;
      if (open) panel.focus(); else if ($('log-open')) $('log-open').focus({ preventScroll: true });
    }
    if ($('settings-open')) $('settings-open').addEventListener('click', function () { setSettings(true); });
    if ($('settings-close')) $('settings-close').addEventListener('click', function () { setSettings(false); });
    if ($('timer-chip')) $('timer-chip').addEventListener('click', function () { setSettings(true); });
    document.addEventListener('keydown', function (e) {
      var panel = $('settings-panel');
      if (!panel || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 's' || e.key === 'S') { e.preventDefault(); setSettings(panel.hidden); }
      else if (e.key === 'Escape' && !panel.hidden) setSettings(false);
    });
    document.addEventListener('pointerdown', function (e) {
      var panel = $('settings-panel');
      if (!panel || panel.hidden || (e.target.closest && e.target.closest('.settings, .bar'))) return;
      panel.hidden = true;
    });
    apply(saved, false);

    if ($('full')) $('full').addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(function () {});
    });
    document.addEventListener('fullscreenchange', function () {
      root.classList.toggle('bare', !!document.fullscreenElement);
      if ($('full')) $('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
    });

    var soundBtn = $('sound'), audio = null, soundOn = false;
    function stopSound() {
      soundOn = false;
      if (soundBtn) soundBtn.setAttribute('aria-pressed', 'false');
      if (audio) { try { audio.ctx.close(); } catch (e) {} audio = null; }
    }
    function startSound() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC(), rate = ctx.sampleRate, buf = ctx.createBuffer(1, rate * 2, rate), data = buf.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * .35;
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      var filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 680;
      var gain = ctx.createGain(); gain.gain.value = .045;
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination); src.start();
      audio = { ctx: ctx }; soundOn = true;
      if (soundBtn) soundBtn.setAttribute('aria-pressed', 'true');
    }
    if (soundBtn) soundBtn.addEventListener('click', function () { if (soundOn) stopSound(); else startSound(); });

    var timer = { mode: 'focus', left: 25 * 60, running: false }, timerId = 0;
    function paintTimer() {
      var mm = String(Math.floor(timer.left / 60)).padStart(2, '0'), ss = String(timer.left % 60).padStart(2, '0');
      if ($('timer-time')) $('timer-time').textContent = mm + ':' + ss;
      if ($('timer-mode')) $('timer-mode').textContent = timer.mode;
      if ($('timer')) $('timer').classList.toggle('on', timer.running);
      var chip = $('timer-chip');
      if (chip) { chip.hidden = !timer.running; chip.textContent = mm + ':' + ss; chip.setAttribute('aria-label', mm + ':' + ss + ' ' + timer.mode + ', open pond controls'); }
      if ($('timer-toggle')) $('timer-toggle').setAttribute('aria-label', mm + ':' + ss + ' ' + timer.mode + ', ' + (timer.running ? 'pause focus timer' : 'start focus timer'));
    }
    function tickTimer() {
      if (!timer.running) return;
      if (timer.left > 1) timer.left--;
      else if (timer.mode === 'focus') {
        timer.mode = 'break'; timer.left = 5 * 60;
        if (pond.feed) pond.feed(W * .5, H * .42);
        caption('Focus is done. The koi gather while you rest.', 4200);
      } else {
        timer.mode = 'focus'; timer.left = 25 * 60; timer.running = false;
        caption('Break is over. Start another focus when you are ready.', 4200);
      }
      paintTimer();
    }
    if ($('timer-toggle')) $('timer-toggle').addEventListener('click', function () {
      timer.running = !timer.running;
      if (timer.running && !timerId) timerId = setInterval(tickTimer, 1000);
      paintTimer();
    });
    if ($('timer-reset')) $('timer-reset').addEventListener('click', function () {
      timer = { mode: 'focus', left: 25 * 60, running: false }; paintTimer();
    });
    paintTimer();
  })();

  clock(); back(); count();
  var m0 = minute();
  if (CL.activity(m0) > 0) setTimeout(function () { if (!W) return; arrive(CL.pick(m0, rnd), true); if (moving()) setTimeout(function () { arrive(CL.pick(minute(), rnd)); }, 4000 + Math.random() * 4000); pond.redraw(); }, 50);
  else if (!log.v.length) caption('Night in the garden. The birds come back at dawn.', 6000);
  if (!log.v.length && CL.activity(m0) > 0) setTimeout(function () { caption('Birds visit on your clock. Tap the water to feed the koi.', 6000); }, 600);
})();
