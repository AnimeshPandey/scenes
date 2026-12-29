// The pond garden: the bank, a guava branch, the visitors, the cat, and the light of the viewer's clock.
(function () {
  var pond = window.koiPond, CL = window.SceneClock, BD = window.SceneBirds, CT = window.SceneCat;
  if (!pond || !CL || !BD || !CT) return;
  var root = document.documentElement, box = document.getElementById('garden'), $ = function (id) { return document.getElementById(id); };
  var bk = $('bank'), bx = bk.getContext('2d'), lf = $('life'), lx = lf.getContext('2d'), gw = $('glow'), gx = gw.getContext('2d');
  var q = new URLSearchParams(location.search), wall = q.has('wallpaper') || root.hasAttribute('data-wallpaper');
  var fixed = /^(\d\d?):(\d\d)$/.exec(q.get('time') || ''), speed = Math.max(1, +q.get('speed') || 1), t0 = Date.now(), previewMin = null;
  var TAU = Math.PI * 2, PI = Math.PI, W = 0, H = 0, DPR = 1, u = 60, bh = 120, L = {}, birds = [], cat = null, flies = [], S = CL.sky(720), prev = 0, glowOn = false, names = true;
  var br = document.createElement('canvas'), brs = document.createElement('canvas'), sway = 0, seed = 11;
  var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  if (wall) root.classList.add('wall');
  root.dataset.look = window.SceneArt.style || 'plate';

  function css(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k | 0, a[1] + (b[1] - a[1]) * k | 0, a[2] + (b[2] - a[2]) * k | 0]; }
  function minute() {
    if (previewMin !== null) return previewMin;
    var e = (Date.now() - t0) / 6e4 * speed;
    return fixed ? (+fixed[1] * 60 + +fixed[2] + e) % 1440 : CL.minute(new Date(t0 + e * 6e4));
  }
  function top(x) { return H - bh + bh * (.07 * Math.sin(x / W * 6.3 + 1) + .05 * Math.sin(x / W * 15 + 2) + .025 * Math.sin(x * .031)); }
  function moving() { return pond.playing() && !document.hidden && !pond.hold; }

  // ---------- layout and the baked bank ----------
  function layout() {
    var b = pond.box(); W = b[0]; H = b[1]; DPR = b[2];
    u = Math.max(58, Math.min(120, Math.min(W, H * 1.5) * .19)); bh = Math.max(118, Math.min(230, H * .21)); seed = 11;
    L.shrub = { x: Math.min(W * .08, u * .8), w: u * 2, h: bh * .85 + u * 1.5 };
    L.bowl = { x: W < 700 ? W * .5 : W * .36, r: u * .74 }; L.bowl.y = top(L.bowl.x) + bh * .34;
    L.cat = { x: W - Math.max(u * .95, W * .12), y: H - bh * .38, s: u * 1.15 };
    L.diya = { x: L.shrub.x + u * 1.25, y: H - bh * .3 };
    [bk, lf, gw].forEach(function (c) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); });
    bake(); branchArt();
    if (!cat) cat = { x: L.cat.x, y: L.cat.y, s: L.cat.s, f: -1, down: .2, eyes: 1, yaw: 0, pitch: 0, tail: 0, flick: 0, blink: 0, mode: 'awake', mt: 8, look: null, bt: 3, pet: 0 };
    cat.x = L.cat.x; cat.y = L.cat.y; cat.s = L.cat.s;
    flies = []; for (var i = 0; i < 18; i++) flies.push({ x: rnd() * W, y: H - bh * (.2 + rnd() * 1.6), a: rnd() * TAU, ph: rnd() * TAU, r: .6 + rnd() * .9 });
    birds.forEach(function (o) { if (o.perch && o.perch.k === 'ground') o.perch = null, leave(o, 1); });
  }

  function soft(c, x, y, r, col, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

  function stone(c, x, y, r, e, moss) {
    var P = new Path2D(), n0 = rnd() * TAU, n1 = rnd() * TAU, i, a, rr, st = mix([150, 142, 128], [126, 120, 104], rnd()), hl = mix(st, [255, 250, 236], .4), dk = mix(st, [20, 26, 20], .45);
    for (i = 0; i <= 36; i++) { a = i * TAU / 36; rr = r * (1 + .06 * Math.sin(2 * a + n0) + .04 * Math.sin(3 * a + n1)); P[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr * e); }
    P.closePath();
    c.save(); c.shadowColor = 'rgba(18,26,18,.38)'; c.shadowBlur = 8 * DPR; c.shadowOffsetX = 3 * DPR; c.shadowOffsetY = 5 * DPR; c.fillStyle = css(st); c.fill(P); c.restore();
    c.save(); c.clip(P);
    var g = c.createRadialGradient(x - r * .35, y - r * .4 * e, r * .05, x + r * .1, y + r * .1, r * 1.2);
    g.addColorStop(0, css(hl)); g.addColorStop(.5, css(st)); g.addColorStop(1, css(dk)); c.fillStyle = g; c.fill(P);
    for (i = 0; i < 6; i++) soft(c, x + (rnd() - .5) * r * 1.4, y + (rnd() - .5) * r * e * 1.4, r * (.25 + rnd() * .3), rnd() < .5 ? hl : dk, .14);
    if (moss) { g = c.createLinearGradient(x, y - r * e, x, y - r * e * .2); g.addColorStop(0, 'rgba(118,146,70,.85)'); g.addColorStop(1, 'rgba(96,124,58,0)'); c.fillStyle = g; c.fill(P); for (i = 0; i < r * 2; i++) { a = rnd() * TAU; c.fillStyle = css(rnd() < .5 ? [142, 170, 84] : [74, 100, 46], .5); c.fillRect(x + Math.cos(a) * r * .7 * rnd(), y - r * e * (.4 + rnd() * .5), 1.1, 1.1); } }
    g = c.createLinearGradient(x, y + r * e * .2, x, y + r * e); g.addColorStop(0, 'rgba(20,26,20,0)'); g.addColorStop(1, 'rgba(20,26,20,.3)'); c.fillStyle = g; c.fill(P);
    for (i = 0; i < r; i++) { a = rnd() * TAU; var d = Math.sqrt(rnd()) * r * .9; c.fillStyle = css(rnd() < .5 ? dk : hl, .25); c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * e, .9, .9); }
    soft(c, x - r * .38, y - r * .44 * e, r * .22, [255, 255, 250], .3);
    c.restore();
    c.strokeStyle = css(dk, .45); c.lineWidth = .7; c.stroke(P);
  }

  function leaf(c, x, y, len, wid, a, col, veins) {
    c.save(); c.translate(x, y); c.rotate(a);
    var P = new Path2D(); P.moveTo(0, 0); P.bezierCurveTo(len * .25, -wid, len * .72, -wid * .9, len, 0); P.bezierCurveTo(len * .72, wid * .9, len * .25, wid, 0, 0);
    c.fillStyle = css(col); c.fill(P);
    c.save(); c.clip(P);
    var g = c.createLinearGradient(0, -wid, 0, wid); g.addColorStop(0, 'rgba(255,255,230,.22)'); g.addColorStop(.5, 'rgba(255,255,230,0)'); g.addColorStop(1, 'rgba(10,30,10,.28)'); c.fillStyle = g; c.fill(P);
    c.strokeStyle = css(mix(col, [230, 240, 190], .45), .55); c.lineWidth = Math.max(.6, wid * .07); c.beginPath(); c.moveTo(len * .04, 0); c.quadraticCurveTo(len * .5, -wid * .08, len * .96, 0); c.stroke();
    c.lineWidth = Math.max(.4, wid * .04); c.beginPath();
    for (var i = 1; i <= veins; i++) { var t = i / (veins + 1); [-1, 1].forEach(function (s) { c.moveTo(len * t, -wid * .04 * t); c.quadraticCurveTo(len * (t + .06), s * wid * .45, len * (t + .14), s * wid * .78 * Math.sin(Math.PI * Math.min(1, t + .12))); }); }
    c.stroke(); c.restore();
    c.strokeStyle = css(mix(col, [10, 30, 10], .45), .4); c.lineWidth = .6; c.stroke(P);
    c.restore();
  }

  function hibiscus(c, x, y, r, a) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1, .82);
    for (var i = 0; i < 5; i++) {
      c.save(); c.rotate(i * TAU / 5 + .3);
      var P = new Path2D(); P.moveTo(0, 0); P.bezierCurveTo(r * .2, -r * .5, r * 1.05, -r * .62, r * 1.02, -r * .05); P.bezierCurveTo(r * 1.05, r * .3, r * .5, r * .42, 0, 0);
      var g = c.createRadialGradient(0, 0, r * .05, 0, 0, r * 1.05); g.addColorStop(0, 'rgb(120,10,34)'); g.addColorStop(.22, 'rgb(196,28,48)'); g.addColorStop(.8, 'rgb(222,52,58)'); g.addColorStop(1, 'rgb(240,104,96)');
      c.fillStyle = g; c.fill(P);
      c.strokeStyle = 'rgba(120,10,30,.35)'; c.lineWidth = .6; c.beginPath();
      for (var k = -2; k <= 2; k++) { c.moveTo(r * .15, 0); c.quadraticCurveTo(r * .5, k * r * .08, r * .92, k * r * .14 - r * .08); }
      c.stroke(); c.strokeStyle = 'rgba(255,170,160,.5)'; c.lineWidth = .8; c.stroke(P); c.restore();
    }
    c.restore();
    var ex = x + Math.cos(a - .5) * r * 1.15, ey = y + Math.sin(a - .5) * r * 1.15 * .82 - r * .2;
    c.strokeStyle = 'rgb(246,214,196)'; c.lineWidth = Math.max(1, r * .07); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 - r * .15, ex, ey); c.stroke();
    for (i = 0; i < 9; i++) { var t = .55 + i * .05; c.fillStyle = 'rgb(250,206,70)'; c.beginPath(); c.arc(x + (ex - x) * t + Math.sin(i * 2) * r * .08, y + (ey - y) * t + Math.cos(i * 2) * r * .08, r * .04, 0, TAU); c.fill(); }
    c.fillStyle = 'rgb(200,30,50)'; for (i = 0; i < 5; i++) { c.beginPath(); c.arc(ex + Math.cos(i * 1.26) * r * .06, ey + Math.sin(i * 1.26) * r * .06, r * .035, 0, TAU); c.fill(); }
    return [ex, ey];
  }

  function bake() {
    var c = bx, i, x, y, P = new Path2D(), E = new Path2D();
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
    P.moveTo(-20, H + 20);
    for (x = -20; x <= W + 26; x += 6) { E[x > -20 ? 'lineTo' : 'moveTo'](x, top(x)); P.lineTo(x, top(x)); }
    P.lineTo(W + 26, H + 20); P.closePath();
    [[14, .07], [8, .12], [3.5, .24]].forEach(function (s) { c.strokeStyle = 'rgba(232,242,232,' + s[1] + ')'; c.lineWidth = s[0]; c.stroke(E); });
    var g = c.createLinearGradient(0, H - bh * 1.15, 0, H); g.addColorStop(0, 'rgb(80,74,52)'); g.addColorStop(.16, 'rgb(96,110,58)'); g.addColorStop(.55, 'rgb(108,134,64)'); g.addColorStop(1, 'rgb(88,116,52)');
    c.fillStyle = g; c.fill(P);
    c.save(); c.clip(P);
    for (i = 0; i < W * bh / 2600; i++) { x = rnd() * W; y = top(x) + rnd() * bh; soft(c, x, y, u * (.3 + rnd() * .6), rnd() < .3 ? [128, 112, 74] : rnd() < .5 ? [132, 160, 80] : [70, 96, 44], .22); }
    soft(c, L.bowl.x, L.bowl.y + L.bowl.r * .2, L.bowl.r * 1.6, [122, 104, 70], .3);
    var G = [[86, 120, 48], [112, 148, 62], [138, 168, 78], [72, 100, 40], [158, 176, 92]];
    for (i = 0; i < W * bh / 22; i++) {
      x = rnd() * W; var yt = top(x); y = yt + 4 + rnd() * (H - yt); var k = Math.min(1, (y - yt) / bh), len = (3 + rnd() * 5) * (.7 + k * .9), lean = (rnd() - .5) * .8;
      c.strokeStyle = css(G[rnd() * G.length | 0], .55 + rnd() * .4); c.lineWidth = .7 + k * .7;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * len * .3, y - len * .6, x + lean * len, y - len); c.stroke();
    }
    for (i = 0; i < W / 40; i++) { x = rnd() * W; y = top(x) + bh * (.3 + rnd() * .6); c.fillStyle = 'rgba(246,244,232,.85)'; for (var p = 0; p < 6; p++) { c.beginPath(); c.ellipse(x + Math.cos(p) * 2.2, y + Math.sin(p) * 1.4, 1.6, .9, p, 0, TAU); c.fill(); } c.fillStyle = 'rgb(236,190,60)'; c.beginPath(); c.arc(x, y, 1.2, 0, TAU); c.fill(); }
    c.restore();
    for (x = -u * .2; x < W + u * .3;) { var r = u * (.14 + rnd() * .2); if (x > L.shrub.x + L.shrub.w * .45 || rnd() < .4) stone(c, x, top(x) + r * .22, r, .6 + rnd() * .2, rnd() < .55); x += r * (1.2 + rnd() * 1.1); }

    // The cat's warm stone, the diya's, and the bowl.
    stone(c, L.cat.x - L.cat.s * .02, L.cat.y - L.cat.s * .02, L.cat.s * .62, .3, false);
    stone(c, L.diya.x, L.diya.y, u * .3, .38, false);
    bowl(c); diya(c);
    shrub(c);
  }

  function bowl(c) {
    var B = L.bowl, x = B.x, y = B.y, rx = B.r, ry = rx * .34, d = rx * .3, g;
    c.save(); c.translate(x + rx * .18, y + d + ry * .4); c.scale(1, .32); soft(c, 0, 0, rx * 1.25, [20, 28, 18], .4); c.restore();
    c.beginPath(); c.moveTo(x - rx, y); c.bezierCurveTo(x - rx * .95, y + d + ry, x + rx * .95, y + d + ry, x + rx, y); c.closePath();
    g = c.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, 'rgb(208,124,78)'); g.addColorStop(.5, 'rgb(176,92,56)'); g.addColorStop(1, 'rgb(122,58,36)'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(250,200,160,.25)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + d * .55, rx * .93, ry * .9, 0, .2, PI - .2); c.stroke();
    c.fillStyle = 'rgb(196,110,68)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgb(128,60,38)'; c.beginPath(); c.ellipse(x, y + ry * .04, rx * .87, ry * .8, 0, 0, TAU); c.fill();
    B.water = { x: x, y: y + ry * .1, rx: rx * .8, ry: ry * .7 };
    g = c.createLinearGradient(x, y - ry, x, y + ry); g.addColorStop(0, 'rgb(190,214,214)'); g.addColorStop(1, 'rgb(104,146,150)');
    c.fillStyle = g; c.beginPath(); c.ellipse(B.water.x, B.water.y, B.water.rx, B.water.ry, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(B.water.x, B.water.y, B.water.rx * .7, B.water.ry * .55, 0, PI * 1.1, PI * 1.45); c.stroke();
    c.strokeStyle = 'rgba(255,214,176,.7)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y, rx * .99, ry * .97, 0, PI * .95, PI * 1.6); c.stroke();
    leaf(c, x + rx * .3, y + ry * .05, u * .2, u * .08, .4, [150, 140, 60], 3);
    B.perch = [[x - rx * .9, y + ry * .1, 1], [x + rx * .9, y + ry * .1, -1], [x + rx * .25, y + ry * .95, -1]];
  }

  function diya(c) {
    var x = L.diya.x, y = L.diya.y - u * .05, s = u * .2, g;
    c.beginPath(); c.moveTo(x - s, y); c.bezierCurveTo(x - s, y + s * .65, x + s * .6, y + s * .65, x + s * 1.25, y - s * .08); c.quadraticCurveTo(x + s * .3, y - s * .3, x - s, y); c.closePath();
    g = c.createLinearGradient(x - s, y - s * .3, x + s, y + s * .6); g.addColorStop(0, 'rgb(214,128,80)'); g.addColorStop(1, 'rgb(130,60,34)'); c.fillStyle = g; c.fill();
    c.fillStyle = 'rgb(92,52,24)'; c.beginPath(); c.ellipse(x - s * .05, y - s * .05, s * .7, s * .16, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgb(240,226,200)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + s * .7, y - s * .06); c.lineTo(x + s * 1.1, y - s * .2); c.stroke();
    L.diya.wick = [x + s * 1.12, y - s * .24];
  }

  function shrub(c) {
    var S0 = L.shrub, x0 = S0.x, i, lv = [], A = window.SceneArt;
    if (A && A.has('hibiscus')) {
      var D = A.hibiscus, hh = S0.h * .62, k = hh / D.h;
      A.draw(c, 'hibiscus', { x: x0 + S0.w * .55, y: H + 2, h: hh * .8, style: A.style, dpr: DPR, flip: true });
      A.draw(c, 'hibiscus', { x: x0 + S0.w * .2, y: H + 2, h: hh, style: A.style, dpr: DPR });
      L.flowers = [[.3, .2], [.65, .38], [.45, .55]].slice(0, W < 700 ? 2 : 3).map(function (q) {
        var fx = x0 + S0.w * .2 + (D.x0 + D.w * q[0]) * k, fy = H + (D.y0 + D.h * q[1]) * k; return { x: fx, y: fy, tip: [fx, fy], r: u * .26 };
      });
      L.shrubTop = [x0 + S0.w * .2, H + D.y0 * k];
      return;
    }
    c.strokeStyle = 'rgb(82,66,46)'; c.lineWidth = 3;
    for (i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x0 + (i - 2) * 4, H + 4); c.quadraticCurveTo(x0 + (i - 2) * u * .2, H - S0.h * .3, x0 + (i - 2) * u * .35, H - S0.h * (.55 + rnd() * .3)); c.stroke(); }
    for (i = 0; i < 70; i++) { var a = -PI / 2 + (rnd() - .5) * 2.6, d = Math.sqrt(rnd()); lv.push([x0 + Math.cos(a) * S0.w * .55 * d, H - S0.h * .45 + Math.sin(a) * S0.h * .55 * d, a + (rnd() - .5) * .9]); }
    lv.sort(function (p, q) { return p[1] - q[1]; }).forEach(function (p, i) { leaf(c, p[0], p[1], u * (.3 + rnd() * .14), u * (.15 + rnd() * .05), p[2], mix([44, 88, 40], [96, 150, 64], rnd() * .8 + (i / lv.length) * .2), 2); });
    L.flowers = [];
    var n = W < 700 ? 2 : 3, spots = [[.3, .78], [-.2, .62], [.42, .45]];
    for (i = 0; i < n; i++) {
      var fx = x0 + S0.w * .5 * spots[i][0], fy = H - S0.h * spots[i][1], fr = u * .26, e = hibiscus(c, fx, fy, fr, -.6 + i * .4);
      L.flowers.push({ x: fx, y: fy, tip: e, r: fr });
    }
    L.shrubTop = [x0 + S0.w * .18, H - S0.h * .97];
  }

  // ---------- the guava branch ----------
  function branchArt() {
    var bw = Math.min(W * .55, u * 6.2), bhh = Math.min(H * .45, u * 4.2), c, i, pts = [];
    L.pivot = [-u * .4, -u * .3]; L.bw = bw; L.bhh = bhh;
    br.width = Math.ceil(bw * DPR); br.height = Math.ceil(bhh * DPR); c = br.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.lineCap = c.lineJoin = 'round';
    var B = [[-u * .4, u * .3], [bw * .3, u * .05], [bw * .55, bhh * .45], [bw * .88, bhh * .58]];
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
    L.perches = [.42, .6, .86].map(function (t) { var p = at(t); return { k: 'branch', x: p[0], y: p[1] - u * .07, f: rnd() < .5 ? 1 : -1 }; });
    L.guava.forEach(function (gv) { L.perches.push({ k: 'branch', x: gv.p[0] - u * .02, y: gv.p[1] - u * .06, f: 1, guava: gv }); });
    brs.width = br.width; brs.height = br.height; c = brs.getContext('2d');
    c.filter = 'blur(' + Math.round(4 * DPR) + 'px)'; c.drawImage(br, 0, 0); c.filter = 'none';
    c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgb(14,30,28)'; c.fillRect(0, 0, brs.width, brs.height);
  }

  function rot(x, y) { var c = Math.cos(sway), s = Math.sin(sway), dx = x - L.pivot[0], dy = y - L.pivot[1]; return [L.pivot[0] + dx * c - dy * s, L.pivot[1] + dx * s + dy * c]; }
  function stampBranch(c, img, ox, oy, a) {
    c.save(); c.translate(L.pivot[0] + ox, L.pivot[1] + oy); c.rotate(sway); c.translate(-L.pivot[0], -L.pivot[1]); c.globalAlpha = a; c.drawImage(img, 0, 0, L.bw, L.bhh); c.restore();
  }

  // ---------- visitors ----------
  var PREF = { bulbul: ['branch', 'bowl', 'shrub', 'ground'], myna: ['ground', 'ground', 'bowl'], sparrow: ['ground', 'bowl', 'ground'], parakeet: ['branch'], robin: ['rock', 'branch', 'bowl', 'ground'], sunbird: ['flower'] };
  var FQ = { bulbul: 4.5, myna: 3.8, sparrow: 5.5, parakeet: 5, robin: 4.5, sunbird: 9 };
  var STAY = { bulbul: [30, 90], myna: [40, 110], sparrow: [30, 80], parakeet: [35, 90], robin: [35, 100], sunbird: [14, 30] };

  function taken(x, y, r, me) { return birds.some(function (o) { return o !== me && o.st !== 'leave' && o.tx != null && Math.hypot(o.tx - x, o.ty - y) < r; }); }
  function groundSpot() {
    for (var i = 0; i < 30; i++) {
      var x = L.shrub.x + L.shrub.w * .5 + u * .3 + rnd() * (W - L.shrub.w - u * .6), y = top(x) + bh * (.24 + rnd() * .32);
      if (Math.hypot((x - L.bowl.x) / (L.bowl.r * 1.3), (y - L.bowl.y) / (L.bowl.r * .8)) < 1) continue;
      if (Math.hypot(x - cat.x, y - cat.y) < cat.s * (cat.mode === 'awake' ? 1.4 : .9)) continue;
      if (Math.hypot(x - L.diya.x, y - L.diya.y) < u * .5 || taken(x, y, u * .5) || x > W - u * .4) continue;
      return { k: 'ground', x: x, y: y, f: rnd() < .5 ? 1 : -1 };
    }
    return null;
  }
  function perchFor(id) {
    var ks = PREF[id], k = ks[rnd() * ks.length | 0], list = [], R = pond.rocks();
    if (k === 'ground') return groundSpot();
    if (k === 'branch') list = L.perches.filter(function (p) { return id !== 'parakeet' || p.guava || rnd() < .3; });
    if (k === 'bowl') list = L.bowl.perch.map(function (p) { return { k: 'bowl', x: p[0], y: p[1], f: p[2] }; });
    if (k === 'shrub') list = [{ k: 'shrub', x: L.shrubTop[0], y: L.shrubTop[1], f: 1 }];
    if (k === 'rock' && R.length) list = R.slice(0, 2).map(function (r) { return { k: 'rock', x: r.x - r.r * .1, y: r.y - r.r * r.e * .55, f: -1 }; });
    if (k === 'flower') list = L.flowers.map(function (fl, i) { return { k: 'flower', x: fl.tip[0] + u * .38, y: fl.tip[1] + u * .02, f: -1, i: i }; });
    list = list.filter(function (p) { return !taken(p.x, p.y, u * .4); });
    return list.length ? list[rnd() * list.length | 0] : groundSpot();
  }
  function where(p) { return p.k === 'branch' ? rot(p.x, p.y) : [p.x, p.y]; }

  function arrive(id, still, quiet) {
    var n = id === 'sparrow' ? 1 + (rnd() * 3 | 0) : id === 'myna' || id === 'parakeet' ? 1 + (rnd() < .5 ? 1 : 0) : 1, made = 0;
    for (var i = 0; i < n; i++) {
      var p = perchFor(id); if (!p) break;
      var sex = (id === 'sparrow' && i) || (id !== 'sparrow' && id !== 'myna' && id !== 'bulbul' && rnd() < .4) ? 'f' : 'm', side = rnd() < .5 ? -1 : 1;
      var o = { sp: id, sex: sex, s: u * .62, f: p.f, perch: p, tx: p.x, ty: p.y, st: 'fly', k: 0, flap: rnd() * TAU, pose: {}, act: null, at: 1 + rnd() * 2, blink: 0, until: 0, delay: i * (.4 + rnd() * .6) };
      o.until = STAY[id][0] + rnd() * (STAY[id][1] - STAY[id][0]);
      var w = where(p);
      o.x0 = side < 0 ? -u * 1.5 : W + u * 1.5; o.y0 = Math.max(-u, w[1] - H * (.25 + rnd() * .3)); o.x = o.x0; o.y = o.y0;
      o.dur = Math.max(1.6, Math.hypot(w[0] - o.x0, w[1] - o.y0) / (u * (id === 'parakeet' ? 7 : 4.6)));
      if (still) { o.st = p.k === 'flower' ? 'hover' : 'perch'; o.x = w[0]; o.y = w[1]; o.delay = 0; if (p.k === 'flower') o.f = -1; }
      birds.push(o); made++;
    }
    if (made && !quiet) record(id);
  }

  function leave(o, fast) {
    if (o.st === 'leave') return;
    var side = o.x < W / 2 ? -1 : 1;
    o.st = 'leave'; o.k = 0; o.x0 = o.x; o.y0 = o.y; o.x1 = o.x + side * W * (.5 + rnd() * .3); o.y1 = -u * 2; o.perch = null; o.tx = o.ty = null;
    o.dur = Math.max(1.2, Math.hypot(o.x1 - o.x0, o.y1 - o.y0) / (u * (fast ? 9 : 5.5))); o.f = side; o.pose = {};
  }

  function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }

  function act(o) {
    var k = o.perch.k, id = o.sp, A = [['look', 3], ['preen', 1], ['flick', 1.5]], dawn = S.label === 'Dawn';
    if (k === 'ground') A.push(['peck', 4], [id === 'myna' ? 'walk' : 'hop', 2.5]);
    if (k === 'bowl') A.push(['drink', 4], [id === 'sparrow' || id === 'bulbul' ? 'bathe' : 'drink', 1.5]);
    if ((id === 'robin' || id === 'bulbul') && k !== 'bowl') A.push(['sing', dawn ? 4 : 1]);
    if (o.perch.guava) A.push(['nibble', 5]);
    var t = A.reduce(function (s, a) { return s + a[1]; }, 0) * rnd(), i = 0;
    while ((t -= A[i][1]) > 0) i++;
    var n = A[i][0], d = { look: .35, preen: 1.6, flick: .5, peck: .9, walk: 1.6, hop: .5, drink: 1.4, bathe: 2.4, sing: 1.8, nibble: 1.6 }[n];
    o.act = { n: n, t: 0, d: d };
    if (n === 'hop' || n === 'walk') { var g = groundSpot(); if (!g || Math.hypot(g.x - o.x, g.y - o.y) > u * 1.6) { var dx = (rnd() - .5) * u * 1.2; g = { x: o.x + dx, y: o.y + (rnd() - .5) * bh * .08 }; } if (taken(g.x, g.y, u * .45, o) || g.x < L.shrub.x + L.shrub.w * .5 || g.x > W - u * .3 || Math.hypot(g.x - L.bowl.x, g.y - L.bowl.y) < L.bowl.r * 1.2) { o.act.n = 'look'; o.act.d = .35; } else { o.act.from = [o.x, o.y]; o.act.to = [g.x, g.y]; o.f = g.x > o.x ? 1 : -1; o.act.d = n === 'walk' ? Math.max(.8, Math.hypot(g.x - o.x, g.y - o.y) / (u * .9)) : .45; } }
  }

  function stepBird(o, dt, now) {
    var p = o.pose = {}, w, k, a;
    if ((o.delay -= dt) > 0) return;
    if (o.st === 'fly' || o.st === 'leave') {
      o.k += dt / o.dur; k = Math.min(1, o.k);
      var e = o.st === 'fly' ? 1 - Math.pow(1 - k, 2) : k * k, T = o.st === 'fly' ? where(o.perch) : [o.x1, o.y1];
      var cxp = (o.x0 + T[0]) / 2, cyp = Math.min(o.y0, T[1]) - u * 1.2, m = 1 - e, nx = m * m * o.x0 + 2 * m * e * cxp + e * e * T[0], ny = m * m * o.y0 + 2 * m * e * cyp + e * e * T[1];
      if (Math.abs(nx - o.x) > .3) o.f = nx > o.x ? 1 : -1;
      o.x = nx; o.y = ny; o.flap += dt * FQ[o.sp] * TAU;
      p.fly = o.st === 'fly' && k > .82 ? Math.max(0, 1 - (k - .82) / .18) : 1; p.flap = o.flap; o.alt = o.st === 'fly' ? 1 - e : e;
      if (o.st === 'fly' && o.perch.k === 'flower' && k > .82) { p.fly = 1; p.hover = 1; }
      if (k >= 1) { if (o.st === 'leave') o.gone = true; else { o.st = o.perch.k === 'flower' ? 'hover' : 'perch'; o.f = o.perch.k === 'bowl' || o.perch.k === 'flower' || o.perch.k === 'rock' ? o.perch.f : o.f; o.t = 0; } }
      return;
    }
    o.t += dt;
    if (o.t > o.until) return leave(o);
    if (o.st === 'hover') {
      var fl = L.flowers[o.perch.i]; o.flap += dt * 30;
      p.fly = 1; p.hover = 1; p.flap = o.flap; o.f = -1;
      w = [fl.tip[0] + u * .36 + Math.sin(o.t * 2.3) * u * .03, fl.tip[1] + Math.sin(o.t * 3.1) * u * .03 + u * .02]; o.x += (w[0] - o.x) * Math.min(1, dt * 4); o.y += (w[1] - o.y) * Math.min(1, dt * 4);
      p.dt = -.3 + Math.max(0, Math.sin(o.t * 1.7)) * .25;
      if ((o.at -= dt) <= 0) { o.at = 2 + rnd() * 2; if (L.flowers.length > 1) { o.perch = { k: 'flower', i: (o.perch.i + 1) % L.flowers.length, x: 0, y: 0, f: -1 }; } }
      return;
    }
    w = where(o.perch);
    if (!o.act || o.act.n !== 'walk' && o.act.n !== 'hop') { o.x = w[0]; o.y = w[1]; }
    if (o.perch.k === 'branch' || o.perch.k === 'shrub') p.grip = 1;
    if (o.perch.k === 'bowl' || o.perch.k === 'rock') p.grip = 1, p.noShadow = o.perch.k === 'rock' ? 0 : 1;
    if ((o.blink -= dt) < 0) { p.blink = 1; if (o.blink < -.12) o.blink = 2 + rnd() * 4; }
    if (!o.act) { if ((o.at -= dt) <= 0) act(o); return; }
    a = o.act; a.t += dt; k = Math.min(1, a.t / a.d);
    var bump = Math.sin(k * PI);
    if (a.n === 'look' && k >= .5 && !a.done) { a.done = 1; o.f = -o.f; }
    if (a.n === 'look') p.hy = -bump * .03;
    if (a.n === 'preen') { p.preen = ease(bump * 1.4); p.fluff = bump * .6; }
    if (a.n === 'flick') { p.cock = bump * .5; p.fan = bump * .4; }
    if (a.n === 'peck') p.peck = Math.abs(Math.sin(k * PI * 2));
    if (a.n === 'nibble') { p.peck = .4 + .3 * Math.abs(Math.sin(k * PI * 3)); p.ba = .5; }
    if (a.n === 'sing') { p.sing = bump; p.open = .4 + .4 * Math.sin(a.t * 26); p.cock = bump * .25; }
    if (a.n === 'drink') { p.peck = bump; p.dip = -.08; if (k > .5 && !a.done) { a.done = 1; ripple(o.x + o.f * o.s * .35, L.bowl.water.y); } }
    if (a.n === 'bathe') { p.fluff = 1; p.crouch = .7; p.fly = .3; p.flap = a.t * 40; if (rnd() < dt * 8) ripple(o.x + (rnd() - .5) * o.s * .5, L.bowl.water.y), drop(o.x, o.y - o.s * .2); }
    if (a.n === 'walk' || a.n === 'hop') {
      var ex = a.from[0] + (a.to[0] - a.from[0]) * (a.n === 'hop' ? ease(k) : k), ey = a.from[1] + (a.to[1] - a.from[1]) * k;
      o.x = ex; o.y = ey - (a.n === 'hop' ? bump * u * .18 : 0);
      if (a.n === 'walk') { p.walk = a.t * 9; p.hx = Math.sin(a.t * 9) * .03; } else p.crouch = (1 - bump) * .3;
      if (k >= 1) { o.perch = { k: 'ground', x: a.to[0], y: a.to[1], f: o.f }; o.tx = a.to[0]; o.ty = a.to[1]; }
    }
    if (k >= 1) { o.act = null; o.at = .6 + rnd() * 2.4; }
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
    c.pet -= dt;
    var tgt = null, best = 1e9;
    if (c.mode !== 'sleep') birds.forEach(function (o) { if (o.delay > 0) return; var d = Math.hypot(o.x - c.x, o.y - c.y) * (o.st === 'perch' ? 1 : .6); if (d < best) { best = d; tgt = [o.x, o.y]; } });
    if (!tgt && (c.bt -= dt) <= 0) { c.bt = 3 + rnd() * 4; c.look = [c.x - (rnd() * .8 + .1) * W * .5, H * (.3 + rnd() * .5)]; }
    if (!tgt) tgt = c.look || [c.x - W * .3, H * .5];
    if (c.pet > 0) tgt = [c.x + c.f * c.s * .2, c.y + c.s];
    var yaw = Math.max(-1, Math.min(1, (tgt[0] - c.x) * c.f / (c.s * 1.6))), pit = Math.max(-1, Math.min(1, (tgt[1] - (c.y - c.s * .5)) / (c.s * 2)));
    var dn = c.mode === 'sleep' ? 1 : c.mode === 'doze' ? .35 : 0, ey = c.mode === 'sleep' ? 0 : c.mode === 'doze' ? .3 : 1;
    if (c.pet > 0) { dn = 0; ey = c.pet > 1.2 && c.pet < 2.4 ? .08 : 1; }
    var k = Math.min(1, dt * 2.2);
    c.down += (dn - c.down) * k * .5; c.eyes += (ey - c.eyes) * k; c.yaw += (yaw - c.yaw) * k; c.pitch += (pit - c.pitch) * k;
    c.tail += dt * (c.mode === 'awake' ? (best < c.s * 4 ? 6 : 1.6) : .4);
    c.flick *= Math.max(0, 1 - dt * 6); if (rnd() < dt * .08) c.flick = (rnd() < .5 ? -1 : 1) * .35;
    if ((c.bt2 = (c.bt2 || 3) - dt) < 0) { c.blink = 1; if (c.bt2 < -.15) { c.bt2 = 3 + rnd() * 5; c.blink = 0; } } else c.blink = 0;
    c.wide = best < c.s * 3 ? 1 : 0;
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

  function glow(now) {
    var night = 1 - S.day, on = night > .25 || S.diya > 0 || S.flies > 0, t = now / 1000, i;
    if (!on && !glowOn) return;
    gx.setTransform(DPR, 0, 0, DPR, 0, 0); gx.clearRect(0, 0, W, H); glowOn = on;
    if (!on) return;
    gx.globalCompositeOperation = 'lighter';
    if (night > .25) {
      var mx = W * .78, my = H * .2, k = (night - .25) / .75;
      soft(gx, mx, my, u * 1.1, [200, 214, 255], .18 * k);
      gx.lineCap = 'round';
      for (i = 0; i < 12; i++) { var hw = (u * .12 + i * u * .02) * (.55 + .45 * Math.sin(t * 1.3 + i * 1.7)); gx.strokeStyle = 'rgba(230,236,255,' + (.5 * k * (1 - i / 13)).toFixed(3) + ')'; gx.lineWidth = 1.6; gx.beginPath(); gx.moveTo(mx - hw + Math.sin(t + i) * 3, my + i * u * .07); gx.lineTo(mx + hw + Math.sin(t + i) * 3, my + i * u * .07); gx.stroke(); }
    }
    if (S.diya > 0 && L.diya.wick) {
      var w = L.diya.wick, fl = 1 + .08 * Math.sin(t * 13) + .05 * Math.sin(t * 31 + 1), fh = u * .17 * fl;
      soft(gx, w[0], w[1] - fh * .4, u * 1.7, [255, 160, 70], .2 * S.diya);
      soft(gx, w[0], w[1] - fh * .4, u * .45, [255, 190, 110], .35 * S.diya);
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
      if (b > .02) { soft(gx, o.x, o.y, 7 * o.r, [210, 255, 120], .5 * b); gx.fillStyle = 'rgba(240,255,200,' + b.toFixed(3) + ')'; gx.fillRect(o.x - .8, o.y - .8, 1.6, 1.6); }
    });
    if (night > .5 && cat && cat.eyes > .5 && cat.head) { soft(gx, cat.head[0], cat.head[1] - cat.s * .03, cat.s * .06, [200, 255, 140], .25 * cat.eyes * night); }
    gx.globalCompositeOperation = 'source-over';
  }

  // ---------- each frame, after the pond ----------
  function frame(now) {
    var b = pond.box();
    if (b[0] !== W || b[1] !== H || b[2] !== DPR) layout();
    var dt = moving() && prev ? Math.min(.05, (now - prev) / 1000) : 0, t = now / 1000, c = lx; prev = moving() ? now : 0;
    if (dt) { sway = .012 * Math.sin(t * .37) + .007 * Math.sin(t * .91 + 1); sched(dt); }
    birds.forEach(function (o) { stepBird(o, dt, now); }); birds = birds.filter(function (o) { return !o.gone; });
    if (dt) stepCat(dt);
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
    if (S.mist > 0) for (var i = 0; i < 4; i++) { var mxx = ((t * (6 + i * 3) + i * W * .3) % (W + u * 8)) - u * 4; c.save(); c.translate(mxx, H * (.25 + i * .14)); c.scale(1, .28); soft(c, 0, 0, u * (3 + i), [244, 240, 236], .22 * S.mist); c.restore(); }
    stampBranch(c, brs, u * .55, u * 1.1, .22);
    stampBranch(c, br, 0, 0, 1);
    rings = rings.filter(function (r) { r.t += dt; return r.t < 1.2; });
    rings.forEach(function (r) { var k = r.t / 1.2, B = L.bowl.water; c.strokeStyle = 'rgba(255,255,255,' + (.6 * (1 - k)).toFixed(3) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(r.x, r.y, Math.min(B.rx * .9, 3 + k * u * .35), Math.min(B.ry * .9, (3 + k * u * .35) * .34), 0, 0, TAU); c.stroke(); });
    drops = drops.filter(function (d) { d.t += dt; d.vy += u * 4 * dt; d.x += d.vx * dt; d.y += d.vy * dt; return d.t < .5; });
    c.fillStyle = 'rgba(220,240,250,.8)'; drops.forEach(function (d) { c.beginPath(); c.arc(d.x, d.y, 1.3, 0, TAU); c.fill(); });
    var day = S.day, on = birds.filter(function (o) { return o.delay <= 0; });
    on.forEach(function (o) { if ((o.st === 'fly' || o.st === 'leave') && o.alt > .05 && day > .2) { c.save(); c.translate(o.x + o.alt * u * .7, o.y + o.alt * u * 2); c.scale(1, .3); soft(c, 0, 0, o.s * .5, [10, 24, 20], .16 * day * (1 - o.alt * .5)); c.restore(); } });
    var still = on.filter(function (o) { return o.st === 'perch'; }).sort(function (p, q) { return p.y - q.y; }), drawn = false;
    still.forEach(function (o) { if (!drawn && o.y > cat.y) { drawn = true; cat.head = CT.draw(c, cat, now, S.night); } BD.draw(c, o, now); });
    if (!drawn) cat.head = CT.draw(c, cat, now, S.night);
    on.forEach(function (o) { if (o.st !== 'perch') BD.draw(c, o, now); });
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
  pond.water = function (x, y) { return y < top(x) - 6 && !(x < L.shrub.x + L.shrub.w * .55 && y > H - L.shrub.h); };
  pond.after = frame;
  box.addEventListener('pointerdown', function (e) {
    var r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (pond.water(x, y)) earn('koi-keeper');
    birds.forEach(function (o) { if (o.delay <= 0 && Math.hypot(o.x - x, o.y - o.s * .3 - y) < u * 1.1) leave(o, 1); });
    if (cat && Math.hypot(x - cat.x, y - (cat.y - cat.s * .35)) < cat.s * .6) {
      cat.pet = 3; cat.mode = 'awake'; cat.mt = 25;
      earn('cat-whisperer');
      var now = Date.now();
      if (now - lastPetCap > 8000) { lastPetCap = now; caption('The cat stretches on its warm stone.', 3600); }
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

  clock(); back(); count();
  var m0 = minute();
  if (CL.activity(m0) > 0) setTimeout(function () { if (!W) return; arrive(CL.pick(m0, rnd), true); if (moving()) setTimeout(function () { arrive(CL.pick(minute(), rnd)); }, 4000 + Math.random() * 4000); pond.redraw(); }, 50);
  else if (!log.v.length) caption('Night in the garden. The birds come back at dawn.', 6000);
  if (!log.v.length && CL.activity(m0) > 0) setTimeout(function () { caption('Birds visit on your clock. Tap the water to feed the koi.', 6000); }, 600);
})();
