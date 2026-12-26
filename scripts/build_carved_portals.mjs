#!/usr/bin/env node
// Carves the portals of the Palace of the Shirvanshahs out of blocks of stone with Manifold's solid booleans and writes
// data/models/portal_<name>.bin, read by src/carved.mjs.
//   npm install --prefix <some folder> manifold-3d@4.0.0        (offline tool, Apache-2.0; the page never loads it)
//   node scripts/build_carved_portals.mjs <some folder>/node_modules/manifold-3d/manifold.js
// Their places, widths, depths and heights are src/shirvanshahsCore.mjs's, unsurveyed; the proportions of what is carved
// in them are read off Wikimedia Commons photos (reference only): Baku ShirvanshahsPalace DivanKhana 004 1577 and 1625;
// ShirvanshahsBurialVault 004 1365 and Palacio de los Shirvanshah 2016-09-26 DD 154 (the tomb); ShirvanshahsPalace 004
// 1456 (the residence); EasternPortal 004 7207, Murad darvazası, Baku ShirvanshahsPalace 004 1716 (the east gate). The
// scrollwork is a pattern of the same kind, not a copy, and the inscriptions are left out.
// Metres, x across the face, y into the wall from it, z up from the court.
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { HALL_PORTAL, HOUSE_PORTAL, TOMB_PORTAL, EAST_PORTAL } from '../src/shirvanshahsCore.mjs'

if (!process.argv[2]) { console.error('usage: node scripts/build_carved_portals.mjs <path to manifold-3d/manifold.js>'); process.exit(1) }
const wasm = await (await import(pathToFileURL(resolve(process.argv[2])))).default()
wasm.setup()
const { Manifold, CrossSection } = wasm

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const plan = (P, z0, z1) => new CrossSection([P], 'NonZero').extrude(z1 - z0).translate([0, 0, z0]) // P in x, y
const face = (S, y0, y1) => (S instanceof CrossSection ? S : new CrossSection([S], 'NonZero')).extrude(y1 - y0).rotate([90, 0, 0]).translate([0, y1, 0]) // S in x, z
const circle = (x, y, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 2 * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r] })
const bow = t => 0.8 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.2 * (1 - Math.abs(t)) // stoneKit's pointed arch
const arched = (hw, foot, spring, crown, n = 24) => [[-hw, foot], [hw, foot], ...Array.from({ length: n + 1 }, (_, i) => { const t = Math.cos(i / n * Math.PI); return [t * hw, spring + (crown - spring) * bow(t)] })]
const all = list => list.length > 1 ? Manifold.union(list) : list[0]

// a niche with a pointed head: the cell every stalactite is made of
const cell = (x, y, z, r, h, n = 10) => { const P = []; for (const [k, f] of [[1, 0], [1, 0.5], [0.86, 0.72], [0.55, 0.9], [0.06, 1]]) for (const [a, b] of circle(x, y, r * k, n, Math.PI / n)) P.push([a, b, z + h * f]); return Manifold.hull(P) }
// a point part of the way along a path
const along = (path, s) => { const L = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])); let d = s * L.reduce((a, b) => a + b); for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = Math.min(1, d / L[i]); return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t] } d -= L[i] } }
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
const shape = P => new CrossSection([P], 'NonZero')
const ringOf = (S, w) => S.subtract(S.offset(-w, 'Miter'))

