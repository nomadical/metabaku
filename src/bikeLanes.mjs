// Bicycle lanes and bicycle parking (data/bike_lanes.json, scripts/build_bike_lanes.mjs): the Land Transport
// Agency's lanes as it drew them, a line each. A lane is marked as on the street: a white line on either side and
// a white bicycle on the surface every so often; where it crosses a street's carriageway it is painted green,
// as the agency paints them at junctions. At each parking place a short row of hoops, along the nearest street.
// The lines were drawn by hand, a point every hundred metres or so: a lane lies where they put it, which is not
// always where the model has its kerb.
import * as THREE from 'three'
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js'

const W = 1.5, LINE = 0.12, STEP = 4 // m: the lane's width, its lines', a vertex this often (the ground is followed in the shader)
const Y = 0.34, Y_GREEN = 0.33 // over the highest asphalt (streetsCore.mjs, ROAD_Y) and the pavements
const SIGN_EVERY = 45, SIGN_W = 1.05, SIGN_L = 1.75
const CROSS = 0.5, ROOM = 1 // a street is crossed at more than 30°; the green runs ROOM m past its kerbs
const RACKS = 600 // m: racks are drawn this near
const HOOPS = 3, HOOP_R = 0.38, HOOP_H = 0.8, HOOP_GAP = 0.75

function bicycle() {
	const c = document.createElement('canvas'); c.width = 128; c.height = 256
	const g = c.getContext('2d')
	g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'
	// seen from behind the handlebars: the bicycle lies along the lane, front wheel ahead
	for (const y of [62, 194]) { g.beginPath(); g.arc(64, y, 36, 0, Math.PI * 2); g.stroke() }
	g.beginPath(); g.moveTo(64, 194); g.lineTo(40, 128); g.lineTo(64, 62); g.moveTo(40, 128); g.lineTo(90, 128); g.lineTo(64, 194); g.moveTo(90, 128); g.lineTo(64, 62); g.stroke()
	g.beginPath(); g.moveTo(44, 50); g.lineTo(84, 50); g.moveTo(26, 128); g.lineTo(54, 128); g.stroke()
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
	return t
}

