// Six garden birds in profile, painted from layered soft patches like the koi.
(function (g) {
  var TAU = Math.PI * 2, PI = Math.PI;
  function css(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k | 0, a[1] + (b[1] - a[1]) * k | 0, a[2] + (b[2] - a[2]) * k | 0]; }
  var WH = [255, 255, 255], BK = [0, 0, 0];

  // Patches: [head or body, u, v, rx, ry, colour, alpha, hard edge]; head units are head radii, body units its length and depth.
  var SP = {
    bulbul: { size: 1, bl: .62, bh: .36, tilt: .55, hr: .19, leg: .14, legC: [58, 52, 50], crest: .55, eye: [40, 22, 18],
      bill: { L: .17, D: .065, c: .012, col: [26, 24, 24] },
      tail: { L: .62, w0: .1, w1: .19, cock: .05, col: [48, 40, 36], tip: [236, 230, 220], tipK: .16 },
      wing: { col: [92, 76, 62], edge: [168, 152, 134] }, base: [106, 88, 74], tex: 'scale', texC: [188, 176, 160],
      patches: [['h', -.1, 0, 1.3, 1.25, [38, 33, 31], 1, .72], ['b', .38, -.12, .22, .45, [52, 44, 40], 1, .45], ['b', -.02, .34, .36, .22, [218, 210, 196], 1, .45], ['b', -.43, .33, .14, .18, [204, 28, 40], 1, .62], ['b', -.5, -.22, .1, .14, [234, 230, 222], .9, .35]] },
    myna: { size: 1.12, bl: .7, bh: .42, tilt: .26, hr: .19, leg: .2, legC: [226, 178, 52], eye: [120, 52, 30], skin: [242, 194, 44],
      bill: { L: .17, D: .075, c: .01, col: [240, 192, 52] },
      tail: { L: .5, w0: .12, w1: .2, cock: -.05, col: [36, 30, 28], tip: [244, 240, 232], tipK: .13 },
      wing: { col: [82, 56, 40], edge: [130, 98, 76], patch: [246, 242, 234] }, base: [116, 78, 56], tex: 'gloss', texC: [150, 170, 190],
      patches: [['h', 0, 0, 1.35, 1.35, [30, 27, 26], 1, .78], ['b', .36, -.1, .22, .4, [32, 28, 27], 1, .5], ['b', -.12, .32, .34, .2, [146, 104, 78], .8, .4], ['b', -.42, .3, .16, .18, [244, 240, 232], 1, .6]] },
    sparrow: { size: .8, bl: .6, bh: .42, tilt: .34, hr: .21, leg: .1, legC: [176, 136, 120], eye: [24, 18, 16],
      bill: { L: .12, D: .095, c: .01, col: [30, 28, 28] },
      tail: { L: .42, w0: .11, w1: .17, cock: .1, col: [104, 78, 56], notch: 1 },
      wing: { col: [140, 88, 48], edge: [214, 180, 132], bar: [242, 238, 228] }, base: [158, 112, 70], tex: 'streak', texC: [40, 30, 24],
      patches: [['h', -.1, -.5, .95, .6, [134, 132, 128], 1, .6], ['h', -.75, .05, .7, .75, [138, 78, 38], 1, .55], ['h', .05, .45, .62, .45, [230, 226, 218], 1, .55], ['b', .38, -.05, .17, .32, [28, 24, 22], 1, .55], ['b', -.05, .3, .4, .26, [206, 200, 190], 1, .45]],
      f: { bill: { L: .12, D: .095, c: .01, col: [196, 172, 136] }, base: [170, 140, 104], wing: { col: [150, 112, 74], edge: [216, 192, 150], bar: [226, 214, 190] },
        patches: [['h', 0, 0, 1.2, 1.2, [156, 138, 110], 1, .6], ['h', -.35, -.32, .7, .16, [222, 206, 170], .9, .4], ['b', .25, .18, .35, .38, [212, 200, 178], 1, .45]] } },
    parakeet: { size: 1.08, bl: .58, bh: .38, tilt: .95, hr: .2, leg: .07, legC: [130, 130, 140], eye: [236, 220, 120], ring: [226, 116, 72],
      bill: { L: .17, D: .15, hook: 1, col: [204, 40, 40], col2: [70, 30, 30] },
      tail: { L: 1.35, w0: .1, w1: .03, cock: -.2, col: [86, 168, 140], tip: [190, 214, 120], tipK: .2, point: 1 },
      wing: { col: [86, 170, 66], edge: [150, 210, 110], prim: [46, 118, 70] }, base: [122, 196, 80], tex: 'smooth', texC: [200, 236, 150],
      patches: [['b', -.05, .3, .38, .3, [166, 214, 104], .8, .4], ['h', -.6, -.2, .7, .7, [116, 186, 170], .55, .3], ['h', .35, .85, .45, .3, [20, 20, 20], 1, .6], ['b', .32, -.42, .14, .08, [232, 140, 162], 1, .55]],
      f: { patches: [['b', -.05, .3, .38, .3, [166, 214, 104], .8, .4], ['b', .32, -.42, .16, .1, [150, 212, 120], .7, .4]] } },
    robin: { size: 1, bl: .62, bh: .36, tilt: .46, hr: .18, leg: .16, legC: [44, 44, 50], eye: [22, 20, 22],
      bill: { L: .18, D: .06, c: .008, col: [20, 20, 22] },
      tail: { L: .72, w0: .1, w1: .2, cock: .95, col: [22, 22, 26], outer: [244, 244, 240] },
      wing: { col: [24, 24, 28], edge: [70, 74, 90], stripe: [246, 246, 242] }, base: [28, 28, 32], tex: 'gloss', texC: [96, 120, 170],
      patches: [['b', -.1, .3, .4, .38, [244, 244, 240], 1, .55], ['b', -.42, .3, .16, .2, [244, 244, 240], 1, .6]],
      f: { base: [92, 96, 104], wing: { col: [74, 76, 82], edge: [120, 124, 132], stripe: [238, 238, 232] }, tail: { L: .72, w0: .1, w1: .2, cock: .95, col: [70, 72, 78], outer: [236, 236, 230] }, texC: [150, 156, 170],
        patches: [['b', -.1, .3, .4, .38, [234, 230, 222], 1, .55], ['b', -.42, .3, .16, .2, [238, 234, 226], 1, .6], ['b', .3, .05, .2, .3, [186, 176, 164], .45, .3]] } },
    sunbird: { size: .62, bl: .56, bh: .36, tilt: .5, hr: .2, leg: .09, legC: [30, 28, 30], eye: [20, 16, 20],
      bill: { L: .36, D: .05, c: .13, col: [22, 20, 24] },
      tail: { L: .42, w0: .1, w1: .15, cock: 0, col: [34, 28, 48] },
      wing: { col: [44, 36, 44], edge: [92, 78, 96] }, base: [40, 30, 66], tex: 'iris', texC: [120, 80, 200],
      patches: [],
      f: { base: [128, 128, 64], wing: { col: [104, 100, 64], edge: [160, 156, 110] }, tail: { L: .42, w0: .1, w1: .15, cock: 0, col: [60, 56, 44], tip: [236, 232, 220], tipK: .12 }, tex: 'smooth', texC: [200, 200, 140],
        patches: [['b', .05, .2, .5, .4, [236, 206, 86], 1, .5], ['h', .2, .6, .75, .5, [236, 206, 86], 1, .45], ['h', -.2, -.35, .8, .15, [214, 210, 150], .6, .35]] } }
  };

  var cache = {};
  function spec(id, sex) {
    var k = id + (sex || ''); if (cache[k]) return cache[k];
    var s = SP[id], o = {}, q;
    for (q in s) o[q] = s[q];
    if (sex === 'f' && s.f) for (q in s.f) o[q] = s.f[q];
    return (cache[k] = o);
  }

  // Body frame to bird space: origin O, front raised by angle a.
  function T(O, a) { var c = Math.cos(a), s = Math.sin(a); return function (u, v) { return [O[0] + u * c + v * s, O[1] - u * s + v * c]; }; }
  function bez(P, t, a, b, c) { var p = t(a[0], a[1]), q = t(b[0], b[1]), r = t(c[0], c[1]); P.bezierCurveTo(p[0], p[1], q[0], q[1], r[0], r[1]); }

  function soft(cx, x, y, rx, ry, a, col, al, hard) {
    cx.save(); cx.translate(x, y); cx.rotate(a); cx.scale(1, ry / rx);
    var gr = cx.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, css(col, al)); gr.addColorStop(hard, css(col, al)); gr.addColorStop(1, css(col, 0));
    cx.fillStyle = gr; cx.beginPath(); cx.arc(0, 0, rx, 0, TAU); cx.fill(); cx.restore();
  }

  function bodyPath(t, bl, bh) {
    var P = new Path2D(), a = t(-.5 * bl, -.05 * bh);
    P.moveTo(a[0], a[1]);
    bez(P, t, [-.3 * bl, -.52 * bh], [.12 * bl, -.6 * bh], [.4 * bl, -.36 * bh]);
    bez(P, t, [.6 * bl, -.18 * bh], [.62 * bl, .26 * bh], [.28 * bl, .46 * bh]);
    bez(P, t, [.04 * bl, .6 * bh], [-.3 * bl, .42 * bh], [-.46 * bl, .14 * bh]);
    bez(P, t, [-.53 * bl, .06 * bh], [-.54 * bl, -.02 * bh], [-.5 * bl, -.05 * bh]);
    return P;
  }

  function tailPath(B, d, L, w0, w1, sp, notch, point) {
    var P = new Path2D(), c = Math.cos(d), s = Math.sin(d), q = function (u, v) { return [B[0] + u * c - v * s, B[1] + u * s + v * c]; };
    var a = q(0, -w0 / 2), b = q(L * .55, -w1 * .5 * (1 + sp)), e = q(L, -w1 / 2 * (1 + sp)), m = q(L * (notch ? .93 : point ? 1.08 : 1.03), 0), h = q(L, w1 / 2 * (1 + sp)), k = q(L * .55, w1 * .5 * (1 + sp)), z = q(0, w0 / 2);
    P.moveTo(a[0], a[1]); P.quadraticCurveTo(b[0], b[1], e[0], e[1]); P.quadraticCurveTo(m[0], m[1], h[0], h[1]); P.quadraticCurveTo(k[0], k[1], z[0], z[1]); P.closePath();
    return { P: P, q: q };
  }

  function wingPath(t, bl, bh, ext) {
    var P = new Path2D(), a = t(.26 * bl, -.3 * bh);
    P.moveTo(a[0], a[1]);
    bez(P, t, [.1 * bl, -.5 * bh], [-.25 * bl, -.48 * bh], [-.66 * bl - ext, -.1 * bh]);
    bez(P, t, [-.5 * bl, .02 * bh], [-.2 * bl, .24 * bh], [.06 * bl, .2 * bh]);
    bez(P, t, [.2 * bl, .14 * bh], [.3 * bl, -.05 * bh], [.26 * bl, -.3 * bh]);
    return P;
  }

  // A flight wing from the shoulder: w runs from -1 (raised) to 1 (lowered).
  function flightWing(cx, Sh, w, wl, wc, col, edge, al, glide) {
    var effW = glide ? -0.18 + w * 0.14 : w;
    var phi = Math.atan2(effW, -.38), k = glide ? .92 : (.36 + .64 * Math.abs(effW));
    var sx = Math.cos(phi) * wl * k, sy = Math.sin(phi) * wl * k, px = -Math.sin(phi), py = Math.cos(phi);
    if (px > 0) { px = -px; py = -py; }
    var pt = function (u, v) { return [Sh[0] + sx * u + px * wc * v, Sh[1] + sy * u + py * wc * v]; };
    var E = [[0, 0], [.42, -.07], [.78, -.01], [1.02, .12], [.93, .29], [.8, .41], [.66, .47], [.49, .52], [.26, .55], [0, .44]], Q = E.map(function (e) { return pt(e[0], e[1]); }), P = new Path2D(), i;
    P.moveTo(Q[0][0], Q[0][1]);
    for (i = 1; i < Q.length; i++) { var m = Q[(i + 1) % Q.length]; P.quadraticCurveTo(Q[i][0], Q[i][1], (Q[i][0] + m[0]) / 2, (Q[i][1] + m[1]) / 2); }
    P.closePath();
    cx.globalAlpha = al; cx.fillStyle = css(col); cx.fill(P);
    cx.save(); cx.clip(P);
    var a = pt(.1, 0), b = pt(.9, .5), gr = cx.createLinearGradient(a[0], a[1], b[0], b[1]);
    gr.addColorStop(0, css(WH, .2)); gr.addColorStop(.5, css(WH, 0)); gr.addColorStop(1, css(BK, .24)); cx.fillStyle = gr; cx.fill(P);
    cx.strokeStyle = css(edge, .6); cx.lineWidth = .012; cx.beginPath();
    for (i = 0; i < 6; i++) { var o = pt(.4 + i * .025, .12 + i * .022), e = Q[4 + Math.min(i, 5) - (i > 4 ? 1 : 0)] || Q[8]; cx.moveTo(o[0], o[1]); cx.lineTo(e[0], e[1]); }
    cx.stroke(); cx.restore();
    // Subtle sunlit leading edge
    cx.strokeStyle = css(mix(edge, WH, .35), .35 * al); cx.lineWidth = .009; cx.beginPath();
    cx.moveTo(Q[0][0], Q[0][1]); cx.quadraticCurveTo(Q[1][0], Q[1][1], Q[3][0], Q[3][1]); cx.stroke();
    cx.globalAlpha = 1;
  }

  function bill(cx, B, open, hr) {
    var L = B.L, D = B.D, c = B.c || 0;
    cx.fillStyle = css(B.col);
    if (B.hook) {
      cx.beginPath(); cx.moveTo(hr * .5, -D * .62);
      cx.bezierCurveTo(hr * .5 + L * .7, -D * .8, hr * .5 + L * 1.05, D * .1, hr * .5 + L * .72, D * .62);
      cx.quadraticCurveTo(hr * .5 + L * .55, D * .15, hr * .55, D * .12); cx.closePath(); cx.fill();
      cx.save(); cx.translate(hr * .55, D * .14); cx.rotate(open * .5);
      cx.fillStyle = css(B.col2); cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(L * .45, D * .05, L * .45, D * .32); cx.quadraticCurveTo(L * .2, D * .55, 0, D * .45); cx.fill(); cx.restore();
      cx.fillStyle = css(WH, .3); cx.beginPath(); cx.ellipse(hr * .5 + L * .35, -D * .35, L * .22, D * .12, -.2, 0, TAU); cx.fill();
      return;
    }
    var x0 = hr * .86;
    cx.beginPath(); cx.moveTo(x0, -D * .5);
    cx.quadraticCurveTo(x0 + L * .55, -D * .48 + c * .2, x0 + L, D * .05 + c);
    cx.quadraticCurveTo(x0 + L * .5, D * .12 + c * .55, x0, D * .06); cx.closePath(); cx.fill();
    cx.save(); cx.translate(x0, D * .06); cx.rotate(open * .42);
    cx.fillStyle = css(mix(B.col, BK, .15)); cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(L * .5, c * .5 + D * .04, L * .92, c * .95 + D * .02); cx.quadraticCurveTo(L * .45, D * .5 + c * .4, 0, D * .46); cx.fill(); cx.restore();
    cx.strokeStyle = css(WH, .28); cx.lineWidth = .01; cx.beginPath(); cx.moveTo(x0 + L * .1, -D * .38); cx.quadraticCurveTo(x0 + L * .5, -D * .34 + c * .2, x0 + L * .8, -D * .1 + c * .7); cx.stroke();
  }

  function legs(cx, S, hip, b, p, s) {
    var col = S.legC, w = .026, fly = p.fly || 0;
    if (fly > .5) return;
    [-1, 1].forEach(function (sg, n) {
      var ph = (p.walk || 0) + n * PI, fx = sg * .035 + (p.walk != null ? Math.sin(ph) * .08 : 0) + (p.reach || 0) * .1, lift = p.walk != null ? Math.max(0, Math.sin(ph)) * .03 : 0;
      var h = [hip[0] + sg * .02, hip[1]], k = [(h[0] + fx) / 2 - .05, (h[1] - lift) / 2 + .01];
      cx.strokeStyle = css(n ? col : mix(col, BK, .3)); cx.lineWidth = w; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(h[0], h[1]); cx.lineTo(k[0], k[1]); cx.lineTo(fx, -lift); cx.stroke();
      cx.lineWidth = w * .8; cx.beginPath();
      if (p.grip) { cx.moveTo(fx - .05, .02); cx.quadraticCurveTo(fx, -.02, fx + .07, .025); }
      else { cx.moveTo(fx - .05, -lift); cx.lineTo(fx + .09, -lift + .004); cx.moveTo(fx, -lift); cx.lineTo(fx + .07, -lift + .018); }
      cx.stroke();
    });
  }

  // Asymmetric organic breath wave (gentle inhale, slightly longer exhale, soft rest pause)
  function breath(t) {
    var u = ((t % 1) + 1) % 1;
    if (u < .38) return Math.sin(u / .38 * PI * .5);
    if (u < .88) return Math.cos((u - .38) / .5 * PI * .5);
    return 0;
  }

  // Every visible pose channel must move the one sprite; offsets are body heights.
  function motion(p) {
    var fly = p.fly || 0, walk = p.walk != null ? Math.sin(p.walk) : 0, flap = fly > .08 ? Math.sin(p.flap || 0) * (1 - (p.glide || 0) * .8) : 0;
    var squash = (p.crouch || 0) * .14 - (p.open || 0) * .05 + Math.abs(flap) * .04, grow = 1 + (p.fluff || 0) * .08;
    return {
      x: p.hx || 0,
      y: (p.hy || 0) - (p.dip || 0) - Math.abs(walk) * .03 - flap * fly * .05,
      rot: (p.bank || 0) * .35 * fly + (p.peck || 0) * .36 - (p.sing || 0) * .14 - (p.preen || 0) * .3 + (p.ba || 0) * .8 + (p.cock || 0) * .3 + (p.dt || 0) * .5 - (p.fan || 0) * .12 + walk * .07,
      sx: grow * (1 + squash * .55), sy: grow * (1 - squash)
    };
  }

  // What a perched bird does between moves: snaps its head round, flicks its tail, blinks.
  function idle(b, now, fly) {
    var v = b.idle || (b.idle = { at: now, head: 0, to: 0, look: 0, tail: 0, flick: 0, lid: 0, blink: 0 });
    var dt = (now - v.at) / 1000; v.at = now;
    // Stills and flight rest in the neutral pose.
    if (!(dt >= 0 && dt < .2) || fly > .08) { v.head = v.to = v.tail = v.blink = 0; return v; }
    if ((v.look -= dt) <= 0) { v.look = .5 + Math.random() * 1.8; v.to = Math.random() * .36 - .22; }
    v.head += (v.to - v.head) * (1 - Math.exp(-20 * dt));
    if ((v.flick -= dt) <= 0) { v.flick = 1.2 + Math.random() * 4; v.tail = .34; }
    v.tail *= Math.exp(-7 * dt);
    if ((v.lid -= dt) <= -.14) v.lid = 2 + Math.random() * 4;
    v.blink = v.lid < 0 ? Math.sin(Math.min(1, -v.lid / .14) * Math.PI) : 0;
    return v;
  }

  // Each sprite's feet and legs, as fractions of the art, below the belly line.
  var LEGS = {
    bulbul: [.47, .835, .55, .835, .65, .82, .75, .795, .8, .81, .8, .95, .47, .95],
    myna: [.4, .815, .5, .812, .62, .8, .72, .78, .8, .8, .8, 1, .4, 1],
    sparrow: [.45, .885, .55, .9, .65, .905, .72, .895, .78, .865, .9, .84, .9, 1, .45, 1],
    parakeet: [.52, .8, .62, .795, .7, .78, .8, .755, .86, .77, .86, .92, .52, .92],
    robin: [.52, .875, .6, .87, .7, .855, .8, .83, .84, .85, .84, 1, .52, 1],
    sunbird: [.45, .825, .55, .825, .65, .81, .73, .78, .8, .8, .8, 1, .45, 1]
  };

  function drawSprite(cx, b, now) {
    var img = g.SceneSprites && g.SceneSprites.bird(b.sp);
    if (!img) return false;
    var S = spec(b.sp, b.sex), p = b.pose || {}, f = b.fx != null ? b.fx : (b.f || 1);
    var fly = p.fly || 0, sy = p.sy || 1, sx = 1 / Math.sqrt(Math.max(.72, Math.min(1.35, sy)));
    var breath = fly > .45 ? 0 : Math.sin((now || 0) / 420 + (b.seed || 0)) * .018;
    var m = motion(p), h = b.s * S.size * (b.sp === 'sunbird' ? 1.72 : b.sp === 'sparrow' ? 1.55 : b.sp === 'parakeet' ? 1.85 : 1.68);
    var w = h * (img.naturalWidth / Math.max(1, img.naturalHeight));
    var style = g.SceneArt && g.SceneArt.style || 'plate';
    var face = Math.abs(f) < .2 ? (f < 0 ? -1 : 1) : f;
    cx.save();
    cx.translate(b.x, b.y);
    cx.filter = 'none';
    var rig = g.SceneRig, name = 'bird-' + b.sp;
    if (!p.noShadow && fly < .72) {
      var up = 1 - fly / .72;
      rig.cast(cx, img, name, w, h, face < 0, .24 * up);
      cx.save(); cx.scale(1, .2);
      var sh = cx.createRadialGradient(0, 0, 0, 0, 0, h * .3);
      sh.addColorStop(0, 'rgba(8,22,24,' + (.46 * up).toFixed(3) + ')'); sh.addColorStop(1, 'rgba(8,22,24,0)');
      cx.fillStyle = sh; cx.beginPath(); cx.arc(0, 0, h * .3, 0, TAU); cx.fill();
      cx.restore();
    }
    cx.translate(m.x * h * face, m.y * h);
    cx.scale(face * sx * m.sx, sy * (1 + breath) * m.sy);
    cx.rotate(m.rot);
    var v = idle(b, now, fly), flying = fly > .08;
    // The art is a standing bird: in the air, tip it level about its middle.
    var air = Math.min(1, Math.max(0, (fly - .1) / .5));
    if (air) { cx.translate(0, -h * .5); cx.rotate(air * .4); cx.translate(0, h * .5); }
    var legs = fly > .55 && LEGS[b.sp];
    if (legs) {
      cx.beginPath(); cx.rect(-w * 2, -h * 3, w * 4, h * 5);
      for (var i = 0; i < legs.length; i += 2) cx[i ? 'lineTo' : 'moveTo']((legs[i] - .52) * w, (legs[i + 1] - .92) * h);
      cx.closePath(); cx.clip('evenodd');
    }
    rig.draw(cx, img, name, -w * .52, -h * .92, w, h, {
      hold: b.hold || (b.hold = {}), now: now, flip: face < 0, blink: v.blink, flap: flying ? ((p.glide || 0) > .5 ? 1.2 : p.flap || 0) : null,
      pose: { head: [v.head + (p.cock || 0) * .3 - (p.preen || 0) * .35 - (p.sing || 0) * .2, 0, 0], tail: [v.tail - (p.fan || 0) * .2, 0, 0] }
    });
    cx.restore();
    return true;
  }

  function draw(cx, b, now) {
    if (drawSprite(cx, b, now)) return;
    var S = spec(b.sp, b.sex), p = b.pose || {}, f = b.f || 1;
    var fx = b.fx != null ? b.fx : f;
    // Clamp foreshortening away from zero only slightly so turns glide smoothly without collapsing
    var sxTurn = Math.abs(fx) < .24 ? (fx < 0 ? -.24 : .24) : fx;
    var s = b.s * S.size, fly = p.fly || 0, hov = p.hover ? 1 : 0, glide = p.glide || 0;
    var sy = p.sy || 1, sx = 1 / Math.sqrt(Math.max(.65, Math.min(1.45, sy)));
    var br = fly > .5 ? 0 : breath((now || 0) / 2400 + (b.seed || 0)) * .022;
    var bl = S.bl, bh = S.bh * (1 + (p.fluff || 0) * .16 + br + (p.sing || 0) * .06), hr = S.hr * (1 + (p.fluff || 0) * .08);
    var peck = p.peck || 0, pre = p.preen || 0;
    var tilt = S.tilt * (1 - fly) + fly * (hov ? .72 : .06) + (p.dt || 0) + (p.bank || 0) * fly - peck * .48 + (p.sing || 0) * .18;
    var leg = S.leg * (1 - fly * .85) * (1 - (p.crouch || 0) * .52), hp = T([0, 0], tilt)(.02 * bl, .38 * bh), O = [-hp[0], -leg - hp[1]], t = T(O, tilt), hip = [0, -leg];
    var lx = -f * .6, ly = -.8;
    var style = g.SceneArt && g.SceneArt.style || 'plate';

    cx.save(); cx.translate(b.x, b.y);
    cx.filter = 'none';

    // Dual-layer contact shadow + ambient occlusion directly under feet/perch (no floating cutouts!)
    if (!p.noShadow && fly < .65) {
      var shA = (1 - fly / .65);
      cx.save();
      cx.scale(s, s);
      if (p.grip) {
        var pg = cx.createRadialGradient(0, .02, 0, 0, .02, .28);
        pg.addColorStop(0, 'rgba(18,22,16,' + (.26 * shA).toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(18,22,16,0)');
        cx.scale(1, .28); cx.fillStyle = pg; cx.beginPath(); cx.arc(0, .06, .28, 0, TAU); cx.fill();
      } else {
        // Wide soft ambient occlusion pool
        var sg1 = cx.createRadialGradient(.03 * f, .02, 0, .03 * f, .02, .52);
        sg1.addColorStop(0, 'rgba(18,28,16,' + (.24 * shA).toFixed(3) + ')');
        sg1.addColorStop(.55, 'rgba(18,28,16,' + (.12 * shA).toFixed(3) + ')');
        sg1.addColorStop(1, 'rgba(18,28,16,0)');
        cx.save(); cx.scale(1, .24); cx.fillStyle = sg1; cx.beginPath(); cx.arc(.03 * f, .08, .52, 0, TAU); cx.fill(); cx.restore();
        // Tight dark contact core directly under claws
        var sg2 = cx.createRadialGradient(0, 0, 0, 0, 0, .24);
        sg2.addColorStop(0, 'rgba(12,18,12,' + (.42 * shA).toFixed(3) + ')');
        sg2.addColorStop(1, 'rgba(12,18,12,0)');
        cx.save(); cx.scale(1, .22); cx.fillStyle = sg2; cx.beginPath(); cx.arc(0, 0, .24, 0, TAU); cx.fill(); cx.restore();
      }
      cx.restore();
    }

    cx.scale(sxTurn * s * sx, s * sy); cx.lineJoin = cx.lineCap = 'round';

    // Head: level on the neck, pulled down to peck or back to preen, with subtle saccadic look & breath bob.
    var nk = t(.36 * bl, -.4 * bh), H = [nk[0] + hr * .3, nk[1] - hr * .55 - br * .45];
    if (fly) { var hf = t(.52 * bl, -.12 * bh); H = [H[0] + (hf[0] + hr * .45 - H[0]) * fly, H[1] + (hf[1] - hr * .25 - H[1]) * fly]; }
    if (peck) { var tx = .5 * bl + .12, ty = -hr * .9 - (p.dip || 0); H = [H[0] + (tx - H[0]) * peck, H[1] + (ty - H[1]) * peck]; }
    var ba = peck * 1.05 + (p.ba || 0) - (p.sing || 0) * .38;
    if (pre) { var pr = t(-.06 * bl, -.62 * bh); H = [H[0] + (pr[0] - H[0]) * pre, H[1] + (pr[1] - H[1]) * pre]; ba += (PI * .82 - ba) * pre; }
    H[0] += p.hx || 0; H[1] += p.hy || 0;

    // Behind the body: far wing in flight, the tail.
    var wl = bl * (b.sp === 'parakeet' ? 1.28 : 1.08), wc = bh * .98, Sh = t(.14 * bl, -.32 * bh), ws = Math.sin(p.flap || 0);
    if (fly > .02) {
      if (hov) [-.95, -.2, .55].forEach(function (w, idx) { flightWing(cx, [Sh[0] - .02, Sh[1] - .03], w, wl * 1.05, wc, mix(S.wing.col, BK, .28), S.wing.edge, (.15 + idx * .04) * fly, false); });
      flightWing(cx, [Sh[0] - .02, Sh[1] - .03], Math.sin((p.flap || 0) - .28), wl, wc, mix(S.wing.col, BK, .32), S.wing.edge, fly * .95, glide > .3);
    }
    var Tl = S.tail, td = PI + (Tl.cock + (p.cock || 0)) * (1 - fly * .75) - tilt + fly * .08, tb = t(-.44 * bl, -.04 * bh), spr = (p.fan || 0) + (glide ? .18 : fly * -.25);
    [-.09, .09, 0].forEach(function (o, i) {
      var tp = tailPath(tb, td + o * (1 + spr * 2), Tl.L * (i < 2 ? .94 : 1), Tl.w0 * .7, Tl.w1 * .7, 0, Tl.notch, Tl.point);
      cx.fillStyle = css(i < 2 && Tl.outer ? Tl.outer : i < 2 ? mix(Tl.col, BK, .2) : Tl.col); cx.fill(tp.P);
      cx.save(); cx.clip(tp.P);
      var a = tp.q(0, 0), e = tp.q(Tl.L, 0), gr = cx.createLinearGradient(a[0], a[1], e[0], e[1]);
      gr.addColorStop(0, css(BK, .25)); gr.addColorStop(.4, css(BK, 0)); gr.addColorStop(1, css(WH, .08)); cx.fillStyle = gr; cx.fill(tp.P);
      if (Tl.tip) { var m = tp.q(Tl.L * (1 - Tl.tipK * .5), 0); soft(cx, m[0], m[1], Tl.L * Tl.tipK * 1.1, Tl.w1, td, Tl.tip, i < 2 ? .8 : 1, .55); }
      cx.strokeStyle = css(BK, .25); cx.lineWidth = .008; cx.beginPath(); var r0 = tp.q(Tl.L * .05, 0), r1 = tp.q(Tl.L * .96, 0); cx.moveTo(r0[0], r0[1]); cx.lineTo(r1[0], r1[1]); cx.stroke();
      cx.restore();
    });
    legs(cx, S, hip, b, p, s);

    // Body and head as one shape, so patches and shading run across both.
    var P = bodyPath(t, bl, bh), head = new Path2D(), ha = ba * .55;
    head.ellipse(H[0], H[1], hr * 1.04, hr, -ha, 0, TAU);
    var neck = new Path2D(), n1 = t(.3 * bl, -.42 * bh), n2 = t(.48 * bl, -.05 * bh);
    neck.moveTo(n1[0], n1[1]); neck.quadraticCurveTo(H[0] - hr * .9, H[1] + hr * .1, H[0] - hr * .2, H[1] - hr * .5); neck.lineTo(H[0] + hr * .5, H[1] + hr * .7); neck.quadraticCurveTo(n2[0] + hr * .2, n2[1] - hr * .4, n2[0], n2[1]); neck.closePath();
    if (S.crest && fly < .6) {
      var crLift = (p.sing || 0) * .18;
      var cr = function (u, v) { var c = Math.cos(-ha), q = Math.sin(-ha); return [H[0] + (u * c - v * q) * hr, H[1] + (u * q + v * c) * hr]; }, c0 = cr(.2, -.95), c1 = cr(-.55, -1.25 - (S.crest + crLift) * .55), c2 = cr(-.95, -.35);
      head.moveTo(c0[0], c0[1]); head.quadraticCurveTo(c1[0] + hr * .2, c1[1], c1[0], c1[1]); head.quadraticCurveTo(c2[0] - hr * .1, c2[1] - hr * .5, c2[0], c2[1]); head.closePath();
    }
    var U = new Path2D(); U.addPath(P); U.addPath(head); U.addPath(neck);
    cx.fillStyle = css(S.base); cx.fill(U);
    cx.save(); cx.clip(U);
    S.patches.forEach(function (q) {
      if (q[0] === 'h') { var c = Math.cos(-ha), z = Math.sin(-ha); soft(cx, H[0] + (q[1] * c - q[2] * z) * hr, H[1] + (q[1] * z + q[2] * c) * hr, q[3] * hr, q[4] * hr, -ha, q[5], q[6], q[7]); }
      else { var m = t(q[1] * bl, q[2] * bh); soft(cx, m[0], m[1], q[3] * bl, q[4] * bh, -tilt, q[5], q[6], q[7]); }
    });
    texture(cx, S, t, bl, bh, H, hr, now, f);
    var gc = t(-.05 * bl, -.3 * bh), gr2 = cx.createRadialGradient(gc[0] + lx * .25, gc[1] + ly * .25, .02, gc[0], gc[1] + .1, bl * .85);
    gr2.addColorStop(0, css(WH, .28)); gr2.addColorStop(.45, css(WH, 0)); gr2.addColorStop(1, css(BK, .36));
    cx.fillStyle = gr2; cx.fillRect(-2, -2, 4, 3);
    // Warm subtle ground bounce on underside so birds integrate with the sunlit lawn
    var gb = t(0, .5 * bh);
    soft(cx, gb[0], gb[1], bl * .5, bh * .32, -tilt, [196, 206, 138], .14, .2);
    var rg = cx.createLinearGradient(gc[0] + lx * .5, gc[1] + ly * .5, gc[0], gc[1]);
    rg.addColorStop(0, css(WH, .34)); rg.addColorStop(1, css(WH, 0));
    cx.save(); cx.translate(-lx * .02, -ly * .02); cx.strokeStyle = rg; cx.lineWidth = .04; cx.stroke(U); cx.restore();
    // Soft belly down where the light falls off.
    cx.strokeStyle = css(mix(S.base, WH, .45), .3); cx.lineWidth = .012; cx.beginPath();
    for (var i = 0; i < 9; i++) { var bp = t((-.32 + i * .07) * bl, (.4 + Math.sin(i * 2.1) * .05) * bh); cx.moveTo(bp[0], bp[1]); cx.lineTo(bp[0] - .02, bp[1] + .035); }
    cx.stroke();
    cx.restore();
    cx.strokeStyle = css(mix(S.base, BK, .55), style === 'ink' ? .75 : .32); cx.lineWidth = style === 'ink' ? .02 : .011; cx.stroke(P);

    if (fly < .55) { cx.save(); cx.globalAlpha = 1 - Math.max(0, (fly - .15) / .4); wing(cx, S, t, bl, bh, b.sp, lx); cx.restore(); }
    if (fly > .02) {
      if (hov) flightWing(cx, Sh, Math.sin((p.flap || 0) + .6), wl * 1.04, wc, S.wing.col, S.wing.edge, .28 * fly, false);
      flightWing(cx, Sh, ws, wl, wc, S.wing.col, S.wing.edge, fly, glide > .3);
    }

    // Bill, eye and the bare skin round a myna's eye, in the head's own turn.
    cx.save(); cx.translate(H[0], H[1]); cx.rotate(ba);
    bill(cx, S.bill, p.open || 0, hr);
    cx.restore();
    cx.save(); cx.translate(H[0], H[1]); cx.rotate(ha);
    var ex = hr * .3, ey = -hr * .12, er = hr * (b.sp === 'sunbird' ? .2 : .17);
    if (S.skin) { soft(cx, ex - hr * .05, ey + hr * .05, hr * .42, hr * .34, 0, S.skin, 1, .7); }
    if (S.ring) { cx.fillStyle = css(S.ring); cx.beginPath(); cx.arc(ex, ey, er * 1.35, 0, TAU); cx.fill(); }
    cx.fillStyle = css(S.eye); cx.beginPath(); cx.arc(ex, ey, er, 0, TAU); cx.fill();
    if (S.ring) { cx.fillStyle = css([18, 16, 16]); cx.beginPath(); cx.arc(ex, ey, er * .5, 0, TAU); cx.fill(); }
    else { cx.fillStyle = css([10, 8, 8], .9); cx.beginPath(); cx.arc(ex, ey, er * .62, 0, TAU); cx.fill(); }
    cx.fillStyle = css(WH, .92); cx.beginPath(); cx.arc(ex + er * .35 * lx / .6 * f * f, ey - er * .35, er * .34, 0, TAU); cx.fill();
    if (p.blink) { cx.fillStyle = css(S.base); cx.beginPath(); cx.arc(ex, ey, er * 1.15, 0, TAU); cx.fill(); }
    cx.restore();
    cx.restore();
  }

  function texture(cx, S, t, bl, bh, H, hr, now, f) {
    var i, j, q;
    cx.lineWidth = .011;
    if (S.tex === 'scale') {
      cx.strokeStyle = css(S.texC, .42); cx.beginPath();
      for (i = 0; i < 6; i++) for (j = 0; j < 4; j++) { q = t((-.28 + i * .11 + (j % 2) * .055) * bl, (-.32 + j * .2) * bh); cx.moveTo(q[0] - .022, q[1]); cx.quadraticCurveTo(q[0], q[1] + .028, q[0] + .022, q[1]); }
      cx.stroke();
    } else if (S.tex === 'streak') {
      cx.strokeStyle = css(S.texC, .5); cx.lineWidth = .02; cx.beginPath();
      for (i = 0; i < 7; i++) { q = t((-.35 + i * .1) * bl, (-.36 + (i % 2) * .1) * bh); var e = t((-.43 + i * .1) * bl, (-.34 + (i % 2) * .1) * bh); cx.moveTo(q[0], q[1]); cx.lineTo(e[0], e[1]); }
      cx.stroke();
    } else if (S.tex === 'gloss' || S.tex === 'iris') {
      var a = t(-.35 * bl, -.4 * bh), e2 = t(.35 * bl, -.42 * bh), gr = cx.createLinearGradient(a[0], a[1], e2[0], e2[1]), ph = (now || 0) / 2600;
      if (S.tex === 'iris') {
        [[106, 60, 176], [52, 104, 186], [46, 150, 128]].forEach(function (c, n) { gr.addColorStop(n / 2, css(c, .55 + .25 * Math.sin(ph + n * 2))); });
        cx.strokeStyle = gr; cx.lineWidth = .12; cx.stroke(bodyPath(t, bl * .82, bh * .7));
        soft(cx, H[0] - hr * .1, H[1] - hr * .2, hr * .9, hr * .8, 0, [96, 70, 190], .45 + .2 * Math.sin(ph * 1.3), .3);
        soft(cx, H[0] + hr * .2, H[1] + hr * .75, hr * .6, hr * .4, 0, [60, 120, 190], .4, .3);
      } else {
        gr.addColorStop(0, css(S.texC, 0)); gr.addColorStop(.5, css(S.texC, .45)); gr.addColorStop(1, css(S.texC, 0));
        cx.strokeStyle = gr; cx.lineWidth = .035; cx.beginPath(); cx.moveTo(a[0], a[1] + .02); var m = t(0, -.56 * bh); cx.quadraticCurveTo(m[0], m[1], e2[0], e2[1] + .02); cx.stroke();
        soft(cx, H[0] - hr * .35, H[1] - hr * .5, hr * .55, hr * .3, 0, S.texC, .3, .2);
      }
    } else {
      soft(cx, H[0] - hr * .3, H[1] - hr * .45, hr * .6, hr * .35, 0, S.texC, .35, .2);
      var b0 = t(-.1 * bl, -.36 * bh); soft(cx, b0[0], b0[1], bl * .32, bh * .14, 0, S.texC, .25, .2);
    }
  }

  function wing(cx, S, t, bl, bh, id, lx) {
    var w = S.wing, ext = id === 'parakeet' ? .12 : id === 'robin' ? .02 : .06, P = wingPath(t, bl, bh, ext), i, q, e;
    cx.fillStyle = css(w.col); cx.fill(P);
    cx.save(); cx.clip(P);
    if (w.prim) { q = t(-.5 * bl, -.05 * bh); soft(cx, q[0], q[1], bl * .35, bh * .3, 0, w.prim, 1, .5); }
    if (w.stripe) { var a = t(.18 * bl, .02 * bh), b = t(-.42 * bl, -.06 * bh); cx.strokeStyle = css(w.stripe); cx.lineWidth = bh * .14; cx.beginPath(); cx.moveTo(a[0], a[1]); cx.quadraticCurveTo(t(-.1 * bl, .08 * bh)[0], t(-.1 * bl, .08 * bh)[1], b[0], b[1]); cx.stroke(); }
    if (w.patch) { q = t(-.18 * bl, .08 * bh); soft(cx, q[0], q[1], bl * .08, bh * .07, 0, w.patch, 1, .6); }
    if (w.bar) { q = t(.08 * bl, -.12 * bh); e = t(-.18 * bl, -.08 * bh); cx.strokeStyle = css(w.bar); cx.lineWidth = .022; cx.beginPath(); cx.moveTo(q[0], q[1]); cx.lineTo(e[0], e[1]); cx.stroke(); }
    // Coverts in two rows of scallops, then the long flight feathers.
    cx.strokeStyle = css(w.edge, .55); cx.lineWidth = .011; cx.beginPath();
    for (i = 0; i < 5; i++) { q = t((.18 - i * .075) * bl, (-.28 + (i % 2) * .03) * bh); cx.moveTo(q[0] - .02, q[1]); cx.quadraticCurveTo(q[0], q[1] + .03, q[0] + .02, q[1] + .005); }
    for (i = 0; i < 4; i++) { q = t((.1 - i * .09) * bl, -.06 * bh); cx.moveTo(q[0] - .025, q[1]); cx.quadraticCurveTo(q[0], q[1] + .035, q[0] + .025, q[1] + .005); }
    cx.stroke();
    cx.strokeStyle = css(mix(w.col, BK, .45), .6); cx.lineWidth = .01; cx.beginPath();
    for (i = 0; i < 5; i++) { q = t((-.08 - i * .07) * bl, (.16 - i * .035) * bh); e = t((-.5 - i * .03) * bl - ext, (-.04 - i * .015) * bh); cx.moveTo(q[0], q[1]); cx.lineTo(e[0], e[1]); }
    cx.stroke();
    cx.strokeStyle = css(w.edge, .45); cx.beginPath();
    for (i = 0; i < 4; i++) { q = t((-.3 - i * .08) * bl - ext * .5, (.12 - i * .05) * bh); cx.moveTo(q[0], q[1]); cx.lineTo(q[0] - .05, q[1] - .006); }
    cx.stroke();
    var gc = t(0, -.3 * bh), gr = cx.createLinearGradient(gc[0] + lx * .2, gc[1] - .15, gc[0], gc[1] + .25);
    gr.addColorStop(0, css(WH, .22)); gr.addColorStop(1, css(BK, .25)); cx.fillStyle = gr; cx.fill(P);
    cx.restore();
    cx.strokeStyle = css(mix(w.col, BK, .5), .5); cx.lineWidth = .012; cx.stroke(P);
  }

  // A still portrait for the visitor list (used when WebP portrait atlas is unavailable).
  function portrait(c, id, sex) {
    var x = c.getContext('2d'), d = c.width;
    x.clearRect(0, 0, d, c.height);
    draw(x, { sp: id, sex: sex, x: d * .5, y: c.height * .84, f: 1, fx: 1, s: d * (id === 'parakeet' ? .42 : id === 'sunbird' ? .88 : id === 'sparrow' ? .68 : .56), pose: { noShadow: 1, cock: id === 'robin' ? -.2 : 0 } }, 0);
  }

  g.SceneBirds = { draw: draw, motion: motion, spec: spec, portrait: portrait, ids: Object.keys(SP) };
})(this);
