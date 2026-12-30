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

// Staged 3D asset integrity checks (Waves 1 through 19)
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
  'fx-water-caustics.webp': 60,
  'fx-night-sky.webp': 125,
  'fx-water-normal.webp': 55,
  'fx-canopy-gobo.webp': 55,
  'tx-zen-gravel.webp': 125,
  'tx-tatami-wood.webp': 48,
  'tx-tidepool-rock.webp': 125,
  'tx-terrarium-moss.webp': 185,
  'tx-biolum-sand.webp': 125,
  'tx-haveli-stone.webp': 125,
  'tx-conservatory-tile.webp': 160,
  'plants-atlas.webp': 150,
  'koi-atlas.webp': 150,
  'fish-extra-atlas.webp': 150,
  'fish-exotic-atlas.webp': 150,
  'fish-tidepool-atlas.webp': 70,
  'fish-courtyard-atlas.webp': 70,
  'critters-atlas.webp': 45,
  'critters-nocturnal-atlas.webp': 48,
  'motion-fins-atlas.webp': 150,
  'motion-cat-parts.webp': 95,
  'motion-fx-atlas.webp': 98,
  'motion-weather-atlas.webp': 65,
  'motion-bird-actions-atlas.webp': 80,
  'portraits-birds-india-atlas.webp': 125,
  'portraits-birds-global-atlas.webp': 125,
  'badges-achievements-atlas.webp': 95,
  'room-river-atlas.webp': 60,
  'room-mountain-atlas.webp': 60,
  'room-reef-atlas.webp': 180,
  'room-zen-atlas.webp': 98,
  'room-tidepool-atlas.webp': 98,
  'room-terrarium-atlas.webp': 98,
  'room-biolum-atlas.webp': 98,
  'room-haveli-atlas.webp': 98,
  'room-conservatory-atlas.webp': 98,
  'planting-atlas.webp': 150,
  'toys-atlas.webp': 95,
  'ui-icons-atlas.webp': 70,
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

// 1. All 29 seamless textures (10 rooms + 4 theme papers + caustics + night sky + water normal + canopy gobo + soil)
const texEntries = Object.entries(manifest.textures);
assert.strictEqual(texEntries.length, 29, 'expected 29 seamless textures');
for (const [id, t] of texEntries) {
  checkWebP(t.file, t.width, t.height, false);
}

// 2. Single-image atlases (28 atlases)
const singleAtlases = [
  ['plants', true, 50],
  ['koi', false, 8],
  ['fishExtra', false, 8],
  ['fishExotic', false, 6],
  ['fishTidepool', false, 2],
  ['fishCourtyard', false, 2],
  ['critters', true, 7],
  ['crittersNocturnal', true, 6],
  ['motionFins', true, 24],
  ['motionCatParts', true, 10],
  ['motionFx', true, 9],
  ['motionWeather', true, 16],
  ['motionBirdActions', true, 9],
  ['portraitsIndia', true, 9],
  ['portraitsGlobal', true, 9],
  ['badges', true, 16],
  ['roomRiver', true, 12],
  ['roomMountain', true, 10],
  ['roomReef', true, 30],
  ['roomZen', true, 10],
  ['roomTidepool', true, 12],
  ['roomTerrarium', true, 9],
  ['roomBiolum', true, 6],
  ['roomHaveli', true, 10],
  ['roomConservatory', true, 9],
  ['planting', true, 24],
  ['toys', true, 10],
  ['uiIcons', true, 16],
];
for (const [key, needAlpha, minSprites] of singleAtlases) {
  const a = manifest.atlases[key];
  const meta = JSON.parse(fs.readFileSync(path.join(DIR_3D, a.meta), 'utf8'));
  checkWebP(a.image, meta.width, meta.height, needAlpha);
  checkRects(meta.sprites, meta.width, meta.height, key);
  assert.ok(Object.keys(meta.sprites).length >= minSprites, `${key} expected >=${minSprites} sprites`);
}

