// Draws an ordinary house's walls (layout: streetFrontCore.mjs) with the parts of Nizami's fronts: openings cut into the wall,
// window frames and glass set back in them, surrounds, hoods, balconies, cornices, doors, shops, and what has come since: pipes,
// coolers, cables, awnings. Made in streetFrontWorker.mjs when somebody comes near, shown by streetFronts.mjs.
import * as THREE from './three.mjs?v=1'
import { SKIN, relief, Y0 } from './reliefKitCore.mjs?v=2'
import { builder, place, glassParts, curve, tube, scroll, pierce, bands, pediment, pilaster, balcony, cooler, joinery, sill, COURSE, SURROUND, STONE, TRIMS, BASE, IRON, GREY, WALL, CARVED, PAINTED, GLOWING, METAL, LEAF } from './reliefKit.mjs?v=6'
import { layout, riseOf, GAP, LOOKS } from './streetFrontCore.mjs?v=2'

const S = SKIN, rnd = (a, b = 0) => { const v = Math.sin(a * 91.7 + b * 12.9898) * 43758.5453; return v - Math.floor(v) }
const CLOTH = [0x7a2a26, 0x2f4f3c, 0x8a7a5c, 0x26405e, 0xb9b2a0], DOORS = [0x3a2115, 0x4b2f1c, 0x2e3a33, 0x3c3d40]
const CORNICE = { plain: [[0, 0], [0.05, 0.02], [0.05, 0.12], ...curve(0.07, 0.14, 0.24, 0.28, -1, 4), [0.3, 0.3], [0.3, 0.4], [0, 0.46]], teeth: [[0, 0], [0.05, 0.02], [0.05, 0.2], [0.16, 0.22], ...curve(0.18, 0.25, 0.34, 0.38, -1, 4), [0.4, 0.4], [0.4, 0.5], [0, 0.56]], brackets: [[0, 0], [0.05, 0.02], [0.05, 0.1], [0.09, 0.13], [0.09, 0.3], [0.5, 0.33], [0.5, 0.42], ...curve(0.51, 0.43, 0.6, 0.52, 1, 3), [0.6, 0.56], [0, 0.62]] }

// a moulding along a wall, P as for G.mould: where an end has an ease it runs on to meet the next wall's round the corner
function run(G, x0, x1, y, P, l = 0, r = 0, z = S) {
	const N = P.slice(1).map((b, i) => { const a = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [0, -(b[0] - a[0]) / L, (b[1] - a[1]) / L] })
	for (let j = 1; j < P.length; j++) {
		const [a, b] = [P[j - 1], P[j]], n = N[j - 1], X = (q, e, x, s) => x + s * e * (z + q[0])
		G.quad([X(a, l, x0, -1), y + a[1], z + a[0]], [X(a, r, x1, 1), y + a[1], z + a[0]], [X(b, r, x1, 1), y + b[1], z + b[0]], [X(b, l, x0, -1), y + b[1], z + b[0]], n)
		for (const [x, e, s] of [[x0, l, -1], [x1, r, 1]]) if (!e) G.quad([x, y + a[1], z - 0.02], [x, y + a[1], z + a[0]], [x, y + b[1], z + b[0]], [x, y + b[1], z - 0.02], [s, 0, 0])
	}
}
const slab = (G, x0, x1, y0, y1, d, l, r) => run(G, x0, x1, y0, [[0, 0], [d, 0], [d, y1 - y0], [0, y1 - y0]], l, r)

