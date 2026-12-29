// Parts for the landmarks modelled by hand from photos (stately.mjs), after the Heydar Aliyev Foundation's
// (heydarFoundation.mjs): here the walls are skins with real openings in them, so windows sit back in the stone and a
// loggia is a room one can see into. What is only seen from near (glazing bars, balusters, dentils) is kept apart.
import * as THREE from 'three'

// facade kinds of sightDetail.mjs's shader
export const GLOW = 8, COURSED = 11, PLAIN = 13, PANE = 14, BRICK = 15, TILE = 16, LOZENGE = 17, SCALE = 18
const RAD = Math.PI / 180
// the wall of an outline that faces nearest to a compass bearing
export const facing = (ws, bearing) => ws.reduce((best, w) => { const o = w.at(0), n = w.at(0, 1), d = (n[0] - o[0]) * Math.sin(bearing * RAD) - (n[1] - o[1]) * Math.cos(bearing * RAD); return !best || d > best[0] ? [d, w] : best }, null)[1]
export const bays = (x0, x1, about) => { const n = Math.max(1, Math.round((x1 - x0) / about)), s = (x1 - x0) / n; return Array.from({ length: n }, (_, i) => ({ x: x0 + s * (i + 0.5), a: x0 + s * i, b: x0 + s * (i + 1), i, n, s })) }
const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l] }

// an opening's outline, anticlockwise from its bottom left. k: rect, disc, round, seg (a flat arch), point, ogee
function outline(S, { x, y, w, h, k = 'rect' }, e = 0) {
	if (k === 'disc') { S.absarc(x, y + h / 2, w / 2 + e, 0, Math.PI, false); S.absarc(x, y + h / 2, w / 2 + e, Math.PI, Math.PI * 2, false); return S }
	const l = x - w / 2 - e, r = x + w / 2 + e, b = y - e, t = y + h + e, H = (r - l) / 2
	S.moveTo(l, b); S.lineTo(r, b)
	if (k === 'round') { S.lineTo(r, t - H); S.absarc(x, t - H, H, 0, Math.PI, false) }
	else if (k === 'seg') { const s = H * 0.36; S.lineTo(r, t - s); S.quadraticCurveTo(x + H * 0.55, t, x, t); S.quadraticCurveTo(x - H * 0.55, t, l, t - s) }
	else if (k === 'point') { const s = t - H * 1.35; S.lineTo(r, s); S.quadraticCurveTo(r, s + H * 0.85, x, t); S.quadraticCurveTo(l, s + H * 0.85, l, s) }
	else if (k === 'ogee') { const s = t - H * 1.35; S.lineTo(r, s); S.bezierCurveTo(r, s + H * 0.75, x + H * 0.45, s + H * 0.85, x, t); S.bezierCurveTo(x - H * 0.45, s + H * 0.85, l, s + H * 0.75, l, s) }
	else { S.lineTo(r, t); S.lineTo(l, t) }
	S.closePath()
	return S
}

