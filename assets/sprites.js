// Illustrated garden characters. Sprites face right; callers flip with facing.
(function (g) {
  var S = g.SceneSprites = { ready: false, img: {} };
  var names = ['cat-sleep', 'cat-curious', 'cat-happy', 'cat-dab', 'bird-bulbul', 'bird-myna', 'bird-sparrow', 'bird-parakeet', 'bird-robin', 'bird-sunbird'];
  var left = names.length;
  // The bird art still has white backdrop between its legs.
  function clean(im) {
    try {
      var c = document.createElement('canvas'), W = c.width = c.naturalWidth = im.naturalWidth, H = c.height = c.naturalHeight = im.naturalHeight;
      var x = c.getContext('2d'); x.drawImage(im, 0, 0);
      var top = Math.floor(H * .78), box = x.getImageData(0, top, W, H - top), d = box.data, gone = [];
      var light = function (i, min) { return d[i] > min && d[i + 1] > min && d[i + 2] > min; };
      for (var i = 0; i < d.length; i += 4) if (d[i + 3] && light(i, 236)) gone.push(i);
      gone.forEach(function (i) { d[i + 3] = 0; });
      // And the pale fringe around it.
      gone.forEach(function (i) { [-8, -4, 4, 8, -W * 4, W * 4].forEach(function (s) { if (d[i + s + 3] && light(i + s, 190)) d[i + s + 3] = 0; }); });
      x.putImageData(box, 0, top);
      return c;
    } catch (e) { return im; }
  }
  names.forEach(function (n) {
    var im = new Image();
    im.decoding = 'async';
    im.onload = im.onerror = function () { S.img[n] = !im.naturalWidth ? null : n.slice(0, 4) === 'bird' ? clean(im) : im; if (--left <= 0) S.ready = true; };
    im.src = 'assets/sprites/' + n + '.webp';
  });
  S.bird = function (id) { return S.img['bird-' + id]; };
  S.cat = function (pose) { return S.img['cat-' + pose] || S.img['cat-sleep']; };
})(this);
