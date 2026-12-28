// The GlobalBuildingAtlas houses, fetched, parsed and built into tiles off the page's main thread:
// ~175k footprints take the page ~0.8 s to build, a freeze just after the city first draws.
// Messages in: { fetch: url } (start downloading at once), then { proj, terrain, pitched } (build), then { near: key }
// for each detailed tile as the camera nears it (houseStream.mjs).
// Messages out: gbaTiler's { houses, far, keys }, or null if the file failed; then { key, tile } for each one asked for.
import { gbaTiler } from './gbaCore.mjs?v=6'
import { fetchGba } from './packed.mjs?v=4'
import { makeGround } from './groundSample.mjs?v=5'
import { makePalette, Rgb } from './palette.mjs?v=12'

let doc = null, tiler = null
const buffers = tiles => tiles.flatMap(t => [...(t.index ? [t.index.buffer] : []), ...t.attributes.map(([, a]) => a.array.buffer)])
onmessage = async ({ data: m }) => {
	if (m.fetch) { doc = fetchGba(m.fetch); return } // the binary file, or the JSON (packed.mjs)
	if (m.near) { const tile = tiler.near(m.near); postMessage({ key: m.near, tile }, tile ? buffers([tile]) : []); return }
	const d = await doc
	doc = null
	if (!d) { postMessage(null); return }
	const { KX, KY, LON0, LAT0 } = m.proj
	const proj = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0) * KY] // as the page's
	const ground = m.terrain ? makeGround(m.terrain.grid, m.terrain.data) : () => 0
	tiler = gbaTiler(d, proj, ground, makePalette(Rgb), m.pitched)
	const { houses, far, keys } = tiler
	tiler.far = null // the page's from here on; the houses are copied, both sides need them
	postMessage({ houses, far, keys }, buffers(far))
}
