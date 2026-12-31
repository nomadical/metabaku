// Shapes in a thin form for far off (thinShape.mjs), and long ones cut into squares, each drawn only while in the picture.
// A worker makes them while the city already stands; until then, and where there are no workers, the whole shape is drawn.
import * as THREE from './three.mjs?v=1'

let worker = null, n = 0
const waiting = new Map(), free = function () { this.array = null }
const fail = why => { console.warn('thinWorker', why); worker?.terminate(); worker = false; waiting.clear() }
// g: a geometry that has not been drawn yet, its numbers are copied; o: what thinShape.mjs' shapes() takes besides; got([{ near, away }])
export function ask(g, o, got) {
	if (worker === false || typeof Worker === 'undefined') return
	try { worker ??= Object.assign(new Worker(new URL('./thinWorker.mjs?v=1', import.meta.url), { type: 'module' }), {
		onmessage: ({ data: d }) => { const f = waiting.get(d.id); waiting.delete(d.id); if (d.error) console.warn('thinWorker', d.error); else f(d.made.map(m => ({ near: m.near && geometry(m.near), away: geometry(m.away) }))); if (!waiting.size) { worker.terminate(); worker = null } },
		onerror: e => { e.preventDefault(); fail(e.message || 'did not start') },
	}) } catch (e) { return fail(e) }
	waiting.set(++n, got); worker.postMessage({ id: n, list: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, [a.array, a.itemSize, a.normalized]])), index: g.index?.array, ...o })
}
function geometry({ list, index }) {
	const g = new THREE.BufferGeometry(), keep = a => { a.onUpload(free); return a }
	for (const [k, a] of Object.entries(list)) g.setAttribute(k, new THREE.BufferAttribute(...a))
	g.setIndex(keep(new THREE.BufferAttribute(index, 1))); g.computeBoundingSphere(); Object.values(g.attributes).forEach(keep); return g
}

// mesh: stands still, its corners in the page's metres; from: metres from which it is thin; cell: corners this close are one
// -> { group, far(eye, zoom: above 1 for a wide lens, below for a long one) }
export function inCells(mesh, { size = 60, from = 190, cell = 0.12, spare = 0.01 } = {}) {
	const group = new THREE.Group(); let list = []; group.name = mesh.name; group.add(mesh)
	ask(mesh.geometry, { size, cell: [cell, cell, cell], both: mesh.material.side === THREE.DoubleSide, apart: 'color', spare }, made => {
		const add = (g, what) => { const m = new THREE.Mesh(g, mesh.material); m.name = mesh.name + what; m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; group.add(m); return m }
		list = made.map(o => { const near = add(o.near, '-near'), away = add(o.away, '-away'); away.visible = false; return { near, away, ...o.near.boundingSphere } })
		group.remove(mesh); mesh.geometry.dispose()
	})
	return {
		group,
		far(eye, zoom = 1) { for (const s of list) { const away = (s.center.distanceTo(eye) - s.radius) * zoom > (s.away.visible ? from - 10 : from); s.away.visible = away; s.near.visible = !away } },
	}
}
