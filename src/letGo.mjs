// Phones: a reload builds the new city while the browser may still hold the old one, and the two together can be more
// than a phone lets a page have. So a page that is being left gives up its memory at once instead of waiting to be collected.

// frees an ArrayBuffer now, where the browser can (transfer: Safari 17.4); returns the bytes
export function freeBuffer(b) {
	if (!(b instanceof ArrayBuffer) || !b.byteLength || typeof b.transfer !== 'function') return 0
	const n = b.byteLength
	try { b.transfer(0) } catch { return 0 }
	return n
}

// every array the scene's geometry, instances and data textures hold; returns the bytes freed
export function freeScene(scene) {
	let n = 0
	const attr = a => { const x = a?.isInterleavedBufferAttribute ? a.data?.array : a?.array; if (x) n += freeBuffer(x.buffer) }
	scene.traverse(o => {
		const g = o.geometry
		if (g) { attr(g.index); for (const k in g.attributes) attr(g.attributes[k]) }
		attr(o.instanceMatrix); attr(o.instanceColor)
		for (const m of [o.material].flat()) for (const k in m) if (m[k]?.isDataTexture) { const d = m[k].image?.data; if (d) n += freeBuffer(d.buffer) }
	})
	return n
}

// parts(): { scene, renderer, workers }. gone: the page has let go and must not draw. Shown again after all (the back
// button), there is nothing left to show, so it loads afresh.
export function letGoOnLeave(parts, { win = window, doc = document, reload = () => location.reload() } = {}) {
	const state = { gone: false, bytes: 0 }
	win.addEventListener('pagehide', () => {
		if (state.gone) return
		state.gone = true
		const { scene, renderer, workers } = parts()
		for (const w of workers) try { w?.terminate() } catch { /* already ended */ }
		try { state.bytes = freeScene(scene) } catch { /* what was freed is freed */ }
		try { renderer.dispose(); renderer.forceContextLoss() } catch { /* the context was lost before */ }
	})
	const back = () => { if (state.gone) reload() }
	win.addEventListener('pageshow', back)
	doc.addEventListener('visibilitychange', () => { if (!doc.hidden) back() })
	return state
}
