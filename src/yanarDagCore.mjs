// Yanar Dağ's layout, shared by its ground (scripts/build_yanar_dag_terrain.mjs) and its model (yanarDag.mjs). No
// three.js here. Scene metres [x east, z south] from 49.85 E, 40.375 N; heights absolute, over the bay.
// Lines are traced on Esri World Imagery, forms read off Wikimedia Commons photos of 2016-2024 (both reference only).
// No heights are surveyed: the rock over the flames is judged against the people before it (the Geological Survey gives
// the scarp 2-4 m, photos show some 4.5 m at the fire), the road's and the hill's surroundings are SRTM's 30 m ground.
export const PLAZA_Y = 91.6, ROAD_Y = 96
export const PLAZA = [[3492, -14033], [3497.5, -14031], [3501.2, -14030], [3501.6, -14022], [3500, -14013.5], [3496.5, -14007], [3491.5, -14003.2], [3490.5, -14004], [3486, -14011.8], [3486, -14024.2]]
// the foot of the scarp from south to north, then up the gully; the hill is on its right (east). x, z, height, how
// high the bare rock stands over it
export const FOOT = [[3489, -13993, 93.6, 1], [3493.5, -14002.5, 91.8, 2.6], [3498, -14006.5, 91.6, 3.7], [3501.6, -14013, 91.6, 4.5], [3503.2, -14022, 91.6, 4.6], [3503, -14031, 91.5, 4.2], [3504.5, -14041, 91.2, 3.6], [3508, -14052, 90.8, 3], [3515, -14064, 90.3, 2.6], [3525, -14074.5, 89.7, 2.2], [3536, -14083, 89.2, 1.6], [3548, -14093, 88.8, 0.9]]
export const FLAMES = [18.5, 34] // metres along FOOT between which it burns
export const SEATS = [ // blocks of eight rows: the top edge, the bottom edge
	[[[3484, -14036.3], [3478.2, -14027]], [[3492, -14033], [3486.6, -14025.4]]],
	[[[3478, -14025], [3479.4, -14011.6]], [[3486, -14024], [3486, -14012.4]]],
	[[[3480.2, -14009], [3484.6, -13998.6]], [[3486.6, -14010.8], [3490.6, -14004]]]]
export const WINGS = [ // the visitor centre: the two corners by the seats first
	[[3481, -14039], [3475, -14027], [3462.5, -14026.4], [3467, -14045]],
	[[3474.4, -14025.6], [3474, -14017], [3462.4, -14006.4], [3457.4, -14024.8]],
	[[3475.6, -14013], [3483, -13998.6], [3475, -13989.4], [3461, -14003.6]]]
