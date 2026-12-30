// Keeps the shapes awayShapes.mjs sends off, packed small (cellPack.mjs), and gives them back when asked.
// Where a browser can't compress they are kept as they are.
// In: { id, list: [[array, itemSize]] } to keep, { ask: id } -> { id, arrays }
import { pack, unpack } from './cellPack.mjs?v=1'

const kept = new Map() // id -> the packed shape, or the promise of it
self.onmessage = async ({ data: m }) => {
	if (m.list) { const p = pack(m.list).catch(() => ({ plain: m.list.map(([a]) => a) })); kept.set(m.id, p); p.then(q => kept.set(m.id, q)); return }
	try { const q = await kept.get(m.ask), arrays = q.plain ? q.plain.map(a => a.slice()) : await unpack(q); self.postMessage({ id: m.ask, arrays }, arrays.map(a => a.buffer)) } catch (e) { self.postMessage({ id: m.ask, error: String(e) }) }
}
