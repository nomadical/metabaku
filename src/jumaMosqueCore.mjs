// The Juma Mosque in the Old City (hall 1899, minaret 1437): its layout, shared by the model (jumaMosque.mjs), walk mode
// and the ground's other users (oldMonumentsCore.mjs). No three.js here. Scene metres as there; heights over the street
// at the gate (`on`), the minaret's over the ground at its own foot.
// The hall stands on OSM's outline (w299418024). Its front with the porch, the court's wall and the gate are read off
// Wikimedia Commons photos and Esri World Imagery (reference only), good to about a metre; no heights are surveyed but
// the minaret's published 22 m.
const A = [-1229.9, 1069.5], B = [-1210.1, 1074.4], C = [-1204.8, 1053.6], D = [-1224.5, 1048.6]
const l = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-u[1], u[0]], M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]
// a place before the hall: a m along its front from the middle, d m out from it
export const q = (a, d) => [M[0] + u[0] * a + n[0] * d, M[1] + u[1] * a + n[1] * d]
const back = p => [p[0] - n[0] * 1.6, p[1] - n[1] * 1.6], cut = (p, r, s) => [p[0] + (r[0] - p[0]) * s / Math.hypot(r[0] - p[0], r[1] - p[1]), p[1] + (r[1] - p[1]) * s / Math.hypot(r[0] - p[0], r[1] - p[1])]
const A1 = back(A), B1 = back(B)
export const JUMA = {
	on: [-1218.5, 1080], u, n, floor: 1.4, h: 7.6, // floor: the court's, the hall stands on it; h: over the floor
	// the hall: front corners cut off; sides: 0 west cut, 1 front, 2 east cut, 3 east, 4 back, 5 west
	hall: [cut(A1, D, 1.3), cut(A1, B1, 1.3), cut(B1, A1, 1.3), cut(B1, C, 1.3), C, D],
	porch: { W: 8.6, bay: 5.2, d0: -1.7, d1: 0.9, h: 8.2 },
	dome: { at: [-1217.2, 1060.3], r: 3.7, rise: 2.9 },
	gate: { a: 2.4, d: 5.6, W: 4.1, D: 1.5, H: 5.1, w: 2.3, ah: 3.55, floor: 0.5 },
	minaret: { at: [-1202.6, 1050.6], H: 22, r: 2.5 },
}
const G = JUMA.gate, gl = q(G.a - G.W / 2, G.d - G.D / 2), gr = q(G.a + G.W / 2, G.d - G.D / 2)
// the court's wall, from the gate round to the hall on both sides
export const FENCE = [[gl, [-1227.3, 1073.4], [-1232.2, 1067.5], [-1231.9, 1063.2], [-1228.6, 1064.1]], [gr, [-1209.3, 1077.7], [-1204.2, 1072.2], [-1200.9, 1058.6], [-1201.6, 1053.2]]]
export const COURT = [...[...FENCE[0]].reverse(), ...FENCE[1], C, JUMA.hall[3]]
export const FENCE_TOP = JUMA.floor + 1
export const STEPS = { front: 3, back: 5, w: 2.6, run: 0.36 } // before the gate, and from it up to the court
const rect = (a0, a1, d0, d1) => [q(a0, d0), q(a1, d0), q(a1, d1), q(a0, d1)]
export const part = rect
export function jumaSolids() {
	const out = [], add = (P, bottom, top, on = JUMA.on) => out.push({ P, holes: [], bottom, top, on }), J = JUMA, F = J.floor, p = J.porch
	add(J.hall, -2, F + J.h); add(rect(-p.W / 2, p.W / 2, p.d0, p.d1), -2, F + p.h)
	// the court, up to the steps' notch behind the gate
	const s0 = G.d - G.D, s1 = s0 - STEPS.back * STEPS.run, w = STEPS.w / 2
	for (const P of courtFloor()) add(P, -3, F)
	for (let i = 0; i < STEPS.back; i++) add(rect(G.a - w, G.a + w, s0 - i * STEPS.run - STEPS.run, s0 - i * STEPS.run), -1, G.floor + (F - G.floor) * (i + 1) / STEPS.back)
	for (let i = 0; i < STEPS.front; i++) add(rect(G.a - w, G.a + w, G.d, G.d + (STEPS.front - i) * STEPS.run), -1, G.floor * (i + 1) / STEPS.front)
	add(rect(G.a - G.W / 2, G.a + G.W / 2, s0, G.d), -1, G.floor)
	for (const k of [-1, 1]) { add(rect(G.a + k * G.w / 2, G.a + k * G.W / 2, s0, G.d), -1, G.H + G.floor); add(rect(G.a + k * w, G.a + k * (w + 0.7), G.d, G.d + 1.25), -1, 0.62) }
	add(rect(G.a - G.W / 2, G.a + G.W / 2, s0, G.d), G.floor + 2.6, G.H + G.floor)
	for (const L of FENCE) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], k = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / k * 0.23, z = (b[0] - a[0]) / k * 0.23; add([[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]], -3, FENCE_TOP) }
	const m = J.minaret; add(Array.from({ length: 12 }, (_, i) => [m.at[0] + Math.cos(i * Math.PI / 6) * m.r, m.at[1] + Math.sin(i * Math.PI / 6) * m.r]), -2, m.H, m.at)
	return out
}
// the court's floor in pieces round the steps behind the gate
export function courtFloor() {
	const s0 = G.d - G.D, s1 = s0 - STEPS.back * STEPS.run, w = STEPS.w / 2, [L, R] = FENCE, H = JUMA.hall
	return [[H[1], q(G.a - w, JUMA.porch.d0), q(G.a - w, s0), ...L.slice(0, 1), L[1], L[2], L[3], L[4], H[0]],
		[q(G.a - w, JUMA.porch.d0), q(G.a + w, JUMA.porch.d0), q(G.a + w, s1), q(G.a - w, s1)],
		[H[2], H[3], C, R[4], R[3], R[2], R[1], R[0], q(G.a + w, s0), q(G.a + w, JUMA.porch.d0)]]
}
