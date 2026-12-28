// Phones and light mode: only the city within a few km of the centre. A phone's browser closes a page that takes too much memory, and
// the whole of Baku peaks at 2-3 GB while it is being built. What lies outside is taken out of the documents before
// anything is built from them, so every layer agrees on where the city ends; the sea, the ground, the metro and the
// bus routes stay whole. No three.js: the street worker cuts the roads the same way (streetWorker.mjs).

// how far from the centre, in metres; ?near=<km> to try others, ?near=0 for the whole city
export const NEAR = 6000
export function nearChoice({ search = '', small = false }) {
	const asked = new URLSearchParams(search).get('near'), km = Number(asked)
	if (asked !== null && asked !== '' && Number.isFinite(km) && km >= 0) return km * 1000 || Infinity
	return small ? NEAR : Infinity
}

// is any of a line's or outline's points within r of the centre? A road is kept whole or left out whole: cut, it
// would lose the junctions its lanes and kerbs are worked out from
const touches = (pts, inside) => { for (const p of pts) if (inside(p[0], p[1])) return true; return false }

// proj: (lon, lat) -> [x, z] in metres; at: the centre, [x, z]
export function nearTest(proj, [cx, cz], r) {
	return (lon, lat) => { const [x, z] = proj(lon, lat); return (x - cx) ** 2 + (z - cz) ** 2 <= r * r }
}

const keep = (list, test) => (Array.isArray(list) ? list.filter(test) : list)

// each takes the document and changes it in place, so the parts left out are let go
export function nearRoads(doc, inside) {
	for (const k of ['roads', 'minor', 'paths', 'tunnels']) doc[k] = keep(doc[k], w => touches(w.p, inside))
	doc.plazas = keep(doc.plazas, a => touches(a.r, inside))
	for (const k of ['crossings', 'signals']) doc[k] = keep(doc[k], p => inside(p[0], p[1]))
	return doc
}
export function nearBuildings(doc, inside) { doc.buildings = keep(doc.buildings, b => touches(b.r, inside)); return doc }
export function nearGreen(doc, inside) {
	doc.parks = keep(doc.parks, a => touches(a.r, inside))
	doc.trees = keep(doc.trees, p => inside(p[0], p[1]))
	return doc
}
// the satellite trees as decodeTrees gives them: { n, x, z, h, r }, in metres
export function nearTrees(t, [cx, cz], r) {
	const at = []
	for (let i = 0; i < t.n; i++) if ((t.x[i] - cx) ** 2 + (t.z[i] - cz) ** 2 <= r * r) at.push(i)
	const pick = a => Float32Array.from(at, i => a[i])
	return { n: at.length, x: pick(t.x), z: pick(t.z), h: pick(t.h), r: pick(t.r) }
}
