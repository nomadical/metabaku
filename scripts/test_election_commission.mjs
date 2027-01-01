#!/usr/bin/env node
// Checks the Central Election Commission (data/landmarks.json, src/electionCommissionCore.mjs):  node scripts/test_election_commission.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/electionCommissionCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).electionCommission, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84800, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r)
check('the ring is an outline of OSM', all.filter(r => same(r, S.ring)).length === 1)
const n = K.NOTCH, B = [[-K.HALF, 0], [K.HALF, 0], [K.HALF, -K.DEEP], [n.half, -K.DEEP], [n.half, n.z], [-n.half, n.z], [-n.half, -K.DEEP], [-K.HALF, -K.DEEP]], O = S.ring.map(st), off = B.map(p => Math.min(...O.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))
check("every corner is the outline's", Math.max(...off) < 0.8, Math.max(...off).toFixed(2))
const apart = (C, h) => C.every((c, i) => !i || c - h > C[i - 1] + h)
check('the windows of a projecting block stand apart, inside it', apart(K.X, K.W + 0.3) && K.X[0] - K.W > K.PORCH.half && K.X[1] + K.W < K.BLOCK[1])
check('a column stands on both sides of each window, none before it', K.X.every((x, i) => K.COLUMNS[2 * i] + 0.46 < x - K.W && K.COLUMNS[2 * i + 1] - 0.46 > x + K.W) && K.ENDCOLS[0] + 0.46 < K.XE - K.WE && K.ENDCOLS[1] - 0.46 > K.XE + K.WE)
check('the corner block holds its window, the sunk strip lies between', K.STRIP[0] === K.BLOCK[1] && K.XE - K.WE > K.STRIP[1] + 0.5 && K.XE + K.WE < K.HALF && K.STRIP[2] < K.END)
for (const [name, p] of Object.entries({ foot: K.FOOT, middle: K.MIDDLE, head: K.HEAD })) check(`${name}: plain window under the tall one, both under the cornice`, p.plain[0] < p.plain[1] && p.plain[1] < p.tall[0] && p.tall[1] + 0.3 < p.cornice[0] && p.cornice[0] < p.cornice[1])
check('the three parts stand on each other', K.FOOT.cornice[1] < K.MIDDLE.plain[0] && K.MIDDLE.cornice[1] < K.HEAD.plain[0] && K.HEAD.low[1] < K.HEAD.lowCornice[0] && K.HEAD.lowCornice[1] < K.PENT.cornice[0] && K.HEAD.cornice[1] < K.ATTIC.foot)
const P = K.PORCH; check('three arches side by side, a column between each two', P.arches.every((c, i) => !i || c - P.arch > P.arches[i - 1] + P.arch) && P.cols.every((c, i) => Math.abs(c - (P.arches[i] + P.arches[i + 1]) / 2) < 0.05) && P.arches[2] + P.arch < P.half && P.spring + P.rise < K.FOOT.cornice[0])
const A = K.pointed(1, 1.3, 8); check('the pointed arch: foot to foot, its peak in the middle, a point and not a round', Math.abs(A[0][0] + 1) < 1e-9 && Math.abs(A.at(-1)[0] - 1) < 1e-9 && Math.abs(A[0][1]) < 1e-9 && Math.abs(A[8][0]) < 1e-9 && Math.abs(A[8][1] - 1.3) < 1e-9 && A[8][1] - A[7][1] > 0.05)
check('seven windows along each side', K.side(0) < K.END - K.W && K.side(K.SIDES - 1) > -K.DEEP + K.W && Math.abs(K.side(0) - K.side(1)) > 2 * K.W + 1)
check('the windows of the back stand inside blocks and notch', K.BACK.every(x => x - K.BACKW > n.half && x + K.BACKW < K.HALF) && K.SUNK[1] + K.BACKW < n.half); check('the annexe starts in the notch, ends under the first cornice', K.ANNEXE.x[0] >= -n.half - 0.3 && K.ANNEXE.top < K.FOOT.cornice[1] && K.ANNEXE.z < -K.DEEP)
check('the name can be written', line(K.NAME.replace('Ç', 'C')).w > 0)
const Q0 = [...B, [K.ANNEXE.x[0], K.ANNEXE.z], [K.ANNEXE.x[1], K.ANNEXE.z]], touches = Q => Q.some(p => inside(p, B)) || Q0.some(p => inside(p, Q)); check('no other building is touched', !all.filter(r => !same(r, S.ring)).some(r => touches(r.map(st))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return touches(q) })
check('no satellite house touches it', hit.length === 0, `${hit.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"central_election_commission"') && !existsSync(here('data/models/wh_central_election_commission.glb')) && !/153fa54995c30be9/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
