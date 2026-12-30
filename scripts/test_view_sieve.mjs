#!/usr/bin/env node
// Nothing in the picture is ever sifted out (viewSieve.mjs), what stands close behind the camera stays for its shadow, and
// most of the rest goes.   node scripts/test_view_sieve.mjs
import assert from 'node:assert/strict'
import { viewSieve } from '../src/viewSieve.mjs'
const S = viewSieve(); let seed = 7, seen = 0, kept = 0, all = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
for (let k = 0; k < 400; k++) {
	const yaw = rnd() * 6.283, pitch = (rnd() - 0.6) * 1.4, fov = 25 + rnd() * 50, aspect = 0.5 + rnd() * 1.7, p = { x: rnd() * 900, y: rnd() * 200, z: rnd() * 900 }
	const f = { x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) }, R = { x: Math.cos(yaw), z: Math.sin(yaw) }, U = { x: -Math.sin(yaw) * Math.sin(pitch), y: Math.cos(pitch), z: Math.cos(yaw) * Math.sin(pitch) }
	S.look(p, f, fov, aspect); const t = Math.tan(fov * Math.PI / 360)
	for (let i = 0; i < 200; i++) {
		const q = [p.x + (rnd() - 0.5) * 2800, rnd() * 30, p.z + (rnd() - 0.5) * 2800], d = [q[0] - p.x, q[1] - p.y, q[2] - p.z], along = d[0] * f.x + d[1] * f.y + d[2] * f.z
		const inside = along > 0 && Math.abs(d[0] * R.x + d[2] * R.z) < along * t * aspect && Math.abs(d[0] * U.x + d[1] * U.y + d[2] * U.z) < along * t
		const s = S.sees(...q, 3); all++; seen += inside; kept += s
		assert.ok(s || !inside, 'something in the picture was sifted out'); if (Math.hypot(...d) < 90) assert.ok(s, 'something close by was sifted out')
	}
}
assert.ok(kept < all * 0.4 && seen > 0, `${kept} of ${all} kept`)
console.log(`${all} things: ${seen} in the picture, all of them kept; ${kept} drawn`)
