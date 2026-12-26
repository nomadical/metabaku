// Shaders for what is added after the city is up (the downloaded landmarks). three.js builds a shader when something is
// first drawn and waits for it: flying up to a few new models stopped the picture for 50-130 ms. Here an object's
// shaders are built before it shows, a few milliseconds a frame, and finished off the main thread
// (KHR_parallel_shader_compile): first those for the light there is now, then, when nothing else waits, those for the rest
// of the day (states).
//   compile(mesh): renderer.compileAsync against the scene, in the light as it is
//   states: [{ enter() -> leave }], the lighting states to prepare for later; done(): they are through
export function createShaderQueue({ compile, states, done = () => {}, budget = 4, now = () => performance.now() }) {
	const first = [], later = [] // [mesh, its object's entry] | [mesh, state]
	const meshes = o => { const out = []; o.traverse(m => { if (m.material && (m.isMesh || m.isPoints || m.isLine || m.isSprite)) out.push(m) }); return out }
	let open = 0
	const finish = e => { open--; e.resolve(); for (const state of states) for (const m of e.list) later.push([m, state]) }
	const attached = m => { while (m.parent) m = m.parent; return m.isScene === true }
	return {
		get waiting() { return open }, // objects whose shaders aren't ready
		get later() { return later.length },
		// resolves when the objects can be drawn without waiting
		prepare(...objects) {
			const list = objects.flatMap(meshes)
			return new Promise(resolve => {
				const e = { list, left: list.length, jobs: [], resolve }
				open++
				if (list.length) for (const m of list) first.push([m, e]); else finish(e)
			})
		},
		// every frame
		update() {
			const t0 = now()
			while (first.length && now() - t0 < budget) {
				const [m, e] = first.shift()
				try { e.jobs.push(compile(m)) } catch (err) { console.warn('shaderQueue', err) }
				if (!--e.left) Promise.allSettled(e.jobs).then(() => finish(e))
			}
			if (open || !later.length) return
			while (later.length && now() - t0 < budget) {
				const state = later[0][1], leave = state.enter()
				try { while (later.length && later[0][1] === state && now() - t0 < budget) { const [m] = later.shift(); if (attached(m)) compile(m) } } // gone meanwhile (joinAtlases): not needed
				catch (err) { console.warn('shaderQueue', err) } finally { leave() }
			}
			if (!later.length) done()
		},
	}
}
