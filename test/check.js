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

// Staged 3D asset integrity checks (Waves 1 through 9)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DIR_3D = path.join(ROOT, 'assets', '3d');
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
  'tx-river-bed.webp': 120,
  'tx-river-slate.webp': 40,
  'tx-lake-bed.webp': 120,
  'tx-granite.webp': 40,
  'tx-aurora-sky.webp': 110,
  'tx-reef-sand.webp': 120,
  'tx-soil-bed.webp': 40,
  'tx-theme-woodblock.webp': 35,
  'tx-theme-linen.webp': 35,
  'tx-theme-blueprint.webp': 35,
  'tx-theme-papercut.webp': 35,
  'plants-atlas.webp': 150,
  'koi-atlas.webp': 150,
  'fish-extra-atlas.webp': 150,
  'critters-atlas.webp': 45,
  'room-river-atlas.webp': 60,
  'room-mountain-atlas.webp': 60,
  'room-reef-atlas.webp': 180,
  'planting-atlas.webp': 150,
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

// 1. All 18 seamless textures
const texEntries = Object.entries(manifest.textures);
assert.strictEqual(texEntries.length, 18, 'expected 18 seamless textures');
for (const [id, t] of texEntries) {
  checkWebP(t.file, t.width, t.height, false);
}

// 2. Single-image atlases (plants, koi, fishExtra, critters, rooms, planting)
const singleAtlases = [
  ['plants', true, 50],
  ['koi', false, 8],
  ['fishExtra', false, 8],
  ['critters', true, 7],
  ['roomRiver', true, 12],
  ['roomMountain', true, 10],
  ['roomReef', true, 30],
  ['planting', true, 24],
];
for (const [key, needAlpha, minSprites] of singleAtlases) {
  const a = manifest.atlases[key];
  const meta = JSON.parse(fs.readFileSync(path.join(DIR_3D, a.meta), 'utf8'));
  checkWebP(a.image, meta.width, meta.height, needAlpha);
  checkRects(meta.sprites, meta.width, meta.height, key);
  assert.ok(Object.keys(meta.sprites).length >= minSprites, `${key} expected >=${minSprites} sprites`);
}

// 3. All 30 bird species across Waves 1-5a
const birdsMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.birds.meta), 'utf8'));
const birdEntries = Object.entries(birdsMeta.species);
assert.strictEqual(birdEntries.length, 30, 'expected 30 bird species across Waves 1-5a');
const validRegions = new Set(['india', 'us', 'uk', 'asia']);
for (const [sp, spec] of birdEntries) {
  checkWebP(spec.file, birdsMeta.atlasSize, birdsMeta.atlasSize, true, 30);
  checkRects(spec.parts, birdsMeta.atlasSize, birdsMeta.atlasSize, 'bird.' + sp);
  assert.ok(validRegions.has(spec.region), `bird.${sp} invalid region: ${spec.region}`);
  assert.ok(spec.wave && spec.sex && spec.season, `bird.${sp} missing metadata`);
}

// 4. Cat coats (Wave 1 ginger + 4 Wave 5c coats)
const catMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.cat.meta), 'utf8'));
const catFurKb = checkWebP(catMeta.fur.file, catMeta.fur.width, catMeta.fur.height, false);
const catFacesKb = checkWebP(catMeta.faces.file, catMeta.faces.width, catMeta.faces.height, true);
assert.ok(catFurKb + catFacesKb <= 60.05, `cat pair exceeds 60 KB (${(catFurKb + catFacesKb).toFixed(1)} KB)`);
checkRects(catMeta.faces.sprites, catMeta.faces.width, catMeta.faces.height, 'cat.faces');
assert.strictEqual(Object.keys(catMeta.coats).length, 5, 'expected 5 resident cat coats');
for (const [cid, cspec] of Object.entries(catMeta.coats)) {
  if (cid !== 'ginger-tabby') checkWebP(cspec.fur, 512, 512, false, 40);
}
checkWebP(catMeta.altFaces.file, catMeta.altFaces.width, catMeta.altFaces.height, true, 40);
checkRects(catMeta.altFaces.sprites, catMeta.altFaces.width, catMeta.altFaces.height, 'cat.altFaces');

// 5. All 6 seasonal prop atlases
const seasonsMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.seasons.meta), 'utf8'));
const seasonEntries = Object.entries(seasonsMeta.seasons);
assert.strictEqual(seasonEntries.length, 6, 'expected 6 seasonal prop atlases');
for (const [season, spec] of seasonEntries) {
  checkWebP(spec.file, spec.width, spec.height, true, 45);
  checkRects(spec.sprites, spec.width, spec.height, 'season.' + season);
}

// 6. Pack index completeness (69 unique WebPs across 14 packs)
const packUnion = new Set();
for (const [packName, files] of Object.entries(manifest.packs || {})) {
  assert.ok(files.length > 0, `empty pack ${packName}`);
  for (const f of files) {
    assert.ok(fs.existsSync(path.join(DIR_3D, f)), `pack.${packName} missing ${f}`);
    packUnion.add(f);
  }
}
assert.strictEqual(packUnion.size, 69, 'expected 69 unique WebPs across all packs');

// 7. Store art & raw archive presence
const storeManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'store-art', 'store-manifest.json'), 'utf8'));
assert.strictEqual(Object.keys(storeManifest.assets).length, 7, 'expected 7 Steam/Workshop store art files');
for (const fname of Object.keys(storeManifest.assets)) {
  assert.ok(fs.existsSync(path.join(ROOT, 'store-art', fname)), 'missing store-art/' + fname);
}
assert.ok(fs.existsSync(path.join(ROOT, 'raw-assets', 'wave1', 'style-anchor.jpg')), 'missing raw style-anchor.jpg');
assert.ok(fs.existsSync(path.join(ROOT, 'tools', 'assets', 'pipeline.py')), 'missing tools/assets/pipeline.py');

// 8. Data-URI bundler (both full 69-WebP bundle and lightweight Wave 1 bundle)
const bundlerAll = execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-3d-data-uris.mjs'), '--check'], { encoding: 'utf8' });
assert.ok(bundlerAll.includes('69 WebPs') && bundlerAll.includes('11 JSON atlases'), 'unexpected full bundler output: ' + bundlerAll);

const bundlerW1 = execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-3d-data-uris.mjs'), '--pack=wave1', '--check'], { encoding: 'utf8' });
assert.ok(bundlerW1.includes('17 WebPs') && bundlerW1.includes('11 JSON atlases'), 'unexpected wave1 bundler output: ' + bundlerW1);

console.log('3D Waves 1-9 asset checks pass (69 WebPs, 11 JSON atlases, 7 store capsules, raw archive & tools OK)');
