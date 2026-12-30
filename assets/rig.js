// Brings the flat drawings to life: parts bend, eyes blink, and the pond's sun lights them.
(function (g) {
  var TAU = Math.PI * 2;
  // Sprite pixels. eyes: [x, y, rx, ry, lid]; parts: pivot, then outline.
  var RIG = {
    'cat-curious': { eyes: [[62, 109, 18, 20, '#f6c288'], [136, 115, 18, 20, '#f6c288']],
      head: [[112, 172], [[0, 0], [256, 0], [256, 138], [200, 150], [175, 168], [130, 180], [90, 180], [55, 170], [20, 150], [0, 130]]],
      earL: [[50, 66], [[14, 2], [92, 30], [72, 48], [52, 66], [30, 86], [16, 60]]], earR: [[172, 66], [[140, 48], [205, 6], [214, 60], [200, 86], [175, 66]]],
      tail: [[214, 276], [[196, 252], [252, 246], [256, 320], [146, 320], [150, 300], [180, 296], [196, 285]]] },
    'cat-dab': { eyes: [[98, 92, 13, 15, '#f8c085'], [149, 106, 14, 16, '#f8c085']],
      head: [[140, 140], [[62, 0], [222, 0], [222, 70], [196, 120], [170, 150], [130, 166], [100, 150], [78, 128], [62, 100]]],
      earL: [[104, 44], [[78, 2], [120, 26], [110, 44], [86, 62]]], earR: [[190, 66], [[170, 48], [218, 34], [216, 80], [196, 86]]],
      tail: [[266, 118], [[252, 12], [292, 2], [320, 40], [320, 100], [292, 124], [262, 132], [250, 112], [282, 92], [294, 62], [272, 44]]] },
    'cat-happy': {
      head: [[135, 184], [[0, 0], [232, 0], [230, 70], [218, 100], [222, 140], [190, 172], [150, 190], [105, 188], [72, 170], [30, 160], [0, 100]]],
      earL: [[62, 68], [[38, 32], [104, 42], [80, 62], [62, 84], [44, 66]]], earR: [[186, 48], [[164, 38], [202, 6], [216, 60], [204, 66]]],
      tail: [[92, 292], [[0, 192], [72, 188], [76, 214], [52, 238], [68, 268], [96, 282], [102, 302], [60, 306], [14, 270], [0, 240]]] },
    'cat-sleep': { earL: [[40, 96], [[14, 44], [72, 70], [46, 92], [34, 120], [20, 92]]], earR: [[170, 62], [[138, 48], [184, 4], [200, 90], [182, 80]]] },
    'bird-bulbul': { eyes: [[196, 96, 15, 16, '#2e2520']],
      head: [[182, 146], [[96, 0], [281, 0], [281, 128], [240, 146], [190, 156], [145, 140], [118, 112]]],
      wing: [[166, 152], [[126, 122], [164, 132], [196, 170], [190, 196], [150, 222], [96, 250], [66, 260], [82, 222], [104, 170]]],
      tail: [[86, 250], [[-40, 268], [50, 208], [86, 226], [104, 248], [60, 320], [-40, 360]]], body: ['#8d6647', '#c79c74'] },
    'bird-myna': { eyes: [[216, 63, 18, 18, '#302824']],
      head: [[212, 138], [[136, 0], [320, 0], [320, 92], [284, 128], [240, 152], [190, 148], [150, 108]]],
      wing: [[176, 126], [[148, 104], [196, 128], [200, 160], [180, 192], [140, 216], [66, 254], [44, 250], [84, 200], [104, 160]]],
      tail: [[96, 248], [[-40, 236], [50, 208], [92, 232], [110, 248], [70, 310], [-40, 322]]], body: ['#9a643f', '#b57e50'] },
    'bird-parakeet': { eyes: [[234, 64, 16, 16, '#65b94c']],
      head: [[218, 124], [[156, 0], [314, 0], [314, 126], [280, 138], [222, 136], [182, 108], [160, 66]]],
      wing: [[190, 136], [[152, 120], [206, 130], [222, 172], [204, 214], [150, 248], [78, 276], [96, 232], [118, 180]]],
      tail: [[104, 254], [[-40, 288], [60, 218], [100, 240], [122, 262], [70, 320], [-40, 360]]], body: ['#3f8f46', '#63ad4e'] },
    'bird-robin': { eyes: [[234, 56, 15, 15, '#0d1b2e']],
      head: [[228, 116], [[160, 0], [320, 0], [320, 96], [284, 122], [232, 130], [188, 104], [164, 70]]],
      wing: [[206, 122], [[180, 108], [232, 112], [228, 140], [196, 176], [150, 206], [88, 232], [86, 212], [130, 160]]],
      tail: [[112, 140], [[-30, 20], [80, 20], [136, 124], [140, 146], [108, 174], [40, 132], [-30, 92]]], body: ['#16213f', '#e9e2da'] },
    'bird-sparrow': { eyes: [[223, 90, 21, 22, '#f5dab8']],
      head: [[212, 152], [[118, 0], [320, 0], [320, 136], [286, 156], [226, 162], [170, 146], [132, 116]]],
      wing: [[180, 166], [[124, 146], [170, 146], [210, 176], [206, 202], [170, 230], [94, 252], [70, 242], [92, 196]]],
      tail: [[96, 252], [[-40, 258], [60, 210], [94, 232], [108, 256], [60, 320], [-40, 332]]], body: ['#b98a5c', '#e7cfae'] },
    'bird-sunbird': { eyes: [[224, 52, 14, 14, '#1b307c']],
      head: [[222, 108], [[156, 0], [320, 0], [320, 86], [280, 112], [224, 122], [180, 92]]],
      wing: [[178, 122], [[44, 38], [120, 66], [148, 54], [176, 92], [196, 120], [180, 148], [140, 158], [100, 132], [56, 92]]],
      tail: [[104, 176], [[-40, 168], [66, 138], [104, 156], [120, 180], [60, 240], [-40, 250]]], spread: true }
  };
  // Which of the 12 by 12 grid cells hold any paint, one bit a column.
  var PAINT = {
    'cat-curious': [959, 1023, 1023, 1023, 1023, 1023, 1022, 1022, 2046, 4094, 4092, 4092],
    'cat-dab': [3612, 4092, 4092, 3580, 4095, 4095, 4095, 2046, 2044, 2040, 2040, 824],
    'cat-happy': [896, 1022, 1022, 4094, 4092, 4094, 2044, 2047, 1023, 1023, 1023, 1022],
    'cat-sleep': [224, 252, 511, 2047, 4095, 4095, 4095, 4095, 4095, 4094, 4094, 1984],
    'bird-bulbul': [448, 960, 2016, 4064, 4080, 2040, 2040, 2044, 2044, 1022, 1023, 135],
    'bird-myna': [2016, 4064, 4064, 2032, 2040, 2040, 2044, 2044, 1022, 511, 999, 1008],
    'bird-parakeet': [1984, 4032, 4064, 4064, 4080, 4080, 4088, 2040, 2044, 1020, 991, 15],
    'bird-robin': [1984, 1984, 4035, 4071, 4095, 4094, 4092, 4092, 2040, 2044, 1020, 960],
    'bird-sparrow': [2016, 2032, 4080, 4080, 4088, 4088, 4092, 4092, 4092, 4095, 2047, 2023],
    'bird-sunbird': [960, 2018, 4094, 2046, 1022, 1022, 1020, 1020, 1023, 511, 487, 480]
  };
  // How far a part's pull fades past its outline.
  var SOFT = { head: 34, earL: 24, earR: 24, tail: 22, wing: 26 };

  function inside(P, x, y) {
    var i, j, hit = false;
    for (i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) hit = !hit;
    return hit;
  }
  function edge(P, x, y) {
    var i, j, best = 1e9;
    for (i = 0, j = P.length - 1; i < P.length; j = i++) {
      var ax = P[j][0], ay = P[j][1], dx = P[i][0] - ax, dy = P[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
    return best;
  }
  function weight(P, soft, x, y) {
    if (inside(P, x, y)) return 1;
    var k = Math.max(0, 1 - edge(P, x, y) / soft);
    return k * k * (3 - 2 * k);
  }

  function turn(x, y, p, a) { var c = Math.cos(a), s = Math.sin(a), dx = x - p[0], dy = y - p[1]; return [p[0] + dx * c - dy * s, p[1] + dx * s + dy * c]; }

  // Where the sprite point (x, y) goes. pose: {head: [rot, dx, dy], wing, earL, earR: rot, tail: [rot, wave, phase], chest: k}
  function move(r, W, H, pose, x, y, w) {
    var q = [x, y], p, k, part, d;
    if (pose.chest) { d = Math.sin(Math.PI * Math.max(0, Math.min(1, (y / H - .42) / .5))); q[0] += (x - W * .5) * pose.chest * d; }
    ['wing', 'earL', 'earR'].forEach(function (n) {
      part = r[n]; k = part && pose[n] ? (w ? w[n] : weight(part[1], SOFT[n], x, y)) : 0;
      if (k) { p = turn(q[0], q[1], part[0], pose[n]); q[0] += (p[0] - q[0]) * k; q[1] += (p[1] - q[1]) * k; }
    });
    part = r.tail; k = part && pose.tail ? (w ? w.tail : weight(part[1], SOFT.tail, x, y)) : 0;
    if (k) {
      d = Math.min(1.4, Math.hypot(x - part[0][0], y - part[0][1]) / (H * .3));
      p = turn(q[0], q[1], part[0], (pose.tail[0] + pose.tail[1] * Math.sin(pose.tail[2] - d * 2.2)) * Math.min(1, d));
      q[0] += (p[0] - q[0]) * k; q[1] += (p[1] - q[1]) * k;
    }
    part = r.head; k = part && pose.head ? (w ? w.head : weight(part[1], SOFT.head, x, y)) : 0;
    if (k) { p = turn(q[0], q[1], part[0], pose.head[0]); q[0] += (p[0] + pose.head[1] - q[0]) * k; q[1] += (p[1] + pose.head[2] - q[1]) * k; }
    return q;
  }

  var grids = {}, N = 12;
  function grid(name, W, H) {
    if (grids[name]) return grids[name];
    var r = RIG[name] || {}, out = [], i, j;
    for (j = 0; j <= N; j++) for (i = 0; i <= N; i++) {
      var x = W * i / N, y = H * j / N, w = {};
      Object.keys(SOFT).forEach(function (n) { if (r[n] && (n !== 'wing' || r.spread)) w[n] = weight(r[n][1], SOFT[n], x, y); });
      out.push([x, y, w]);
    }
    return grids[name] = out;
  }

  // Cells that move together share one draw; sharp bends get clipped.
  function warp(cx, img, name, pose, over) {
    var r = RIG[name] || {}, W = img.width, H = img.height, V = grid(name, W, H), paint = PAINT[name], i, j, P = [];
    for (i = 0; i < V.length; i++) P.push(move(r, W, H, pose, V[i][0], V[i][1], V[i][2]));
    var cw = W / N, ch = H / N, base = cx.getTransform(), run = null;
    var flush = function () {
      if (!run) return;
      var m = run.m, x = run.x0 * cw, y = run.y * ch, sw = Math.min(W - x, (run.x1 - run.x0) * cw + over), sh = Math.min(H - y, ch + over);
      cx.setTransform(base); cx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); cx.drawImage(img, x, y, sw, sh, x, y, sw, sh);
      run = null;
    };
    for (j = 0; j < N; j++) {
      for (i = 0; i < N; i++) {
        if (paint && !(paint[j] >> i & 1)) { flush(); continue; }
        var k = j * (N + 1) + i, a = P[k], b = P[k + 1], c = P[k + N + 1], d = P[k + N + 2], x = i * cw, y = j * ch;
        if (Math.hypot(b[0] + c[0] - a[0] - d[0], b[1] + c[1] - a[1] - d[1]) > over * .8) {
          flush(); cx.setTransform(base);
          half(cx, img, x, y, cw, ch, over, affine(a, x, y, b, x + cw, c, y + ch), [a, b, c]);
          half(cx, img, x, y, cw, ch, over, affine(d, x + cw, y + ch, c, x, b, y), [d, c, b]);
          continue;
        }
        var m = affine(a, x, y, b, x + cw, c, y + ch), q = run && run.m;
        if (q && Math.abs(m[0] - q[0]) + Math.abs(m[1] - q[1]) + Math.abs(m[2] - q[2]) + Math.abs(m[3] - q[3]) < .004 && Math.abs(m[4] - q[4]) + Math.abs(m[5] - q[5]) < over * .5) run.x1 = i + 1;
        else { flush(); run = { m: m, x0: i, x1: i + 1, y: j }; }
      }
      flush();
    }
    cx.setTransform(base);
  }

  // Affine sending a cell corner, its neighbour across and down, to d0-d2.
  function affine(d0, sx, sy, d1, sx1, d2, sy2) {
    var a = (d1[0] - d0[0]) / (sx1 - sx), b = (d1[1] - d0[1]) / (sx1 - sx), c = (d2[0] - d0[0]) / (sy2 - sy), d = (d2[1] - d0[1]) / (sy2 - sy);
    return [a, b, c, d, d0[0] - a * sx - c * sy, d0[1] - b * sx - d * sy];
  }

  function half(cx, img, x, y, cw, ch, over, m, tri) {
    var mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, my = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
    var sw = Math.min(img.width - x, cw + over), sh = Math.min(img.height - y, ch + over);
    cx.save(); cx.beginPath();
    tri.forEach(function (p, i) { var g = 1 + over * 1.3 / (Math.hypot(p[0] - mx, p[1] - my) || 1); cx[i ? 'lineTo' : 'moveTo'](mx + (p[0] - mx) * g, my + (p[1] - my) * g); });
    cx.clip();
    cx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); cx.drawImage(img, x, y, sw, sh, x, y, sw, sh);
    cx.restore();
  }

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // The strip of the silhouette left uncovered when it is nudged by (dx, dy); small copies blur it.
  function strip(img, dx, dy, col, s) {
    var c = canvas(Math.ceil(img.width * s), Math.ceil(img.height * s)), x = c.getContext('2d');
    x.drawImage(img, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-out'; x.drawImage(img, dx * s, dy * s, c.width, c.height);
    return c;
  }

  var painted = -1;
  // [rim, shade, ambient tint, shade at zero]
  var TONES = { day: ['rgba(255,246,214,.5)', 'rgba(46,52,78,.3)', 'rgba(36,104,104,.06)', 'rgba(46,52,78,0)'], gold: ['rgba(255,196,110,.6)', 'rgba(70,36,64,.32)', 'rgba(190,104,60,.07)', 'rgba(70,36,64,0)'], night: ['rgba(170,198,255,.45)', 'rgba(8,18,48,.38)', 'rgba(40,66,128,.12)', 'rgba(8,18,48,0)'] };
  var cache = {}, cached = '';

  // side: -1 sun on the sprite's left, 1 on its right.
  function lit(img, name, side, tone) {
    // A wallpaper runs all day: keep one light's drawings, not three.
    if (tone !== cached) { cache = {}; cached = tone; }
    var key = name + side + tone;
    if (cache[key]) return cache[key];
    var c = canvas(img.width, img.height), x = c.getContext('2d'), T = TONES[tone], H = img.height, W = img.width;
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = T[2]; x.fillRect(0, 0, W, H);
    var far = x.createLinearGradient(side < 0 ? 0 : W, 0, side < 0 ? W : 0, H);
    far.addColorStop(0, T[3]); far.addColorStop(.5, T[3]); far.addColorStop(1, T[1]);
    x.fillStyle = far; x.fillRect(0, 0, W, H);
    // Blended, so dark feathers get no pale sticker edge.
    x.globalCompositeOperation = 'overlay';
    x.drawImage(strip(img, -side * H * .028, H * .026, T[0], .55), 0, 0, W, H);
    x.globalCompositeOperation = 'source-atop';
    var gr = x.createLinearGradient(0, H * .66, 0, H);
    gr.addColorStop(0, 'rgba(40,56,44,0)'); gr.addColorStop(1, 'rgba(40,56,44,.14)');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    return cache[key] = c;
  }

  // A soft silhouette, for the shadow each drawing casts on the ground.
  function shade(img, name) {
    var key = name + 'shadow';
    if (cache[key]) return cache[key];
    var c = canvas(Math.ceil(img.width / 7), Math.ceil(img.height / 7)), x = c.getContext('2d');
    x.drawImage(img, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#06181c'; x.fillRect(0, 0, c.width, c.height);
    return cache[key] = c;
  }

  function path(P, W) { var p = new Path2D(); P.forEach(function (q, i) { p[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); p.closePath(); return p; }

  // For flight: the body with its folded wing painted out, and the wing on its own.
  function split(img, name, id) {
    var key = id + 'split';
    if (cache[key]) return cache[key];
    var r = RIG[name], W = img.width, H = img.height, P = path(r.wing[1]);
    var wing = canvas(W, H), x = wing.getContext('2d');
    x.save(); x.clip(P); x.drawImage(img, 0, 0); x.restore();
    var far = canvas(W, H); x = far.getContext('2d');
    x.drawImage(wing, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(12,26,34,.34)'; x.fillRect(0, 0, W, H);
    var gr = x.createLinearGradient(r.wing[0][0] - 40, r.wing[0][1], r.wing[0][0] + 10, r.wing[0][1] + 70);
    gr.addColorStop(0, r.body[0]); gr.addColorStop(1, r.body[1]);
    var patch = canvas(Math.ceil(W / 8), Math.ceil(H / 8)); x = patch.getContext('2d');
    x.scale(1 / 8, 1 / 8); x.fillStyle = gr; x.fill(P);
    var body = canvas(W, H); x = body.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.drawImage(patch, 0, 0, W, H); x.drawImage(patch, 0, 0, W, H);
    return cache[key] = { body: body, wing: wing, far: far };
  }

  function blink(cx, r, W, H, pose, k) {
    if (!(k > .04) || !r.eyes) return;
    r.eyes.forEach(function (e) {
      var c = move(r, W, H, pose, e[0], e[1]), rx = e[2] + 1.5, ry = e[3] + 1.5, a = pose.head ? pose.head[0] : 0, lid = -ry + 2 * ry * Math.min(1, k);
      cx.save(); cx.translate(c[0], c[1]); cx.rotate(a);
      var P = new Path2D(); P.ellipse(0, 0, rx, ry, 0, 0, TAU);
      cx.save(); cx.clip(P); cx.fillStyle = e[4]; cx.beginPath(); cx.moveTo(-rx, -ry - 2); cx.lineTo(rx, -ry - 2); cx.lineTo(rx, lid); cx.quadraticCurveTo(0, lid + ry * .5, -rx, lid); cx.fill(); cx.restore();
      cx.strokeStyle = '#24140c'; cx.lineWidth = 3.2; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(-rx * .92, Math.min(lid, ry * .2)); cx.quadraticCurveTo(0, Math.min(lid, ry * .2) + ry * .55, rx * .92, Math.min(lid, ry * .2)); cx.stroke();
      cx.restore();
    });
  }

  var api = g.SceneRig = {
    RIG: RIG, move: move,
    // Upper-left light like the painted stones; the garden sets the tone.
    sun: { tone: 'day' },
    // Silhouette shadow, leaning away from the sun. Call at the feet.
    cast: function (cx, img, name, w, h, flip, alpha) {
      cx.save(); cx.transform(1, 0, -.55, .24, 0, 0); if (flip) cx.scale(-1, 1);
      cx.globalAlpha *= alpha; cx.drawImage(shade(img, name), -w * .52, -h * .92, w, h); cx.restore();
    },
    // o: {flip, pose, blink, flap, hold, now}; hold caches until the pose changes.
    draw: function (cx, img, name, dx, dy, w, h, o) {
      var keep = o.hold;
      if (!keep) return paint(cx, img, name, dx, dy, w, h, o);
      var pad = .2, W = w * (1 + pad * 2), H = h * (1 + pad * 2), k = Math.min(2, g.devicePixelRatio || 1), who = [name, !!o.flip, api.sun.tone, W | 0, o.flap != null].join(), how = stance(o);
      // One repaint a frame keeps frame times even; wings never wait.
      if (keep.who !== who || o.flap != null || (keep.how !== how && o.now !== painted && !(o.now - keep.at < 60))) {
        var c = keep.c || (keep.c = canvas(1, 1)), x;
        if (c.width !== Math.ceil(W * k) || c.height !== Math.ceil(H * k)) { c.width = Math.ceil(W * k); c.height = Math.ceil(H * k); }
        x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
        x.setTransform(k, 0, 0, k, (w * pad - dx) * k, (h * pad - dy) * k);
        paint(x, img, name, dx, dy, w, h, o);
        keep.who = who; keep.how = how; keep.at = o.now; painted = o.now;
      }
      cx.drawImage(keep.c, dx - w * pad, dy - h * pad, W, H);
    }
  };

  // The pose rounded to what the eye can tell apart.
  var STEP = { head: [40, 1, 1], tail: [40, 40, 8], earL: [40], earR: [40], chest: [160] };
  function stance(o) {
    var out = [Math.round((o.blink || 0) * 4), Math.round((o.flap || 0) * 6)], p = o.pose || {};
    Object.keys(STEP).forEach(function (n) { [].concat(p[n] || 0).forEach(function (v, i) { out.push(Math.round(v * (STEP[n][i] || 1))); }); });
    return out.join();
  }

  function paint(cx, img, name, dx, dy, w, h, o) {
    var r = RIG[name] || {}, W = img.width, H = img.height, pose = o.pose || {}, side = o.flip ? 1 : -1;
    var art = lit(img, name, side, api.sun.tone), over = 1.6 * W / Math.max(1, w);
    cx.save(); cx.translate(dx, dy); cx.scale(w / W, h / H);
    if (o.flap != null && r.wing && !r.spread) {
      var s = split(art, name, name + side + api.sun.tone), pv = r.wing[0], f = o.flap;
      var wingAt = function (layer, k, ox, oy) {
        cx.save(); cx.translate(pv[0] + ox, pv[1] + oy); cx.rotate(k * .8 + .55); cx.scale(1.08, 1.5 - .25 * Math.abs(k)); cx.translate(-pv[0], -pv[1]); cx.drawImage(layer, 0, 0); cx.restore();
      };
      wingAt(s.far, Math.sin(f - .5), 26, -14);
      warp(cx, s.body, name, pose, over);
      wingAt(s.wing, Math.sin(f), 0, 0);
    } else {
      // A wing already drawn open only needs to beat.
      if (o.flap != null && r.spread) pose.wing = Math.sin(o.flap) * .38;
      warp(cx, art, name, pose, over);
    }
    blink(cx, r, W, H, pose, o.blink);
    cx.restore();
  }
})(this);
