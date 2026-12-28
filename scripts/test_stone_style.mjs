#!/usr/bin/env node
// Checks which buildings get the two stone styles (src/stoneStyle.mjs):  node scripts/test_stone_style.mjs
import { readFileSync } from 'node:fs'
import { stoneStyle, stoneSeen, stoneGrid, STALIN, NEW_STONE } from '../src/stoneStyle.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const KX = 111320 * Math.cos(40.375 * Math.PI / 180), P = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * 110540], C = P([49.8367, 40.3708])
const B = JSON.parse(here('data/buildings.json')).buildings, of = b => { const r = b.r.slice(0, -1).map(P); return stoneStyle(b, r, Math.hypot(r[0][0] - C[0], r[0][1] - C[1])) }
const seen = B.filter(b => stoneSeen(b) !== undefined), n = () => [...here('src/stoneStyle.mjs').matchAll(/'[\d.]+,[\d.]+,[\d.]+': \d+/g)].length
check('every building seen is still in the data, once', seen.length === n(), `${seen.length} of ${n()}`)
check('and keeps what was seen', seen.every(b => of(b) === stoneSeen(b)))
const checked = JSON.parse(here('scripts/style_check.json')).checked.filter(c => c.seen), want = { stalin: STALIN, 'new-stone': NEW_STONE }
check('the 18 of the check are drawn as seen', checked.length === 18 && checked.every(c => { const b = B.find(b => b.r[0].join() + ',' + b.h === c.key); return b && of(b) === (want[c.seen[0]] || 0) }))
const got = B.map(of), count = k => got.filter(v => v === k).length
check('the rule stays with a few hundred buildings', count(STALIN) > 40 && count(STALIN) < 150 && count(NEW_STONE) > 150 && count(NEW_STONE) < 500, `${count(STALIN)} Stalin-era, ${count(NEW_STONE)} new stone, before Soviet blocks are taken out`)
check('no Old City house, front from photos or colour set by hand among them', B.every((b, i) => !got[i] || !(b.oc || b.ph || b.wc || b.g || b.k === 9)))
const far = { r: [[49.95, 40.42]], h: 30, k: 0 }
check('nothing far from the centre', stoneStyle(far, [[0, 0], [30, 0], [30, 30], [0, 30]], 9000) === 0)
const a = stoneGrid(STALIN, 19), b = stoneGrid(NEW_STONE, 28.8)
check('storeys fill the height', Math.abs(a.n * a.fh - 19) < 1e-9 && a.n === 5 && Math.abs(b.n * b.fh - 28.8) < 1e-9 && b.n === 8, `${a.n} and ${b.n}`)
// day and night draw the same openings
const day = here('src/surfaceDetail.mjs').replace(/\s/g, ''), night = here('index.html').replace(/\s/g, '')
for (const f of ['mix(3.9,3.4,neo)+0.5', 'mix(3.5,3.6,neo)', 'mix(mix(0.6,0.78,neo),mix(0.8,1.3,neo),gF)', 'mix(mix(0.8,0.5,neo),mix(0.6,0.12,neo),gF)', 'mix(mix(0.75,0.6,neo),0.5,gF)-0.65*lF']) check('the same by day and by night: ' + f, day.includes(f) && night.includes(f))
process.exit(bad ? 1 : 0)
