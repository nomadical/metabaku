// More landmarks modelled by hand from photos (Wikimedia Commons), with the kit of statelyKit.mjs: the Olympic Stadium
// and the National History Museum (Taghiyev's palace).
import * as THREE from 'three'
import { statelyKit, facing, bays, COURSED, PLAIN, PANE, GLOW } from './statelyKit.mjs?v=2'

// ---------- the Olympic Stadium ----------
// a round drum of pale shingled panels leaning out over a dark concourse, a ring of a roof with a lattice at its inner
// edge, turquoise stands below and grey above, a running track round the pitch. At night colours run round the drum
export function olympicStadium(P) {
	const K = statelyKit(61), N = 96, c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0])
	// the outline's radius at an angle, evened out from its 26 corners
	const polar = P.map(([x, z]) => [Math.atan2(z - c[1], x - c[0]), Math.hypot(x - c[0], z - c[1])])
	const R = Array.from({ length: N }, (_, i) => {
		const t = i / N * 2 * Math.PI; let s = 0, n = 0
		for (const [a, r] of polar) { const d = Math.abs(((a - t) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI), w = Math.exp(-((d / 0.17) ** 2)); s += r * w; n += w }
		return s / n
	})
	let far = 0, turn = 0; for (let i = 0; i < N / 2; i++) { const d = R[i] + R[i + N / 2]; if (d > far) { far = d; turn = i / N * 2 * Math.PI } } // the pitch lies along the longest way across
	const D = Math.PI * 2 / N
	// a point by its place round (0..N), how far out (0: the track's edge, 1: the outline) and its height
	const at = (i, k, y) => {
		const t = i * D, f = ((i % N) + N) % N, a = Math.floor(f), r1 = R[a] + (R[(a + 1) % N] - R[a]) * (f - a), q = t - turn, r0 = 1 / Math.hypot(Math.cos(q) / 96, Math.sin(q) / 62), r = r0 + (r1 - r0) * k
		return [c[0] + r * Math.cos(t), y, c[1] + r * Math.sin(t)]
	}
	const quads = new Map()
	const quad = (hex, st, b, p, q, r, s) => { const k = hex + '/' + st + '/' + b; if (!quads.has(k)) quads.set(k, []); quads.get(k).push(...p, ...q, ...r, ...p, ...r, ...s) }
	// a band all round from (k0, y0) to (k1, y1), seen from the side it turns to
	const band = (k0, y0, k1, y1, hex, st = PLAIN, step = 1, inside = false) => { for (let i = 0; i < N; i += step) { const a = at(i, k0, y0), b = at(i + step, k0, y0), d = at(i + step, k1, y1), e = at(i, k1, y1); inside ? quad(typeof hex === 'function' ? hex(i) : hex, st, st === GLOW ? i / N : 0, a, b, d, e) : quad(typeof hex === 'function' ? hex(i) : hex, st, st === GLOW ? i / N : 0, b, a, e, d) } }
	const Y0 = 9, Y1 = 53, ROWS = 13, out = y => { const t = (y - Y0) / (Y1 - Y0); return 0.9 + 0.1 * Math.sin(Math.min(1, t * 1.35) * Math.PI / 2) - 0.02 * t * t }
	// the concourse: a dark wall set back behind columns, a slab over it
	band(0.8, 0, 0.8, 8, 0x4a4d50); band(1.03, 7.4, 1.03, 8.4, 0xb9b6ae); band(0.8, 7.4, 1.03, 7.4, 0x6f6e6a, PLAIN, 1, false); band(1.03, 8.4, 0.86, 8.4, 0xcac6bc)
	for (let i = 0; i < N; i += 2) { const p = at(i + 0.5, 0.97, 0); K.lathe(p[0], p[2], [[0.6, 0], [0.6, 7.5]], 0xb9b6ae, { seg: 6 }) }
	// the drum: rows of long panels, each row lapping over the one below, with dark slits between them here and there
	const h = (Y1 - Y0) / ROWS, tone = [0xcfd3d5, 0xb9c0c4, 0xc5cacd, 0xa9b1b6]
	for (let r = 0; r < ROWS; r++) {
		const y0 = Y0 + r * h, y1 = y0 + h, k0 = out(y0) + 0.012, k1 = out(y1) - 0.002
		band(k0 - 0.014, y0, k0, y0, 0x565a5e)
		for (let i = 0; i < N; i += 2) {
			const s = i + (r * 0.75) % 2, e = s + 2, g = K.rnd()
			quad(tone[Math.floor(g * 4)], GLOW, +(((s % N) / N)).toFixed(3), at(e, k0, y0), at(s, k0, y0), at(s, k1, y1), at(e, k1, y1))
			if (g > 0.35) { const w = 0.5 + g * 0.8, u = s + 0.15, z = 0.004; quad(0x3d4347, PLAIN, 0, at(u + w, k0 + z, y0 + 0.35), at(u, k0 + z, y0 + 0.35), at(u, k0 + z, y0 + 0.95), at(u + w, k0 + z, y0 + 0.95)) }
		}
	}
	// the roof: pale sheets with ribs, its inner edge a lattice hung with lamps
	const K0 = out(Y1), KI = 0.4
	band(K0 + 0.012, Y1 - 0.4, K0 + 0.012, Y1 + 1.4, 0xf1f1ee)
	band(K0 + 0.012, Y1 + 1.4, 0.72, Y1 + 5, i => (i % 4 < 2 ? 0xe9e8e3 : 0xdcdcd8)); band(0.72, Y1 + 5, KI, Y1 + 5.6, i => (i % 4 < 2 ? 0xf0efea : 0xe2e2de))
	band(K0, Y1 + 0.6, KI, Y1 + 1.6, 0x6d7276, PLAIN, 1, true) // its underside
	const strut = (p, q, r, hex) => { const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 4, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); K.add(g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), hex) }
	for (let i = 0; i < N; i += 2) {
		const a = at(i, KI, Y1 + 1.6), b = at(i + 2, KI, Y1 + 1.6), d = at(i, KI, Y1 + 5.6), e = at(i + 2, KI, Y1 + 5.6)
		strut(a, b, 0.4, 0xf4f4f0); strut(d, e, 0.4, 0xf4f4f0); strut(a, d, 0.25, 0xf4f4f0); strut(a, e, 0.18, 0xf4f4f0); strut(d, b, 0.18, 0xf4f4f0)
		quad(0xfff6d8, PANE, 1, at(i + 0.3, KI - 0.006, Y1 + 0.5), at(i + 1.7, KI - 0.006, Y1 + 0.5), at(i + 1.7, KI - 0.006, Y1 + 1.5), at(i + 0.3, KI - 0.006, Y1 + 1.5))
	}
	// the stands, row on row, with stairs between the blocks
	const stand = (k0, y0, k1, y1, n, A, B) => { for (let r = 0; r < n; r++) { const a = k0 + (k1 - k0) * r / n, b = k0 + (k1 - k0) * (r + 1) / n, p = y0 + (y1 - y0) * r / n, q = y0 + (y1 - y0) * (r + 1) / n; band(a, p, a, q, 0x53706f, PLAIN, 1, true); band(a, q, b, q, i => (i % 6 === 0 ? 0xb9b7ae : (i + r * 5) % 7 < 3 ? A : B), PLAIN, 1, true) } }
	band(0, 0, 0, 2.2, 0xd8d5cb, PLAIN, 1, true); stand(0, 2.2, 0.3, 14, 9, 0x2f9a97, 0x3fb0a9)
	band(0.3, 14, 0.3, 20, i => (i % 2 ? 0x2c3438 : 0x4b5559), PANE, 1, true); band(0.3, 20, 0.27, 20, 0xd8d5cb, PLAIN, 1, false); band(0.27, 20, 0.27, 21.5, 0xd8d5cb, PLAIN, 1, true)
	stand(0.27, 21.5, 0.8, 45, 14, 0x4d6f78, 0x5f828a); band(0.8, 45, 0.86, 45, 0xb9b6ae, PLAIN, 1, true); band(0.88, 44, 0.9, Y1 + 0.8, 0xb8423f, GLOW, 1, true)
	for (const q of [0, 1]) { const i = (turn / D) + q * N / 2, a = at(i - 1.4, 0.72, 44), b = at(i + 1.4, 0.72, 44), w = K.plane([b[0], b[2]], [a[0], a[2]]); w.box(0, w.L, 41, 47.5, -0.5, 0.6, 0x22262a) } // the two big screens
	for (const [k, v] of quads) {
		const [hex, st, b] = k.split('/').map(Number), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); K.add(g, hex, st, st === PANE ? 0.8 : 0, b)
	}
	// the track and the pitch
	const flat = (a, b, y, hex) => { const g = new THREE.CircleGeometry(1, 64); g.scale(a, b, 1).rotateX(-Math.PI / 2).rotateY(-turn).translate(c[0], y, c[1]); K.add(g, hex) }
	flat(98, 64, 0.3, 0xb8553c); flat(82, 47, 0.42, 0x4d9a3f)
	for (let i = 0; i < 4; i++) { const r = 0.85 + i * 0.035, g = new THREE.RingGeometry(1, 1.0035, 72); g.scale(98 * r, 64 * (r - 0.02), 1).rotateX(-Math.PI / 2).rotateY(-turn).translate(c[0], 0.46, c[1]); K.add(g, 0xf0e6dc) }
	const tx = Math.cos(turn), tz = Math.sin(turn), F = K.plane([c[0] - tx * 52.5, c[1] - tz * 52.5], [c[0] + tx * 52.5, c[1] + tz * 52.5])
	for (let i = 0; i < 14; i++) F.box(i * 7.5, i * 7.5 + 7.5, 0, 0.5, -34, 34, i % 2 ? 0x55a845 : 0x469539)
	const line = (x0, x1, z0, z1) => F.box(x0, x1, 0.4, 0.54, z0, z1, 0xf6f6f2)
	for (const z of [-34, 34]) line(0, 105, z - 0.15, z + 0.15)
	for (const x of [0, 52.5, 105]) line(x - 0.15, x + 0.15, -34, 34)
	for (const [a, b] of [[0, 16.5], [88.5, 105]]) { for (const z of [-20.2, 20.2]) line(a, b, z - 0.13, z + 0.13); const x = a ? a : b; line(x - 0.13, x + 0.13, -20.2, 20.2) }
	K.add(new THREE.RingGeometry(9, 9.3, 32).rotateX(-Math.PI / 2).translate(c[0], 0.56, c[1]), 0xf6f6f2)
	return K
}

