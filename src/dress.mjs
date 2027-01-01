// Lays the stone of dressCore.mjs on the walls of the plain blocks near the eye: a few shapes, each drawn many times over.
// Coming nearer, the pieces grow out of the wall, so that none appears at a stroke. Not on phones or in light mode.
import * as THREE from 'three'
import { wear } from './surfaceScan.mjs?v=2'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { dress, styleOf } from './dressCore.mjs?v=1'
import { terrainMode } from './terrain.mjs?v=18'

const REACH = 105, FINE = 32, CELL = 48, MOVED = 9 // m; FINE: arches and brackets are rounder nearer than that
// how many of each shape at most
const ROOM = { box: 14000, sill: 5000, course: 3500, cornice: 700, bracket: 1500, arch: 500, archFar: 1800, bracketFar: 6000, key: 1800, gable: 300, cooler: 700, pipe: 300, post: 120 }

// a shape without its back: that lies on the wall itself, and across a roof or a courtyard the two would flicker
function backless(g) {
	const p = g.attributes.position, keep = []
	for (let i = 0; i < p.count; i += 3) if (![0, 1, 2].every(k => Math.abs(p.getZ(i + k)) < 1e-6)) keep.push(i, i + 1, i + 2)
	for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, out = new Float32Array(keep.length * s); keep.forEach((v, j) => { for (let c = 0; c < s; c++) out[j * s + c] = a.array[v * s + c] }); g.setAttribute(k, new THREE.BufferAttribute(out, s)) }
	g.clearGroups()
	return g
}

// every shape: 1 wide about x = 0, 1 tall from y = 0, 1 out from the wall at z = 0
export function shapes() {
	const plain = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g }
	// a section [out, up] drawn along x, closed at its ends
	const mould = P => { const s = new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(z, y))); return plain(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.5, 0, 0)) }
	const round = (z0, y0, z1, y1, out, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return out ? [z0 + (z1 - z0) * Math.sin(a), y0 + (y1 - y0) * (1 - Math.cos(a))] : [z0 + (z1 - z0) * (1 - Math.cos(a)), y0 + (y1 - y0) * Math.sin(a)] })
	const box = plain(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0.5))
	const archOf = curveSegments => { const s = new THREE.Shape(), n = 1.16; s.absarc(0, 0, n, 0, Math.PI, false); s.absarc(0, 0, 1, Math.PI, 0, true); return plain(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments })) }
	const key = (() => { const s = new THREE.Shape([[-0.32, 0], [0.32, 0], [0.5, 1], [-0.5, 1]].map(p => new THREE.Vector2(...p))); return plain(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })) })()
	// a pediment: a raised rim round a sunk field
	const gable = (() => { const s = new THREE.Shape([[-0.5, 0], [0.5, 0], [0, 1]].map(p => new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[-0.33, 0.14], [0, 0.78], [0.33, 0.14]].map(p => new THREE.Vector2(...p)))); return mergeGeometries([plain(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })), plain(new THREE.ShapeGeometry(new THREE.Shape([[-0.4, 0.05], [0.4, 0.05], [0, 0.9]].map(p => new THREE.Vector2(...p)))).translate(0, 0, 0.35))]) })()
	const bracketOf = n => mould([[0, 0], [0.16, 0.02], [0.24, 0.14], ...round(0.24, 0.2, 0.86, 0.72, false, n), [1, 0.78], [1, 1], [0, 1]])
	const cooler = mergeGeometries([box, plain(new THREE.TorusGeometry(0.33, 0.02, 5, 24).scale(0.75, 1, 1).translate(-0.12, 0.5, 1.01)), plain(new THREE.TorusGeometry(0.18, 0.018, 5, 18).scale(0.75, 1, 1).translate(-0.12, 0.5, 1.01)), ...Array.from({ length: 6 }, (_, i) => plain(new THREE.BoxGeometry(0.22, 0.02, 0.03).translate(0.34, 0.2 + i * 0.12, 1.01))), ...[-0.35, 0.35].map(x => plain(new THREE.BoxGeometry(0.05, 0.05, 1.05).translate(x, -0.03, 0.5)))])
	const all = {
		box, arch: archOf(16), archFar: archOf(6), key, bracket: bracketOf(6), bracketFar: bracketOf(2), gable, cooler, sill: mould([[0, 0], [0.55, 0.1], [0.62, 0.36], [1, 0.45], [1, 0.86], [0, 1]]),
		course: mould([[0, 0], [0.3, 0.02], ...round(0.3, 0.12, 0.8, 0.52, true, 4), [1, 0.56], [1, 0.86], [0.88, 1], [0, 1]]),
		cornice: mould([[0, 0], [0.14, 0.02], [0.18, 0.18], [0.3, 0.2], [0.34, 0.34], ...round(0.4, 0.38, 0.78, 0.6, false, 6), [0.86, 0.64], [0.86, 0.8], ...round(0.88, 0.82, 1, 0.94, true, 4), [1, 1], [0, 1]]),
		pipe: plain(new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0.6)), post: plain(new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0)),
	}
	for (const k in all) backless(all[k])
	return all
}

