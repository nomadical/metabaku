// A portal carved as one solid offline (scripts/build_carved_portal.mjs), put where its plain version stands and drawn
// in the palace's stone (stoneKit.mjs): the walls in ashlar, what is carved plain, darker the deeper it lies.
import * as THREE from 'three'
import { ASHLAR, PLAIN, UNLIT, STONE, PALE, DARK } from './stoneKit.mjs?v=1'

const FIELD = 0.28, NICHE = 1.9 // m behind the face: the carved ground, the niche's back (as built)
const C = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b] }

// at, n, W, sill: the middle of its face, the way it looks, its width, as in shirvanshahsCore.mjs; y: its court's level
export async function carvedPortal(url, { at, n, W }, y) {
	const r = await fetch(url)
	if (!r.ok) throw new Error('carved portal: ' + r.status)
	const buf = await r.arrayBuffer(), dv = new DataView(buf)
	if (dv.getUint32(0) !== 0x50525431) throw new Error('carved portal: bad header') // 'PRT1'
	const nv = dv.getUint32(4, true), nt = dv.getUint32(8, true), P = new Int16Array(buf, 12, nv * 3), from = Math.ceil((12 + nv * 6) / 4) * 4
	const I = nv < 65536 ? new Uint16Array(buf, from, nt * 3) : new Uint32Array(buf, from, nt * 3)
	const pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9), col = new Float32Array(nt * 9), em = new Float32Array(nt * 9), aW = new Float32Array(nt * 9)
	const stone = C(STONE), pale = C(PALE), dark = C(DARK), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = new THREE.Vector3(), corners = [a, b, c]
	const smooth = THREE.MathUtils.smoothstep, half = W / 2
	for (let t = 0; t < nt; t++) {
		corners.forEach((v, k) => v.fromArray(P, I[t * 3 + k] * 3).multiplyScalar(0.001))
		N.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize() // outwards, in the portal's own axes
		const across = Math.abs(N.x) > 0.999, facing = Math.abs(N.y) > 0.999, depth = (a.y + b.y + c.y) / 3, mid = (a.z + b.z + c.z) / 3
		const outside = depth > NICHE + 1 || (across && Math.abs(a.x) > half - 0.002)
		const door = facing && depth > NICHE + 0.5 && depth < NICHE + 0.7, relief = facing && (Math.abs(depth - NICHE - 0.07) < 0.006 || Math.abs(depth - NICHE - 0.12) < 0.006 || depth < -0.01 || (depth > FIELD - 0.06 && depth < FIELD + 0.01 && mid > 5.7))
		const o = door ? UNLIT : (across || facing) && !relief && (outside || mid < 4.6 || depth < FIELD - 0.06) ? ASHLAR : PLAIN
		// the mesh is turned about on its way into the scene (the portal's axes are left-handed there): its corners go in backwards
		for (const [k, v] of [[0, a], [1, c], [2, b]]) {
			const i = t * 9 + k * 3
			// how much of the sky it sees: less in the ground of the relief, less towards the niche's back and up under its head
			const ground = relief && (Math.abs(v.y - FIELD) < 0.003 || Math.abs(v.y - NICHE - 0.12) < 0.003) ? 0.62 : 1
			const shade = ground * (outside ? 1 : 1 - 0.42 * smooth(v.y, FIELD + 0.02, NICHE) * (0.6 + 0.4 * smooth(v.z, 3.5, 5.5))), base = door ? dark : relief ? pale : stone
			pos.set([at[0] - n[1] * v.x - n[0] * v.y, y + v.z, at[1] + n[0] * v.x - n[1] * v.y], i)
			nor.set([-n[1] * N.x - n[0] * N.y, N.z, n[0] * N.x - n[1] * N.y], i)
			col.set([base[0] * shade, base[1] * shade, base[2] * shade], i)
			if (o.em) em.set(o.em, i)
			aW.set([o.k || 0, across ? v.y : v.x, v.z + y], i)
		}
	}
	const g = new THREE.BufferGeometry()
	for (const [k, A] of Object.entries({ position: pos, normal: nor, color: col, aEm: em, aW })) g.setAttribute(k, new THREE.BufferAttribute(A, 3))
	return g
}
