#!/usr/bin/env node
// Drives the buses without a browser and fails if they stand in or drive through one another, jump, run a red light
// while late, or fall far behind.   node scripts/test_buses.mjs [place...] [--seconds 300] [--timetable: without busFollow.mjs]
import { city, proj, PLACES } from './lib/trafficCheck.mjs'

const args = process.argv.slice(2), i = args.indexOf('--seconds'), seconds = i < 0 ? 300 : +args.splice(i, 2)[1]
const plain = args.includes('--timetable'), names = args.filter(a => a !== '--timetable'), C = await city({ follow: !plain })
const touch = (a, b) => { const L = 5.8, W = 1.2, x = b.x - a.x, z = b.z - a.z, c = Math.abs(a.dx * b.dx + a.dz * b.dz), s = Math.abs(a.dx * b.dz - a.dz * b.dx); return Math.abs(x * a.dx + z * a.dz) < L + L * c + W * s && Math.abs(x * a.dz - z * a.dx) < W + L * s + W * c && Math.abs(x * b.dx + z * b.dz) < L + L * c + W * s && Math.abs(x * b.dz - z * b.dx) < W + L * s + W * c }
let bad = 0
for (const name of names.length ? names : ['centre', 'narimanov', 'airport']) {
	const [cx, cz] = proj(...PLACES[name]), dt = 0.1, t0 = Date.UTC(2026, 11, 22, 4, 30), K = {}, late = [], cost = []
	let buses = 0, hits = 0, same = 0, jumps = 0, red = 0, was = new Map()
	for (let f = 0; f < (seconds + 30) / dt; f++) {
		const now = t0 / 1000 + f * dt, a = performance.now(), L = C.busesNow(now * 1000, cx, cz, 1500)
		cost.push(performance.now() - a)
		const at = new Map()
		for (const b of L) {
			at.set(b.id, b.dist)
			const d = was.get(b.id)
			if (d === undefined || f < 300) continue
			if (b.dist - d > 3 || b.dist < d - 0.01) jumps++
			const { events, cycle, green } = b.path.plan
			if (b.dist > d) for (const e of events) if (e.phase != null && e.d >= d && e.d < b.dist && b.late > 0.5) { const c = (((now + e.phase) % cycle) + cycle) % cycle; if (c > green + 3) red++ }
		}
		was = at
		if (f < 300 || f % 20) continue
		buses += L.length
		const hit = new Set(), hs = new Set()
		for (const b of L) late.push(b.late)
		for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
			const p = L[i], q = L[j]
			if (Math.abs(p.x - q.x) + Math.abs(p.z - q.z) > 18 || !touch(p, q)) continue
			const cos = p.dx * q.dx + p.dz * q.dz, k = cos > 0.7 ? 'same way' : cos < -0.7 ? 'oncoming' : 'crossing'
			K[k] = (K[k] || 0) + 1; hit.add(i).add(j); if (cos > 0.7) hs.add(i).add(j)
			if (process.env.HITS && cos > 0.7) console.log(p.id, q.id, 'dist', p.dist.toFixed(0), q.dist.toFixed(0), 'late', p.late.toFixed(0), q.late.toFixed(0), 'xz', p.x.toFixed(0), p.z.toFixed(0), 'cos', cos.toFixed(2), 'gap', Math.hypot(p.x - q.x, p.z - q.z).toFixed(1))
		}
		hits += hit.size; same += hs.size
	}
	late.sort((a, b) => a - b); cost.sort((a, b) => a - b)
	const r = { buses: Math.round(buses / (seconds / 2)), overlapPct: +(100 * hits / buses).toFixed(2), sameWayPct: +(100 * same / buses).toFixed(2), pairs: K, jumps, red, behindPct: +(100 * late.filter(l => l > 150).length / late.length).toFixed(1), latePct: +(100 * late.filter(l => l > 1).length / late.length).toFixed(1), lateMost: Math.round(late.at(-1)), msMedian: +cost[cost.length >> 1].toFixed(2), msP99: +cost[Math.floor(cost.length * 0.99)].toFixed(2) }
	const ok = r.sameWayPct < 1 && r.overlapPct < 5 && !jumps && !red && r.behindPct < 15
	console.log(name.padEnd(10), JSON.stringify(r), ok ? 'ok' : 'FAIL')
	if (!ok) bad++
}
process.exit(bad ? 1 : 0)
