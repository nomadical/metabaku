// A shape as it can be told from far off: corners that lie closer together than a pixel there become one, and the triangles
// that shrink to nothing go. The corner kept is that of the largest face, so that walls and boards stay
// where they are, behind the glass and lettering before them, and only what is small gives way; nothing opens up:
// what met before still meets. No three.js here: thinWorker.mjs makes it, farCells.mjs draws it, scripts/test_thin_shape.mjs checks it.

// pos: x, y, z of every corner; index: three corners a triangle, or none where they come in order; cell: [x, y, z] metres
// within which corners are one; both: seen from both sides, so that two faces pressed onto each other are one;
// loose(i): corner i is of something thin that stands free, a bar or a leaf: what of it would come out more than half as large again goes instead
// kin: a number for each corner; only those of one number become one, so that letters do not sink into the board behind them
// spare: a triangle that would shrink to nothing though it is larger than this, in square metres, stays as it was: the bars of
// a grille and the strokes of letters are narrow, but there are many
// -> { at: for each corner the one that stands for it, tris: the corners of the triangles left, three each, spared: those that stay }
export function thin(pos, index, cell, both = false, loose = null, kin = null, spare = Infinity) {
	const n = pos.length / 3, at = new Uint32Array(n), size = 1 << Math.ceil(Math.log2(n * 2 + 2)), slot = new Int32Array(size).fill(-1), C = new Int32Array(n * 3), best = new Int32Array(n), big = new Float32Array(n), m = index ? index.length : n
	for (let t = 0; t + 2 < m; t += 3) { const i = index ? index[t] : t, j = index ? index[t + 1] : t + 1, l = index ? index[t + 2] : t + 2, s = area(pos, i, j, l); if (s > big[i]) big[i] = s; if (s > big[j]) big[j] = s; if (s > big[l]) big[l] = s }
	for (let i = 0; i < n; i++) {
		const a = C[i * 3] = Math.floor(pos[i * 3] / cell[0]), b = C[i * 3 + 1] = Math.floor(pos[i * 3 + 1] / cell[1]), c = C[i * 3 + 2] = Math.floor(pos[i * 3 + 2] / cell[2])
		let h = mix(a, b, kin ? c ^ kin[i] : c) & (size - 1), j
		while ((j = slot[h]) >= 0 && (C[j * 3] !== a || C[j * 3 + 1] !== b || C[j * 3 + 2] !== c || kin && kin[j] !== kin[i])) h = (h + 1) & (size - 1)
		if (j < 0) { slot[h] = j = i; best[j] = i } else if (big[i] > 1.01 * big[best[j]]) best[j] = i
		at[i] = j
	}
	for (let i = 0; i < n; i++) at[i] = best[at[i]]
	const out = new Uint32Array(m), seen = new Int32Array(1 << Math.ceil(Math.log2(m / 3 * 2 + 2))).fill(-1), mask = seen.length - 1, spared = []; let k = 0
	for (let t = 0; t + 2 < m; t += 3) {
		const i = index ? index[t] : t, j = index ? index[t + 1] : t + 1, l = index ? index[t + 2] : t + 2
		let a = at[i], b = at[j], c = at[l]; if (a === b || b === c || a === c) { if (area(pos, i, j, l) > spare) spared.push(i, j, l); continue }
		if (loose && loose(i) && area(pos, a, b, c) > 1.5 * area(pos, i, j, l)) continue
		// the same triangle twice is one: turned to begin at its lowest corner, so that its two sides stay apart
		while (a > b || a > c) [a, b, c] = [b, c, a]
		if (both && b > c) [b, c] = [c, b]
		let h = mix(a, b, c) & mask, q
		while ((q = seen[h]) >= 0) { let x = at[out[q]], y = at[out[q + 1]], z = at[out[q + 2]]; while (x > y || x > z) [x, y, z] = [y, z, x]; if (both && y > z) [y, z] = [z, y]; if (x === a && y === b && z === c) break; h = (h + 1) & mask }
		if (q >= 0) continue
		seen[h] = k; out[k++] = i; out[k++] = j; out[k++] = l
	}
	return { at, tris: out.slice(0, k), spared }
}
const area = (p, a, b, c) => { a *= 3; b *= 3; c *= 3; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2]; return Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2 }
const mix = (a, b, c) => { let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return h ^ h >>> 13 }

