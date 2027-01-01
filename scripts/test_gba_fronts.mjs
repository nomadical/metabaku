#!/usr/bin/env node
// The satellite-derived houses' near walls (gbaCore.mjs' gbaHouse, for streetFronts.mjs): the same house as the one drawn from
// further off: its outline, its wall's colour and seed, and no wall in relief over a tin roof's eaves.
//   node scripts/test_gba_fronts.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decodeGba, buildGbaArrays, gbaHouse } from '../src/gbaCore.mjs'
import { makePalette, Rgb } from '../src/palette.mjs'
import { canFront, seenWalls, layout } from '../src/streetFrontCore.mjs'

const doc = JSON.parse(readFileSync(new URL('../data/buildings_gba.json', import.meta.url))); doc.buildings = doc.buildings.filter((_, i) => i % 400 === 0)
const g = decodeGba(doc, (lon, lat) => [(lon - 49.85) * 84815, -(lat - 40.375) * 110540]), pal = makePalette(Rgb); let fronts = 0, low = 0
for (let i = 0; i < g.n; i++) {
	const H = gbaHouse(g, i, pal), A = Object.fromEntries(buildGbaArrays(g, pal, { only: [i] }).attributes), n = H.P.length
	assert.equal(n, g.start[i + 1] - g.start[i]); let eave = 0
	for (let v = 0; v < n * 4; v++) eave = Math.max(eave, A.position.array[v * 3 + 1]) // its walls come first
	assert.ok(Math.abs(eave - H.h) < 1e-3, `house ${i}: walls ${eave} m, in relief ${H.h} m`); if (H.h < g.h[i] - 0.1) low++
	assert.equal(A.aB.array[0], H.cls); assert.ok(Math.abs(A.aB.array[2] - H.seed) < 1e-6)
	const c = [H.wall.r, H.wall.g, H.wall.b].map(v => Math.min(255, v * 255) | 0); assert.deepEqual([...A.color.array.slice(6, 9)], c, 'the wall\'s colour')
	if (!canFront(H.cls, H.h)) continue; fronts++
	const L = layout({ ...H, seen: seenWalls(H.P, () => false, () => true) }); for (const o of L.openings) assert.ok(o.y1 > o.y0 && o.y1 < H.h - 0.2 && o.x0 > o.wall.x0 && o.x1 < o.wall.x1, `house ${i}, ${H.h} m`)
}
assert.ok(fronts > g.n * 0.6 && low > 10, `${fronts} of ${g.n} get fronts, ${low} under tin`)
console.log(`ok: ${fronts} of ${g.n} houses in relief, ${low} under a tin roof`)
