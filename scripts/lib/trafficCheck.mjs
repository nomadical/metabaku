// Drives the traffic for a while and measures what a viewer would notice: cars inside each other or inside a bus,
// cars that jump or snap round, cars that never get away. For scripts/test_traffic.mjs.
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// streetsCore.mjs imports earcut from a CDN, which Node won't load; nothing here triangulates
registerHooks({ resolve: (s, c, next) => s.startsWith('https://') ? { url: 'data:text/javascript,export default () => []', shortCircuit: true } : next(s, c) })

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const json = f => JSON.parse(readFileSync(join(root, 'data', f), 'utf8'))
const LON0 = 49.85, LAT0 = 40.375, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KY = 110540 // as index.html
export const proj = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0) * KY]
export const PLACES = { station: [49.8487, 40.3795], centre: [49.8372, 40.3716], narimanov: [49.8705, 40.4025], airport: [49.95, 40.41] }

export async function city({ buses = true, follow: apart = true } = {}) {
	const roads = json('roads.json')
	const { signalApproaches, CYCLE, GREEN, AMBER } = await import('../../src/signalsCore.mjs')
	const { lanesOf, travelHwOf, medianLimits, hwOf, kerbLaneOf } = await import('../../src/streetsCore.mjs')
	const signalNodes = signalApproaches(roads, proj), cycle = { CYCLE, GREEN, AMBER }
	let busesNow = () => []
	if (buses) {
		const { buildNetwork, attachSignals, attachLanes, busesAt } = await import('../../src/busSim.mjs')
		const { createBusFollow } = await import('../../src/busFollow.mjs'), follow = createBusFollow(proj)
		const net = buildNetwork(json('bus_routes_osm.json'))
		attachSignals(net, signalNodes, proj, { cycle: CYCLE, green: GREEN })
		attachLanes(net, [...roads.roads.map(r => ({ p: r.p, hw: hwOf(r), lo: kerbLaneOf(r) })), ...roads.minor.map(m => ({ p: m.p, hw: 2.2 }))], proj, { tunnels: roads.tunnels })
		busesNow = (ms, cx, cz, reach, cars) => {
			const out = [], near = []
			for (const b of busesAt(net, new Date(ms), { headwayMin: 6 })) {
				const [x, z] = proj(b.lon, b.lat)
				if (!b.under && Math.hypot(x - cx, z - cz) < reach + 200) near.push(b)
			}
			if (apart) follow(near, ms / 1000, cars)
			for (const b of near) {
				const [x, z] = proj(b.lon, b.lat)
				if (b.under || b.parked || Math.hypot(x - cx, z - cz) > reach) continue
				const a = b.bearing * Math.PI / 180
				b.x = x; b.z = z; b.dx = Math.sin(a); b.dz = -Math.cos(a)
				out.push(b)
			}
			return out
		}
	}
	return { roads, tunnels: roads.tunnels || [], signalNodes, cycle, lanesOf, travelHwOf, medianLimits, busesNow }
}

// boxes a and b (half length, half width) overlap
function overlap(a, la, b, lb) {
	const W = 0.85, WB = 1.2, wa = la > 3 ? WB : W, wb = lb > 3 ? WB : W
	const x = b.x - a.x, z = b.z - a.z
	if (x * x + z * z > (la + lb + 1) ** 2) return false
	const c = Math.abs(a.dx * b.dx + a.dz * b.dz), s = Math.abs(a.dx * b.dz - a.dz * b.dx)
	return Math.abs(x * a.dx + z * a.dz) < la + lb * c + wb * s && Math.abs(x * a.dz - z * a.dx) < wa + lb * s + wb * c
		&& Math.abs(x * b.dx + z * b.dz) < lb + la * c + wa * s && Math.abs(x * b.dz - z * b.dx) < wb + la * s + wa * c
}

// step(dt, { cam, sig, hour, buses }) moves the traffic; cars() gives [{ id, x, z, dx, dz, v, h }] of those on the road
export function drive({ step, cars, busesNow, cycle, place, seconds = 180, warm = 40, hour = 8.5, fps = 30, onHit = null, onSnap = null }) {
	const [cx, cz] = proj(...place), dt = 1 / fps, t0 = Date.UTC(2026, 11, 22, 0) + (hour - 4) * 3600000
	const out = { frames: 0, cars: 0, buses: 0, carHits: 0, busHits: 0, snaps: 0, jumps: 0, speed: 0, ms: 0, parked: 0, late: 0, behind: 0 }
	let last = new Map(), n = 0
	const cost = []
	for (let f = 0; f < (seconds + warm) * fps; f++) {
		const ms = t0 + f * dt * 1000, buses = busesNow(ms, cx, cz, 1500, cars())
		const a = performance.now()
		step(dt, { cam: { x: cx, y: 100, z: cz }, sig: (ms / 1000) % cycle.CYCLE, hour, buses })
		if (f < warm * fps) continue
		cost.push(performance.now() - a)
		const list = cars(), seen = new Map()
		n++
		for (const c of list) {
			const p = last.get(c.id)
			seen.set(c.id, { x: c.x, z: c.z, dx: c.dx, dz: c.dz })
			if (!p) continue
			const d = Math.hypot(c.x - p.x, c.z - p.z)
			if (d > 30) continue // placed again elsewhere
			if (d > 1.5) out.jumps++
			if (c.dx * p.dx + c.dz * p.dz < Math.cos(0.26)) { out.snaps++; onSnap?.(c) } // over 15 degrees in a frame
		}
		last = seen
		if (f % 10) continue
		out.frames++; out.cars += list.length; out.buses += buses.length
		for (const b of buses) { out.late += b.late; if (b.late > 150) out.behind++ }
		for (const c of list) { out.speed += c.v; if (c.still > 45) out.parked++ }
		const grid = new Map(), k = (i, j) => i * 100003 + j
		for (const c of list) { const g = k(Math.floor(c.x / 16), Math.floor(c.z / 16)); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(c) }
		const near = (o, test) => { const i = Math.floor(o.x / 16), j = Math.floor(o.z / 16); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const c of grid.get(k(i + a, j + b)) || []) test(c) }
		for (const c of list) near(c, o => { if (o.id > c.id && Math.abs(o.h - c.h) < 3 && overlap(c, 2.1, o, 2.1)) { out.carHits++; onHit?.(c, o) } })
		for (const b of buses) near(b, c => { if (Math.abs(c.h) < 3 && overlap(b, 5.8, c, 2.1)) { out.busHits++; onHit?.(b, c) } })
	}
	cost.sort((a, b) => a - b)
	return { cars: Math.round(out.cars / out.frames), buses: Math.round(out.buses / out.frames),
		carOverlapPct: +(200 * out.carHits / out.cars).toFixed(2), busOverlapPct: +(100 * out.busHits / Math.max(out.buses, 1)).toFixed(2), // cars inside a car; buses with a car inside
		busLate: Math.round(out.late / Math.max(out.buses, 1)), busBehindPct: +(100 * out.behind / Math.max(out.buses, 1)).toFixed(1), // m behind the timetable; more than 150 m
		snapsPerMin: +(out.snaps / seconds * 60).toFixed(1), jumpsPerMin: +(out.jumps / seconds * 60).toFixed(1),
		speed: +(out.speed / out.cars).toFixed(2), stuckPct: +(100 * out.parked / out.cars).toFixed(2), msMedian: +cost[cost.length >> 1].toFixed(2), msP99: +cost[Math.floor(cost.length * 0.99)].toFixed(2) }
}
