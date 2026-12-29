const assert = require('assert');
const C = require('../assets/clock.js');

let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;

assert.deepStrictEqual(C.sky(720).mul, [255, 255, 255]);
assert.ok(C.sky(60).night && C.sky(60).day === 0);
assert.strictEqual(C.sky(1440 + 720).label, 'Day');
for (let m = 0; m < 1440; m++) assert.ok(Math.abs(C.sky(m).day - C.sky(m + 1).day) < .05, 'sky jumps at ' + m);
assert.strictEqual(C.activity(120), 0);
assert.ok(C.activity(420) > 40 && C.activity(780) > 0);
assert.ok(C.BIRDS.some(b => b.id === C.pick(420, rnd)));

const day = new Date(2026, 11, 26).getTime(), h = 36e5;
const v = C.away(day + 5 * h, day + 12 * h, rnd);
assert.ok(v.length > 20 && v.length <= 60, 'away count ' + v.length);
assert.ok(v.every((e, i) => e[1] >= day + 5 * h && e[1] <= day + 12 * h && (!i || v[i - 1][1] <= e[1])));
assert.ok(v.every(e => C.activity(C.minute(new Date(e[1]))) > 0), 'no visits in the dark');
assert.strictEqual(C.away(day - 30 * h, day + h, rnd).length, 0, 'yesterday and tonight stay empty');

let log = C.merge(null, [['bulbul', day + 7 * h, 0]], day + 7 * h);
log = C.merge(log, [['myna', day + 8 * h, 0]], day + 8 * h);
assert.strictEqual(log.v.length, 2);
log = C.merge(log, [], day + 30 * h);
assert.strictEqual(log.v.length, 0);
assert.ok(log.seen.bulbul && log.seen.myna, 'first sightings survive midnight');
console.log('clock checks pass');

// Staged 3D asset integrity checks (Waves 1 through 4)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const DIR_3D = path.join(__dirname, '..', 'assets', '3d');
const manifest = JSON.parse(fs.readFileSync(path.join(DIR_3D, 'manifest.json'), 'utf8'));

function parseWebP(buf, label) {
  assert.strictEqual(buf.slice(0, 4).toString('ascii'), 'RIFF', label + ': missing RIFF');
  assert.strictEqual(buf.slice(8, 12).toString('ascii'), 'WEBP', label + ': missing WEBP');
  const fourcc = buf.slice(12, 16).toString('ascii');
  if (fourcc === 'VP8X') {
    const flags = buf[20];
    const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { w, h, alpha: Boolean(flags & 0x10) };
  }
  if (fourcc === 'VP8 ') {
    const w = buf.readUInt16LE(26) & 0x3fff;
    const h = buf.readUInt16LE(28) & 0x3fff;
    return { w, h, alpha: false };
  }
  if (fourcc === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    const w = (bits & 0x3fff) + 1;
    const h = ((bits >> 14) & 0x3fff) + 1;
    return { w, h, alpha: Boolean((bits >> 28) & 1) };
  }
  throw new Error(label + ': unknown WebP chunk ' + fourcc);
}

const BUDGETS_KB = {
  'tx-floor.webp': 120,
  'tx-stone.webp': 40,
  'tx-moss.webp': 40,
  'tx-grass.webp': 40,
  'tx-terracotta.webp': 40,
  'tx-bark.webp': 40,
  'tx-paper.webp': 30,
  'plants-atlas.webp': 150,
  'koi-atlas.webp': 150,
};

function checkWebP(file, expW, expH, needAlpha, maxKb) {
  const full = path.join(DIR_3D, file);
  assert.ok(fs.existsSync(full), 'missing ' + file);
  const buf = fs.readFileSync(full);
  const info = parseWebP(buf, file);
  assert.strictEqual(info.w, expW, file + ' width');
  assert.strictEqual(info.h, expH, file + ' height');
  if (needAlpha) assert.ok(info.alpha, file + ' must carry an alpha channel');
  const kb = buf.length / 1024;
  const limit = maxKb || BUDGETS_KB[file];
  if (limit) assert.ok(kb <= limit + 0.05, `${file} exceeds ${limit} KB (${kb.toFixed(1)} KB)`);
  return kb;
}

