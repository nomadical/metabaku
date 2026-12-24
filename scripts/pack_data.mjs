// Writes the wire versions of the big data files (src/packed.mjs reads them): data/<name>.pack.bin for
// the JSON documents full of coordinates, data/buildings_gba.bin for the satellite-traced houses, data/terrain.bin for the ground,
// data/tree_inventory.pack.bin + .ids.json for the tree register. Each is
// decoded again and compared with its source before it is written. Run after rebuilding any of them:
//   node scripts/pack_data.mjs          (write)
//   node scripts/pack_data.mjs --check  (exit 1 if a packed file no longer matches its source)
import fs from 'fs'
import zlib from 'zlib'
import { unpackBin, gbaFromBin, terrainFromBin } from '../src/packed.mjs'

const JSONS = ['roads', 'buildings', 'green', 'water', 'park_detail', 'bus_routes_osm', 'rail']
const check = process.argv.includes('--check')
let stale = 0

const isPts = a => Array.isArray(a) && a.length >= 2 && a.every(p => Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number' && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90)
function enc(v) {
	if (isPts(v)) {
		for (const [q, Q] of [[6, 1e6], [7, 1e7]]) {
			const o = []
			let px = 0, py = 0, ok = true
			for (const [x, y] of v) {
				const X = Math.round(x * Q), Y = Math.round(y * Q)
				if (X / Q !== x || Y / Q !== y) { ok = false; break }
				o.push(X - px, Y - py); px = X; py = Y
			}
			if (ok) return q === 6 ? { $d: o } : { $d: o, $q: 7 }
		}
		return v.map(enc) // finer than that: kept as it is
	}
	if (Array.isArray(v)) return v.map(enc)
	if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = enc(v[k]); return o }
	return v
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const ints = a => { const o = []; for (let v of a) { v = ((v << 1) ^ (v >> 31)) >>> 0; while (v > 127) { o.push((v & 127) | 128); v >>>= 7 } o.push(v) } return Buffer.from(o) }
const put = (out, bytes, from) => {
	if (check) { if (!fs.existsSync(out) || !fs.readFileSync(out).equals(bytes)) { console.log(`stale: ${out}`); stale++ } }
	else { fs.writeFileSync(out, bytes); console.log(`${out}: ${(fs.statSync(from).size / 1024) | 0} -> ${(bytes.length / 1024) | 0} KB (${(zlib.gzipSync(bytes).length / 1024) | 0} KB gzipped)`) }
}
const arrayBuffer = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length)

// a document whose point lists enc() has turned into { $d } -> the bytes of data/<name>.pack.bin (the layout: packed.mjs unpackBin)
function toBin(doc) {
	const N = [], X = [], Y = []
	let fx = 0, fy = 0
	const strip = v => {
		if (v === '$' || v === '$7') throw new Error("a '$' in the document: that is the mark of a point list")
		if (Array.isArray(v)) return v.map(strip)
		if (!v || typeof v !== 'object') return v
		if (v.$d) {
			const d = v.$d
			N.push(d.length / 2)
			X.push(d[0] - fx); Y.push(d[1] - fy); fx = d[0]; fy = d[1]
			for (let i = 2; i < d.length; i += 2) { X.push(d[i]); Y.push(d[i + 1]) }
			return v.$q === 7 ? '$7' : '$'
		}
		const o = {}
		for (const k in v) o[k] = strip(v[k])
		return o
	}
	const json = Buffer.from(JSON.stringify(strip(doc))), parts = [json, ints(N), ints(X), ints(Y)], head = Buffer.alloc(24)
	head.writeUInt32LE(0x31424b50, 0); head.writeUInt32LE(json.length, 4); head.writeUInt32LE(N.length, 8)
	head.writeUInt32LE(parts[1].length, 12); head.writeUInt32LE(parts[2].length, 16); head.writeUInt32LE(parts[3].length, 20)
	return Buffer.concat([head, ...parts])
}

for (const name of JSONS) {
	const src = `data/${name}.json`, out = `data/${name}.pack.bin`
	if (!fs.existsSync(src)) continue
	const doc = JSON.parse(fs.readFileSync(src, 'utf8')), bytes = toBin(enc(doc))
	if (!same(unpackBin(arrayBuffer(bytes)), doc)) throw new Error(`${name}: the packed file would not decode to its source`)
	put(out, bytes, src)
}