// ---------- sizes ----------
// field: the carved ground, y behind the face, half its width, its foot and top; frame: the steps down to it [half width, top, y];
// niche: half its width, its back; band: small stalactites [foot, top], cells; tiers: [how round the plan is by then, height, cells] from z0 up
const HALL = {
	...HALL_PORTAL, name: 'hall', field: { y: 0.28, hw: 1.42, foot: 5.7, top: 9.42 }, frame: [[1.76, 9.72, 0.07], [1.66, 9.64, 0.14], [1.52, 9.52, 0.21]], niche: { hw: 1.24, y: 1.9 },
	band: [4.6, 4.92, 27], z0: 5.05, tiers: [[0.1, 0.36, 15], [0.3, 0.38, 14], [0.52, 0.4, 12], [0.76, 0.4, 11], [1, 0.36, 9]],
	arch: { hw: 1.03, spring: 7.26, crown: 8.8 }, shell: { r: 0.77, y: 0.75, z: 6.95, spring: 7.1, crown: 8.36 },
	line: 9.18, roses: { x: 1.08, z: 8.95, kind: 'pierced' }, relief: 0.27, hexagons: true, cells: true,
	door: { hw: 0.4, spring: 2.85, crown: 3.45, frame: [[0.68, 4.35, 0.05], [0.6, 4.27, 0.09]], relief: [2.8, 3.7, 0.2] },
}
const TOMB = {
	...TOMB_PORTAL, sill: 0, name: 'tomb', field: { y: 0.28, hw: 1.44, foot: 3.95, top: 7.62 }, frame: [[1.91, 8.23, 0.08], [1.6, 7.89, 0.18]], niche: { hw: 1.13, y: 1.7 },
	z0: 3.45, tiers: [[0.2, 0.32, 11], [0.55, 0.33, 9], [0.95, 0.32, 7]], arch: { hw: 1.21, spring: 5.05, crown: 6.62 }, shell: { r: 0.88, y: 0.6, z: 4.4, spring: 4.9, crown: 6.25 },
	line: 7.04, roses: { x: 1.17, z: 6.72, kind: 'drop' }, relief: 0.24, 
	door: { hole: 0.42, hw: 0.37, spring: 1.8, crown: 2.42, frame: [[0.68, 3.3, 0.05], [0.57, 3.2, 0.09]], relief: [1.75, 3.1, 0.2] },
}
const EAST = {
	...EAST_PORTAL, sill: 0, name: 'east', field: { y: 0.2, hw: 1.43, foot: 3.3, top: 6.34 }, frame: [[1.78, 7.25, 0.07], [1.64, 7.12, 0.14]], niche: { hw: 1.13, y: 1.2 },
	band: [2.66, 3.1, 19], z0: 3.22, tiers: [[0.25, 0.34, 11], [0.6, 0.34, 9], [1, 0.32, 8]], arch: { hw: 1.02, spring: 4.6, crown: 6.05 }, shell: { r: 0.72, y: 0.42, z: 4.16, spring: 4.3, crown: 5.45 },
	bands: true, roses: { x: 1.1, z: 6.76, kind: 'round', y: 0.14 }, tablet: [0.68, 6.6, 6.92], relief: 0.17, buttress: [0.95, 6.5, 3.7],
	door: { hw: 0.78, spring: 1.55, crown: 2.5, frame: [], wood: 0.14 },
}
const HOUSE = { ...HOUSE_PORTAL, name: 'residence', plain: true }

