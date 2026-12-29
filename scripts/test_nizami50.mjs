// Checks the relief front of Nizami 50 (src/nizami50Core.mjs): node scripts/test_nizami50.mjs
import fs from 'node:fs'
import * as K from '../src/nizami50Core.mjs'
import { SKIN } from '../src/reliefKitCore.mjs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const doc = JSON.parse(fs.readFileSync(new URL('../data/buildings.json', import.meta.url))), H = N.HOUSES.find(h => h.relief === 'n50')
const rings = doc.buildings.map(b => b.r.slice(0, -1).map(N.toLocal)), own = rings.find(P => N.inside(H.at, P)), next = rings.find(P => N.inside(N.HOUSES.find(h => h.relief === 'wing').at, P)), ring = own && next && [...own, ...next]
ok('the house is on the map', !!ring)
ok('its walls end where the map has corners', [K.A, K.B, K.C, K.D].every(p => ring.some(q => far(p, q) < 0.2)))
ok('the strip starts and ends at them', far(K.bend(0).p, K.A) < 1e-6 && far(K.bend(K.END).p, K.D) < 1e-6)
let jump = 0, turn = 0, off = 0, hidden = 0
for (let x = 0.05; x <= K.END; x += 0.05) { const a = K.bend(x - 0.05), b = K.bend(x); jump = Math.max(jump, Math.abs(far(a.p, b.p) - 0.05)); turn = Math.max(turn, Math.acos(Math.min(1, a.n[0] * b.n[0] + a.n[1] * b.n[1]))); off = Math.max(off, Math.min(N.edgeDist(b.p, own), N.edgeDist(b.p, next))); const s = [b.p[0] + b.n[0] * SKIN, b.p[1] + b.n[1] * SKIN]; if (N.inside(s, own) || N.inside(s, next)) hidden++ }
ok('it is unbroken and turns smoothly', jump < 1e-3 && turn < 0.02, [jump, turn])
ok('it keeps to the house\'s wall', off < 0.6, off)
ok('and the wall behind never shows through it', !hidden, hidden)
ok('the corners of the map are behind it', ring.filter(q => far(q, K.B) < 8).every(q => { let d = 1e9, best; for (let x = K.ARC0 - 3; x < K.ARC1 + 3; x += 0.02) { const b = K.bend(x); if (far(b.p, q) < d) { d = far(b.p, q); best = b } } return (q[0] - best.p[0]) * best.n[0] + (q[1] - best.p[1]) * best.n[1] < SKIN - 0.03 }))
const O = K.openings()
ok('no two openings overlap', !O.some((a, i) => O.some((b, j) => j > i && a.x0 < b.x1 + 0.1 && b.x0 < a.x1 + 0.1 && a.y0 < b.y1 + 0.1 && b.y0 < a.y1 + 0.1)))
ok('all are on the strip and under the cornice', O.every(o => o.x0 > 0 && o.x1 < K.END && o.y1 < K.FLOORS[4]))
const low = [...K.WING.x.map((x, i) => { const w = K.BAYS[13 + i].axis ? 2.3 : K.WING.w; return [x - w / 2, x + w / 2] }), [K.WING.door - 0.48, K.WING.door + 0.48]].sort((a, b) => a[0] - b[0])
ok('the wing has a shop or a doorway in every bay, with wall between them', N.WING_BAYS.length === K.WING.x.length && N.WING_BAYS.every((b, i) => i === K.WING.flowers ? b.kind === 'flowers' : (b.t === 'portal') === !!K.BAYS[13 + i].axis) && low.every(([a], i) => !i || a - low[i - 1][1] > 0.35), low)
{ const x = K.WING.x[4], d = x - K.STRIP.on(1, 0), L = far(K.WING_AT, K.D); ok('glass and wall of the wing are measured from the same place', far(K.bend(x).p, K.WING_AT.map((v, i) => v + (K.D[i] - v) * d / L)) < 0.01) }
ok('balcony brackets have wall behind them or are left out', K.carried(0, 3.5, 4.58, [{ x0: -1.15, x1: 1.15, y0: 0, y1: 3.75 }]) && !K.carried(0, 3.5, 4.58, [{ x0: -1.75, x1: 1.75, y0: 0, y1: 3.98 }]))
process.exit(bad ? 1 : 0)