// the tree register: its table column by column (packed.mjs unpackRows), the inventory numbers in a file of their own
{
	const src = 'data/tree_inventory.json', out = 'data/tree_inventory.pack.bin', outIds = 'data/tree_inventory.ids.json'
	if (fs.existsSync(src)) {
		const doc = JSON.parse(fs.readFileSync(src, 'utf8')), T = doc.trees, W = T[0].length
		const cols = [null]
		for (let j = 1; j < W; j++) {
			const a = T.map(r => r[j])
			const scaled = k => { const o = a.map(v => (v === null ? null : Math.round(v * k))); return o.every((v, i) => (v === null ? a[i] === null : v / k === a[i])) ? o : null }
			if (a.every(v => v === null || Number.isInteger(v))) cols.push(a)
			else if (a.every(v => typeof v === 'number') && scaled(1e6)) { const o = scaled(1e6); cols.push({ $i: o.map((v, i) => v - (i ? o[i - 1] : 0)), $k: 1e6 }) } // lon, lat
			else if (scaled(100)) cols.push({ $v: scaled(100), $k: 100 })
			else cols.push(a)
		}
		const ids = Buffer.from(JSON.stringify(T.map(r => r[0]))), bytes = toBin({ ...doc, trees: { $rows: cols } })
		if (!same(unpackBin(arrayBuffer(bytes)).trees, T.map(r => [null, ...r.slice(1)])) || !same(JSON.parse(ids), T.map(r => r[0]))) throw new Error('tree_inventory: the packed files would not decode to their source')
		put(out, bytes, src); put(outIds, ids, src)
	}
}

// the houses (the layout: packed.mjs gbaFromBin)
{
	const src = 'data/buildings_gba.json', out = 'data/buildings_gba.bin'
	const doc = JSON.parse(fs.readFileSync(src, 'utf8')), B = doc.buildings, n = B.length
	const H = [], C = [], X = [], Y = [], S4 = [], R4 = [], S = []
	let px = 0, py = 0
	B.forEach((a, i) => {
		for (let t = 3; t < a.length; t++) if (a[t] < -32768 || a[t] > 32767) throw new Error(`house ${i}: a step too long`)
		H.push(a[0]); C.push((a.length - 1) / 2); X.push(a[1] - px); Y.push(a[2] - py); px = a[1]; py = a[2]
		if (a.length === 9) { S4.push(a[3], a[4], a[5], a[6]); R4.push(a[7] + a[3], a[8] + a[4]) }
		else for (let t = 3; t < a.length; t++) S.push(a[t])
	})
	const planes = a => { const b = Buffer.alloc(a.length * 2); a.forEach((v, i) => { const z = ((v << 1) ^ (v >> 15)) & 65535; b[i] = z & 255; b[a.length + i] = z >> 8 }); return b }
	const parts = [ints(H), ints(C), ints(X), ints(Y), planes(S4), ints(R4), planes(S)]
	const head = Buffer.alloc(60)
	head.writeUInt32LE(0x32414247, 0); head.writeUInt32LE(n, 4)
	head.writeDoubleLE(doc.center[0], 8); head.writeDoubleLE(doc.center[1], 16); head.writeDoubleLE(doc.q, 24)
	parts.forEach((p, i) => head.writeUInt32LE(p.length, 32 + i * 4))
	const bytes = Buffer.concat([head, ...parts])
	const back = gbaFromBin(arrayBuffer(bytes))
	if (!back || !same(back.buildings, B) || back.q !== doc.q || !same(back.center, doc.center)) throw new Error('buildings_gba: the binary would not decode to its source')
	put(out, bytes, src)
}

// the ground (the layout: packed.mjs terrainFromBin), from the picture scripts/build_terrain.mjs writes: 8-bit RGB
// rows without a filter, a height's high byte in red and its low byte in green
{
	const src = 'data/terrain.png', out = 'data/terrain.bin', png = fs.readFileSync(src)
	let p = 8, w = 0, h = 0
	const idat = []
	while (p < png.length) {
		const len = png.readUInt32BE(p), type = png.toString('ascii', p + 4, p + 8), data = png.subarray(p + 8, p + 8 + len)
		if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[9] !== 2 || data[12]) throw new Error('terrain.png: not 8-bit RGB') }
		if (type === 'IDAT') idat.push(data)
		p += 12 + len
	}
	const raw = zlib.inflateSync(Buffer.concat(idat)), row = w * 3 + 1, V = new Uint16Array(w * h), d = new Array(w * h)
	for (let y = 0, i = 0; y < h; y++) {
		if (raw[y * row]) throw new Error('terrain.png: a filtered row')
		for (let x = 0; x < w; x++, i++) {
			V[i] = raw[y * row + 1 + x * 3] * 256 + raw[y * row + 2 + x * 3]
			d[i] = V[i] - ((x ? V[i - 1] : 0) + (y ? V[i - w] : 0) - (x && y ? V[i - w - 1] : 0))
		}
	}
	const head = Buffer.alloc(12)
	head.writeUInt32LE(0x31524554, 0); head.writeUInt32LE(w, 4); head.writeUInt32LE(h, 8)
	const bytes = Buffer.concat([head, ints(d)])
	const back = terrainFromBin(arrayBuffer(bytes))
	if (!back || back.w !== w || back.h !== h || !Buffer.from(back.data.buffer).equals(Buffer.from(V.buffer))) throw new Error('terrain: the binary would not decode to its source')
	put(out, bytes, src)
}
if (check) { console.log(stale ? `${stale} stale` : 'all packed files match their sources'); process.exit(stale ? 1 : 0) }
