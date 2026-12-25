// Smaller files for the wire (scripts/pack_data.mjs writes them from the data/*.json the scripts keep using):
// - data/<name>.pack.bin: the same document with its lists of [lon, lat] points taken out and kept as whole
//   numbers of a byte or two each (unpackBin below), about half of the JSON gzipped; the tree register's table goes
//   in one column by column, without the inventory numbers (data/tree_inventory.ids.json, which the page fetches
//   when a tree's card is first opened);
// - data/buildings_gba.bin: the satellite-traced houses as numbers of a byte or two each;
// - data/terrain.bin: the ground's heights, each as what it differs by from its neighbours' plane.
// All decode to exactly the documents they were made from. No three.js: the house worker imports it too.

export function unpackJSON(v) {
	if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = unpackJSON(v[i]); return v }
	if (!v || typeof v !== 'object') return v
	if (v.$d) {
		const d = v.$d, out = new Array(d.length / 2), Q = v.$q === 7 ? 1e7 : 1e6
		let x = 0, y = 0
		for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; out[i / 2] = [x / Q, y / Q] }
		return out
	}
	if (v.$rows) return unpackRows(v.$rows)
	if (v.$packed) return unpackJSON(v.data)
	for (const k in v) v[k] = unpackJSON(v[k])
	return v
}

// a table kept column by column -> its rows. A column is null (left out: null in every row), a plain list, { $i: [...] }
// (each value as the change from the one before) or { $v: [...] }; with $k, the numbers are divided by it
function unpackRows(cols) {
	const list = c => (Array.isArray(c) ? c : c.$i || c.$v), first = cols.find(c => c)
	const rows = Array.from({ length: first ? list(first).length : 0 }, () => new Array(cols.length).fill(null))
	cols.forEach((c, j) => {
		if (!c) return
		const k = c.$k || 1, a = list(c)
		let sum = 0
		for (let i = 0; i < a.length; i++) rows[i][j] = c.$i ? (sum += a[i]) / k : a[i] === null ? null : a[i] / k
	})
	return rows
}

// the packed variant of a JSON file if there is one, else the file itself; null if neither loads
export function fetchJSON(url) {
	const packed = url.replace(/\.json(\?|$)/, '.pack.bin$1')
	const plain = () => fetch(url).then(r => (r.ok ? r.json() : null)).catch(() => null)
	if (packed === url) return plain()
	return fetch(packed).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then(b => (b && unpackBin(b)) || plain())
}

// data/<name>.pack.bin -> the document. Layout (little-endian): 'PKB1', then u32: the bytes of the JSON, the number
// of point lists, the bytes of their lengths, of their x and of their y; then those five parts. The JSON is the
// document with '$' where a list of points stood ('$7': in ten-millionths of a degree, as OSM's own, not millionths),
// in the order the lists come in. The numbers are whole ones as readInts reads them: a list's length; its x, then
// its y: the first point as the change from the first point of the list before, the others from the point before.
export function unpackBin(buf) {
	const v = new DataView(buf), u8 = new Uint8Array(buf)
	if (buf.byteLength < 24 || v.getUint32(0, true) !== 0x31424b50) return null // 'PKB1'
	const jsonLen = v.getUint32(4, true), lists = v.getUint32(8, true), lenLen = v.getUint32(12, true), xLen = v.getUint32(16, true)
	const doc = JSON.parse(new TextDecoder().decode(u8.subarray(24, 24 + jsonLen)))
	const N = readInts(u8, 24 + jsonLen, lists)
	let total = 0
	for (let i = 0; i < lists; i++) total += N[i]
	const X = readInts(u8, 24 + jsonLen + lenLen, total), Y = readInts(u8, 24 + jsonLen + lenLen + xLen, total)
	let list = 0, p = 0, fx = 0, fy = 0
	const fill = t => {
		if (t === '$' || t === '$7') {
			const Q = t === '$' ? 1e6 : 1e7, n = N[list++], out = new Array(n)
			let x = fx, y = fy
			for (let k = 0; k < n; k++, p++) { x += X[p]; y += Y[p]; if (!k) { fx = x; fy = y } out[k] = [x / Q, y / Q] }
			return out
		}
		if (Array.isArray(t)) { for (let k = 0; k < t.length; k++) if (typeof t[k] !== 'number') t[k] = fill(t[k]); return t }
		if (t && typeof t === 'object') { for (const k in t) if (typeof t[k] !== 'number') t[k] = fill(t[k]) }
		return t
	}
	return unpackJSON(fill(doc))
}

