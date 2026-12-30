// The satellite-traced houses' detailed tiles, built when the camera nears them (the worker in gbaWorker.mjs) and
// let go well behind it: the whole city's are 217 MB, a view needs some 40. Every tile's far version (roofs only)
// is there all along and stays until the detailed one has come. No three.js here: `show` and `drop` do that part.
// farTiles: meshes with userData.tile "i,j"; keys: every tile of the grid of `size` that has detail;
// build(key): a promise of the tile (null if empty); show(tile): its meshes, hidden; drop(mesh): off the scene and the GPU.
// origin: the corner of the grid. The detailed streets come and go the same way (streetWorker.mjs).
// Detail shows within `dist` (+ half the camera height), is asked for `ahead` m before that and dropped `keep` m beyond.
export function houseStream(farTiles, keys, { size, origin = [0, 0], dist, ahead = 800, keep = 2000, most = 2, build, show, drop }) {
	const tiles = new Map(), waiting = []
	const slot = k => { let t = tiles.get(k); if (!t) { const [i, j] = k.split(',').map(Number); tiles.set(k, t = { key: k, near: null, far: [], x0: origin[0] + i * size, z0: origin[1] + j * size, detail: false, asked: false, isFar: null, tries: 0, d: Infinity }) } return t }
	for (const m of farTiles) slot(m.userData.tile).far.push(m)
	for (const k of keys) slot(k).detail = true
	let force = null, asked = 0
	function ask(t) {
		t.asked = true; asked++
		new Promise(r => r(build(t.key))).then(r => { t.near = r ? show(r) : [] }, () => { if (++t.tries > 2) t.detail = false }) // no detail to be had: its roofs stay
			.then(() => { t.asked = false; t.isFar = null; asked-- })
	}
	const s = {
		force(v) { force = v; for (const t of tiles.values()) t.isFar = null }, // tests: every tile far (true), near (false), by distance (null)
		// true when a tile casting shadows switched (the shadow map is stale)
		update(cam) {
			const at = dist + Math.max(cam.y, 0) * 0.5
			let changed = false
			for (const t of tiles.values()) {
				t.d = force === null ? Math.hypot(Math.max(t.x0 - cam.x, 0, cam.x - t.x0 - size), Math.max(t.z0 - cam.z, 0, cam.z - t.z0 - size)) : force ? Infinity : 0
				if (t.near && t.d > at + ahead + keep) { for (const m of t.near) drop(m); t.near = null; t.isFar = null }
				t.late = t.detail && !t.near && t.d <= at
				const isFar = t.d > at || !t.near
				if (isFar === t.isFar) continue
				t.isFar = isFar
				for (const m of t.near || []) m.visible = !isFar
				for (const m of t.far) m.visible = isFar
				changed ||= [...t.near || [], ...t.far].some(m => m.castShadow)
			}
			while (asked < most) { // the nearest first; few at a time, so that a jump elsewhere is not behind a queue
				let next = null
				for (const t of tiles.values()) if (t.detail && !t.near && !t.asked && t.d <= at + ahead && (!next || t.d < next.d)) next = t
				if (!next) break
				ask(next)
			}
			if (waiting.length && !asked && ![...tiles.values()].some(t => t.detail && !t.near && t.d <= at)) for (const f of waiting.splice(0)) f()
			return changed
		},
		// resolves once an update finds every tile in range there
		settled: () => new Promise(r => waiting.push(r)),
		stats: () => { const T = [...tiles.values()]; return { tiles: T.length, near: T.filter(t => t.near).length, shown: T.filter(t => t.near && !t.isFar).length, asked, late: T.filter(t => t.late).length } }, // late: in range, but still roofs only
	}
	return s
}
