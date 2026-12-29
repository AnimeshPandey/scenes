// Illustrated garden characters. Sprites face right; callers flip with facing.
(function (g) {
  var S = g.SceneSprites = { ready: false, img: {} };
  var names = ['cat-sleep', 'cat-curious', 'cat-happy', 'cat-dab', 'bird-bulbul', 'bird-myna', 'bird-sparrow', 'bird-parakeet', 'bird-robin', 'bird-sunbird'];
  var left = names.length;
  names.forEach(function (n) {
    var im = new Image();
    im.decoding = 'async';
    im.onload = im.onerror = function () { S.img[n] = im.naturalWidth ? im : null; if (--left <= 0) S.ready = true; };
    im.src = 'assets/sprites/' + n + '.webp';
  });
  S.bird = function (id) { return S.img['bird-' + id]; };
  S.cat = function (pose) { return S.img['cat-' + pose] || S.img['cat-sleep']; };
})(this);
