// Vines grown over the Old City's lanes, after three street photos of one (reference only): twisted trunks up a house's wall, thick crooked
// arms spread from there over wires to the wall across, leaves lying on them and hanging down at the edges.
// A vine needs two houses facing each other over a lane, a piece of wall by its foot with no door or window, and nothing hanging where it lies.
// Guesses: which lanes have one. No three.js: oldVines.mjs draws them, scripts/test_old_vines.mjs checks them.
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const clamp = (v, a, b) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const HEAD = 2.3 // m kept free over the lane's middle
const STEP = 0.5, NARROW = 2, WIDE = 5.4, LOW = 3.1, APART = 34, CELL = 8

// ways: [{ p: [[x, z], …] }], the lanes one walks; houses: [{ P, lay }] as oldHousesCore.mjs lays them out; roofs(x, z): the highest there, -Infinity
// in the open; keepOff(x, z): stairs, monuments; hung: [[x, y, z], …] what else hangs or stands there (signs, lamps, trees)
// -> [{ L, W, h, foot, left, right: [[x, z], …] every half metre, g: [ground…], pos, nor, uv, col, bark, idx }]
export function layVines({ ways, houses, roofs, ground, keepOff = () => false, hung = [], most = 18, thick = 1 }) {
	const grid = new Map(), key = (i, j) => i * 65536 + j, put = (x, z, v) => { const k = key(Math.floor(x / CELL), Math.floor(z / CELL)), L = grid.get(k); if (!L) grid.set(k, new Set([v])); else L.add(v) }
	for (const H of houses) for (const w of H.lay.walls) if (!w.ring) for (let u = 0; ; u = Math.min(u + 2, w.L)) { put(w.p[0] + w.t[0] * u, w.p[1] + w.t[1] * u, w); if (u >= w.L) break }
	const things = [...hung, ...houses.flatMap(H => H.lay.fits.filter(f => !['step', 'pot', 'dish', 'tank', 'pipe'].includes(f.part)).map(f => [f.x + f.nx * 0.5, f.y, f.z + f.nz * 0.5, (f.w || 0.6) / 2]))], low = houses.flatMap(H => H.lay.fits.filter(f => ['step', 'pot', 'pipe'].includes(f.part)).map(f => [f.x, f.z, (f.w || 0.5) / 2]))
	const look = (x, z, n) => { // the wall that way: { w, u, d }
		let hit = null; const seen = new Set()
		for (let d = 0; d <= WIDE + 2; d += 2) for (const a of [-2, 0, 2]) for (const b of [-2, 0, 2]) for (const w of grid.get(key(Math.floor((x + n[0] * d + a) / CELL), Math.floor((z + n[1] * d + b) / CELL))) || []) {
			if (seen.has(w)) continue; seen.add(w); const k = n[0] * w.n[0] + n[1] * w.n[1]; if (k > -0.85) continue
			const d1 = ((w.p[0] - x) * w.n[0] + (w.p[1] - z) * w.n[1]) / k, u = (x + n[0] * d1 - w.p[0]) * w.t[0] + (z + n[1] * d1 - w.p[1]) * w.t[1]
			if (d1 > 0.3 && d1 < WIDE && u > 0.05 && u < w.L - 0.05 && (!hit || d1 < hit.d)) hit = { w, u, d: d1 }
		}
		return hit
	}
	// --- where one could hang
	const spots = []
	ways.forEach((way, no) => {
		const S = []
		for (let i = 1, rest = 0; i < way.p.length; i++) { const [a, b] = [way.p[i - 1], way.p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (; rest < L; rest += STEP) S.push({ x: a[0] + t[0] * rest, z: a[1] + t[1] * rest, t }); rest -= L }
		let run = []
		const end = () => { if (run.length * STEP >= 4.5) pick(run, no); run = [] }
		for (const s of S) {
			const l = look(s.x, s.z, [-s.t[1], s.t[0]]), r = look(s.x, s.z, [s.t[1], -s.t[0]]), W = l && r ? l.d + r.d : 0, g = ground(s.x, s.z); s.l = l; s.r = r; s.W = W; s.g = g
			const P = k => [s.x - s.t[1] * mix(l.d, -r.d, k), s.z + s.t[0] * mix(l.d, -r.d, k)]
			const ok = W > NARROW && W < WIDE && l.w.y1 > g + LOW + 0.7 && r.w.y1 > g + LOW + 0.7 && [0.1, 0.35, 0.65, 0.9].every(k => { const p = P(k); return roofs(...p) === -Infinity && !keepOff(...p) && Math.abs(ground(...p) - g) < 0.5 }) &&
				!things.some(([x, y, z, half = 0.3]) => y > g + 1.9 && y < g + 4.9 && Math.hypot(x - s.x, z - s.z) < 8 && Math.abs((x - s.x) * s.t[0] + (z - s.z) * s.t[1]) < half + 0.35 && Math.abs((x - s.x) * -s.t[1] + (z - s.z) * s.t[0]) < Math.max(l.d, r.d) + 0.8)
			if (!ok) { end(); continue }
			s.a = P(0); s.b = P(1)
			const q = run.at(-1); if (q && (Math.hypot(s.a[0] - q.a[0], s.a[1] - q.a[1]) > 0.85 || Math.hypot(s.b[0] - q.b[0], s.b[1] - q.b[1]) > 0.85 || s.t[0] * q.t[0] + s.t[1] * q.t[1] < 0.97)) end()
			run.push(s)
		}
		end()
	})
	function pick(run, no) {
		const T = rnd(Math.abs(Math.round(run[0].x * 97 + run[0].z * 31)) + no + 1), n = Math.min(run.length, Math.round((6 + 5 * T()) / STEP)), from = Math.floor(T() * (run.length - n + 1)), R = run.slice(from, from + n)
		if (Math.abs(R.at(-1).g - R[0].g) > 0.16 * n * STEP) return // too steep
		// its foot: on either wall, no door or window over it
		const feet = []
		for (let i = 2; i < n - 2; i++) for (const side of ['l', 'r']) { const { w, u } = R[i][side], x = w.p[0] + w.t[0] * u, z = w.p[1] + w.t[1] * u; if (!w.openings.some(o => Math.abs(o.u - u) < o.w / 2 + 0.3 && o.y0 < R[i].g + 3.5) && !low.some(f => Math.hypot(f[0] - x, f[1] - z) < f[2] + 0.35)) feet.push({ i, side }) }
		if (!feet.length) return
		const foot = feet[Math.floor(T() * feet.length)], W = R.reduce((s, q) => s + q.W, 0) / n
		spots.push({ R, foot, W, T, L: (n - 1) * STEP, x: R[n >> 1].x, z: R[n >> 1].z, score: T() + 0.05 * n * STEP - 0.25 * Math.abs(W - 3.4) })
	}
	spots.sort((a, b) => b.score - a.score)
	const out = []
	for (const s of spots) { if (out.length >= most) break; if (out.every(o => Math.hypot(o.x - s.x, o.z - s.z) > APART)) out.push(grow(s, ground, thick, roofs)) }
	return out
}

function grow({ R, foot, W, T, L, x, z }, ground, thick, roofs) {
	const flip = foot.side === 'r', n = R.length, near = R.map(s => flip ? s.b : s.a), far = R.map(s => flip ? s.a : s.b), sf = foot.i * STEP, h = LOW + 0.25 * T()
	const V = { x, z, L, W, h, foot: near[foot.i], wall: R[foot.i][foot.side].w, near, far, pos: [], nor: [], uv: [], col: [], bark: [], idx: [] }, wave = [T() * 6, T() * 6, T() * 6]
	const g0 = R[0].g, g1 = R.at(-1).g, lie = s => mix(g0, g1, s / L)
	let lift = 0; for (let i = 0; i < n; i++) for (const k of [0.1, 0.5, 0.9]) lift = Math.max(lift, ground(mix(near[i][0], far[i][0], k), mix(near[i][1], far[i][1], k)) - lie(i * STEP)) // over the highest ground below
	const bed = (s, t) => lie(s) + lift + h + 0.2 * t - 0.14 * Math.sin(Math.PI * t) + 0.06 * Math.sin(s * 1.7 + wave[0]) * Math.sin(t * 5 + wave[1])
	// s along the lane, t across it (0: the trunk's wall) in metres, y absolute -> the scene
	const at = (s, m, y) => { const f = clamp(s / STEP, 0, n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i, a = [mix(near[i][0], near[i + 1][0], k), mix(near[i][1], near[i + 1][1], k)], b = [mix(far[i][0], far[i + 1][0], k), mix(far[i][1], far[i + 1][1], k)], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = clamp(m, 0.03, w - 0.03) / w; return [mix(a[0], b[0], q), y, mix(a[1], b[1], q)] }
	const over = (s, m, up = 0) => at(s, m, bed(clamp(s, 0, L), clamp(m / W, 0, 1)) + up)
	const vert = (p, nn, uv, c, bark) => { V.pos.push(...p); V.nor.push(...nn); V.uv.push(...uv); V.col.push(...c); V.bark.push(bark); return V.bark.length - 1 }
	const tube = (P, r0, r1, sides, c) => {
		let side = [1, 0, 0], last = -1, len = 0
		P.forEach((p, i) => {
			const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let e = cross(d, side); if (Math.hypot(...e) < 0.1) e = cross(d, [0, 0.3, 1]); e = unit(e); side = unit(cross(e, d)) // carried along, so that the tube does not twist
			if (i) len += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2])
			const r = mix(r0, r1, i / (P.length - 1)), row = []
			for (let j = 0; j <= sides; j++) { const q = j / sides * Math.PI * 2, nn = [0, 1, 2].map(k => side[k] * Math.cos(q) + e[k] * Math.sin(q)); row.push(vert(p.map((v, k) => v + nn[k] * r), nn, [j / sides, len], c, 1)) }
			if (last >= 0) for (let j = 0; j < sides; j++) V.idx.push(last + j, last + j + 1, row[j], row[j], last + j + 1, row[j + 1])
			last = row[0]
		})
	}
	const wood = k => [0.215 * k, 0.15 * k, 0.1 * k]
	// --- wires from wall to wall, and two along
	for (let s = 0.2; s < L; s += 1.15) tube([0, 0.5, 1].map(t => over(s, t * W, -0.05 - 0.05 * Math.sin(Math.PI * t))), 0.004, 0.004, 3, [0.06, 0.058, 0.055])
	for (const t of [0.3, 0.72]) tube(Array.from({ length: 5 }, (_, i) => over(i / 4 * L, t * W, -0.05)), 0.004, 0.004, 3, [0.06, 0.058, 0.055])
	// --- the trunk: stems wound round each other, and the arms they turn into
	const stems = 2 + Math.round(T()), twist = T() * 6, top = bed(sf, 0.05), y0 = ground(...V.foot) - 0.15, arms = []
	for (let k = 0; k < stems; k++) {
		const P = [], a0 = twist + k / stems * 6.28, r = 0.055 - 0.012 * k
		for (let i = 0; i <= 18; i++) { const f = i / 18, a = a0 + f * 7.5, wd = 0.06 + 0.11 * f * f + 0.05 * Math.sin(f * 9 + k * 2); P.push(at(sf + Math.cos(a) * wd + (0.22 * Math.sin(f * 4.6 + wave[2]) + 0.07 * Math.sin(f * 11 + wave[1])) * Math.min(1, f * 4), 0.15 + 0.06 * Math.sin(a) + 0.3 * f ** 5, mix(y0, top, f) - 0.05 * (1 - f))) }
		tube(P, r * 1.25, r * 0.8, 7, wood(0.9 + 0.3 * T())); arms.push({ s: sf + Math.cos(a0 + 7.5) * 0.13, m: 0.42, r: r * 0.8 })
	}
	const reach = (s, m, a, r, left, deep) => { // an arm feeling its way over the wires
		const P = [over(s, m, -0.04)], r0 = r; let turn = 0
		for (let i = 0; i < 40 && left > 0; i++) {
			turn = turn * 0.6 + (T() - 0.5) * 0.75; a += turn * 0.6; if (m > W - 0.35 && Math.sin(a) > 0) a = -a * 0.4 + (Math.cos(a) < 0 ? 3.1 : 0) * 0.5; if (m < 0.3 && Math.sin(a) < 0) a = -a
			s += Math.cos(a) * 0.27; m += Math.sin(a) * 0.27; left -= 0.27; if (s < 0.15 || s > L - 0.15) break
			P.push(over(s, m, -0.03 + 0.09 * Math.sin(i * 1.3 + r0 * 900) * (0.4 + 0.6 * T())))
			if (deep < 2 && i > 1 && T() < (deep ? 0.2 : 0.34)) reach(s, m, a + (T() < 0.5 ? 1 : -1) * (0.5 + 0.7 * T()), r * 0.55, left * (0.5 + 0.4 * T()), deep + 1)
		}
		if (P.length > 2) tube(P, r, Math.max(0.0035, r * 0.28), deep ? 4 : 6, wood(0.75 + 0.45 * T()))
	}
	const spread = Math.max(6, Math.round(L * 0.9))
	for (let i = 0; i < spread; i++) { const f = (i + 0.5) / spread, A = arms[i % arms.length], a = mix(0.12, Math.PI - 0.12, f) + (T() - 0.5) * 0.25, far = Math.cos(a) > 0 ? L - sf : sf; reach(A.s, A.m, a, A.r * (0.5 + 0.25 * T()), Math.hypot(far * Math.cos(a), W * Math.sin(a)) * 1.05 + 0.6, 0) }
	// --- leaves: sprays lying over the wood, thinner towards the ends and here and there a gap; others hanging from the edges
	const spray = (p, to, nn, size, c) => { // two leaves of a fold, so that it is not flat
		if (roofs(p[0] + to[0] * size, p[2] + to[2] * size) > -Infinity) return // its tip in the wall
		V.leaves++; const side = unit(cross(to, nn)), b = V.bark.length, k = size / 2, bend = size * (0.1 + 0.12 * T())
		for (const v of [0, 1]) for (const u of [-1, 0, 1]) { const q = [0, 1, 2].map(i => p[i] + side[i] * u * k + to[i] * v * size - nn[i] * (Math.abs(u) * bend + v * bend * 0.8)); vert(q, unit([0, 1, 2].map(i => nn[i] + side[i] * u * 0.35)), [0.5 + u * 0.5, v], c, 0) }
		for (const u of [0, 1]) V.idx.push(b + u, b + u + 1, b + u + 3, b + u + 3, b + u + 1, b + u + 4)
	}
	const green = (y) => { const k = (0.72 + 0.5 * T()) * y, old = T() < 0.07; return old ? [0.34 * k, 0.27 * k, 0.07 * k] : [(0.17 + 0.08 * T()) * k, 0.31 * k, 0.06 * k] }
	const full = (s, m) => { const e = Math.min(s, L - s) / 1.3, d = Math.hypot(s - sf, m) / Math.hypot(L, W); return clamp(e, 0, 1) * (1.05 - 0.45 * d) + 0.35 * Math.sin(s * 2.1 + wave[0]) * Math.sin(m * 2.6 + wave[2]) }
	V.leaves = 0
	for (let i = 0, N = Math.round(L * W * 36 * thick); i < N; i++) {
		const s = T() * L, m = T() * W; if (full(s, m) < 0.3 + 0.42 * T()) continue
		const a = T() * 6.283, tip = (T() - 0.62) * 0.9, to = unit([Math.cos(a), tip, Math.sin(a)]), nn = unit([(T() - 0.5) * 0.9, 1, (T() - 0.5) * 0.9]), y = T(), size = 0.34 + 0.16 * T(), p = over(clamp(s, 0.25, L - 0.25), clamp(m, 0.28, W - 0.28), -0.02 + 0.3 * y)
		spray(p, unit(cross(cross(nn, to), nn)), nn, size, green(0.75 + 0.4 * y))
	}
	for (let i = 0, N = Math.round((L * 2 + W) * 5 * thick); i < N; i++) { // hanging shoots: along both walls and at the ends, short ones inside
		const q = T(), end = q < 0.35, s = end ? (T() < 0.5 ? 0.25 + 0.5 * T() : L - 0.25 - 0.5 * T()) : 0.3 + (L - 0.6) * T(), m = end ? 0.3 + (W - 0.6) * T() : q < 0.6 ? 0.25 + 0.2 * T() : q < 0.8 ? W - 0.25 - 0.2 * T() : 0.4 + (W - 0.8) * T(), inner = m > 0.5 && m < W - 0.5; if (full(clamp(s, 1, L - 1), m) < 0.35) continue
		const a = T() * 6.283, nn = unit([Math.cos(a), 0.5, Math.sin(a)]), size = 0.3 + 0.1 * T(), rows = inner ? 1 : 1 + Math.floor(T() * 2.4); let y = 0
		for (let k = 0; k < rows; k++) { spray(over(s + 0.05 * (T() - 0.5), m, y), unit([(T() - 0.5) * 0.5, -1, (T() - 0.5) * 0.5]), nn, size * (1 - 0.15 * k), green(0.95)); y -= size * 0.72 }
	}
	return V
}
