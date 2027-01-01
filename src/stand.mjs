// How a building stands on sloping ground (no three.js: the house worker uses it too). Its floor is
// level; it would stand on the lowest ground under its footprint, but on a slope the uphill side then
// sinks into the hill, a low or long building's roof with it. So the building is lifted until its roof
// clears the highest ground under it by a storey (3 m, or its whole height if lower), and its walls run
// on down to the lowest ground as a plinth.
// P: footprint [[x, z], ...] (open ring); returns { base, foot }: the floor's height, and the walls'
// bottom relative to it (0, or negative under a lifted building).
export function standOn(ground, P, h) {
	let gmin = Infinity, gmax = -Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, cx = 0, cz = 0
	const see = (x, z) => { const g = ground(x, z); if (g < gmin) gmin = g; if (g > gmax) gmax = g }
	for (const [x, z] of P) {
		see(x, z); cx += x / P.length; cz += z / P.length
		if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z
	}
	see(cx, cz)
	// inside big footprints the ground can peak between the corners: sample a grid, keep points inside
	const span = Math.max(x1 - x0, z1 - z0)
	if (span > 12) {
		const st = Math.max(6, span / 10)
		for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) {
			let c = false
			for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c
			if (c) see(x, z)
		}
	}
	const lift = Math.max(0, gmax - gmin - h + Math.min(h, 3))
	return { base: gmin + lift, foot: -lift }
}

// A merged mesh of several buildings keeps which vertices belong to which: runs of [building, vertices], in order.
export function runsOf(parts) {
	const runs = []
	for (const [key, n] of parts) { const last = runs[runs.length - 1]; if (last && last[0] === key) last[1] += n; else runs.push([key, n]) }
	return runs
}
// One level for each building: the one most of its vertices stand on. Looked up corner by corner, a wall beside a
// neighbour's outline, or a step before the door, would get another ground than the rest and be sheared.
// meshes: [{ runs, bases }] (bases: a height per vertex, changed in place); a building may have parts in several meshes.
export function levelRuns(meshes) {
	const votes = new Map()
	const each = f => { for (const { runs, bases } of meshes) { let i = 0; for (const [key, n] of runs) { if (key != null) f(key, bases, i, i + n); i += n } } }
	each((key, B, a, b) => {
		if (!votes.has(key)) votes.set(key, new Map())
		const v = votes.get(key)
		for (let i = a; i < b; i++) v.set(B[i], (v.get(B[i]) || 0) + 1)
	})
	const level = new Map([...votes].map(([key, v]) => [key, [...v].reduce((m, e) => (e[1] > m[1] ? e : m))[0]]))
	each((key, B, a, b) => B.fill(level.get(key), a, b))
	return level
}

// Where the ground falls away under a building that stands on one level, its walls go on down: for every upright face
// whose bottom edge hangs in the air, two triangles more, in the face's own stone.
// pos: xyz per vertex (three to a triangle; world metres, y from the building's level), bases: its level per vertex.
// Returns [[vertex, drop], ...], three to a triangle: a copy of that vertex, `drop` metres lower.
export function skirts(pos, bases, runs, ground) {
	const out = [], lowest = new Map() // only a building's lowest edges: what ends higher up stands on something
	let i = 0
	for (const [key, n] of runs) { let lo = lowest.get(key) ?? Infinity; for (const end = i + n; i < end; i++) lo = Math.min(lo, pos[i * 3 + 1]); lowest.set(key, lo) }
	i = 0
	for (const [key, n] of runs) {
		const end = i + n, foot = lowest.get(key) + 0.06
		if (key != null) for (let k = i; k < end; k += 3) {
			const low = [0, 1, 2].filter(j => pos[(k + j) * 3 + 1] < foot)
			if (low.length !== 2) continue
			const up = k + 3 - low[0] - low[1], [a, b] = [k + (up - k + 1) % 3, k + (up - k + 2) % 3] // the edge in the face's own order
			const A = [pos[a * 3], pos[a * 3 + 2]], B = [pos[b * 3], pos[b * 3 + 2]], L = Math.hypot(B[0] - A[0], B[1] - A[1])
			if (L < 0.02) continue
			// upright: the third corner stands over the edge's line
			const off = Math.abs((pos[up * 3] - A[0]) * (B[1] - A[1]) - (pos[up * 3 + 2] - A[1]) * (B[0] - A[0])) / L
			if (off > 0.3 * (pos[up * 3 + 1] - pos[a * 3 + 1])) continue
			let gap = 0
			for (let q = 0, m = Math.ceil(L / 4); q <= m; q++) { const t = q / m; gap = Math.max(gap, bases[a] + Math.min(pos[a * 3 + 1], pos[b * 3 + 1]) - ground(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t)) }
			if (gap < 0.03) continue
			const d = gap + 0.25
			out.push([b, 0], [a, 0], [a, d], [b, 0], [a, d], [b, d])
		}
		i = end
	}
	return out
}