function checkRects(sprites, w, h, label) {
  const entries = Object.entries(sprites);
  assert.ok(entries.length > 0, label + ' has no sprites');
  for (const [name, r] of entries) {
    assert.ok(r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0, `${label}.${name} invalid rect`);
    assert.ok(r.x + r.w <= w && r.y + r.h <= h, `${label}.${name} out of bounds (${w}x${h})`);
    assert.ok(r.u0 >= 0 && r.u1 <= 1 && r.v0 >= 0 && r.v1 <= 1 && r.u0 < r.u1 && r.v0 < r.v1, `${label}.${name} invalid UVs`);
  }
}

for (const [id, t] of Object.entries(manifest.textures)) {
  checkWebP(t.file, t.width, t.height, false);
}

const plantsMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.plants.meta), 'utf8'));
checkWebP(manifest.atlases.plants.image, plantsMeta.width, plantsMeta.height, true);
checkRects(plantsMeta.sprites, plantsMeta.width, plantsMeta.height, 'plants');

const koiMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.koi.meta), 'utf8'));
checkWebP(manifest.atlases.koi.image, koiMeta.width, koiMeta.height, false);
checkRects(koiMeta.sprites, koiMeta.width, koiMeta.height, 'koi');
assert.strictEqual(Object.keys(koiMeta.sprites).length, 8, 'expected 8 koi skins');

const birdsMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.birds.meta), 'utf8'));
const birdEntries = Object.entries(birdsMeta.species);
assert.strictEqual(birdEntries.length, 24, 'expected 24 bird species across Waves 1-4');
const validRegions = new Set(['india', 'us', 'uk']);
for (const [sp, spec] of birdEntries) {
  checkWebP(spec.file, birdsMeta.atlasSize, birdsMeta.atlasSize, true, 30);
  checkRects(spec.parts, birdsMeta.atlasSize, birdsMeta.atlasSize, 'bird.' + sp);
  assert.ok(validRegions.has(spec.region), `bird.${sp} invalid region: ${spec.region}`);
  assert.ok(spec.wave && spec.sex && spec.season, `bird.${sp} missing wave/sex/season metadata`);
}

const catMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.cat.meta), 'utf8'));
const catFurKb = checkWebP(catMeta.fur.file, catMeta.fur.width, catMeta.fur.height, false);
const catFacesKb = checkWebP(catMeta.faces.file, catMeta.faces.width, catMeta.faces.height, true);
assert.ok(catFurKb + catFacesKb <= 60.05, `cat pair exceeds 60 KB (${(catFurKb + catFacesKb).toFixed(1)} KB)`);
checkRects(catMeta.faces.sprites, catMeta.faces.width, catMeta.faces.height, 'cat.faces');

const seasonsMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.seasons.meta), 'utf8'));
const seasonEntries = Object.entries(seasonsMeta.seasons);
assert.strictEqual(seasonEntries.length, 6, 'expected 6 seasonal prop atlases');
for (const [season, spec] of seasonEntries) {
  checkWebP(spec.file, spec.width, spec.height, true, 45);
  checkRects(spec.sprites, spec.width, spec.height, 'season.' + season);
}

// Verify every file referenced by manifest.packs exists
const packUnion = new Set();
for (const [packName, files] of Object.entries(manifest.packs || {})) {
  assert.ok(files.length > 0, `empty pack ${packName}`);
  for (const f of files) {
    assert.ok(fs.existsSync(path.join(DIR_3D, f)), `pack.${packName} missing ${f}`);
    packUnion.add(f);
  }
}
assert.strictEqual(packUnion.size, 41, 'expected 41 unique WebPs across all packs');

const bundlerAll = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'build-3d-data-uris.mjs'), '--check'], { encoding: 'utf8' });
assert.ok(bundlerAll.includes('41 WebPs') && bundlerAll.includes('5 JSON atlases'), 'unexpected full bundler output: ' + bundlerAll);

const bundlerW1 = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'build-3d-data-uris.mjs'), '--pack=wave1', '--check'], { encoding: 'utf8' });
assert.ok(bundlerW1.includes('17 WebPs') && bundlerW1.includes('5 JSON atlases'), 'unexpected wave1 bundler output: ' + bundlerW1);

console.log('3D Waves 1-4 asset checks pass (41 WebPs, 5 atlases, full + wave1 data-URI bundler OK)');
