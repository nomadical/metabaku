#!/usr/bin/env node
// Checks Baku Business Centre (data/landmarks.json, src/businessCentreCore.mjs):  node scripts/test_business_centre.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/businessCentreCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).businessCentre, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), mid = r => { const q = r.slice(0, -1); return [0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)) }
const gone = all.filter(r => same(r, S.ring) || inside(mid(r), S.ring)); check("the ring is OSM's outline and leaves out that building alone", gone.length === 1 && same(gone[0], S.ring), `${gone.length}`)
const O = S.ring.map(st), off = O.filter(p => p[1] < -12).map(([x, z]) => Math.abs(Math.abs(x) - K.half(z))); check("the roof follows OSM's outline to 1 m", Math.max(...off) < 1, Math.max(...off).toFixed(2))
check('and is as long as it', Math.abs(Math.min(...O.map(p => p[1])) - K.ENDS[1]) < 0.5 && Math.abs(Math.max(...O.map(p => p[1])) - K.DRUM.z) < 0.8)
const Z = Array.from({ length: 56 }, (_, i) => K.START - i), E = K.END
check('the glass stays under the roof and over the foot', Z.every(z => K.glass(z) > 0 && K.over(z) < K.STRIP && K.soffit(z, K.over(z)) > K.plinth(z) + 3))
check('the foot stands on the falling plaza', Z.every(z => K.plinth(z) > K.fall(z) + 0.3))
check('the storeys are near 3 m', K.LEVELS.every((v, i, A) => !i || (v - A[i - 1] > 2.6 && v - A[i - 1] < 3.2)) && K.LEVELS[0] === E.y0)
check('the leaning wall ends under the roof', E.y1 < K.soffit(E.top, K.STRIP / 2) + 0.6 && E.y1 > E.band && E.top < E.foot, `${E.y1} ${K.soffit(E.top, K.STRIP / 2).toFixed(1)}`)
check('the terrace lies under a metre over the plaza', E.y0 - K.fall(-67.5) > 0.3 && E.y0 - K.fall(-67.5) < 1.1, (E.y0 - K.fall(-67.5)).toFixed(2))
check('the columns stand under the ring, not through it', K.COLS.every(([x, z]) => z < K.FRONT ? x < K.half(z) : x + K.COL < K.half(z) && x - K.COL > K.half(z) - K.STRIP - 0.3) && K.COLS.every(([, z]) => z < E.top))
check('one walks under the lowest edge upright', K.high(K.ENDS[1]) - K.THICK[1] - K.fall(K.ENDS[1]) > 7)
check("the gateway's top falls backwards and ends over the roof", K.drumTop(K.DRUM.back) > K.high(K.DRUM.back) + 1 && K.drumTop(0) > K.drumTop(-5))
check('the round window fits its front', K.OVAL.a < K.DRUM.half - 2 && K.OVAL.y + K.OVAL.b < K.drumTop(K.drumZ(K.OVAL.a)) - 1 && K.OVAL.y - K.OVAL.b > K.ARCH.top)
check('the skylight fits its top', K.SKY.z + K.SKY.b < K.drumZ(K.SKY.a) && K.SKY.z - K.SKY.b > K.DRUM.back)
check('the niche narrows inwards', K.NICHE.w < K.ARCH.w && K.NICHE.top < K.ARCH.top && K.NICHE.z < K.drumZ(K.ARCH.w) && K.NICHE.leaf > 2)
check('the pale walls clear the tower and the roof', K.bladeAt(0)[0] > K.DRUM.half + 0.3 && [0.3, 0.5, 0.7, 0.9, 1].every(t => { const [x, z] = K.bladeAt(t); return x > K.glass(z) }))
const near = r => r.map(st), own = O; check('no other building is touched', !all.some(r => !same(r, S.ring) && (near(r).some(p => inside(p, own)) || own.some(p => inside(p, near(r))))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return q.length > 2 && (q.some(p => inside(p, own)) || own.some(p => inside(p, q))) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"biznes_merkezi"') && !existsSync(here('data/models/wh_biznes_merkezi.glb')) && !/Business Centre: (<a|\[model)/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
