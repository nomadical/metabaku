// Shapes shown only from close by are kept off the graphics card and out of the page while nobody is near: a worker holds them,
// packed to a fraction (awayWorker.mjs). They come back when the eye is within `come` metres of them and go again beyond `go`.
// While away a mesh has nothing to draw and userData.away is true: whoever shows it goes on showing its coarse version.
import * as THREE from 'three'

export function awayShapes({ come = 220, go = 420, most = 2 } = {}) {
	let worker = null, asked = 0
	const list = [], empty = sphere => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)); g.boundingSphere = sphere; return g }, at = new THREE.Vector3()
	try { worker = new Worker(new URL('./awayWorker.mjs?v=1', import.meta.url), { type: 'module' }) } catch { /* then everything simply stays */ }
	if (worker) worker.onmessage = ({ data: d }) => {
		const s = list[d.id]; if (s.asked) { s.asked = false; asked-- }
		if (d.error) { console.warn('away shapes:', d.error); s.lost = true; return }
		const g = new THREE.BufferGeometry(); g.boundingSphere = s.sphere
		s.parts.forEach(([name, itemSize, normalized], i) => { const a = new THREE.BufferAttribute(d.arrays[i], itemSize, normalized); a.onUpload(function () { this.array = null }); if (name) g.setAttribute(name, a); else g.setIndex(a) })
		s.mesh.geometry = g; s.mesh.userData.away = false
	}
	return {
		// mesh: one that stands still; its numbers are handed over, so call once nothing reads them any more
		send(mesh) {
			const g = mesh.geometry, A = [...Object.entries(g.attributes), ...(g.index ? [['', g.index]] : [])]
			if (!worker || A.some(([, a]) => !a.isBufferAttribute || !a.array || a.isInstancedBufferAttribute)) return false
			if (!g.boundingSphere) g.computeBoundingSphere()
			const id = list.length
			list.push({ mesh, sphere: g.boundingSphere, parts: A.map(([n, a]) => [n, a.itemSize, a.normalized]), asked: false, lost: false })
			worker.postMessage({ id, list: A.map(([, a]) => [a.array, a.itemSize]) }, [...new Set(A.map(([, a]) => a.array.buffer))])
			g.dispose(); mesh.geometry = empty(g.boundingSphere); mesh.userData.away = true
			return true
		},
		update(eye) {
			let next = null
			list.forEach((s, id) => {
				const d = at.copy(s.sphere.center).applyMatrix4(s.mesh.matrixWorld).distanceTo(eye) - s.sphere.radius
				if (!s.mesh.userData.away) { if (d > go) { s.mesh.geometry.dispose(); s.mesh.geometry = empty(s.sphere); s.mesh.userData.away = true } } else if (!s.asked && !s.lost && d < come && (!next || d < next.d)) next = { d, id, s }
			})
			if (next && asked < most) { next.s.asked = true; asked++; worker.postMessage({ ask: next.id }) }
		},
		get here() { return list.filter(s => !s.mesh.userData.away).length + ' of ' + list.length },
	}
}
