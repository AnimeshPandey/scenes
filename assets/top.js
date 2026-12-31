// The cat and sparrow seen from above, drawn by code like the koi.
(function (g) {
  var TAU = Math.PI * 2, PI = Math.PI;
  var FUR = [216, 138, 68], LT = [246, 196, 132], DK = [150, 78, 34], CREAM = [250, 236, 214], PINK = [222, 138, 132];
  function css(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ell(cx, x, y, rx, ry, a, fill) { cx.beginPath(); cx.ellipse(x, y, rx, ry, a || 0, 0, TAU); if (fill) cx.fillStyle = fill; cx.fill(); }
  function glow(cx, x, y, r, col, a) {
    var gr = cx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, css(col, a)); gr.addColorStop(1, css(col, 0));
    cx.fillStyle = gr; cx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function shadow(cx, x, y, rx, ry, a) {
    cx.save(); cx.translate(x, y); cx.scale(1, ry / rx);
    var gr = cx.createRadialGradient(0, 0, rx * .35, 0, 0, rx);
    gr.addColorStop(0, 'rgba(6,24,28,' + a + ')'); gr.addColorStop(1, 'rgba(6,24,28,0)');
    cx.fillStyle = gr; ell(cx, 0, 0, rx, rx); cx.restore();
  }
  // Short strokes round an ellipse so the edge reads as fur, not a cut line.
  function fringe(cx, x, y, rx, ry, col, n, len, w) {
    cx.strokeStyle = col; cx.lineWidth = w * .75; cx.lineCap = 'round'; cx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU + (i % 3) * .03, j = .75 + ((i * 7) % 5) / 8, px = x + Math.cos(a) * rx * .97, py = y + Math.sin(a) * ry * .97;
      cx.moveTo(px, py); cx.lineTo(px + Math.cos(a + .5) * len * j, py + Math.sin(a + .5) * len * j);
    }
    cx.stroke();
  }
  function fur(cx, x, y, rx, ry, lx) {
    var gr = cx.createRadialGradient(x + lx * rx * .45, y - ry * .5, rx * .08, x, y, Math.max(rx, ry) * 1.25);
    gr.addColorStop(0, css(LT)); gr.addColorStop(.45, css(FUR)); gr.addColorStop(1, css(DK));
    return gr;
  }
  function stripe(cx, x0, y0, qx, qy, x1, y1, w, a) {
    cx.fillStyle = css(DK, a); cx.beginPath();
    cx.moveTo(x0, y0); cx.quadraticCurveTo(qx + w, qy, x1, y1); cx.quadraticCurveTo(qx - w, qy, x0, y0); cx.fill();
  }

  function tail(cx, sway, lx) {
    var pt = function (u) {
      var a = -.55 + u * 2.75, r = .5 + Math.sin(u * PI) * .03 + Math.sin(sway + u * 3) * .035 * u * u;
      return [Math.cos(a) * r * 1.02, Math.sin(a) * r * .86 + .02];
    };
    var P = [], i;
    for (i = 0; i <= 30; i++) P.push(pt(i / 30));
    var run = function (a, b, w, col, ox, oy, cap) {
      cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = cap || 'round'; cx.lineJoin = 'round'; cx.beginPath();
      cx.moveTo(P[a][0] + (ox || 0), P[a][1] + (oy || 0));
      for (var k = a + 1; k <= b; k++) cx.lineTo(P[k][0] + (ox || 0), P[k][1] + (oy || 0));
      cx.stroke();
    };
    var parts = [[0, 13, .17], [12, 22, .15], [21, 30, .128]];
    parts.forEach(function (q) { run(q[0], q[1], q[2] + .012, 'rgba(70,30,8,.24)', .012, .03); });
    parts.forEach(function (q) { run(q[0], q[1], q[2], css(FUR)); });
    [[6, .17], [11, .17], [16, .15], [21, .15]].forEach(function (q) { run(q[0], q[0] + 2, q[1], css(DK, .48), 0, 0, 'butt'); });
    run(1, 29, .055, css(LT, .34), lx * .018, -.035);
    run(27, 30, .122, css(CREAM, .95));
  }

  function head(cx, c, up, lx, now) {
    var flick = c.flick || 0, pet = Math.max(0, c.pet || 0), happy = pet > .35;
    [-1, 1].forEach(function (s) {
      cx.save(); cx.translate(s * .16, -.165); cx.scale(1.25, 1.25); cx.rotate(s * .38 + (flick * s > 0 ? s * Math.abs(flick) * .5 : 0));
      cx.fillStyle = css(DK); cx.beginPath(); cx.moveTo(-.11, .07); cx.quadraticCurveTo(-.055, -.1, 0, -.155); cx.quadraticCurveTo(.055, -.1, .11, .07); cx.closePath(); cx.fill();
      cx.fillStyle = css(PINK, .8); cx.beginPath(); cx.moveTo(-.06, .045); cx.quadraticCurveTo(-.02, -.07, 0, -.1); cx.quadraticCurveTo(.02, -.07, .06, .045); cx.closePath(); cx.fill();
      cx.restore();
    });
    fringe(cx, 0, 0, .255, .22, css(FUR, .6), 60, .03, .014);
    ell(cx, 0, 0, .255, .22, 0, fur(cx, 0, 0, .255, .22, lx));
    stripe(cx, 0, -.215, 0, -.15, 0, -.075, .02, .65);
    stripe(cx, -.085, -.195, -.07, -.14, -.055, -.09, .016, .55);
    stripe(cx, .085, -.195, .07, -.14, .055, -.09, .016, .55);
    stripe(cx, -.25, -.01, -.19, .0, -.15, .02, .014, .5);
    stripe(cx, .25, -.01, .19, .0, .15, .02, .014, .5);
    // Face seen from above shows more as the head tips up.
    var fy = .025 - up * .045;
    ell(cx, -.045, .1 + fy, .075, .058, 0, css(CREAM, .96)); ell(cx, .045, .1 + fy, .075, .058, 0, css(CREAM, .96));
    var open = clamp((c.eyes == null ? 1 : c.eyes) * up * (1 - (c.blink || 0)), 0, 1);
    [-.105, .105].forEach(function (ex) {
      var ey = .012 + fy;
      cx.strokeStyle = css([72, 34, 14]); cx.lineWidth = .017; cx.lineCap = 'round';
      if (happy || open < .15) {
        var d = happy ? -.03 : .028;
        cx.beginPath(); cx.moveTo(ex - .05, ey); cx.quadraticCurveTo(ex, ey + d, ex + .05, ey); cx.stroke(); return;
      }
      ell(cx, ex, ey, .05, .045 * open, 0, css([176, 150, 58]));
      ell(cx, ex + (c.yaw || 0) * .012, ey, .022 + (c.wide || 0) * .012, .042 * open, 0, css([28, 18, 12]));
      ell(cx, ex - .015, ey - .016 * open, .011, .011 * open, 0, 'rgba(255,255,255,.9)');
    });
    var ny = .075 + fy;
    cx.fillStyle = css(PINK); cx.beginPath(); cx.moveTo(-.027, ny - .012); cx.lineTo(.027, ny - .012); cx.lineTo(0, ny + .018); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(255,250,238,.7)'; cx.lineWidth = .006; cx.beginPath();
    [-1, 1].forEach(function (s) { for (var k = -1; k <= 1; k++) { cx.moveTo(s * .07, .095 + fy + k * .012); cx.quadraticCurveTo(s * .2, .075 + fy + k * .03, s * .34, .085 + fy + k * .06); } });
    cx.stroke();
  }

  function cat(cx, c, now, night, diya) {
    var t = (now || 0) / 1000, s = c.s, f = c.f || -1, pet = Math.max(0, c.pet || 0), dab = clamp(c.dab || 0, 0, 1.6);
    var want = c.mode === 'awake' || c.eyes > .55 || pet > .1 || dab > .15 ? 1 : 0, dt = (now - (c.at || 0)) / 1000;
    c.at = now; c.up = dt > 0 && dt < .2 ? c.up + (want - c.up) * (1 - Math.exp(-6 * dt)) : want;
    var up = c.up, lx = -f, br = 1 + Math.sin(t * (up > .5 ? 2.4 : 1.6)) * (up > .5 ? .012 : .022);
    var reach = dab > .15 ? Math.sin(clamp((1.6 - dab) / 1.6, 0, 1) * PI) : 0;
    cx.save(); cx.translate(c.x, c.y - s * .36); cx.scale(f * s, s); cx.filter = 'none';
    shadow(cx, f * .09, .13, .66, .54, .46);
    cx.save(); cx.scale(br, br);
    fringe(cx, .02, -.02, .48, .42, css(FUR, .6), 120, .04, .016);
    ell(cx, .02, -.02, .48, .42, 0, fur(cx, .02, -.02, .48, .42, lx));
    cx.strokeStyle = css(DK, .24); cx.lineWidth = .045; cx.lineCap = 'round'; cx.beginPath(); cx.ellipse(.19, .1, .24, .22, -.5, -2.5, .9); cx.stroke();
    glow(cx, .19 + lx * .07, .01, .2, LT, .42);
    [[-.2, -.4, -.14, -.27, -.06, -.19], [-.02, -.44, .0, -.3, .02, -.2], [.17, -.41, .15, -.28, .1, -.17], [.33, -.32, .27, -.2, .18, -.11], [.45, -.17, .35, -.1, .23, -.04], [.49, .02, .39, .02, .27, .03]].forEach(function (q) {
      stripe(cx, q[0], q[1], q[2], q[3], q[4], q[5], .055, .82);
    });
    tail(cx, t * (up > .5 ? 2.2 : .8) + (c.tail || 0), lx);
    cx.restore();
    // Paws peep out under the chin; one reaches for the water.
    [[-.34, .34], [-.14, .39]].forEach(function (p, i) {
      var k = i ? 0 : reach;
      if (k > .02) {
        var ex = p[0] - k * .42, ey = p[1] + k * .06, mx = (p[0] + ex) / 2, my = (p[1] + ey) / 2 - k * .06;
        cx.fillStyle = css(FUR); cx.beginPath(); cx.moveTo(p[0] + .08, p[1] - .12); cx.quadraticCurveTo(mx, my - .09, ex, ey - .06); cx.lineTo(ex, ey + .06); cx.quadraticCurveTo(mx, my + .08, p[0] + .08, p[1] + .06); cx.fill();
      }
      ell(cx, p[0] - k * .42, p[1] + k * .06, .095, .068, -.25, css(CREAM));
    });
    var purr = pet > 0 ? Math.sin(t * 9) * .02 : 0;
    cx.save(); cx.translate(-.22, .13 - up * .08); cx.rotate(-.42 * (1 - up) + (c.yaw || 0) * .16 * up + purr); cx.scale(1 + up * .1, 1 + up * .1);
    shadow(cx, .03, .08, .34, .29, .55);
    head(cx, c, up, lx, now);
    cx.restore();
    if (diya > .05) { cx.globalCompositeOperation = 'lighter'; glow(cx, -.35, .1, .6, [255, 160, 70], .14 * diya); }
    cx.restore();
    return [c.x - f * s * .22, c.y - s * .46];
  }

  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

  // One open wing, root at the shoulder, pointing to +y.
  function openWing(cx, span, male) {
    var gr = cx.createLinearGradient(0, 0, -.06, span);
    gr.addColorStop(0, css(male ? [146, 86, 44] : [150, 114, 76])); gr.addColorStop(.55, css([112, 82, 56])); gr.addColorStop(1, css([74, 56, 42], .82));
    cx.fillStyle = gr; cx.beginPath(); cx.moveTo(.13, .06);
    cx.bezierCurveTo(.15, span * .5, .06, span * .86, -.08, span);
    cx.quadraticCurveTo(-.11, span * .86, -.14, span * .88); cx.quadraticCurveTo(-.15, span * .74, -.18, span * .74);
    cx.quadraticCurveTo(-.18, span * .6, -.2, span * .58); cx.bezierCurveTo(-.19, span * .3, -.15, .12, -.12, .06); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(244,238,222,.85)'; cx.lineWidth = .028; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(.04, span * .16); cx.quadraticCurveTo(-.01, span * .36, -.1, span * .42); cx.stroke();
    cx.strokeStyle = 'rgba(46,34,26,.55)'; cx.lineWidth = .012; cx.beginPath();
    for (var k = 0; k < 4; k++) { cx.moveTo(-.02 - k * .02, span * (.3 + k * .1)); cx.quadraticCurveTo(-.08, span * (.56 + k * .09), -.11 - k * .018, span * (.9 - k * .1)); }
    cx.stroke();
  }

  function sparrow(cx, b, now) {
    var p = b.pose || {}, male = b.sex !== 'f', fly = clamp(p.fly || 0, 0, 1), L = b.s * 1.65;
    var h = b.top || (b.top = { a: null, x: b.x, y: b.y, at: now }), dt = (now - h.at) / 1000;
    var fx = b.fx != null ? b.fx : (b.f || 1), goal = Math.acos(clamp(fx, -1, 1)) + (((b.seed || 0) * .37 % 1) - .5) * 1.2;
    var dx = b.x - h.x, dy = b.y - h.y;
    if (fly > .2) goal = Math.hypot(dx, dy) > .4 ? Math.atan2(dy, dx) : (h.a == null ? goal : h.a);
    h.a = h.a == null || !(dt > 0 && dt < .2) ? goal : h.a + wrap(goal - h.a) * Math.min(1, dt * 9);
    h.x = b.x; h.y = b.y; h.at = now;
    var v = h.v || (h.v = { head: 0, to: 0, look: 0 }), step = dt > 0 && dt < .2 ? dt : 0;
    if (step && (v.look -= step) <= 0) { v.look = .4 + Math.random() * 1.6; v.to = Math.random() * 1.1 - .55; }
    v.head += (v.to - v.head) * Math.min(1, step * 18);
    var fluff = 1 + (p.fluff || 0) * .14 + Math.sin((now || 0) / 420 + (b.seed || 0)) * .012;
    var lift = fly * b.s, cy = b.y - b.s * .42 - (p.hy ? -p.hy * L : 0);
    cx.save(); cx.filter = 'none';
    if (!p.noShadow) shadow(cx, b.x + L * .09 + lift * .5, cy + L * .13 + lift * .9, L * (.36 - fly * .06), L * (.27 - fly * .04), (.44 - fly * .2).toFixed(2));
    cx.translate(b.x, cy - (p.dip || 0) * L); cx.rotate(h.a); cx.scale(L, L);
    var tw = .1 + (p.fan || 0) * .09 + fly * .06;
    cx.fillStyle = css([96, 72, 52]); cx.beginPath(); cx.moveTo(-.18, -.065); cx.lineTo(-.52, -tw); cx.lineTo(-.455, 0); cx.lineTo(-.52, tw); cx.lineTo(-.18, .065); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(44,32,24,.5)'; cx.lineWidth = .011; cx.beginPath();
    for (var k = -2; k <= 2; k++) { cx.moveTo(-.2, k * .022); cx.lineTo(-.48, k * tw * .4); }
    cx.stroke();
    if (fly > .2) {
      var span = .56 * (.45 + .55 * Math.abs(Math.cos((p.flap || 0) * ((p.glide || 0) > .5 ? 0 : 1)))) * Math.min(1, fly * 1.6);
      [1, -1].forEach(function (s) { cx.save(); cx.translate(.03, s * .07); cx.scale(1, s); openWing(cx, span, male); cx.restore(); });
    }
    var body = cx.createRadialGradient(.04, -.07, .02, -.02, 0, .34);
    body.addColorStop(0, css(male ? [190, 140, 92] : [192, 164, 122])); body.addColorStop(.6, css(male ? [148, 102, 64] : [156, 128, 92])); body.addColorStop(1, css([98, 70, 48]));
    ell(cx, -.02, 0, .27, .205 * fluff, 0, body);
    glow(cx, -.02, -.07, .15, [255, 236, 200], .3);
    cx.strokeStyle = 'rgba(44,30,20,.7)'; cx.lineWidth = .02; cx.lineCap = 'round'; cx.beginPath();
    [[.1, -.045], [.1, .045], [.02, -.08], [.02, .08], [.0, 0], [-.09, -.04], [-.09, .04], [-.17, 0]].forEach(function (q) { cx.moveTo(q[0], q[1]); cx.lineTo(q[0] - .075, q[1] * 1.08); });
    cx.stroke();
    if (fly <= .2) [-1, 1].forEach(function (s) {
      cx.save(); cx.scale(1, s * fluff * 1.12);
      var w = cx.createLinearGradient(.14, .1, -.36, .1);
      w.addColorStop(0, css(male ? [150, 82, 40] : [146, 110, 74])); w.addColorStop(.6, css([118, 84, 54])); w.addColorStop(1, css([60, 46, 36]));
      cx.fillStyle = w; cx.beginPath(); cx.moveTo(.13, .12); cx.bezierCurveTo(.06, .215, -.16, .2, -.38, .025); cx.bezierCurveTo(-.2, .055, -.02, .075, .13, .12); cx.fill();
      cx.strokeStyle = 'rgba(244,236,216,.9)'; cx.lineWidth = .024; cx.beginPath(); cx.moveTo(.035, .098); cx.quadraticCurveTo(.0, .14, .005, .176); cx.stroke();
      cx.strokeStyle = 'rgba(232,214,180,.6)'; cx.lineWidth = .013; cx.beginPath(); cx.moveTo(-.09, .09); cx.quadraticCurveTo(-.13, .12, -.12, .152); cx.moveTo(-.04, .115); cx.lineTo(-.27, .083); cx.stroke();
      cx.restore();
    });
    var peck = p.peck || 0, turn = v.head * (1 - fly) + (p.cock || 0) * .5 + (p.preen || 0) * 2.1;
    cx.translate(.15, 0); cx.rotate(turn); cx.translate(.1 + peck * .09, 0);
    shadow(cx, -.02, .03, .15, .13, .3);
    var bill = css([46, 40, 36]);
    cx.fillStyle = bill; cx.beginPath();
    if ((p.sing || 0) > .3) { cx.moveTo(.09, -.045); cx.lineTo(.2, -.03); cx.lineTo(.1, -.008); cx.moveTo(.09, .045); cx.lineTo(.2, .03); cx.lineTo(.1, .008); }
    else { cx.moveTo(.09, -.042); cx.quadraticCurveTo(.17, -.022, .205, 0); cx.quadraticCurveTo(.17, .022, .09, .042); }
    cx.fill();
    ell(cx, 0, 0, .128, .118, 0, css(male ? [132, 78, 42] : [146, 120, 86]));
    if (male) ell(cx, -.005, 0, .112, .064, 0, css([138, 138, 136]));
    else [-1, 1].forEach(function (s) { cx.strokeStyle = 'rgba(232,214,176,.85)'; cx.lineWidth = .02; cx.beginPath(); cx.moveTo(.06, s * .06); cx.quadraticCurveTo(-.02, s * .085, -.1, s * .06); cx.stroke(); });
    [-1, 1].forEach(function (s) {
      ell(cx, .0, s * .1, .058, .026, s * -.2, css([234, 228, 214], .92));
      ell(cx, .055, s * .083, .024, .022, 0, css([22, 16, 14]));
      ell(cx, .062, s * .076, .007, .007, 0, 'rgba(255,255,255,.9)');
    });
    glow(cx, -.03, -.05, .09, [255, 250, 235], .28);
    cx.restore();
  }

  if (g.SceneCat) g.SceneCat.draw = cat;
  if (g.SceneBirds) {
    var side = g.SceneBirds.draw;
    g.SceneBirds.draw = function (cx, b, now) { return b.sp === 'sparrow' ? sparrow(cx, b, now) : side(cx, b, now); };
  }
})(this);
