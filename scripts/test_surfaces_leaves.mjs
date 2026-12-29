#!/usr/bin/env node
// The scans are there and as the page reads them; palms and shrubs are unit shapes on their own pictures of the leaf sheet.
//   node scripts/test_surfaces_leaves.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { LAYERS, SCAN_PARS, SCAN_BODY } from '../src/surfaceScan.mjs'
import { palm, shrub } from '../src/leafShapes.mjs'

for (const l of LAYERS) {
	const b = readFileSync(new URL(`../data/surfaces/${l.id}.webp`, import.meta.url))
	assert.equal(b.toString('latin1', 8, 15), 'WEBPVP8', l.id)
	const w = b.readUInt16LE(26) & 0x3fff, h = b.readUInt16LE(28) & 0x3fff
	assert.deepEqual([w, h], [3072, 1024], `${l.id}: ${w} x ${h}, three squares side by side`)
}
for (const src of [SCAN_PARS, SCAN_BODY]) assert.equal((src.match(/^\s*#if/gm) || []).length, (src.match(/^\s*#endif/gm) || []).length, 'every #if closed')
assert.ok(!/SCAN_SIZE \d+$/m.test(SCAN_PARS), 'numbers in the shader are floats')

const CELLS = 6
for (const [name, f, cell, most] of [['palm', palm, 4, [1200, 260]], ['shrub', shrub, 5, [800, 260]]]) for (const seed of [7, 41]) for (const light of [false, true]) {
	const S = f(seed, light, cell, CELLS), n = S.bark.length, what = `${name} ${seed}${light ? ' light' : ''}`
	assert.ok([S.pos, S.nor, S.col].every(a => a.length === n * 3 && a.every(Number.isFinite)) && S.uv.length === n * 2, what)
	assert.ok(S.idx.every(i => i >= 0 && i < n) && S.idx.length / 3 <= most[light ? 1 : 0], `${what}: ${S.idx.length / 3} triangles`)
	let top = 0, low = 9, wide = 0
	for (let i = 0; i < n; i++) {
		top = Math.max(top, S.pos[i * 3 + 1]); low = Math.min(low, S.pos[i * 3 + 1]); wide = Math.max(wide, Math.hypot(S.pos[i * 3], S.pos[i * 3 + 2]))
		const [u, v] = [S.uv[i * 2], S.uv[i * 2 + 1]]
		assert.ok((u === 0.5 && v < 0.01) || (u >= cell / CELLS && u <= (cell + 1) / CELLS && v <= 1), `${what}: a card on another picture`)
	}
	assert.ok(low >= 0 && low < 0.06 && top > 0.8 && top <= 1.06 && wide > 0.75 && wide < 1.4, `${what}: from ${low.toFixed(2)} to ${top.toFixed(2)}, ${wide.toFixed(2)} wide`)
}
console.log(`${LAYERS.length} scans, 8 palms and shrubs: ok`)
