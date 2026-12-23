// Map notes, the parts without a page: the link that reopens a view, the note as text, and the .zip of notes
// and pictures. Checked by scripts/test_notes.mjs.

// #view=<camera lon,lat,y>,<look-at lon,lat,y>,<field of view>,<epoch ms>: y in scene metres (sea level 0)
export function viewHash({ pos, look, fov, t }) {
	const p = ([lon, lat, y]) => [lon.toFixed(7), lat.toFixed(7), y.toFixed(2)]
	return '#view=' + [...p(pos), ...p(look), Math.round(fov), Math.round(t)].join(',')
}
// null for anything that isn't a usable view round Baku: links come from anywhere
export function parseView(hash) {
	const m = /^#view=([-\d.,]+)$/.exec(hash)
	if (!m) return null
	const v = m[1].split(',').map(s => s === '' ? NaN : Number(s))
	if (v.length !== 8 || !v.every(Number.isFinite)) return null
	const near = (lon, lat, y) => Math.abs(lon - 49.85) < 2 && Math.abs(lat - 40.375) < 2 && y > -500 && y < 60000
	if (!near(v[0], v[1], v[2]) || !near(v[3], v[4], v[5]) || v[6] < 10 || v[6] > 120 || !(v[7] > 0 && v[7] < 4102444800000)) return null // to 2100
	if (v[0] === v[3] && v[1] === v[4] && v[2] === v[5]) return null
	return { pos: v.slice(0, 3), look: v.slice(3, 6), fov: v[6], t: v[7] }
}

const deg = ([lon, lat]) => lat.toFixed(6) + ', ' + lon.toFixed(6)
const bakuTime = t => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Baku', dateStyle: 'medium', timeStyle: 'short' })
export const pictureName = n => 'note-' + String(n.n).padStart(2, '0') + '.jpg'

// the notes as Markdown: what was written, then all that's needed to find the spot in the map and in the data
export function notesText(notes, base, pictures = false) {
	const out = ['# MetaBaku notes', '', `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}. Positions are latitude, longitude; heights are scene metres above sea level.`]
	for (const n of notes) {
		out.push('', `## Note ${n.n}`, '', ...n.text.split('\n').map(l => '> ' + l), '',
			`- Spot: ${deg(n.at)}, height ${n.at[2].toFixed(1)} m (${n.up.toFixed(1)} m above the ground)`)
		if (n.what) out.push(`- There: ${n.what}`)
		out.push(`- Camera: ${deg(n.view.pos)}, height ${n.view.pos[2].toFixed(1)} m, field of view ${Math.round(n.view.fov)}°, ${n.mode} mode`,
			`- Map time: ${bakuTime(n.view.t)} in Baku; weather code ${n.weather ?? 'unknown'}`,
			`- View: ${base}${viewHash(n.view)}`)
		if (pictures && n.picture) out.push(`- Picture: ${pictureName(n)} (the ring marks the spot)`)
	}
	return out.join('\n') + '\n'
}

const CRC = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1; return i })
function crc32(b) { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }
// files [{ name, data: Uint8Array }] stored uncompressed (JPEGs don't shrink) -> the .zip's bytes
export function zip(files, when = new Date()) {
	const time = when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1
	const day = Math.max(0, when.getFullYear() - 1980) << 9 | (when.getMonth() + 1) << 5 | when.getDate()
	const parts = [], dir = []
	let at = 0
	const rec = (size, fill, name) => { const b = new Uint8Array(size + name.length); fill(new DataView(b.buffer)); b.set(name, size); return b }
	for (const { name, data } of files) {
		const nm = new TextEncoder().encode(name), crc = crc32(data), start = at
		// the fields both records share, from "version needed" to the name's length
		const common = (d, o) => { d.setUint16(o, 20, true); d.setUint16(o + 2, 0x800, true); d.setUint16(o + 6, time, true); d.setUint16(o + 8, day, true); d.setUint32(o + 10, crc, true); d.setUint32(o + 14, data.length, true); d.setUint32(o + 18, data.length, true); d.setUint16(o + 22, nm.length, true) }
		const head = rec(30, d => { d.setUint32(0, 0x04034b50, true); common(d, 4) }, nm)
		parts.push(head, data)
		dir.push(rec(46, d => { d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); common(d, 6); d.setUint32(42, start, true) }, nm))
		at += head.length + data.length
	}
	const size = dir.reduce((s, d) => s + d.length, 0)
	const end = rec(22, d => { d.setUint32(0, 0x06054b50, true); d.setUint16(8, files.length, true); d.setUint16(10, files.length, true); d.setUint32(12, size, true); d.setUint32(16, at, true) }, new Uint8Array(0))
	const out = new Uint8Array(at + size + 22)
	let o = 0
	for (const p of [...parts, ...dir, end]) { out.set(p, o); o += p.length }
	return out
}
