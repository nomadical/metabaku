#!/usr/bin/env node
// Checks the Flame Towers' podium (src/flamePodiumPlan.mjs) against the mapped outlines:  node scripts/test_flame_podium.mjs
import { readFileSync } from 'node:fs'
import * as K from '../src/flamePodiumPlan.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), m = ([lon, lat]) => [(lon - K.AT[0]) * K.KX, (lat - K.AT[1]) * K.KY]
const L = read('data/landmarks.json').flamePodium, ring = L.ring.slice(0, -1).map(m), towers = read('data/buildings.json').buildings.filter(b => b.h >= 150 && Math.abs(b.r[0][0] - K.AT[0]) < 0.002 && Math.abs(b.r[0][1] - K.AT[1]) < 0.0015).map(b => b.r.slice(0, -1).map(m))
const rocks = K.ROCKS.flatMap(l => l.rocks.map(r => ({ ...r, foot: [[r.s[0], 0], [r.s[1], 0], [r.s[1], r.d], [r.s[0], r.d]].map(([s, d]) => [l.o[0] + l.u[0] * s + l.n[0] * d, l.o[1] + l.u[1] * s + l.n[1] * d]) })))
const line = P => P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return Array.from({ length: 12 }, (_, k) => [a[0] + (b[0] - a[0]) * k / 12, a[1] + (b[1] - a[1]) * k / 12]) }), hit = (P, Q) => line(P).some(p => K.within(Q, p)) || line(Q).some(p => K.within(P, p)), oval = ([e, n, a, b]) => Array.from({ length: 24 }, (_, i) => [e + a * Math.cos(i * 0.2618), n + b * Math.sin(i * 0.2618)])
check('three towers, eight rocks', towers.length === 3 && rocks.length === 8)
check('the street lines run square to the way in', K.ROCKS.every(l => Math.abs(l.u[0] * l.n[0] + l.u[1] * l.n[1]) < 0.01 && Math.abs(Math.hypot(...l.u) - 1) < 0.01))
const far = rocks.map(r => Math.max(...r.foot.slice(0, 2).map(p => K.within(ring, p) ? 0 : K.toEdge(ring, p)))); check("the rocks' street faces keep to OSM's edge of the podium, to 4 m", Math.max(...far) < 4, far.map(v => v.toFixed(1)).join(' '))
check('no rock stands in a tower', !rocks.some(r => towers.some(t => hit(r.foot, t))))
check('no rock stands in another', !rocks.some((r, i) => rocks.some((q, j) => j > i && hit(r.foot, q.foot))))
check('a rock leans, but does not close at the top', rocks.every(r => r.s[1] - r.s[0] - r.lean[0] - r.lean[1] > 3 && r.d - r.lean[2] - r.lean[3] > 5))
check('every opening lies inside its face, none over another', rocks.every(r => r.holes.every(([, a, b, lo, hi, sh], i) => a > 0 && b + Math.max(0, sh) < 1 && a + Math.min(0, sh) > 0 && lo > 0 && hi < 1 && a < b && lo < hi && r.holes.every(([, c, d, l2, h2], j) => j <= i || c > b + 0.02 || d < a - 0.02 || l2 > hi || h2 < lo))))
const loose = [...K.POOLS, K.WEDGE, oval([K.TUB[0], K.TUB[1], K.TUB[2], K.TUB[2]]), ...K.MOUNDS.map(oval)]
check('pools, lawns and roofs lie clear of towers, rocks and each other', !loose.some((P, i) => towers.some(t => hit(P, t)) || rocks.some(r => hit(P, r.foot)) || loose.some((Q, j) => j > i && hit(P, Q))), loose.map((P, i) => [towers.some(t => hit(P, t)) && 't', rocks.some(r => hit(P, r.foot)) && 'r', ...loose.map((Q, j) => j > i && hit(P, Q) && j)].filter(v => v !== false).map(v => i + ':' + v)).flat().join(' '))
check('and on the podium', loose.every(P => P.every(p => K.within(ring, p) || K.toEdge(ring, p) < 1)))
check('the cinema fills its corner of the outline', K.CINEMA.ring.filter(p => K.toEdge(ring, p) < 1.5).length >= 6)
check("the steps' foot lies on OSM's edge", Math.max(...K.SWEEP.slice(0, -1).map(p => K.toEdge(ring, p))) < 2.5)
const roads = read('data/roads.json'), marks = [...K.SWEEP, ...rocks.flatMap(r => r.foot.slice(0, 2))]; let near = Infinity
for (const r of roads.roads ?? roads) { const q = (r.p ?? r.pts ?? r.c ?? []).map(m); if (!q.some(p => Math.hypot(...p) < 300)) continue; for (let i = 0; i + 1 < q.length; i++) for (const p of marks) near = Math.min(near, K.toEdge([q[i], q[i + 1]], p)) }
check('steps and rocks keep off the roads', near > 3 && near < 60, `${near.toFixed(1)} m to the nearest road's middle`)
process.exit(bad ? 1 : 0)