export function statelyKit(seed = 7) {
	const far = [], near = [], rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	function add(g, hex, st = PLAIN, a = 0, b = 0, list = far) {
		if (g.index) g = g.toNonIndexed()
		g.deleteAttribute('uv')
		const n = g.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3), s = new Float32Array(n * 3)
		for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); s.set([st, a, b], i * 3) }
		g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 3))
		list.push(g)
	}
	// boxes are most of a building: written straight into one buffer a list, without the face that lies on the wall
	const pool = new Map([[far, { p: [], n: [], c: [], s: [] }], [near, { p: [], n: [], c: [], s: [] }]]), tint = new Map()
	function box([ox, oz], [tx, tz], x0, x1, y0, y1, z0, z1, hex, st = PLAIN, list = far) {
		if (!tint.has(hex)) { const c = new THREE.Color(hex); tint.set(hex, [c.r, c.g, c.b]) }
		const B = pool.get(list), [cr, cg, cb] = tint.get(hex)
		const face = (nx, ny, nz, ...q) => { for (const i of [0, 1, 2, 0, 2, 3]) { const [x, y, z] = q[i]; B.p.push(ox + tx * x - tz * z, y, oz + tz * x + tx * z); B.n.push(tx * nx - tz * nz, ny, tz * nx + tx * nz); B.c.push(cr, cg, cb); B.s.push(st, 0, 0) } }
		face(0, 0, 1, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
		if (z0 !== 0) face(0, 0, -1, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
		face(1, 0, 0, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); face(-1, 0, 0, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
		face(0, 1, 0, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (y0 > 0) face(0, -1, 0, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
	}
	const all = list => {
		const B = pool.get(list)
		if (B.p.length) { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', B.p], ['normal', B.n], ['color', B.c], ['aS', B.s]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), 3)); list.push(g); B.p = []; B.n = []; B.c = []; B.s = [] }
		return list
	}
	// a plane to build on, from a towards b: x along the wall, y up, z out of it
	function plane(a, b) {
		const [tx, tz, L] = unit(a, b)
		const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-tz, 0, tx)).setPosition(a[0], 0, a[1])
		const w = { L, at: (x, z = 0) => [a[0] + tx * x - tz * z, a[1] + tz * x + tx * z], u0: x => a[0] * tx + a[1] * tz + x }
		w.put = (g, hex, st, p, q, list) => add(g.applyMatrix4(m), hex, st, p, q, list)
		w.box = (x0, x1, y0, y1, z0, z1, hex, st, list) => box(a, [tx, tz], x0, x1, y0, y1, z0, z1, hex, st, list)
		w.fine = (x0, x1, y0, y1, z0, z1, hex, st) => w.box(x0, x1, y0, y1, z0, z1, hex, st, near)
		// a wall `t` thick whose face is at z, with openings {x, y, w, h, k, glass, bars, frame, sill, hood, back}
		w.skin = (x0, x1, y0, y1, open, hex, { st = PLAIN, z = 0, t = 0.5, trim = 0xffffff, bar = 0x5a4634, a: p = 0, b: q = 0 } = {}) => {
			const S = new THREE.Shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(v => new THREE.Vector2(...v)))
			for (const o of open) S.holes.push(outline(new THREE.Path(), o.y <= y0 + 0.01 ? { ...o, y: y0 + 0.01, h: o.h - (y0 + 0.01 - o.y) } : o))
			w.put(new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false, curveSegments: open.every(o => o.w < 2.3) ? 3 : 5 }).translate(0, 0, z - t), hex, st, p, q)
			for (const o of open) w.dress(o, z, t, trim, bar)
		}
		w.dress = (o, z, t, trim, bar) => {
			const { x, y, w: W, h, frame = 0.22, glass = 0x5b564c } = o, hx = o.trim ?? trim, d = o.d ?? 0.14
			if (glass) {
				w.put(new THREE.ShapeGeometry(outline(new THREE.Shape(), o), 6).translate(0, 0, z - t + 0.12), glass, o.door || o.shut ? PLAIN : PANE, rnd())
				if (o.door) { w.fine(x - 0.04, x + 0.04, y, y + h * 0.8, z - t + 0.1, z - t + 0.2, 0x2a1b10); for (const s of [-1, 1]) for (const [p, q] of [[0.08, 0.38], [0.44, 0.76]]) w.fine(x + s * W * 0.25 - W * 0.17, x + s * W * 0.25 + W * 0.17, y + h * p, y + h * q, z - t + 0.1, z - t + 0.19, bar) }
				else {
					const [nx, ny] = o.bars || [2, 3], top = y + h * (o.k && o.k !== 'rect' ? 0.93 : 1)
					for (let i = 1; i < nx; i++) { const v = x - W / 2 + W * i / nx; w.fine(v - 0.045, v + 0.045, y, top - (o.k && o.k !== 'rect' ? Math.abs(i / nx - 0.5) * W * 0.5 : 0), z - t + 0.1, z - t + 0.2, bar) }
					for (let i = 1; i < ny; i++) { const v = y + h * i / ny; w.fine(x - W / 2, x + W / 2, v - 0.04, v + 0.04, z - t + 0.1, z - t + 0.19, bar) }
				}
			}
			if (frame) {
				const f = outline(new THREE.Shape(), o, frame); f.holes.push(outline(new THREE.Path(), o))
				w.put(new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false, curveSegments: W < 2.3 ? 3 : 5 }).translate(0, 0, z), hx, o.fst)
			}
			if (o.sill) { w.box(x - W / 2 - 0.35, x + W / 2 + 0.35, y - 0.3, y - 0.08, z, z + 0.32, hx); for (const s of [-1, 1]) w.fine(x + s * W * 0.42 - 0.1, x + s * W * 0.42 + 0.1, y - 0.62, y - 0.3, z, z + 0.24, hx) }
			if (o.hood) { w.box(x - W / 2 - 0.45, x + W / 2 + 0.45, y + h + 0.42, y + h + 0.64, z, z + 0.42, hx); w.box(x - W / 2 - 0.2, x + W / 2 + 0.2, y + h + 0.2, y + h + 0.42, z, z + 0.24, hx) }
		}
		// a gable: a triangle W wide standing on y
		w.gable = (x, W, y, rise, z, t, hex, st) => { const S = new THREE.Shape([[x - W / 2, y], [x + W / 2, y], [x, y + rise]].map(v => new THREE.Vector2(...v))); w.put(new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false }).translate(0, 0, z - t), hex, st) }
		// only the face of an arch: a flat ring round an opening's outline
		w.ring = (o, e, z, d, hex, st, p, q) => { const f = outline(new THREE.Shape(), o, e); f.holes.push(outline(new THREE.Path(), o)); w.put(new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, z), hex, st, p, q) }
		w.panel = (x0, x1, y0, y1, z, hex, st, p, q) => w.put(new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, z), hex, st, p, q)
		w.cyl = (x, y0, y1, r0, r1, z, hex, seg = 12, list) => w.put(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, true).translate(x, (y0 + y1) / 2, z), hex, PLAIN, 0, 0, list)
		w.column = (x, y0, y1, r, z, hex, seg = 12) => {
			w.box(x - r * 1.4, x + r * 1.4, y0, y0 + r * 0.8, z - r * 1.4, z + r * 1.4, hex)
			w.cyl(x, y0 + r * 0.8, y0 + r * 1.3, r * 1.3, r * 1.1, z, hex, seg, near); w.cyl(x, y0 + r * 1.3, y1 - r * 1.8, r, r * 0.86, z, hex, seg)
			w.cyl(x, y1 - r * 1.8, y1 - r * 0.6, r * 0.9, r * 1.4, z, hex, seg, near); w.box(x - r * 1.5, x + r * 1.5, y1 - r * 0.6, y1, z - r * 1.5, z + r * 1.5, hex)
		}
		w.pilaster = (x, W, y0, y1, d, hex, st) => {
			w.box(x - W / 2, x + W / 2, y0, y1, 0, d, hex, st)
			w.box(x - W / 2 - 0.12, x + W / 2 + 0.12, y0, y0 + 0.5, 0, d + 0.12, hex); w.box(x - W / 2 - 0.14, x + W / 2 + 0.14, y1 - 0.55, y1, 0, d + 0.14, hex); w.box(x - W / 2 - 0.05, x + W / 2 + 0.05, y1 - 0.95, y1 - 0.8, 0, d + 0.07, hex)
		}
		// a cornice h high standing d out, with dentils (or brackets, by their spacing)
		w.cornice = (x0, x1, y, h, d, hex, { z = 0, gap = 0.7, brackets } = {}) => {
			w.box(x0, x1, y, y + h * 0.25, z, z + d * 0.35, hex); w.box(x0 - d * 0.7, x1 + d * 0.7, y + h * 0.6, y + h * 0.8, z, z + d * 0.8, hex); w.box(x0 - d, x1 + d, y + h * 0.8, y + h, z, z + d, hex)
			w.box(x0, x1, y + h * 0.25, y + h * 0.6, z, z + d * 0.2, hex)
			const n = Math.max(1, Math.round((x1 - x0) / gap)), s = (x1 - x0) / n
			for (let i = 0; i < n; i++) w.box(x0 + s * (i + 0.27), x0 + s * (i + 0.73), y + h * (brackets ? 0.05 : 0.25), y + h * 0.6, z, z + d * (brackets ? 0.75 : 0.55), hex, PLAIN, near)
		}
		w.balustrade = (x0, x1, y, hex, { z = 0, h = 1, bay = 4, d = 0.3 } = {}) => {
			w.box(x0, x1, y, y + 0.16, z - d, z, hex); w.box(x0, x1, y + h - 0.16, y + h, z - d - 0.04, z + 0.04, hex)
			const n = Math.max(1, Math.round((x1 - x0) / bay)), s = (x1 - x0) / n
			for (let i = 0; i <= n; i++) { const x = Math.min(x1 - 0.22, Math.max(x0 + 0.22, x0 + s * i)); w.box(x - 0.22, x + 0.22, y, y + h + 0.06, z - d - 0.06, z + 0.06, hex) }
			for (let x = x0 + 0.42; x < x1 - 0.2; x += 0.42) w.put(new THREE.CylinderGeometry(0.06, 0.12, h - 0.32, 5, 1, true).translate(x, y + h / 2, z - d / 2), hex, PLAIN, 0, 0, near)
		}
		return w
	}
	// walls round an outline ([x, z] metres), each seen from outside left to right; those of a ring in either order
	function walls(P) {
		let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1] })
		const R = A > 0 ? [...P].reverse() : P // outwards is (-tz, tx) to the left of the way we go
		return R.map((p, i) => plane(p, R[(i + 1) % R.length]))
	}
	function slab(P, y0, y1, hex, st, a, b) {
		const S = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)))
		add(new THREE.ExtrudeGeometry(S, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), hex, st, a, b)
	}
	const lathe = (x, z, prof, hex, { seg = 24, st, a, b, sy = 0, from = 0, len = Math.PI * 2, list } = {}) => {
		const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y)), seg, from, len); if (sy) g.scale(1, sy, 1)
		add(g.translate(x, 0, z), hex, st, a, b, list)
	}
	// a regular polygon's corners round a point; t0: the bearing of the first
	const gon = (x, z, r, n, t0 = 0) => Array.from({ length: n }, (_, i) => { const t = t0 + i * 2 * Math.PI / n; return [x + r * Math.sin(t), z - r * Math.cos(t)] })
	// a hipped roof: the outline drawn in towards its middle by the share k, `rise` up, flat on top
	function hip(P, y, rise, k, hex, st) {
		const c = P.reduce((q, p) => [q[0] + p[0] / P.length, q[1] + p[1] / P.length], [0, 0]), Q = P.map(p => [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k]), v = []
		let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1] })
		const tri = (...t) => { for (const [x, h, z] of A > 0 ? [t[0], t[2], t[1]] : t) v.push(x, h, z) }
		P.forEach((p, i) => { const j = (i + 1) % P.length, a = [p[0], y, p[1]], b = [P[j][0], y, P[j][1]], d = [Q[j][0], y + rise, Q[j][1]], e = [Q[i][0], y + rise, Q[i][1]]; tri(a, b, d); tri(a, d, e) })
		if (k < 0.99) for (const t of THREE.ShapeUtils.triangulateShape(Q.map(q => new THREE.Vector2(q[0], q[1])), [])) { const n = t.map(i => [Q[i][0], y + rise, Q[i][1]]), o = (n[1][0] - n[0][0]) * (n[2][2] - n[0][2]) - (n[1][2] - n[0][2]) * (n[2][0] - n[0][0]); for (const q of o > 0 ? [n[0], n[2], n[1]] : n) v.push(...q) }
		const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.computeVertexNormals(); add(g, hex, st)
	}
	const disc = r => new THREE.TorusGeometry(r * 0.75, r * 0.25, 4, 10)
	const pane = r => new THREE.CircleGeometry(r, 18)
	return { get far() { return all(far) }, get near() { return all(near) }, small: near, disc, pane, add, plane, walls, slab, lathe, gon, hip, rnd }
}
