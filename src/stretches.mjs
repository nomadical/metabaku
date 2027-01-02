// Every stretch of street, lane and path of the city for the pavements' worker (kerbsCore.mjs, yardsCore.mjs), kept as plain
// numbers: as objects, a quarter of a million of them, they took some 200 MB for as long as the game ran. Only those of the
// square being made are objects, and the same stretch is the same object in all its lists until the next square's forget().
// No three.js.
class Column { // a list of numbers that grows
	constructor(Type) { this.a = new Type(1024); this.n = 0 }
	push(v) { if (this.n === this.a.length) { const b = new this.a.constructor(this.n * 2); b.set(this.a); this.a = b } this.a[this.n++] = v }
	fit() { this.a = this.a.slice(0, this.n) }
}
const AT = 6, SIDE = 4, FIRST = 1, LAST = 2, PFIRST = 4, PLAST = 8, NARROW = 16

export class Stretches {
	constructor() { this.ways = []; this.num = new Column(Float64Array); this.side = new Column(Float64Array); this.way = new Column(Int32Array); this.left = new Column(Int32Array); this.flag = new Column(Uint8Array); this.out = new Map() }
	get length() { return this.way.n }
	// way: what is the same all along it, one object for all its stretches: { r (half width), sw (its pavement's), y, k, kind, id, lanes, n, up, park, stair }
	// s: { ax, az, ux, uz, l, u, first, last, pfirst, plast, narrow } and, only where the left side differs from the right, { l0, l1, p0, p1 }. -> its number
	add(way, s) {
		if (this.ways[this.ways.length - 1] !== way) this.ways.push(way)
		for (const v of [s.ax, s.az, s.ux, s.uz, s.l, s.u]) this.num.push(v)
		if (s.l0 === undefined) this.left.push(-1); else { this.left.push(this.side.n / SIDE); for (const v of [s.l0, s.l1, s.p0, s.p1]) this.side.push(v) }
		this.flag.push((s.first ? FIRST : 0) | (s.last ? LAST : 0) | (s.pfirst ? PFIRST : 0) | (s.plast ? PLAST : 0) | (s.narrow ? NARROW : 0))
		this.way.push(this.ways.length - 1); return this.way.n - 1
	}
	make(i) {
		const w = this.ways[this.way.a[i]], a = this.num.a, n = i * AT, f = this.flag.a[i], e = this.left.a[i] * SIDE, q = this.side.a, own = e >= 0
		return { ax: a[n], az: a[n + 1], ux: a[n + 2], uz: a[n + 3], l: a[n + 4], u: a[n + 5], r: w.r, l0: own ? q[e] : w.r, l1: own ? q[e + 1] : w.r, p0: own ? q[e + 2] : w.sw, p1: own ? q[e + 3] : w.sw,
			sw: w.sw, y: w.y, k: w.k, kind: w.kind, id: w.id, lanes: w.lanes, n: !!w.n, up: !!w.up, park: !!w.park, stair: !!w.stair, first: !!(f & FIRST), last: !!(f & LAST), pfirst: !!(f & PFIRST), plast: !!(f & PLAST), narrow: !!(f & NARROW) }
	}
	get(i) { let g = this.out.get(i); if (!g) this.out.set(i, g = this.make(i)); return g }
	forget() { this.out.clear() }
	fit() { for (const c of [this.num, this.side, this.way, this.left, this.flag]) c.fit() }
}

// rings [[x, z], ...] kept the same way: the junctions' rounded corners
export class Rings {
	constructor() { this.num = new Column(Float64Array); this.from = new Column(Uint32Array); this.from.push(0); this.out = new Map() }
	add(P) { for (const [x, z] of P) { this.num.push(x); this.num.push(z) } this.from.push(this.num.n / 2); return this.from.n - 2 }
	get(i) { let P = this.out.get(i); if (!P) { P = []; for (let q = this.from.a[i]; q < this.from.a[i + 1]; q++) P.push([this.num.a[q * 2], this.num.a[q * 2 + 1]]); this.out.set(i, P) } return P }
	forget() { this.out.clear() }
	fit() { this.num.fit(); this.from.fit() }
}

// which of them (all: Stretches or Rings) are in which square of the city, in the order they were put: lists laid end to end
export class NumberSquares {
	constructor(all, size) { this.all = all; this.size = size; this.key = new Column(Float64Array); this.val = new Column(Int32Array); this.keys = this.from = null }
	put([x0, z0, x1, z1], pad, v) { const S = this.size; for (let i = Math.floor((x0 - pad) / S); i <= Math.floor((x1 + pad) / S); i++) for (let j = Math.floor((z0 - pad) / S); j <= Math.floor((z1 + pad) / S); j++) { this.key.push(i * 65536 + j); this.val.push(v) } }
	// all are in: to be called once, before at() and has()
	fit() {
		const K = this.key.a, n = this.key.n, count = new Map(); for (let q = 0; q < n; q++) count.set(K[q], (count.get(K[q]) || 0) + 1)
		this.keys = Float64Array.from(count.keys()).sort(); this.from = new Uint32Array(this.keys.length + 1); const next = new Map()
		this.keys.forEach((k, q) => { next.set(k, this.from[q]); this.from[q + 1] = this.from[q] + count.get(k) })
		const V = new Int32Array(n); for (let q = 0; q < n; q++) { const k = K[q], at = next.get(k); V[at] = this.val.a[q]; next.set(k, at + 1) }
		this.val = V; this.key = null
	}
	find(i, j) { const k = i * 65536 + j, K = this.keys; let a = 0, b = K.length - 1; while (a <= b) { const m = (a + b) >> 1; if (K[m] === k) return m; if (K[m] < k) a = m + 1; else b = m - 1 } return -1 }
	has(i, j) { return this.find(i, j) >= 0 }
	at(i, j) { const q = this.find(i, j), L = []; if (q >= 0) for (let e = this.from[q]; e < this.from[q + 1]; e++) L.push(this.all.get(this.val[e])); return L }
}
