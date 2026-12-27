// adaptiveRes.mjs: the resolution goes down when a 60 Hz screen misses frames, and stays on slower even screens
import assert from 'node:assert/strict'
let clock = 0
globalThis.location = { search: '' }
Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true })
const { adaptiveResolution } = await import('../src/adaptiveRes.mjs')
// frames: the n-th frame's length in ms; work: the page's own share of it; what the ratio is after `secs`
function run(frames, { work = 5, secs = 40 } = {}) {
	clock = 1
	const t = { setPixelRatio() {} }, a = adaptiveResolution(t, t, { max: 2, min: 1 })
	for (let n = 0; clock < secs * 1000; n++) { a.update(clock); const t0 = clock; clock = t0 + work; a.end(); clock = t0 + frames(n, a.ratio) }
	return a.ratio
}
const hz = f => () => 1000 / f, missed = every => n => n % every ? 1000 / 60 : 2000 / 60
assert.equal(run(hz(60)), 2, '60 Hz, no frame missed')
assert.equal(run(hz(120)), 2, '120 Hz')
assert.equal(run(hz(50)), 2, '50 Hz screen')
assert.equal(run(hz(48)), 2, '48 Hz screen')
assert.equal(run(n => 20 + (n % 2 ? 0.8 : -0.8)), 2, '50 Hz with some jitter')
assert.ok(run(missed(4)) < 2, 'every fourth frame missed: about 48 fps')
assert.equal(run(missed(4), { secs: 28 }), 1.6, 'and only one step for that')
assert.ok(run(hz(35), { secs: 28 }) < 1.6, '35 fps: further down')
assert.equal(run(missed(4), { work: 18 }), 2, "the page's own work: fewer pixels don't help")
assert.equal(run((n, r) => r > 1.7 ? missed(4)(n) : 1000 / 60, { secs: 28 }), 1.6, 'one step is enough: stays there')
console.log('adaptive resolution: ok')
