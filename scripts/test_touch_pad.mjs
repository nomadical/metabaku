#!/usr/bin/env node
// Checks the stick that walks and flies by touch (src/touchPad.mjs):  node scripts/test_touch_pad.mjs
import { stickAt, STICK_R as R } from '../src/touchPad.mjs'
let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const near = (s, x, y) => Math.hypot(s.x - x, s.y - y) < 1e-9, len = s => Math.hypot(s.x, s.y)

check('a resting thumb stands still', near(stickAt(0, 0), 0, 0) && near(stickAt(R * 0.1, -R * 0.05), 0, 0))
check('up is forward, right is right', near(stickAt(0, -R), 0, 1) && near(stickAt(R, 0), 1, 0) && near(stickAt(0, R), 0, -1))
check('past the edge is full speed, no more', near(stickAt(0, -R * 5), 0, 1) && Math.abs(len(stickAt(300, -200)) - 1) < 1e-9)
const L = Array.from({ length: 100 }, (_, i) => len(stickAt(0, -R * (i + 1) / 100)))
check('further is never slower', L.every((v, i) => !i || v >= L[i - 1]))
// walk.mjs: standing friction (4 x 100 units) beats acceleration (10 x speed) under 40 of the 320 units a second
check('the slowest stick still walks', L.filter(Boolean).every(v => v * 320 * 10 > 4 * 100), Math.min(...L.filter(Boolean)).toFixed(2))
const s = stickAt(20, -30)
check('it goes where the thumb points', Math.abs(Math.atan2(s.x, s.y) - Math.atan2(20, 30)) < 1e-9)
console.log(bad ? bad + ' failed' : 'all good')
process.exit(bad ? 1 : 0)
