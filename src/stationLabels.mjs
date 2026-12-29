// Which metro station names show. From above they are the map's; down in the streets they were a row of plates across
// the houses, the whole network at once, so there only the station one is nearly at has its name.
// No three.js: scripts/test_station_labels.mjs runs it on its own.
const ease = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t) }

// how far off a name still shows, for a camera this high over the ground (m): 150 on foot, the whole city from 500 up
export const reach = height => 150 + 29850 * ease(height, 40, 500) ** 2

// names: [{ x, y, w, d }]: centre and width on the screen (px), distance (m); null for one behind the camera.
// Returns which show: within reach, and where two would lie over each other the nearer one. One that showed already (was)
// keeps its place against a slightly nearer one, so names don't flicker as the view turns
export function pickNames(names, height, was = []) {
	const far = reach(height), out = names.map(() => false), put = []
	const rank = names.map((n, i) => n && n.d < far * (was[i] ? 1.1 : 1) ? { n, i, k: n.d * (was[i] ? 0.8 : 1) } : null).filter(Boolean).sort((a, b) => a.k - b.k)
	for (const { n, i } of rank) if (!put.some(p => Math.abs(p.x - n.x) < (p.w + n.w) / 2 + 6 && Math.abs(p.y - n.y) < 26)) { out[i] = true; put.push(n) }
	return out
}
