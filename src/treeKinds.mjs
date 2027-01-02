// What kind of tree each crown is that only the satellite photos know (groundLayers.buildTrees): nine in ten of the city's trees have
// no registered neighbour to take a species from (crownSpecies.mjs). A guess, drawn by lot from what the register has most of, among the kinds that
// can be as tall and as wide as the crown; trees of one grove are mostly of one kind, as they were planted. No three.js here.

// the kinds with leaves (leafTrees.mjs), in the order of their numbers
export const KINDS = ['pine', 'plane', 'cypress', 'olive', 'palm', 'shrub', 'elm', 'mulberry', 'ash', 'acacia']
// foliage [hue, saturation, lightness], as crownSpecies.mjs has it for these species
const GREEN = { pine: [0.265, 0.3, 0.105], plane: [0.26, 0.5, 0.14], cypress: [0.32, 0.4, 0.09], olive: [0.22, 0.16, 0.24], shrub: [0.27, 0.45, 0.14], elm: [0.26, 0.48, 0.135], mulberry: [0.25, 0.52, 0.15], ash: [0.27, 0.46, 0.14], acacia: [0.24, 0.46, 0.155] }
// how likely each is, by size: knee-high to 3.2 m, up to 9 m, above; the register's shares, in the villages' favour where low (olives, mulberries, figs)
const SHARES = {
	low: [['shrub', 0.34], ['olive', 0.3], ['mulberry', 0.36]],
	middle: [['pine', 0.34], ['mulberry', 0.24], ['olive', 0.17], ['acacia', 0.15], ['elm', 0.1]],
	high: [['pine', 0.45], ['elm', 0.2], ['ash', 0.19], ['plane', 0.1], ['acacia', 0.06]],
	narrow: [['cypress', 0.55], ['pine', 0.35], ['ash', 0.1]],
}
const lot = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
const draw = (list, t) => { for (const [k, p] of list) if ((t -= p) < 0) return k; return list[list.length - 1][0] }
const GROVE = 45 // m

// x, z: where it stands; h, r: its height and crown radius as drawn -> a name of KINDS
export function kindOf(x, z, h, r) {
	const list = SHARES[h < 3.2 ? 'low' : r < 0.2 * h + 0.3 && h > 4.5 ? 'narrow' : h < 9 ? 'middle' : 'high']
	// the grove's own lot, its edges uneven; one tree in four is something else
	const gx = Math.floor((x + 9 * Math.sin(z * 0.11)) / GROVE), gz = Math.floor((z + 9 * Math.sin(x * 0.13)) / GROVE)
	const kind = draw(list, lot(x, z) < 0.75 ? lot(gx, gz) : lot(z, x))
	return kind === 'olive' && h > 6.5 ? 'elm' : kind // no olive grows that tall here
}
export function greenOf(kind, x, z) { const [h, s, l] = GREEN[kind], k = lot(x * 0.7, z * 1.3); return [h + (k - 0.5) * 0.05, Math.min(1, s * 1.2), l * 1.08 * (0.88 + 0.24 * lot(z * 0.9, x * 1.1))] }
