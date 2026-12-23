// Which lights hold whom, and when: worked out from the roads alone (no three.js), for the poles and lamps
// (signals.mjs), the buses and the cars (trafficSim.mjs).
import { key, hwOf } from './streetsCore.mjs?v=2'

export const CYCLE = 60, GREEN = 27, AMBER = 3 // s; the rest is red

// node key -> [{ d, phase, back, hw, r }], one per approach: d the direction of travel arriving, back the stop
// line's distance before the node, r the road. Where a zebra lies just before the junction the line is in front of it,
// so nobody waits on the stripes; zebra is then its node's key: while this approach has red, people may cross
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
	const zebras = new Set((doc.crossings || []).map(key))
	// the zebra nearest before point i of road r, coming from the side of i + step: [key, metres], no further than most
	const zebraBefore = (r, i, step, most) => {
		let d = 0
		for (let hops = 0; hops < 2; hops++) {
			for (; r.p[i + step]; i += step) {
				const a = proj(...r.p[i]), b = proj(...r.p[i + step])
				d += Math.hypot(a[0] - b[0], a[1] - b[1])
				if (d > most) return null
				const k = key(r.p[i + step])
				if (arms.get(k) > 2) return null
				if (zebras.has(k)) return [k, d]
			}
			const next = at.get(key(r.p[i])).find(o => o.r !== r) // the street drawn on as another line
			if (!next) return null
			r = next.r; i = next.i; step = i ? -1 : 1
		}
		return null
	}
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
			if (i > 0) app.push({ d: dirTo(P[i - 1], P[i]), hw, r, i, step: -1 })
			if (i < P.length - 1 && !r.o) app.push({ d: dirTo(P[i + 1], P[i]), hw, r, i, step: 1 })
		}
		const kept = []
		for (const a of app) if (!kept.some(b => a.d[0] * b.d[0] + a.d[1] * b.d[1] > 0.94)) kept.push(a)
		if (!kept.length) continue
		const offset = rnd() * CYCLE, axis = kept[0].d
		const approaches = []
		nodes.set(key(s), approaches)
		for (const { d, hw, r, i, step } of kept) {
			const group = Math.abs(d[0] * axis[0] + d[1] * axis[1]) > 0.82 ? 0 : 1
			const phase = offset + group * CYCLE / 2
			const line = junction ? maxHw + 2 : 3.2 // behind the crossing street, or the stop line
			const z = zebraBefore(r, i, step, line + 14)
			approaches.push({ d, phase, back: z ? Math.max(line, z[1] + 3.2) : line, hw, r, zebra: z ? z[0] : null })
		}
	}
	return nodes
}
