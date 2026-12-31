#!/usr/bin/env node
// Checks the State Migration Service (data/landmarks.json, src/migrationServiceCore.mjs):  node scripts/test_migration_service.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/migrationServiceCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8'), near = (v, w, d) => Math.abs(v - w) < d
const S = JSON.parse(read('data/landmarks.json')).migrationService, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84805, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r)
check('the ring is an outline of OSM', all.filter(r => same(r, S.ring)).length === 1)
const O = S.ring.map(st), xs = O.map(p => p[0]), zs = O.map(p => p[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
check('the front is as long as the outline', near(x1 - x0, 2 * K.HALF, 1.5) && near(x0 + x1, 0, 1), `${x0.toFixed(2)} ${x1.toFixed(2)}`)
check('and the building as deep', near(z1 - z0, K.DEEP + K.PORTAL.out, 1.5) && near(z1, K.PORTAL.out / 2, 1.5), `${z0.toFixed(2)} ${z1.toFixed(2)}`)
const last = K.ARCHES.at(-1); check('the arches keep clear of the portal and the corner', K.ARCHES[0] - K.ARCH.half > K.PORTAL.half && last + K.ARCH.half < K.HALF - 0.5)
check('twin windows do not touch', K.WIN.off * 2 > K.WIN.w + 0.4 && K.PITCH - 2 * K.WIN.off > K.WIN.w + 0.4)
check('the storeys lie between band and cornice', K.SILLS[0] > K.BAND[1] && K.SILLS.at(-1) + K.WIN.h + 0.9 < K.CORNICE[0] + 0.1 && K.SILLS.every((v, i, A) => !i || near(v - A[i - 1], 3.47, 0.05)))
check('the tall window ends under the small one', K.TALL.spring + K.TALL.half < K.TALL.sill && K.TALL.up.spring + K.TALL.up.half < K.CORNICE[0])
check('the portal stands over the roof', K.PORTAL.crown[0] > K.RAIL && K.ARC.spring + K.ARC.half < K.PORTAL.crown[0]); check('its columns stand in the open, in order', K.PORTAL.cols.every((v, i, A) => v - K.PORTAL.r > K.PORTAL.open && v + K.PORTAL.r < K.PORTAL.half && (!i || v - A[i - 1] > 2 * K.PORTAL.r)))
check('the name can be written', line(K.NAME).w > 0)
const others = all.filter(r => !same(r, S.ring)), B = [[-K.HALF, 0], [K.HALF, 0], [K.HALF, -K.DEEP], [-K.HALF, -K.DEEP]]
check('no other building is touched', !others.some(r => { const Q = r.map(st); return Q.some(p => inside(p, B)) || B.some(p => inside(p, Q)) }))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return q.some(p => inside(p, B)) || B.some(p => inside(p, q)) })
check('no satellite house touches it', hit.length === 0, `${hit.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"azerbaijan_republic_state_mi"') && !existsSync(here('data/models/wh_azerbaijan_republic_state_mi.glb')) && !/State Migration Serv/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