function carve(o) {
const { W, D, H, sill = 0 } = o, HW = W / 2, cuts = [], early = [], adds = []
const planes = [] // what lies flat at some y: [y, from z, to z, what]
const FIELD = o.field?.y, FW = o.field?.hw, TOP = o.field?.top, NW = o.niche?.hw, ND = o.niche?.y ?? o.deep, ARCH = o.arch, SHELL = o.shell, Z0 = o.z0, TIERS = o.tiers
let body = plan(rect(-HW, 0, HW, D), -1.2, H)
if (o.plain) residence(o, { cuts, early, adds, planes })
else {
// ---------- taken away ----------
for (const [hw, top, d] of [...o.frame, [FW, TOP, FIELD]]) early.push(face(rect(-hw, sill - 0.35, hw, top), -1, d)) // the frame, in steps
cuts.push(plan(rect(-NW, -1, NW, ND), sill, o.band ? o.band[0] + 0.02 : Z0 + 0.01)) // the niche, up to the band of small stalactites
if (o.band) cuts.push(plan(rect(-NW + 0.14, -1, NW - 0.14, ND - 0.14), o.band[0], o.band[1]), plan(rect(-NW + 0.05, -1, NW - 0.05, ND - 0.05), o.band[1] - 0.02, Z0 + 0.01))
// a way round the niche from its front edge by the back to the other, turning from its square plan into the shell's half circle
const i0 = 0.05, square = [[-NW + i0, FIELD], [-NW + i0, ND - i0], [NW - i0, ND - i0], [NW - i0, FIELD]]
const round = [[-SHELL.r, FIELD], ...Array.from({ length: 25 }, (_, i) => { const a = Math.PI - i / 24 * Math.PI; return [Math.cos(a) * SHELL.r, SHELL.y + Math.sin(a) * SHELL.r] }), [SHELL.r, FIELD]]
const way = (k, s) => { const a = along(square, s), b = along(round, s); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }
const wayLength = k => { let l = 0; for (let i = 0; i < 60; i++) { const a = way(k, i / 60), b = way(k, (i + 1) / 60); l += Math.hypot(a[0] - b[0], a[1] - b[1]) } return l }
if (o.band) for (let i = 0; i < o.band[2]; i++) { const s = (i + 0.5) / o.band[2], [x, y] = along([[-NW + 0.14, FIELD], [-NW + 0.14, ND - 0.14], [NW - 0.14, ND - 0.14], [NW - 0.14, FIELD]], s); cuts.push(cell(x, y, o.band[0], 0.085, 0.24, 8)) }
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
cuts.push(face(arched(ARCH.hw, SHELL.z, ARCH.spring, ARCH.crown), -1, Math.min(0.55, SHELL.y - 0.05)))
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
	cuts.push(face(arched(SHELL.r, SHELL.z, SHELL.spring, SHELL.crown), SHELL.y - 0.25, SHELL.y))
}
// the door in its frame, a little niche in either side wall
const DOOR = o.door, back = DOOR.wood ?? DOOR.hole ?? 0.6
for (const [hw, top, d] of DOOR.frame) early.push(face(rect(-hw, sill, hw, top), ND - 0.01, ND + d))
if (DOOR.relief) early.push(face(rect(-DOOR.frame.at(-1)[0], DOOR.relief[0], DOOR.frame.at(-1)[0], DOOR.relief[1]), ND, ND + 0.12)) // before the relief is laid in them
cuts.push(face(arched(DOOR.hw, sill, DOOR.spring, DOOR.crown), ND - 0.01, ND + back))
planes.push([ND + back, -9, 99, DOOR.wood ? 'wood' : 'dark'])
if (o.cells) for (const s of [-1, 1]) cuts.push(cell(s * (NW + 0.02), 1.15, sill + 0.75, 0.2, 1.05, 12))

// ---------- the relief ----------
{
	const rim = shape(arched(ARCH.hw + 0.09, SHELL.z - 0.05, ARCH.spring, ARCH.crown + 0.11)), open = CrossSection.union([rim, shape(rect(-NW, Math.min(5, Z0 - 1), NW, Z0)), ...mouth.map(shape)])
	const { x: rx, z: rz, kind, y: ry = FIELD } = o.roses, whole = shape(rect(-FW, o.field.foot, FW, TOP)).subtract(open)
	const outline = x => kind === 'pierced' ? circle(x, rz, 0.19, 8, Math.PI / 8) : kind === 'round' ? circle(x, rz, 0.24, 20) : Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 2 * Math.PI, k = Math.pow(Math.abs(Math.sin(a / 2)), 1.3); return [x + Math.sin(a) * 0.19 * k, rz + 0.3 * Math.cos(a) - 0.02] }).slice(0, 20).reverse()
	const roses = [-rx, rx].map(outline), set = new CrossSection(roses, 'NonZero')
	// all over the ground, or (the east gate) only in bands: round the panel and round the arch
	const zone = o.bands ? CrossSection.union([ringOf(whole, 0.15), shape(arched(ARCH.hw + 0.27, SHELL.z - 0.05, ARCH.spring, ARCH.crown + 0.27)).intersect(whole)]) : whole
	const parts = [scrolls(-FW, o.field.foot, FW, TOP, o.relief).intersect(zone.offset(-0.04, 'Miter')).subtract(set.offset(0.03, 'Miter')), ringOf(zone, o.bands ? 0.03 : 0.04)]
	if (o.line) parts.push(shape(rect(-FW, o.line, FW, o.line + 0.025)).intersect(whole)) // the band over the arch is a panel of its own
	adds.push(face(CrossSection.union(parts), FIELD - 0.04, FIELD + 0.01))
	planes.push([FIELD - 0.04, o.field.foot, TOP, 'pale'], [FIELD, o.field.foot, TOP, o.bands ? 'stone' : 'ground'])
	if (kind !== 'round') planes.push([FIELD - 0.055, o.field.foot, TOP, 'pale'])
	adds.push(face(shape(arched(ARCH.hw + 0.09, SHELL.z - 0.05, ARCH.spring, ARCH.crown + 0.11)), FIELD - 0.07, FIELD + 0.01)) // the moulding round the arch
	for (const [k, P] of roses.entries()) {
		const x = k ? rx : -rx, holes = []
		if (kind === 'pierced') { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const q = [x + (i + (j & 1) / 2) * 0.062, rz + j * 0.054]; if (Math.hypot(q[0] - x, q[1] - rz) < 0.145) holes.push(circle(...q, 0.022, 6)) } adds.push(face(shape(P).subtract(new CrossSection(holes, 'NonZero')), ry - 0.055, ry + 0.01)) }
		else { const S = shape(P); adds.push(face(CrossSection.union([ringOf(S, 0.025), scrolls(x - 0.24, rz - 0.32, x + 0.24, rz + 0.32, 0.13).intersect(S)]), ry - 0.055, ry + 0.01)); planes.push([ry - 0.055, rz - 0.4, rz + 0.4, 'pale']) }
	}
	if (o.tablet) { const [hw, z0, z1] = o.tablet; adds.push(face(ringOf(shape(rect(-hw, z0, hw, z1)), 0.03), ry - 0.03, ry + 0.01)); planes.push([ry - 0.03, z0, z1, 'pale']) } // where the inscription is
	if (DOOR.relief) { // over the door
		const [z0, z1, size] = DOOR.relief, hw = DOOR.frame.at(-1)[0], door = shape(rect(-hw, z0, hw, z1)).subtract(shape(arched(DOOR.hw + 0.07, sill, DOOR.spring, DOOR.crown + 0.08)))
		adds.push(face(CrossSection.union([scrolls(-hw, z0, hw, z1, size).intersect(door), ringOf(door, 0.025)]), ND + 0.07, ND + 0.13), face(shape(arched(DOOR.hw + 0.07, sill, DOOR.spring, DOOR.crown + 0.08)), ND + 0.08, ND + 0.13))
		planes.push([ND + 0.07, z0, z1, 'pale'], [ND + 0.12, z0, z1, 'ground'])
	}
	// the hexagons on the jambs, three rhombs in each, lines across them
	if (o.hexagons) planes.push([-0.03, 4, 4.6, 'pale'])
	if (o.hexagons) for (const s of [-1, 1]) {
		const cx = s * (HW - 0.22), cz = 4.3, r = 0.17, hex = shape(circle(cx, cz, r, 6)), bars = []
		for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a), bar = (u0, u1, v, w) => bars.push([[u0, v - w], [u1, v - w], [u1, v + w], [u0, v + w]].map(([u, y]) => [cx + c * u - q * y, cz + q * u + c * y])); bar(0, r, 0, 0.012); if (i % 2) for (const v of [0.05, 0.1]) bar(v * 0.6, r - v * 0.55, v, 0.01); else for (const v of [0.05, 0.1]) bar(v * 0.6, r - v * 0.55, -v, 0.01) }
		adds.push(face(CrossSection.union([ringOf(hex, 0.024), new CrossSection(bars, 'NonZero').intersect(hex)]), -0.03, 0.01))
	}
}

}

