#!/usr/bin/env node
// Checks the Mirvari café (data/landmarks.json, src/mirvariCore.mjs):  node scripts/test_mirvari.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/mirvariCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).mirvari, a = S.turn * Math.PI / 180
// lon, lat -> the café's own metres (x, z)
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const { DECK, SHELL, TOWER, STAIR, PERGOLAS, TREES, TABLES, BAR } = K, H = DECK.half, w = Math.PI / SHELL.n
const O = S.ring.map(st); check('the ring is the terrace', O.every(([x, z]) => Math.abs(Math.abs(x) - H) < 0.4 && Math.abs(Math.abs(z) - H) < 0.4))
check('a petal rises from the middle to its tip', Math.abs(K.rise(0, 0) - SHELL.mid) < 1e-9 && Math.abs(K.rise(SHELL.tip[0], 0) - SHELL.tip[1]) < 1e-9)
check('its valleys come down to the terrace at the feet', Math.abs(K.rise(SHELL.foot * Math.cos(w), SHELL.foot * Math.sin(w))) < 1e-6 && Math.abs(K.edge(w) - SHELL.foot) < 0.02 && Math.abs(K.edge(0) - SHELL.tip[0]) < 0.02)
const E = Array.from({ length: 21 }, (_, i) => { const t = w * i / 20, r = K.edge(t); return [r, K.rise(r * Math.cos(t), r * Math.sin(t))] })
check('its edge falls steadily from the tip to the feet', E.every(([r, h], i) => !i || (r < E[i - 1][0] && h < E[i - 1][1])) && E.every(([, h]) => h > -0.01))
check('the feet stand on the terrace', Array.from({ length: SHELL.n }, (_, i) => (i + 0.5) * 2 * w).every(f => Math.max(Math.abs(Math.cos(f)), Math.abs(Math.sin(f))) * SHELL.foot < H - 0.3))
check('one walks in under every petal upright', K.rise(SHELL.foot, 0) > 2.5 && K.rise(SHELL.foot, 1.2) > 2.2)
// the shell at a place on the terrace: the petal over it
const over = (x, z) => { const t = Math.atan2(z, x), k = Math.round(t / (2 * w)) * 2 * w, r = Math.hypot(x, z); return r < K.edge(t - k) ? K.rise(r * Math.cos(t - k), r * Math.sin(t - k)) : Infinity }
check('nobody sits with the head in the shell', TABLES.every(([x, z]) => [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].every(([i, j]) => over(x + i, z + j) > 1.4)), Math.min(...TABLES.map(([x, z]) => over(x, z))).toFixed(2))
check('the tables stand on the terrace, clear of one another, the bar and the stair', TABLES.every(([x, z], i) => Math.abs(x) < H - 1 && Math.abs(z) < H - 1 && TABLES.every((q, j) => j <= i || Math.hypot(q[0] - x, q[1] - z) > 1.9) && (x < BAR[0] - 0.9 || x > BAR[1] + 0.9 || z > BAR[3] + 0.9) && !(x > H - 1.8 && z > STAIR.z[0] && z < STAIR.z[1])))
check('the bar has head room', over(BAR[0], BAR[3]) > 2 && over(BAR[1], BAR[3]) > 2)
check('the stair can be climbed', DECK.y / STAIR.n > 0.14 && DECK.y / STAIR.n < 0.18 && STAIR.tread >= 0.28)
check('the chimney stands clear of the terrace, the stair and the shell', TOWER.x[0] > H && TOWER.z[1] < STAIR.z[0] - 0.14 && TOWER.top > DECK.y + SHELL.tip[1])
check('the pergolas stand clear of the terrace and one another', PERGOLAS.every(([x0, x1, z0, z1], i) => z0 > H && z1 < TREES.z - 1.2 && x1 > x0 && (!i || x0 > PERGOLAS[i - 1][1])))
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const plot = [[-9.4, -8.4], [14.6, -8.4], [14.6, 17], [-9.4, 17]], hits = r => r.some(p => inside(p, plot)) || plot.some(p => inside(p, r))
check('no building stands in it', !JSON.parse(read('data/buildings.json')).buildings.some(b => hits(b.r.map(st))))
const g = JSON.parse(read('data/buildings_gba.json')); check('no satellite house stands in it', !g.buildings.some(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return q.length > 2 && hits(q) }))
check('the downloaded model is gone', !read('data/warehouse.json').includes('"mirvari_kafesi"') && !existsSync(here('data/models/wh_mirvari_kafesi.glb')) && !(read('index.html') + read('README.md')).includes('5970b54bdc238b0228d9312cf8e19ede'))
process.exit(bad ? 1 : 0)
