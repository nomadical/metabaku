// What the city sounds like from where the listener is: how loud each layer is, and which vehicles are heard one by
// one. No Web Audio here (that is sound.mjs): scripts/test_sound.mjs runs it under Node.

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b)
const fade = (x, a, b) => 1 - clamp((x - a) / (b - a)) // 1 up to a, 0 from b

// s: h (m above the ground), windSpeed (m/s), rain 0..1, wet 0..1, snow 0..1, shore (m to the coastline), inside (a metro
// car), trainSpeed and airSpeed (m/s; of the train, of someone flying), traffic (trafficEnergy), fountain (fountainLevel)
export function levels(s) {
	if (s.inside) return { hum: 0, rain: 0, wind: 0, waves: 0, fountain: 0, train: 0.12 + 0.4 * clamp(s.trainSpeed / 20), outside: 0 }
	const quiet = 1 - 0.45 * s.snow // snow swallows sound
	return {
		hum: Math.min(0.45, 1.1 * Math.sqrt(s.traffic)) * quiet / (1 + s.h / 2500),
		rain: 0.4 * Math.pow(s.rain, 0.7) * fade(s.h, 700, 2200), // the clouds are at 2200 m
		wind: 0.22 * clamp(s.windSpeed / 14) * (0.25 + 0.75 * clamp(s.h / 250)) + 0.35 * clamp(s.airSpeed / 120),
		waves: 0.7 * (0.5 + 0.5 * clamp(s.windSpeed / 12)) / (1 + (Math.hypot(s.shore, s.h) / 55) ** 2),
		fountain: 0.3 * Math.min(1, s.fountain) * fade(s.h, 40, 150),
		train: 0,
		outside: 1,
	}
}

// all moving cars together, as the hum behind the ones heard singly
export function trafficEnergy(cars, x, z, h) {
	let e = 0
	for (const c of cars) if (c.on) e += c.v / ((c.x - x) ** 2 + (c.z - z) ** 2 + h * h + 2500)
	return e
}

export function fountainLevel(jets, x, z, h) {
	let e = 0
	for (const j of jets) { const d2 = (j.x - x) ** 2 + (j.z - z) ** 2; if (d2 < 22500) e += 1 / (1 + (d2 + h * h) / 40) }
	return e
}

// loudness of one vehicle at d metres; a bus is louder, and its engine is heard at the stop too
export const vehicleLevel = (d, v, bus) => (bus ? 0.14 + 0.035 * Math.min(v, 14) : 0.012 + 0.028 * Math.min(v, 18)) / (1 + (d / 9) ** 1.7)

// the n loudest vehicles: [{ who, bus, level, dx, dz, d, v }]. `heard`: those with a voice now, preferred
// slightly so that two of the same loudness don't swap back and forth
export function loudest(cars, buses, x, y, z, ground, heard, n) {
	const out = []
	const add = (who, bus) => {
		const dx = who.x - x, dz = who.z - z
		if (dx * dx + dz * dz > 40000) return // 200 m
		const d = Math.hypot(dx, dz, ground(who.x, who.z) + (who.h || 0) + 1 - y), level = vehicleLevel(d, who.v, bus)
		const rank = level * (heard.has(who) ? 1.25 : 1)
		if (level < 0.002 || (out.length === n && rank <= out[n - 1].rank)) return
		let i = Math.min(out.length, n - 1)
		while (i > 0 && out[i - 1].rank < rank) { out[i] = out[i - 1]; i-- }
		out[i] = { who, bus, level, rank, dx, dz, d, v: who.v }
	}
	for (const b of buses) add(b, true)
	for (const c of cars) if (c.on) add(c, false)
	return out
}

// 1898 (embankment1898.mjs): the carriages in earshot, nearest first: [{ who, level, dx, dz, d, v, beats }]. A pair
// at a trot sets down hooves every HOOF metres, the two horses a little out of step; beats: how far into the step just
// past, 0..1, each fell. went0: who -> metres gone when last asked (kept here)
const HOOF = 1.16
export function carriages(list, x, y, z, ground, went0, n = 4) {
	const out = []
	for (const who of list) {
		const dx = who.x - x, dz = who.z - z, d = Math.hypot(dx, dz, ground(who.x, who.z) + 0.8 - y), a = went0.get(who) ?? who.went, b = who.went, beats = []
		went0.set(who, b)
		if (d > 90) continue
		for (const lag of [0, 0.31]) for (let k = Math.floor(a / HOOF - lag) + 1; k <= b / HOOF - lag; k++) beats.push(((k + lag) * HOOF - a) / (b - a))
		out.push({ who, level: 1 / (1 + (d / 7) ** 1.6), dx, dz, d, v: who.v, beats })
	}
	return out.sort((p, q) => p.d - q.d).slice(0, n)
}

// distance from a point to the nearest of the coast's rings ([[x, z], ...])
export function shoreDistance(rings, x, z) {
	let best = Infinity
	for (const P of rings) for (let i = 1; i < P.length; i++) {
		const [ax, az] = P[i - 1], ex = P[i][0] - ax, ez = P[i][1] - az
		const t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))
		best = Math.min(best, (ax + ex * t - x) ** 2 + (az + ez * t - z) ** 2)
	}
	return Math.sqrt(best)
}
