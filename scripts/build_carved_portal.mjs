#!/usr/bin/env node
// Carves the Divankhana's portal (Palace of the Shirvanshahs) out of a block of stone with Manifold's solid booleans
// and writes data/models/hall_portal.bin, read by src/carved.mjs. On trial.
//   npm install --prefix <some folder> manifold-3d@4.0.0        (offline tool, Apache-2.0; the page never loads it)
//   node scripts/build_carved_portal.mjs <some folder>/node_modules/manifold-3d/manifold.js
// Its place, width, depth and height are HALL_PORTAL's (src/shirvanshahsCore.mjs), unsurveyed; the proportions of what
// is carved in it are read off Wikimedia Commons photos (Baku ShirvanshahsPalace DivanKhana 004 1577, 1625; reference
// only). The scrollwork is a pattern of the same kind, not a copy, and the inscriptions are left out.
// Metres, x across the face, y into the wall from it, z up from the court.
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { HALL_PORTAL } from '../src/shirvanshahsCore.mjs'

if (!process.argv[2]) { console.error('usage: node scripts/build_carved_portal.mjs <path to manifold-3d/manifold.js>'); process.exit(1) }
const wasm = await (await import(pathToFileURL(resolve(process.argv[2])))).default()
wasm.setup()
const { Manifold, CrossSection } = wasm
const { W, D, H, sill } = HALL_PORTAL, HW = W / 2

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const plan = (P, z0, z1) => new CrossSection([P], 'NonZero').extrude(z1 - z0).translate([0, 0, z0]) // P in x, y
const face = (S, y0, y1) => (S instanceof CrossSection ? S : new CrossSection([S], 'NonZero')).extrude(y1 - y0).rotate([90, 0, 0]).translate([0, y1, 0]) // S in x, z
const circle = (x, y, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 2 * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r] })
const bow = t => 0.8 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.2 * (1 - Math.abs(t)) // stoneKit's pointed arch
const arched = (hw, foot, spring, crown, n = 24) => [[-hw, foot], [hw, foot], ...Array.from({ length: n + 1 }, (_, i) => { const t = Math.cos(i / n * Math.PI); return [t * hw, spring + (crown - spring) * bow(t)] })]
const all = list => list.length > 1 ? Manifold.union(list) : list[0]

// ---------- sizes ----------
const FIELD = 0.28, FW = 1.42, TOP = 9.42 // the carved ground: how far behind the face, half its width, its top
const NW = 1.24, ND = 1.9 // the niche: half its width, its back
const ARCH = { hw: 1.03, spring: 7.26, crown: 8.8 }, SHELL = { r: 0.77, y: 0.75, z: 6.95, spring: 7.1, crown: 8.36 }
const Z0 = 5.05, TIERS = [[0.1, 0.36, 15], [0.3, 0.38, 14], [0.52, 0.4, 12], [0.76, 0.4, 11], [1, 0.36, 9]] // how round the plan is by then, height, cells

