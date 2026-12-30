(function (g) {
  var BIRDS = [
    { id: 'bulbul', name: 'Red-vented bulbul', hi: 'बुलबुल', latin: 'Pycnonotus cafer' },
    { id: 'myna', name: 'Common myna', hi: 'मैना', latin: 'Acridotheres tristis' },
    { id: 'sparrow', name: 'House sparrow', hi: 'गौरैया', latin: 'Passer domesticus' },
    { id: 'parakeet', name: 'Rose-ringed parakeet', hi: 'तोता', latin: 'Psittacula krameri' },
    { id: 'robin', name: 'Oriental magpie-robin', hi: 'दहियर', latin: 'Copsychus saularis' },
    { id: 'sunbird', name: 'Purple sunbird', hi: 'शकरखोरा', latin: 'Cinnyris asiaticus' }
  ];

  // Minute of day → multiply grade, screen glow, glow centre, daylight.
  var SKY = [
    [0, [94, 112, 160], [127, 150, 214], .3, .85, .06, 0],
    [300, [94, 112, 160], [127, 150, 214], .3, .85, .06, 0],
    [345, [134, 130, 168], [240, 160, 128], .22, .06, .1, .2],
    [390, [242, 201, 176], [255, 197, 138], .45, .05, .05, .6],
    [450, [251, 230, 210], [255, 217, 160], .25, .08, .05, .85],
    [540, [255, 255, 255], [255, 240, 210], 0, .1, .05, 1],
    [960, [255, 255, 255], [255, 240, 210], 0, .9, .05, 1],
    [1035, [253, 227, 194], [255, 192, 112], .3, .95, .1, .9],
    [1080, [240, 180, 140], [255, 154, 96], .4, .95, .15, .6],
    [1125, [168, 128, 154], [255, 138, 106], .2, .95, .2, .3],
    [1170, [108, 118, 166], [127, 150, 214], .2, .85, .06, .05],
    [1260, [94, 112, 160], [127, 150, 214], .3, .85, .06, 0],
    [1440, [94, 112, 160], [127, 150, 214], .3, .85, .06, 0]
  ];

  function lerp(a, b, k) { return a + (b - a) * k; }
  function band(m, a, b, c, d) { return m <= a || m >= d ? 0 : m < b ? (m - a) / (b - a) : m <= c ? 1 : (d - m) / (d - c); }

  function sky(m) {
    m = ((m % 1440) + 1440) % 1440;
    var i = 1; while (SKY[i][0] < m) i++;
    var a = SKY[i - 1], b = SKY[i], k = (m - a[0]) / (b[0] - a[0] || 1);
    var c = function (j) { return a[j].map(function (v, n) { return Math.round(lerp(v, b[j][n], k)); }); };
    return {
      mul: c(1), glow: c(2), ga: lerp(a[3], b[3], k), gx: lerp(a[4], b[4], k), gy: lerp(a[5], b[5], k), day: lerp(a[6], b[6], k),
      mist: band(m, 330, 380, 450, 520),
      flies: band(m, 1140, 1200, 1320, 1410) * .9 + .1 * (m > 1140 || m < 300 ? 1 : 0),
      diya: band(m, 1090, 1130, 1320, 1360),
      night: m >= 1185 || m < 330,
      label: m < 330 || m >= 1185 ? 'Night' : m < 450 ? 'Dawn' : m < 1035 ? 'Day' : 'Dusk'
    };
  }

  // Expected arrivals an hour across all birds.
  function activity(m) {
    m = ((m % 1440) + 1440) % 1440;
    return 60 * band(m, 330, 370, 540, 600) + 22 * band(m, 540, 600, 900, 960) + 40 * band(m, 900, 960, 1080, 1150);
  }

  // Each bird's share through the day: [dawn, morning, midday, afternoon, dusk].
  var SHARE = { bulbul: [1, 1, 1, 1, 1], myna: [.6, 1, .9, 1, .7], sparrow: [.8, 1, .5, 1, .6], parakeet: [.8, .8, .3, .7, 1], robin: [1.5, .5, .4, .6, .9], sunbird: [.3, .9, .9, .8, .3] };
  function weights(m) {
    var p = m < 450 ? 0 : m < 690 ? 1 : m < 900 ? 2 : m < 1035 ? 3 : 4;
    return BIRDS.map(function (b) { return SHARE[b.id][p]; });
  }
  function pick(m, rnd) {
    var w = weights(m), t = w.reduce(function (s, v) { return s + v; }, 0) * rnd(), i = 0;
    while (i < w.length - 1 && (t -= w[i]) > 0) i++;
    return BIRDS[i].id;
  }

  function minute(d) { return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; }
  function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  // Visits while the page was away, in five-minute steps; today only.
  function away(t0, t1, rnd) {
    var out = [], d = new Date(t1), s = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), t;
    for (t = Math.max(t0, s); t < t1 && out.length < 60; t += 3e5) {
      var m = minute(new Date(t + 15e4)), n = 0, L = Math.exp(-activity(m) / 12), p = rnd();
      while (p > L) { n++; p *= rnd(); }
      while (n-- > 0) { var at = t + rnd() * Math.min(3e5, t1 - t); out.push([pick(minute(new Date(at)), rnd), Math.round(at), 1]); }
    }
    return out.sort(function (a, b) { return a[1] - b[1]; }).slice(-60);
  }

  // The visit log: today's visits plus the first day each bird was ever seen.
  function merge(log, v, now) {
    var k = dayKey(new Date(now));
    if (!log || log.day !== k) log = { day: k, v: [], seen: (log && log.seen) || {} };
    v.forEach(function (e) { log.v.push(e); if (!log.seen[e[0]]) log.seen[e[0]] = e[1]; });
    if (log.v.length > 300) log.v = log.v.slice(-300);
    return log;
  }

  var api = { BIRDS: BIRDS, sky: sky, activity: activity, weights: weights, pick: pick, away: away, merge: merge, minute: minute, dayKey: dayKey };
  if (typeof module === 'object') module.exports = api; else g.SceneClock = api;
})(this);
