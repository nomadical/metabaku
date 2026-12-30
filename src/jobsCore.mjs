// The things to do, as plain data and sums: what they are, where they go, what they pay. No three.js, no page: tested by
// scripts/test_play.mjs. The people and firms are made up; the places are real.
export const KINDS = {
	taxi: { mode: 'drive', name: 'Taxi fare', near: 9, stop: true },
	parcel: { mode: 'drive', name: 'Deliveries', near: 9, stop: true, stops: 4 },
	race: { mode: 'drive', name: 'Boulevard race', near: 13, stop: false },
	rings: { mode: 'bird', name: 'Over the roofs', near: 11, stop: false },
	fish: { mode: 'cat', name: 'Old City supper', near: 1.1, stop: false },
}
export const FARES = ['A student late for an exam', 'A tea house keeper', 'A violinist with his case', 'An aunt with two bags of tomatoes', 'A chess player', 'An oil engineer', 'A bride\'s brother', 'A professor of history', 'A fisherman', 'A mugham singer']
const mod = (v, n) => ((v % n) + n) % n

// manat: the flag fall, the road, and a tip that every blow and every second late eats into
export function pay(metres, late, blows) { const fare = 1.5 + metres / 1000 * 0.9; return Math.round((fare + Math.max(0, fare * 0.5 - blows * 0.6 - Math.max(0, late) * 0.05)) * 100) / 100 }
// seconds one has for a way of so many metres as the crow flies: the streets are longer, and there are lights
export const allow = metres => Math.round(35 + metres * 1.35 / 9.5)

// n places out of list ([{ name, x, z }]) for a round from x, z: each between least and most metres from the one before
export function choose(list, x, z, n, least, most, rnd = Math.random) {
	const out = []
	let at = { x, z }
	for (let i = 0; i < n; i++) {
		const free = list.filter(p => !out.includes(p) && p !== at), d = p => Math.hypot(p.x - at.x, p.z - at.z), fit = free.filter(p => d(p) >= least && d(p) <= most)
		const next = fit.length ? fit[Math.floor(rnd() * fit.length) % fit.length] : free.sort((a, b) => Math.abs(d(a) - (least + most) / 2) - Math.abs(d(b) - (least + most) / 2))[0]
		if (!next) break
		out.push(next); at = next
	}
	return out
}
// where the arrow points: the bearing from the way one looks to the target, radians, positive to the right
export const bearing = (x, z, yaw, tx, tz) => { const a = Math.atan2(tx - x, -(tz - z)) - yaw; return mod(a + Math.PI, 2 * Math.PI) - Math.PI }
export const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`
export const metres = d => d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`