// whole numbers, small ones in one byte: each as (v << 1) ^ (v >> 31), seven bits a byte, the low ones first
function readInts(u8, o, n) {
	const out = new Int32Array(n)
	for (let i = 0; i < n; i++) {
		let b = u8[o++], v = b & 127, sh = 7
		while (b > 127) { b = u8[o++]; v |= (b & 127) << sh; sh += 7 }
		out[i] = (v >>> 1) ^ -(v & 1)
	}
	return out
}

// data/buildings_gba.bin -> the document of data/buildings_gba.json: { center, q, buildings: [[h dm, x0, y0, dx, dy, ...], ...] }
// Layout (little-endian): 'GBA2', n u32, centre lon, lat f64, q f64, the byte lengths of the seven parts u32[7],
// then the parts. The first four are whole numbers as above, one a house: its height; its number of points; its
// first point's x, then y, as the change from the previous house's. Then the steps from point to point. Nearly
// three houses in four have four corners and opposite sides alike, so a four-cornered house has its first two
// steps (dx, dy, dx, dy) in part five and, in part six, what its third step differs by from the first one turned
// back (dx, dy: nearly always 0, 0). Part seven has all the steps of the other houses. Parts five and seven are
// int16 as (v << 1) ^ (v >> 15): all the low bytes, then all the high bytes.
export function gbaFromBin(buf) {
	const v = new DataView(buf), u8 = new Uint8Array(buf)
	if (buf.byteLength < 60 || v.getUint32(0, true) !== 0x32414247) return null // 'GBA2'
	const n = v.getUint32(4, true), center = [v.getFloat64(8, true), v.getFloat64(16, true)], q = v.getFloat64(24, true)
	const at = [60]
	for (let i = 0; i < 7; i++) at.push(at[i] + v.getUint32(32 + i * 4, true))
	const H = readInts(u8, at[0], n), C = readInts(u8, at[1], n), X = readInts(u8, at[2], n), Y = readInts(u8, at[3], n)
	let n4 = 0
	for (let i = 0; i < n; i++) if (C[i] === 4) n4++
	const R = readInts(u8, at[5], n4 * 2)
	const k4 = (at[5] - at[4]) / 2, k = (at[7] - at[6]) / 2 // steps' numbers in parts five and seven
	const s16 = (o, m, j) => { const z = u8[o + j] | (u8[o + m + j] << 8); return (z >>> 1) ^ -(z & 1) }
	const buildings = new Array(n)
	let x = 0, y = 0, j4 = 0, r = 0, j = 0
	for (let i = 0; i < n; i++) {
		x += X[i]; y += Y[i]
		const m = (C[i] - 1) * 2, a = new Array(3 + m)
		a[0] = H[i]; a[1] = x; a[2] = y
		if (C[i] === 4) {
			for (let t = 0; t < 4; t++) a[3 + t] = s16(at[4], k4, j4++)
			a[7] = R[r++] - a[3]; a[8] = R[r++] - a[4]
		} else for (let t = 0; t < m; t++) a[3 + t] = s16(at[6], k, j++)
		buildings[i] = a
	}
	return { center, q, buildings }
}

// data/terrain.bin -> the ground's heights, row by row from the north-west, in the unit of data/terrain.json:
// 'TER1', w u32, h u32, then one whole number a height as above: what it differs by from left + above - above left
// (0 for those outside the grid), which is what a plane through the three would give
export function terrainFromBin(buf) {
	const v = new DataView(buf)
	if (buf.byteLength < 12 || v.getUint32(0, true) !== 0x31524554) return null // 'TER1'
	const w = v.getUint32(4, true), h = v.getUint32(8, true), d = readInts(new Uint8Array(buf), 12, w * h), data = new Uint16Array(w * h)
	for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) data[i] = d[i] + (x ? data[i - 1] : 0) + (y ? data[i - w] : 0) - (x && y ? data[i - w - 1] : 0)
	return { w, h, data }
}

// the houses: the binary file if it loads, else the JSON
export function fetchGba(jsonUrl) {
	const bin = jsonUrl.replace(/\.json(\?|$)/, '.bin$1')
	return fetch(bin).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null)
		.then(b => (b && gbaFromBin(b)) || fetch(jsonUrl).then(r => (r.ok ? r.json() : null)).catch(() => null))
}
