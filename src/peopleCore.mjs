// The people's skeleton and how it moves (no three.js): reads a .person file (scripts/people/pack.py) and works out
// its clips, a list of moments with one 3x4 matrix a bone. Walking follows measured human gait: the angles of hip,
// knee and ankle through one step cycle, the lowest foot on the ground, the pelvis turning, tipping and rising with
// it, arms against the legs. The distance one cycle covers is read off the moving foot, so no one skates.
export const LEVELS = 3
const TYPES = { position: [Uint16Array, 4], uv: [Uint16Array, 2], normal: [Int8Array, 4], bone: [Uint8Array, 4], weight: [Uint8Array, 4], color: [Uint8Array, 4], index: [Uint16Array, 1] }
export function parsePerson(buf) {
	const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n
	const levels = head.levels.map(l => Object.fromEntries(Object.entries(l.at).map(([k, [o, c]]) => [k, { array: new TYPES[k][0](buf, at + o, c), size: TYPES[k][1] }])))
	return { ...head, levels }
}

// degrees at every tenth of the cycle, from this foot's heel strike; forward and bent are positive
const HIP = [28, 25, 17, 7, -3, -10, -4, 13, 26, 31], KNEE = [4, 15, 15, 8, 5, 10, 36, 61, 52, 18], ANKLE = [1, -5, 3, 7, 10, 4, -16, -7, 1, 2], TOES = [8, 0, 0, 0, 6, 24, 20, 4, 4, 8]
export function curve(P, t) { // smooth and closed (Catmull-Rom)
	const n = P.length, x = ((t % 1) + 1) % 1 * n, i = Math.floor(x), f = x - i, [a, b, c, d] = [P[(i + n - 1) % n], P[i % n], P[(i + 1) % n], P[(i + 2) % n]]
	return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
}
// ---------- 3x4 matrices, rows one after the other ----------
const mul = (a, b) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); return o }
const RAD = Math.PI / 180
function about(p, [x = 0, y = 0, z = 0]) { // turned by degrees about x, then z, then y, about the point p
	const [cx, sx, cy, sy, cz, sz] = [x, y, z].flatMap(a => [Math.cos(a * RAD), Math.sin(a * RAD)])
	const X = [1, 0, 0, 0, 0, cx, -sx, 0, 0, sx, cx, 0], Y = [cy, 0, sy, 0, 0, 1, 0, 0, -sy, 0, cy, 0], Z = [cz, -sz, 0, 0, sz, cz, 0, 0, 0, 0, 1, 0]
	const R = mul(Y, mul(Z, X))
	for (let r = 0; r < 3; r++) R[r * 4 + 3] = p[r] - R[r * 4] * p[0] - R[r * 4 + 1] * p[1] - R[r * 4 + 2] * p[2]
	return R
}
export const apply = (m, p) => [0, 1, 2].map(r => m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3])
// turns: { bone: [x, y, z] degrees } -> one matrix a bone; the lowest of heels and toes put on the ground
export function pose(person, turns, shift = [0, 0, 0]) {
	turns = { 'fing.l': [0, 0, -16], 'fing.r': [0, 0, 16], 'tips.l': [0, 0, -30], 'tips.r': [0, 0, 30], ...turns } // hands half closed
	const { bones, parent, joints } = person, M = []
	bones.forEach((b, i) => { const m = about(joints[i], turns[b] ?? []); M.push(parent[i] < 0 ? m : mul(M[parent[i]], m)) })
	const at = b => bones.indexOf(b)
	let low = Infinity
	for (const s of 'lr') { const f = joints[at('foot.' + s)], t = joints[at('toes.' + s)]; low = Math.min(low, apply(M[at('foot.' + s)], [f[0], 0, f[2] - 0.05])[1], apply(M[at('foot.' + s)], [t[0], 0, t[2] - 0.015])[1], apply(M[at('toes.' + s)], [t[0], 0, t[2] + 0.06])[1]) }
	for (const m of M) { m[3] += shift[0]; m[7] += shift[1] - low; m[11] += shift[2] }
	return M
}
function walk(t, soft) { // soft: shorter steps, in a skirt
	const T = {}, w = Math.cos(2 * Math.PI * t)
	for (const [s, o, k] of [['l', 0, 1], ['r', 0.5, -1]]) {
		const p = t + o, h = curve(HIP, p) * soft, kn = curve(KNEE, p) * (0.35 + 0.65 * soft), a = Math.cos(2 * Math.PI * p)
		T['thigh.' + s] = [-h, 0, 0]; T['shin.' + s] = [kn, 0, 0]; T['foot.' + s] = [-curve(ANKLE, p), 3 * k, 0]; T['toes.' + s] = [-curve(TOES, p), 0, 0]
		T['arm.' + s] = [4 + 19 * a * soft, 0, 0]; T['fore.' + s] = [-(9 - 11 * a * soft), 0, 0]; T['hand.' + s] = [-4 * a, 0, 0]
	}
	T.hips = [2, -5 * w * soft, 2.4 * Math.sin(2 * Math.PI * t)]; T.spine = [0, 4 * w * soft, -1.6 * Math.sin(2 * Math.PI * t)]; T.chest = [1.5, 6 * w * soft, -0.8 * Math.sin(2 * Math.PI * t)]; T.neck = [-1.5, -2.5 * w * soft, 0]; T.head = [-1, -2.5 * w * soft, 0]
	return T
}
const S = (t, k = 1, o = 0) => Math.sin(2 * Math.PI * (t * k + o))
function idle(t) { // the weight on one leg, slowly over to the other; breathing
	const w = S(t), g = Math.tanh(2.2 * w), T = { hips: [0, 3 * g, 3 * g], spine: [0.4 * S(t, 3), -1.5 * g, -2.4 * g], chest: [0.8 * S(t, 3, 0.1), -1 * g, -1.2 * g], neck: [2, 4 * S(t, 1, 0.2), 0], head: [3 + 2 * S(t, 2, 0.4), 12 * Math.tanh(2 * S(t, 1, 0.62)), 1.5 * g] }
	for (const [s, k] of [['l', 1], ['r', -1]]) { const bent = Math.max(0, k * g); T['thigh.' + s] = [-9 * bent, 0, -3 * g]; T['shin.' + s] = [17 * bent, 0, 0]; T['foot.' + s] = [-8 * bent, 6 * k, 0]; T['arm.' + s] = [2 + S(t, 3, 0.2 * k), 0, 0.8 * S(t, 3)]; T['fore.' + s] = [-6 - 2 * S(t, 1, 0.3 * k), 0, 0] }
	return T
}
function talk(t) { // one hand, then both, make the point; nodding
	const T = idle(t), a = 0.5 + 0.5 * Math.tanh(3 * S(t, 1, 0.05)), b = 0.5 + 0.5 * Math.tanh(3 * S(t, 1, 0.45)) * 0.8, beat = S(t, 5), beat2 = S(t, 4, 0.3)
	T['arm.r'] = [-(6 + 16 * a + 4 * a * beat), 0, -5 * a]; T['fore.r'] = [-(8 + 74 * a + 9 * a * beat), 16 * a + 9 * a * beat2, 0]; T['hand.r'] = [-10 * a * beat, 0, 0]
	T['arm.l'] = [-(4 + 13 * b + 3 * b * beat2), 0, 4 * b]; T['fore.l'] = [-(8 + 62 * b + 8 * b * beat2), -14 * b - 7 * b * beat, 0]; T['hand.l'] = [-8 * b * beat2, 0, 0]
	T.head = [3 + 3.5 * S(t, 4) * a, 6 * S(t, 2, 0.1), 2 * S(t, 1, 0.3)]; T.neck = [2, 3 * S(t, 2, 0.1), 0]
	return T
}
function phone(t) { // looking at the phone in the right hand, the thumb going; now and then a glance up
	const T = idle(t), up = Math.max(0, S(t, 1, 0.1) * 3 - 2)
	T['arm.r'] = [-24 + 0.6 * S(t, 4), 0, 5]; T['fore.r'] = [-82 + 1.2 * S(t, 3), 14, 0]; T['hand.r'] = [6, 0, 0]
	T.neck = [10 - 8 * up, 0, 0]; T.head = [16 - 15 * up, -5 + 20 * up, 0]
	return T
}
export const CLIPS = { walk: [32, null], idle: [64, 9], talk: [96, 8], phone: [64, 10] } // moments, seconds a round (walking: by the distance)
// -> { walk: { n, data }, ..., stride: metres one walking cycle covers, at the size the person was made }
export function clips(person, soft = 1) {
	const out = {}, nb = person.bones.length
	for (const [name, [n]] of Object.entries(CLIPS)) {
		const data = new Float32Array(n * nb * 12), F = { walk: t => walk(t, soft), idle, talk, phone }[name]
		for (let i = 0; i < n; i++) pose(person, F(i / n)).forEach((m, b) => data.set(m, (i * nb + b) * 12))
		if (name === 'walk') { // the body rides smoothly over what the soles do
			let y = Array.from({ length: n }, (_, i) => data[i * nb * 12 + 7])
			const was = y
			for (let k = 0; k < 8; k++) y = y.map((v, i) => (y[(i + n - 1) % n] + 2 * v + y[(i + 1) % n]) / 4)
			for (let i = 0; i < n; i++) for (let b = 0; b < nb; b++) data[(i * nb + b) * 12 + 7] += y[i] - was[i]
		}
		out[name] = { n, data }
	}
	// how far back the standing foot travels, over the half cycle it stands
	const f = person.bones.indexOf('foot.l'), at = t => apply(pose(person, walk(t, soft))[f], person.joints[f])[2]
	out.stride = (at(0.08) - at(0.42)) / 0.34
	return out
}
// the matrices at time t (0..1, any whole number added) of a clip, mixed by k into what out holds already
export function sample(clip, t, nb, out, o, k = 1) {
	const x = ((t % 1) + 1) % 1 * clip.n, i = Math.floor(x) % clip.n, f = x - Math.floor(x), a = i * nb * 12, b = (i + 1) % clip.n * nb * 12, D = clip.data, n = nb * 12
	if (k >= 1) for (let j = 0; j < n; j++) out[o + j] = D[a + j] + (D[b + j] - D[a + j]) * f
	else for (let j = 0; j < n; j++) { const v = D[a + j] + (D[b + j] - D[a + j]) * f; out[o + j] += (v - out[o + j]) * k }
}
