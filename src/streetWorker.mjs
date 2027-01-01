// The streets off the main thread: their near and far geometry (streetsCore.streetArrays) is ~4 s of the
// start-up and needs only data, so it is built here from the first moment, while the page builds the rest.
// The roads and the Old City's outline are read here (the page reads them too: the second request comes from
// the cache), the bridges' profiles worked out again (elevationCore). Then, once the page has sent the
// terrain, both versions are draped here too (drapeCore: what terrain.drapeFine does on the page).
// Messages in: { roadsUrl, detailUrl, LON0, LAT0, KX, KY, far, near }, then { terrain: { on, grid, data, tol, farTol }, plazas }:
// plazas is the paving the page adds to the roads' own (parks paved between their lawns).
// The answer: { near, far, draped }, each version { asphalt, pave } typed arrays for streets.streetMeshes,
// or { error }.
// With terrain.cell (a tile's size in steps of the terrain's grid) the detailed version stays here instead, cut into tiles and,
// once there is time, packed (cellPack.mjs): the answer is { keys, far, draped }, and { near: key } gets { key, tile: [asphalt, pave] }.
import { fetchJSON } from './packed.mjs?v=4'
import { nearRoads, nearTest } from './nearCity.mjs?v=2'
import { clearPaving } from './nizamiCore.mjs?v=6'
import { streetArrays } from './streetsCore.mjs?v=8'
import { elevationProfiles } from './elevationCore.mjs?v=8'
import { makeGround } from './groundSample.mjs?v=5'
import { splitTiles } from './tileSplit.mjs?v=1'
import { packTile, unpackTile } from './cellPack.mjs?v=1'
import { curvature, tessellateArrays } from './drapeCore.mjs?v=6'

const buffers = a => [a.pos.buffer, a.idx.buffer, ...Object.values(a.attrs).map(([x]) => x.buffer)]
let gotTerrain
const terrain = new Promise(res => { gotTerrain = res })

// one ribbon set split where the ground curves, in place
function drape(a, t, tol) {
	const plain = { attributes: { position: { array: a.pos, itemSize: 3 }, ...Object.fromEntries(Object.entries(a.attrs).map(([n, [arr, s]]) => [n, { array: arr, itemSize: s }])) }, index: a.idx }
	const r = tessellateArrays(plain, null, t.ground, t.grid, t.K, tol, 2, false)
	if (!r) return
	a.pos = r.attributes.position.array; a.idx = r.index
	for (const n of Object.keys(a.attrs)) a.attrs[n] = [r.attributes[n].array, a.attrs[n][1]]
}

const cells = new Map() // "i,j" -> [asphalt, pave], each a tile of tileSplit.mjs or that packed, or null
function cut(near, grid) {
	for (const [i, part] of ['asphalt', 'pave'].entries()) {
		const a = near[part]; near[part] = null
		for (const t of splitTiles({ attributes: [['position', { array: a.pos, itemSize: 3 }], ...Object.entries(a.attrs).map(([n, [array, itemSize]]) => [n, { array, itemSize }])], index: a.idx }, grid)) { if (!cells.has(t.key)) cells.set(t.key, [null, null]); cells.get(t.key)[i] = t }
	}
}
async function answer(key) {
	try {
		const tile = await Promise.all((cells.get(key) || []).map(async t => {
			if (!t) return null
			const r = t.data ? await unpackTile(t) : t, n = r.attributes[0][1].array.length / 3, up = new Int8Array(n * 4)
			for (let i = 1; i < up.length; i += 4) up[i] = 127
			return { ...r, attributes: [r.attributes[0], ['normal', { array: up, itemSize: 4, normalized: true }], ...r.attributes.slice(1)] }
		}))
		self.postMessage({ key, tile }) // copied, not handed over: some may still wait to be packed
	} catch (e) { self.postMessage({ key, error: String(e) }) }
}

self.onmessage = async ({ data: m }) => {
	if (m.terrain) { gotTerrain(m); return }
	if (m.near && typeof m.near === 'string') { answer(m.near); return }
	try {
		const [doc, detail] = await Promise.all([
			fetchJSON(m.roadsUrl),
			fetch(m.detailUrl).then(r => r.ok ? r.json() : {}).catch(() => ({})),
		])
		if (!doc) throw new Error('roads failed to load')
		const proj = (lon, lat) => [(lon - m.LON0) * m.KX, -(lat - m.LAT0) * m.KY]
		if (m.near) nearRoads(doc, nearTest(proj, m.near.at, m.near.r)) // phones: as the page does
		clearPaving(doc) // as the page does (nizamiCore.mjs)
		if (detail.oldCity) doc.oldCity = detail.oldCity
		const elev = elevationProfiles(doc, proj)
		const { terrain: t, plazas = [] } = await terrain
		doc.plazas = [...doc.plazas || [], ...plazas]
		const T = t.on ? { grid: t.grid, ground: makeGround(t.grid, t.data), K: curvature(t) } : null
		// one version at a time, draped before the next is built: both at once took over 1 GB
		const make = (opts, tol) => { const s = streetArrays(doc, proj, elev, opts); if (T) for (const a of [s.asphalt, s.pave]) drape(a, T, tol); return s }
		const near = make({}, t.tol), far = m.far ? make({ far: true }, t.farTol) : null
		if (T && t.cell && far) {
			cut(near, { size: t.cell * t.grid.step, origin: [t.grid.x0, t.grid.z0] })
			self.postMessage({ keys: [...cells.keys()], far, draped: true }, far ? [...buffers(far.asphalt), ...buffers(far.pave)] : [])
			try { for (const c of cells.values()) for (let i = 0; i < 2; i++) if (c[i]) { const q = await packTile(c[i]); c[i] = q } } catch (e) { console.warn('street cells: not packed', e) } // they stay as they are
			return
		}
		self.postMessage({ near, far, draped: !!t.on }, [...buffers(near.asphalt), ...buffers(near.pave), ...(far ? [...buffers(far.asphalt), ...buffers(far.pave)] : [])])
	} catch (e) {
		self.postMessage({ error: String(e && e.stack || e) })
	}
}
