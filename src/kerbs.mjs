// The pavements near the eye: kerbs of separate stones over the road, slabs, dropped kerbs, trees' pits, hatches and gullies (laid out by
// kerbsCore.mjs in a worker), over the flat ones of streets.mjs. They rise out of those as somebody comes near (REACH) and sink again
// behind, so nothing jumps. up(x, z, y): how much higher than y one stands there just now, for the people. Not on phones or in light mode.
import * as THREE from 'three'
import { CELL, heightAt } from './kerbsCore.mjs?v=1'
import { NOISE } from './surfaceDetail.mjs?v=28'
import { surfaceKind } from './surfaceWeather.mjs?v=3'

const REACH = [54, 70], MAKE = 92, DROP = 150, SINK = 0.3, STEP = 4 // m: whole this near and gone beyond; made and let go; how far down they go
const near = `float kbNear = 1.0 - smoothstep(${REACH[0].toFixed(1)}, ${REACH[1].toFixed(1)}, distance((modelMatrix * vec4(position, 1.0)).xz, cameraPosition.xz));`
const rise = `#include <begin_vertex>\n{ ${near} transformed.y -= (1.0 - kbNear) * ${SINK}; }`

const BODY = `
	float u = vKb.x, a = vKb.y, kind = floor(vKb.z + 0.5), dist = length(vViewPosition), px = max(fwidth(u), fwidth(a));
	float grime = sdFbm(sdW.xz / 40.0), blot = sdNoise(sdW.xz / 1.7 + 4.0), fine = sdNoise(sdW.xz * 9.0), speck = sdNoise(sdW.xz * 70.0);
	vec2 lean = vec2(0.0); // how the surface leans, along and across the street
	vec3 c = diffuseColor.rgb; float rough = 0.9;
	if (kind < 2.5) {
		// slabs: [length, width], each row moved on by half of one
		vec2 size = kind < 0.5 ? vec2(0.6, 0.4) : kind < 1.5 ? vec2(0.5, 0.5) : vec2(0.2, 0.1);
		vec2 q = vec2(u, a) / size; float row = floor(q.y); if (kind < 0.5 || kind > 1.5) q.x += 0.5 * mod(row, 2.0);
		vec2 id = floor(q), f = (fract(q) - 0.5) * size, e = size * 0.5 - abs(f); // e: to the edges, m
		float r = sdHash(id * 0.731 + 3.7), r2 = sdHash(id * 1.37 + 11.1), blur = smoothstep(0.25, 0.9, px / size.y);
		float gap = kind < 0.5 ? 0.003 : kind < 1.5 ? 0.005 : 0.003, d = min(e.x, e.y);
		float joint = (1.0 - smoothstep(gap, gap + max(px, 0.002), d)) * min(1.0, gap * 2.2 / max(px, 0.001));
		float worn = 1.0 - smoothstep(gap, gap + 0.018, d);
		vec3 tone = kind < 0.5 ? mix(vec3(0.94, 0.95, 0.98), vec3(1.12, 1.08, 1.03), r) : kind < 1.5 ? vec3(0.93, 0.91, 0.86) * mix(0.86, 1.12, r) : mix(vec3(0.98, 0.94, 0.88), vec3(1.1, 0.9, 0.8), step(0.62, r)) * mix(0.84, 1.1, r2);
		c *= mix(tone, vec3(1.0, 0.98, 0.94), blur);
		if (kind < 0.5) c *= mix(1.0, 0.8 + 0.4 * speck, 1.0 - smoothstep(4.0, 14.0, dist)); // granite's grain
		// a slab now and then is cracked across, or newer than the rest
		if (kind < 1.5) {
			float way = (r2 - 0.5) * 1.4, line = abs(f.x + f.y * way + (sdNoise(sdW.xz * 14.0) - 0.5) * 0.06 + (r - 0.5) * 0.1);
			if (r2 > 0.93) c *= 1.0 - 0.55 * (1.0 - smoothstep(0.002, 0.002 + max(px, 0.002), line)) * (1.0 - blur);
			if (r > 0.965) c *= 1.16;
		}
		c *= mix(1.0, 0.42, joint * (1.0 - blur)) * mix(1.0, 0.9, worn * (1.0 - blur)) * mix(1.0, 0.94, blur);
		// each lies a little its own way, and its edges are rounded off
		lean = (vec2(r, r2) - 0.5) * 0.035 * (1.0 - blur);
		lean += sign(f) * vec2(1.0 - smoothstep(gap, gap + 0.006, e.x), 1.0 - smoothstep(gap, gap + 0.006, e.y)) * 0.3 * (1.0 - smoothstep(0.3, 1.0, px / 0.012));
		// trodden gum and drips; the dust of the kerb's side
		float gum = sdNoise(sdW.xz * 5.3 + 7.0); c *= 1.0 - 0.3 * smoothstep(0.86, 0.9, gum) * (1.0 - smoothstep(8.0, 20.0, dist));
		c *= mix(0.84, 1.07, grime) * mix(0.9, 1.06, blot) * mix(0.95, 1.05, fine);
		rough = kind < 0.5 ? 0.72 : 0.92;
	} else if (kind < 3.5) { // kerbstones: grey granite
		vec2 s = vec2(u, a + sdW.y * 1.3) + vKb.w * 7.0; // grain that runs on down the face
		c = vec3(0.345, 0.33, 0.305) * vKb.w * mix(0.8, 1.2, mix(0.5, sdNoise(s * 75.0), 1.0 - smoothstep(3.0, 10.0, dist))) * mix(0.86, 1.1, mix(blot, sdNoise(s * 8.0), 0.5));
		c *= mix(1.0, 0.7 + 0.2 * sdNoise(s * vec2(3.0, 9.0)), vFace); // splashed from the road
		rough = 0.74;
	} else if (kind < 4.5) { // cast iron, polished where it is trodden
		c = vec3(0.075, 0.07, 0.066) * vKb.w * mix(0.8, 1.25, fine) + vec3(0.05, 0.024, 0.01) * smoothstep(0.5, 0.8, blot); rough = 0.5;
	} else if (kind < 5.5) { // earth
		c = vec3(0.15, 0.115, 0.08) * vKb.w * mix(0.65, 1.3, fine) * mix(0.8, 1.2, speck); rough = 1.0;
	} else { c = vec3(0.03) * vKb.w; rough = 1.0; }
	diffuseColor.rgb = c; kbRough = rough; kbLean = lean;
`
function paving() {
	const m = new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.9, envMapIntensity: 0.3 })
	m.onBeforeCompile = sh => {
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; attribute vec4 aT; varying vec4 vKb; varying vec3 sdW, vAl; varying float vFace;')
			.replace('#include <begin_vertex>', rise + '\nvKb = aK; vAl = aT.xyz; vFace = 1.0 - clamp(normal.y * 1.4, 0.0, 1.0);')
			.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nsdW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vKb; varying vec3 sdW, vAl; varying float vFace; float kbRough; vec2 kbLean;\n' + NOISE)
			.replace('#include <color_fragment>', '#include <color_fragment>\n{' + BODY + '}')
			.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kbRough;')
			.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 kT = normalize(vec3(vAl.x, 0.0, vAl.y)); normal = normalize(normal + (viewMatrix * vec4(kT * kbLean.x + vec3(-kT.z, 0.0, kT.x) * kbLean.y, 0.0)).xyz); }')
	}
	m.customProgramCacheKey = () => 'kerbs'
	return surfaceKind(m, 'pave')
}
// what the water leaves along the kerb: dust, grit and dark
function dirt() {
	const m = new THREE.MeshStandardMaterial({ color: 0x2a251f, roughness: 1, transparent: true, depthWrite: false, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
	m.onBeforeCompile = sh => {
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aA; varying float vA, vN; varying vec3 sdW;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ ${near} vN = kbNear; } vA = aA;`).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nsdW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA, vN; varying vec3 sdW;\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
	{ float n = sdNoise(sdW.xz * 2.3), g = sdNoise(sdW.xz * 31.0); diffuseColor.a *= vN * clamp(vA * vA * (0.35 + 0.75 * n) * (0.75 + 0.5 * g), 0.0, 0.85); diffuseColor.rgb *= mix(0.6, 2.6, g * n); }`)
	}
	m.customProgramCacheKey = () => 'kerbs-dirt'
	return surfaceKind(m, 'off')
}