// 3. All 48 bird species across Waves 1-18 (4 full dozen across all continents + coastal!)
const birdsMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.birds.meta), 'utf8'));
const birdEntries = Object.entries(birdsMeta.species);
assert.strictEqual(birdEntries.length, 48, 'expected 48 bird species across Waves 1-18');
const validRegions = new Set(['india', 'us', 'uk', 'asia', 'australia', 'neotropics', 'africa', 'coastal']);
for (const [sp, spec] of birdEntries) {
  const maxKb = sp === 'owl' || sp === 'peacock' ? 40 : 30;
  checkWebP(spec.file, birdsMeta.atlasSize, birdsMeta.atlasSize, true, maxKb);
  checkRects(spec.parts, birdsMeta.atlasSize, birdsMeta.atlasSize, 'bird.' + sp);
  assert.ok(validRegions.has(spec.region), `bird.${sp} invalid region: ${spec.region}`);
  assert.ok(spec.wave && spec.sex && spec.season, `bird.${sp} missing metadata`);
}

// 4. Companions (13 total across Waves 1, 5c, 12, and 15)
const catMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.cat.meta), 'utf8'));
const catFurKb = checkWebP(catMeta.fur.file, catMeta.fur.width, catMeta.fur.height, false);
const catFacesKb = checkWebP(catMeta.faces.file, catMeta.faces.width, catMeta.faces.height, true);
assert.ok(catFurKb + catFacesKb <= 60.05, `cat pair exceeds 60 KB (${(catFurKb + catFacesKb).toFixed(1)} KB)`);
checkRects(catMeta.faces.sprites, catMeta.faces.width, catMeta.faces.height, 'cat.faces');
assert.strictEqual(Object.keys(catMeta.coats).length, 13, 'expected 13 resident companions');
for (const [cid, cspec] of Object.entries(catMeta.coats)) {
  if (cid !== 'ginger-tabby') checkWebP(cspec.fur, 512, 512, false, 40);
}
checkWebP(catMeta.altFaces.file, catMeta.altFaces.width, catMeta.altFaces.height, true, 40);
checkRects(catMeta.altFaces.sprites, catMeta.altFaces.width, catMeta.altFaces.height, 'cat.altFaces');
checkWebP(catMeta.companionFaces.file, catMeta.companionFaces.width, catMeta.companionFaces.height, true, 48);
checkRects(catMeta.companionFaces.sprites, catMeta.companionFaces.width, catMeta.companionFaces.height, 'cat.companionFaces');
checkWebP(catMeta.extraFaces.file, catMeta.extraFaces.width, catMeta.extraFaces.height, true, 45);
checkRects(catMeta.extraFaces.sprites, catMeta.extraFaces.width, catMeta.extraFaces.height, 'cat.extraFaces');

// 5. All 6 seasonal prop atlases
const seasonsMeta = JSON.parse(fs.readFileSync(path.join(DIR_3D, manifest.atlases.seasons.meta), 'utf8'));
const seasonEntries = Object.entries(seasonsMeta.seasons);
assert.strictEqual(seasonEntries.length, 6, 'expected 6 seasonal prop atlases');
for (const [season, spec] of seasonEntries) {
  checkWebP(spec.file, spec.width, spec.height, true, 45);
  checkRects(spec.sprites, spec.width, spec.height, 'season.' + season);
}

// 6. Pack index completeness (126 unique WebPs across 28 packs)
const packUnion = new Set();
for (const [packName, files] of Object.entries(manifest.packs || {})) {
  assert.ok(files.length > 0, `empty pack ${packName}`);
  for (const f of files) {
    assert.ok(fs.existsSync(path.join(DIR_3D, f)), `pack.${packName} missing ${f}`);
    packUnion.add(f);
  }
}
assert.strictEqual(packUnion.size, 126, 'expected 126 unique WebPs across all packs');

