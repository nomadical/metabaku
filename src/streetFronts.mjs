// The ordinary houses of the city near the eye, with walls like Nizami's: as somebody comes close a worker makes a house's
// walls in relief (streetFront.mjs, laid out by streetFrontCore.mjs), they stand before the painted ones while he is near, and go
// when he is well away. The nearest come first, and there are never more than MOST at once. Not on phones or in light mode.
import * as THREE from 'three'
import { stoneMaterial, glassMaterial, geometry, picture } from './reliefKit.mjs?v=6'
import { glassMaterial as shopGlass } from './nizami.mjs?v=11'
import { seenWalls, canFront, photoOf, LOOKS } from './streetFrontCore.mjs?v=3'
import { terrainMode } from './terrain.mjs?v=18'
import { surfaceKind } from './surfaceWeather.mjs?v=4'

const MAKE = 88, SHOW = 66, HIDE = 74, DROP = 125, MOST = 44, TRIS = 4e6, CELL = 48, STEP = 5 // m; houses; triangles; the grid's square; how far one goes before looking again
const grid = (size = CELL) => { const M = new Map(); return { M, put(x0, z0, x1, z1, v) { for (let i = Math.floor(x0 / size); i <= Math.floor(x1 / size); i++) for (let j = Math.floor(z0 / size); j <= Math.floor(z1 / size); j++) { const k = i * 65536 + j; M.has(k) ? M.get(k).push(v) : M.set(k, [v]) } }, at: (x, z) => M.get(Math.floor(x / size) * 65536 + Math.floor(z / size)) || [] } }
const box = P => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of P) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z) } return [a, b, c, d] }
const within = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }
const toLine = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }

