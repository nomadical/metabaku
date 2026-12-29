// The former head office of Kapital Bank on Füzuli street, from photos, panoramas and aerial imagery (looked at 2026-12-28,
// not copied or traced).
//
// A front of dark blue glass set back between two white walls, under a white head that slopes in to it; a glass drum with a
// white cap towards the east, four white bands by the drum and three lower ones by the west wall; a white band over the
// ground floor. The west side has a dark slab behind the white wall; that end and the back are white with thin rows of windows.
// The plan is the roof's in aerial imagery, moved back to the walls' foot, good to two or three metres; it is some 4 m longer
// and 3 m deeper than OSM's. Heights are scaled from a photo of the front: 44.5 m, good to about three metres (OSM says 38.4).
// Guesses: the back's rows, the plain east side, the roof's plant, the door, the lighting. The signs are left out.
import { plan } from './cityMosques.mjs?v=4'
import { frontKit, PANE, DIM, LIT } from './frontKit.mjs?v=3'
import { stone, PAVE, PLAIN, UNLIT, IRON } from './stoneKit.mjs?v=3'

const WHITE = 0xd9d8d2, JOINT = 0xb9b9b4, UNDER = 0xc9c9c3, NAVY = [0x2f3843, 0x2c343e, 0x333c47, 0x2a323c], BAR = 0x1c2229, SLAB = 0x3f3a38, SEAM = 0x322e2c, ROOF = 0x9a9892, GREY = 0x8b8d8f, FOOT_ = 0x4a4643
const SHEEN = { em: [0.03, 0.05, 0.09] }

