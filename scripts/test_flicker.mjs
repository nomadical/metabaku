#!/usr/bin/env node
// Checks how the flicker scan reads its pictures (src/flickerCore.mjs):  node scripts/test_flicker.mjs
import { patches, places } from '../src/flickerCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const W = 40, H = 30
// a grey wall (id 1); in the given pixels a second surface (id 2, colour c) as near as the wall; wins(x, y): it shows
function run(inside, c = [0.9, 0.5, 0.5], wins = (x, y) => (x + y) % 2) {
	const win = new Float32Array(W * H * 4), max = new Float32Array(W * H * 4), min = new Float32Array(W * H * 4)
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
		const a = [0.5, 0.5, 0.5, 1], b = [...c, 2], two = inside(x, y), i = (y * W + x) * 4
		for (let k = 0; k < 4; k++) { win[i + k] = (two && wins(x, y) ? b : a)[k]; max[i + k] = two ? Math.max(a[k], b[k]) : a[k]; min[i + k] = two ? Math.min(a[k], b[k]) : a[k] }
	}
	return patches(win, max, min, W, H)
}
const box = (x, y) => x > 9 && x < 21 && y > 4 && y < 16
const one = run(box)
check('a speckled patch is found once, with both ids', one.length === 1 && one[0].a === 1 && one[0].b === 2 && one[0].mix > 0.4 && Math.abs(one[0].contrast - 0.4) < 1e-6, JSON.stringify(one))
check('its spot lies inside it', box(one[0].at % W, Math.floor(one[0].at / W)))
check('a lone surface is fine', !run(() => false).length)
check('the same colour twice is fine: nothing to see', !run(box, [0.5, 0.5, 0.52]).length)
check('surfaces that only cross (a thin line) are fine', !run((x, y) => Math.abs(x - y) < 2).length)
check('one that always wins has no mix', run(box, undefined, () => true)[0].mix === 0)
check('two patches are two', run((x, y) => box(x, y) || box(x - 15, y)).length === 2)
const f = (pair, x, area) => ({ pair, p: [x, 0, 0], area, contrast: 0.5, mix: 0.1 })
const pl = places([f('a', 0, 1), f('a', 5, 9), f('a', 100, 2), f('b', 5, 4)])
check('one place seen twice is told once, the largest view first', pl.length === 3 && pl[0].area === 9 && pl[0].seen === 2, JSON.stringify(pl.map(p => [p.pair, p.area])))
console.log(bad ? `${bad} failed` : 'all ok')
process.exit(bad ? 1 : 0)
