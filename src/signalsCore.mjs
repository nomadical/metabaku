// Which lights hold whom, and when: worked out from the roads alone (no three.js), for the poles and lamps
// (signals.mjs), the buses and the cars (trafficSim.mjs).
import { key, hwOf } from './streetsCore.mjs?v=2'

export const CYCLE = 60, GREEN = 27, AMBER = 3 // s; the rest is red

// node key -> [{ d, phase, back, hw, r }], one per approach: d the direction of travel arriving, back the stop
// line's distance before the node, r the road
export function signalApproaches(doc, proj) {
	const at = new Map() // node -> [{ road, i }]
	const arms = new Map()
	for (const r of doc.roads) {
		if (r.p.length < 2) continue
		r.p.forEach((c, i) => {
			const k = key(c)
			arms.set(k, (arms.get(k) || 0) + (i === 0 || i === r.p.length - 1 ? 1 : 2))
			if (!at.has(k)) at.set(k, [])
			at.get(k).push({ r, i })
		})
	}
	const nodes = new Map() // node key -> [{ d, phase, back }], one per approach
	let seed = 11
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	for (const s of doc.signals || []) {
		const list = at.get(key(s))
		if (!list) continue
		const [px, pz] = proj(s[0], s[1])
		const junction = arms.get(key(s)) >= 3
		// approaches: directions of travel arriving at the node
		const app = []
		let maxHw = 0
		for (const { r } of list) maxHw = Math.max(maxHw, hwOf(r))
		for (const { r, i } of list) {
			const P = r.p.map(([lon, lat]) => proj(lon, lat)), hw = hwOf(r)
			const dirTo = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l] }
			if (i > 0) app.push({ d: dirTo(P[i - 1], P[i]), hw, r })
			if (i < P.length - 1 && !r.o) app.push({ d: dirTo(P[i + 1], P[i]), hw, r })
		}
		const kept = []
		for (const a of app) if (!kept.some(b => a.d[0] * b.d[0] + a.d[1] * b.d[1] > 0.94)) kept.push(a)
		if (!kept.length) continue
		const offset = rnd() * CYCLE, axis = kept[0].d
		const approaches = []
		nodes.set(key(s), approaches)
		for (const { d, hw, r } of kept) {
			const group = Math.abs(d[0] * axis[0] + d[1] * axis[1]) > 0.82 ? 0 : 1
			const phase = offset + group * CYCLE / 2
			const back = junction ? maxHw + 2 : 3.2 // behind the crossing street, or the stop line
			approaches.push({ d, phase, back, hw, r })
		}
	}
	return nodes
}