// outlines: of every house, [[x, z], ...]; streets: lines; dressed: dress.mjs, whose stones go from a house while it stands here
export function createStreetFronts({ scene, ground, outlines, streets, dressed }) {
	const houses = [], near = grid(), solids = grid(24), lines = grid(24), shops = grid(), group = new THREE.Group(), last = new THREE.Vector3(1e9, 0, 0)
	const uFlood = { value: 0 }, uNight = { value: 0 }, uOn = { value: 0.5 }, uGlow = { value: 0.6 }, uUp = { value: 0.12 }, sold = shopGlass(uGlow, uUp, { value: new THREE.Vector2() })
	group.name = 'street-fronts'; scene.add(group); surfaceKind(sold, 'off')
	for (const P of outlines) solids.put(...box(P), P)
	for (const L of streets) for (let i = 1; i < L.length; i++) { const [a, b, c, d] = box([L[i - 1], L[i]]); lines.put(a - 4, b - 4, c + 4, d + 4, [L[i - 1], L[i]]) }
	const road = (x, z) => lines.at(x, z).some(([a, b]) => toLine(x, z, a, b) < 4)
	const hands = [], HANDS = Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 2) - 2)); let dirty = true, broken = false

	function house(b) { // what the worker needs, worked out once
		if (b.house) return b.house
		const seen = seenWalls(b.P, (x, z) => solids.at(x, z).some(Q => Q !== b.P && within(x, z, Q) && !(Q.length === b.P.length && Q[0][0] === b.P[0][0] && Q[0][1] === b.P[0][1])), road), mine = new Set(), [x0, z0, x1, z1] = box(b.P)
		for (const s of seen) if (s) { const { w } = s, n = Math.max(1, Math.ceil(s.b - s.a)); s.rise = Array.from({ length: n + 1 }, (_, i) => { const u = s.a + (s.b - s.a) * i / n; return ground(w.tx * u + w.nx * (w.out + 0.8), w.tz * u + w.nz * (w.out + 0.8)) - b.base }) }
		for (let i = Math.floor((x0 - 9) / CELL); i <= Math.floor((x1 + 9) / CELL); i++) for (let j = Math.floor((z0 - 9) / CELL); j <= Math.floor((z1 + 9) / CELL); j++) for (const s of shops.at((i + 0.5) * CELL, (j + 0.5) * CELL)) if (within(s.x, s.z, b.P) || b.P.some((p, k) => toLine(s.x, s.z, p, b.P[(k + 1) % b.P.length]) < 2.5)) mine.add(s)
		const C = new THREE.Color(), wall = b.photo ? b.wall.clone() : lit(b.wall, b.edges ? 0.98 : b.cls >= 8 ? LIGHT : 1.1), trim = C.copy(wall).lerp(PALE, 0.42).getHex(), foot = C.copy(wall).multiplyScalar(0.66).getHex()
		return b.house = { photo: b.photo, h: b.h, pitch: b.pitch, cls: b.cls, seed: b.seed, y: b.base, seen, flats: b.dressed?.flats, edges: b.edges || undefined, shops: [...mine].sort((a, b) => !!b.name - !!a.name), wall: wall.getHex(), trim, foot }
	}
	function show(b, parts) {
		const g = b.group = new THREE.Group(), map = { value: picture(parts.relief) }, stone = stoneMaterial(map, parts.END, uFlood, b.photo || b.cls === 8 || b.cls === 13 ? [0, 0, 0] : UNLIT, 0, parts.tall), glass = glassMaterial(map, parts.END, uNight, uOn, 0, 0, parts.tall); g.name = 'street-front'
		for (const [n, a, m] of [['stone', parts.stone, stone], ['iron', parts.iron, stone], ['glass', parts.glass, glass]]) if (a.position[0].length) { const q = new THREE.Mesh(geometry(a), m); q.name = n; q.receiveShadow = true; g.add(q) }
		b.gone = [() => map.value.dispose(), () => stone.dispose(), () => glass.dispose()]; surfaceKind(stone, 'off'); surfaceKind(glass, 'off')
		if (parts.shops.length) { const q = new THREE.Mesh(panes(parts.shops), sold); q.name = 'shops'; g.add(q) }
		if (parts.signs.length) { const { mesh, texture } = boards(parts.signs); g.add(mesh); b.gone.push(() => texture.dispose(), () => mesh.material.dispose()); b.lit = mesh.material }
		terrainMode(g, 'off'); b.tris = parts.triangles; g.visible = false; group.add(g)
	}
	function drop(b) { if (b.group) { group.remove(b.group); b.group.traverse(o => o.geometry?.dispose()); for (const f of b.gone) f(); b.group = b.lit = null } cover(b, false); b.state = 'none'; b.tris = 0 }
	function cover(b, on) { if (b.shown === on) return; b.shown = on; if (b.group) b.group.visible = on; if (b.bare) b.bare(on); else dressed?.bare(b.dressed, on ? new Set(b.house.seen.flatMap((s, i) => s ? [i] : [])) : null) }
	// the houses still to be made go to the workers, the nearest first
	function next() {
		while (!broken) {
			let hand = hands.find(h => !h.job); if (!hand && hands.length >= HANDS) return
			const b = houses.near?.find(b => b.state === 'none' && b.d < MAKE); if (!b) return
			const H = house(b); if (!H.seen.some(Boolean)) { b.state = 'failed'; continue }
			if (!hand) {
				const worker = new Worker(new URL('./streetFrontWorker.mjs?v=4', import.meta.url), { type: 'module' }); hands.push(hand = { worker, job: null }); const mine = hand
				worker.onerror = e => { e.preventDefault(); console.warn('streetFrontWorker', e.message); broken = true; for (const h of hands) h.worker.terminate() }
				worker.onmessage = ({ data }) => { const b = mine.job; mine.job = null; if (data.error) { console.warn('streetFrontWorker', data.error); b.state = 'failed' } else if (b.d > DROP) b.state = 'none'; else { b.state = 'here'; show(b, data.parts) } dirty = true }
			}
			hand.job = b; b.state = 'asked'; hand.worker.postMessage({ id: b.id, house: H })
		}
	}
	// the houses that come by the hundred thousand (gbaBuildings.mjs): only those of the squares round the eye are taken out of their lists
	let many = null; const AROUND = 4
	function around(p) {
		const ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL)
		for (let i = ci - AROUND; i <= ci + AROUND; i++) for (let j = cj - AROUND; j <= cj + AROUND; j++) { const k = i * 65536 + j, L = many.cells.get(k); if (!L) continue; many.cells.delete(k); for (const n of L) { const b = many.make(n); if (b.P.length < 3) continue; b.P.h = b.h; solids.put(...box(b.P), b.P); add(b, () => {}) } }
	}
	function add(b, bare) { if (!canFront(b.cls, b.h) || b.P.length < 3) return; const e = { ...b, id: houses.length, dressed: b, bare, state: 'none', d: 1e9, shown: false, tris: 0, house: null, group: null, gone: [] }; houses.push(e); near.put(...box(b.P), e) }
	return {
		group, houses,
		// the outlines of the houses in a square, as far as they are known by now
		outlines(x0, z0, x1, z1) { const S = new Set(); for (let x = x0; x < x1 + 24; x += 24) for (let z = z0; z < z1 + 24; z += 24) for (const P of solids.at(Math.min(x, x1), Math.min(z, z1))) S.add(P); return [...S] },
		// g: decodeGba's arrays; make(i): one of them as add() takes it
		addMany(g, make) { const cells = new Map(); for (let b = 0; b < g.n; b++) { const v = g.start[b] * 2, k = Math.floor(g.xz[v] / CELL) * 65536 + Math.floor(g.xz[v + 1] / CELL), L = cells.get(k); if (L) L.push(b); else cells.set(k, [b]) } many = { cells, make }; for (const b of houses) if (b.state === 'none') b.house = null; dirty = true },
		// a plain house as dress.mjs gets it
		add(b) { add(b) },
		// a house copied from photos (oldHouses.mjs): { P, h, base, r: its seed, lay }; from: metres of its foot that are not ours; bare(on): takes what hangs on it away, or back
		copy({ P, h, base, r, lay }, from, bare) { const photo = photoOf(lay, P, base, from); if (!photo) return false; const e = { P, h, base, seed: r, wall: new THREE.Color(lay.style.col || 0xcfc0a0), photo, bare, id: houses.length, state: 'none', d: 1e9, shown: false, tris: 0, house: null, group: null, gone: [] }; houses.push(e); near.put(...box(P), e); return true },
		// { kinds, shops }: data/street_shops.json
		stock(doc, proj) { let x = 0, y = 0; const S = doc.shops; for (let i = 0; i < S.length; i += 4) { x += S[i]; y += S[i + 1]; const [px, pz] = proj(x / 1e6, y / 1e6); shops.put(px, pz, px, pz, { x: px, z: pz, kind: doc.kinds[S[i + 2]], name: S[i + 3] }) } for (const b of houses) if (b.state === 'none') b.house = null },
		update(camera, night, hour, on = true) {
			uFlood.value = night * 0.55; uNight.value = night; uOn.value = hour < 1 ? 0.3 : hour < 6 ? 0.06 : hour < 8 ? 0.3 : 0.6; const open = hour >= 9 && hour < 22 ? 1 : 0.18; uGlow.value = (0.5 + 0.55 * night) * open; uUp.value = 0.12 + 0.2 * night
			const p = camera.position; on = on && p.y - ground(p.x, p.z) < MAKE; group.visible = on
			if (!on) { if (!last.off) { last.off = true; for (const b of houses.near || []) cover(b, false) } return }
			if (!dirty && !last.off && last.distanceTo(p) < STEP) return
			dirty = false; last.off = false; last.copy(p)
			if (many) around(p)
			const found = new Set(), zoom = Math.tan(camera.fov * Math.PI / 360) / 0.466
			for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const b of near.at(p.x + i * CELL, p.z + j * CELL)) found.add(b)
			for (const b of houses.near || []) if (!found.has(b)) { b.d = 1e9; if (b.state === 'here') drop(b) }
			const list = [...found]; for (const b of list) { let d = Infinity; for (let i = 0; i < b.P.length; i++) d = Math.min(d, toLine(p.x, p.z, b.P[i], b.P[(i + 1) % b.P.length])); b.d = Math.hypot(d, Math.max(0, p.y - b.base - b.h)) * Math.max(0.6, zoom) }
			list.sort((a, b) => a.d - b.d); houses.near = list
			let n = 0, t = 0; for (const b of list) { if (b.state !== 'here') continue; if (b.d > DROP || n >= MOST || t > TRIS) { drop(b); continue } n++; t += b.tris; cover(b, b.d < (b.shown ? HIDE : SHOW)) ; if (b.lit) b.lit.emissiveIntensity = 0.75 * night }
			// full up: the furthest make room for nearer ones still to be made
			const want = list.filter(b => b.state === 'none' && b.d < SHOW), here = list.filter(b => b.state === 'here')
			for (const w of want) { if (n < MOST && t < TRIS) break; const f = here.pop(); if (!f || f.d < w.d + 8) break; n--; t -= f.tris; drop(f) }
			if (n < MOST && t < TRIS) next()
		},
		get counts() { const L = houses.filter(b => b.state === 'here'); return { here: L.length, shown: L.filter(b => b.shown).length, triangles: L.reduce((a, b) => a + (b.shown ? b.tris : 0), 0), busy: hands.some(h => h.job), failed: houses.filter(b => b.state === 'failed').length } },
	}
}
const UNLIT = [-1, 1e4, 1] // stoneMaterial's wash for a house nobody floods with light: a faint glow off the street, the same all over
const PALE = new THREE.Color(0.84, 0.76, 0.62), LIGHT = 1.35 // the painted wall's shader lightens its colour; the stone's does not
const lit = (c, by) => { const k = Math.min(by, 0.82 / Math.max(c.r, c.g, c.b)); return c.clone().multiplyScalar(k) } // and never so pale that a lighter block has nowhere to go

