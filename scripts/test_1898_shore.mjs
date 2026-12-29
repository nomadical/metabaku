// node scripts/test_1898_shore.mjs: the shore of 1898 has no false decks in the land (mend_1898_shore.py), and the ground
// by the Flame Towers has no trace of the block that stood there in 2000 (build_bluff_terrain.mjs)
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { unpackPatch } from '../src/groundSample.mjs'
const read = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url)))
const pairs = q => { const o = []; for (let i = 0; i < q.length; i += 2) o.push([q[i], q[i + 1]]); return o }
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
const doc = read('baku1898.json'), coast = pairs(doc.coast), decks = doc.jetties.map(pairs)
for (let x = -130; x < 320; x += 10) { // the shore line from (-140, 431) to (324, 240)
	const z = 431 - (x + 140) * 191 / 464
	assert.ok(inside(x, z + 12, coast), `sea before the shore at ${x}`)
	for (const back of [12, 60, 120]) { assert.ok(!inside(x, z - back, coast), `land behind the shore at ${x}`); assert.ok(!decks.some(P => inside(x, z - back, P)), `no deck in the land at ${x}`) }
}
const p = unpackPatch(read('terrain_bluff.json')), h = (x, z) => p.data[Math.round((z - p.z0) / p.step) * p.w + Math.round((x - p.x0) / p.step)]
for (let z = 1715; z <= 1800; z += 5) for (let x = -2130; x < -1960; x += 5) assert.ok(Math.abs(h(x + 5, z) - h(x, z)) < 1, `an even slope at ${x},${z}`)
console.log('ok')
