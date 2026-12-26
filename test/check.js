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
