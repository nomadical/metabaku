#!/usr/bin/env node
// Checks the bus terminal (data/landmarks.json, src/busTerminal.mjs):  node scripts/test_bus_terminal.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).busTerminal, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> metres along the deck, across it towards the highway
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -x * Math.cos(a) + y * Math.sin(a)] }
const near = (p, q, e = 0.6) => p.every((v, i) => Math.abs(v - q[i]) < e)
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r.map(st)), box = r => [0, 1].flatMap(k => [Math.min(...r.map(p => p[k])), Math.max(...r.map(p => p[k]))])
const deck = all.find(r => r.length === 12 && near(r[0], [0, 0]))
check("the deck is OSM's, and lies along s", !!deck && near([box(deck)[1], deck[10][1]], [S.length, 0], 1) && deck.some(p => near(p, [S.bridge[1], S.bridge[2]])))
const [half, R] = S.drum, boxes = all.map(box)
check('every drum stands on one of the map', S.drums.length === 6 && S.drums.every(s => boxes.some(b => near(b, [s - R, s + R, S.middle - half, S.middle + half], 1))))
check('the hall is the one on the map, between the third drum and the fourth', boxes.some(b => near(b, S.hall)) && S.hall[0] > S.drums[2] + R && S.hall[1] < S.drums[3] - R)
check('every stair house stands on one of the map', S.houses.every(s => boxes.some(b => Math.abs((b[0] + b[1]) / 2 - s) < 0.6 && b[3] < 0 && b[2] > -S.side)))
check('masts and drums stand on the deck', S.middle - half - 2.1 > 0 && S.middle + half + 2.1 < S.width && S.drums[0] > R && S.drums[5] + R < S.length)
check('the deck runs out over the front doors, above the terrace', S.front > 5 && S.deck - 2.4 > S.terrace && S.end > S.length)
check('gallery, drum, mast and chimney rise in that order', S.gallery < S.drum[2] && S.drum[2] < S.mast && S.mast < S.chimney)
check('the downloaded building is gone', !read('data/warehouse.json').includes('bus_terminal') && !existsSync(here('data/models/wh_bus_terminal.glb')))
process.exit(bad ? 1 : 0)