// ---------- the block, carved ----------
const t0 = performance.now()
if (o.buttress) { const [y, z1, z2] = o.buttress; body = body.subtract(new CrossSection([[[y, z1], [D + 1, z2 - (z1 - z2) / (D - y)], [D + 1, H + 1], [y, H + 1]]], 'NonZero').extrude(W + 2).rotate([90, 0, 90]).translate([-HW - 1, 0, 0])) }
let solid = body.subtract(all(early))
if (adds.length) solid = solid.add(all(adds))
solid = solid.subtract(all(cuts))
if (o.benches) { const b = o.benches; solid = solid.add(all([-1, 1].map(s => plan(rect(Math.min(s * b.hw, s * (NW + 0.1)), 0, Math.max(s * b.hw, s * (NW + 0.1)), b.y), -0.5, b.z)))) }
solid = solid.simplify(0.0015)
if (solid.status() !== 'NoError') throw new Error('not a solid: ' + solid.status())
const mesh = solid.getMesh(), nv = mesh.vertProperties.length / mesh.numProp, nt = mesh.triVerts.length / 3

// 'PRT2'; corners, triangles (uint32); the y where the shade in the niche begins, its back, the height its carving begins at, in
// millimetres, and a spare (uint16 each); corners as whole
// millimetres (int16 x, y, z); triangles as corner numbers (uint16, or uint32 from 65536 corners); what each is made of (uint8, KINDS); collapsed ones dropped
const KINDS = ['stone', 'ashlar', 'pale', 'ground', 'dark', 'wood']
const pos = new Int16Array(nv * 3)
for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = Math.round(mesh.vertProperties[i * mesh.numProp + k] * 1000)
const tri = [], kind = [], flat = (FIELD ?? 0) - 0.05, carvedFrom = o.plain ? 99 : (o.band ? o.band[0] : Z0)
for (let i = 0; i < nt; i++) {
	const [a, b, c] = mesh.triVerts.subarray(i * 3, i * 3 + 3), p = (v, k) => pos[v * 3 + k], u = [0, 1, 2].map(k => p(b, k) - p(a, k)), v = [0, 1, 2].map(k => p(c, k) - p(a, k))
	const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n)
	if (l <= 1) continue
	tri.push(a, b, c)
	const across = Math.abs(n[0]) > 0.999 * l, facing = Math.abs(n[1]) > 0.999 * l, y = (p(a, 1) + p(b, 1) + p(c, 1)) / 3000, z = (p(a, 2) + p(b, 2) + p(c, 2)) / 3000
	const on = facing && planes.find(q => Math.abs(q[0] - y) < 0.006 && z > q[1] && z < q[2]), outside = y > ND + 1 || (across && Math.abs(p(a, 0)) > HW * 1000 - 2)
	kind.push(KINDS.indexOf(on ? on[3] : (across || facing) && (outside || z < carvedFrom || y < flat) ? 'ashlar' : 'stone'))
}
const idx = nv < 65536 ? new Uint16Array(tri) : new Uint32Array(tri), head = Buffer.alloc(20)
head.write('PRT2'); head.writeUInt32LE(nv, 4); head.writeUInt32LE(kind.length, 8); head.writeUInt16LE(Math.round((FIELD ?? 0) * 1000), 12); head.writeUInt16LE(Math.round(ND * 1000), 14); head.writeUInt16LE(Math.round((o.plain ? 6 : carvedFrom) * 1000), 16)
writeFileSync(new URL(`../data/models/portal_${o.name}.bin`, import.meta.url), Buffer.concat([head, Buffer.from(pos.buffer), Buffer.alloc((4 - (20 + pos.byteLength) % 4) % 4), Buffer.from(idx.buffer), Buffer.from(kind)]))
console.log(`${o.name}: ${kind.length} triangles, ${nv} corners, ${(performance.now() - t0).toFixed(0)} ms; ${solid.volume().toFixed(1)} m³ left of ${(W * D * (H + 1.2)).toFixed(1)}`)
}