export function draw(G, panes, shops, L) {
	const { strip, walls, openings, lots, top, h, seed } = L, { G: grid } = L, fh = grid.fh, hist = L.style === 8, { stone, pitch, from = 0 } = L
	const holes = openings.map(o => ({ ...o, ...(riseOf(o) && { arch: 1, rise: riseOf(o) }), kind: 'cut' }))
	let edge = 0; const gaps = []; for (const w of walls) { gaps.push({ x0: edge, x1: w.x0 - w.m0 * S, y0: -0.6, y1: h, kind: 'real' }); edge = w.x1 + w.m1 * S } gaps.push({ x0: edge, x1: strip.END, y0: -0.6, y1: h, kind: 'real' })
	if (from) gaps.push({ x0: 0, x1: strip.END, y0: -0.6, y1: from, kind: 'real' }) // the street's storey is somebody else's (nizami.mjs)
	pierce(G, strip, [...holes, ...gaps].filter(g => g.x1 - g.x0 > 1e-3), h)
	// between the openings that reach into y0..y1: [from, to, its left and right ease]
	const spans = (w, y0, y1, pad = 0.2) => { const out = []; let x = w.x0, l = w.m0; for (const o of openings) { if (o.wall !== w || o.y0 - 0.02 >= y1 || o.y1 + 0.02 <= y0) continue; if (o.x0 - pad - x > 0.12) out.push([x, o.x0 - pad, l, 0]); x = o.x1 + pad; l = 0 } if (w.x1 - x > 0.12) out.push([x, w.x1, l, w.m1]); return out }
	for (const o of openings) o.under = L.balconies.some(b => b.wall === o.wall && Math.abs(b.x - o.x) < 0.1 && b.f === o.f + 1)
	openings.sort((a, b) => a.x - b.x)

	for (const w of walls) {
		const rich = w.street && stone, { x0, x1, m0, m1 } = w
		for (const [x, m, s] of [[x0, m0, -1], [x1, m1, 1]]) if (!m) { G.as(WALL, STONE); G.quad([x, from || -0.6, -0.1], [x, from || -0.6, S], [x, h, S], [x, h, -0.1], [s, 0, 0]) }
		G.as(WALL, STONE); run(G, x0, x1, h - 0.001, [[0, 0], [-S - 0.12, 0.001]], m0, m1) // the wall's own top, back to the roof

		// ---- the foot and the ground storey ----
		const head = Math.max(...openings.filter(o => o.wall === w && !o.f).map(o => o.y1), 2.6)
		if (L.soviet) { // the cellar's wall, a vent in each bay
			for (const [a, b, l, r] of spans(w, 0, 0.7, 0.02)) { G.as(CARVED, BASE); run(G, a, b, -0.6, [[0.07, 0], [0.07, 1.32], [0, 1.37]], l, r) }
			if (w.street) for (const { x } of w.bays) if (!openings.some(o => o.wall === w && o.low && o.y0 < 0.6 && x > o.x0 - 0.3 && x < o.x1 + 0.3)) { G.as(PAINTED, 0x12110f); G.box(x - 0.25, x + 0.25, 0.3, 0.55, S, S + 0.075); G.as(METAL, 0x55524c); for (let i = -2; i < 3; i++) G.box(x + i * 0.1 - 0.008, x + i * 0.1 + 0.008, 0.3, 0.55, S + 0.07, S + 0.09) }
		} else if (!from) for (const [a, b, l, r] of spans(w, 0, 0.5)) { G.as(CARVED, BASE); run(G, a, b, -0.6, [[0.1, 0], [0.1, 1.05], [0.06, 1.12], [0, 1.14]], l, r) }
		if (rich && !from && lots.foot === 'banded' && fh > 3) {
			const y0 = 0.58, H0 = Math.min(fh - 0.22, head + 0.35) - y0, N = Math.max(3, Math.round(H0 / 0.42)), H = H0 / N
			for (let k = 0; k < N; k++) for (const [a, b, l, r] of spans(w, y0 + k * H, y0 + (k + 1) * H, 0.24)) { G.as(CARVED, STONE, 0.95 + 0.09 * rnd(k, Math.round(a))); run(G, a, b, y0 + k * H, [[0, 0.018], [0.04, 0.022], [0.05, 0.045], [0.05, H - 0.045], [0.04, H - 0.022], [0, H - 0.018]], l, r) }
		}
		// ---- courses, the corner's stones, piers ----
		G.as(CARVED, TRIMS)
		if (L.soviet) { if (!L.sawn) { // the mastic smeared over the seams between the panels
			const seam = f => { G.as(CARVED, STONE, f % 3 ? 0.62 : 0.5) }
			for (let f = 1; f < grid.n; f++) { seam(f); for (const [a, b, l, r] of spans(w, f * fh - 0.03, f * fh + 0.03, 0.02)) run(G, a, b, f * fh - 0.03, [[0, 0], [0.014, 0.012], [0.014, 0.048], [0, 0.06]], l, r) }
			for (const [i, x] of w.seams.entries()) if (!openings.some(o => o.wall === w && !o.f && x > o.x0 - 0.1 && x < o.x1 + 0.1)) { seam(i); G.box(x - 0.028, x + 0.028, 0.78, h - 0.2, S - 0.01, S + 0.012) }
		} } else if (stone) for (let f = 1; f < grid.n; f++) { if (f > 1 && !hist && f < grid.n - 1) continue; if (f * fh > top - 0.6 || f * fh < from) continue; run(G, x0, x1, f * fh - 0.04, rich ? COURSE : [[0, 0], [0.06, 0.02], [0.06, 0.16], [0, 0.2]], m0, m1) } else for (let f = 1; f < grid.n; f++) run(G, x0, x1, f * fh - 0.25, [[0, 0], [0.045, 0.01], [0.045, 0.24], [0, 0.25]], m0, m1)
		if (rich && grid.n > 1) {
			const y0 = fh + 0.3, y1 = top - 0.02, ww = grid.ww, at = w.bays.slice(1).map((c, i) => (c.x + w.bays[i].x) / 2), taken = x => openings.some(o => o.wall === w && o.f && x > o.x0 - 0.42 && x < o.x1 + 0.42)
			if (lots.piers === 'pilasters') at.forEach((x, i) => { if ((i + 1) % 2 === 0 && !taken(x)) pilaster(G, x, y0, y1, 0.44) })
			if (lots.piers !== 'none') for (const [x, m, s] of [[x0, m0, 1], [x1, m1, -1]]) { const a = Math.min(x, x + s * 0.62), b = a + 0.62; if (w.L > 4 && !openings.some(o => o.wall === w && o.f && o.x1 + 0.28 > a && o.x0 - 0.28 < b)) { G.as(CARVED, TRIMS); if (lots.corners) for (let k = 0, H = 0.46; y0 + (k + 1) * H < y1; k++) { const e = k % 2 ? 0.4 : 0.6; G.as(CARVED, TRIMS, 0.94 + 0.1 * rnd(k, x)); run(G, s > 0 ? x : x - e, s > 0 ? x + e : x, y0 + k * H, [[0, 0.01], [0.06, 0.03], [0.06, H - 0.03], [0, H - 0.01]], s > 0 ? m : 0, s > 0 ? 0 : m) } else slab(G, a, b, y0, y1, 0.08, s > 0 ? m : 0, s > 0 ? 0 : m) } }
		}
		// ---- the cornice and what stands on it ----
		G.as(CARVED, TRIMS); const kind = w.street ? lots.cornice : 'plain', cy = pitch ? h - 0.6 : stone ? top - 0.02 : h - 0.42; run(G, x0, x1, cy, stone ? CORNICE[kind] : L.soviet ? [[0, 0.24], [0.07, 0.25], [0.07, 0.43], [-S - 0.12, 0.44]] : [[0, 0], [0.05, 0.02], [0.05, 0.2], [0.11, 0.26], [0.11, 0.38], [0, 0.42]], m0, m1)
		if (kind === 'teeth') for (let x = x0 + 0.05; x < x1 - 0.1; x += G.fine ? 0.2 : 0.4) G.box(x, x + 0.11, cy + 0.06, cy + 0.2, S, S + 0.14)
		if (kind === 'brackets') { const n = Math.max(2, Math.round((x1 - x0) / 0.72)); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n; for (const [d, a, b] of [[0.44, 0.2, 0.31], [0.34, 0.08, 0.2], [0.2, -0.08, 0.08]]) G.box(x - 0.085, x + 0.085, cy + a, cy + b, S, S + d); if (G.fine && cy < 9) G.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.19, 9).rotateZ(Math.PI / 2).translate(x, cy + 0.06, S + 0.3)) } }
		if (stone && !pitch && h - cy > 1) {
			const a = cy + 0.64, b = h - 0.02
			if (lots.parapet !== 'solid' && w.street && b - a > 0.35) { const n = Math.max(1, Math.round((x1 - x0) / grid.ww)), D = (x1 - x0) / n; for (let i = 0; i < n; i++) { const p = x0 + i * D, c = p + D / 2; G.as(CARVED, TRIMS); G.box(p + (i || m0 ? -0.2 : 0), p + 0.2, a, b, S - 0.02, S + 0.07); if (lots.parapet === 'panels') G.frame(p + 0.42, p + D - 0.42, a + 0.12, b - 0.1, [[0.06, 0], [0.05, 0.03], [0, 0.03], [-0.02, 0]], false); else for (let x = p + 0.36; x < p + D - 0.3; x += 0.24) G.geo(new THREE.LatheGeometry([[0.06, a], [0.06, a + 0.06], [0.035, a + 0.1], [0.075, a + (b - a) * 0.4], [0.035, a + (b - a) * 0.8], [0.06, b - 0.05], [0.06, b]].map(q => new THREE.Vector2(...q)), G.fine ? 8 : 4, 0, Math.PI).rotateY(-Math.PI / 2).translate(x, 0, S)) } }
			G.as(CARVED, TRIMS); run(G, x0, x1, b - 0.06, [[0, 0], [0.07, 0.02], [0.1, 0.06], [0.1, 0.12], [-S - 0.12, 0.15]], m0, m1)
		}
		// ---- pipes, cables, gas ----
		const pipe = x => { const z = S + 0.12; G.as(PAINTED, [0xbdb6a6, 0x9a958a, 0xa08a62][Math.floor(seed * 3) % 3]); G.geo(tube([[x, cy - 0.05, z + 0.25], [x, cy - 0.35, z], [x, fh + 0.45, z], [x, fh + 0.1, z + 0.12], [x, fh - 0.3, z + 0.02], [x, 0.4, z + 0.04], [x, 0.16, z + 0.18]], 0.055, 26, 8)); G.geo(new THREE.CylinderGeometry(0.14, 0.06, 0.26, 10).translate(x, cy - 0.16, z + 0.14)); G.as(METAL, 0x6d675c); for (let y = 1.4; y < cy - 0.6; y += 2.1) G.box(x - 0.075, x + 0.075, y, y + 0.05, S - 0.02, z + 0.065) }
		if (w.L > 5 && !from && !w.blind) for (const x of w.L > 16 ? [x0 + 0.24, x1 - 0.24] : [rnd(seed, w.i) < 0.5 ? x0 + 0.24 : x1 - 0.24]) if (!openings.some(o => o.wall === w && x > o.x0 - 0.12 && x < o.x1 + 0.12)) pipe(x)
		if (w.L > 6 && (lots.gas || !w.street)) { const y = fh - 0.3, z = S + 0.17, a = x0 + 0.5, b = x1 - 0.5; if (!openings.some(o => o.wall === w && !o.f && o.y1 > y - 0.1)) { G.as(PAINTED, 0xb8943a); G.geo(tube([[a, 0.9, z], [a, y - 0.15, z], [a + 0.12, y, z], [(a + b) / 2, y, z], [b, y, z]], 0.024, 30, 6)) } }
		if (w.L > 8 && G.fine) { G.as(METAL, 0x24231f); for (let c = 0; c < 2; c++) { const y = 2 * fh - 0.34 - c * 0.07, Q = []; if (y > top - 0.5) break; for (let i = 0; i <= 16; i++) Q.push([x0 + 0.4 + (w.L - 0.8) * i / 16, y - 0.07 * Math.abs(Math.sin(i / 16 * Math.PI * (4 + c))), S + 0.1 + 0.03 * c]); G.geo(tube(Q, 0.008, 48, 4)) } }
	}

	// ---- windows and balcony doors ----
	const full = G.fine // from the second floor up, and on yards, the kit's plainer pieces do: nobody gets closer than some 8 m
	const small = (...a) => { const f = G.fine; G.fine = false; scroll(G, ...a); G.fine = f } // a hand wide: its leaf and spirals would be a third of the house's triangles
	for (const o of openings) {
		if (o.low) continue
		G.fine = full && o.street && o.f < 2
		const { x, y0, y1 } = o, w = o.x1 - o.x0, r = riseOf(o), fine = o.street && stone, first = o.f === 1, room = top - 0.3 - y1, above = Math.min(room, (o.f + 1) * fh - y1 - 0.02)
		joinery(G, panes, { x0: o.x0, x1: o.x1, y0, y1, kind: o.kind, door: o.door, f: 1 }, o.id % 1013)
		G.as(CARVED, TRIMS)
		if (L.soviet && !L.sawn) ; else if (!fine) G.frame(o.x0, o.x1, y0, y1, [[0.12, 0], [0.12, 0.035], [0, 0.035], [0, 0]], !o.door)
		else if (r) bands(G, { x0: o.x0, x1: o.x1, y1, rise: r }, y0, [[0, 0.07, 0.07], [0.07, 0.19, 0.115], [0.19, 0.26, 0.135]])
		else G.frame(o.x0, o.x1, y0, y1, lots.wealth > 0.5 ? SURROUND : [[0.17, 0], [0.17, 0.05], [0.13, 0.07], [0.05, 0.07], [0.04, 0.04], [0, 0.03], [0, 0]], !o.door)
		if (!o.door) { if (fine) sill(G, x, y0, w); else { G.as(PAINTED, 0xcfc8ba); G.box(o.x0 - 0.1, o.x1 + 0.1, y0 - 0.06, y0, S - 0.15, S + 0.12) } }
		if (fine && !o.under) {
			const hood = first ? lots.hood : o.f === 2 ? lots.hood2 : 'none', y = y1 + 0.27
			if (hood === 'pediment' && above > 0.92) { pediment(G, x, y, w + 0.5, 0.28, 0.22); for (const s of [-1, 1]) small(x + s * (w / 2 + 0.14), y + 0.01, 0.13, 0.42, 0.15) }
			else if (hood !== 'none' && hood !== 'key' && above > 0.5) { G.as(CARVED, TRIMS); G.mould(x - w / 2 - 0.24, x + w / 2 + 0.24, y - 0.01, [[0, 0], [0.04, 0.02], [0.07, 0.07], [0.17, 0.11], [0.17, 0.17], [0, 0.21]]); if (first) for (const s of [-1, 1]) small(x + s * (w / 2 + 0.14), y + 0.01, 0.12, 0.36, 0.13) }
			else if (hood === 'key' || (r && above > 0.3)) scroll(G, x, y1 + Math.min(0.36, above), 0.24, Math.min(0.5, above + 0.12), 0.2)
		}
		if (o.dish) { const X = o.x0 - 0.45, Y = y0 + 0.5; G.as(METAL, 0xb9bab6); G.geo(new THREE.SphereGeometry(0.42, 12, 3, 0, Math.PI * 2, 0, 0.95).scale(1, 0.55, 1).rotateX(-Math.PI / 2 - 0.5).rotateY(0.4).translate(X, Y, S + 0.34)); G.as(METAL, IRON); G.geo(tube([[X, Y - 0.1, S], [X, Y - 0.1, S + 0.3], [X, Y - 0.02, S + 0.4]], 0.018, 4, 5)); G.geo(tube([[X, Y - 0.25, S + 0.36], [X + 0.12, Y + 0.02, S + 0.82]], 0.01, 2, 4)) }
		if (o.cooler) cooler(G, Math.min(o.x1 + 0.62, o.wall.x1 - 0.5), y0 + 0.1, o.id)
	}
	for (const b of L.balconies) { G.fine = full && b.f < 2; const low = openings.find(o => o.wall === b.wall && Math.abs(o.x - b.x) < 0.1 && o.f === b.f - 1); balcony(G, b.x, b.y + 0.1, b.w, b.d, b.seed, !low || low.x1 - low.x0 < b.w - 1.15 || low.y1 < b.y - 1.5) }

	G.fine = full

	// ---- the ground storey's windows, doors and shops ----
	for (const o of openings) {
		if (!o.low) continue
		const { x, x0, x1, y0, y1, id } = o, r = riseOf(o), fine = o.street && stone, spring = y1 - r, lift = o.lift || 0
		if (fine || o.t) { G.as(CARVED, TRIMS); if (r) bands(G, { x0, x1, y1, rise: r }, o.t === 'window' ? y0 : lift, [[0, 0.07, 0.06], [0.07, 0.2, 0.1]]); else G.frame(x0, x1, y0, y1, [[0.16, 0], [0.16, 0.05], [0.12, 0.07], [0, 0.05], [0, 0]]) }
		if (o.t === 'shop') {
			const door = x1 - 1.05, sY = spring - 0.56, foot = lift + 0.42, wide = x1 - x0 > 2.2, a = wide ? door : x0
			if (o.shop.shut) { G.as(PAINTED, [0x8d9092, 0x6e7274, 0x9a958a][id % 3]); for (let y = lift; y < sY; y += 0.1) G.mould(x0, x1, y, [[0, 0], [0.02, 0.02], [0.02, 0.08], [0, 0.1]], false, 0.08); G.as(METAL, GREY); G.box(x0, x1, sY - 0.02, y1 - r, 0.04, 0.2) }
			else {
				if (wide) { G.as(CARVED, BASE); G.box(x0, door, -0.6, foot, 0, S - 0.03); shops.push([x0, door, foot, sY, 0.07, o.goods, rnd(id), 0.42]) } shops.push([a, x1, lift + 0.05, sY, 0.07, o.goods, rnd(id, 2), 0.05])
				G.as(METAL, IRON); const bar = (p, q, c, d) => { G.box(p, p + 0.05, c, d, 0.07, 0.15); G.box(q - 0.05, q, c, d, 0.07, 0.15); G.box(p, q, c, c + 0.06, 0.07, 0.15); G.box(p, q, d - 0.05, d, 0.07, 0.15) }
				if (wide) bar(x0, door, foot, sY); bar(a, x1, lift + 0.02, sY); G.box(a, x1, lift + 2.3, lift + 2.36, 0.07, 0.15); G.as(METAL, 0xb8b6ae); G.box(a + 0.13, a + 0.16, lift + 0.85, lift + 1.45, 0.15, 0.19)
			}
			const [board] = LOOKS[o.look]; G.as(PAINTED, new THREE.Color(board).getHex()); G.box(x0, x1, sY, spring - 0.02, 0.04, S - 0.05)
			if (r) { panes.push([x0, x1, spring, y1, 0.07, 0.99 / 0.7548 + id, x0, x1, spring - 1, y1]); G.as(METAL, IRON); for (let i = 1; i < 4; i++) { const c = x0 + (x1 - x0) * i / 4; G.box(c - 0.015, c + 0.015, spring, y1, 0.08, 0.12) } }
			if (G.fine && !o.shop.shut && rnd(id, 4) < 0.38) { const c = CLOTH[id % 5], n = 10, aw = y1 + 0.08, D = 1.15, W = x1 - x0 + 0.5, q0 = x - W / 2; for (let i = 0; i < n; i++) { const p = q0 + W * i / n, q = q0 + W * (i + 1) / n; G.as(PAINTED, c, i % 2 && id % 2 ? 1.7 : 1); const s = [0, 0.84, 0.54]; G.quad([p, aw, S + 0.02], [q, aw, S + 0.02], [q, aw - 0.62, S + D], [p, aw - 0.62, S + D], s); G.quad([p, aw - 0.015, S + 0.02], [q, aw - 0.015, S + 0.02], [q, aw - 0.635, S + D], [p, aw - 0.635, S + D], s.map(v => -v)); for (const k of [-1, 1]) G.quad([p, aw - 0.62, S + D], [q, aw - 0.62, S + D], [q - 0.02, aw - 0.83, S + D + 0.01], [p + 0.02, aw - 0.83, S + D + 0.01], [0, 0, k]) } G.as(METAL, 0x8b8c8a); for (const e of [q0 + 0.06, q0 + W - 0.06]) G.geo(tube([[e, aw - 0.66, S], [e, aw - 0.63, S + D]], 0.014, 1, 5)) }
			else if (G.fine && o.shop.name) { G.as(METAL, IRON); for (const s of [-0.6, 0.6]) { G.geo(tube([[x + s, y1 + 0.2, S], [x + s, y1 + 0.3, S + 0.2], [x + s, y1 + 0.2, S + 0.36]], 0.012, 6, 5)); G.geo(new THREE.CylinderGeometry(0.03, 0.065, 0.12, 9).rotateX(0.7).translate(x + s, y1 + 0.15, S + 0.38)) } }
		} else if (o.t === 'entry') { // a stairwell's steel door under its slab
			const c = [0x3a4a3c, 0x4a3326, 0x46484b][id % 3], t = y1 - 0.06; G.as(PAINTED, c); G.box(x0, x1, lift, t, 0.1, 0.15); for (const e of [x0, x1 - 0.06]) G.box(e, e + 0.06, lift, t, 0.1, 0.2); G.box(x0, x1, t - 0.06, y1, 0.1, 0.2)
			G.as(PAINTED, c, 1.2); for (const [p, q] of [[0.12, 0.95], [1.1, 1.95]]) G.frame(x0 + 0.2, x1 - 0.36, lift + p, lift + q, [[0.03, 0], [0.025, 0.015], [0, 0.015], [-0.02, 0]], false, 0.15); G.box(x1 - 0.36, x1 - 0.33, lift, t, 0.15, 0.17)
			G.as(METAL, 0xb8b6ae); G.box(x1 - 0.47, x1 - 0.44, lift + 0.95, lift + 1.2, 0.15, 0.21); G.box(x0 - 0.3, x0 - 0.16, lift + 1.25, lift + 1.5, S, S + 0.03) // its handle, the bells
			G.as(CARVED, TRIMS); const k = lift + 2.36; G.box(x - 1.25, x + 1.25, k, k + 0.16, S - 0.02, S + 1.25); G.as(METAL, 0x6f7376); G.box(x - 1.28, x + 1.28, k + 0.14, k + 0.2, S - 0.02, S + 1.28)
			if (id % 2) { G.as(METAL, 0x5d6164); for (const s of [-1, 1]) G.geo(tube([[x + s * 1.12, lift - 0.3, S + 1.12], [x + s * 1.12, k, S + 1.12]], 0.04, 1, 8)) } else { G.as(CARVED, STONE); G.box(x - 1.25, x - 1.1, -0.6, k, S - 0.02, S + 1.2) }
			G.as(CARVED, BASE); G.box(x - 1.25, x + 1.25, -0.6, lift + 0.06, 0, S + 1.25); G.box(x - 1.25, x + 1.25, -0.6, lift - 0.06, S, S + 1.6)
			G.as(GLOWING, 0xf2e3bd); G.geo(new THREE.SphereGeometry(0.08, 10, 6).translate(x + 0.3, k - 0.07, S + 0.4))
			G.as(PAINTED, 0x24406e); G.box(x1 + 0.2, x1 + 0.5, lift + 1.75, lift + 1.95, S, S + 0.02)
		} else if (o.t === 'portal') {
			const t = Math.min(lift + 2.45, spring - 0.25), c = DOORS[Math.floor(seed * 40) % 4], w = (x1 - x0) / 2; G.as(PAINTED, c); G.box(x0, x1, lift, t, 0.02, 0.07); G.box(x0, x1, t, t + 0.1, 0.02, 0.15); G.box(x - 0.025, x + 0.025, lift, t, 0.07, 0.11); for (const e of [x0, x1 - 0.07]) G.box(e, e + 0.07, lift, t, 0.06, 0.14)
			for (const s of [-1, 1]) for (const [p, q] of [[0.12, 0.3], [0.37, 0.66], [0.73, 0.94]]) { const k = x + s * (w / 2 - 0.02), e = w / 2 - 0.12, H = t - lift; G.as(PAINTED, c, 1.25); G.frame(k - e, k + e, lift + p * H, lift + q * H, [[0.035, 0], [0.03, 0.025], [0, 0.025], [-0.03, 0]], false, 0.07) }
			panes.push([x0, x1, t + 0.1, y1, 0.06, id * 0.71, x0, x1, lift, y1]); G.as(METAL, IRON); for (let i = 1; i < 6; i++) { const e = x0 + (x1 - x0) * i / 6; G.box(e - 0.01, e + 0.01, t + 0.1, y1, 0.08, 0.105) } G.as(METAL, 0x9a7a3a); G.box(x + 0.05, x + 0.075, lift + 1, lift + 1.3, 0.1, 0.16)
			G.as(CARVED, BASE); G.box(x0 - 0.12, x1 + 0.12, -0.6, lift + 0.03, 0, S + 0.3)
			if (fine && lots.wealth > 0.4) { scroll(G, x, y1 + 0.34, 0.26, 0.5, 0.24); if (fh - y1 > 0.75) { G.as(CARVED, TRIMS); G.mould(x0 - 0.3, x1 + 0.3, y1 + 0.34, [[0, 0], [0.06, 0.03], [0.1, 0.08], [0.26, 0.12], [0.26, 0.2], [0, 0.25]]) } }
			G.as(PAINTED, 0x24406e); G.box(x1 + 0.3, x1 + 0.66, lift + 2.15, lift + 2.37, S, S + 0.075) // the number plate, over the bands
			if (G.fine) { G.as(METAL, IRON); G.geo(tube([[x0 - 0.34, lift + 2.5, S], [x0 - 0.34, lift + 2.62, S + 0.22], [x0 - 0.34, lift + 2.48, S + 0.27]], 0.014, 8, 5)); G.as(GLOWING, 0xf2e3bd); G.geo(new THREE.SphereGeometry(0.085, 12, 8).translate(x0 - 0.34, lift + 2.4, S + 0.27)) }
		} else {
			joinery(G, panes, { x0, x1, y0, y1, kind: o.kind, f: 1 }, id % 1013); if (fine) sill(G, x, y0, x1 - x0); else { G.as(PAINTED, 0xcfc8ba); G.box(x0 - 0.1, x1 + 0.1, y0 - 0.06, y0, S - 0.15, S + 0.1) }
			if (o.bars) { G.as(METAL, IRON); const n = Math.round((x1 - x0) / 0.14), z = S - 0.06; for (let i = 1; i < n; i++) { const c = x0 + (x1 - x0) * i / n; G.box(c - 0.008, c + 0.008, y0, y1, z, z + 0.016) } for (const t of [0.12, 0.5, 0.88]) G.box(x0, x1, y0 + (y1 - y0) * t - 0.011, y0 + (y1 - y0) * t + 0.011, z - 0.004, z + 0.02) }
		}
	}
}