export function createDress({ scene, ground }) {
	const houses = new Map(), group = new THREE.Group(), meshes = {}, uEye = { value: new THREE.Vector3() }, last = new THREE.Vector3(1e9, 0, 0); let made = false, dirty = true
	const pieces = new Map() // per house, what was worked out for it
	group.name = 'dress'
	function make() {
		made = true
		const mat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.02, envMapIntensity: 0.35, flatShading: true }); wear(mat, 'wall')
		mat.onBeforeCompile = sh => {
			sh.uniforms.uDressEye = uEye
			// far off a piece stands inside the wall and comes out as the eye nears
			sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uDressEye;')
				.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 dAt = instanceMatrix[3].xyz - uDressEye; transformed.z -= smoothstep(${(REACH * 0.66).toFixed(1)}, ${(REACH * 0.95).toFixed(1)}, length(dAt)) * (1.0 + 0.1 / length(instanceMatrix[2].xyz)); }`)
		}
		const S = shapes()
		for (const k in S) { const m = meshes[k] = new THREE.InstancedMesh(S[k], mat, ROOM[k]); m.name = `dress-${k}`; m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ROOM[k] * 3), 3); group.add(m) }
		terrainMode(group, 'off'); scene.add(group)
	}
	const C = new THREE.Color(), PALE = new THREE.Color(0.84, 0.78, 0.66), WHITE = new THREE.Color(0.72, 0.7, 0.66), DARK = new THREE.Color(0.16, 0.16, 0.17)
	const tint = (tone, wall) => tone === 'white' ? WHITE : tone === 'dark' ? DARK : tone === 'pale' ? C.copy(wall).lerp(PALE, 0.6) : C.copy(wall).multiplyScalar(0.97)
	// all of a house as rows: shape, 16 numbers of its place, 3 of its colour
	function worked(b) {
		let L = pieces.get(b)
		if (L) return L
		L = dress(b).filter(q => !b.bare?.has(q.wall.i)).map(q => {
			const { wall: w } = q, x = w.tx * q.u + w.nx * w.out, z = w.tz * q.u + w.nz * w.out, t = tint(q.tone, b.wall), at = q.part === 'post' ? q.d : 0, d = q.part === 'post' ? q.w : q.d
			// right-handed: across is up x out
			const rx = w.nz, rz = -w.nx, W = q.w
			return { part: q.part, x: x + w.nx * at, z: z + w.nz * at, m: [rx * W, 0, rz * W, 0, 0, q.h, 0, 0, w.nx * d, 0, w.nz * d, 0, x + w.nx * at, b.base + q.y, z + w.nz * at, 1], c: [t.r, t.g, t.b] }
		})
		pieces.set(b, L)
		return L
	}
	function lay(cam) {
		const n = {}; for (const k in meshes) n[k] = 0
		const near = new Set(), r = REACH + 40
		for (let i = Math.floor((cam.x - r) / CELL); i <= Math.floor((cam.x + r) / CELL); i++) for (let j = Math.floor((cam.z - r) / CELL); j <= Math.floor((cam.z + r) / CELL); j++) for (const b of houses.get(i + ',' + j) || []) near.add(b)
		for (const b of near) for (const q of worked(b)) {
			if (Math.abs(q.x - cam.x) > REACH || Math.abs(q.z - cam.z) > REACH) { if (q.part !== 'cornice' && q.part !== 'course' && q.part !== 'box') continue; if (Math.hypot(q.x - cam.x, q.z - cam.z) > REACH + q.m[0] ** 2 + q.m[2] ** 2) continue }
			const part = (q.part === 'arch' || q.part === 'bracket') && Math.hypot(q.x - cam.x, q.m[13] - cam.y, q.z - cam.z) > FINE ? q.part + 'Far' : q.part
			const m = meshes[part], i = n[part]; if (i >= ROOM[part]) continue
			m.instanceMatrix.array.set(q.m, i * 16); m.instanceColor.array.set(q.c, i * 3); n[part]++
		}
		for (const k in meshes) { const m = meshes[k]; m.count = n[k]; m.visible = n[k] > 0; for (const [a, s] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n[k] * s); a.needsUpdate = true } }
		for (const b of pieces.keys()) if (!near.has(b)) pieces.delete(b)
	}
	return {
		group,
		// a building as it goes into the city: { P, h, cls, seed, edges, wall: its colour, base: the height of its floor }
		add(b) {
			if (!styleOf(b.cls, b.h)) return
			const x = b.P.map(p => p[0]), z = b.P.map(p => p[1]), x1 = Math.floor(Math.max(...x) / CELL), z1 = Math.floor(Math.max(...z) / CELL)
			for (let i = Math.floor(Math.min(...x) / CELL); i <= x1; i++) for (let j = Math.floor(Math.min(...z) / CELL); j <= z1; j++) { const k = i + ',' + j; if (!houses.has(k)) houses.set(k, []); houses.get(k).push(b) }
		},
		// walls: those of a house that have their own stone now (streetFronts.mjs), or null
		bare(b, walls) { if (!walls && !b.bare) return; b.bare = walls; pieces.delete(b); dirty = true },
		update(cam, on) {
			on = on && cam.y - ground(cam.x, cam.z) < REACH
			if (made) group.visible = on
			if (!on) return
			if (!made) make()
			uEye.value.copy(cam)
			if (dirty || last.distanceTo(cam) > MOVED) { dirty = false; last.copy(cam); lay(cam) }
		},
		get counts() { return Object.fromEntries(Object.entries(meshes).map(([k, m]) => [k, m.count])) },
	}
}