// ---------- the National History Museum: Taghiyev's palace, 1896 ----------
// two storeys of coursed cream stone; at one cut corner a glazed iron bay, at the other a balcony under the date; two
// pavilions with white zinc domes on the front between them
export function historyMuseum(P) {
	const K = statelyKit(71), S = 0xcbb68c, T = 0xe0cfa8, WOOD = 0x6a3420, IRON = 0x2b3338, ZINC = 0xdfe3e4, SHUT = 0xb59b6a, H = 12
	const ws = K.walls(P), front = facing(ws.filter(w => w.L > 20), 140), side = facing(ws.filter(w => w.L > 20), 230), east = facing(ws.filter(w => w.L > 20), 54), glazed = facing(ws.filter(w => w.L < 7), 191), dated = facing(ws.filter(w => w.L < 7), 90)
	const railing = (w, a, b, y, z, h = 0.95) => { w.box(a, b, y + h - 0.08, y + h, z - 0.08, z, IRON); w.box(a, b, y + 0.06, y + 0.14, z - 0.06, z, IRON); for (const o of bays(a, b, 0.55)) { w.box(o.a - 0.025, o.a + 0.025, y, y + h, z - 0.06, z - 0.01, IRON); w.put(new THREE.TorusGeometry(0.17, 0.028, 4, 10).translate(o.x, y + h * 0.5, z - 0.04), IRON, PLAIN, 0, 0, K.small) } }
	const below = (o, W = 2.3) => ({ x: o.x, y: 0.45, w: W, h: 3.6, glass: SHUT, shut: true, frame: 0, bars: [1, 9], bar: 0x9c8456 })
	const upper = o => ({ x: o.x, y: 6.7, w: 1.4, h: 2.8, frame: 0.24, trim: T, bars: [2, 3] })
	const pediment = (w, x) => { for (const s of [-1, 1]) w.box(x + s * 0.95 - 0.13, x + s * 0.95 + 0.13, 9.2, 9.95, 0, 0.34, T); w.box(x - 1.3, x + 1.3, 9.95, 10.12, 0, 0.45, T); w.gable(x, 2.6, 10.12, 0.62, 0.36, 0.36, T); w.box(x - 1, x + 1, 6.2, 6.45, 0, 0.25, T) }
	const top = (w, a, b) => { w.box(a, b, 4.9, 5.15, 0, 0.22, T); w.box(a, b, 5.5, 5.75, 0, 0.3, T); w.box(a, b, 0, 0.45, 0, 0.18, T); w.cornice(a, b, H - 1, 1, 0.75, T, { gap: 0.6, brackets: true }) }
	const crown = (w, a, b) => { const B = bays(a, b, 4.2); for (const o of B) { w.box(o.a - 0.35, o.a + 0.35, H, H + 1.25, -0.6, 0.05, T); railing(w, o.a + 0.35, o.b - 0.35, H, -0.2, 1) } w.box(b - 0.35, b + 0.35, H, H + 1.25, -0.6, 0.05, T) }
	const balcony = (w, a, b, z = 1.3) => { w.box(a, b, 5.75, 6.05, 0, z, T); for (const o of bays(a, b, 2.2)) for (const x of [o.a + 0.25]) { w.box(x - 0.16, x + 0.16, 5.1, 5.75, 0, z * 0.8, T); w.box(x - 0.16, x + 0.16, 4.7, 5.1, 0, z * 0.4, T) } railing(w, a, b, 6.05, z); for (const x of [a + 0.03, b - 0.03]) w.box(x - 0.03, x + 0.03, 6.05, 7, 0, z, IRON) }
	// plain bays from a to b, or arched ones behind a balcony
	const run = (w, a, b, arched, gap = 3.7) => {
		if (b - a < 1.6) { w.skin(a, b, 0, H, [], S, { st: COURSED }); top(w, a, b); return }
		const B = bays(a, b, gap)
		w.skin(a, b, 0, 5, B.map(o => below(o)), S, { st: COURSED, bar: 0x9c8456 }); w.skin(a, b, 5, H, B.map(o => arched ? { x: o.x, y: 6.05, w: 1.9, h: 3.9, k: 'round', frame: 0.26, trim: T, bars: [2, 3] } : upper(o)), S, { bar: WOOD })
		for (const o of B) arched ? w.box(o.x - 0.2, o.x + 0.2, 9.8, 10.6, 0, 0.35, T) : pediment(w, o.x)
		if (arched) { for (const o of [...B.map(q => q.a), b]) w.pilaster(o, 0.5, 5.75, H - 1, 0.18, T); balcony(w, a + 0.3, b - 0.3) }
		top(w, a, b); crown(w, a, b)
	}
	// a pavilion standing a little out, with an attic and a dome of white zinc
	const pavilion = (w, x) => {
		const W = 5.6, a = x - W / 2, b = x + W / 2, z = 0.4
		w.skin(a, b, 0, 5, [below({ x }, 2.6)], S, { st: COURSED, z, t: 0.9, bar: 0x9c8456 }); w.skin(a, b, 5, 14.6, [{ x, y: 6.05, w: 2.1, h: 4.1, k: 'round', frame: 0.3, trim: T, bars: [2, 3] }, ...[-0.8, 0.8].map(d => ({ x: x + d, y: 12.4, w: 0.8, h: 1.2, frame: 0.14, trim: T, bars: [1, 1] }))], S, { z, t: 0.9, bar: WOOD })
		for (const s of [a + 0.35, b - 0.35]) for (const [y0, y1] of [[5.75, 11.2]]) w.box(s - 0.3, s + 0.3, y0, y1, z, z + 0.16, T)
		for (const [y, h, d] of [[4.9, 0.25, 0.22], [5.5, 0.25, 0.3], [11.1, 0.5, 0.5], [11.6, 0.35, 0.75], [14.2, 0.35, 0.45], [14.55, 0.3, 0.7]]) w.box(a - (d - 0.2), b + (d - 0.2), y, y + h, y > 14 ? -W - 0.3 : 0, z + d, T)
		for (const [p, q] of [[a, a + 0.4], [b - 0.4, b]]) w.box(p, q, H - 0.2, 14.5, -W, z - 0.05, S); w.box(a, b, H - 0.2, 14.5, -W, -W + 0.4, S)
		const o = w.at(x, z - W / 2 - 0.1), e = w.at(x + 1, z - W / 2 - 0.1), t0 = Math.atan2(e[1] - o[1], e[0] - o[0]) + Math.PI / 4, prof = [[4.1, 14.85], [3.9, 15.1], [3.3, 16.4], [2.5, 17.7], [1.4, 18.9], [0.5, 19.4], [0.45, 19.8], [0, 19.9]]
		K.lathe(...o, prof, ZINC, { seg: 4, from: Math.PI / 2 - t0 }); K.lathe(...o, [[0.25, 19.7], [0.35, 20], [0.09, 20.4], [0.06, 23.6], [0, 23.7]], IRON, { seg: 6 })
	}
	// a carved crest over a cut corner
	const crest = w => { const m = w.L / 2; w.box(0.1, w.L - 0.1, H, 14, -0.8, 0.1, T); w.box(-0.15, w.L + 0.15, 14, 14.35, -0.9, 0.35, T); w.box(0.7, w.L - 0.7, 14.35, 14.8, -0.7, 0.15, T); w.put(new THREE.TorusGeometry(0.62, 0.17, 6, 16).scale(0.85, 1, 1).translate(m, 13.05, 0.12), S); for (const s of [-1, 1]) for (const d of [0.95, 1.4, 1.8]) if (d < m - 0.25) w.put(new THREE.TorusGeometry(0.24, 0.1, 5, 8).translate(m + s * d, 13 + (d > 1 ? 0.15 : 0), 0.12), S) }
	for (const w of ws) {
		if (w === front) { const x = 8.2, y = w.L - 8.2; run(w, 0, x - 2.8, false, 2.7); pavilion(w, x); run(w, x + 2.8, y - 2.8, true, 2.7); pavilion(w, y); run(w, y + 2.8, w.L, false, 2.7) }
		else if (w === side) { // a timber bay hangs in the middle of this front
			const m = w.L * 0.45, a = m - 3, b = m + 3; run(w, 0, a - 6, false); run(w, a - 6, a, true, 3); run(w, a, b, false, 3); run(w, b, w.L, false)
			w.box(a, b, 5.6, 6.1, 0, 1.4, T); w.box(a, b, 6.1, 7.1, 0, 1.3, IRON); w.box(a + 0.1, b - 0.1, 7.1, 10.3, 0, 1.15, 0x79868a); w.box(a - 0.15, b + 0.15, 10.3, 10.8, 0, 1.5, IRON); for (const o of [...bays(a, b, 0.95).map(q => q.a), b]) w.box(o - 0.06, o + 0.06, 7.1, 10.3, 1.1, 1.27, IRON); w.box(a, b, 9.2, 9.32, 1.1, 1.25, IRON)
		} else if (w === east) { const m = w.L * 0.3; run(w, 0, m - 5.5, false); run(w, m - 5.5, m + 5.5, true); run(w, m + 5.5, w.L, false) }
		else if (w === glazed || w === dated) {
			const m = w.L / 2
			w.skin(0, w.L, 0, 5, w === glazed ? [{ x: m, y: 0.4, w: 1.2, h: 1.5, door: true, glass: 0x4a1f18, frame: 0.14, trim: T }] : [below({ x: m }, 2.2)], S, { st: COURSED }); w.skin(0, w.L, 5, H, [{ x: m, y: 6.05, w: 2, h: 4, k: 'round', frame: 0.3, trim: T, bars: [2, 3] }], S, { st: COURSED, bar: WOOD }); top(w, 0, w.L); crest(w)
			if (w === dated) { balcony(w, 0.4, w.L - 0.4, 1.2); continue }
			w.box(m - 0.6, m + 0.6, 2.4, 4.2, 0, 0.12, 0x23262a); w.put(new THREE.SphereGeometry(0.3, 8, 6).translate(m, 3.4, 0.2), 0x8a8577)
			// the iron bay: three sides of glass under a small roof
			for (const [d, y0, y1] of [[1.5, 5.3, 5.8], [1.1, 4.8, 5.3]]) w.box(m - d - 0.2, m + d + 0.2, y0, y1, 0, d, T)
			const A = w.at(m - 1.8, 0), B = w.at(m - 1.25, 1.5), C = w.at(m + 1.25, 1.5), E = w.at(m + 1.8, 0)
			for (const v of [K.plane(A, B), K.plane(B, C), K.plane(C, E)]) { v.box(0, v.L, 5.8, 6.8, -0.1, 0, IRON); v.panel(0, v.L, 6.8, 10.4, -0.03, 0xa9b8b6, PANE, 0.7); for (const o of [...bays(0, v.L, 0.85).map(q => q.a), v.L]) v.box(o - 0.05, o + 0.05, 6.8, 10.4, -0.1, 0.03, IRON); for (const y of [7.9, 9.3]) v.box(0, v.L, y, y + 0.08, -0.08, 0.02, IRON); v.box(-0.1, v.L + 0.1, 10.4, 10.9, -0.2, 0.18, IRON) }
			w.box(m - 1.8, m + 1.8, 10.9, 11.05, 0, 1.6, 0x55646a)
		} else { w.skin(0, w.L, 0, H, w.L > 9 ? bays(0, w.L, 4).map(upper) : [], S); w.box(0, w.L, H - 0.4, H, 0, 0.3, T) }
	}
	K.slab(P, H - 0.5, H - 0.05, 0xb9b4a6)
	return K
}