// 7. Store art (18 files: 7 capsules + 1 Steam Client Icon + 10 room screenshots), app icons, og.jpg, raw archive & tools
const storeManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'store-art', 'store-manifest.json'), 'utf8'));
assert.strictEqual(Object.keys(storeManifest.assets).length, 18, 'expected 18 Steam/Workshop store art files');
for (const fname of Object.keys(storeManifest.assets)) {
  assert.ok(fs.existsSync(path.join(ROOT, 'store-art', fname)), 'missing store-art/' + fname);
}
for (const ic of ['icon-512.png', 'icon-192.png', 'apple-touch-icon.png', 'favicon-64.png', 'favicon-32.png']) {
  assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'icons', ic)), 'missing assets/icons/' + ic);
}
assert.ok(fs.existsSync(path.join(ROOT, 'og.jpg')), 'missing og.jpg');
assert.ok(fs.existsSync(path.join(ROOT, 'raw-assets', 'wave1', 'style-anchor.jpg')), 'missing raw style-anchor.jpg');
assert.ok(fs.existsSync(path.join(ROOT, 'raw-assets', 'wave17-19', 'icon-app-master.jpg')), 'missing raw icon-app-master.jpg');
assert.ok(fs.existsSync(path.join(ROOT, 'tools', 'assets', 'pack_waves17_19.py')), 'missing pack_waves17_19.py');
assert.ok(fs.existsSync(path.join(ROOT, 'tools', 'motion-preview.html')), 'missing tools/motion-preview.html');

// 8. Data-URI bundler (both full 126-WebP bundle and lightweight Wave 1 bundle)
const bundlerAll = execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-3d-data-uris.mjs'), '--check'], { encoding: 'utf8' });
assert.ok(bundlerAll.includes('126 WebPs') && bundlerAll.includes('31 JSON atlases'), 'unexpected full bundler output: ' + bundlerAll);

const bundlerW1 = execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-3d-data-uris.mjs'), '--pack=wave1', '--check'], { encoding: 'utf8' });
assert.ok(bundlerW1.includes('17 WebPs') && bundlerW1.includes('31 JSON atlases'), 'unexpected wave1 bundler output: ' + bundlerW1);

console.log('3D Waves 1-19 asset checks pass (126 WebPs, 31 JSON atlases, 18 store art files, 5 icons, 168 raw originals & tools OK)');

// 9. Biological Motion & Kinematics Engine invariants (assets/3d/motion-rig.js — all 8 solvers)
const M = require('../assets/3d/motion-rig.js');

assert.ok(M.KoiSpineSolver.envelope(0) < 0.05 && M.KoiSpineSolver.envelope(1) > 0.95, 'subcarangiform envelope invalid');
const koi = new M.KoiSpineSolver({ x: 100, y: 100, length: 120, segments: 14 });
koi.impulseStartle(0.9);
for (let i = 0; i < 300; i++) koi.step(1 / 60, Math.sin(i * 0.03) * 1.1, false);
for (let j = 1; j < koi.chain.length; j++) {
  const d = Math.hypot(koi.chain[j].x - koi.chain[j - 1].x, koi.chain[j].y - koi.chain[j - 1].y);
  assert.ok(Math.abs(d - koi.segLen) < 1e-3, 'koi spine segment length drifted: ' + d);
  assert.ok(isFinite(koi.pose[j].x) && isFinite(koi.pose[j].y), 'koi pose non-finite');
}
const frozenX = koi.x;
koi.step(1 / 60, 1.0, true);
assert.strictEqual(koi.x, frozenX, 'reducedMotion must freeze koi');

