// Walks a line over the city's ground and a set of solids with walk.mjs's own sizes, for the tests of the places a
// visitor can go into (test_palace.mjs, test_old_monuments.mjs).
import fs from 'node:fs'
import { makeGround } from '../../src/groundSample.mjs'
import { terrainFromBin } from '../../src/packed.mjs'

const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), meta = read('data/terrain.json'), bin = fs.readFileSync('data/terrain.bin'), q = read('data/terrain_oldcity.json')
let v = 0
const patch = { ...q, data: Float32Array.from(q.d, d => (v += d) * q.unit) }, T = terrainFromBin(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length))
export const ground = makeGround({ ...meta, patch }, Float32Array.from(T.data, d => d * meta.unit))
const RADIUS = 0.4064, HULL = 1.83, STEP = 0.457
// solids with heights over the ground at their `on` -> absolute
export const stand = list => list.map(c => ({ ...c, bottom: c.bottom + ground(...c.on), top: c.top + ground(...c.on) }))
const near = (x, z, P, r) => {
	let inside = false, d = Infinity
	for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
		const [a, b] = P[i], [c, e] = P[j], dx = c - a, dz = e - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
		if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) inside = !inside
		d = Math.min(d, Math.hypot(x - a - dx * t, z - b - dz * t))
	}
	return inside || d < r
}
// walk a line of points in 5 cm steps; where it stops, or the height reached
export const walker = solids => P => {
	let y = ground(...P[0])
	for (const c of solids) if (c.top <= y + STEP && near(...P[0], c.P, RADIUS / 2)) y = Math.max(y, c.top)
	for (let i = 0; i + 1 < P.length; i++) {
		const [a, b] = [P[i], P[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05)
		for (let k = 1; k <= n; k++) {
			const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n
			if (solids.some(c => c.top > y + STEP && c.bottom < y + HULL && near(x, z, c.P, RADIUS))) return { stop: [x.toFixed(1), z.toFixed(1), y.toFixed(1)] }
			let f = ground(x, z)
			for (const c of solids) if (c.top <= y + STEP + 1e-3 && c.top > f && near(x, z, c.P, RADIUS / 2)) f = c.top
			if (f > y + STEP + 0.01) return { stop: [x.toFixed(1), z.toFixed(1), y.toFixed(1), 'ground', f.toFixed(1)] }
			y = f
		}
	}
	return { y }
}
