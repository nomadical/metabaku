#!/usr/bin/env node
// Checks the kerbs and pavements near the eye (src/kerbsCore.mjs): on a small made-up quarter and on squares all over the real
// city:  node scripts/test_kerbs.mjs
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { kerbs, heightAt, CELL, TOP, KIND } from '../src/kerbsCore.mjs'
import { elevationProfiles } from '../src/elevationCore.mjs'
import { hwOf, ROAD_Y } from '../src/streetsCore.mjs'

const KX = 84800, KY = 110540, proj = (a, b) => [(a - 49.85) * KX, -(b - 40.375) * KY], at = (x, z) => [49.85 + x / KX, 40.375 - z / KY], ok = s => console.log('ok   ' + s)
const each = (c, f) => { for (let t = 0; t < c.idx.length; t += 3) { const v = [0, 1, 2].map(j => c.idx[t + j]); f(v.map(i => [c.pos[i * 3] + c.i * CELL, c.pos[i * 3 + 1], c.pos[i * 3 + 2] + c.j * CELL]), c.aK[v[0] * 4 + 2], v) } }
const mid = P => [0, 1, 2].map(k => (P[0][k] + P[1][k] + P[2][k]) / 3), slab = k => k <= KIND.sett
function sound(c, name) { // every face turned outwards, no broken numbers
	assert.ok(c.pos.every(Number.isFinite) && c.gutter.pos.every(Number.isFinite), name + ': numbers')
	each(c, (P, k, v) => { const e = [0, 1, 2].map(i => P[1][i] - P[0][i]), f = [0, 1, 2].map(i => P[2][i] - P[0][i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-5) return; const d = n.reduce((s, q, i) => s + q * (c.nor[v[0] * 4 + i] + c.nor[v[1] * 4 + i] + c.nor[v[2] * 4 + i]), 0) / l; assert.ok(d > -12, `${name}: a face of kind ${k} looks inwards at ${mid(P)}`) })
}

// two streets crossing at 20, 20 in the square 0, 0; a zebra on one, a yard's lane off the other, a house, a tree
const A = { k: 3, p: [at(-60, 20), at(6, 20), at(20, 20), at(110, 20)] }, B = { k: 3, p: [at(20, -60), at(20, 20), at(20, 110)] }, doc = { roads: [A, B], minor: [{ p: [at(40, 20), at(40, 60)] }], crossings: [at(6, 20)] }
const house = [[27.5, 27.5], [34, 27.5], [34, 40], [27.5, 40]], hw = hwOf(A), K = kerbs(doc, proj, null), c = K.cell(0, 0, { houses: [house], trees: [[20 + hw + 1.3, 5]] })
sound(c, 'the quarter')
{ let n = 0; each(c, (P, k) => { if (!slab(k)) return; n++; const [x, , z] = mid(P); assert.ok(Math.abs(z - 20) > hw - 0.01 && Math.abs(x - 20) > hw - 0.01, `slabs on the asphalt at ${x}, ${z}`); assert.ok(!(z > 20 && Math.abs(x - 40) < 2.2), 'slabs on the lane'); assert.ok(!(x > 27.9 && x < 33.6 && z > 27.9 && z < 39.6), 'slabs inside the house') }); assert.ok(n > 200); ok(`slabs beside the streets only (${n} triangles)`) }
assert.ok(Math.abs(heightAt(c, 34, 20 - hw - 1.5) - TOP) < 0.01 && TOP - ROAD_Y[3] > 0.1, 'the pavement stands over the road'); assert.equal(heightAt(c, 30, 20), 0); ok('the pavement lies a kerb over the road, and the road is none')
{ const low = heightAt(c, 6, 20 - hw - 0.2), up = heightAt(c, 6, 20 - hw - 2); assert.ok(low - ROAD_Y[3] < 0.05 && up > TOP - 0.01, `${low} ${up}`); let top = 0; each(c, (P, k) => { const [x, , z] = mid(P); if (k === KIND.kerb && Math.abs(x - 6) < 1 && Math.abs(z - 20) < hw + 0.3) top = Math.max(top, ...P.map(p => p[1])) }); assert.ok(top > 0.2 && top < ROAD_Y[3] + 0.06, 'the kerb at the zebra: ' + top); ok('dropped at the zebra, back up behind it') }
{ let n = 0, in1 = 0; const t = [20 + hw + 1.3, 5]; each(c, (P, k) => { const [x, , z] = mid(P), d = Math.max(Math.abs(x - t[0]), Math.abs(z - t[1])); if (k === KIND.earth && d < 0.6) n++; if (slab(k) && d < 0.42) in1++ }); assert.ok(n && !in1); assert.equal(c.pits, 1); ok('earth round the tree, no slabs') }
{ // the slabs run on to the house, and the kerb without a gap along the street
	assert.ok(heightAt(c, 27, 35) > 0.3, 'paved up to the wall'); const on = new Set(); each(c, (P, k) => { if (k === KIND.kerb) for (const [x, , z] of P) if (Math.abs(z - (20 - hw)) < 0.25 && x > 32) on.add(Math.floor(x)) }); for (let x = 33; x < 47; x++) assert.ok(on.has(x), 'kerb at ' + x); ok('paved up to the wall, the kerb unbroken') }
{ const near = [[21 + hw - 1, 20 + hw + 3], [40, 20 + hw + 3], [40, 45], [21 + hw - 1, 45]], q = kerbs({ ...doc, minor: [] }, proj, null).cell(0, 0, { houses: [near] }); assert.ok(heightAt(q, 20 + hw - 0.5, 35) > 0.3, 'a house in the street keeps a narrow pavement'); ok('a house standing in the street keeps a narrow pavement') }
{ const d = K.cell(1, 0), edge = (c, x) => { const s = new Set(); each(c, (P, k) => { if (slab(k)) for (const p of P) if (Math.abs(p[0] - x) < 1e-4) s.add(p[2].toFixed(2)) }); return s }, a = edge(K.cell(0, 0), CELL), b = edge(d, CELL); assert.ok(a.size > 3 && Math.min(...[...a].map(Number)) === Math.min(...[...b].map(Number)) && Math.max(...[...a].map(Number)) === Math.max(...[...b].map(Number))); ok('neighbouring squares meet') }
{ const z = kerbs(doc, proj, null, { zones: [[[22, 0], [48, 0], [48, 18], [22, 18]]], low: [[[-10, 20 + hw + 1.5], [60, 20 + hw + 1.5]]] }).cell(0, 0); each(z, (P, k) => { const [x, , y] = mid(P); assert.ok(!(slab(k) && x > 22.1 && y < 17.9), 'slabs where another module paves') }); assert.ok(heightAt(z, 8, 20 + hw + 1.5) < 0.33); ok("other modules' paving is left alone, and a bicycle lane stays on top") }
assert.equal(K.cell(40, 40), null)

// the real city
const root = new URL('..', import.meta.url), city = JSON.parse(readFileSync(new URL('data/roads.json', root))); city.oldCity = JSON.parse(readFileSync(new URL('data/city_detail.json', root))).oldCity
const R = kerbs(city, proj, elevationProfiles(city, proj)), squares = new Map()
for (const r of city.roads) if (!r.n && !r.m) { const [x, z] = proj(...r.p[r.p.length >> 1]), k = [Math.floor(x / CELL), Math.floor(z / CELL)]; squares.set(k.join(), k) }
const all = [...squares.values()].filter((_, i) => i % 17 === 0); let n = 0, most = 0, slow = 0
for (const [i, j] of all) { const t = performance.now(), q = R.cell(i, j); slow = Math.max(slow, performance.now() - t); if (!q) continue; n++; most = Math.max(most, q.idx.length / 3); sound(q, `square ${i}, ${j}`) }
assert.ok(n > all.length * 0.6 && most < 40000, `${n} of ${all.length}, ${most} triangles`); ok(`${n} squares of the real city made, at most ${Math.round(most)} triangles and ${Math.round(slow)} ms`)