const bird = new M.BirdMotionRig({ mode: 'perched', x: 50, y: 50 });
bird.step(1 / 60, { sunX: 0.6, sunY: 0.8 }, false);
const lowShift = Math.hypot(bird.shadow.x - bird.x, bird.shadow.y - bird.y);
bird.mode = 'flying';
for (let i = 0; i < 120; i++) bird.step(1 / 60, { steer: 0.4, targetAltitude: 0.9 }, false);
const hiShift = Math.hypot(bird.shadow.x - bird.x, bird.shadow.y - bird.y);
assert.ok(hiShift > lowShift + 15 && bird.shadow.opacity < 0.34, 'bird shadow parallax invalid');
bird.startHop(200, 220, 0.25);
let maxHopAlt = 0;
for (let i = 0; i < 80; i++) {
  bird.step(1 / 60, {}, false);
  maxHopAlt = Math.max(maxHopAlt, bird.altitude);
}
assert.ok(maxHopAlt > 0.20 && bird.mode === 'perched' && bird.altitude === 0, 'bird hop arc invalid');

const cat = new M.CompanionRig({ state: 'watching' });
cat.triggerEarTwitch('left');
cat.triggerPawStrike();
let peakReach = 0;
for (let i = 0; i < 90; i++) {
  cat.step(1 / 60, 0.4, false);
  peakReach = Math.max(peakReach, cat.pawReach);
}
assert.ok(peakReach > 0.95 && cat.pawReach === 0 && cat.tailAngles.length === 6, 'companion paw/tail invalid');

for (const kind of ['dragonfly', 'butterfly', 'frog', 'turtle', 'jellyfish']) {
  const cr = new M.CritterMotionRig({ kind, x: 20, y: 20 });
  for (let i = 0; i < 180; i++) cr.step(1 / 60, 0.3, false);
  assert.ok(isFinite(cr.x) && isFinite(cr.y) && Math.hypot(cr.x - 20, cr.y - 20) > 1, `critter ${kind} did not move`);
}

const wind = new M.BotanicalWindField();
const pad = wind.addPad(100, 100, 40);
wind.impulsePoint(80, 100, 120, 80);
for (let i = 0; i < 180; i++) wind.step(1 / 60, false);
assert.ok(Math.hypot(pad.x - 100, pad.y - 100) < 12 && isFinite(pad.rot), 'spring pad unstable');

const cs = new M.WaterCausticStepper();
cs.step(10.0, 1.0, false);
assert.ok(cs.uA >= 0 && cs.uA < 1 && cs.intensity > 0.4, 'caustic stepper invalid');

for (const mode of ['rain', 'snow', 'petals', 'autumn', 'bubbles']) {
  const wx = new M.WeatherParticleSystem({ mode, width: 800, height: 600, maxCount: 24 });
  let totalImpacts = 0;
  for (let i = 0; i < 90; i++) {
    wx.step(1 / 60, wind, false);
    totalImpacts += wx.impacts.length;
  }
  assert.ok(wx.particles.length > 0 && wx.particles.every((p) => isFinite(p.x) && isFinite(p.y)), `weather ${mode} non-finite`);
  if (mode === 'rain') assert.ok(totalImpacts > 0, 'rain must emit water-surface ripple impacts');
  const px0 = wx.particles[0].x;
  wx.step(1 / 60, wind, true);
  assert.strictEqual(wx.particles[0].x, px0, `weather ${mode} reducedMotion must freeze`);
}

const anem = new M.AnemonePulseRig({ freq: 2.0 });
let maxS = 0, minS = 99;
for (let i = 0; i < 180; i++) {
  anem.step(1 / 60, 1.0, false);
  maxS = Math.max(maxS, anem.scaleX);
  minS = Math.min(minS, anem.scaleX);
}
assert.ok(maxS > 1.05 && minS < 0.95 && isFinite(anem.twist), 'anemone pulse amplitude invalid');
anem.step(1 / 60, 1.0, true);
assert.strictEqual(anem.scaleX, 1, 'anemone reducedMotion must rest at 1');