// setup: kerbsWorker.mjs's first message; houses(x0, z0, x1, z1): outlines there; trees: [[x, z], ...]
export function createKerbs({ scene, ground, setup, houses = () => [], trees = [] }) {
	const group = new THREE.Group(), cells = new Map(), stone = paving(), dust = dirt(), last = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3(), key = (i, j) => i * 65536 + j, woods = new Map()
	group.name = 'kerbs'; scene.add(group)
	for (const t of trees) { const k = key(Math.floor(t[0] / CELL), Math.floor(t[1] / CELL)), L = woods.get(k); if (L) L.push(t); else woods.set(k, [t]) }
	let worker = null, busy = false, dirty = true, on = false, failed = 0
	try {
		worker = new Worker(new URL('./kerbsWorker.mjs?v=1', import.meta.url), { type: 'module' }); worker.postMessage(setup)
		worker.onerror = e => { e.preventDefault(); console.warn('kerbsWorker', e.message); worker.terminate(); worker = null }
		worker.onmessage = ({ data: d }) => { busy = false; dirty = true; const c = cells.get(key(d.i, d.j)); if (d.error) { failed++; console.warn('kerbsWorker', d.error) } if (c) { c.state = 'here'; if (d.cell) show(c, d.cell) } }
	} catch (e) { console.warn('kerbs:', e.message); worker = null }
	function show(c, d) {
		const mesh = (attrs, idx, m) => { const g = new THREE.BufferGeometry(); for (const [n, a, s, norm] of attrs) g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); g.setIndex(new THREE.BufferAttribute(idx, 1)); const x = (c.i + 0.5) * CELL, z = (c.j + 0.5) * CELL, q = new THREE.Mesh(g, m); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(CELL / 2, ground(x, z), CELL / 2), CELL * 0.75 + 6); q.position.set(c.i * CELL, 0, c.j * CELL); q.receiveShadow = true; q.updateMatrixWorld(); return q }
		c.meshes = [mesh([['position', d.pos, 3], ['normal', d.nor, 4, true], ['aK', d.aK, 4], ['aT', d.aT, 4, true]], d.idx, stone)]; c.meshes[0].name = 'kerbs'
		if (d.gutter.idx.length) { const n = new Int8Array(d.gutter.a.length * 4); for (let i = 1; i < n.length; i += 4) n[i] = 127; const q = mesh([['position', d.gutter.pos, 3], ['normal', n, 4, true], ['aA', d.gutter.a, 1]], d.gutter.idx, dust); q.name = 'kerbs-dirt'; q.renderOrder = 1; c.meshes.push(q) }
		c.heights = d.heights; c.tris = (d.idx.length + d.gutter.idx.length) / 3; c.pits = d.pits; group.add(...c.meshes)
	}
	function drop(k, c) { for (const m of c.meshes || []) { group.remove(m); m.geometry.dispose() } cells.delete(k) }
	const away = (i, j, p) => Math.hypot(Math.max(0, i * CELL - p.x, p.x - (i + 1) * CELL), Math.max(0, j * CELL - p.z, p.z - (j + 1) * CELL))
	return {
		group, cells,
		update(camera, show = true) {
			const p = camera.position; eye.copy(p); on = show && !!worker && p.y - ground(p.x, p.z) < 60; group.visible = on
			if (!on || !dirty && Math.hypot(last.x - p.x, last.z - p.z) < STEP) return
			dirty = false; last.copy(p)
			for (const [k, c] of cells) { const d = away(c.i, c.j, p); if (d > DROP && c.state === 'here') drop(k, c); else for (const m of c.meshes || []) m.visible = d < REACH[1] + STEP }
			if (busy) return
			const ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL); let best = null, bd = MAKE
			for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) { const d = away(i, j, p); if (d < bd && !cells.has(key(i, j))) { bd = d; best = [i, j] } }
			if (!best) return
			const [i, j] = best, near = []; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) near.push(...woods.get(key(a, b)) || [])
			busy = true; cells.set(key(i, j), { i, j, state: 'asked' }); worker.postMessage({ i, j, houses: houses(i * CELL - 2, j * CELL - 2, (i + 1) * CELL + 2, (j + 1) * CELL + 2), trees: near })
		},
		// what was made before the satellite's houses came is made again: pavement would lie in them
		again() { for (const [k, c] of cells) if (c.state === 'here') drop(k, c); dirty = true },
		up(x, z, y) {
			if (!on) return 0
			const d = Math.hypot(x - eye.x, z - eye.z); if (d > REACH[1]) return 0
			const i = Math.floor(x / CELL), j = Math.floor(z / CELL), c = cells.get(key(i, j)), h = c?.heights ? heightAt(c, x, z) : 0; if (h <= y) return 0
			const t = Math.min(1, Math.max(0, (d - REACH[0]) / (REACH[1] - REACH[0]))); return (h - y) * (1 - t * t * (3 - 2 * t))
		},
		get counts() { const L = [...cells.values()]; return { here: L.filter(c => c.heights).length, busy, failed, triangles: L.reduce((a, c) => a + (c.meshes?.[0].visible ? c.tris : 0), 0), pits: L.reduce((a, c) => a + (c.pits || 0), 0) } },
	}
}
