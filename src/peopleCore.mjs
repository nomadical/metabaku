// The people's skeleton and how it moves (no three.js): reads a .person file (scripts/people/pack.py) and works out
// its clips, a list of moments with one 3x4 matrix a bone. Walking follows measured human gait: the angles of hip,
// knee and ankle through one step cycle, the lowest foot on the ground, the pelvis turning, tipping and rising with
// it, arms against the legs. The distance one cycle covers is read off the moving foot, so no one skates.
export const LEVELS = 3
// what a point has, in the file's order: how kept, numbers a point, whether as it is or as changes (squeeze.mjs)
export const PARTS = { position: [Uint16Array, 4], uv: [Uint16Array, 2], normal: [Int8Array, 4], bone: [Uint8Array, 4, true], weight: [Uint8Array, 4, true], color: [Uint8Array, 4] }
// a file of scripts/people/squeeze.mjs -> its head and its levels of detail, each { position: { array, size }, ..., index }
export function parsePerson(buf) {
	const u8 = new Uint8Array(buf), len = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + len)))
	let o = 4 + len
	const levels = head.levels.map(([n, m]) => {
		const l = {}
		for (const [k, [T, size, plain]] of Object.entries(PARTS)) {
			const a = new T(n * size); l[k] = { array: a, size }
			if (plain) { a.set(u8.subarray(o, o += n * size)); continue }
			for (let c = 0; c < size; c++) {
				let v = 0
				if (T === Uint16Array) { for (let i = 0; i < n; i++) { const z = u8[o + i] | u8[o + n + i] << 8; a[i * size + c] = v += z >> 1 ^ -(z & 1) } o += 2 * n }
				else { for (let i = 0; i < n; i++) a[i * size + c] = v += u8[o + i]; o += n }
			}
		}
		const index = new Uint16Array(m); let next = 0
		for (let i = 0; i < m; i++) { const back = u8[o + i] | u8[o + m + i] << 8; index[i] = back ? next - back : next++ }
		o += 2 * m; l.index = { array: index, size: 1 }
		return l
	})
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
// on a chair: the hips over the seat, the feet flat on the floor, however long the legs are
export const SEAT = 0.48
const legs = (up, T = {}) => { for (const [s, k] of [['l', 1], ['r', -1]]) { T['thigh.' + s] = [4 - up, 0, 5 * k]; T['shin.' + s] = [up + 8, 0, -4 * k]; T['foot.' + s] = [-8, 5 * k, 0] } T.hips = [-4, 0, 0]; return T }
const sits = new WeakMap()
function seated(person) { // how far the thighs come up for that, in degrees
	if (sits.has(person)) return sits.get(person)
	const i = person.bones.indexOf('thigh.l')
	let a = 40, b = 105
	for (let k = 0; k < 16; k++) { const m = (a + b) / 2; if (apply(pose(person, legs(m))[i], person.joints[i])[1] > SEAT + 0.085) a = m; else b = m }
	sits.set(person, a); return a
}
function sit(t, person) { // forearms on the table's edge; now and then a hand makes the point
	const a = Math.max(0, Math.tanh(4 * S(t, 1, 0.1) - 1)), beat = S(t, 7), T = { ...legs(seated(person)), spine: [5 + 0.4 * S(t, 4), 1.5 * S(t), 0], chest: [6 + 0.8 * S(t, 4, 0.1), 2 * S(t, 1, 0.3), 0], neck: [1, 4 * S(t, 2, 0.2), 0], head: [2 + 3 * S(t, 6) * a, 8 * S(t, 2, 0.1), 2 * S(t, 1, 0.4)] }
	for (const [s, k] of [['l', 1], ['r', -1]]) { T['arm.' + s] = [-24, 0, 6 * k]; T['fore.' + s] = [-70 + S(t, 3, 0.2 * k), -26 * k, 0]; T['hand.' + s] = [6, 0, 0] }
	T['arm.r'][0] -= 6 * a; T['fore.r'] = [-70 - 26 * a - 8 * a * beat, 26 - 10 * a, 0]
	return T
}
function eat(t, person) { // the right hand from the tray to the mouth and back, twice a round; looking down at it between
	const T = sit(0.6, person), up = Math.max(0, Math.min(1, 1.6 * S(t, 2) + 0.1)), a = up * up * (3 - 2 * up), chew = S(t, 14) * (1 - a)
	T['arm.r'] = [-24 - 26 * a, 0, -6 + 2 * a]; T['fore.r'] = [-70 - 58 * a, 26 + 8 * a, 0]; T['hand.r'] = [6 - 14 * a, 0, 0]
	T.chest = [7 + 3 * a, 0, 0]; T.neck = [8 - 4 * a, 0, 0]; T.head = [13 - 7 * a + 0.8 * chew, 5 * S(t), 0]
	return T
}
function browse(t) { // at a rack: one hand along the clothes, the other lifting one out to look at
	const T = idle(t), a = 0.5 + 0.5 * Math.tanh(3 * S(t)), b = 0.5 + 0.5 * Math.tanh(3 * S(t, 1, 0.4))
	T['arm.r'] = [-(14 + 34 * a), 0, -6 * a + 5 * a * S(t, 3)]; T['fore.r'] = [-(20 + 34 * a), 10 * S(t, 3) * a, 0]
	T['arm.l'] = [-(8 + 22 * b), 0, 3 * b]; T['fore.l'] = [-(14 + 50 * b + 5 * S(t, 4) * b), -10 * b, 0]
	T.spine = [3, 5 * S(t, 1, 0.1), 0]; T.neck = [8, 6 * S(t, 2, 0.1), 0]; T.head = [12 + 3 * S(t, 2), 9 * S(t, 1, 0.2), 0]
	return T
}
function work(t) { // behind a counter: both hands busy on it, a look up at whoever is there
	const T = idle(t), up = Math.max(0, S(t, 1, 0.3) * 3 - 1.6)
	for (const [s, k, o] of [['l', 1, 0], ['r', -1, 0.37]]) { T['arm.' + s] = [-20 - 5 * S(t, 5, o), 0, 3 * k]; T['fore.' + s] = [-56 + 7 * S(t, 7, o), -(14 + 10 * S(t, 3, o)) * k, 0]; T['hand.' + s] = [8, 0, 0] }
	T.spine = [4, 3 * S(t, 2), 0]; T.neck = [9 - 7 * up, 0, 0]; T.head = [15 - 13 * up, 6 * S(t, 1, 0.1), 0]
	return T
}
export const CLIPS = { walk: [32, null], idle: [64, 9], talk: [96, 8], phone: [64, 10], sit: [96, 14], eat: [96, 13], browse: [64, 9], work: [96, 9] } // moments, seconds a round (walking: by the distance)
// -> { walk: { n, data }, ..., stride: metres one walking cycle covers, at the size the person was made }
export function clips(person, soft = 1) {
	const out = {}, nb = person.bones.length
	for (const [name, [n]] of Object.entries(CLIPS)) Object.defineProperty(out, name, { enumerable: true, configurable: true, get() { // worked out when first asked for
		const data = new Float32Array(n * nb * 12), F = { walk: t => walk(t, soft), idle, talk, phone, sit: t => sit(t, person), eat: t => eat(t, person), browse, work }[name]
		for (let i = 0; i < n; i++) pose(person, F(i / n)).forEach((m, b) => data.set(m, (i * nb + b) * 12))
		if (name === 'walk') { // the body rides smoothly over what the soles do
			let y = Array.from({ length: n }, (_, i) => data[i * nb * 12 + 7])
			const was = y
			for (let k = 0; k < 8; k++) y = y.map((v, i) => (y[(i + n - 1) % n] + 2 * v + y[(i + 1) % n]) / 4)
			for (let i = 0; i < n; i++) for (let b = 0; b < nb; b++) data[(i * nb + b) * 12 + 7] += y[i] - was[i]
		}
		const clip = { n, data }; Object.defineProperty(out, name, { value: clip, enumerable: true }); return clip
	} })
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