// the residence's: no carving. A deep pointed arch in a shallow frame, its vault in broad facets down to the back wall; there a
// pierced window over a door in a stepped frame, steps up to it
function residence({ W, D, H, aw, ah, deep, steps }, { cuts, early, adds, planes }) {
	const hw = aw / 2, spring = ah - 1.55, back = { hw: hw - 0.12, spring: 6.55, crown: 7.5 }, top = steps.n * steps.rise
	early.push(face(rect(-hw - 0.24, spring - 0.6, hw + 0.24, ah + 0.72), -1, 0.07))
	for (let i = 0; i < steps.n; i++) cuts.push(plan(rect(-hw, i ? i * steps.run : -1, hw, i === steps.n - 1 ? deep : (i + 1) * steps.run + 0.001), (i + 1) * steps.rise, back.spring + 0.01))
	const at = (P, y) => P.map(([x, z]) => [x, y, z])
	cuts.push(face(arched(hw, back.spring - 0.01, spring, ah, 32), -1, 0.62), Manifold.hull([...at(arched(hw - 0.06, back.spring - 0.01, spring, ah - 0.08, 8), 0.6), ...at(arched(back.hw, back.spring - 0.01, back.spring, back.crown, 8), deep)]))
	// the door
	for (const [w, z, d] of [[0.62, 4.75, 0.04], [0.5, 4.6, 0.08]]) early.push(face(rect(-w, top, w, z), deep - 0.01, deep + d))
	cuts.push(face(arched(0.4, top, top + 1.35, top + 2.05), deep - 0.01, deep + 0.3)); planes.push([deep + 0.3, 0, 9, 'dark'])
	// the window's screen, holes in a grid through to the dark
	const holes = []
	for (let i = -3; i <= 3; i++) for (let j = 0; j < 14; j++) { const x = (i + (j % 2) / 2 - 0.25) * 0.074; if (Math.abs(x) < 0.23) holes.push(circle(x, 5.5 + j * 0.068, 0.025, 6)) }
	cuts.push(face(rect(-0.27, 5.44, 0.27, 6.45), deep - 0.01, deep + 0.06), face(new CrossSection(holes, 'NonZero'), deep, deep + 0.16))
	planes.push([deep + 0.06, 5.4, 6.5, 'pale'], [deep + 0.16, 5.4, 6.5, 'dark'])
}

for (const o of [HALL, TOMB, EAST, HOUSE]) carve(o)
