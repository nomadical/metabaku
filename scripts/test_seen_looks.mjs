#!/usr/bin/env node
// Checks that the buildings seen in street photos are drawn so (src/seenLooks.mjs):  node scripts/test_seen_looks.mjs
import { readFileSync } from 'node:fs'
import { seenLook, seenCount } from '../src/seenLooks.mjs'
import { stoneStyle, stoneSeen, stonePale } from '../src/stoneStyle.mjs'
import { isGlass, makePalette, Rgb } from '../src/palette.mjs'
let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const doc = () => JSON.parse(readFileSync(new URL('../data/buildings.json', import.meta.url), 'utf8')).buildings
const KX = 111320 * Math.cos(40.375 * Math.PI / 180), P = b => b.r.slice(0, -1).map(([a, c]) => [(a - 49.85) * KX, -(c - 40.375) * 110540])
const was = doc(), B = doc(), hit = B.map((b, i) => [b, seenLook(b), was[i]]).filter(h => h[1]), { wallColour } = makePalette(Rgb)
check('each one seen is in the data, once', hit.length === seenCount, `${hit.length} of ${seenCount}`)
const st = ([b]) => stoneStyle(b, P(b), 0), want = { stalin: 13, 'new-stone': 14 }
check('stone styles as seen, and no other gets one', hit.every(h => st(h) === (want[h[1]] || 0)))
check('glass where glass was seen, and nowhere else', hit.every(([b, s]) => isGlass(b) === (s === 'glass')))
check('the colour is the one seen', hit.every(([b]) => { const w = wallColour(b, 0.5, 0.5), c = new Rgb().setHSL(...b.lc); return Math.abs(w.r - c.r) + Math.abs(w.g - c.g) + Math.abs(w.b - c.b) < 1e-9 }))
check('height and outline are left alone', hit.every(([b, , o]) => b.h === o.h && JSON.stringify(b.r) === JSON.stringify(o.r)))
check('nothing with a look of its own is touched', hit.every(([, , o]) => !(o.oc || o.ph || o.wc || o.g || o.k === 9 || stoneSeen(o) !== undefined)))
check('the rest are not marked', B.filter(b => b.lc || b.ls !== undefined).length === hit.length)
process.exit(bad ? 1 : 0)
