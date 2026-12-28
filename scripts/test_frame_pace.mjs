// framePace.mjs: 30 frames a second, and one short rest when a phone is stuck at 19
import assert from 'node:assert/strict'
import { framePace } from '../src/framePace.mjs'
// refreshes every `every` ms for `ms`; returns the times drawn
const run = (p, from, ms, every, work = 5) => { const out = []; for (let t = from; t < from + ms; t += every) if (p.draw(t, work)) out.push(t); return out }
const gaps = a => a.slice(1).map((t, i) => t - a[i])
let p = framePace()
assert.ok(Math.abs(run(p, 0, 10000, 1000 / 60).length - 300) < 3, '60 Hz: every other refresh')
p = framePace(); assert.ok(Math.max(...gaps(run(p, 0, 60000, 1000 / 30))) < 40, 'Low Power Mode, 30 Hz: every refresh, no rests')
p = framePace(); let d = run(p, 0, 5000, 50)
assert.equal(gaps(d).filter(g => g >= 250).length, 1, 'stuck: one rest'); assert.ok(d.findIndex((t, i) => d[i + 1] - t >= 250) < 15, 'within a second')
// it does not help: rests come further and further apart
p = framePace(); d = run(p, 0, 300000, 50); const rests = d.filter((t, i) => d[i + 1] - t >= 250), g = gaps(rests)
assert.ok(rests.length <= 6 && g.every((x, i) => !i || x > g[i - 1] * 1.5), `rests at ${rests}`)
p = framePace(); assert.ok(Math.max(...gaps(run(p, 0, 30000, 50, 40))) < 60, 'slow because of the page itself: no rest')
p = framePace(); run(p, 0, 1000, 50); assert.ok(Math.abs(run(p, 1300, 5000, 1000 / 60).length - 150) < 4, 'cured: 30 a second again')
console.log('ok')
