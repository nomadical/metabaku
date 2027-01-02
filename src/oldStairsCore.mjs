// The Old City's stairs (OSM highway=steps) as they are built, after photos: limestone from wall to wall, a few steps at
// a time with a slabbed landing after them, each tread a slab that juts out over its riser; where a side is open a low
// coped wall, with stone posts and iron railings where it falls away beyond. No three.js: scripts/test_old_stairs.mjs.
// OSM has only the lines. Guesses: how many steps and how they are grouped (they follow the ground), side walls, railings.
export const KIND = { tread: 0, landing: 1, riser: 2, wall: 3, coping: 4, iron: 5 }
export const LANE = 0.215, RISE = 0.155, RUN = 0.34 // m: over the lane's own paving (streetsCore PATH_Y); a riser; a tread in a group
const DS = 0.25, REACH = 3.2, OPEN = 1.7, NOSE = 0.03, SLAB = 0.07, CHEEK = 0.3, OVER = 0.42, GAP = 1.5, DIP = 0.011

const dist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
const toLine = (x, z, P) => { let d = Infinity; for (let i = 1; i < P.length; i++) d = Math.min(d, dist(x, z, P[i - 1], P[i])); return d }
const lot = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5
const within = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }

// lines that go on from one another as one
function chains(lines) {
	const L = lines.map(l => l.slice())
	for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
		const a = L[i], b = L[j], m = same(a.at(-1), b[0]) ? [...a, ...b.slice(1)] : same(a.at(-1), b.at(-1)) ? [...a, ...b.slice(0, -1).reverse()] : same(a[0], b.at(-1)) ? [...b, ...a.slice(1)] : same(a[0], b[0]) ? [...a.slice(1).reverse(), ...b] : null
		if (m) { L[i] = m; L.splice(j, 1); j = i }
	}
	return L
}
export function rounded(P, ds = DS) { // corners cut twice, then a point every ds
	for (let k = 0; k < 2; k++) P = [P[0], ...P.slice(1).flatMap((b, i) => { const a = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(0.25, 1.5 / L), q = s => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; return [...(i ? [q(t)] : []), ...(i < P.length - 2 ? [q(1 - t)] : [])] }), P.at(-1)]
	const at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
	const n = Math.max(2, Math.round(at.at(-1) / ds)), out = []
	for (let i = 0, k = 1; i <= n; i++) { const s = at.at(-1) * i / n; while (k < P.length - 1 && at[k] < s) k++; const t = (s - at[k - 1]) / (at[k] - at[k - 1] || 1); out.push([P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t]) }
	return out
}

