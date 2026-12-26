// The Heydar Aliyev Foundation on Niyazi street, modelled by hand from photos (Commons: "Sabayil, Baku, Azerbaijan -
// panoramio (53)"; a visitor's photo of July 2023): six storeys of honey limestone in banded courses, windows in
// pairs between two tiers of engaged columns, pointed windows on the fifth storey, a portal bay with a tall panel of
// carved star lattice, a bracketed cornice, and a round corner under a turret with a scaled metal dome.
// Everything stands on the OSM outline; heights are read off the photos, to about 3 m.
import * as THREE from 'three'

const STONE = 0xcca67a, TRIM = 0xe3c5a0, CARVED = 0xc59d70, DOOR = 0x3a2617, WOOD = 0x5a3b22, IRON = 0x23262a, METAL = 0x98a0a5
// facade kinds of src/sightDetail.mjs's shader: banded courses, star lattice, plain stone, window glass
const COURSED = 11, LATTICE = 12, PLAIN = 13, PANE = 14
const TOP = 28.2, R = 5.2, IN = 4.7 // cornice height; the round corner's radius and how far its axis is in from both fronts

// `P`: the outline in scene metres, first point the street corner, last wall the front. `out`: facade geometries
// ({position, normal, color, aS}); `parts`: metal parts; `roof(ring, y, colour, rise, inset)`: a hipped roof
export function heydarFoundation(P, out, parts, roof) {
	const seq = [P[0], ...P.slice(1).reverse()] // walls run left to right as seen from outside
	let seed = 7
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	function add(g, hex, st = PLAIN, a = 0, b = 0) {
		if (g.index) g = g.toNonIndexed()
		g.deleteAttribute('uv')
		const n = g.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3), s = new Float32Array(n * 3)
		for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); s.set([st, a, b], i * 3) }
		g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 3))
		out.push(g)
	}
	// a plane to build on: x along the wall, y up, z out of it
	function plane(ox, oz, tx, tz) {
		const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-tz, 0, tx)).setPosition(ox, 0, oz)
		const put = (g, hex, st, a, b) => add(g.applyMatrix4(m), hex, st, a, b)
		const box = (x0, x1, y0, y1, z0, z1, hex, st, a, b) => put(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, st, a, b)
		// an opening's outline: a rectangle, or one ending in a pointed arch
		const outline = (S, x, y, w, h, pointed) => {
			const l = x - w / 2, r = x + w / 2, s = y + h - w * 0.62
			S.moveTo(l, y); S.lineTo(r, y)
			if (pointed) { S.lineTo(r, s); S.quadraticCurveTo(r, s + w * 0.36, x, y + h); S.quadraticCurveTo(l, s + w * 0.36, l, s) } else { S.lineTo(r, y + h); S.lineTo(l, y + h) }
			S.closePath(); return S
		}
		function window(x, y, w, h, z, { pointed, lights = 2, plain } = {}) {
			const e = 0.26, f = outline(new THREE.Shape(), x, y - e, w + 2 * e, h + 2 * e + (pointed ? 0.25 : 0), false)
			f.holes.push(outline(new THREE.Path(), x, y, w, h, pointed))
			put(new THREE.ExtrudeGeometry(f, { depth: 0.24, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, z), pointed ? CARVED : TRIM)
			const pane = new THREE.ShapeGeometry(outline(new THREE.Shape(), x, y, w, h, pointed), 4).translate(0, 0, z + 0.1)
			put(pane, 0x6b5138, PANE, rnd())
			for (let i = 1; i < lights; i++) { const at = x - w / 2 + w * i / lights; box(at - 0.05, at + 0.05, y, y + h * (pointed ? 0.9 : 1), z, z + 0.18, lights > 2 ? TRIM : WOOD) }
			box(x - w / 2, x + w / 2, y + h * 0.66, y + h * 0.66 + 0.08, z, z + 0.16, WOOD)
			if (plain) return
			box(x - w / 2 - 0.4, x + w / 2 + 0.4, y - 0.42, y - 0.22, z, z + 0.42, TRIM) // sill, a carved apron under it
			box(x - w / 2, x + w / 2, y - 0.95, y - 0.5, z, z + 0.14, CARVED)
			if (!pointed) for (const k of lights > 2 ? [-1.3, -0.65, 0, 0.65, 1.3] : [0]) box(x + k - 0.17, x + k + 0.17, y + h + 0.1, y + h + 0.7, z, z + 0.34, TRIM) // keystones
		}
		function column(x, y0, y1, r, z) {
			const cyl = (a, b, h, y) => put(new THREE.CylinderGeometry(a, b, h, 12).translate(x, y + h / 2, z + r * 0.45), TRIM)
			box(x - r * 1.45, x + r * 1.45, y0, y0 + r, z, z + r * 1.9, TRIM)
			cyl(r * 1.1, r * 1.3, r * 0.5, y0 + r); cyl(r * 0.9, r, y1 - y0 - r * 3.6, y0 + r * 1.5); cyl(r * 1.5, r * 0.95, r * 1.3, y1 - r * 2.1)
			box(x - r * 1.65, x + r * 1.65, y1 - r * 0.8, y1, z, z + r * 2.1, TRIM)
		}
		const pier = (x, w, y0, y1, z) => box(x - w / 2, x + w / 2, y0, y1, z, z + 0.45, TRIM, COURSED)
		const tiers = (x, z) => { pier(x, 1.3, 1, 5.9, z); column(x, 6.5, 14.5, 0.42, z); column(x, 15, 22.9, 0.4, z); column(x, 23.3, 26.7, 0.3, z) }
		function cornice(x0, x1, y, z, d) {
			box(x0, x1, y - 0.35, y, z, z + d * 0.3, TRIM)
			const n = Math.max(1, Math.round((x1 - x0) / 0.95)), step = (x1 - x0) / n
			for (let i = 0; i < n; i++) { const x = x0 + step * (i + 0.5); box(x - 0.17, x + 0.17, y, y + 0.35, z, z + d * 0.45, CARVED); box(x - 0.26, x + 0.26, y + 0.35, y + 0.75, z, z + d * 0.8, TRIM) }
			box(x0, x1, y + 0.75, y + 1.3, z, z + d, TRIM)
		}
		return { put, box, window, column, pier, tiers, cornice }
	}
	const ROWS = [[7.6, 2.4], [11.5, 2.4], [15.95, 2.35], [19.9, 2.5, true], [24, 2]]
	const pair = (w, x, z, rich) => {
		rich ? w.window(x, 1.7, 4, 3.1, z, { lights: 3 }) : [-1.6, 1.6].forEach(o => w.window(x + o, 2, 1.45, 2.6, z, { plain: true }))
		for (const [y, h, pointed] of ROWS) for (const o of [-1.55, 1.55]) w.window(x + o, y, 1.4, h, z, { pointed: pointed && rich, plain: !rich })
	}
	const strings = (w, a, b) => { w.box(a, b, 0, 1, 0, 0.3, STONE); w.box(a, b, 5.9, 6.5, 0, 0.4, TRIM); w.box(a, b, 10.45, 10.7, 0, 0.16, TRIM); w.box(a, b, 14.5, 15, 0, 0.4, TRIM); w.box(a, b, 18.75, 18.98, 0, 0.16, TRIM); w.box(a, b, 22.9, 23.3, 0, 0.36, TRIM); w.cornice(a, b, 26.9, 0, 1.1) }

	// the walls, the street corner cut off where the round tower stands
	const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l] }
	const tf = dir(seq[0], seq[1]), ts = dir(seq.at(-1), seq[0])
	const ring = [[seq[0][0] + tf[0] * IN, seq[0][1] + tf[1] * IN], ...seq.slice(1), [seq[0][0] - ts[0] * IN, seq[0][1] - ts[1] * IN]]
	const shape = new THREE.Shape(); ring.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)))
	add(new THREE.ExtrudeGeometry(shape, { depth: TOP + 0.9, bevelEnabled: false }).rotateX(-Math.PI / 2), STONE, COURSED)
	roof(ring, TOP + 0.55, METAL, 2.2, 5)

	seq.forEach((a, i) => {
		const b = seq[(i + 1) % seq.length], [tx, tz, L] = dir(a, b), w = plane(a[0], a[1], tx, tz)
		if (i === 0) { front(w, L); return }
		const side = i === seq.length - 1, x0 = side ? 0.4 : 0, x1 = side ? L - IN : L
		strings(w, x0 - 0.4, x1)
		const n = Math.floor((x1 - x0) / 6.2), step = (x1 - x0) / (n || 1)
		for (let k = 0; k < n; k++) { pair(w, x0 + step * (k + 0.5), 0, side); if (side) w.tiers(x0 + step * k + (k ? 0 : 0.3), 0) }
	})

	function front(w, L) {
		const c = 19.7, W = 6.3, z = 0.75 // the portal bay: its middle, half-width and how far it stands forward
		strings(w, IN, c - W); strings(w, c + W, L + 0.4)
		pair(w, 9.25, 0, true); pair(w, 29.4, 0, true); pair(w, 36.4, 0, true)
		w.tiers(32.9, 0); w.tiers(L - 0.5, 0)
		w.box(c - W, c + W, 0, 30, -1, z, STONE, COURSED)
		w.box(c - W - 0.1, c + W + 0.1, 0, 1, 0, z + 0.3, STONE)
		// the doorway: steps, a dark door in a carved frame, a triple window over it
		for (let k = 0; k < 4; k++) w.box(c - 2.6 + k * 0.1, c + 2.6 - k * 0.1, 0, 0.25 * (k + 1), z, z + 2.2 - k * 0.45, TRIM)
		for (const s of [-1, 1]) w.box(Math.min(c + s * 1.75, c + s * 2.5), Math.max(c + s * 1.75, c + s * 2.5), 0, 10.2, z, z + 0.5, CARVED)
		w.box(c - 2.5, c + 2.5, 9.7, 10.2, z, z + 0.5, CARVED); w.box(c - 1.75, c + 1.75, 5.7, 6.9, z, z + 0.3, CARVED)
		w.box(c - 1.75, c + 1.75, 1, 5.7, z, z + 0.06, DOOR)
		for (const s of [-0.85, 0.85]) for (const [y0, y1] of [[1.3, 2.6], [2.9, 4.6]]) w.box(c + s - 0.6, c + s + 0.6, y0, y1, z, z + 0.14, WOOD)
		w.window(c, 7.2, 3, 2.4, z, { lights: 3, plain: true })
		for (const s of [-1, 1]) for (const o of [3.45, 5.15]) {
			const x = c + s * o
			w.column(x, 1, 10.25, 0.52, z)
			w.pier(x, 1.15, 11.9, 15.2, z); w.column(x, 15.2, 22.9, 0.44, z); w.column(x, 23.4, 27.2, 0.36, z)
		}
		w.box(c - W, c - 2.75, 22.9, 23.4, z, z + 0.3, TRIM); w.box(c + 2.75, c + W, 22.9, 23.4, z, z + 0.3, TRIM)
		w.cornice(c - W - 0.4, c + W + 0.4, 10.6, z, 1.2)
		// the carved panel: a dark border of small stars round a pale frame and a field of larger ones
		const mx = seq[0][0] + tf[0] * c, mz = seq[0][1] + tf[1] * c, u0 = mx * tf[0] + mz * tf[1] // its middle along the wall, as the shader measures
		const panel = (hw, y0, y1, d, hex, cell) => {
			w.put(new THREE.PlaneGeometry(hw * 2, y1 - y0).translate(c, (y0 + y1) / 2, z + d), hex, LATTICE, u0, cell)
		}
		w.box(c - 2.75, c + 2.75, 12.1, 27, z, z + 0.16, TRIM)
		panel(2.5, 12.35, 26.75, 0.18, 0xbfa889, 0.8)
		w.box(c - 1.6, c + 1.6, 13.4, 25.7, z, z + 0.28, TRIM)
		panel(1.3, 13.7, 25.4, 0.3, 0xecd2ab, 1.3)
		w.cornice(c - W - 0.3, c + W + 0.3, 27.6, z, 1.1)
	}
	// the round corner and its turret
	const cx = seq[0][0] + (tf[0] - ts[0]) * IN, cz = seq[0][1] + (tf[1] - ts[1]) * IN
	const nf = [-tf[1], tf[0]], ns = [-ts[1], ts[0]], mid = Math.atan2(nf[1] + ns[1], nf[0] + ns[0])
	const drum = (r, y0, y1, hex, st) => add(new THREE.CylinderGeometry(r, r, y1 - y0, 32).translate(cx, (y0 + y1) / 2, cz), hex, st)
	const facing = (deg, r) => { const a = mid + deg * Math.PI / 180, nx = Math.cos(a), nz = Math.sin(a); return plane(cx + nx * r, cz + nz * r, nz, -nx) }
	drum(R, 0, TOP + 0.9, STONE, COURSED)
	for (const [y0, y1, d] of [[0, 1, 0.3], [5.9, 6.5, 0.4], [10.45, 10.7, 0.16], [14.5, 15, 0.4], [18.75, 18.98, 0.16], [22.9, 23.3, 0.36], [26.55, 26.9, 0.33], [27.65, 28.2, 1.1]]) drum(R + d, y0, y1, y0 ? TRIM : STONE)
	for (let a = -72; a <= 72; a += 9) { const w = facing(a, R); w.box(-0.17, 0.17, 26.9, 27.25, -0.2, 0.5, CARVED); w.box(-0.26, 0.26, 27.25, 27.65, -0.2, 0.88, TRIM) }
	for (const a of [-32, 0, 32]) {
		const w = facing(a, R)
		w.window(0, 1.8, 1.5, 3, 0, {})
		for (const [y, h, pointed] of ROWS) w.window(0, y, 1.35, h, 0, { pointed })
		for (const y of [7.1, 15.4]) { // iron balconies
			w.box(-1.1, 1.1, y - 0.12, y, 0, 0.75, TRIM); w.box(-1.1, 1.1, y + 0.8, y + 0.88, 0.67, 0.75, IRON)
			for (let k = 0; k <= 8; k++) w.box(-1.1 + k * 0.27, -1.05 + k * 0.27, y, y + 0.8, 0.68, 0.74, IRON)
		}
	}
	for (const a of [-47, -16, 16, 47]) facing(a, R - 0.05).tiers(0, 0)
	const r = 4.5
	drum(r, TOP, 32.3, STONE, COURSED); drum(r + 0.2, 31.3, 31.6, TRIM); drum(r + 0.5, 32.1, 32.6, TRIM)
	for (let a = -150; a <= 180; a += 30) facing(a, r).window(0, 29.5, 0.95, 1.6, 0, { pointed: true, plain: true })
	const profile = [[4.75, 32.6], [4.6, 33.5], [4.1, 34.6], [3.3, 35.6], [2.3, 36.35], [2.15, 36.45], [2.15, 36.75], [1.95, 37.3], [1.4, 38], [0.7, 38.6], [0.12, 39.3]].map(([x, y]) => new THREE.Vector2(x, y))
	const metal = (g, hex) => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g) }
	metal(new THREE.LatheGeometry(profile, 16).translate(cx, 0, cz), METAL)
	metal(new THREE.ConeGeometry(0.1, 4.2, 6).translate(cx, 41.2, cz), 0x5a5f62)
}