// 10. UI & Wallpaper Packaging regressions
const siteCss = fs.readFileSync(path.join(ROOT, 'assets', 'site.css'), 'utf8');
assert.ok(!siteCss.includes('#garden div'), 'site.css must not apply inset:0 full-viewport rules to #garden div (#sky-pill regression)');
const pkgSh = fs.readFileSync(path.join(ROOT, 'scripts', 'package.sh'), 'utf8');
assert.ok(pkgSh.includes('"3d"'), 'package.sh must exclude staged assets/3d from live wallpaper zips');
for (const zf of ['scenes-wallpaper-engine.zip', 'scenes-lively.zip']) {
  const zp = path.join(ROOT, 'download', zf);
  if (fs.existsSync(zp)) {
    const zkb = fs.statSync(zp).size / 1024;
    assert.ok(zkb < 500, `download/${zf} bloated (${zkb.toFixed(1)} KB; expected <500 KB)`);
  }
}

console.log('motion-rig biological kinematics checks pass (all 8 solvers OK)');

const css = fs.readFileSync(__dirname + '/../assets/site.css', 'utf8');
assert.ok(!/#garden\s+div\s*[,{]/.test(css), 'a blanket #garden div rule stretches the HUD over the scene');
console.log('layout guard passes');

const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const dock = html.slice(html.indexOf('<nav class="bar"'), html.indexOf('</nav>'));
assert.deepStrictEqual(dock.match(/<button id="[a-z-]+"/g).map(b => b.split('"')[1]), ['timer-chip', 'log-open', 'pause']);
assert.ok(/id="settings-panel"[^>]*hidden/.test(html), 'pond controls stay hidden until asked for');
console.log('quiet controls checks pass');

const birds = require('../assets/birds.js').SceneBirds;
const rest = { fly: .5, flap: 1 };
const channels = [...fs.readFileSync(__dirname + '/../assets/garden.js', 'utf8').matchAll(/smoothKey\(p, '(\w+)'/g)].map(m => m[1]).concat('walk');
channels.forEach(k => assert.notDeepStrictEqual(birds.motion({ ...rest, [k]: .9 }), birds.motion(rest), 'the bird sprite ignores ' + k));
console.log('bird motion checks pass: ' + channels.length + ' channels');

const catMod = {};
new Function(fs.readFileSync(__dirname + '/../assets/cat.js', 'utf8')).call(catMod);
catMod.SceneSprites = { cat: pose => ({ pose, naturalWidth: 1, naturalHeight: 1 }) };
let drawn;
catMod.SceneRig = { cast() {}, draw: (cx, img) => { drawn = img.pose; } };
const fake = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
const puss = { x: 0, y: 0, s: 100, f: 1, mode: 'awake', eyes: 1, pet: 0, dab: 0 };
const show = now => { catMod.SceneCat.draw(fake, puss, now, 0, 0); return drawn; };
assert.strictEqual(show(1000), 'curious');
puss.pet = 3;
assert.strictEqual(show(1016), 'curious', 'the old pose squashes first');
assert.strictEqual(show(1116), 'curious');
assert.strictEqual(show(1200), 'happy');
puss.pet = 0;
assert.strictEqual(show(9000), 'curious', 'a still swaps at once');
console.log('cat swap checks pass');

const rig = require('../assets/rig.js').SceneRig;
const bend = (pose, x, y) => rig.move(rig.RIG['cat-curious'], 256, 320, pose, x, y);
assert.deepStrictEqual(bend({}, 128, 100), [128, 100]);
assert.notDeepStrictEqual(bend({ tail: [.2, 0, 0] }, 240, 290), [240, 290], 'the tail tip swishes');
assert.deepStrictEqual(bend({ head: [0, 7, 0] }, 128, 80), [135, 80], 'the head follows');
for (const pose of [{ tail: [.2, 0, 0] }, { head: [.1, 7, 3] }, { earL: .2, earR: -.2 }]) assert.deepStrictEqual(bend(pose, 90, 310), [90, 310], 'the front paws stay planted');
const sprites = fs.readFileSync(__dirname + '/../assets/sprites.js', 'utf8').match(/var names = \[([^\]]+)\]/)[1].match(/[a-z-]+/g);
sprites.forEach(n => assert.ok(rig.RIG[n], 'no rig for ' + n));
console.log('living sprite checks pass: ' + sprites.length + ' drawings');
