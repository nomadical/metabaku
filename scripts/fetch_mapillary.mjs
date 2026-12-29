#!/usr/bin/env node
// Where Mapillary has street photos on Absheron: position, direction and date of each, no pictures.
//   node --env-file=.env scripts/fetch_mapillary.mjs [out, default raw/mapillary/images.json] [west,south,east,north]
// Reads the coverage tiles with positions and directions as Mapillary corrected them (the phones' own compasses are often 20 degrees off;
// zoom 14, https://www.mapillary.com/developer/api-documentation; 50,000 a day allowed), kept in
// raw/mapillary/tiles_computed so that a second run asks for none again. Out: [[lon, lat, id, compass or null, pano 0/1, captured ms], ...]
import fs from 'node:fs'
const [out = 'raw/mapillary/images.json', box = '49.2,40.2,50.45,40.65'] = process.argv.slice(2), [w, s, e, n] = box.split(',').map(Number)
const token = process.env.MAPILLARY_ACCESS_TOKEN
if (!token) throw new Error('MAPILLARY_ACCESS_TOKEN is not set')
const Z = 14, N = 2 ** Z, tx = lon => (lon + 180) / 360 * N, ty = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N
const dir = 'raw/mapillary/tiles_computed'
fs.mkdirSync(dir, { recursive: true })

// just enough of the Mapbox vector tile format: fields of a protobuf message
function* fields(b) {
	let i = 0
	const varint = () => { let r = 0n, k = 0n, c; do { c = b[i++]; r |= BigInt(c & 127) << k; k += 7n } while (c & 128); return r }
	while (i < b.length) {
		const t = Number(varint()), f = t >> 3, y = t & 7
		if (y === 0) yield [f, varint()]
		else if (y === 2) { const n = Number(varint()); yield [f, b.subarray(i, i += n)] }
		else if (y === 5) yield [f, b.subarray(i, i += 4)]
		else if (y === 1) yield [f, b.subarray(i, i += 8)]
		else throw new Error('wire type ' + y)
	}
}
const packed = b => { const o = []; let r = 0, m = 1; for (const c of b) { r += (c & 127) * m; if (c & 128) m *= 128; else { o.push(r); r = 0; m = 1 } } return o }
const zig = v => v % 2 ? -(v + 1) / 2 : v / 2
const value = b => { for (const [f, v] of fields(b)) return f === 1 ? Buffer.from(v).toString() : f === 2 ? Buffer.from(v).readFloatLE() : f === 3 ? Buffer.from(v).readDoubleLE() : f === 6 ? (v & 1n ? -((v + 1n) >> 1n) : v >> 1n) : f === 7 ? v === 1n : v }
const images = new Map()
function read(buf, x, y) {
	for (const [f, L] of fields(buf)) if (f === 3) {
		let name, extent = 4096; const keys = [], vals = [], feats = []
		for (const [g, v] of fields(L)) if (g === 1) name = Buffer.from(v).toString(); else if (g === 2) feats.push(v); else if (g === 3) keys.push(Buffer.from(v).toString()); else if (g === 4) vals.push(value(v)); else if (g === 5) extent = Number(v)
		if (name !== 'image') continue
		for (const F of feats) {
			const p = {}; let geo
			for (const [g, v] of fields(F)) if (g === 2) { const t = packed(v); for (let i = 0; i < t.length; i += 2) p[keys[t[i]]] = vals[t[i + 1]] } else if (g === 4) geo = packed(v)
			const X = (x + zig(geo[1]) / extent) / N, Y = (y + zig(geo[2]) / extent) / N
			images.set(String(p.id), [+(X * 360 - 180).toFixed(6), +(Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180 / Math.PI).toFixed(6), String(p.id), p.compass_angle === undefined ? null : Number(p.compass_angle), p.is_pano ? 1 : 0, Number(p.captured_at)])
		}
	}
}
const todo = []
for (let x = Math.floor(tx(w)); x <= tx(e); x++) for (let y = Math.floor(ty(n)); y <= ty(s); y++) todo.push([x, y])
const all = todo.length
let asked = 0, failed = 0
await Promise.all(Array.from({ length: 12 }, async () => {
	for (let t; (t = todo.pop());) {
		const [x, y] = t, f = `${dir}/${x}_${y}.mvt`
		if (!fs.existsSync(f)) {
			asked++
			try {
				const r = await fetch(`https://tiles.mapillary.com/maps/vtp/mly1_computed_public/2/${Z}/${x}/${y}?access_token=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(20000) })
				if (!r.ok && r.status !== 404 && r.status !== 204) { if (!failed++) console.error('first failure: status', r.status); if (failed > 20) return; continue }
				fs.writeFileSync(f, r.ok ? Buffer.from(await r.arrayBuffer()) : '')
			} catch (err) { failed++; if (failed > 20) return; continue }
		}
		read(fs.readFileSync(f), x, y)
	}
}))
const I = [...images.values()].filter(i => i[0] >= w && i[0] <= e && i[1] >= s && i[1] <= n)
fs.writeFileSync(out, JSON.stringify(I))
const years = {}; for (const i of I) { const y = new Date(i[5]).getUTCFullYear(); years[y] = (years[y] || 0) + 1 }
console.log(`${all} tiles, ${asked} asked for, ${failed} failed; ${I.length} images, ${I.filter(i => i[4]).length} of them panoramas; by year ${JSON.stringify(years)}`)
if (failed) process.exitCode = 1