// a quad each: its foot's left corner, along which way, how wide and high
function quads(list, more) {
	const pos = [], nor = [], extra = {}
	for (const q of list) { const [x, y, z, tx, tz, w, h] = q, C = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]; for (const [a, b] of C) { pos.push(x + tx * w * a, y + h * b, z + tz * w * a); nor.push(-tz, 0, tx); for (const [k, v] of Object.entries(more(q, a, b))) (extra[k] ||= []).push(v) } }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k].flat(), extra[k][0].length)); return g
}
const panes = list => quads(list, q => ({ aO: [q[0], q[1] - q[9], q[2]], aD: [q[3], q[4], q[5], 5], aK: [q[7], q[8]] })) // as nizami.mjs' own
function boards(list) { // the names, one under another in one picture
	const c = document.createElement('canvas'), W = 768, H = 96; c.width = W; c.height = H * list.length; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'
	list.forEach((s, i) => { const [back, ink] = LOOKS[s[8]], wide = Math.min(W, H * s[5] / s[6]); g.fillStyle = back; g.fillRect(0, i * H, W, H); g.fillStyle = ink; let px = 62; do g.font = `600 ${px}px "Helvetica Neue", Arial, sans-serif`; while (g.measureText(s[7]).width > wide - 24 && (px -= 3) > 16); g.fillText(s[7], W / 2, i * H + 51) })
	const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8
	let i = -1, was = null; const geo = quads(list, (q, a, b) => { if (q !== was) { was = q; i++ } const wide = Math.min(1, H * q[5] / q[6] / W); return { uv: [0.5 + (a - 0.5) * wide, 1 - (i + 1 - b) / list.length] } })
	const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texture, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0, roughness: 0.55 })); mesh.name = 'signs'; surfaceKind(mesh.material, 'off'); return { mesh, texture }
}
