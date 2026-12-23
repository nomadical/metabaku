#!/usr/bin/env node
// Bus routes from elsewhere (a local data/bus_routes.json) cut across squares and pavements in places where the
// map has no street. Each such stretch is led along the streets instead, by the shortest way a bus may drive, unless
// that is much longer; one that begins or ends off the streets starts or stops where the street does. The rest of
// the route is left as it is.
//   node scripts/mend_bus_routes.mjs <in.json> <out.json>
import fs from 'node:fs'
import { proj } from './lib/trafficCheck.mjs'
const { hwOf } = await import('../src/streetsCore.mjs')

const [inp, outp] = process.argv.slice(2)
if (!inp || !outp) { console.error('usage: mend_bus_routes.mjs <in.json> <out.json>'); process.exit(2) }
const STEP = 4, OFF = 1, REACH = 12 // m: between samples; off the asphalt by more than this; how near a street must be to join it
const MOST = 1500, LONGER = 2.2, SLACK = 300, END = 400 // stretches up to MOST m; the way round up to LONGER times as long, and SLACK m more; up to END m cut off at either end
const doc = JSON.parse(fs.readFileSync(inp, 'utf8')), roads = JSON.parse(fs.readFileSync(new URL('../data/roads.json', import.meta.url), 'utf8'))
const o = [49.85, 40.375], p0 = proj(...o), sx = proj(o[0] + 1, o[1])[0] - p0[0], sz = proj(o[0], o[1] + 1)[1] - p0[1]
const back = ([x, z]) => [+(o[0] + (x - p0[0]) / sx).toFixed(6), +(o[1] + (z - p0[1]) / sz).toFixed(6)]

// the streets: nodes by their coordinates, segments in 40 m cells
const C = 40, id = new Map(), at = [], links = [], segs = new Map()
const node = p => { const k = p.join(); let n = id.get(k); if (n === undefined) { id.set(k, n = at.length); at.push(proj(...p)); links.push([]) } return n }
for (const w of [...roads.roads, ...roads.minor.map(m => ({ ...m, minor: 1 })), ...(roads.tunnels || [])]) {
	const hw = w.minor ? 2.2 : w.k === undefined ? 4 : hwOf(w), cost = w.minor ? 1.5 : 1 // rather a street than a yard lane
	for (let i = 1; i < w.p.length; i++) {
		const a = node(w.p[i - 1]), b = node(w.p[i]), [ax, az] = at[a], [bx, bz] = at[b], l = Math.hypot(bx - ax, bz - az)
		if (l < 0.01) continue
		const s = { a, b, ax, az, ux: (bx - ax) / l, uz: (bz - az) / l, l, hw, one: !!w.o, cost }
		links[a].push([b, l * cost]); if (!w.o) links[b].push([a, l * cost])
		for (let x = Math.floor((Math.min(ax, bx) - 40) / C); x <= Math.floor((Math.max(ax, bx) + 40) / C); x++) for (let z = Math.floor((Math.min(az, bz) - 40) / C); z <= Math.floor((Math.max(az, bz) + 40) / C); z++) { const k = x * 100003 + z, L = segs.get(k); if (L) L.push(s); else segs.set(k, [s]) }
	}
}
const around = (x, z) => segs.get(Math.floor(x / C) * 100003 + Math.floor(z / C)) || []
const foot = (s, x, z) => { const t = Math.max(0, Math.min(s.l, (x - s.ax) * s.ux + (z - s.az) * s.uz)); return [Math.hypot(x - s.ax - s.ux * t, z - s.az - s.uz * t), t] }
// how far off the asphalt; null where the map has no streets at all
const off = (x, z) => { const L = around(x, z); if (!L.length) return null; let m = Infinity; for (const s of L) m = Math.min(m, foot(s, x, z)[0] - s.hw); return m }
// the street a bus at (x, z) heading (ux, uz) drives on
const on = (x, z, ux, uz) => { let best = null, bd = REACH; for (const s of around(x, z)) { const c = s.ux * ux + s.uz * uz; if (Math.abs(c) < 0.7 || (s.one && c < 0)) continue; const [d, t] = foot(s, x, z); if (d < bd) { bd = d; best = { s, t, fwd: c > 0 } } } return best }

