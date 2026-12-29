// nearCity.mjs: phones build only the city near the centre; everyone else gets all of it, untouched
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NEAR, nearChoice, nearTest, nearRoads, nearBuildings, nearGreen, nearTrees } from '../src/nearCity.mjs'
assert.equal(nearChoice({}), Infinity, 'computers: the whole city')
assert.equal(nearChoice({ small: true }), NEAR)
assert.equal(nearChoice({ small: true, search: '?near=0' }), Infinity)
assert.equal(nearChoice({ search: '?near=4' }), 4000)
assert.equal(nearChoice({ small: true, search: '?near=abc' }), NEAR)
const KX = Math.cos(40.375 * Math.PI / 180) * 111320, KY = 110540, proj = (lon, lat) => [(lon - 49.85) * KX, -(lat - 40.375) * KY]
const at = proj(49.8367, 40.3708), inside = nearTest(proj, at, NEAR), read = n => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))
const all = read('roads'), roads = nearRoads(read('roads'), inside)
for (const k of ['roads', 'minor', 'paths', 'plazas', 'crossings', 'signals']) assert.ok(roads[k].length > 0 && roads[k].length < all[k].length, k)
// kept whole: every road left is one of the document's, with all its points
const whole = new Set(all.roads.map(r => JSON.stringify(r)))
assert.ok(roads.roads.every(r => whole.has(JSON.stringify(r)) && r.p.some(p => inside(...p))))
assert.deepEqual(Object.keys(roads).sort(), Object.keys(all).sort(), 'nothing else dropped')
const b = read('buildings'), n = b.buildings.length
assert.ok(nearBuildings(b, inside).buildings.length < n * 0.7 && b.buildings.length > n * 0.3)
const g = nearGreen(read('green'), inside); assert.ok(g.parks.length && g.trees.every(p => inside(p[0], p[1])))
const t = nearTrees({ n: 2, x: [at[0], at[0] + 9000], z: [at[1], at[1]], h: [5, 6], r: [1, 2] }, at, NEAR)
assert.deepEqual([t.n, t.h[0], t.r[0], t.x.length], [1, 5, 1, 1])
console.log('ok')
