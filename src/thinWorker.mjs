// Makes the thin forms of shapes, and cuts long ones into squares (thinShape.mjs), off the main thread: Nizami's took it 0.6 s.
// In: { id, ... what shapes() takes }. Out: { id, made: what it gives } or { id, error }.
import { shapes } from './thinShape.mjs?v=1'

self.onmessage = ({ data: m }) => {
	try { const made = shapes(m); self.postMessage({ id: m.id, made }, made.flatMap(o => [o.near, o.away]).filter(Boolean).flatMap(p => [p.index.buffer, ...Object.values(p.list).map(([a]) => a.buffer)])) } catch (e) { self.postMessage({ id: m.id, error: String(e && e.stack || e) }) }
}
