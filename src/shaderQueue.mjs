// Shaders for what is added after the city is up (the downloaded landmarks). three.js builds a shader when something is
// first drawn and waits for it: flying up to a few new models stopped the picture for 50-130 ms. Here an object's
// shaders are built before it shows, a few milliseconds a frame, and finished off the main thread
// (KHR_parallel_shader_compile): first those for the light there is now, then, when nothing else waits, those for the rest
// of the day (states).
//   compile(mesh): renderer.compileAsync against the scene, in the light as it is
//   states: [{ enter() -> leave }], the lighting states to prepare for later
//   programs(): every shader program there is (renderer.info.programs). A built one still stops the picture when it is
//   first used: three.js then asks for its log and its uniforms, and the answer waits until the graphics process has
//   caught up, about 50 ms when it is behind. The first question pays for that, each one after it 0.2 ms. So all are
//   asked together, once built, at a moment when it has caught up (caughtUp(), a promise).
export function createShaderQueue({ compile, states, programs = () => [], caughtUp = async () => {}, budget = 4, now = () => performance.now() }) {
	const first = [], later = [], built = [] // [mesh, its object's entry] | [mesh, state] | entries whose programs are built, to show once those are asked
	const asked = new WeakSet()
	let asking = false, since = null // since: when the first of those not asked yet was seen
	const meshes = o => { const out = []; o.traverse(m => { if (m.material && (m.isMesh || m.isPoints || m.isLine || m.isSprite)) out.push(m) }); return out }
	let open = 0
	const finish = e => { open--; e.resolve(); for (const state of states) for (const m of e.list) later.push([m, state]) }
	// true: every program has been asked
	const ask = () => {
		const left = programs().filter(p => !asked.has(p))
		if (!left.length) { since = null; return true }
		since ??= now()
		if (asking || now() - since < 1000 && left.some(p => !p.isReady())) return false // the rest in a moment: one wait for all
		asking = true
		caughtUp().then(() => { for (const p of programs()) if (!asked.has(p) && p.isReady()) { asked.add(p); p.getUniforms(); p.getAttributes() } })
			.catch(err => console.warn('shaderQueue', err)).finally(() => { asking = false; since = null })
		return false
	}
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
			if (!ask()) return
			const t0 = now()
			for (const e of built.splice(0)) finish(e)
			while (first.length && now() - t0 < budget) {
				const [m, e] = first.shift()
				try { e.jobs.push(compile(m)) } catch (err) { console.warn('shaderQueue', err) }
				if (!--e.left) Promise.allSettled(e.jobs).then(() => built.push(e))
			}
			if (open || !later.length) return
			while (later.length && now() - t0 < budget) {
				const state = later[0][1], leave = state.enter()
				try { while (later.length && later[0][1] === state && now() - t0 < budget) { const [m] = later.shift(); if (attached(m)) compile(m) } } // gone meanwhile (joinAtlases): not needed
				catch (err) { console.warn('shaderQueue', err) } finally { leave() }
			}
		},
	}
}