// ---------- taken away ----------
const cuts = []
for (const [hw, top, d] of [[1.76, 9.72, 0.07], [1.66, 9.64, 0.14], [1.52, 9.52, 0.21], [FW, TOP, FIELD]]) cuts.push(face(rect(-hw, sill - 0.35, hw, top), -1, d)) // the frame, in steps
cuts.push(plan(rect(-NW, -1, NW, ND), sill, 4.62)) // the niche, up to the band of small stalactites
cuts.push(plan(rect(-NW + 0.14, -1, NW - 0.14, ND - 0.14), 4.6, 4.92), plan(rect(-NW + 0.05, -1, NW - 0.05, ND - 0.05), 4.9, Z0 + 0.01))
// a niche with a pointed head: the cell every stalactite is made of
const cell = (x, y, z, r, h, n = 10) => { const P = []; for (const [k, f] of [[1, 0], [1, 0.5], [0.86, 0.72], [0.55, 0.9], [0.06, 1]]) for (const [a, b] of circle(x, y, r * k, n, Math.PI / n)) P.push([a, b, z + h * f]); return Manifold.hull(P) }
// a way round the niche from its front edge by the back to the other, turning from its square plan into the shell's half circle
const along = (path, s) => { const L = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])); let d = s * L.reduce((a, b) => a + b); for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = Math.min(1, d / L[i]); return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t] } d -= L[i] } }
const i0 = 0.05, square = [[-NW + i0, FIELD], [-NW + i0, ND - i0], [NW - i0, ND - i0], [NW - i0, FIELD]]
const round = [[-SHELL.r, FIELD], ...Array.from({ length: 25 }, (_, i) => { const a = Math.PI - i / 24 * Math.PI; return [Math.cos(a) * SHELL.r, SHELL.y + Math.sin(a) * SHELL.r] }), [SHELL.r, FIELD]]
const way = (k, s) => { const a = along(square, s), b = along(round, s); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }
const wayLength = k => { let l = 0; for (let i = 0; i < 60; i++) { const a = way(k, i / 60), b = way(k, (i + 1) / 60); l += Math.hypot(a[0] - b[0], a[1] - b[1]) } return l }
for (let i = 0; i < 27; i++) { const s = (i + 0.5) / 27, [x, y] = along([[-NW + 0.14, FIELD], [-NW + 0.14, ND - 0.14], [NW - 0.14, ND - 0.14], [NW - 0.14, FIELD]], s); cuts.push(cell(x, y, 4.6, 0.085, 0.24, 8)) }
let z = Z0
const mouth = [] // the opening's outline in the face, tier by tier: the relief comes up to it
TIERS.forEach(([k, h, n], t) => {
	const P = Array.from({ length: 61 }, (_, i) => way(k, i / 60))
	cuts.push(plan([[P[0][0], -1], ...P, [P[60][0], -1]].reverse(), z, z + h + 0.01))
	const r = wayLength(k) / n * 0.47
	for (let i = 0; i < n + (t % 2); i++) { const s = (i + (t % 2 ? 0 : 0.5)) / n; cuts.push(cell(...way(k, Math.min(1, s)), z, r, h * 0.97)) }
	const e = P[60][0] + (t % 2 ? r : 0.02) + 0.05 // every other tier has a cell on the edge itself
	mouth.push(rect(-e, z - 0.05, e, z + h + 0.03))
	z += h
})
// the arch, and in it the fluted shell: rings of a scalloped plan drawing in to its crown
cuts.push(face(arched(ARCH.hw, SHELL.z, ARCH.spring, ARCH.crown), -1, 0.55))
{
	const flutes = 28, N = flutes * 4, R = 11, V = [], T = [], ring = (r, zz) => { for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, q = r * (1 - 0.075 * (1 - Math.abs(Math.sin(a * flutes / 2)))); V.push(Math.cos(a) * q, SHELL.y + Math.sin(a) * q, zz) } }
	ring(SHELL.r, SHELL.z)
	for (let j = 0; j < R; j++) { const t = Math.sin(j / R * Math.PI / 2); ring(SHELL.r * Math.max(0.03, 1 - (1 - Math.cos(j / R * Math.PI / 2)) * 1), SHELL.spring + (SHELL.crown - SHELL.spring) * (0.85 * t + 0.15 * (1 - Math.cos(j / R * Math.PI / 2)))) }
	ring(SHELL.r * 0.02, SHELL.crown)
	const rows = R + 2
	for (let j = 0; j + 1 < rows; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; T.push(a, b, b + N, a, b + N, a + N) }
	const lo = V.length / 3; V.push(0, SHELL.y, SHELL.z, 0, SHELL.y, SHELL.crown)
	for (let i = 0; i < N; i++) { const j = (i + 1) % N, k = (rows - 1) * N; T.push(lo, j, i, lo + 1, k + i, k + j) }
	cuts.push(new Manifold(new wasm.Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(T) })))
	cuts.push(face(arched(SHELL.r, SHELL.z, SHELL.spring, SHELL.crown), 0.5, SHELL.y))
}
// the door in its frame, a little niche in either side wall
const DOOR = { hw: 0.4, spring: sill + 1.25, crown: sill + 1.85 }
const early = [face(rect(-0.68, sill, 0.68, sill + 2.75), ND - 0.01, ND + 0.05), face(rect(-0.6, sill, 0.6, sill + 2.67), ND, ND + 0.09), face(rect(-0.6, sill + 1.2, 0.6, sill + 2.1), ND, ND + 0.12)] // before the relief is laid in them
cuts.push(face(arched(DOOR.hw, sill, DOOR.spring, DOOR.crown), ND, ND + 0.6))
for (const s of [-1, 1]) cuts.push(cell(s * (NW + 0.02), 1.15, sill + 0.75, 0.2, 1.05, 12))

