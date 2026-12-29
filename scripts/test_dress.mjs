#!/usr/bin/env node
// The stone laid on the plain blocks (src/dressCore.mjs) keeps clear of the windows painted on the wall, stays on its wall and
// uses the shader's own numbers.   node scripts/test_dress.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dress, gridOf, openingOf, styleOf, wallsOf, PLAIN } from '../src/dressCore.mjs'

const shader = readFileSync(new URL('../src/surfaceDetail.mjs', import.meta.url), 'utf8'), has = s => assert.ok(shader.includes(s), `the shader no longer says: ${s}`)
has('hw = mix(mix(0.6, 0.78, neo), mix(0.8, 1.3, neo), gF), y0 = mix(mix(0.8, 0.5, neo), mix(0.6, 0.12, neo), gF)'); has('y1 = FH - mix(mix(0.75, 0.6, neo), 0.5, gF) - 0.65 * lF')
has('aaStep(abs(xl), 0.75, qu) * aaStep(0.85, yl, qv) * aaStep(yl, FH - 0.8, qv)'); has('row = aaStep(0.30, fy, qv * fh) * aaStep(fy, 0.82, qv * fh)'); has('colm = aaStep(0.25, cx, qu * ww) * aaStep(cx, 0.80, qu * ww)'); has(': 3.6, ww = house > 0.5 ? 3.4 : 4.2')

const turn = (P, a) => P.map(([x, z]) => [x * Math.cos(a) - z * Math.sin(a) + 830, x * Math.sin(a) + z * Math.cos(a) - 415])
const L = [[0, 0], [42, 0], [42, 14], [16, 14], [16, 36], [0, 36]]
let n = 0
for (const [cls, h] of [[13, 19], [13, 27.3], [14, 28.8], [14, 9.6], [8, 13.8], [8, 8.4], [8, 18], [10, 16], [11, 28.8], [12, 51.2], [1, 21], [0, 10], [4, 33]]) for (const a of [0, 0.7, 2.9]) for (const flip of [false, true]) {
	const P = turn(flip ? [...L].reverse() : L, a), edges = cls >= 10 && cls < 13 ? P.map((_, i) => cls + [0.25, 0, 0.5][i % 3]) : null, D = dress({ P, h, cls, seed: 0.3, edges }), st = styleOf(cls, h), G = gridOf(st, h)
	assert.ok(D.length > 100, `class ${cls}: only ${D.length} pieces`)
	for (const q of D) {
		assert.ok(q.w > 0 && q.h > 0 && q.d > 0 && Number.isFinite(q.u), `class ${cls} ${q.part}: a piece with no size`)
		assert.ok(q.y >= -0.01 && q.y + q.h <= h + 0.35, `class ${cls} ${q.part}: from ${q.y} to ${q.y + q.h} on a wall of ${h}`)
		assert.ok(q.u - q.w / 2 > q.wall.u0 - 0.7 && q.u + q.w / 2 < q.wall.u1 + 0.7 || q.part === 'arch', `class ${cls} ${q.part}: off its wall`)
		if (['arch', 'gable', 'key', 'post', 'cooler', 'pipe'].includes(q.part) || (q.part === 'box' && q.d > 1)) continue // round, over the opening's head, or standing off the wall
		// no straight piece crosses the middle of a window
		const inner = 0.08
		for (let b = Math.floor((q.u - q.w / 2) / G.ww) - 1; b * G.ww < q.u + q.w / 2; b++) for (let f = 0; f < G.n; f++) {
			const O = openingOf(st, G, f), c = (b + 0.5) * G.ww + O.x, y0 = f * G.fh + O.y0, y1 = f * G.fh + O.y1
			if (y1 > h - 1.2 || c - O.hw - 0.36 < q.wall.u0 || c + O.hw + 0.36 > q.wall.u1 || (f === 0 && q.y < 0.56)) continue
			assert.ok(!(q.u - q.w / 2 < c + O.hw - inner && q.u + q.w / 2 > c - O.hw + inner && q.y < y1 - inner && q.y + q.h > y0 + inner), `class ${cls}, ${h} m, storey ${f}: a ${q.part} (${q.w.toFixed(2)} x ${q.h.toFixed(2)} at ${q.y.toFixed(2)}) lies over a window`)
		}
	}
	for (const w of wallsOf(P)) { const p = P[w.i], c = [p[0] + (P[(w.i + 1) % P.length][0] - p[0]) / 2 + w.nx * 0.5, p[1] + (P[(w.i + 1) % P.length][1] - p[1]) / 2 + w.nz * 0.5]; let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > c[1]) !== (P[j][1] > c[1]) && c[0] < (P[j][0] - P[i][0]) * (c[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) ins = !ins; assert.ok(!ins, 'a wall faces inward') }
	n++
}
assert.equal(styleOf(6, 60), 0); assert.equal(styleOf(5, 12), 0); has('hw = door > 0.5 ? 1.05 : 0.62, y0 = door > 0.5 ? 0.15 : 0.95, y1 = door > 0.5 ? FH - 0.75 : FH - 1.0'); assert.equal(styleOf(1, 5), 0); assert.equal(styleOf(1, 12), PLAIN)

// the shapes: no side on the wall itself (it would flicker with it), and the others face outward, as only outer sides are drawn
{
	const { registerHooks } = await import('node:module'), lib = new URL('../lib/three-0.187.0/', import.meta.url).href
	registerHooks({ resolve: (s, c, next) => s === 'three' ? { url: lib + 'build/three.module.js', shortCircuit: true } : s.startsWith('three/addons/') ? { url: lib + 'examples/jsm/' + s.slice(13), shortCircuit: true } : next(s, c) })
	const { shapes } = await import('../src/dress.mjs')
	for (const [k, g] of Object.entries(shapes())) {
		const p = g.attributes.position; let volume = 0
		assert.ok(p.count > 0 && p.count % 3 === 0 && g.attributes.normal.count === p.count, k)
		for (let i = 0; i < p.count; i += 3) {
			const [A, B, C] = [0, 1, 2].map(j => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)])
			assert.ok(![A, B, C].every(q => Math.abs(q[2]) < 1e-6), `${k}: a side lies on the wall`)
			volume += (A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6 // the missing back adds nothing: it goes through the origin
		}
		assert.ok(volume > 0.005, `${k} is inside out (${volume.toFixed(3)})`)
	}
}
console.log(`${n} houses dressed, no window covered; no piece has a side on the wall`)
