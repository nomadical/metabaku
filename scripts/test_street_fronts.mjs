#!/usr/bin/env node
// The ordinary houses' near walls (src/streetFrontCore.mjs, streetFront.mjs): openings stay on their walls and clear of each
// other, hidden walls are left out, a house is the same every time, shops keep their names, colours do not run over.
//   node scripts/test_street_fronts.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { seenWalls, layout, canFront, photoOf } from '../src/streetFrontCore.mjs'
import { streetParts } from '../src/streetFront.mjs'

const turn = (P, a) => P.map(([x, z]) => [x * Math.cos(a) - z * Math.sin(a) + 830, x * Math.sin(a) + z * Math.cos(a) - 415]), L = [[0, 0], [42, 0], [42, 14], [16, 14], [16, 36], [0, 36]]
let n = 0
for (const [cls, h] of [[8, 12.8], [8, 9.6], [8, 18], [8, 5], [13, 20], [14, 28], [1, 21], [0, 10], [0, 5.5]]) for (const a of [0, 0.7]) for (const flip of [false, true]) for (const pitch of [false, true]) {
	const P = turn(flip ? [...L].reverse() : L, a), seen = seenWalls(P, () => false, () => true); assert.ok(canFront(cls, h))
	assert.equal(seen.filter(Boolean).length, 6); assert.equal(seen.filter(s => s.m0).length, 5, 'five outer corners and one inner')
	const house = { h, cls, pitch, seed: 0.37, seen, shops: [{ x: P[0][0], z: P[0][1], kind: 'food', name: 'Kafe' }] }, D = layout(house), why = `class ${cls}, ${h} m`
	assert.ok(D.openings.length > 10, why); assert.deepEqual(layout(house).openings.map(o => [o.x, o.y0, o.t]), D.openings.map(o => [o.x, o.y0, o.t]))
	for (const o of D.openings) {
		assert.ok(o.x0 > o.wall.x0 && o.x1 < o.wall.x1, `${why}: off its wall`); assert.ok(o.y1 > o.y0 + 0.5 && o.y1 < h - 0.3, `${why}: ${o.y0} to ${o.y1}`)
		for (const q of D.openings) if (q !== o && q.wall === o.wall) assert.ok(q.x0 >= o.x1 || q.x1 <= o.x0 || q.y0 >= o.y1 || q.y1 <= o.y0, `${why}: two openings in one place`)
	}
	n += D.openings.length
}
const P = [[0, 0], [28, 0], [28, 14], [0, 14]], half = seenWalls(P, (x, z) => z < 0 && x < 12, () => false)
assert.ok(half[0].b - half[0].a > 15 && half[0].b - half[0].a < 17, 'what a neighbour hides is left out'); assert.ok(half.every(s => !s.street))
assert.equal(seenWalls(P, () => true, () => true).filter(Boolean).length, 0)
const pale = streetParts({ h: 12.8, cls: 8, seed: 0.37, seen: seenWalls(P, () => false, () => true), shops: [{ x: 10, z: 15, kind: 'food', name: 'Kafe' }], wall: 0xfff8f0, trim: 0xffffff, foot: 0xa09080, y: 5 })
assert.ok(pale.signs.some(s => s[7] === 'Kafe')); assert.ok(pale.triangles < 200000, `${pale.triangles} triangles`)
for (const o of [pale.stone, pale.iron, pale.glass]) assert.ok(o.position[0].every(Number.isFinite))
{ const [c] = pale.stone.color, [k] = pale.stone.aK; for (let i = 0; i < k.length; i += 4) if (k[i] < 30) assert.ok(c[i] >= c[i + 2] - 12, 'pale stone ran over and turned blue') }
const w = { p: [0, 14], t: [1, 0], n: [0, 1], L: 28, ring: 0, i: 2, openings: [4, 10, 16, 22].flatMap(u => [{ type: 2, u, w: 1.3, y0: 5.1, y1: 8 }, { type: 0, u, w: 1.2, y0: 10, y1: 12 }]) }
const ph = photoOf({ kit: [], walls: [w], fits: [{ part: 'balcony', x: 10, y: 9, z: 14, nx: 0, nz: 1, w: 2 }], style: { floors: 2, fh: 4.4, bay: 6 } }, P, 5), C = layout({ h: 9.6, seed: 0.2, photo: ph, seen: seenWalls(P, () => false, () => true) })
assert.equal(C.openings.length, 8, 'every opening seen on the photo is there'); assert.equal(C.balconies.length, 1)
{ const seen = seenWalls(P, () => false, () => true), flat = { h: 21, cls: 1, seed: 0.37, seen }, O = layout(flat).openings.filter(o => o.f === 2), o = O[1], { w } = o.wall.s, u = o.wall.x0 + o.wall.s.b - o.x, at = [w.tx * u + w.nx * w.out, w.tz * u + w.nz * w.out]
	const D = layout({ ...flat, flats: [[...at, 2 * layout(flat).G.fh]] }); assert.deepEqual(D.openings.filter(o => o.door).map(q => [q.f, q.x]), [[2, o.x]], 'a door behind a balcony that hangs there already'); assert.equal(D.balconies.length, 0) }
const doc = JSON.parse(readFileSync(new URL('../data/street_shops.json', import.meta.url))); assert.equal(doc.shops.length % 4, 0); assert.ok(doc.shops.length / 4 > 10000)
console.log(`ok: ${n} openings`)