// the triangles of a shape sorted into squares of `size` metres by where their middle lies: [corners, ...]
export function squares(pos, index, size) {
	const by = new Map(), m = index ? index.length : pos.length / 3
	for (let t = 0; t + 2 < m; t += 3) {
		const i = index ? index[t] : t, j = index ? index[t + 1] : t + 1, l = index ? index[t + 2] : t + 2, k = Math.floor((pos[i * 3] + pos[j * 3] + pos[l * 3]) / 3 / size) + ',' + Math.floor((pos[i * 3 + 2] + pos[j * 3 + 2] + pos[l * 3 + 2]) / 3 / size)
		let L = by.get(k); if (!L) by.set(k, L = []); L.push(i, j, l)
	}
	return [...by.values()]
}

// the corners `tris` names with all they carry, those alike in everything kept once. list: { name: [array, numbers a corner,
// normalised] }; at: which corner's place each takes, if not its own; places: what of the list is a place
// -> { list, index }
export function weld(list, tris, at = null, still = Infinity, places = ['position', 'aP']) { // still: from this corner on they keep their own place
	const parts = Object.entries(list).map(([name, [a, s, n]]) => ({ name, a, s, n, w: a.BYTES_PER_ELEMENT * s / 4, u: new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2), moved: at && places.includes(name) })), W = parts.reduce((n, p) => n + p.w, 0)
	const m = tris.length, row = new Uint32Array(W), rows = new Uint32Array(m * W), from = new Uint32Array(m), held = new Uint8Array(m), index = new Uint32Array(m), slot = new Int32Array(1 << Math.ceil(Math.log2(m * 2 + 2))).fill(-1), mask = slot.length - 1; let n = 0
	for (let i = 0; i < m; i++) {
		const v = tris[i]; let k = 0, h = 0, q
		for (const p of parts) { const o = (p.moved && i < still ? at[v] : v) * p.w; for (let j = 0; j < p.w; j++) { const x = row[k++] = p.u[o + j]; h = Math.imul(h ^ x, 0x01000193); h ^= h >>> 13 } }
		h = mix(h, k, 1) & mask
		while ((q = slot[h]) >= 0) { let e = 0; while (e < W && rows[q * W + e] === row[e]) e++; if (e === W) break; h = (h + 1) & mask }
		if (q < 0) { q = slot[h] = n; rows.set(row, n * W); held[n] = i >= still; from[n++] = v }
		index[i] = q
	}
	const out = {}
	for (const { name, a, s, n: norm, moved } of parts) { const A = new a.constructor(n * s); for (let i = 0; i < n; i++) { const v = (moved && !held[i] ? at[from[i]] : from[i]) * s; for (let j = 0; j < s; j++) A[i * s + j] = a[v + j] } out[name] = [A, s, norm] }
	return { list: out, index: n < 65536 ? Uint16Array.from(index) : index }
}

const sums = ([a, s]) => { const w = a.BYTES_PER_ELEMENT * s / 4, u = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2); return Int32Array.from({ length: a.length / s }, (_, i) => { let h = 0; for (let j = 0; j < w; j++) { h = Math.imul(h ^ u[i * w + j], 0x01000193); h ^= h >>> 13 } return h }) }

// what thinWorker.mjs is asked for. on: the places that count ('position', or along a front); size: into squares this wide, or
// whole; bars: what is made of METAL or LEAF (reliefKit.mjs' aK) stands free; apart: what corners must
// share to become one, a colour -> [{ near, away }], near only in squares
export function shapes({ list, index = null, on = 'position', cell, size = 0, both = false, bars = null, apart = null, spare }) {
	const pos = list[on][0], kin = apart && list[apart] && sums(list[apart]), K = bars && list.aK, loose = K && (i => bars.includes(K[0][i * K[1]]))
	return (size ? squares(list.position[0], index, size) : [index]).map(L => { const t = thin(pos, L, cell, both, loose, kin, spare); return { near: size ? weld(list, L) : null, away: weld(list, [...t.tris, ...t.spared], t.at, t.tris.length) } })
}
