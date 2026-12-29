// The shape of the three Flame Towers (HOK, 2012), from their mapped outlines and photos: Street View panoramas from
// the west, the south and the north, and Wikimedia Commons photos from the boulevard and the Botanical Garden (looked
// at 2026-12-27, not copied or traced). No three.js here.
//
// Each outline is a shield: a nearly straight side towards the other two towers and two round sides that meet in a
// sharp corner on the outside. That corner runs up as an edge to the tip; the straight side flares out at the foot and
// sweeps up to it. So a section at height t (0..1) is the outline squeezed between where the two sides then are.
// The profiles below are read off the photos by eye, good to a few metres; all three towers use the same.

const curve = K => t => {
	let i = 1; while (i < K.length - 1 && t > K[i][0]) i++
	const s = j => { const a = K[Math.max(j - 1, 0)], b = K[Math.min(j + 1, K.length - 1)]; return (b[1] - a[1]) / (b[0] - a[0]) } // smooth through the points
	const [t0, v0] = K[i - 1], [t1, v1] = K[i], h = t1 - t0, u = Math.min(1, Math.max(0, (t - t0) / h)), u2 = u * u, u3 = u2 * u
	return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * h * s(i - 1) + (3 * u2 - 2 * u3) * v1 + (u3 - u2) * h * s(i)
}
// where the outer edge and the inner side stand, as shares of the outline's length from the inner side to the corner; and the width
export const outer = curve([[0, 1], [0.2, 1.02], [0.45, 1.03], [0.7, 1], [0.88, 0.94], [1, 0.86]])
export const inner = curve([[0, 0], [0.12, 0.09], [0.3, 0.17], [0.56, 0.27], [0.75, 0.42], [0.88, 0.57], [0.96, 0.73], [1, 0.845]])
export const width = curve([[0, 0.95], [0.15, 0.98], [0.3, 1], [0.45, 1], [0.55, 0.95], [0.65, 0.87], [0.75, 0.75], [0.85, 0.6], [0.93, 0.44], [0.98, 0.28], [1, 0.16]])

const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
// n + 1 points evenly along a line smoothed through the given ones (ends kept)
function smooth(P, n) {
	const D = []
	for (let i = 0; i < P.length - 1; i++) {
		const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2
		for (let k = 0; k < 16; k++) { const u = k / 16; D.push([0, 1].map(c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u * u + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * u * u * u))) }
	}
	D.push(P.at(-1))
	const at = [0]; for (let i = 1; i < D.length; i++) at.push(at[i - 1] + len(D[i - 1], D[i]))
	const out = []
	for (let k = 0, i = 1; k <= n; k++) { const d = at.at(-1) * k / n; while (i < D.length - 1 && at[i] < d) i++; const u = (d - at[i - 1]) / (at[i] - at[i - 1] || 1); out.push([D[i - 1][0] + (D[i][0] - D[i - 1][0]) * u, D[i - 1][1] + (D[i][1] - D[i - 1][1]) * u]) }
	return out
}

// one tower's plan. P: its outline in metres (open), G: the middle of the three. sides: three lines of points round it
// from the outer corner (round side, inner side, round side), each with both its corners, so that the edges stay sharp
export function plan(P, G) {
	const n = P.length, far = P.map(p => len(p, G)), o = far.indexOf(Math.max(...far))
	const turn = i => { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n]; const d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) }
	const [i1, i2] = P.map((p, i) => i).filter(i => len(P[i], P[o]) > 30).sort((a, b) => turn(b) - turn(a)).slice(0, 2).sort((a, b) => (a - o + n) % n - (b - o + n) % n)
	const walk = (a, b) => { const out = [P[a]]; for (let i = a; i !== b;) { i = (i + 1) % n; out.push(P[i]) } return out }
	const M = [(P[i1][0] + P[i2][0]) / 2, (P[i1][1] + P[i2][1]) / 2], L = len(M, P[o]), a = [(P[o][0] - M[0]) / L, (P[o][1] - M[1]) / L]
	const local = p => { const d = [p[0] - M[0], p[1] - M[1]]; return [(d[0] * a[0] + d[1] * a[1]) / L, d[0] * a[1] - d[1] * a[0]] }
	const sides = [[o, i1, 30], [i1, i2, 20], [i2, o, 30]].map(([p, q, k]) => smooth(walk(p, q), k).map(local))
	const world = (u, v) => [M[0] + a[0] * L * u + a[1] * v, M[1] + a[1] * L * u - a[0] * v]
	// the point (u, v) of the outline, taken up to height t; the tip
	const at = ([u, v], t) => { const i = inner(t); return world(i + (outer(t) - i) * u, v * width(t)) }
	return { sides, at, world, L, axis: a, tip: world((outer(1) + inner(1)) / 2, 0) }
}

export const middle = Ps => { const c = Ps.map(P => [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length)); return [0, 1].map(k => c.reduce((s, p) => s + p[k], 0) / c.length) }
