const assert = require('assert');
const { haversineMeters } = require('./haversine');

const same = haversineMeters(28.6139, 77.209, 28.6139, 77.209);
assert.ok(same < 1, 'same point should be about 0 metres');

const about100m = haversineMeters(28.6139, 77.209, 28.6148, 77.209);
assert.ok(about100m > 80 && about100m < 120, `expected ~100m, got ${about100m}`);

console.log('haversine tests passed');
