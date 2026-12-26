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
export const STAIRS = [[3508.4, -14040], [3508.8, -14028.6], [3519, -14027.4], [3535, -14024.6], [3546, -14021.4]] // from the platform round to the hilltop
export const LETTERS = [[3525.6, -14018.6], [3525.6, -14003.8]] // read from the west: # at the north end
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
