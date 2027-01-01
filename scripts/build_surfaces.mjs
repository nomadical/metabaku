#!/usr/bin/env node
// Makes data/surfaces/*.webp, the close-up grain src/surfaceScan.mjs lays over the city's own colours, from scans of real
// surfaces at Poly Haven (polyhaven.com, CC0). Needs ffmpeg and cwebp.
//   node scripts/build_surfaces.mjs <folder with <id>_d.jpg (diffuse) and <id>_n.jpg (nor_gl), 1K each> [only this one of ours, such as limestone]
// Each picture is three grey squares side by side, so that the packing keeps them sharp: how light the surface is against its
// surroundings (128: the same; stains wider than about a quarter of the tile are taken out, they would show it repeating),
// and the slope across and up.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { LAYERS } from '../src/surfaceScan.mjs'

const [,, dir, only] = process.argv
if (!dir) { console.error('usage: node scripts/build_surfaces.mjs <folder of scans>'); process.exit(1) }
const N = 1024, out = new URL('../data/surfaces/', import.meta.url).pathname
mkdirSync(out, { recursive: true })
const read = f => execFileSync('ffmpeg', ['-loglevel', 'error', '-i', join(dir, f), '-vf', `scale=${N}:${N}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 })
// a wide soft average that wraps round the edges, as the tile does
function blur(a, r) {
	let s = a
	for (let pass = 0; pass < 2; pass++) for (const across of [true, false]) {
		const d = new Float32Array(N * N), at = across ? (i, j) => j * N + ((i + N) % N) : (i, j) => ((i + N) % N) * N + j
		for (let j = 0; j < N; j++) { let sum = 0; for (let i = -r; i <= r; i++) sum += s[at(i, j)]; for (let i = 0; i < N; i++) { d[at(i, j)] = sum / (2 * r + 1); sum += s[at(i + r + 1, j)] - s[at(i - r, j)] } }
		s = d
	}
	return s
}
for (const { id, from, spread } of LAYERS.filter(l => !only || l.id === only)) {
	const D = read(from + '_d.jpg'), G = read(from + '_n.jpg'), lum = new Float32Array(N * N), px = Buffer.alloc(N * N * 3)
	for (let i = 0; i < N * N; i++) lum[i] = 0.3 * D[i * 3] + 0.59 * D[i * 3 + 1] + 0.11 * D[i * 3 + 2] + 1
	const soft = blur(lum, N >> 3)
	let sd = 0; for (let i = 0; i < N * N; i++) { lum[i] = lum[i] / soft[i] - 1; sd += lum[i] ** 2 }
	const k = spread / Math.sqrt(sd / (N * N)) // every scan as lively as it is meant to be, whatever its exposure
	for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = y * N * 3 + x; px[o] = Math.min(255, Math.max(0, 128 + lum[i] * k * 128)); px[o + N] = G[i * 3]; px[o + 2 * N] = G[i * 3 + 1] }
	const pgm = join(out, id + '.pgm'), webp = join(out, id + '.webp')
	writeFileSync(pgm, Buffer.concat([Buffer.from(`P5\n${N * 3} ${N}\n255\n`), px]))
	execFileSync('cwebp', ['-quiet', '-q', '62', '-m', '6', pgm, '-o', webp]); rmSync(pgm)
	console.log(id.padEnd(8), 'from', from.padEnd(20), (statSync(webp).size / 1024).toFixed(0), 'KB')
}
