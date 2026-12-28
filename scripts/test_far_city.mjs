// farCityCore.mjs: the boxes and strips that stand for the city a phone leaves out
import assert from 'node:assert/strict'
import { boxOf, strips } from '../src/farCityCore.mjs'
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`)
// a 40 x 10 m house, turned: the same box back, its corners on the house's
for (const t of [0, 0.3, 1.2, 2.5, -0.7]) {
	const c = Math.cos(t), s = Math.sin(t), P = [[-20, -5], [20, -5], [20, 5], [-20, 5]].map(([u, v]) => [100 + u * c - v * s, 50 + u * s + v * c]), b = boxOf(P)
	near(b.x, 100); near(b.z, 50); near(b.w, 40); near(b.d, 10)
	// three.js's turn about y: (u, v) -> (u cos a + v sin a, -u sin a + v cos a)
	for (const [u, v] of [[20, 5], [-20, 5], [20, -5]]) { const x = b.x + u * Math.cos(b.a) + v * Math.sin(b.a), z = b.z - u * Math.sin(b.a) + v * Math.cos(b.a); assert.ok(P.some(p => Math.hypot(p[0] - x, p[1] - z) < 1e-6), 'a corner off the house') }
}
const s = strips([{ p: [[0, 0], [150, 0]] }], (x, z) => [x, z], () => 4, 0.6)
assert.equal(s.pos.length / 3, 8, 'cut every 60 m at most'); assert.equal(s.idx.length, 18)
for (let i = 0; i < s.pos.length; i += 3) { near(Math.abs(s.pos[i + 2]), 4); near(s.pos[i + 1], 0.6, 1e-5) }
assert.ok(s.idx.every(i => i < 8))
console.log('ok')
