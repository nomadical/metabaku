// Checks the relief front of Nizami 50 (src/nizami50Core.mjs): node scripts/test_nizami50.mjs
import fs from 'node:fs'
import * as K from '../src/nizami50Core.mjs'
import { SKIN } from '../src/reliefKitCore.mjs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const doc = JSON.parse(fs.readFileSync(new URL('../data/buildings.json', import.meta.url))), H = N.HOUSES.find(h => h.relief === 'n50')
const ring = doc.buildings.map(b => b.r.slice(0, -1).map(N.toLocal)).find(P => N.inside(H.at, P))
ok('the house is on the map', !!ring)
ok('its walls end where the map has corners', [K.A, K.B, K.C, K.D].every(p => ring.some(q => far(p, q) < 0.2)))
ok('the strip starts and ends at them', far(K.bend(0).p, K.A) < 1e-6 && far(K.bend(K.END).p, K.D) < 1e-6)
let jump = 0, turn = 0, off = 0, hidden = 0
for (let x = 0.05; x <= K.END; x += 0.05) { const a = K.bend(x - 0.05), b = K.bend(x); jump = Math.max(jump, Math.abs(far(a.p, b.p) - 0.05)); turn = Math.max(turn, Math.acos(Math.min(1, a.n[0] * b.n[0] + a.n[1] * b.n[1]))); off = Math.max(off, N.edgeDist(b.p, ring)); const s = [b.p[0] + b.n[0] * SKIN, b.p[1] + b.n[1] * SKIN]; if (N.inside(s, ring)) hidden++ }
ok('it is unbroken and turns smoothly', jump < 1e-3 && turn < 0.02, [jump, turn])
ok('it keeps to the house\'s wall', off < 0.6, off)
ok('and the wall behind never shows through it', !hidden, hidden)
ok('the corners of the map are behind it', ring.filter(q => far(q, K.B) < 8).every(q => { let d = 1e9, best; for (let x = K.ARC0 - 3; x < K.ARC1 + 3; x += 0.02) { const b = K.bend(x); if (far(b.p, q) < d) { d = far(b.p, q); best = b } } return (q[0] - best.p[0]) * best.n[0] + (q[1] - best.p[1]) * best.n[1] < SKIN - 0.03 }))
const O = K.openings()
ok('no two openings overlap', !O.some((a, i) => O.some((b, j) => j > i && a.x0 < b.x1 + 0.1 && b.x0 < a.x1 + 0.1 && a.y0 < b.y1 + 0.1 && b.y0 < a.y1 + 0.1)))
ok('all are on the strip and under the cornice', O.every(o => o.x0 > 0 && o.x1 < K.END && o.y1 < K.FLOORS[4]))
process.exit(bad ? 1 : 0)
