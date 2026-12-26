// The resident cat: a ginger tabby in a loaf, seen three-quarters from the front.
(function (g) {
  var TAU = Math.PI * 2;
  function css(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
  var FUR = [214, 132, 62], LT = [244, 196, 138], DK = [158, 82, 34], WH = [248, 240, 228], PINK = [226, 140, 140], IR = [204, 176, 70];

  function soft(cx, x, y, rx, ry, col, al, hard) {
    cx.save(); cx.translate(x, y); cx.scale(1, ry / rx);
    var gr = cx.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, css(col, al)); gr.addColorStop(hard, css(col, al)); gr.addColorStop(1, css(col, 0));
    cx.fillStyle = gr; cx.beginPath(); cx.arc(0, 0, rx, 0, TAU); cx.fill(); cx.restore();
  }

  // c: x, y (where the loaf meets the ground), s (loaf length), f (facing), and the eased pose.
  function art(cx, c, now) {
    var A = g.SceneArt, D = A.cat, h = c.s * .95 * D.h / D.w, k = h / D.h, br = 1 + Math.sin(now / 900) * .012 * (1 + (c.down || 0)), fl = (D.face || 1) !== c.f;
    var sg = cx.createRadialGradient(0, 0, 0, 0, 0, c.s * .6); sg.addColorStop(0, 'rgba(20,22,16,.34)'); sg.addColorStop(1, 'rgba(20,22,16,0)');
    cx.save(); cx.translate(c.x, c.y); cx.scale(1, .22); cx.fillStyle = sg; cx.beginPath(); cx.arc(0, 0, c.s * .6, 0, TAU); cx.fill(); cx.restore();
    cx.save(); cx.translate(c.x, c.y); cx.scale(1, br);
    A.draw(cx, 'cat', { x: 0, y: 0, h: h, flip: fl, style: A.style, dpr: g.devicePixelRatio || 1 });
    cx.restore();
    var hd = D.head || [0, -D.h * .6];
    return [c.x + (fl ? -1 : 1) * hd[0] * k, c.y + hd[1] * k * br];
  }

  function draw(cx, c, now, night) {
    if (g.SceneArt && g.SceneArt.has('cat')) return art(cx, c, now);
    var s = c.s, f = c.f, d = c.down || 0, br = 1 + Math.sin(now / 900) * .012 * (1 + d), y = c.yaw || 0, p = c.pitch || 0, lx = -f * .5;
    cx.save(); cx.translate(c.x, c.y); cx.scale(f * s, s * br); cx.lineJoin = cx.lineCap = 'round';
    var sg = cx.createRadialGradient(0, 0, 0, 0, 0, .62); sg.addColorStop(0, 'rgba(20,22,16,.34)'); sg.addColorStop(1, 'rgba(20,22,16,0)');
    cx.save(); cx.scale(1, .22); cx.fillStyle = sg; cx.beginPath(); cx.arc(.04, .05, .62, 0, TAU); cx.fill(); cx.restore();

    var B = new Path2D();
    B.moveTo(-.48, 0); B.bezierCurveTo(-.57, -.06, -.53, -.4, -.25, -.45);
    B.bezierCurveTo(0, -.5, .2, -.48, .3, -.36); B.bezierCurveTo(.4, -.27, .45, -.1, .44, 0); B.quadraticCurveTo(0, .035, -.48, 0);
    paint(cx, B, lx, -.25, .7);
    cx.save(); cx.clip(B);
    soft(cx, .36, -.16, .12, .17, WH, .95, .5);
    cx.strokeStyle = css(DK, .5); cx.lineWidth = .034;
    for (var i = 0; i < 6; i++) { var x = -.38 + i * .12; cx.beginPath(); cx.moveTo(x + .02, -.52); cx.quadraticCurveTo(x - .05, -.38, x - .02 + (i % 2) * .02, -.22); cx.stroke(); }
    cx.restore();

    // The tail wraps the front of the loaf; its tip twitches.
    var tw = c.tail || 0, tip = [.33 + Math.sin(tw) * .03, -.03 - Math.max(0, Math.sin(tw * .7)) * .05];
    var Tp = new Path2D(); Tp.moveTo(-.46, -.05); Tp.bezierCurveTo(-.5, .05, -.2, .07, .06, .045); Tp.quadraticCurveTo(.25, .03, tip[0], tip[1]);
    cx.strokeStyle = css(DK); cx.lineWidth = .085; cx.stroke(Tp); cx.strokeStyle = css(FUR); cx.lineWidth = .07; cx.stroke(Tp);
    cx.strokeStyle = css(LT, .5); cx.lineWidth = .02; cx.save(); cx.translate(0, -.015); cx.stroke(Tp); cx.restore();
    cx.strokeStyle = css(DK, .7); cx.lineWidth = .02;
    [-.25, -.05, .14].forEach(function (u) { cx.beginPath(); cx.moveTo(u, .01); cx.lineTo(u + .015, .075); cx.stroke(); });
    cx.fillStyle = css(WH); [[.34, -.012], [.45, -.006]].forEach(function (q) { cx.beginPath(); cx.ellipse(q[0], q[1], .05, .026, 0, 0, TAU); cx.fill(); });

    // Head: drops onto the paws to sleep; the face turns to look.
    var hx = .38 + d * .05, hy = -.5 + d * .2 + p * .03;
    cx.save(); cx.translate(hx, hy); cx.rotate(d * .15 + (c.tilt || 0));
    ear(cx, -.12 + y * .02, -.12, -.15, -.33, -.02, -.18, c.flick || 0, lx);
    ear(cx, .06 + y * .02, -.17, .15, -.33, .16, -.1, 0, lx);
    var Hd = new Path2D(); Hd.moveTo(-.2, -.02); Hd.bezierCurveTo(-.21, -.15, -.1, -.2, .01, -.2); Hd.bezierCurveTo(.13, -.2, .22, -.13, .21, -.02); Hd.bezierCurveTo(.21, .1, .1, .15, 0, .15); Hd.bezierCurveTo(-.11, .15, -.2, .09, -.2, -.02);
    paint(cx, Hd, lx, -.1, .3);
    cx.save(); cx.clip(Hd);
    var fx = y * .05, fy = p * .03;
    soft(cx, .02 + fx, .08 + fy, .11, .07, WH, .95, .5);
    cx.strokeStyle = css(DK, .55); cx.lineWidth = .022;
    [-.04, .02, .08].forEach(function (u, i) { cx.beginPath(); cx.moveTo(u + fx * .5, -.19); cx.lineTo(u + fx * .5 + (i - 1) * .01, -.11); cx.stroke(); });
    [[-.2, .0, -.13, .02], [-.2, .05, -.14, .05], [.21, 0, .15, .02], [.21, .05, .16, .05]].forEach(function (q) { cx.beginPath(); cx.moveTo(q[0], q[1]); cx.lineTo(q[2] + fx * .3, q[3]); cx.stroke(); });
    cx.restore();
    var open = Math.max(0, Math.min(1, c.eyes == null ? 1 : c.eyes)) * (1 - (c.blink || 0));
    [-.065, .085].forEach(function (u) {
      var ex = u + fx, ey = -.03 + fy;
      if (open < .12) { cx.strokeStyle = css(DK, .9); cx.lineWidth = .014; cx.beginPath(); cx.moveTo(ex - .035, ey); cx.quadraticCurveTo(ex, ey + .018, ex + .035, ey); cx.stroke(); return; }
      cx.save(); cx.beginPath(); cx.moveTo(ex - .04, ey); cx.quadraticCurveTo(ex, ey - .045 * open, ex + .04, ey); cx.quadraticCurveTo(ex, ey + .04 * open, ex - .04, ey); cx.closePath();
      cx.fillStyle = css(IR); cx.fill(); cx.clip();
      soft(cx, ex, ey + .01, .04, .03, [150, 150, 40], .6, .2);
      var pw = night ? .022 : .007 + (c.wide || 0) * .012;
      cx.fillStyle = css([20, 14, 10]); cx.beginPath(); cx.ellipse(ex + y * .01, ey, pw, .032, 0, 0, TAU); cx.fill();
      cx.fillStyle = css([255, 255, 255], .85); cx.beginPath(); cx.arc(ex - .012 * f, ey - .014, .007, 0, TAU); cx.fill();
      cx.restore();
      cx.strokeStyle = css(DK); cx.lineWidth = .01; cx.beginPath(); cx.moveTo(ex - .04, ey); cx.quadraticCurveTo(ex, ey - .045 * open, ex + .04, ey); cx.stroke();
    });
    var nx = .01 + fx * 1.2, ny = .055 + fy;
    cx.fillStyle = css(PINK); cx.beginPath(); cx.moveTo(nx - .02, ny - .01); cx.lineTo(nx + .02, ny - .01); cx.lineTo(nx, ny + .012); cx.closePath(); cx.fill();
    cx.strokeStyle = css(DK, .7); cx.lineWidth = .009; cx.beginPath(); cx.moveTo(nx, ny + .012); cx.lineTo(nx, ny + .03); cx.quadraticCurveTo(nx - .02, ny + .045, nx - .035, ny + .035); cx.moveTo(nx, ny + .03); cx.quadraticCurveTo(nx + .02, ny + .045, nx + .035, ny + .035); cx.stroke();
    cx.strokeStyle = css(WH, .65); cx.lineWidth = .005; cx.beginPath();
    [-1, 1].forEach(function (sd) { for (var k = 0; k < 3; k++) { cx.moveTo(nx + sd * .05, ny + .02 + k * .012); cx.quadraticCurveTo(nx + sd * .14, ny + k * .02, nx + sd * .24, ny - .01 + k * .035); } });
    cx.stroke();
    cx.restore();
    cx.restore();
    return [c.x + f * hx * s, c.y + hy * s * br];
  }

  function ear(cx, ax, ay, tx, ty, bx, by, flick, lx) {
    cx.save(); cx.translate((ax + bx) / 2, (ay + by) / 2); cx.rotate(flick); cx.translate(-(ax + bx) / 2, -(ay + by) / 2);
    var E = new Path2D(); E.moveTo(ax, ay); E.quadraticCurveTo(tx - .02, ty + .06, tx, ty); E.quadraticCurveTo(tx + .03, ty + .07, bx, by); E.closePath();
    paint(cx, E, lx, -.2, .15);
    var I = new Path2D(); I.moveTo(ax + (bx - ax) * .25, ay + (by - ay) * .25 - .005); I.quadraticCurveTo(tx, ty + .07, tx + (bx - tx) * .1, ty + .05); I.quadraticCurveTo(tx + .01, ty + .1, ax + (bx - ax) * .75, ay + (by - ay) * .75 - .01); I.closePath();
    cx.fillStyle = css(PINK, .75); cx.fill(I);
    cx.restore();
  }

  function paint(cx, P, lx, cy, r) {
    cx.fillStyle = css(FUR); cx.fill(P);
    cx.save(); cx.clip(P);
    var gr = cx.createRadialGradient(lx * .4, cy - .1, .01, 0, cy + .1, r);
    gr.addColorStop(0, css(LT, .7)); gr.addColorStop(.5, css(LT, 0)); gr.addColorStop(1, css(DK, .55));
    cx.fillStyle = gr; cx.fillRect(-1, -1, 2, 1.2);
    cx.restore();
    cx.strokeStyle = css(DK, .35); cx.lineWidth = .008; cx.stroke(P);
  }

  g.SceneCat = { draw: draw };
})(this);
