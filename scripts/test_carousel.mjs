#!/usr/bin/env node
// Checks the boulevard's castle carousel (data/landmarks.json, src/carouselCore.mjs):  node scripts/test_carousel.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/carouselCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).carousel, a = S.turn * Math.PI / 180
// lon, lat -> the carousel's own metres (x, z)
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const { N, BAY, TERRACE, WALL, PILLAR, PARAPET, ROOF, DECK, UPPER, DRUM, TOP, STAIRS, BEASTS, KIOSK, RAMP } = K, off = (p, q) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q)))
check('the ring is the terrace', S.ring.map(st).every(p => Math.abs(Math.hypot(...p) - TERRACE.r) < 0.15))
const front = st([S.at[0] - Math.sin(59 * Math.PI / 180) * 10 / 84815, S.at[1] - Math.cos(59 * Math.PI / 180) * 10 / 110540]); check('the entrance looks south-west', Math.abs(front[0]) < 0.1 && Math.abs(front[1] - 10) < 0.1, front.map(v => v.toFixed(2)))
check('the arches fit between the pillars', 2 * WALL.half + 2 * PILLAR.half <= BAY * WALL.r + 0.05 && 2 * WALL.half + 2 * PILLAR.half > BAY * WALL.r - 0.2, (BAY * WALL.r).toFixed(2))
check('an arch rises from its foot to the crown under the ledge', Math.abs(K.arch(0) - WALL.spring - WALL.rise) < 1e-9 && K.arch(WALL.half) === 0 && WALL.spring + WALL.rise + 0.33 < WALL.top)
const w = BAY / PARAPET.per * PARAPET.r, M = Array.from({ length: 101 }, (_, i) => K.merlon(i / 100 - 0.5, w)); check('the merlons are alike on both sides, highest in the middle', M.every((h, i) => Math.abs(h - M[100 - i]) < 1e-9 && h >= 0 && h <= M[50] + 1e-9), M[50].toFixed(2))
check('ten shields, one over each pillar, the guessed ones named', K.SHIELDS.length === N && new Set(K.SHIELDS).size === N && K.GUESS.every(k => K.SHIELDS.includes(k)))
check('the roof rises from behind the merlons', ROOF.r < PARAPET.r && ROOF.y < PARAPET.valley && ROOF.tip > PARAPET.valley + 3)
check('what turns clears the wall and the roof', DECK.r + 0.4 < WALL.r - WALL.thick && TOP.r < DECK.r && TOP.tip < ROOF.tip - 1 && TOP.y + 0.46 < ROOF.y + (ROOF.tip - ROOF.y) * (1 - TOP.r / ROOF.r) - 0.4)
check('the upper floor has head room under it and over it', UPPER.y - 0.34 - DECK.y > 2.1 && TOP.y - 0.24 - UPPER.y > 2)
check('the stairs can be climbed and meet the upper floor', (UPPER.y - DECK.y) / STAIRS.n < 0.22 && STAIRS.from < DECK.r && STAIRS.to < UPPER.r)
const size = { horse: 0.95, giraffe: 0.8, pig: 0.72, tub: 0.83 }, side = { horse: 0.22, giraffe: 0.2, pig: 0.28, tub: 0.83 }
check('the beasts stand on their floors', BEASTS.every(b => b.r - side[b.kind] > DRUM && b.r + side[b.kind] < (b.y > 1 ? UPPER.r : DECK.r) + 0.01), BEASTS.length + ' beasts')
const close = BEASTS.flatMap((b, i) => BEASTS.slice(i + 1).filter(c => c.y === b.y && (Math.abs(c.r - b.r) < 0.5 ? off(b.a, c.a) * Math.min(b.r, c.r) < size[b.kind] + size[c.kind] : Math.abs(c.r - b.r) < side[b.kind] + side[c.kind])).map(c => b.kind + '-' + c.kind + ' ' + (off(b.a, c.a) * b.r).toFixed(2))); check('no beast runs into another', !close.length, close.slice(0, 4))
check('no beast stands in the stairs', BEASTS.every(b => STAIRS.at.every(s => off(b.a, s) * b.r > STAIRS.wide / 2 + Math.min(0.3, size[b.kind]) || b.r + 0.3 < STAIRS.to)))
check('the booth stands off the terrace and beside the ramp', Math.hypot(...KIOSK.at) - KIOSK.r > TERRACE.r && KIOSK.at[0] - KIOSK.r > RAMP.x[1] - 0.001 && Math.hypot(RAMP.x[1], RAMP.z[0]) < TERRACE.r + 0.05 && RAMP.z[1] > TERRACE.r)
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const plot = [[-15.2, -15.2], [15.2, -15.2], [15.2, 18.6], [-15.2, 18.6]], hits = r => r.some(p => inside(p, plot)) || plot.some(p => inside(p, r))
check('no building stands in it', !JSON.parse(read('data/buildings.json')).buildings.some(b => hits(b.r.map(st))))
const g = JSON.parse(read('data/buildings_gba.json')); check('no satellite house stands in it', !g.buildings.some(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return q.length > 2 && hits(q) }))
const R = JSON.parse(read('data/roads.json')), from = (p, q) => { const d = [q[0] - p[0], q[1] - p[1]], k = Math.max(0, Math.min(1, -(p[0] * d[0] + p[1] * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(p[0] + d[0] * k, p[1] + d[1] * k) }
const near = Math.min(...R.paths.flatMap(p => p.p.slice(1).map((q, i) => from(st(p.p[i]), st(q))))); check('no footpath crosses the terrace', near > TERRACE.r + 0.6, near.toFixed(2))
const P = R.plazas.filter(p => p.own === 'carousel'); check('its plaza is laid once, open where the terrace stands', P.length === 1 && inside([0, 18], P[0].r.map(st)) && P[0].i.length === 1 && P[0].i[0].map(st).every(p => Math.abs(Math.hypot(...p) - TERRACE.r - 0.1) < 0.15))
check('the downloaded model is gone', !read('data/warehouse.json').includes('"boulevard_carousel"') && !existsSync(here('data/models/wh_boulevard_carousel.glb')) && !(read('index.html') + read('README.md')).includes('a24b5f02dfb59d092a3a2d6c0c07d411'))
process.exit(bad ? 1 : 0)
