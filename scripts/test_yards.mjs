#!/usr/bin/env node
// Checks the yards and footpaths near the eye (src/yardsCore.mjs): on a small made-up quarter and on squares all over the real
// city:  node scripts/test_yards.mjs
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { kerbs, heightAt, CELL, KIND } from '../src/kerbsCore.mjs'
import { YARD, PATH, RISE } from '../src/yardsCore.mjs'
import { elevationProfiles } from '../src/elevationCore.mjs'

const KX = 84800, KY = 110540, proj = (a, b) => [(a - 49.85) * KX, -(b - 40.375) * KY], at = (x, z) => [49.85 + x / KX, 40.375 - z / KY], ok = s => console.log('ok   ' + s)
const each = (c, f) => { for (let t = 0; t < c.idx.length; t += 3) { const v = [0, 1, 2].map(j => c.idx[t + j]); f(v.map(i => [c.pos[i * 3] + c.i * CELL, c.pos[i * 3 + 1], c.pos[i * 3 + 2] + c.j * CELL]), c.aK[v[0] * 4 + 2], v) } }
const mid = P => [0, 1, 2].map(k => (P[0][k] + P[1][k] + P[2][k]) / 3), count = (c, kind, where = () => true) => { let n = 0; each(c, (P, k) => { if (k === kind && where(...mid(P))) n++ }); return n }
function sound(c, name) { // every face turned outwards, no broken numbers
	assert.ok(c.pos.every(Number.isFinite) && c.gutter.pos.every(Number.isFinite), name + ': numbers')
	each(c, (P, k, v) => { const e = [0, 1, 2].map(i => P[1][i] - P[0][i]), f = [0, 1, 2].map(i => P[2][i] - P[0][i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-5) return; const d = n.reduce((s, q, i) => s + q * (c.nor[v[0] * 4 + i] + c.nor[v[1] * 4 + i] + c.nor[v[2] * 4 + i]), 0) / l; assert.ok(d > -12, `${name}: a face of kind ${k} looks inwards at ${mid(P)}`) })
}
const box = (x0, z0, x1, z1, h) => Object.assign([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], { h }), line = (...p) => ({ p: p.map(q => at(...q)) }), none = { roads: [], minor: [], paths: [], crossings: [] }, G = { parks: [], plazas: [], avoid: [] }, M = CELL
const make = (doc, green = G, more = {}) => kerbs({ ...none, ...doc }, proj, null, { green }).cell(0, 0, more)

{ // a lane between two rows of low houses: one surface to the walls, no kerb; the lane 5.2 m wide, 8 m between the walls
	let pipes = 0
	for (let n = 0; n < 8; n++) { // the pipe is by lot: of several lanes some have one
		const c = make({ roads: [...Array.from({ length: n }, (_, i) => ({ k: 3, n: 1, ...line([500 + i * 50, 0], [500 + i * 50, 30]) })), { k: 3, n: 1, ...line([-20, 20], [70, 20]) }] }, G, { houses: [box(2, 6, 46, 16, 4), box(2, 24, 46, 34, 4)] })
		sound(c, 'the lane'); assert.equal(heightAt(c, 24, 20), YARD); for (const z of [16.5, 23.5]) assert.equal(heightAt(c, 24, z), YARD, 'not up to the wall at ' + z)
		assert.equal(count(c, KIND.worn, (x, y, z) => x > 2.5 && x < 45.5 && (z < 15.5 || z > 24.5)), 0, 'a lane inside a house'); assert.equal(count(c, KIND.concrete), 0, 'a kerb by a lane')
		pipes += count(c, KIND.gas) + count(c, KIND.iron, (x, y) => y > 2) > 0; each(c, (P, k) => { if (k === KIND.gas) for (const [x, , z] of P) assert.ok(!(x > 2 && x < 46 && (z < 16 || z > 24)), 'a gas pipe inside a house') })
	}
	assert.ok(pipes > 1, 'no gas pipes'); ok(`a lane is one surface from wall to wall, ${pipes} of 8 with a gas pipe`)
}
{ // a court: a kerb along the lane, earth behind it, an apron at the house
	let kerbed = 0
	for (let n = 0; n < 8; n++) { const c = make({ minor: [...Array.from({ length: n }, (_, i) => line([500 + i * 50, 0], [500 + i * 50, 30])), line([-20, 20], [70, 20])] }, G, { houses: [box(2, 27, 46, 40, 16)] }); sound(c, 'the court'); kerbed += count(c, KIND.concrete) > 0; assert.ok(count(c, KIND.soil) > 50 && count(c, KIND.apron) > 10); assert.equal(count(c, KIND.gas), 0, 'a gas pipe along a block'); assert.equal(count(c, KIND.soil, (x, y, z) => Math.abs(z - 20) < 2), 0, 'earth on the lane'); assert.ok(heightAt(c, 24, 26.6) > 0.05) }
	assert.ok(kerbed > 1, 'kerbs: ' + kerbed); ok(`a court: earth, an apron at the house, ${kerbed} of 8 lanes with a kerb`)
}
{ // a park: setts between edgings, the lawn untouched, nothing on a pitch
	const park = [[-20, -20], [70, -20], [70, 70], [-20, 70]], pitch = [[30, 10], [44, 10], [44, 30], [30, 30]], c = make({ paths: [line([-10, 20], [60, 20])], minor: [line([-20, 40], [70, 40])] }, { parks: [park], plazas: [], avoid: [pitch] }, { houses: [] })
	sound(c, 'the park'); assert.ok(count(c, KIND.paver) > 20 && count(c, KIND.kerb) > 50); assert.equal(heightAt(c, 10, 20), PATH); assert.equal(count(c, KIND.paver, x => x > 30.3 && x < 43.7), 0, 'a path over a pitch'); assert.equal(count(c, KIND.soil), 0, 'earth on a lawn'); ok('a path in a park: setts between edgings, the lawn and a pitch left alone')
}
{ // by a building with a model of its own nothing is added to the lane
	const c = make({ minor: [line([-20, 20], [70, 20])] }, { ...G, models: [box(2, 27, 46, 40)] }, { houses: [box(60, 27, 70, 40, 16)] }); assert.ok(heightAt(c, 24, 20) > 0); assert.equal(heightAt(c, 24, 24), 0); ok('a modelled building keeps its own forecourt')
}
{ // where a path comes to a street's pavement it runs up to it
	const c = make({ roads: [{ k: 3, ...line([-60, 10], [110, 10]) }], paths: [line([24, 10], [24, 60])] }); sound(c, 'the meeting'); let edge = 0; for (let z = 12; z < 40; z += 0.5) { const h = heightAt(c, 24, z), q = heightAt(c, 24, z + 0.5); if (h > 0.3) edge = z; if (h > 0 && q > 0) assert.ok(Math.abs(h - q) < 0.1, `a step of ${(h - q).toFixed(2)} at ${z}`) } assert.ok(edge > 14); ok('a path runs up to the pavement without a step')
}
{ // stairs: level treads, a riser apart, on a slope of one in four
	const relief = (x, z) => x * 0.25 + z * 0.03, c = make({ paths: [{ s: 1, ...line([8, 20], [40, 20]) }] }, G, { relief }), levels = new Set(); sound(c, 'the stairs')
	each(c, (P, k, v) => { if (k !== KIND.stair || c.nor[v[0] * 4 + 1] < 120) return; const Y = P.map(([x, y, z]) => y + relief(x, z)); assert.ok(Math.max(...Y) - Math.min(...Y) < 1e-3, 'a tread that leans'); levels.add(Y[0].toFixed(3)); for (const p of P) assert.ok(p[1] > 0.16, 'a tread in the ground') })
	const L = [...levels].map(Number).sort((a, b) => a - b); assert.ok(L.length > 40); for (let i = 1; i < L.length; i++) assert.ok(Math.abs(L[i] - L[i - 1] - RISE) < 0.002); ok(`stairs: ${L.length} level treads, ${RISE} m apart`)
}
{ // neighbouring squares meet, and without `green` there are no yards
	const doc = { ...none, roads: [{ k: 3, n: 1, ...line([-20, 20], [120, 24]) }] }, K = kerbs(doc, proj, null, { green: G }), H = { houses: [box(20, 30, 80, 40, 4)] }, edge = c => { const s = []; each(c, (P, k) => { if (k === KIND.worn) for (const p of P) if (Math.abs(p[0] - M) < 1e-4) s.push(p[2]) }); return [Math.min(...s), Math.max(...s)].map(v => v.toFixed(3)).join() }
	assert.equal(edge(K.cell(0, 0, H)), edge(K.cell(1, 0, H))); assert.equal(kerbs(doc, proj, null).cell(0, 0, H), null); ok('neighbouring squares meet')
}

// the real city
const root = new URL('..', import.meta.url), J = f => JSON.parse(readFileSync(new URL('data/' + f, root))), city = J('roads.json'), rings = r => r.slice(0, -1).map(c => proj(...c)); city.oldCity = J('city_detail.json').oldCity
const near = new Map(); for (const b of J('buildings.json').buildings) { const P = Object.assign(rings(b.r), { h: b.h }), k = Math.floor(P[0][0] / CELL) + ',' + Math.floor(P[0][1] / CELL); if (near.has(k)) near.get(k).push(P); else near.set(k, [P]) }
const R = kerbs(city, proj, elevationProfiles(city, proj), { green: { parks: J('green.json').parks.filter(p => p.k !== 3).map(p => rings(p.r)), plazas: city.plazas.map(p => rings(p.r)), avoid: [] } }), squares = new Map()
for (const r of [...city.roads.filter(r => r.n), ...city.minor, ...city.paths]) { const [x, z] = proj(...r.p[r.p.length >> 1]), k = [Math.floor(x / CELL), Math.floor(z / CELL)]; squares.set(k.join(), k) }
const all = [...squares.values()].filter((_, i) => i % 61 === 0); let n = 0, most = 0, slow = 0, kinds = new Set()
for (const [i, j] of all) { const houses = []; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) houses.push(...near.get((i + a) + ',' + (j + b)) || []); const t = performance.now(), q = R.cell(i, j, { houses, relief: (x, z) => x * 0.11 + z * 0.06 }); slow = Math.max(slow, performance.now() - t); if (!q) continue; n++; most = Math.max(most, q.idx.length / 3); sound(q, `square ${i}, ${j}`); for (let v = 2; v < q.aK.length; v += 4) kinds.add(q.aK[v]) }
assert.ok(n > all.length * 0.6 && most < 60000, `${n} of ${all.length}, ${most} triangles`); for (const k of ['worn', 'soil', 'apron', 'concrete', 'paver', 'weed']) assert.ok(kinds.has(KIND[k]), 'nowhere any ' + k); ok(`${n} squares of the real city made, at most ${Math.round(most)} triangles and ${Math.round(slow)} ms`)
