// Buses near the camera keep behind one another. busSim.mjs says where the timetable has each bus, knowing nothing of
// the others outside the queues at red lights: routes that share a street would stand inside each other at the
// stops, and a faster one would drive through a slower one. Here a bus that comes up behind another holds back, falls
// behind its timetable (bus.late, m), stops at the lights on its own account while it is, and makes the time up
// when the road is clear. One that cannot leave its terminus yet is not on the road (bus.parked: not drawn). One that is on time and has room is left exactly where the timetable has it. No three.js.
import { laneAt, placeBus } from './busSim.mjs?v=23'

const LENGTH = 12, ROOM = 1.5 // m, bumper to bumper
const LOOK = 45, STEP = 3 // how far along its own way a bus looks, in steps (m)
const WIDE = 2.3 // a bus this far beside its way (m, centre to centre) is not in it
const PULL = 1.2, BRAKE = 1.5 // m/s²
const mod = (a, n) => ((a % n) + n) % n

export function createBusFollow(proj) {
	const known = new Map() // bus -> { d: where it is (m along its route), v, due, t: when due last changed, vDue, ei }
	let last = NaN

	// how far b can go (m along its route) before it is at the back of the nearest bus ahead on its way, and that bus's
	// state. The room between them is measured on the lane: where that cuts a corner it is shorter than the route
	function ahead(b, s, near) {
		let gap = Infinity, who = null, way = null, run = null
		for (const o of near) {
			if (o === b || o.parked) continue
			const x = o.fx - b.fx, z = o.fz - b.fz
			if (x * x + z * z > LOOK * LOOK || Math.abs((o.h || 0) - (b.h || 0)) > 3) continue
			if (b.ux * o.ux + b.uz * o.uz < 0.5) continue // oncoming, or crossing
			const front = x * (b.ux + o.ux) + z * (b.uz + o.uz) // which of the two leads: both must agree
			if (front < 0 || (front === 0 && b.id > o.id)) continue
			if (!way) { way = []; for (let a = 0; a <= LOOK; a += STEP) { if (s.d + a > b.path.total) break; way.push(proj(...laneAt(b.path, s.d + a))) }
				run = [0]; for (let i = 1; i < way.length; i++) run.push(run[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1])) }
			let best = WIDE, at = -1
			for (let i = 1; i < way.length; i++) {
				const [ax, az] = way[i - 1], dx = way[i][0] - ax, dz = way[i][1] - az, l = Math.hypot(dx, dz) || 1
				const t = Math.min(Math.max(((o.fx - ax) * dx + (o.fz - az) * dz) / l, 0), l), d = Math.hypot(o.fx - ax - dx / l * t, o.fz - az - dz / l * t)
				if (d < best) { best = d; at = run[i - 1] + t }
			}
			if (at < 0) continue
			let free = at - LENGTH - ROOM
			if (free > 0) { let i = 1; while (i < run.length - 1 && run[i] < free) i++; free = (i - 1 + (free - run[i - 1]) / (run[i] - run[i - 1] || 1)) * STEP }
			if (free < gap) { gap = free; who = known.get(o) }
		}
		return [gap, who]
	}
	// metres to the next light if it is against b and there is room to stop
	function light(b, s, now) {
		const { events, cycle, green } = b.path.plan || {}
		if (!events) return Infinity
		let i = Math.min(s.ei, events.length)
		while (i > 0 && events[i - 1].d >= s.d - 0.3) i--
		while (i < events.length && (events[i].d < s.d - 0.3 || events[i].phase == null)) i++
		s.ei = i
		if (i === events.length) return Infinity
		const d = events[i].d - s.d
		return d < LOOK + 40 && mod(now + events[i].phase, cycle) >= green && s.v * s.v / 6 <= d + 0.3 ? Math.max(d, 0) : Infinity
	}
	const locate = (b, s) => { const [x, z] = proj(b.lon, b.lat), a = b.bearing * Math.PI / 180; b.fx = x; b.fz = z; b.ux = Math.sin(a); b.uz = -Math.cos(a); b.late = s.due - s.d }
	const put = (b, s) => { placeBus(b, s.d); locate(b, s) }

	// near: the buses to keep apart, as busesAt gave them this frame; now: its time, s. Those left out go by the
	// timetable alone, and so do all when time runs fast or jumps
	return function follow(near, now) {
		const dt = now - last
		last = now
		if (!(dt >= 0 && dt < 0.6)) { for (const b of known.keys()) { b.late = 0; b.parked = false } known.clear() }
		const here = new Set(near)
		for (const b of known.keys()) if (!here.has(b)) { b.late = 0; b.parked = false; known.delete(b) }
		const fresh = []
		for (const b of near) {
			let s = known.get(b)
			if (!s) { known.set(b, s = { d: b.due, v: 0, due: b.due, t: now, vDue: 0, ei: 0 }); fresh.push(b) }
			else if (b.due !== s.due) { s.vDue = Math.max(0, (b.due - s.due) / Math.max(now - s.t, 1e-3)); s.due = b.due; s.t = now }
			else if (now - s.t > 0.3) s.vDue = 0
			if (s.d > s.due) s.d = s.due
			if (b.dist !== s.d) put(b, s); else locate(b, s)
		}
		// just come into sight: put at once behind whatever it stood in
		for (let pass = 0; pass < 4 && fresh.length; pass++) for (const b of fresh) {
			const s = known.get(b), [gap] = ahead(b, s, near)
			b.parked = gap < 0 && s.d < 0.5
			if (gap < 0 && s.d > 0) { s.d = Math.max(0, s.d + gap); put(b, s) }
		}
		if (!(dt > 0 && dt < 0.6)) return
		for (const b of near) {
			const s = known.get(b), late = s.due - s.d, [gap, lead] = ahead(b, s, near), free = s.d === s.due || late <= s.vDue * dt + 0.02
			b.parked = s.d < 0.5 && gap < 0 && (b.parked || s.v === 0)
			let v = gap === Infinity ? Infinity : gap <= 0 ? 0 : Math.sqrt(lead.v * lead.v + 2 * BRAKE * gap)
			if (free && v >= s.vDue) { s.d = s.due; s.v = s.vDue; if (b.dist !== s.d) put(b, s); else b.late = 0; continue }
			const red = light(b, s, now)
			if (red < Infinity) v = Math.min(v, Math.sqrt(2 * BRAKE * red))
			// makes the time up a third faster than it would drive, easing off as it draws level with the timetable
			v = Math.min(v, s.v + PULL * dt, Math.max(6, (b.path.plan?.v || 8) * 1.35), Math.sqrt(s.vDue * s.vDue + 2 * BRAKE * late))
			s.v = v
			s.d = Math.min(s.due, s.d + Math.min(v * dt, red))
			put(b, s)
		}
	}
}
