// Checks the relief front of the two houses over the arcade (src/arcadeHousesCore.mjs): node scripts/test_arcade_houses.mjs
import fs from 'node:fs'
import * as K from '../src/arcadeHousesCore.mjs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const doc = JSON.parse(fs.readFileSync(new URL('../data/buildings.json', import.meta.url))), H = N.HOUSES.filter(h => h.relief === 'arcade')
const rings = H.map(h => doc.buildings.map(b => b.r.slice(0, -1).map(N.toLocal)).find(P => N.inside(h.at, P)))
ok('both houses are on the map', rings.length === 2 && rings.every(Boolean))
const corners = [...K.WEST, ...K.CUT, ...K.NIZAMI, ...K.EAST]
ok('the walls end where the map has corners', corners.every(p => rings.flat().some(q => far(p, q) < 0.2)))
ok('the two houses meet where the strip changes house', far(K.bend(K.JOIN).p, K.PARTY) < 0.1, K.bend(K.JOIN).p)
let jump = 0, off = 0
for (let x = 0.05; x <= K.END; x += 0.05) { const a = K.bend(x - 0.05), b = K.bend(x); jump = Math.max(jump, Math.abs(far(a.p, b.p) - 0.05)); off = Math.max(off, Math.min(...rings.map(r => N.edgeDist(b.p, r)))) }
ok('the strip is unbroken', jump < 2e-3, jump)
ok('it keeps to the houses\' walls', off < 0.25, off)
const A = K.arches(), O = [...A.map(a => ({ x0: a.x - a.w / 2, x1: a.x + a.w / 2 }))].sort((p, q) => p.x0 - q.x0)
ok('no two arches touch', O.every((o, i) => !i || o.x0 - O[i - 1].x1 > 0.3))
// whoever walks through an arch must meet no pier that is not drawn, and the other way round
const S = N.solids().filter(s => s.top > 3 && s.bottom < 1), into = (x, d) => { const { p, n } = K.bend(x); return [p[0] - n[0] * d, p[1] - n[1] * d] }
ok('one can walk through the middle of every arch', A.every(a => !S.some(s => N.inside(into(a.x, 0.25), s.P))), A.filter(a => S.some(s => N.inside(into(a.x, 0.25), s.P))).map(a => a.x))
ok('the piers along Nizami are solid', O.slice(1).every((o, i) => { const x = (o.x0 + O[i].x1) / 2; return x < K.on(2, 1) || x > K.CORNER - 1 || S.some(s => N.inside(into(x, 0.25), s.P)) }))
const W = K.windows()
ok('no two windows overlap', W.every((w, i) => !i || w.x - w.w / 2 - (W[i - 1].x + W[i - 1].w / 2) > 0.3))
const B = K.balconies().sort((p, q) => p.x0 - q.x0)
ok('every door has a balcony, no balcony meets another', W.filter(w => w.door).every(w => B.some(b => w.x - w.w / 2 > b.x0 && w.x + w.w / 2 < b.x1)) && B.every((b, i) => !i || b.x0 > B[i - 1].x1 + 0.5))
process.exit(bad ? 1 : 0)
