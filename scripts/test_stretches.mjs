// The city's stretches of street as plain numbers (src/stretches.mjs) come out as they went in, and the finished pavements
// (kerbs()) let go of the street map they were laid out from.
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import { Stretches, Rings, NumberSquares } from '../src/stretches.mjs'
import { kerbs } from '../src/kerbsCore.mjs'

const all = new Stretches(), S = new NumberSquares(all, 48), T = new NumberSquares(all, 48), street = { r: 5.25, sw: 4, y: 0.28, k: 1, kind: 0, id: 7, lanes: 2, n: false, up: false }, lane = { r: 2.2, id: 8, n: true }
const a = all.add(street, { ax: 0.1, az: 1 / 3, ux: 0.6, uz: 0.8, l: 10, u: 3, first: true, plast: true }), b = all.add(street, { ax: 1, az: 2, ux: 1, uz: 0, l: 4, u: 13, l0: 1.7, l1: 1.9, p0: 0.3, p1: 0.4, last: true, narrow: true }), c = all.add(lane, { ax: -60, az: -60, ux: 0, uz: 1, l: 9, u: 0 })
S.put([-1, 1, 20, 20], 0, b); S.put([0, 0, 60, 20], 0, a); S.put([-60, -60, -60, -51], 2, c); T.put([0, 0, 1, 1], 0, a); for (let i = 0; i < 3000; i++) S.put([5000, 5000, 5001, 5001], 0, i % 3); for (const q of [all, S, T]) q.fit()
assert.equal(all.length, 3)
const [p, q] = S.at(0, 0); assert.deepEqual([p.l0, p.l1, p.p0, p.p1, p.first, p.last, p.narrow, p.u], [1.7, 1.9, 0.3, 0.4, false, true, true, 13], 'the order they were put in, the left side of its own')
assert.deepEqual([q.ax, q.az, q.r, q.l0, q.l1, q.p0, q.p1, q.sw, q.y, q.id, q.lanes, q.first, q.last, q.pfirst, q.plast], [0.1, 1 / 3, 5.25, 5.25, 5.25, 4, 4, 4, 0.28, 7, 2, true, false, false, true])
assert.equal(T.at(0, 0)[0], q, 'the same stretch is one object in every list'); all.forget(); assert.notEqual(T.at(0, 0)[0], q)
assert.ok(S.has(-1, 0) && S.has(1, 0) && S.has(-2, -2) && !S.has(3, 3) && !T.has(1, 0)); assert.deepEqual(S.at(3, 3), []); assert.equal(S.at(-2, -2)[0].n, true); assert.equal(S.at(104, 104).length, 3000)
const R = new Rings(), Q = new NumberSquares(R, 48), ring = [[0.1, 0.2], [1, 2], [3, 1 / 7]]; Q.put([0, 0, 1, 1], 0, R.add([[9, 9]])); Q.put([0, 0, 1, 1], 0, R.add(ring)); R.fit(); Q.fit(); assert.deepEqual(Q.at(0, 0), [[[9, 9]], ring])

v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc'), proj = (x, z) => [x, -z], green = { parks: [[[0, 0], [9, 0], [9, 9]]] }
let map, K; (() => { const doc = { roads: [{ k: 2, o: 1, p: [[-60, -20], [110, -20]] }, { k: 3, p: [[20, 60], [20, -110]] }], minor: [{ p: [[40, -20], [40, -60]] }], paths: [{ p: [[5, -30], [5, -60]] }], crossings: [] }; map = new WeakRef(doc); K = kerbs(doc, proj, { of: () => doc.none, ofPath: () => null }, { green }) })()
await new Promise(r => setTimeout(r, 20)); gc(); assert.equal(map.deref(), undefined, 'the street map is still held'); assert.ok(K.cell(0, 0))
console.log('stretches: ok')
