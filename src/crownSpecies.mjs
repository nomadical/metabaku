// Trees where satellite photos show them, with the species of the registered trees about them
// (scripts/build_crown_species.mjs), and what each species looks like. No three.js here: the script reads it too.

// full: height (m) of a full-grown city tree; r0 + r1 x trunk cm: crown radius (m); hsl: foliage
export const FORMS = {
	pine: { full: 14, r0: 0.6, r1: 0.075, hsl: [0.265, 0.3, 0.105] },
	cone: { full: 15, r0: 0.6, r1: 0.06, hsl: [0.34, 0.32, 0.11] },
	column: { full: 13, r0: 0.35, r1: 0.02, hsl: [0.32, 0.4, 0.09] },
	palm: { full: 9, r0: 1.5, r1: 0.015, hsl: [0.25, 0.42, 0.15] },
	broad: { full: 13, r0: 0.7, r1: 0.09, hsl: [0.26, 0.5, 0.14] },
	spreading: { full: 9, r0: 0.8, r1: 0.11, hsl: [0.25, 0.52, 0.15] },
	shrub: { full: 3.5, r0: 0.5, r1: 0.08, hsl: [0.27, 0.45, 0.14] },
}
const SILVER = [0.22, 0.16, 0.24]
// Latin genus -> [form, full height, foliage] (the last two where they differ from the form's)
const GENUS = {
	pinus: ['pine'], cedrus: ['cone', 18, [0.4, 0.2, 0.16]], picea: ['cone'], abies: ['cone'],
	// 'Mediterranean cypress' and 'Leylandi' stand in the register's Latin field
	mediterranean: ['column', 15], leylandi: ['column', 12], taxus: ['cone', 6], cupressus: ['column', 15], platycladus: ['column', 6], thuja: ['column', 6], juniperus: ['column', 5, [0.38, 0.2, 0.15]],
	populus: ['column', 20, [0.25, 0.45, 0.16]],
	palmae: ['palm', 9], arecaceae: ['palm', 9], phoenix: ['palm', 10], washingtonia: ['palm', 14], trachycarpus: ['palm', 6], chamaerops: ['palm', 3], butia: ['palm', 5], yucca: ['palm', 3],
	platanus: ['broad', 20], quercus: ['broad', 15], ulmus: ['broad', 14], fraxinus: ['broad', 14], acer: ['broad', 12],
	ailanthus: ['broad', 15], robinia: ['broad', 13], gleditsia: ['broad', 13], eucalyptus: ['broad', 18, [0.3, 0.2, 0.2]],
	tilia: ['broad', 14], magnolia: ['broad', 8], ziziphus: ['spreading', 7], photinia: ['shrub', 3], viburnum: ['shrub', 3], celtis: ['broad', 13], aesculus: ['broad', 14], juglans: ['broad', 13],
	morus: ['spreading', 9], melia: ['spreading', 9], albizia: ['spreading', 8], sophora: ['spreading', 11], styphnolobium: ['spreading', 11],
	salix: ['spreading', 10, [0.22, 0.45, 0.19]], ficus: ['spreading', 6], catalpa: ['spreading', 10], koelreuteria: ['spreading', 8],
	olea: ['spreading', 6, SILVER], elaeagnus: ['spreading', 6, SILVER],
	prunus: ['spreading', 6], malus: ['spreading', 5], pyrus: ['spreading', 7], cydonia: ['spreading', 4], eriobotrya: ['spreading', 5], diospyros: ['spreading', 7],
	acacia: ['spreading', 9], cercis: ['spreading', 6], cerasus: ['spreading', 6], maclura: ['spreading', 9], pistacia: ['spreading', 5], crataegus: ['spreading', 5], paulownia: ['spreading', 10],
	callistemon: ['shrub', 3], vitis: ['shrub', 2.5], rosmarinus: ['shrub', 1.2, SILVER], lavandula: ['shrub', 0.8, SILVER], agave: ['shrub', 1.2, SILVER],
	punica: ['shrub', 4], nerium: ['shrub', 3], ligustrum: ['shrub', 4], tamarix: ['shrub', 4, SILVER], laurus: ['shrub', 5], buxus: ['shrub', 1.5],
	pittosporum: ['shrub', 3], euonymus: ['shrub', 2.5], hibiscus: ['shrub', 3], lagerstroemia: ['shrub', 4], rosa: ['shrub', 1.5], cotinus: ['shrub', 4], vitex: ['shrub', 3],
}
export function speciesLook({ latin = '', category = '', kind = '' } = {}) {
	let [form, full, hsl] = GENUS[(latin || '').trim().toLowerCase().split(/\s+/)[0]] || [kind === 'Shrub' ? 'shrub' : /fruit/i.test(category || '') ? 'spreading' : 'broad']
	// privet, pomegranate, oleander... registered as a tree: grown on a trunk, not a bush
	if (form === 'shrub' && kind === 'Tree') { full ??= FORMS.shrub.full; form = 'spreading' }
	const F = FORMS[form]
	return { form, full: full ?? F.full, hsl: hsl ?? F.hsl, r0: F.r0, r1: F.r1 }
}

// can this species be a crown of that height and radius (m)? A cypress is never 5 m wide, nor a rose bush 10 m tall
export function speciesFits(species, h, r) {
	const look = speciesLook(species), narrow = { column: 0.25, cone: 0.35, palm: 0.45 }[look.form]
	return h <= look.full * 1.5 && (!narrow || r <= narrow * h + 0.5)
}

// trees: the crowns (groundLayers.decodeTrees); doc: data/crown_species.json. -> { doc: those with a species, in the
// register's format plus the crown's radius (inventoryTrees.mjs), rest: the others, as decodeTrees gives them }, or
// null when the file was made for another trees.bin. keep(x, z, r): false for those not to be drawn
export function crownTrees(trees, doc, unproj, keep = () => true) {
	if (!doc || doc.crowns !== trees.n) return null
	const known = new Uint8Array(trees.n), rows = [], rest = { n: 0, x: [], z: [], h: [], r: [] }
	let i = 0
	doc.at.forEach((step, j) => {
		i += step; known[i] = 1
		if (keep(trees.x[i], trees.z[i], trees.r[i])) rows.push([null, ...unproj(trees.x[i], trees.z[i]), doc.s[j], trees.h[i], null, null, 0, trees.r[i]])
	})
	for (let k = 0; k < trees.n; k++) if (!known[k]) { rest.x.push(trees.x[k]); rest.z.push(trees.z[k]); rest.h.push(trees.h[k]); rest.r.push(trees.r[k]); rest.n++ }
	return { doc: { species: doc.species, conditions: [null], trees: rows }, rest }
}