// the shortest way from A to B (each on(...)), as points, no longer than `most`; null if there is none
function way(A, B, most) {
	const pt = q => [q.s.ax + q.s.ux * q.t, q.s.az + q.s.uz * q.t]
	if (A.s === B.s && A.fwd === B.fwd && (A.fwd ? B.t >= A.t : B.t <= A.t)) return { P: [pt(A), pt(B)], len: Math.abs(B.t - A.t) }
	const from = A.fwd ? A.s.b : A.s.a, to = B.fwd ? B.s.a : B.s.b, d0 = (A.fwd ? A.s.l - A.t : A.t), d1 = (B.fwd ? B.t : B.s.l - B.t)
	const D = new Map([[from, 0]]), prev = new Map(), open = [[0, from]]
	while (open.length) {
		let i = 0
		for (let j = 1; j < open.length; j++) if (open[j][0] < open[i][0]) i = j
		const [d, n] = open.splice(i, 1)[0]
		if (n === to) break
		if (d > D.get(n) || d > most) continue
		for (const [m, l] of links[n]) {
			if (m === prev.get(n)) continue // no turning on the spot
			if (n === from && prev.get(n) === undefined && m === (A.fwd ? A.s.a : A.s.b)) continue
			if (d + l < (D.get(m) ?? Infinity)) { D.set(m, d + l); prev.set(m, n); open.push([d + l, m]) }
		}
	}
	if (!D.has(to)) return null
	const N = [to]
	while (N[0] !== from) N.unshift(prev.get(N[0]))
	const P = [pt(A), ...N.map(n => at[n]), pt(B)]
	let len = 0
	for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
	return len <= most ? { P, len } : null
}

let found = 0, mended = 0, ends = 0, metres = 0, left = 0
for (const r of doc.routes) for (const d of r.directions || []) {
	const raw = (d.geometry || []).filter(p => p?.length > 1).map(p => p[0] < 45 ? [p[1], p[0]] : p), P = raw.map(p => proj(...p)), cum = [0]
	if (P.length < 2) continue
	for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
	const total = cum.at(-1), S = []
	for (let s = 0, i = 1; s <= total; s += STEP) {
		while (i < P.length - 1 && cum[i] < s) i++
		const l = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / l
		S.push({ s, x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t })
	}
	S.forEach((q, i) => { const a = S[Math.max(0, i - 2)], b = S[Math.min(S.length - 1, i + 2)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.ux = (b.x - a.x) / l; q.uz = (b.z - a.z) / l; q.off = off(q.x, q.z) })
	const cuts = []
	for (let i = 0; i < S.length; i++) {
		if (!(S[i].off > OFF)) continue
		let j = i
		while (j + 1 < S.length && (S[j + 1].off > OFF || S.slice(j + 1, j + 8).some(q => q.off > OFF))) j++ // short touches of a street in between belong to it
		found++
		const len = S[j].s - S[i].s
		let best = null
		// from up to 60 m before to up to 60 m after: the first pair that joins well
		if (i > 0 && j < S.length - 1 && len < MOST && S.slice(i, j + 1).every(q => q.off !== null)) for (let k = 1; k <= 15 && !best; k++) for (let m = 1; m <= 15; m++) {
			const a = S[i - k], b = S[j + m]
			if (!a || !b || a.off > OFF || b.off > OFF) continue
			const A = on(a.x, a.z, a.ux, a.uz), B = on(b.x, b.z, b.ux, b.uz), l = b.s - a.s
			const w = A && B && way(A, B, l * LONGER + SLACK)
			if (w && (!best || w.len - l < best.w.len - best.l)) best = { a: a.s, b: b.s, w, l }
		}
		if (len < END && (i === 0) !== (j === S.length - 1) && total > 4 * END) best = i ? { a: S[i].s, b: Infinity, w: { P: [] } } : { a: 0, b: S[j + 1].s, w: { P: [] } }
		if (best) { if (best.w.P.length) mended++; else ends++; metres += len; cuts.push(best) } else left += len
		i = j
	}
	if (!cuts.length) continue
	const G = []
	let q = 0
	for (const c of cuts) {
		if (G.length && c.a < q) continue // runs into the one before
		for (let i = 0; i < P.length; i++) if (cum[i] >= q && cum[i] < c.a) G.push(raw[i])
		G.push(...c.w.P.map(back)); q = c.b
	}
	for (let i = 0; i < P.length; i++) if (cum[i] > q) G.push(raw[i])
	d.geometry = G
}
fs.writeFileSync(outp, JSON.stringify(doc))
console.log(`${found} stretches off the streets, ${mended} led along them and ${ends} ends cut off (${(metres / 1000).toFixed(1)} km), ${(left / 1000).toFixed(1)} km left as they were`)