// doc: data/bike_lanes.json; roads: data/roads.json's `roads`, hwOf: a street's half width (streetsCore.mjs), for the
// green. Returns { group, flat, update(camera position) }: flat holds what lies on the ground (for terrain.drapeFine), group that and the racks.
export function buildBikeLanes(doc, proj, { roads = [], hwOf = () => 4, ground = () => 0 } = {}) {
	let update = () => false // true when the racks drawn changed
	// the streets' segments, in 60 m cells
	const cells = new Map(), C = 60
	for (const r of roads) {
		if (r.b || r.p.length < 2) continue // a bridge passes over
		const P = r.p.map(q => proj(q[0], q[1])), hw = hwOf(r)
		for (let i = 1; i < P.length; i++) {
			const s = [P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], hw]
			for (let x = Math.floor(Math.min(s[0], s[2]) / C); x <= Math.floor(Math.max(s[0], s[2]) / C); x++) for (let z = Math.floor(Math.min(s[1], s[3]) / C); z <= Math.floor(Math.max(s[1], s[3]) / C); z++) {
				const k = x * 100003 + z, L = cells.get(k)
				if (L) L.push(s); else cells.set(k, [s])
			}
		}
	}
	// where the stretch a -> b (unit u, length l) crosses a street: [from, to] along it, in metres
	function crossings(a, u, l) {
		const out = [], seen = new Set()
		for (let d = 0; d <= l; d += C / 2) {
			for (const s of cells.get(Math.floor((a[0] + u[0] * d) / C) * 100003 + Math.floor((a[1] + u[1] * d) / C)) || []) {
				if (seen.has(s)) continue
				seen.add(s)
				const sx = s[2] - s[0], sz = s[3] - s[1], sl = Math.hypot(sx, sz) || 1, cr = (u[0] * sz - u[1] * sx) / sl
				if (Math.abs(cr) < CROSS) continue
				const t = ((s[0] - a[0]) * sz - (s[1] - a[1]) * sx) / sl / cr, v = ((s[0] - a[0]) * u[1] - (s[1] - a[1]) * u[0]) / cr / sl
				if (t < 0 || t > l || v < 0 || v > 1) continue
				const half = (s[4] + ROOM) / Math.abs(cr)
				out.push([t - half, t + half])
			}
		}
		return out
	}

	const white = [], green = [], signs = [], signUv = []
	// a strip of width w about the offset o from the line a -> b, from d0 to d1 along it
	const strip = (into, a, u, d0, d1, o, w, y) => {
		const nx = -u[1], nz = u[0]
		for (let d = d0; d < d1 - 0.01; d += STEP) {
			const e = Math.min(d + STEP, d1), x0 = a[0] + u[0] * d, z0 = a[1] + u[1] * d, x1 = a[0] + u[0] * e, z1 = a[1] + u[1] * e
			const l = o - w / 2, r = o + w / 2
			into.push(x0 + nx * l, y, z0 + nz * l, x0 + nx * r, y, z0 + nz * r, x1 + nx * r, y, z1 + nz * r, x0 + nx * l, y, z0 + nz * l, x1 + nx * r, y, z1 + nz * r, x1 + nx * l, y, z1 + nz * l)
		}
	}
	for (const lane of doc.lanes || []) {
		const P = lane.p.map(q => proj(q[0], q[1]))
		let along = SIGN_EVERY / 2
		for (let i = 1; i < P.length; i++) {
			const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1])
			if (l < 0.05) continue
			const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
			// the corners: each stretch runs on half a lane's width into the next, so the lines meet
			const d0 = i > 1 ? -W / 2 : 0, d1 = i < P.length - 1 ? l + W / 2 : l
			strip(white, a, u, d0, d1, -W / 2, LINE, Y); strip(white, a, u, d0, d1, W / 2, LINE, Y)
			const X = crossings(a, u, l).sort((p, q) => p[0] - q[0])
			for (const [from, to] of X) strip(green, a, u, Math.max(0, from), Math.min(l, to), 0, W - LINE, Y_GREEN)
			for (; along < l; along += SIGN_EVERY) {
				if (X.some(([from, to]) => along > from - SIGN_L && along < to + SIGN_L)) continue
				const cx = a[0] + u[0] * along, cz = a[1] + u[1] * along, nx = -u[1] * SIGN_W / 2, nz = u[0] * SIGN_W / 2, fx = u[0] * SIGN_L / 2, fz = u[1] * SIGN_L / 2
				// left-back, right-back, right-front, left-front
				const q = [[cx + nx - fx, cz + nz - fz], [cx - nx - fx, cz - nz - fz], [cx - nx + fx, cz - nz + fz], [cx + nx + fx, cz + nz + fz]], t = [[0, 0], [1, 0], [1, 1], [0, 1]]
				for (const k of [0, 1, 2, 0, 2, 3]) { signs.push(q[k][0], Y, q[k][1]); signUv.push(...t[k]) }
			}
			along -= l
		}
	}

	const up = n => { const a = new Float32Array(n); for (let i = 1; i < n; i += 3) a[i] = 1; return new THREE.BufferAttribute(a, 3) }
	const geo = (pos, uv) => {
		const g = new THREE.BufferGeometry()
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
		g.setAttribute('normal', up(pos.length))
		if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
		return g
	}
	// thin layers over the street: drawn after it, pulled a little towards the eye
	const paint = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...more })
	const flat = new THREE.Group(), group = new THREE.Group()
	group.name = 'bikeLanes'
	const add = (pos, mat, uv) => { if (!pos.length) return; const m = new THREE.Mesh(geo(pos, uv), mat); m.frustumCulled = false; m.receiveShadow = true; flat.add(m) }
	add(green, paint(0x2f9a5a))
	add(white, paint(0xe9e7e0))
	add(signs, paint(0xe9e7e0, { map: bicycle(), transparent: true, alphaTest: 0.4 }), signUv)
	group.add(flat)

	// the racks: HOOPS hoops in a row along the street
	const P = doc.parking || []
	if (P.length) {
		const hoops = []
		for (let i = 0; i < HOOPS; i++) {
			const h = new THREE.TorusGeometry(HOOP_R, 0.03, 6, 12, Math.PI) // an arch in the x/y plane, its feet on y = 0
			h.scale(1, HOOP_H / HOOP_R, 1)
			h.rotateY(Math.PI / 2); h.translate((i - (HOOPS - 1) / 2) * HOOP_GAP, 0, 0) // across the row
			hoops.push(h)
		}
		const racks = new THREE.InstancedMesh(BufferGeometryUtils.mergeGeometries(hoops, false), new THREE.MeshStandardMaterial({ color: 0xb4bac0, roughness: 0.5, metalness: 0.4 }), P.length)
		const m = new THREE.Matrix4(), q = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1)
		P.forEach(([lon, lat, a], i) => { const [x, z] = proj(lon, lat); racks.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.2, z), q.setFromAxisAngle(yAxis, -(a || 0)), one)) })
		racks.frustumCulled = false; racks.castShadow = true
		group.add(racks)
		// a hoop is a pixel at a couple of hundred metres: only the racks near the camera are drawn, their matrices first
		const all = racks.instanceMatrix.array.slice(), at = new THREE.Vector3(Infinity, 0, 0)
		racks.count = 0
		update = cam => {
			if (at.distanceTo(cam) < RACKS / 6) return false
			at.copy(cam)
			const was = racks.count
			let n = 0
			for (let i = 0; i < P.length; i++) if (Math.hypot(all[i * 16 + 12] - cam.x, all[i * 16 + 14] - cam.z, cam.y - ground(all[i * 16 + 12], all[i * 16 + 14])) < RACKS) racks.instanceMatrix.array.set(all.subarray(i * 16, i * 16 + 16), n++ * 16)
			racks.count = n; racks.visible = n > 0
			racks.instanceMatrix.needsUpdate = true
			return n > 0 || was > 0
		}
	}
	return { group, flat, update, lanes: (doc.lanes || []).length, parking: P.length, greens: green.length / 18 }
}