// lines: [[x, z], …] each; walls: rings of houses and monuments; roads: [{ p, half }], where the stairs end; lanes: lines that
// run into them, for which the side walls leave a way in. All in the scene's metres; ground(x, z): the terrain.
// -> { pos, nor, aux: [across, along, seed, kind], idx, solids: [{ P, bottom, top }] (absolute), flights, at(x, z): a tread's height or null }
export function layStairs(lines, { ground, walls = [], roads = [], lanes = [] }) {
	const pos = [], nor = [], aux = [], idx = [], solids = [], floors = [], flights = [], all = chains(lines)
	const ends2 = all.flat(), X = ends2.map(p => p[0]), Z = ends2.map(p => p[1]), box = [Math.min(...X) - 30, Math.min(...Z) - 30, Math.max(...X) + 30, Math.max(...Z) + 30]
	const near = walls.filter(P => P[0][0] > box[0] && P[0][0] < box[2] && P[0][1] > box[1] && P[0][1] < box[3] && all.some(l => l.some((q, i) => i && Math.min(...P.map(p => dist(...p, l[i - 1], q))) < 30) || l.some(q => Math.hypot(q[0] - P[0][0], q[1] - P[0][1]) < 30)))
	const quad = (a, b, c, d, n, kind, seed, uv) => { // a b c d against the clock seen from n
		const k = pos.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], turn = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0
		for (const [i, p] of [a, b, c, d].entries()) { pos.push(...p); nor.push(...n); aux.push(...uv[i], seed, kind) }
		idx.push(...(turn ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]))
	}
	const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }
	// a bar from p to q, w wide and h high about its middle; ends: closed
	const bar = (p, q, w, h, kind, seed, ends = false) => {
		const t = unit(q[0] - p[0], q[1] - p[1], q[2] - p[2]), up = Math.abs(t[1]) > 0.9, s = up ? [1, 0, 0] : unit(-t[2], 0, t[0]), v = up ? [0, 0, 1] : unit(s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]), L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
		const c = (o, a, b) => [0, 1, 2].map(i => o[i] + s[i] * a * w / 2 + v[i] * b * h / 2)
		for (const [a, b] of [[1, -1], [1, 1], [-1, 1], [-1, -1]].map((e, i, l) => [e, l[(i + 1) % 4]])) { const n = unit(...[0, 1, 2].map(i => s[i] * (a[0] + b[0]) + v[i] * (a[1] + b[1]))); quad(c(p, ...a), c(p, ...b), c(q, ...b), c(q, ...a), n, kind, seed, [[0, 0], [w, 0], [w, L], [0, L]]) }
		if (ends) for (const [o, k] of [[p, -1], [q, 1]]) quad(c(o, 1, 1), c(o, -1, 1), c(o, -1, -1), c(o, 1, -1), t.map(x => x * k), kind, seed, [[0, 0], [w, 0], [w, h], [0, h]])
	}
	const post = (x, z, t, y0, y1, w, seed) => { // a stone post with its cap
		const block = (a, b, h, kind) => { const n = [-t[1], t[0]], c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [x + (t[0] * p + n[0] * q) * h, z + (t[1] * p + n[1] * q) * h]); c.forEach((p, i) => { const q = c[(i + 1) % 4], m = unit(p[0] + q[0] - 2 * x, 0, p[1] + q[1] - 2 * z); quad([p[0], a, p[1]], [q[0], a, q[1]], [q[0], b, q[1]], [p[0], b, p[1]], m, kind, seed, [[0, a], [2 * h, a], [2 * h, b], [0, b]]) }); quad(...c.map(p => [p[0], b, p[1]]), [0, 1, 0], kind, seed, [[0, 0], [2 * h, 0], [2 * h, 2 * h], [0, 2 * h]]); return c }
		block(y0, y1, w / 2, KIND.wall); block(y1, y1 + 0.07, w / 2 + 0.035, KIND.coping)
	}
	const stand = (Q, y) => { solids.push({ P: Q, bottom: y - 1.2, top: y }); floors.push({ P: Q, y, x0: Math.min(...Q.map(v => v[0])), x1: Math.max(...Q.map(v => v[0])), z0: Math.min(...Q.map(v => v[1])), z1: Math.max(...Q.map(v => v[1])) }) }
	const hit = (x, z, nx, nz) => { let t = Infinity; for (const P of near) for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], ex = P[i][0] - ax, ez = P[i][1] - az, D = nx * ez - nz * ex; if (Math.abs(D) < 1e-9) continue; const u = ((ax - x) * ez - (az - z) * ex) / D, v = ((ax - x) * nz - (az - z) * nx) / D; if (u > -0.05 && v >= 0 && v <= 1) t = Math.min(t, u) } return t }
	const built = [] // the lines laid so far: a later flight starts at an earlier one's edge

	const pieces = all.flatMap((line, of) => { const L = []; let run = []; for (const p of rounded(line)) if (roads.some(r => toLine(...p, r.p) < r.half)) { if (run.length) L.push({ C: run, of }); run = [] } else run.push(p); if (run.length) L.push({ C: run, of }); return L }) // not out on a carriageway
	pieces.forEach(({ C, of }, id) => {
		const taken = ([x, z]) => built.some(b => b.some(q => Math.hypot(q.x - x, q.z - z) < (q.w[0] + q.w[1]) / 2 + 0.1))
		// nor over a flight laid before
		let a = 0, b = C.length - 1; while (a < b && taken(C[a])) a++; while (b > a && taken(C[b])) b--
		C = C.slice(a, b + 1); if (C.length < 8) return
		const N = C.length - 1, F = C.map(([x, z], i) => { const p = C[Math.max(0, i - 4)], q = C[Math.min(N, i + 4)], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return { x, z, t: [(q[0] - p[0]) / L, (q[1] - p[1]) / L], s: 0 } })
		for (let i = 1; i <= N; i++) F[i].s = F[i - 1].s + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])
		for (const f of F) f.n = [-f.t[1], f.t[0]] // side 0: along n, side 1: against it
		const side = [1, -1].map(k => { // to the wall, or as far as an open flight goes
			const W = F.map(f => { const d = hit(f.x, f.z, f.n[0] * k, f.n[1] * k); return d <= REACH ? Math.max(0.3, d) : null })
			const spans = (ok, most, fill) => { for (let i = 0; i <= N;) { let j = i; while (j <= N && (W[j] === null) === ok) j++; if (j > i && (j - i) * DS < most) fill(i, j); i = Math.max(j, i + 1) } }
			spans(true, 1.3, (i, j) => { if (i > 0 && j <= N) for (let q = i; q < j; q++) W[q] = W[i - 1] + (W[j] - W[i - 1]) * (q - i + 1) / (j - i + 1) }) // a gap between two houses
			spans(false, 1, (i, j) => { if (i > 0 || j <= N) for (let q = i; q < j; q++) if (W[q] > OPEN) W[q] = null }) // a corner only just met
			return W
		})
		F.forEach((f, i) => {
			const turn = i > 3 && i < N - 3 ? (F[i + 3].t[0] * F[i - 3].n[0] + F[i + 3].t[1] * F[i - 3].n[1]) / (6 * DS) : 0 // > 0: towards side 0
			f.w = side.map((W, k) => { const r = (k ? -turn : turn) > 0.05 ? 0.85 / Math.abs(turn) : Infinity; return Math.min(r, W[i] === null ? OPEN : W[i] + 0.06) }); f.open = side.map(W => W[i] === null)
			f.h = -Infinity; for (let o = -f.w[1]; ; o = Math.min(f.w[0], o + 0.4)) { f.h = Math.max(f.h, ground(f.x + f.n[0] * o, f.z + f.n[1] * o) + LANE); if (o >= f.w[0]) break }
		})
		built.push(F)
		const at = s => { // the frame at s
			const q = Math.max(0, Math.min(N - 1e-6, s / F[N].s * N)), i = Math.floor(q), t = q - i, A = F[i], B = F[i + 1], m = (a, b) => a + (b - a) * t
			return { x: m(A.x, B.x), z: m(A.z, B.z), n: unit(m(A.n[0], B.n[0]), 0, m(A.n[1], B.n[1])), w: [m(A.w[0], B.w[0]), m(A.w[1], B.w[1])], h: m(A.h, B.h), s }
		}
		const P = (f, o, y) => [f.x + f.n[0] * o, y, f.z + f.n[2] * o]
		// --- up every slope from its foot to its top
		const turns = [0]; for (let i = 1, up = 0, k = 0; i <= N; i++) { if (!up) { if (Math.abs(F[i].h - F[0].h) > 0.3) { up = Math.sign(F[i].h - F[0].h); k = i } } else if ((F[i].h - F[k].h) * up > 0) k = i; else if ((F[k].h - F[i].h) * up > 0.3) { turns.push(k); up = -up; k = i } } turns.push(N)
		const parts = [] // { a, b (s, a < b), y, step: a riser at its lower end, from, kind }
		const level = new Float32Array(N + 1)
		for (let r = 1; r < turns.length; r++) {
			const i0 = turns[r - 1], i1 = turns[r], up = F[i1].h >= F[i0].h, foot = up ? F[i0] : F[i1], top = up ? F[i1] : F[i0], L = top.s - foot.s, dir = Math.sign(L), grade = (top.h - foot.h) / Math.abs(L), h = d => at(foot.s + dir * d).h
			// where the lane also falls sideways a step or more at the foot goes on below, and dies into the slope
			let low = Infinity; for (let q = 0; q <= 1; q += 0.25) { const v = P(at(foot.s), -foot.w[1] + (foot.w[0] + foot.w[1]) * q, 0); low = Math.min(low, ground(v[0], v[2]) + LANE) }
			const more = foot === F[0] || foot === F[N] ? Math.floor((foot.h - low) / RISE + 0.25) : 0, y0 = foot.h - more * RISE, H = top.h - y0, n = Math.max(1, Math.round(H / RISE), Math.ceil(H / 0.18)), rise = H / n
			let d = 0, y = y0, k = 0
			while (k < n) {
				let g = Math.min(n - k, Math.round((grade > 0.15 ? 3 : 2) + lot(id * 31 + r * 7 + k) * (grade > 0.15 ? 2.6 : 1.9)) + (k ? 0 : more)); if (n - k - g === 1) g++
				for (let q = 0; q < g; q++, k++) {
					const last = q === g - 1; let e = d + RUN
					if (last) { y += rise; e = k === n - 1 ? Math.abs(L) : Math.max(e, d + RUN); while (k < n - 1 && e < Math.abs(L) - (n - k) * RUN && h(e) < y - 0.005) e += 0.02 } else y += rise
					e = Math.min(e, Math.abs(L)); const s0 = foot.s + dir * d, s1 = foot.s + dir * e
					parts.push({ a: Math.min(s0, s1), b: Math.max(s0, s1), y, from: y - rise, first: !k, dir, rise, n: q, g, kind: last && e - d > 0.6 ? KIND.landing : KIND.tread, seed: lot(id * 97 + parts.length) })
					d = e
				}
			}
		}
		parts.sort((p, q) => p.a - q.a)
		for (const p of parts) if (p.kind === KIND.landing) { const A = at(p.a), B = at(p.b); if (p.b - p.a < 2.3 || A.n[0] * B.n[0] + A.n[2] * B.n[2] < 0.97) p.seed *= 0.44 } // over 0.45 a landing has an iron cover (oldStairs.mjs)
		for (const p of parts) for (let i = 0; i <= N; i++) if (F[i].s >= p.a - 1e-6 && F[i].s <= p.b + 1e-6) level[i] = Math.max(level[i] || -Infinity, p.y)
		// where it ends level with the lane, which falls away sideways there: a step or two down, into the slope
		for (const [f, e, i] of [[F[0], -1, 0], [F[N], 1, N]]) {
			if (parts.some(p => p.first && Math.abs((p.dir > 0 ? p.a : p.b) - f.s) < 0.01)) continue
			const c = at(f.s), y = level[i], w = c.w, t = [f.t[0] * e, 0, f.t[1] * e], put = (o, d, h) => { const v = P(c, o, h); return [v[0] + t[0] * d, h, v[2] + t[2] * d] }
			let low = Infinity; for (let q = 0; q <= 1; q += 0.25) { const v = put(-w[1] + (w[0] + w[1]) * q, 0.3, 0); low = Math.min(low, ground(v[0], v[2]) + LANE) }
			const m = Math.max(0, Math.ceil((y - low) / 0.17) - 1), dy = (y - low) / (m + 1)
			for (let j = 0; j <= m; j++) {
				const h = y - dy * j, d = RUN * j, b = j === m ? low - 0.4 : h - dy, sd = lot(id * 5 + j + e), face = (o0, d0, o1, d1, n) => quad(put(o0, d0, h), put(o1, d1, h), put(o1, d1, b), put(o0, d0, b), n, KIND.riser, sd, [[o0 + d0, 0], [o1 + d1, 0], [o1 + d1, b - h], [o0 + d0, b - h]])
				face(-w[1], d, w[0], d, t); if (!j) continue
				quad(put(-w[1], d - RUN, h), put(w[0], d - RUN, h), put(w[0], d, h), put(-w[1], d, h), [0, 1, 0], KIND.tread, sd, [[-w[1], RUN], [w[0], RUN], [w[0], 0], [-w[1], 0]])
				for (const [o, k] of [[w[0], 1], [-w[1], -1]]) quad(put(o, d - RUN, h), put(o, d, h), put(o, d, low - 0.4), put(o, d - RUN, low - 0.4), [c.n[0] * k, 0, c.n[2] * k], KIND.riser, sd, [[0, 0], [RUN, 0], [RUN, low - 0.4 - h], [0, low - 0.4 - h]])
				stand([put(w[0], d - RUN, 0), put(w[0], d, 0), put(-w[1], d, 0), put(-w[1], d - RUN, 0)].map(v => [v[0], v[2]]), h)
			}
		}
		// --- the steps
		for (const p of parts) {
			const S = [p.a, ...F.map(f => f.s).filter(s => s > p.a + 0.04 && s < p.b - 0.04), p.b], M = p.kind === KIND.tread ? 6 : 2, front = p.dir > 0 ? p.a : p.b, f = at(front), face = [-p.dir * f.n[2], 0, p.dir * f.n[0]]
			const dip = (q) => p.kind === KIND.tread ? -DIP * (1 - (2 * q - 1) ** 2) * (0.6 + 0.8 * p.seed) : 0, off = (w, q) => -w[1] + (w[0] + w[1]) * q, uv = (fr, o) => { if (p.kind === KIND.tread) return [o, p.dir * (fr.s - front)]; const v = P(fr, o, 0), x = v[0] - f.x, z = v[2] - f.z; return [x * f.n[0] + z * f.n[2], -x * face[0] - z * face[2]] } // a landing's slabs lie straight, round a bend too
			const shift = (v, m) => [v[0] + face[0] * m, v[1], v[2] + face[2] * m]
			for (let i = 1; i < S.length; i++) { const A = at(S[i - 1]), B = at(S[i]); for (let m = 0; m < M; m++) { const q = m / M, e = (m + 1) / M, a0 = off(A.w, q), a1 = off(A.w, e), b0 = off(B.w, q), b1 = off(B.w, e); quad(P(A, a0, p.y + dip(q)), P(A, a1, p.y + dip(e)), P(B, b1, p.y + dip(e)), P(B, b0, p.y + dip(q)), [0, 1, 0], p.kind, p.seed, [uv(A, a0), uv(A, a1), uv(B, b1), uv(B, b0)]) } }
			const foot = p.first ? p.from - 0.8 : p.from - 0.03
			for (let m = 0; m < M; m++) { // the slab's edge, rounded, over the riser set back beneath it
				const q = m / M, e = (m + 1) / M, o0 = off(f.w, q), o1 = off(f.w, e), y0 = p.y + dip(q), y1 = p.y + dip(e), row = (d0, u, d1, v, n, kind) => quad(shift(P(f, o0, y0 - u), d0), shift(P(f, o1, y1 - u), d0), shift(P(f, o1, y1 - v), d1), shift(P(f, o0, y0 - v), d1), n, kind, p.seed, [[o0, -u], [o1, -u], [o1, -v], [o0, -v]]), sl = (c, s) => [face[0] * c, s, face[2] * c]
				row(0, 0, NOSE - 0.008, 0.002, sl(0.1, 0.995), p.kind); row(NOSE - 0.008, 0.002, NOSE, 0.012, sl(0.72, 0.69), p.kind); row(NOSE, 0.012, NOSE, SLAB, face, KIND.riser); row(NOSE, SLAB, 0, SLAB, [0, -1, 0], KIND.riser)
				quad(P(f, o0, y0 - SLAB), P(f, o1, y1 - SLAB), P(f, o1, foot), P(f, o0, foot), face, KIND.riser, p.seed, [[o0, -SLAB], [o1, -SLAB], [o1, foot - p.y], [o0, foot - p.y]])
			}
			for (let i = 0; i < S.length - 1;) { // to stand on: no longer than 2 m each, or a bend would be cut off
				let j = i + 1; while (j < S.length - 1 && S[j + 1] - S[i] < 2) j++
				const A = at(S[i]), B = at(S[j]), c = (fr, k) => { const v = P(fr, k ? -fr.w[1] : fr.w[0], 0); return [v[0], v[2]] }, Q = [c(A, 0), c(B, 0), c(B, 1), c(A, 1)]
				stand(Q, p.y); i = j
			}
		}
		// --- the open sides
		const easy = F.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 9); j <= Math.min(N, i + 9); j++) { const w = 10 - Math.abs(i - j); s += level[j] * w; n += w } return Math.max(s / n, level[i] - 0.14) }), ways = lanes.filter(l => !(toLine(F[N >> 1].x, F[N >> 1].z, l) < 0.6)), ends = [0, N]
		let open = 0, railed = 0
		for (const k of [0, 1]) {
			const sg = k ? -1 : 1, edge = (f, o) => [f.x + f.n[0] * sg * (f.w[k] + o), f.z + f.n[1] * sg * (f.w[k] + o)]
			const way = F.map((f, i) => { const [x, z] = edge(f, 0.5); return ways.some(l => toLine(x, z, l) < GAP) || all.some((l, j) => j !== of && toLine(x, z, l) < GAP + 0.6) || ends.some(e => e !== i && Math.abs(e - i) < 2) })
			const wall = F.map((f, i) => f.open[k] && !way[i])
			for (let i = 0; i < N;) {
				if (!(wall[i] && wall[i + 1])) {
					let e = i; while (e < N && !(wall[e] && wall[e + 1])) e++
					if (e - i < 5) { for (; i < e; i++) if (f2(i)) skirt(i); continue }
					for (const to = e; i < to; i++) { // a way in: steps down to the lane beside it
					if (f2(i)) { const A = F[i], B = F[i + 1], y = Math.min(level[i], level[i + 1]), g = Math.min(ground(...edge(A, 0.5)), ground(...edge(B, 0.5))) + LANE, m = Math.max(0, Math.ceil((y - g) / 0.19) - 1), dy = (y - g) / (m + 1), nn = [A.n[0] * sg, 0, A.n[1] * sg]
						for (let j = 0; j <= m; j++) { const a0 = edge(A, j * RUN), b0 = edge(B, j * RUN), a1 = edge(A, (j + 1) * RUN), b1 = edge(B, (j + 1) * RUN), top = y - dy * j, low = j === m ? g - 0.5 : top - dy
							quad([a0[0], top, a0[1]], [b0[0], top, b0[1]], [b0[0], low, b0[1]], [a0[0], low, a0[1]], nn, KIND.riser, 0.5, [[A.s, 0], [B.s, 0], [B.s, low - top], [A.s, low - top]])
							if (j < m) { const t1 = top - dy; quad([a0[0], t1, a0[1]], [b0[0], t1, b0[1]], [b1[0], t1, b1[1]], [a1[0], t1, a1[1]], [0, 1, 0], KIND.tread, 0.5, [[A.s, 0], [B.s, 0], [B.s, RUN], [A.s, RUN]]); for (const [p, q, e] of [[a0, a1, -1], [b0, b1, 1]]) quad([p[0], t1, p[1]], [q[0], t1, q[1]], [q[0], g - 0.5, q[1]], [p[0], g - 0.5, p[1]], [A.t[0] * e, 0, A.t[1] * e], KIND.riser, 0.5, [[0, 0], [RUN, 0], [RUN, g - t1], [0, g - t1]]); solids.push({ P: [a0, b0, b1, a1], bottom: t1 - 1, top: t1 }) } } }
					}
					continue
				}
				let j = i; while (j < N && wall[j + 1]) j++
				const top = q => easy[q] + OVER, out = q => ground(...edge(F[q], CHEEK + 0.3)) + LANE, seed = lot(id * 13 + i + k * 5), Ls = F[j].s - F[i].s
				if (Ls < 1) { for (let q = i; q < j; q++) skirt(q); i = j; continue }
				let deep = 0, lo = Infinity, hi = -Infinity; for (let q = i; q <= j; q++) deep = Math.max(deep, top(q) - out(q)), lo = Math.min(lo, level[q]), hi = Math.max(hi, level[q])
				if (hi - lo < 0.25 && deep < OVER + 0.25) { for (let q = i; q < j; q++) skirt(q); i = j; continue } // level with the lane: no wall
				const rail = deep > 0.85 && Ls > 2.5; open += Ls; if (rail) railed += Ls
				for (let q = i; q < j; q++) {
					const A = F[q], B = F[q + 1], ta = top(q), tb = top(q + 1), nn = [A.n[0] * sg, 0, A.n[1] * sg], inn = nn.map(v => -v), pt = (f, o, y) => { const e = edge(f, o); return [e[0], y, e[1]] }, la = Math.min(level[q], level[q + 1]) - 0.3, ga = Math.min(out(q), out(q + 1), la) - 0.5, uv = (y0, y1, y2, y3) => [[A.s, y0], [B.s, y1], [B.s, y2], [A.s, y3]]
					quad(pt(A, 0, ta), pt(B, 0, tb), pt(B, 0, la), pt(A, 0, la), inn, KIND.wall, seed, uv(ta, tb, la, la)); quad(pt(A, CHEEK, ta), pt(B, CHEEK, tb), pt(B, CHEEK, ga), pt(A, CHEEK, ga), nn, KIND.wall, seed, uv(ta, tb, ga, ga))
					for (const [o0, y0, o1, y1, n] of [[-0.03, 0, -0.03, 0.08, inn], [-0.03, 0.08, CHEEK + 0.03, 0.08, [0, 1, 0]], [CHEEK + 0.03, 0.08, CHEEK + 0.03, 0, nn], [-0.03, 0, 0.0, 0, [0, -1, 0]], [CHEEK, 0, CHEEK + 0.03, 0, [0, -1, 0]]]) quad(pt(A, o0, ta + y0), pt(B, o0, tb + y0), pt(B, o1, tb + y1), pt(A, o1, ta + y1), n, KIND.coping, seed, [[o0 + y0, A.s], [o0 + y0, B.s], [o1 + y1, B.s], [o1 + y1, A.s]])
				}
				for (const [q, e] of [[i, -1], [j, 1]]) { const f = F[q], t = top(q) + 0.08, g = Math.min(out(q), level[q]) - 0.5, [a, b] = [edge(f, -0.0), edge(f, CHEEK)]; quad([a[0], t, a[1]], [b[0], t, b[1]], [b[0], g, b[1]], [a[0], g, a[1]], [f.t[0] * e, 0, f.t[1] * e], KIND.wall, seed, [[0, t], [CHEEK, t], [CHEEK, g], [0, g]]) }
				for (let q = i; q < j; q = Math.min(j, q + 4)) { const e = Math.min(j, q + 4); let t = -Infinity, g = Infinity; for (let m = q; m <= e; m++) { t = Math.max(t, top(m)); g = Math.min(g, out(m), level[m]) } solids.push({ P: [edge(F[q], 0), edge(F[e], 0), edge(F[e], CHEEK), edge(F[q], CHEEK)], bottom: g - 1, top: t + 0.08 + (rail ? 0.6 : 0) }) }
				if (rail) { // posts some three metres apart, a railing between them
					const n = Math.max(1, Math.round(Ls / 3.2)), at2 = Array.from({ length: n + 1 }, (_, m) => Math.round(i + (j - i) * m / n)), mid = (q, y) => { const e = edge(F[q], CHEEK / 2); return [e[0], y, e[1]] }
					for (const q of at2) { const e = edge(F[q], CHEEK / 2); post(...e, F[q].t, top(q) - 0.05, top(q) + 0.8, 0.3, seed) }
					for (let m = 1; m < at2.length; m++) { const a = at2[m - 1], b = at2[m], len = F[b].s - F[a].s
						for (let q = a; q < b; q++) for (const [u, w] of [[0.17, 0.025], [0.7, 0.04]]) bar(mid(q, top(q) + u), mid(q + 1, top(q + 1) + u), w, 0.025, KIND.iron, seed)
						const bars = Math.round(len / 0.13); for (let c = 1; c < bars; c++) { const u = a + (b - a) * c / bars, q = Math.min(b - 1, Math.floor(u)), t = u - q, A = mid(q, top(q)), B = mid(q + 1, top(q + 1)), v = [0, 1, 2].map(x => A[x] + (B[x] - A[x]) * t); bar([v[0], v[1] + 0.17, v[2]], [v[0], v[1] + 0.69, v[2]], 0.016, 0.016, KIND.iron, seed) } }
				}
				i = j
			}
			function f2(i) { return F[i].open[k] || F[i + 1].open[k] }
			function skirt(q) { const a = edge(F[q], 0), b = edge(F[q + 1], 0), y = Math.min(level[q], level[q + 1]), g = Math.min(ground(...a), ground(...b)) - 0.4; quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], g, b[1]], [a[0], g, a[1]], [F[q].n[0] * sg, 0, F[q].n[1] * sg], KIND.riser, 0.5, [[F[q].s, 0], [F[q + 1].s, 0], [F[q + 1].s, g - y], [F[q].s, g - y]]) }
		}
		// --- a handrail on the wall beside the longer groups
		for (const [m, p] of parts.entries()) {
			if (p.n || p.g < 4 || lot(id * 7 + m) < 0.45) continue
			const k = [0, 1].find(k => { const lo = Math.min(p.a, p.b) - 0.4, hi = lo + 0.8 + p.g * RUN; return F.every(f => f.s < lo - RUN * p.g || f.s > hi + RUN * p.g || !f.open[k] && f.w[k] > 0.9) }); if (k === undefined) continue
			const s0 = p.dir > 0 ? p.a : p.b, sg = k ? -1 : 1, y0 = p.from + 0.9, pt = (d, y) => { const f = at(s0 + p.dir * d), v = P(f, sg * (f.w[k] - 0.15), y); return v }, L = (p.g - 1) * RUN, y1 = y0 + p.g * p.rise, lo = pt(-0.3, y0), a = pt(0, y0 + 0.02), b = pt(L, y1), hi = pt(L + 0.35, y1)
			if (F[0].s > s0 - 0.5 || F[N].s < s0 + 0.5) continue
			bar(lo, a, 0.04, 0.04, KIND.iron, 0.5, true); bar(a, b, 0.04, 0.04, KIND.iron, 0.5, true); bar(b, hi, 0.04, 0.04, KIND.iron, 0.5, true)
			for (const [d, y] of [[-0.28, y0], [L / 2, (y0 + y1) / 2], [L + 0.33, y1]]) { const v = pt(d, y); bar([v[0], y - 0.9 - p.rise, v[2]], v, 0.032, 0.032, KIND.iron, 0.5) }
		}
		flights.push({ length: F[N].s, steps: parts.length, landings: parts.filter(p => p.kind === KIND.landing).length, open, railed, parts: parts.map(({ a, b, y, from, dir, kind, rise }) => ({ a, b, y, from, dir, kind, rise })), frames: F })
	})
	const B = floors.reduce((b, f) => [Math.min(b[0], f.x0), Math.min(b[1], f.z0), Math.max(b[2], f.x1), Math.max(b[3], f.z1)], [Infinity, Infinity, -Infinity, -Infinity])
	const on = (x, z) => { if (!(x > B[0] && x < B[2] && z > B[1] && z < B[3])) return null; let y = null; for (const f of floors) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && (y === null || f.y > y) && within(x, z, f.P)) y = f.y; return y }
	// near(x, z, r): on a stair or within r of it, so nothing is put there
	const beside = (x, z, r = 0) => x > B[0] - r && x < B[2] + r && z > B[1] - r && z < B[3] + r && floors.some(f => x > f.x0 - r && x < f.x1 + r && z > f.z0 - r && z < f.z1 + r && (within(x, z, f.P) || f.P.some((p, i) => dist(x, z, p, f.P[(i + 1) % 4]) < r)))
	return { pos, nor, aux, idx, solids, flights, at: on, near: beside }
}
// the lanes and streets by them, out of data/roads.json. pt: to the scene's metres; hwOf(road): half a carriageway with its parked cars
export function stairWays(doc, steps, pt, hwOf) {
	const S = steps.flat().map(pt), close = l => l.p.map(pt), by = P => S.some(s => toLine(...s, P) < 12), key = l => l.map(p => p.join()).sort().join(' '), own = new Set(steps.map(key))
	return { roads: doc.roads.map(r => ({ p: close(r), half: hwOf(r) + 0.7 })).filter(r => by(r.p)), lanes: [...doc.minor || [], ...doc.paths || []].filter(l => !own.has(key(l.p))).map(close).filter(by) }
}
