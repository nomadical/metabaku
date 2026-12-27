// What a part of the city is called: the Old City inside its walls, else the nearest district (data/districts.json) or
// metro station, by which people in Baku say where they are. No three.js here.
const R = { metro: 650, district: 1700 } // m: how far a name reaches
const inside = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) s = !s; return s }

// places: [name, x, z, 'metro' | 'district']; oldCity: its outline in metres
export function createAreas(places, oldCity) {
	let now = null, since = 0
	const far = (p, x, z) => Math.hypot(p[1] - x, p[2] - z) / R[p[3]]
	function at(x, z) {
		if (oldCity && inside(x, z, oldCity)) return 'İçərişəhər'
		let best = null, b = 1
		for (const p of places) { const d = far(p, x, z); if (d < b) { b = d; best = p } }
		// along a border the name stays until the next one is clearly nearer
		const own = now && best && best[0] !== now && places.find(p => p[0] === now)
		return own && far(own, x, z) < 1 && far(own, x, z) - b < 0.12 ? now : best ? best[0] : null
	}
	return { at, // the name of a place just come into (for a second at least), once; else null
		enter(x, z, dt) {
			const a = at(x, z)
			if (a === now) { since = 0; return null }
			since += dt
			if (since < 1) return null
			now = a; since = 0
			return a
		} }
}
