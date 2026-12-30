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

  // Asymmetric diaphragmatic breathing: smooth inhale, slower exhale, brief calm pause
  function breath(t) {
    var u = ((t % 1) + 1) % 1;
    if (u < .38) return Math.sin(u / .38 * Math.PI * .5);
    if (u < .9) return Math.cos((u - .38) / .52 * Math.PI * .5);
    return 0;
  }

  // Tail swishes, ears flick, the head follows what it watches and the chest rises.
  function posed(c, now, purr) {
    var t = (now || 0) / 1000, asleep = c.mode === 'sleep', flick = c.flick || 0, back = purr * .12;
    return {
      tail: [0, c.mode === 'awake' ? .17 : asleep ? .045 : .09, (c.tail || 0) * 1.4],
      earL: (flick > 0 ? -flick * .6 : 0) - back, earR: (flick < 0 ? -flick * .6 : 0) + back,
      head: [(c.yaw || 0) * .06 + purr * Math.sin(t * 7) * .025, (c.yaw || 0) * 7, asleep ? Math.sin(t * 1.7) * 1.2 : (c.pitch || 0) * 5],
      chest: Math.sin(t * (asleep ? 1.7 : 2.4)) * (asleep ? .045 : .024)
    };
  }

  // c: x, y (where the loaf meets the stone), s (loaf length), f (facing), and the eased pose.
  function drawSprite(cx, c, now, night, diyaGlow) {
    var pose = c.pet > .35 ? 'happy' : c.dab > .15 ? 'dab' : (c.mode === 'awake' || c.eyes > .55) ? 'curious' : 'sleep';
    // A pose change squashes through the swap; stills swap at once.
    var live = (now || 0) - (c.drawn || 0) < 100;
    c.drawn = now || 0;
    if (c.shown !== pose) { c.was = live ? c.shown : null; c.shown = pose; c.since = now || 0; }
    var turn = c.was ? Math.min(1, ((now || 0) - c.since) / 220) : 1, squash = turn < 1 ? Math.sin(turn * Math.PI) * .1 : 0;
    if (turn < .5) pose = c.was;
    var img = g.SceneSprites && g.SceneSprites.cat(pose);
    if (!img) return null;
    var s = c.s, f = c.f || -1, pet = Math.max(0, c.pet || 0);
    var br = 1 + Math.sin((now || 0) / (c.mode === 'sleep' ? 1400 : 900)) * (c.mode === 'sleep' ? .018 : .012);
    var purr = pet > 0 ? Math.sin(Math.min(1, pet / 2.4) * Math.PI) : 0;
    var h = s * (pose === 'sleep' ? 1.05 : pose === 'dab' ? 1.12 : 1.28) * (1 + purr * .04);
    var w = h * (img.naturalWidth / Math.max(1, img.naturalHeight));
    var style = g.SceneArt && g.SceneArt.style || 'plate';
    cx.save();
    cx.translate(c.x, c.y);
    cx.filter = 'none';
    var rig = g.SceneRig, name = 'cat-' + pose;
    rig.cast(cx, img, name, w, h, f < 0, night > .45 ? .14 : .3);
    cx.save(); cx.scale(1, .2);
    var sh = cx.createRadialGradient(0, 0, 0, 0, 0, s * .46);
    sh.addColorStop(0, 'rgba(6,18,20,.5)'); sh.addColorStop(.5, 'rgba(6,18,20,.3)'); sh.addColorStop(1, 'rgba(6,18,20,0)');
    cx.fillStyle = sh; cx.beginPath(); cx.arc(0, 0, s * .46, 0, TAU); cx.fill();
    cx.restore();
    var lean = pose === 'dab' ? Math.sin(Math.max(0, Math.min(1, (1.6 - (c.dab || 0)) / 1.6)) * Math.PI) * .09 : 0;
    cx.scale(f * (1 / Math.sqrt(br)) * (1 + squash * .6), br * (1 - squash));
    cx.rotate(lean);
    if (night > .45 && diyaGlow > 0) {
      cx.save(); cx.globalCompositeOperation = 'lighter';
      var rim = cx.createRadialGradient(-f * s * .2, -s * .35, s * .1, 0, -s * .2, s * .9);
      rim.addColorStop(0, 'rgba(255,168,72,' + (.16 * diyaGlow).toFixed(3) + ')');
      rim.addColorStop(1, 'rgba(255,168,72,0)');
      cx.fillStyle = rim; cx.fillRect(-s, -s * 1.4, s * 2, s * 1.6);
      cx.restore();
    }
    rig.draw(cx, img, name, -w * .5, -h * .92, w, h, { hold: c.hold || (c.hold = {}), now: now, flip: f < 0, pose: posed(c, now, purr), blink: Math.max(c.blink || 0, c.pet > 0 ? 0 : (.9 - (c.eyes == null ? 1 : c.eyes)) * .7) });
    cx.restore();
    return [c.x + f * s * .12, c.y - h * .72];
  }

  function draw(cx, c, now, night, diyaGlow) {
    var painted = drawSprite(cx, c, now, night, diyaGlow);
    if (painted) return painted;
    var s = c.s, f = c.f, d = c.down || 0, pet = Math.max(0, c.pet || 0);
    var brWave = breath((now || 0) / (3600 + d * 1400));
    var br = 1 + brWave * .022 * (1 + d * .65);
    var purr = pet > 0 ? Math.sin(Math.min(1, pet / 2.6) * Math.PI) : 0;
    var sy = br * (1 + purr * .055), sx = 1 / Math.sqrt(Math.max(.85, Math.min(1.2, sy)));
    var vib = purr > .1 ? Math.sin((now || 0) / 28) * .004 * purr : 0;
    var y = c.yaw || 0, p = c.pitch || 0, lx = -f * .5;
    var style = g.SceneArt && g.SceneArt.style || 'plate';

    cx.save(); cx.translate(c.x + vib * s, c.y);
    cx.filter = 'none';

    // Dual-layer contact shadow + ambient occlusion directly under the cat's loaf
    cx.save(); cx.scale(f * s, s);
    var sg1 = cx.createRadialGradient(.02, .05, .04, .02, .05, .66);
    sg1.addColorStop(0, 'rgba(18,22,16,.34)'); sg1.addColorStop(.55, 'rgba(18,22,16,.16)'); sg1.addColorStop(1, 'rgba(18,22,16,0)');
    cx.save(); cx.scale(1, .24); cx.fillStyle = sg1; cx.beginPath(); cx.arc(.02, .18, .66, 0, TAU); cx.fill(); cx.restore();
    var sg2 = cx.createRadialGradient(0, .02, 0, 0, .02, .48);
    sg2.addColorStop(0, 'rgba(12,14,10,.46)'); sg2.addColorStop(1, 'rgba(12,14,10,0)');
    cx.save(); cx.scale(1, .18); cx.fillStyle = sg2; cx.beginPath(); cx.arc(0, .1, .48, 0, TAU); cx.fill(); cx.restore();
    cx.restore();

    cx.scale(f * s * sx, s * sy); cx.lineJoin = cx.lineCap = 'round';

    var B = new Path2D();
    B.moveTo(-.48, 0); B.bezierCurveTo(-.57, -.06, -.53, -.4, -.25, -.45);
    B.bezierCurveTo(0, -.5, .2, -.48, .3, -.36); B.bezierCurveTo(.4, -.27, .45, -.1, .44, 0); B.quadraticCurveTo(0, .035, -.48, 0);
    paint(cx, B, lx, -.25, .7);
    cx.save(); cx.clip(B);
    soft(cx, .36, -.16, .12, .17, WH, .95, .5);
    cx.strokeStyle = css(DK, .5); cx.lineWidth = .034;
    for (var i = 0; i < 6; i++) { var x = -.38 + i * .12; cx.beginPath(); cx.moveTo(x + .02, -.52); cx.quadraticCurveTo(x - .05, -.38, x - .02 + (i % 2) * .02, -.22); cx.stroke(); }
    // Subtle base darkening where the loaf meets the warm stone
    var ao = cx.createLinearGradient(0, -.12, 0, .04);
    ao.addColorStop(0, 'rgba(40,22,10,0)'); ao.addColorStop(1, 'rgba(40,22,10,.28)');
    cx.fillStyle = ao; cx.fillRect(-.6, -.14, 1.2, .2);
    // Warm diya rim-light catching the ginger fur after dusk
    if (diyaGlow > .05) {
      soft(cx, .25, -.25, .42, .32, [255, 188, 102], .22 * diyaGlow, .15);
    }
    cx.restore();

    // The tail wraps the front of the loaf; its tip swishes smoothly with secondary phase lag.
    var tw = c.tail || 0;
    var tip = [.33 + Math.sin(tw) * .038, -.035 - Math.max(0, Math.sin(tw * .72 + .4)) * .065 - purr * .04];
    var mid = [.06 + Math.sin(tw - .6) * .015, .045 + Math.cos(tw * .6) * .008];
    var Tp = new Path2D(); Tp.moveTo(-.46, -.05); Tp.bezierCurveTo(-.5, .05, -.2, .075, mid[0], mid[1]); Tp.quadraticCurveTo(.25, .03, tip[0], tip[1]);
    cx.strokeStyle = css(DK); cx.lineWidth = .085; cx.stroke(Tp); cx.strokeStyle = css(FUR); cx.lineWidth = .07; cx.stroke(Tp);
    cx.strokeStyle = css(LT, .5); cx.lineWidth = .02; cx.save(); cx.translate(0, -.015); cx.stroke(Tp); cx.restore();
    cx.strokeStyle = css(DK, .7); cx.lineWidth = .02;
    [-.25, -.05, .14].forEach(function (u) { cx.beginPath(); cx.moveTo(u, .01); cx.lineTo(u + .015, .075); cx.stroke(); });
    cx.fillStyle = css(WH); [[.34, -.012], [.45, -.006]].forEach(function (q) { cx.beginPath(); cx.ellipse(q[0], q[1], .05, .026, 0, 0, TAU); cx.fill(); });

    // Head: drops onto the paws to sleep; lifts warmly when petted; turns to track birds.
    var hx = .38 + d * .05, hy = -.5 + d * .2 + p * .03 - purr * .035;
    cx.save(); cx.translate(hx, hy); cx.rotate(d * .15 + (c.tilt || 0) - purr * .08);
    ear(cx, -.12 + y * .02, -.12, -.15, -.33, -.02, -.18, c.flick || 0, lx);
    ear(cx, .06 + y * .02, -.17, .15, -.33, .16, -.1, (c.flick || 0) * -.35, lx);
    var Hd = new Path2D(); Hd.moveTo(-.2, -.02); Hd.bezierCurveTo(-.21, -.15, -.1, -.2, .01, -.2); Hd.bezierCurveTo(.13, -.2, .22, -.13, .21, -.02); Hd.bezierCurveTo(.21, .1, .1, .15, 0, .15); Hd.bezierCurveTo(-.11, .15, -.2, .09, -.2, -.02);
    paint(cx, Hd, lx, -.1, .3);
    cx.save(); cx.clip(Hd);
    var fx = y * .05, fy = p * .03;
    soft(cx, .02 + fx, .08 + fy, .11, .07, WH, .95, .5);
    cx.strokeStyle = css(DK, .55); cx.lineWidth = .022;
    [-.04, .02, .08].forEach(function (u, i) { cx.beginPath(); cx.moveTo(u + fx * .5, -.19); cx.lineTo(u + fx * .5 + (i - 1) * .01, -.11); cx.stroke(); });
    [[-.2, .0, -.13, .02], [-.2, .05, -.14, .05], [.21, 0, .15, .02], [.21, .05, .16, .05]].forEach(function (q) { cx.beginPath(); cx.moveTo(q[0], q[1]); cx.lineTo(q[2] + fx * .3, q[3]); cx.stroke(); });
    if (diyaGlow > .05) soft(cx, .08, .02, .22, .18, [255, 196, 110], .18 * diyaGlow, .1);
    cx.restore();
    var open = Math.max(0, Math.min(1, c.eyes == null ? 1 : c.eyes)) * (1 - (c.blink || 0));
    [-.065, .085].forEach(function (u) {
      var ex = u + fx, ey = -.03 + fy;
      if (purr > .35) {
        // Happy arched crescent eyes when petted (^_^)
        cx.strokeStyle = css(DK, .92); cx.lineWidth = .016; cx.beginPath();
        cx.moveTo(ex - .036, ey + .006); cx.quadraticCurveTo(ex, ey - .022, ex + .036, ey + .006); cx.stroke();
        return;
      }
      if (open < .12) { cx.strokeStyle = css(DK, .9); cx.lineWidth = .014; cx.beginPath(); cx.moveTo(ex - .035, ey); cx.quadraticCurveTo(ex, ey + .018, ex + .035, ey); cx.stroke(); return; }
      cx.save(); cx.beginPath(); cx.moveTo(ex - .04, ey); cx.quadraticCurveTo(ex, ey - .045 * open, ex + .04, ey); cx.quadraticCurveTo(ex, ey + .04 * open, ex - .04, ey); cx.closePath();
      cx.fillStyle = css(IR); cx.fill(); cx.clip();
      soft(cx, ex, ey + .01, .04, .03, [150, 150, 40], .6, .2);
      var pw = night ? .022 : .007 + (c.wide || 0) * .012;
      cx.fillStyle = css([20, 14, 10]); cx.beginPath(); cx.ellipse(ex + y * .01, ey, pw, .032, 0, 0, TAU); cx.fill();
      cx.fillStyle = css([255, 255, 255], .88); cx.beginPath(); cx.arc(ex - .012 * f, ey - .014, .0075, 0, TAU); cx.fill();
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
    return [c.x + f * hx * s * sx, c.y + hy * s * sy];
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