// s runs east-north-east along the street front from its west corner, d in from it
export function kapitalBank(spec, proj, uNight, ground = null) {
	const pl = plan(spec, proj, ground), { xz, y, box } = pl, { m, flat, block, turn, v, wall, door } = frontKit(pl, WHITE, BAR)
	const { size: [L, D], top: T, glass: [g0, g, g1], west: [ww, wd, sl], east: ew, drum: [cs, cd, cr, dt], storey: F, bands, band } = spec, FOOT = y - 3, mid = [L / 2, D / 2]
	let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, navy = () => NAVY[Math.floor(rnd() * 4)], glow = () => rnd() < 0.12 ? LIT : SHEEN

	// large white panels: joints on the wall w from a to b
	const joints = (w, a, b, h0, h1, col = JOINT, step = 1.75) => { const n = Math.max(1, Math.round((b - a) / step)), k = Math.round((h1 - h0) / step); for (let i = 1; i < n; i++) w.put(a + (b - a) * i / n, 0.05, h0, h1, col, UNLIT, 0.02); for (let i = 1; i < k; i++) { const h = h0 + (h1 - h0) * i / k; w.put((a + b) / 2, b - a, h - 0.025, h + 0.025, col, UNLIT, 0.02) } }

	// ---------- the body: white, with thin rows of windows on the back and the west end ----------
	const R = T - 1.6, w0 = spec.inset; block(box(w0, L - 1, g, D), FOOT, y + R, WHITE, PLAIN, ROOF)
	const back = wall([w0, D], [L - 1, D], mid), end = wall([w0, wd + sl], [w0, D], mid)
	for (const w of [back, end]) { joints(w, 0, w.l, 1, R); for (let h = 6.4; h < R - 2; h += F) { w.put(w.l / 2, w.l, h, h + 0.95, BAR, UNLIT, 0.04); const n = Math.round(w.l / 1.5); for (let i = 0; i < n; i++) w.put((i + 0.5) * w.l / n, w.l / n - 0.08, h + 0.05, h + 0.9, navy(), glow(), 0.07) } }
	door(back, 8, 1.8, 0, 2.7); for (let k = 13; k < back.l - 3; k += 4) { back.put(k, 2.2, 1.4, 3.4, BAR, UNLIT, 0.04); back.put(k, 2, 1.5, 3.3, navy(), PANE, 0.07) }

	// ---------- the west wall and the dark slab behind it, the east wall ----------
	block(box(0, ww, 0, wd - 0.6), FOOT, y + T, WHITE, PLAIN, WHITE); block(box(0.5, ww, wd - 0.6, wd), FOOT, y + T - 0.6, 0x343e4a, SHEEN, ROOF)
	block(box(-0.1, ww, wd, wd + sl), FOOT, y + T + 0.5, SLAB, PLAIN, SLAB); joints(wall([-0.1, wd], [-0.1, wd + sl], mid), 0, sl, 0, T + 0.5, SEAM)
	joints(wall([0, 0], [0, wd - 0.6], mid), 0, wd - 0.6, 0, T); joints(wall([0, 0], [ww, 0], mid), 0, ww, 0, T, JOINT, 1.55)
	{ // the east wall bows out a little towards the street
		const N = 8, bow = d => L + 0.5 * Math.sin((D - d) / D * Math.PI) - (d > D * 0.6 ? (d - D * 0.6) * 0.12 : 0), P = [[L - ew, 0.5]]; for (let i = 0; i <= N; i++) { const d = 0.5 + i * (D - 0.2) / N; P.push([bow(d), d]) } P.push([L - ew, D + 0.3])
		block(P.map(p => xz(...p)), FOOT, y + T, WHITE, PLAIN, WHITE); for (let i = 1; i <= N; i++) { const w = wall(P[i], P[i + 1], mid); joints(w, 0, w.l, 0, T, JOINT, 1.75); w.put(0.03, 0.05, 0, T, JOINT, UNLIT, 0.02) } joints(wall([L - ew, 0.5], [bow(0.5), 0.5], mid), 0, ew, 0, T, JOINT, 1.5)
	}

	// ---------- the glass front ----------
	const front = wall([0, g], [L, g], mid), rows = Math.round((g1 - g0) / (F / 2)), rh = (g1 - g0) / rows
	const glaze = (a, b) => { front.put((a + b) / 2, b - a, g0, g1, BAR, UNLIT, 0.03); const n = Math.max(1, Math.round((b - a) / 1.35)), c = (b - a) / n; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) front.put(a + (i + 0.5) * c, c - 0.07, g0 + j * rh + 0.035, g0 + (j + 1) * rh - 0.035, navy(), glow(), 0.06) }
	const s1 = cs - cr + 0.3, s2 = cs + cr - 0.3, s3 = L - ew; glaze(ww, s1); glaze(s2, s3)
	// the white bands: they swell towards the street as they near the drum
	const strip = (a, b, h, o0, o1) => { const N = 6, p = i => { const t = i / N; return [a + (b - a) * t, g - o0 - (o1 - o0) * t * t] }; block([...Array.from({ length: N + 1 }, (_, i) => p(i)), [b, g + 0.05], [a, g + 0.05]].map(q => xz(...q)), y + h - band, y + h, WHITE, PLAIN, WHITE); flat([...Array.from({ length: N + 1 }, (_, i) => p(i)), [b, g + 0.05], [a, g + 0.05]].map(q => xz(...q)), y + h - band - 0.01, UNDER, UNLIT) }
	for (const h of bands.upper) { strip(bands.from, s1 + 0.4, h, 0.35, 1.3); strip(s2 - 0.3, s3, h, 0.9, 0.9) }
	for (const h of bands.lower) strip(ww, bands.to, h, 0.7, 0.7)

	// the head: a lip at the front, then sloping down and in to the glass
	{ const q = (s, d, h) => v(s, d, h), a = ww, b = s1 + 0.6, lip = T - 0.9
		m.quad(q(a, 0, lip), q(b, 0, lip), q(b, 0, T), q(a, 0, T), WHITE, PLAIN); m.quad(q(a, g + 0.05, g1), q(b, g + 0.05, g1), q(b, 0, lip), q(a, 0, lip), WHITE, { ...PLAIN, face: 1 }); m.quad(q(a, 0, T), q(b, 0, T), q(b, 0.8, T), q(a, 0.8, T), WHITE, { ...PLAIN, face: 1 }); m.quad(q(a, 0.8, T), q(b, 0.8, T), q(b, 0.8, R), q(a, 0.8, R), WHITE, PLAIN); m.quad(q(b, 0, lip), q(b, g, g1), q(b, g, R), q(b, 0, T), WHITE, PLAIN); flat(box(a, b, 0.8, g + 0.1), y + R, ROOF, UNLIT)
		const n = Math.round((b - a) / 1.7); for (let i = 1; i < n; i++) { const s = a + (b - a) * i / n; m.strut(q(s, g, g1 + 0.03), q(s, 0.01, lip), 0.025, JOINT) } for (const t of [1 / 3, 2 / 3]) m.strut(q(a, g * (1 - t), g1 + (lip - g1) * t), q(b, g * (1 - t), g1 + (lip - g1) * t), 0.025, JOINT)
		// open beams behind the head, over the roof's edge
		for (let s = a + 0.8; s < b - 0.5; s += 1.6) block(box(s, s + 0.35, 0.8, g + 3.6), y + T - 0.75, y + T - 0.35, WHITE, PLAIN, WHITE); block(box(a, b, g + 3.4, g + 3.8), y + R, y + T - 0.3, WHITE, PLAIN, WHITE) }

	// ---------- the drum ----------
	{ const c = xz(cs, cd), n = 24, cap = g1 + 1.6; turn(c, [[cr - 0.06, FOOT], [cr - 0.06, y + cap]], BAR, UNLIT, n)
		const at = (i, h, r) => { const a = i / n * 2 * Math.PI, e = r / Math.cos(Math.PI / n) * Math.cos(Math.PI / n); return [c[0] + Math.cos(a) * e, y + h, c[1] + Math.sin(a) * e] }
		const N = Math.round((cap - 0.9) / rh), k = (cap - 0.9) / N, r = cr + 0.02; for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) m.quad(at(i + 0.04, 0.9 + j * k + 0.035, r), at(i + 0.96, 0.9 + j * k + 0.035, r), at(i + 0.96, 0.9 + (j + 1) * k - 0.035, r), at(i + 0.04, 0.9 + (j + 1) * k - 0.035, r), navy(), j < 2 ? LIT : glow())
		turn(c, [[cr, y + cap - 0.05], [cr + 0.3, y + cap], [cr + 0.3, y + dt]], WHITE, PLAIN, 32); flat(Array.from({ length: 32 }, (_, i) => [c[0] + Math.cos(i / 16 * Math.PI) * (cr + 0.3), c[1] + Math.sin(i / 16 * Math.PI) * (cr + 0.3)]), y + dt, WHITE, UNLIT)
		for (const h of [1, 2]) { const e = cap + (dt - cap) * h / 3; turn(c, [[cr + 0.315, y + e], [cr + 0.315, y + e + 0.05]], JOINT, UNLIT, 32) } turn(c, [[cr + 0.12, FOOT], [cr + 0.12, y + 0.9]], FOOT_, PLAIN, 24) }

	// ---------- the ground floor: shop glass, a white band over it, the door and its steps ----------
	{ const o = -0.4, b = s1 + 0.9, u = wall([ww, 0.9], [b, 0.9], mid), [h0, h1] = spec.lintel, ds = b - 4.6
		block(box(ww, b, 0.9, g), FOOT, y + h1 - 0.1, WHITE, PLAIN, ROOF); block(box(ww - 0.05, b, o, g), y + h0, y + h1, WHITE, PLAIN, ROOF); flat(box(ww, b, o, 0.9), y + h0 - 0.01, UNDER, LIT); joints(wall([ww, o], [b, o], mid), 0, b - ww, h0, h1, JOINT, 1.8)
		block(box(ww, b, 0.3, 0.9), FOOT, y + 0.75, FOOT_, PLAIN, PAVE); block(box(b - 0.7, b, o + 0.05, 0.9), FOOT, y + h0, WHITE, PLAIN, WHITE)
		const n = 8, w = (ds - 1.8 - ww - 0.4) / n; for (let i = 0; i < n; i++) u.put(0.4 + (i + 0.5) * w, w - 0.1, 0.95, h0 - 0.1, navy(), LIT, 0.06)
		door(u, ds - ww, 2.4, 0.75, h0 - 0.35); for (const e of [-1.75, 1.75]) u.put(ds - ww + e, 0.8, 0.95, h0 - 0.35, navy(), LIT, 0.06); for (let i = 0; i < 5; i++) block(box(ds - 2.4, ds + 2.4, 0.3 - 0.5 - i * 0.34, 0.9), FOOT, y + 0.75 - i * 0.15, 0x8c8984, PLAIN, PAVE)
		block(box(s2, s3, 1.4, g), FOOT, y + 0.9, FOOT_, PLAIN, PAVE) }

	// ---------- the roof ----------
	const rim = (a, b, c, d) => block(box(a, b, c, d), y + R, y + T - 0.6, WHITE, PLAIN, WHITE); rim(w0, L - 1, D - 0.4, D); rim(w0, w0 + 0.4, wd + sl, D)
	turn(xz(cs - 4.5, 13.4), [[4.5, y + R], [4.5, y + T + 0.9], [4.2, y + T + 1.1], [0.02, y + T + 1.2]], GREY, PLAIN, 28); block(box(5, 17, 11, 15), y + R, y + T + 0.2, UNDER, PLAIN, ROOF)
	for (const [a, b] of [[6, 9], [10, 13], [14, 17], [28.5, 31.5], [32.5, 35]]) block(box(a, b, 16.4, 18.6), y + R, y + T + 0.1, GREY, DIM, GREY)
	m.strut(v(cs, cd, dt), v(cs, cd, dt + 3), 0.05, IRON)
	return m.mesh(stone(uNight))
}
