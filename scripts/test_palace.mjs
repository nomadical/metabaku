#!/usr/bin/env node
// Checks that the Palace of the Shirvanshahs can be walked (src/shirvanshahsCore.mjs), with walk.mjs's own sizes:
//   node scripts/test_palace.mjs
import fs from 'node:fs'
import { palaceSolids, COURTS, UPPER, LOWER, BATH } from '../src/shirvanshahsCore.mjs'
import { makeGround } from '../src/groundSample.mjs'
import { terrainFromBin } from '../src/packed.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), meta = read('data/terrain.json'), bin = fs.readFileSync('data/terrain.bin'), q = read('data/terrain_oldcity.json')
let v = 0
const patch = { ...q, data: Float32Array.from(q.d, d => (v += d) * q.unit) }, T = terrainFromBin(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length))
const ground = makeGround({ ...meta, patch }, Float32Array.from(T.data, d => d * meta.unit))
for (const [name, x, z, y] of [['upper', -1395, 995, UPPER], ['lower', -1455, 985, LOWER], ['bath-house', -1475, 980, BATH]]) check(`the ${name} court is level where the model asks for it`, Math.abs(ground(x, z) - y) < 0.011, ground(x, z).toFixed(2))
check('three courts', COURTS.length === 3)

const RADIUS = 0.4064, HULL = 1.83, STEP = 0.457
const solids = palaceSolids().map(c => ({ ...c, bottom: c.bottom + ground(...c.on), top: c.top + ground(...c.on) }))
check('every solid is whole', solids.every(c => c.top > c.bottom && c.P.flat().every(Number.isFinite)), solids.length + ' solids')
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
const walk = P => {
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
const goes = (what, P, y, by = 0.5) => { const r = walk(P); check(what, !r.stop && Math.abs(r.y - y) < by, r.stop ? 'stopped at ' + r.stop : r.y.toFixed(2)) }
goes('in at the lane gate, along the passage, down the steps to the lower court', [[-1432.8, 954], [-1432.8, 964], [-1436.5, 968.5], [-1445.7, 968.5], [-1445.7, 977.5], [-1449, 980], [-1452, 982]], LOWER)
goes('and back up', [[-1452, 982], [-1449, 980], [-1445.7, 977.5], [-1445.7, 968.5], [-1436.5, 968.5], [-1432.8, 964]], UPPER)
goes('from the lane gate to the residence portal', [[-1432.8, 954], [-1432.8, 964], [-1425, 971.5], [-1413.2, 970.6]], UPPER)
goes('through the south door into the Divankhana court, and round it', [[-1418.9, 962], [-1418.9, 954.6], [-1424.8, 954.6], [-1425.6, 939], [-1410.2, 938.6], [-1410.2, 952]], UPPER)
goes('up the steps to the rotunda, and round its gallery', [[-1410.2, 953.85], [-1417, 953.85], [-1417, 951.7], [-1413.6, 950.4], [-1412.2, 947]], UPPER + 1.6)
goes('past the residence to the Bakuvi tomb and the east portal', [[-1428, 975], [-1428, 988], [-1414, 996], [-1399, 996], [-1392, 995], [-1372.5, 989.4]], UPPER)
check('a wall stops you', !!walk([[-1428, 966], [-1405, 966]]).stop)
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)
