// Makes an ordinary house's near walls off the main thread (streetFront.mjs), one at a time as streetFronts.mjs asks.
// Message in: { id, house }. The answer: { id, parts } or { id, error }.
import { streetParts } from './streetFront.mjs?v=4'
self.onmessage = ({ data: { id, house } }) => {
	try { const r = streetParts(house); self.postMessage({ id, parts: r }, [...new Set([r.relief.data.buffer, ...[r.stone, r.iron, r.glass].flatMap(o => Object.values(o).map(([a]) => a.buffer))])]) } catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }) }
}
