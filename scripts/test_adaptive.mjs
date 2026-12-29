// adaptiveRes.mjs on made-up computers: a fast one is left alone, a slow one gets fewer pixels, a very slow one a shorter
// view as well, a crawling one at once; and light mode's automatic turn (lite.mjs) never overrides a choice
import assert from 'node:assert/strict'
import { adaptiveResolution } from '../src/adaptiveRes.mjs'
import { liteChoice, mayAuto } from '../src/lite.mjs'
let clock = 0
performance.now = () => clock
const target = { setPixelRatio() {} }
// cost(ratio, reach): [the page's own ms, ms waiting for the GPU] a frame
function run(cost, secs, o = {}) {
	let hopeless = 0
	const a = adaptiveResolution(target, target, { max: 2, min: 1, reaches: [Infinity, 6000, 2500], search: '', hidden: () => false, onHopeless: () => { hopeless++ }, ...o })
	const end = clock + secs * 1000, t0 = clock
	let cutAt = null
	while (clock < end) {
		const [cpu, gpu] = cost(a.ratio, a.reach), t = clock
		a.update(t); clock = t + cpu; a.end(); clock = t + Math.max(16.7, cpu + gpu)
		if (cutAt === null && (a.ratio < 2 || a.reach < Infinity)) cutAt = (clock - t0) / 1000
	}
	return { ratio: a.ratio, reach: a.reach, hopeless, cutAt, a }
}
const pick = ({ ratio, reach, hopeless }) => ({ ratio, reach, hopeless })
assert.deepEqual(pick(run(() => [5, 5], 60)), { ratio: 2, reach: Infinity, hopeless: 0 })
const weak = run(r => [5, 6 * r * r], 60) // 29 ms at full pixels, 11 at one a point
assert(weak.ratio < 2 && weak.reach === Infinity)
const slow = run((r, d) => [d < 5000 ? 8 : 20, d < 5000 ? 8 : 60], 60) // vertices, not pixels: only a shorter view helps
assert.equal(slow.reach, 2500)
const crawl = run((r, d) => [10, 600 * r * r * (d < 5000 ? 0.05 : 1)], 60)
assert(crawl.cutAt < 12, 'cut after ' + crawl.cutAt)
assert(crawl.reach < Infinity && crawl.hopeless === 0)
assert.equal(run(() => [100, 900], 60).hopeless, 1)
assert.deepEqual(pick(run(() => [100, 900], 60, { hidden: () => true })), { ratio: 2, reach: Infinity, hopeless: 0 })
let n = 0 // a stall now and then is no crawl
assert.deepEqual(pick(run(() => [5, ++n % 200 ? 5 : 900], 60)), { ratio: 2, reach: Infinity, hopeless: 0 })
const low = run(() => [5, 900], 1, { low: true }) // no graphics card: starts at the bottom
assert.deepEqual([low.ratio, low.reach], [1, 2500])
const up = run(() => [4, 4], 120, { low: true }) // and climbs if it turns out fast
assert.deepEqual([up.ratio, up.reach], [2, Infinity])
assert.deepEqual(pick(run(() => [100, 900], 30, { search: '?bench' })), { ratio: 2, reach: Infinity, hopeless: 0 })

assert.deepEqual(liteChoice({ saved: 'auto' }), { on: true, why: 'auto' })
assert.equal(liteChoice({ saved: 'auto', search: '?lite=0' }).on, false)
assert.equal(mayAuto({}), true)
for (const o of [{ saved: '0' }, { saved: '1' }, { saved: 'auto' }, { search: '?lite=0' }]) assert.equal(mayAuto(o), false)
console.log('adaptive: ok')
