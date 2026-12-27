// Where a walk starts. The view usually looks at a roof or a yard, and the nearest free spot to that is a yard too:
// walls all round, and no lamp at night. So a walk starts on the nearest street, on its pavement, or on a footpath.
// ways: [{ P: [[x, z], …], off }], in scene metres; off: from the way's middle to where one stands (0: on it), and
// hw: half the carriageway, 0 where nothing drives. squares: [[x, z], …] rings: one looked at is stood on as it is.
export function createWalkStart(ways, squares = []) {
	const near = (P, x, z) => {
		let best = null
		for (let i = 1; i < P.length; i++) {
			const [x1, z1] = P[i - 1], dx = P[i][0] - x1, dz = P[i][1] - z1, L2 = dx * dx + dz * dz
			if (!L2) continue
			const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2)), qx = x1 + dx * t, qz = z1 + dz * t, d = Math.hypot(x - qx, z - qz)
			if (!best || d < best.d) { const L = Math.sqrt(L2); best = { d, x: qx, z: qz, nx: -dz / L, nz: dx / L } }
		}
		return best
	}
	const inside = (P, x, z) => {
		let c = false
		for (let i = 0, j = P.length - 1; i < P.length; j = i++)
			if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c
		return c
	}
	const boxed = ways.filter(w => w.P.length > 1).map(w => {
		let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
		for (const [x, z] of w.P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
		return { ...w, x0, x1, z0, z1 }
	})
	// the spots to try, nearest first, none further than reach from (x, z); empty: stay there
	return function spots(x, z, reach) {
		if (!(reach > 0) || squares.some(r => inside(r, x, z))) return []
		const R = reach + 20, close = boxed.filter(w => w.x0 < x + R && w.x1 > x - R && w.z0 < z + R && w.z1 > z - R), out = []
		for (const w of close) {
			const q = near(w.P, x, z)
			if (!q) continue
			for (const s of w.off ? [1, -1] : [0]) {
				const px = q.x + q.nx * w.off * s, pz = q.z + q.nz * w.off * s, d = Math.hypot(px - x, pz - z)
				if (d <= reach) out.push({ x: px, z: pz, d })
			}
		}
		// not in the traffic of another street, nor of the other carriageway
		return out.sort((a, b) => a.d - b.d).filter(p => !close.some(w => w.hw && near(w.P, p.x, p.z)?.d < w.hw + 0.3))
	}
}