// ---------- the relief ----------
// scrolls: spirals in a grid, turning by turns left and right, a leaf at the heart and where they leave the stem
function scrolls(x0, z0, x1, z1, size) {
	const P = [], nx = Math.max(1, Math.round((x1 - x0) / size)), nz = Math.max(1, Math.round((z1 - z0) / size)), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz, s = Math.min(sx, sz)
	for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
		const cx = x0 + (i + 0.5) * sx, cz = z0 + (j + 0.5) * sz, turn = (i + j) % 2 ? 1 : -1, from = (i * 2 + j) % 4 * Math.PI / 2, n = 15, out = [], inn = []
		for (let k = 0; k <= n; k++) { const t = k / n, a = from + turn * t * 3.1 * Math.PI, r = s * (0.56 - 0.42 * t), w = s * 0.05; out.push([cx + Math.cos(a) * (r + w), cz + Math.sin(a) * (r + w)]); inn.push([cx + Math.cos(a) * (r - w), cz + Math.sin(a) * (r - w)]) }
		const strip = [...out, ...inn.reverse()]; P.push(turn > 0 ? strip : strip.reverse())
		const leaf = (x, zz, a, l, w) => P.push([[-1, 0], [-0.3, -1], [0.5, -0.7], [1, 0], [0.5, 0.7], [-0.3, 1]].map(([u, v]) => [x + Math.cos(a) * u * l - Math.sin(a) * v * w, zz + Math.sin(a) * u * l + Math.cos(a) * v * w]))
		leaf(cx, cz, from, s * 0.13, s * 0.1)
		for (const k of [0.8, 2.1, 3.6]) { const a = from + turn * k, r = s * (0.56 - 0.42 * k / 9.7) - s * 0.12; leaf(cx + Math.cos(a) * r, cz + Math.sin(a) * r, a + turn * 0.9, s * 0.11, s * 0.055) }
	}
	return new CrossSection(P, 'NonZero')
}
const shape = P => new CrossSection([P], 'NonZero'), adds = []
const ringOf = (S, w) => S.subtract(S.offset(-w, 'Miter'))
{
	const rim = shape(arched(ARCH.hw + 0.09, 6.9, ARCH.spring, ARCH.crown + 0.11)), open = CrossSection.union([rim, shape(rect(-NW, 5, NW, Z0)), ...mouth.map(shape)])
	const zone = shape(rect(-FW, 5.7, FW, TOP)).subtract(open), roses = [-1.08, 1.08].map(x => circle(x, 8.95, 0.19, 8, Math.PI / 8))
	const line = shape(rect(-FW, 8.98 + 0.2, FW, 8.98 + 0.225)) // the band over the arch is a panel of its own
	const vines = scrolls(-FW, 5.7, FW, TOP, 0.27).intersect(zone.offset(-0.04, 'Miter')).subtract(new CrossSection(roses, 'NonZero').offset(0.03, 'Miter'))
	adds.push(face(CrossSection.union([vines, ringOf(zone, 0.04), line]), FIELD - 0.04, FIELD + 0.01))
	adds.push(face(shape(arched(ARCH.hw + 0.09, 6.9, ARCH.spring, ARCH.crown + 0.11)), FIELD - 0.07, FIELD + 0.01)) // the moulding round the arch
	for (const P of roses) { const [x, zz] = [P.reduce((a, p) => a + p[0], 0) / 8, 8.95], holes = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const q = [x + (i + (j & 1) / 2) * 0.062, zz + j * 0.054]; if (Math.hypot(q[0] - x, q[1] - zz) < 0.145) holes.push(circle(...q, 0.022, 6)) } adds.push(face(shape(P).subtract(new CrossSection(holes, 'NonZero')), FIELD - 0.055, FIELD + 0.01)) }
	// over the door
	const door = shape(rect(-0.6, sill + 1.2, 0.6, sill + 2.1)).subtract(shape(arched(DOOR.hw + 0.07, sill, DOOR.spring, DOOR.crown + 0.08)))
	adds.push(face(CrossSection.union([scrolls(-0.6, sill + 1.2, 0.6, sill + 2.1, 0.2).intersect(door), ringOf(door, 0.025)]), ND + 0.07, ND + 0.13), face(shape(arched(DOOR.hw + 0.07, sill, DOOR.spring, DOOR.crown + 0.08)), ND + 0.08, ND + 0.13))
	// the hexagons on the jambs, three rhombs in each, lines across them
	for (const s of [-1, 1]) {
		const cx = s * (HW - 0.22), cz = 4.3, r = 0.17, hex = shape(circle(cx, cz, r, 6)), bars = []
		for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a), bar = (u0, u1, v, w) => bars.push([[u0, v - w], [u1, v - w], [u1, v + w], [u0, v + w]].map(([u, y]) => [cx + c * u - q * y, cz + q * u + c * y])); bar(0, r, 0, 0.012); if (i % 2) for (const v of [0.05, 0.1]) bar(v * 0.6, r - v * 0.55, v, 0.01); else for (const v of [0.05, 0.1]) bar(v * 0.6, r - v * 0.55, -v, 0.01) }
		adds.push(face(CrossSection.union([ringOf(hex, 0.024), new CrossSection(bars, 'NonZero').intersect(hex)]), -0.03, 0.01))
	}
}