export const BRIDGE = [[3485.5, -14043.8], [3508, -14044.6]], DECK_Y = 96.7
export const PLATFORM = [[3507.2, -14048.4], [3513.6, -14048.4], [3514, -14040], [3507.6, -14039.8]]
export const STAIRS = [[3508.4, -14040, 96.72], [3508.8, -14028.6, 96.65], [3519, -14027.4, 98.1], [3535, -14024.6, 100.58], [3540.5, -14023, 100.9], [3546, -14021.4, 100.55]] // from the platform round to the hilltop; x, z, height, a little over the ground
export const LETTERS = [[3525.6, -14018.6], [3525.6, -14003.8]] // read from the west: # at the north end
export const LETTERS_Y = 99.27, LETTERS_H = 2.3 // their foot
export const TERRACE = [3480.8, -14078.5, 8.4] // the round paved place north of the centre
// points at even steps along FOOT: [x, z, height, rock, s]
export function footAt(step) {
	const out = []; let s = 0, next = 0
	for (let i = 1; i < FOOT.length; i++) { const a = FOOT[i - 1], b = FOOT[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; next <= s + l; next += step) { const t = (next - s) / l; out.push([...a.map((v, k) => v + (b[k] - v) * t), next]) } s += l }
	return out
}
// nearest place of the foot line: d from it (positive on the hill's side), its height and rock there
export function toFoot(x, z) {
	let best = { d: Infinity }, s = 0
	for (let i = 1; i < FOOT.length; i++) {
		const a = FOOT[i - 1], b = FOOT[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
		if (d < Math.abs(best.d)) best = { d: d * (dx * (z - a[1]) - dz * (x - a[0]) > 0 ? 1 : -1), y: a[2] + (b[2] - a[2]) * t, rock: a[3] + (b[3] - a[3]) * t, s: s + l * t, end: (i === 1 && t === 0) || (i === FOOT.length - 1 && t === 1) }
		s += l
	}
	return best
}

// ---------- the parts one stands on or walks into, for the model and for walk mode ----------
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
// a strip w wide along a-b
export const strip = (a, b, w) => { const l = len(a, b), x = -(b[1] - a[1]) / l * w / 2, z = (b[0] - a[0]) / l * w / 2; return [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]] }
const side = d => { const [a, b] = BRIDGE, l = len(a, b), n = [-(b[1] - a[1]) / l * d, (b[0] - a[0]) / l * d]; return [a, b].map(p => [p[0] + n[0], p[1] + n[1]]) }
export const POST_R = 0.13, POSTS = [0.3, 0.68].flatMap(k => [-0.7, 0.7].map(d => mix(...side(d), k))) // the posts under the bridge
export const RAIL = 0.9, RAIL_H = 1.13 // the rails' distance from the bridge's middle, their height
// round the platform they leave the bridge's end and the stairs' head open
export const RAILS = [side(-RAIL), side(RAIL), [PLATFORM[0], PLATFORM[1]], [PLATFORM[1], PLATFORM[2]], [PLATFORM[2], [3509.7, -14039.87]], [PLATFORM[0], [3507.3, -14045.7]], [[3507.5, -14043.4], PLATFORM[3]]]
export const ABUTMENT = [[3481.5, -14045.4], [3485.7, -14045], [3485.7, -14042.4], [3481.5, -14040.8]]
// four steps up to it from the west: [outline, height]
export const LANDING = [0, 1, 2, 3].map(i => [[[3481.6, -14045.4], [3481.6, -14041.9], [3480.9 - i * 0.4, -14041.9], [3480.9 - i * 0.4, -14045.4]], DECK_Y - 0.25 * (i + 1)])
export const treads = () => STAIRS.slice(1).flatMap((q, i) => { const p = STAIRS[i], n = Math.ceil(len(p, q) / 0.6); return Array.from({ length: n }, (_, j) => ({ P: strip(mix(p, q, j / n), mix(p, q, (j + 1) / n), 1.9), y: p[2] + (q[2] - p[2]) * (j + 0.5) / n })) }).concat({ P: [[3507.86, -14028.5], [3509.75, -14028.6], [3509.6, -14026.6], [3507.86, -14026.4]], y: 96.6 }) // and the landing where they turn
export const ROWS = 8, SEAT_TOP = ROAD_Y + 0.1
export const rows = () => SEATS.flatMap(([A, B]) => Array.from({ length: ROWS }, (_, i) => ({ P: [mix(A[0], B[0], i / ROWS), mix(A[1], B[1], i / ROWS), mix(A[1], B[1], (i + 1) / ROWS), mix(A[0], B[0], (i + 1) / ROWS)], y: SEAT_TOP + (PLAZA_Y + 0.12 - SEAT_TOP) * i / ROWS })))
export const walls = W => { const c = W.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]); return W.map(p => mix(p, c, 0.13)) } // a wing's walls, in under its roof
// the solids, heights over the plaza's ground at `on` (cityDetail.mjs: walkColliders)
export function yanarDagSolids() {
	const out = [], on = [3494, -14020], add = (P, bottom, top) => out.push({ P, holes: [], bottom: bottom - PLAZA_Y, top: top - PLAZA_Y, on })
	add(PLAZA, PLAZA_Y - 1, PLAZA_Y + 0.12)
	add(strip(...BRIDGE, 2), DECK_Y - 0.5, DECK_Y); add(ABUTMENT, ROAD_Y - 2, DECK_Y); add(PLATFORM, 91, DECK_Y + 0.02)
	for (const [x, z] of POSTS) add([[x - POST_R, z - POST_R], [x + POST_R, z - POST_R], [x + POST_R, z + POST_R], [x - POST_R, z + POST_R]], PLAZA_Y - 3, DECK_Y - 0.4)
	for (const [P, y] of LANDING) add(P, ROAD_Y - 2, y)
	for (const r of RAILS) add(strip(...r, 0.1), DECK_Y, DECK_Y + RAIL_H)
	for (const { P, y } of treads()) add(P, y - 3, y)
	for (const { P, y } of rows()) add(P, PLAZA_Y - 1.2, y)
	for (const W of WINGS) add(walls(W), ROAD_Y - 1, ROAD_Y + 5)
	add(strip(...LETTERS, 0.6), LETTERS_Y - 1.4, LETTERS_Y + LETTERS_H)
	return out
}