// house: what layout() needs, with wall, trim, foot: the colours (hex) and y: its floor's height -> all there is of it from near by, arrays only
export function streetParts(house) {
	const L = layout(house), G = builder(L.strip), panes = [], shops = [], at = p => [p[0], -p[1]], tall = Math.ceil(L.h + 1.2 - Y0)
	G.tint = { [STONE]: house.wall, [TRIMS]: house.trim, [BASE]: house.foot }; if (L.plaster) { const as = G.as; G.as = (k, ...a) => as(k === WALL ? CARVED : k, ...a) } draw(G, panes, shops, L)
	const iron = k => k === METAL || k === LEAF, y = house.y
	return {
		relief: relief(L.strip.END, G.pos, i => G.kind[i * 3] < GLOWING, 0.05, tall), tall, END: L.strip.END, triangles: G.kind.length / 3,
		stone: place(L.strip, at, y, G, k => !iron(k)), iron: place(L.strip, at, y, G, iron), glass: glassParts(L.strip, at, y, panes),
		// what the page puts up itself: [corner x, y, z, along x, along z, wide, high, ...]
		shops: shops.map(([a, b, c, d, z, kind, own, over]) => [...spot(L.strip, a, c, z, y), b - a, d - c, kind, own, over]),
		signs: L.signs.map(s => { const r = riseOf(s.o), t = s.o.y1 - r - 0.02, b = s.o.y1 - r - 0.56; return [...spot(L.strip, s.x0, b + 0.04, S - 0.035, y), s.x1 - s.x0, t - b - 0.08, s.name, s.look] }),
	}
}
function spot(strip, x, h, z, y) { const { p, t, n } = strip.bend(x); return [p[0] + n[0] * z, y + h, -(p[1] + n[1] * z), t[0], -t[1]] }
