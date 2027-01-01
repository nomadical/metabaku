#!/usr/bin/env node
// Checks Baku Palace by the Gagarin bridge (data/landmarks.json, src/bakuPalaceCore.mjs):  node scripts/test_baku_palace.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/bakuPalaceCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8'), near = (v, w, d) => Math.abs(v - w) < d
const S = JSON.parse(read('data/landmarks.json')).bakuPalace, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84800, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] } // [x, z] of the house's frame
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r)
check('the ring is an outline of OSM', all.filter(r => same(r, S.ring)).length === 1)
const E = -K.LEG - K.LONG, T = -K.LEG - K.TIP, D = -K.DEEP, L = [[-K.LEG, 0], [0, -K.LEG], [0, T], [D, T], [D, D], [T, D], [T, 0]], O = S.ring.map(st), off = L.map(p => Math.min(...O.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))
check("every corner is the outline's", Math.max(...off) < 1.3, off.map(v => v.toFixed(2)).join(' '))
check('the two fronts are equally long, so that one drawing serves both', near(Math.hypot(O[1][0] - O[0][0], 0), Math.hypot(0, O[3][1] - O[2][1]), 1.5))
const row = [K.LOGGIA, ...K.WINDOWS, K.SMALL[0], K.SLIT, K.STRIP.fins[0], K.STRIP.fins[1], K.SMALL[1], K.LAST, [K.CORNER, K.LONG]]
check('pier, balconies, windows, fins and end stand in order along the front', K.PIER <= K.LOGGIA[0] && row.every((p, i) => p[0] < p[1] && (!i || p[0] >= row[i - 1][1])) && K.LONG < K.TIP)
check('a window fits its storey under the next slab', K.sill(1) + K.WIN < K.floor(2) - K.SLAB.thick && K.LOW.up + K.LOW.high < K.WIN)
check('dark bands and glass follow each other up to the first slab', K.BELT[0][0] === K.GROUND && K.BELT[0][1] === K.RIBBON[0][0] && K.RIBBON[0][1] === K.BELT[1][0] && K.BELT[1][1] === K.RIBBON[1][0] && K.RIBBON[1][1] < K.FIRST - K.SLAB.thick)
check('the roof steps down from the corner to the ends, over the twelve rows', K.STEPS.every(([s, n], i) => !i || (s > K.STEPS[i - 1][0] && n < K.STEPS[i - 1][1])) && K.STEPS.at(-1)[1] === K.ROWS + 1 && K.STEPS.at(-1)[0] === K.LONG)
check("the posts of the open storeys stand apart, two at the roof's steps", K.POSTS.every((p, i) => p[0] < p[1] && (!i || p[0] > K.POSTS[i - 1][1] + 0.5)) && [0, 1].every(i => K.POSTS.some(p => near(p[1], K.STEPS[i][0], 1e-9))))
check('the cap stands over the top roof, the spires over the cap', K.CAP[1] > K.floor(16) && K.CAP[0] < K.floor(16) && K.SPIRE > K.CAP[1])
const M = K.MUSEUM, foot = [M.bank, M.blank, M.poster, ...M.crossed.slice(0, 3), [K.STRIP.fins[0][0], K.STRIP.fins[1][1]], ...M.crossed.slice(3)].map(p => [...p]); foot.at(-2)[0] = Math.max(foot.at(-2)[0], foot.at(-3)[1])
check('the museum: its bays stand in order, the door in the widest', foot.every((p, i) => p[0] < p[1] && (!i || p[0] >= foot[i - 1][1] - 1e-9)) && M.door[0] > M.crossed[1][0] && M.door[1] < M.crossed[1][1] && M.high < K.GROUND)
const name = line('BAKU PALACE').w * (K.SIGN[1] - K.SIGN[0]); check('the name fits the cut corner', name > 1 && name < K.LEG * Math.SQRT2 - 0.8, name.toFixed(2))
const B = L.map(([x, z]) => [Math.max(x, E), Math.max(z, E)]), others = all.filter(r => !same(r, S.ring)); check('no other building is touched', !others.some(r => { const Q = r.map(st); return Q.some(p => inside(p, B)) || B.some(p => inside(p, Q)) }))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return q.some(p => inside(p, B)) || B.some(p => inside(p, q)) })
check('no satellite house touches it', hit.length === 0, `${hit.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"bldg_c894"') && !existsSync(here('data/models/wh_bldg_c894.glb')) && !/c894cb02c8f17ea6/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