// ---------- the block, carved ----------
const t0 = performance.now()
const body = plan(rect(-HW, 0, HW, D), -1.2, H)
const frame = all([...cuts.slice(0, 4), ...early]), holes = all(cuts.slice(4))
const solid = body.subtract(frame).add(all(adds)).subtract(holes).simplify(0.0015)
if (solid.status() !== 'NoError') throw new Error('not a solid: ' + solid.status())
const mesh = solid.getMesh(), nv = mesh.vertProperties.length / mesh.numProp, nt = mesh.triVerts.length / 3
console.log(`${nt} triangles, ${nv} corners, carved in ${(performance.now() - t0).toFixed(0)} ms; volume ${solid.volume().toFixed(1)} m³ of ${(W * D * (H + 1.2)).toFixed(1)}`)

// 'PRT1', corners, triangles; corners as whole millimetres (int16 x, y, z); triangles as corner numbers (uint32), collapsed ones dropped
const pos = new Int16Array(nv * 3)
for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = Math.round(mesh.vertProperties[i * mesh.numProp + k] * 1000)
const tri = []
for (let i = 0; i < nt; i++) {
	const [a, b, c] = mesh.triVerts.subarray(i * 3, i * 3 + 3), p = (v, k) => pos[v * 3 + k], u = [0, 1, 2].map(k => p(b, k) - p(a, k)), v = [0, 1, 2].map(k => p(c, k) - p(a, k))
	if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1) tri.push(a, b, c)
}
const pad = (4 - (12 + pos.byteLength) % 4) % 4, small = nv < 65536, idx = small ? new Uint16Array(tri) : new Uint32Array(tri)
const head = Buffer.alloc(12); head.write('PRT1'); head.writeUInt32LE(nv, 4); head.writeUInt32LE(tri.length / 3, 8)
writeFileSync(new URL('../data/models/hall_portal.bin', import.meta.url), Buffer.concat([head, Buffer.from(pos.buffer), Buffer.alloc(pad), Buffer.from(idx.buffer)]))
