// A portal carved as one solid offline (scripts/build_carved_portals.mjs), put where its plain version stands and drawn
// in the palace's stone (stoneKit.mjs): the walls in ashlar, what is carved plain, darker the deeper it lies.
import * as THREE from 'three'
import { ASHLAR, PLAIN, UNLIT, STONE, PALE, DARK } from './stoneKit.mjs?v=2'

const C = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b] }
// what a triangle is made of, by its number in the file: colour, the kit's kind, how much light reaches it
const KINDS = [[STONE, PLAIN, 1], [STONE, ASHLAR, 1], [PALE, PLAIN, 1], [PALE, PLAIN, 0.62], [DARK, UNLIT, 1], [0x9a6238, PLAIN, 1]].map(([c, o, k]) => [C(c), o, k])

// at, n, W: the middle of its face, the way it looks, its width, as in shirvanshahsCore.mjs; y: its court's level
export async function carvedPortal(url, { at, n, W }, y) {
	const r = await fetch(url)
	if (!r.ok) throw new Error('carved portal: ' + r.status)
	const buf = await r.arrayBuffer(), dv = new DataView(buf)
	if (dv.getUint32(0) !== 0x50525432) throw new Error('carved portal: bad header') // 'PRT2'
	const nv = dv.getUint32(4, true), nt = dv.getUint32(8, true), [field, niche, foot] = [12, 14, 16].map(i => dv.getUint16(i, true) / 1000), P = new Int16Array(buf, 20, nv * 3), from = Math.ceil((20 + nv * 6) / 4) * 4
	const I = nv < 65536 ? new Uint16Array(buf, from, nt * 3) : new Uint32Array(buf, from, nt * 3), kinds = new Uint8Array(buf, from + I.byteLength, nt)
	const pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9), col = new Float32Array(nt * 9), em = new Float32Array(nt * 9), aW = new Float32Array(nt * 9)
	const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = new THREE.Vector3(), corners = [a, b, c]
	const smooth = THREE.MathUtils.smoothstep, half = W / 2
	for (let t = 0; t < nt; t++) {
		corners.forEach((v, k) => v.fromArray(P, I[t * 3 + k] * 3).multiplyScalar(0.001))
		N.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize() // outwards, in the portal's own axes
		const across = Math.abs(N.x) > 0.999, [base, o, light] = KINDS[kinds[t]]
		const outside = (a.y + b.y + c.y) / 3 > niche + 1 || (across && Math.abs(a.x) > half - 0.002) || (a.z + b.z + c.z) / 3 > foot + 3 && N.z > 0.3
		// the mesh is turned about on its way into the scene (the portal's axes are left-handed there): its corners go in backwards
		for (const [k, v] of [[0, a], [1, c], [2, b]]) {
			const i = t * 9 + k * 3
			// how much of the sky it sees: less towards the niche's back and up under its head
			const shade = light * (outside ? 1 : 1 - 0.42 * smooth(v.y, field + 0.02, niche) * (0.6 + 0.4 * smooth(v.z, foot - 1.1, foot + 0.9)))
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
