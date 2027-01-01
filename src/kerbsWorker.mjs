// Makes the pavements near the eye off the main thread (kerbsCore.mjs), a square of the city at a time as kerbs.mjs asks.
// Messages in: first { roadsUrl, detailUrl, LON0, LAT0, KX, KY, zones, bikesUrl }, then { i, j, houses, trees }.
// The answers: { i, j, cell } (cell null: no pavement there) or { i, j, error }.
import { fetchJSON } from './packed.mjs?v=4'
import { clearPaving } from './nizamiCore.mjs?v=6'
import { elevationProfiles } from './elevationCore.mjs?v=9'
import { kerbs } from './kerbsCore.mjs?v=1'

let ready = null
async function begin(m) {
	const [doc, detail, bikes] = await Promise.all([fetchJSON(m.roadsUrl), fetch(m.detailUrl).then(r => r.ok ? r.json() : {}).catch(() => ({})), fetch(m.bikesUrl).then(r => r.ok ? r.json() : null).catch(() => null)])
	if (!doc) throw new Error('roads failed to load')
	const proj = (lon, lat) => [(lon - m.LON0) * m.KX, -(lat - m.LAT0) * m.KY]
	clearPaving(doc); if (detail.oldCity) doc.oldCity = detail.oldCity // as streetWorker.mjs does
	return kerbs(doc, proj, elevationProfiles(doc, proj), { zones: m.zones, low: (bikes?.lanes || []).map(l => l.p.map(([a, b]) => proj(a, b))) }) // the bicycle lanes lie lower than a kerb's height
}
self.onmessage = async ({ data: m }) => {
	if (m.roadsUrl) { ready = begin(m); ready.catch(() => {}); return }
	try { const cell = (await ready).cell(m.i, m.j, m); self.postMessage({ i: m.i, j: m.j, cell }, cell ? [cell.pos, cell.nor, cell.aK, cell.aT, cell.idx, cell.gutter.pos, cell.gutter.a, cell.gutter.idx, cell.heights].map(a => a.buffer) : []) } catch (e) { self.postMessage({ i: m.i, j: m.j, error: String(e && e.stack || e) }) }
}
