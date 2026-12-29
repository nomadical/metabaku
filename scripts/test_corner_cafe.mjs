// node scripts/test_corner_cafe.mjs: the house on the corner of Fountains Square and the lane (src/cornerCafeCore.mjs)
import { readFileSync } from 'node:fs'
import * as C from '../src/cornerCafeCore.mjs'
import { HOUSES, SEEN, PAVED, TERRACES, street, toLocal, inside, edgeDist, prepare, solids } from '../src/nizamiCore.mjs'
let bad = 0
const ok = (name, yes) => { console.log(yes ? 'ok  ' : 'FAIL', name); if (!yes) bad++ }
const read = () => JSON.parse(readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const plan = read().find(b => inside([119, 141], b.r.map(toLocal))).r.slice(0, -1).map(toLocal), holes = [...C.ground, ...C.windows, C.NICHE], [c0, c1] = C.ARCS[0]
ok("both fronts lie on the plan's", C.WALLS.every(w => [0.02, 0.5, 0.98].every(u => edgeDist(w[0].map((v, i) => v + (w[1][i] - v) * u), plan) < 0.3)) && `${C.WALLS[0][1]}` === `${C.WALLS[1][0]}`)
ok('laid out on the strip where they stand on the wall', holes.every(h => far(C.bend(h.x).p, C.place(h.side, h.u, 0)) < 0.02))
const apart = (L, gap) => L.every((a, i) => L.every((b, j) => j <= i || a.x1 + gap <= b.x0 || b.x1 + gap <= a.x0)); ok('openings stand apart', apart(C.ground, 0.9) && apart([...C.windows, C.NICHE], 0.4))
ok('within the fronts, none in the round corner', holes.every(h => h.x0 > 0.3 && h.x1 < C.END - 0.3 && (h.x1 < c0 || h.x0 > c1)))
ok('five arches and five pairs of windows on the square, a pair over each', C.ground.filter(h => !h.side).length === 5 && C.windows.filter(w => !w.side).length === 10 && C.ground.filter(h => !h.side).every((h, i) => Math.abs((C.windows[2 * i].x + C.windows[2 * i + 1].x) / 2 - h.x) < 0.01))
ok('storeys do not run into each other', C.ground.every(h => h.y1 < C.Y.ledge - 0.4) && C.windows.every(w => w.y0 > C.Y.f2 && w.y1 < C.Y.cornice))
ok('piers stand between the openings, clear of the corner', C.PIERS.every(([a, b]) => b > a && holes.every(h => h.x1 <= a + 0.02 || h.x0 >= b - 0.02) && (b < c0 + 0.02 || a > c1 - 0.02)))
ok('a pair of windows gives on to every balcony', C.BALCONIES.every(b => C.windows.filter(w => w.x > b.x0 && w.x < b.x1).length >= 2)); ok('rain pipes miss openings and balconies', C.PIPES.every(x => holes.every(h => x < h.x0 - 0.1 || x > h.x1 + 0.1) && C.BALCONIES.every(b => x < b.x0 - 0.05 || x > b.x1 + 0.05)))
ok('the canopy covers its door and hangs under the windows', C.CANOPY.w > 3 && C.CANOPY.y0 > C.Y.arch + 0.3 && C.CANOPY.y1 + 0.6 < C.Y.sill); ok('the terrace has its posts in order', C.TERRACE.posts.every((x, i, P) => !i || (x - P[i - 1] > 1.5 && x - P[i - 1] < 4.2)))
// ---- what the city makes of it
const H = HOUSES.find(H => inside(H.at, plan)), W = H.walls.filter(w => w.relief); ok('nizamiCore.mjs knows both fronts', W.length === 2 && W.every((w, k) => `${w.a}` === `${C.WALLS[k][0]}` && `${w.b}` === `${C.WALLS[k][1]}` && w.bays.length === C.ground.filter(h => h.side === k).length)); ok('its names are on the list of places', W.every(w => w.bays.every(b => !b.name || SEEN.includes(b.name))))
for (const relief of [true, false]) { const F = []; prepare(read(), F, { relief }); const f = F.find(f => far(toLocal(f.at), H.at) < 0.1); ok(relief ? 'plain windows give way to the relief on both' : 'on phones they stay', [[113, 133], [130.05, 122]].every(p => { const r = f.faces.find(q => far(toLocal(q.at), p) < 0.1).rows.join(''); return relief ? /^\.+$/.test(r) : /r/.test(r) })) }
const S = solids().filter(s => C.solids().some(([P]) => `${P[0]}` === `${s.P[0]}`)), free = p => !inside(p, plan) && !S.some(s => inside(p, s.P))
ok('one bumps into the boxes of flowers', S.length === C.PLANTERS.length && !free(C.place(1, 4, 0.8))); ok('and gets to both doors, along both fronts', [[0, C.ground[2].u, 0.4], [1, C.ground[7].u, 0.4], [0, 0.8, 1.5], [0, 8, 1.8], [0, 32, 1.5], [1, 1, 1.5], [1, 19, 1.5]].every(q => free(C.place(...q)))); ok('on paving', [[0, 3, 1], [0, 16, 2], [0, 32, 2], [1, 3, 2]].every(q => inside(C.place(...q), PAVED)))
ok('no lamp stands among the tables', street().every(s => !TERRACES.some(({ a, b, from, to, depth }) => { const l = far(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], d = [s.p[0] - a[0], s.p[1] - a[1]], u = d[0] * t[0] + d[1] * t[1], z = d[0] * t[1] - d[1] * t[0]; return u > from - 0.4 && u < to + 0.4 && z > 0 && z < depth + 1 })))
const src = readFileSync(new URL('../src/cornerCafe.mjs', import.meta.url), 'utf8'), known = src.match(/CORNER_NAMES = (\[.*\])/)[1], used = [...src.matchAll(/'([^']+)', '(bare|khan)'\)/g)].map(m => `['${m[1]}', '${m[2]}']`); ok('every lettering is drawn beforehand', used.length > 2 && used.every(u => known.includes(u)))
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
