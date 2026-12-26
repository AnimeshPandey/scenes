(function () {
  var A = window.SceneArt = window.SceneArt || {}, cache = {};
  var TONE = ['#3b2f28', '#5a4a3e', '#7d6a58', '#a08d77', '#c9b9a0'], INK = '#2a2420', PAPER = '#f3ead8';
  function many(list) { var p = new Path2D(); list.forEach(function (d) { p.addPath(new Path2D(d)); }); return p; }
  function vivid(hex) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    return Math.max(r, g, b) - Math.min(r, g, b) > 80;
  }
  function luma(h) { var n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; }
  function prep(id) {
    if (cache[id]) return cache[id];
    var D = A[id];
    return (cache[id] = {
      D: D, sil: many(D.sil), lv: D.lv.map(many),
      cl: D.cl.map(function (l) { return { c: l[0], p: many(l[1]), v: vivid(l[0]) }; }),
      dark: D.cl.map(function (l) { return l[0]; }).sort(function (a, b) { return luma(a) - luma(b); })[0]
    });
  }
  function soft(g, p, c, px) {
    g.strokeStyle = c; g.globalAlpha = .22; g.lineWidth = 3 * px; g.stroke(p);
    g.globalAlpha = .4; g.lineWidth = 1.5 * px; g.stroke(p); g.globalAlpha = 1;
  }
  A.styles = ['plate', 'tone', 'ink'];
  var WASH = { hibiscus: 1 };
  var q = /[?&]style=(\w+)/.exec(location.search), st = q && q[1];
  try { st = st || localStorage.getItem('scenes:style'); } catch (e) {}
  A.style = A.styles.indexOf(st) >= 0 ? st : 'plate';
  A.tint = function (id, style) { var a = prep(id); return style === 'ink' ? INK : style === 'tone' ? (a.D.tone || TONE)[1] : a.dark; };
  A.has = function (id) { return !!(A[id] && A[id].sil); };
  A.draw = function (g, id, o) {
    var a = prep(id), s = o.h / a.D.h, px = 1 / (s * (o.dpr || 1));
    g.save(); g.translate(o.x, o.y); g.scale(o.flip ? -s : s, s); g.lineJoin = 'round';
    if (o.style === 'ink') {
      g.fillStyle = INK; g.fill(a.sil);
      g.save(); g.clip(a.sil);
      g.fillStyle = PAPER; g.fill(a.lv[0], 'evenodd');
      a.cl.forEach(function (l) { if (l.v || WASH[id]) { g.fillStyle = l.c; g.globalAlpha = l.v ? .9 : .45; g.fill(l.p, 'evenodd'); g.globalAlpha = 1; } });
      g.strokeStyle = INK; g.globalAlpha = .55; g.lineWidth = .9 * px; g.stroke(a.lv[1]); g.globalAlpha = 1;
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 1.3 * px; g.stroke(a.sil);
    } else if (o.style === 'tone') {
      var T = a.D.tone || TONE; g.fillStyle = T[0]; g.fill(a.sil);
      g.save(); g.clip(a.sil);
      a.lv.forEach(function (p, i) { g.fillStyle = T[i + 1]; g.fill(p, 'evenodd'); soft(g, p, T[i + 1], px); });
      a.cl.forEach(function (l) { if (l.v) { g.fillStyle = l.c; g.globalAlpha = .85; g.fill(l.p, 'evenodd'); g.globalAlpha = 1; } });
      g.restore();
    } else {
      g.fillStyle = a.D.base; g.fill(a.sil);
      g.save(); g.clip(a.sil);
      a.cl.forEach(function (l) { g.fillStyle = l.c; g.fill(l.p, 'evenodd'); soft(g, l.p, l.c, px); });
      g.restore();
      g.strokeStyle = 'rgba(30,22,18,.35)'; g.lineWidth = 1 * px; g.stroke(a.sil);
    }
    g.restore();
  };
})();
