// The Heydar Aliyev Center (Zaha Hadid Architects, 2012), from published elevations and sections, photos from every side and
// aerial imagery (looked at 2026-12-28, not copied or traced), on OSM's outline (relation 19380164); 74 m high.
//
// One white sheet. It stands 74 m high at the north corner over a full-height glass wall, sinks to a broad roof, bulges
// over the east corner and comes down to the plaza in folds with glass between them. To the south-west it rolls up again
// into the museum's great arch, glazed at its mouth, with a well between the two.
//
// The sheet is a smooth surface through measured heights (spec.points and the edge). The edge (spec.edge) runs round it:
// [s, d, top, foot, round, full], the sheet's height there, how far down the shell reaches (glass below that), over how many
// metres its shoulder rounds off, and the full height behind the shoulder where a free edge follows that round. Heights are good to two or three metres on the drawn sides; the folds are simplified.
import * as THREE from 'three'
import { plan } from './cityMosques.mjs?v=2'

const STEP = 1.5, WHITE = 0xeceeec

// a thin-plate surface through [s, d, h] points
export function surface(points) {
	const n = points.length, N = n + 3, U = r2 => r2 > 1e-9 ? r2 * Math.log(r2) / 2 : 0, q = points.map(([s, d]) => [s / 100, d / 100])
	const A = Array.from({ length: N }, (_, i) => { const r = new Float64Array(N + 1); if (i < n) { for (let j = 0; j < n; j++) r[j] = U((q[i][0] - q[j][0]) ** 2 + (q[i][1] - q[j][1]) ** 2) + (i === j ? 2e-4 : 0); r[n] = 1; r[n + 1] = q[i][0]; r[n + 2] = q[i][1]; r[N] = points[i][2] } else for (let j = 0; j < n; j++) r[j] = i === n ? 1 : q[j][i - n - 1]; return r })
	for (let c = 0; c < N; c++) {
		let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
		;[A[c], A[p]] = [A[p], A[c]]
		for (let r = 0; r < N; r++) if (r !== c) { const k = A[r][c] / A[c][c]; if (k) for (let j = c; j <= N; j++) A[r][j] -= k * A[c][j] }
	}
	const w = A.map((r, i) => r[N] / r[i])
	return (s, d) => { s /= 100; d /= 100; let h = w[n] + w[n + 1] * s + w[n + 2] * d; for (let i = 0; i < n; i++) h += w[i] * U((s - q[i][0]) ** 2 + (d - q[i][1]) ** 2); return h }
}
// the edge as a closed line of points about 2.6 m apart, smooth between the measured ones
export function edgeLine(E) {
	const out = [], n = E.length
	for (let i = 0; i < n; i++) {
		const [a, b, c, e] = [-1, 0, 1, 2].map(k => E[(i + k + n) % n]), l = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(1, Math.round(l / 2.6))
		for (let k = 0; k < m; k++) { const t = k / m, p = b.slice(0, 5).map((v, j) => j > 3 ? v + (c[j] - v) * t : 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - e[j]) * t * t + (3 * v - a[j] - 3 * c[j] + e[j]) * t * t * t)); p[3] = Math.max(0, p[3]); p[2] = Math.max(p[2], p[3] + 0.8); out.push(p) }
	}
	return out
}
const inside = (s, d, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > d) !== (R[j][1] > d) && s < (R[j][0] - R[i][0]) * (d - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c }
const nearest = (s, d, R, use = null) => { let m = Infinity, at = null; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; if (use && !use(a, b)) continue; const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((s - a[0]) * x + (d - a[1]) * y) / (x * x + y * y || 1))), l = Math.hypot(s - a[0] - x * t, d - a[1] - y * t); if (l < m) { m = l; at = a.map((v, k) => v + (b[k] - v) * t) } } return [m, at] }

export function heydarAliyevCenter(spec, proj, uNight, ground = null) {
	const { xz } = plan({ ...spec, level: [0, 0] }, proj, null), R = edgeLine(spec.edge), H = surface([...spec.edge.map(([s, d, top,,, full = top]) => [s, d, full]), ...spec.points])
	// the plaza slopes: the low parts follow it, the peak keeps its height
	const base = ground ? Math.min(...spec.ring.map(p => ground(...proj(...p)))) : 0, floor = (s, d) => ground ? Math.max(0, ground(...xz(s, d)) - base) : 0, up = (s, d, h) => h + floor(s, d) * Math.max(0, 1 - h / spec.h)
	const [ws, wd, wa, wb] = spec.well, W = Array.from({ length: 24 }, (_, i) => { const a = i / 12 * Math.PI; return [ws + Math.cos(a) * wa, wd + Math.sin(a) * wb] })
	const SHOULDER = 0.55, lip = e => e[4] > 0 ? e[3] + (e[2] - e[3]) * SHOULDER : e[2]
	const height = (s, d) => { const h = Math.max(0.6, H(s, d)), [l, e] = nearest(s, d, R, (a, b) => a[4] > 0 && b[4] > 0), r = e[4]; if (l >= r) return h; const k = l / r, f = SHOULDER + (1 - SHOULDER) * Math.sin(k * Math.PI / 2), b = Math.min(e[3], h); return b + (h - b) * f }

	const pos = [], at = [], idx = [], put = (s, d, y, kind, a, b) => { const [x, z] = xz(s, d); pos.push(x, y, z); at.push(kind, a, b); return pos.length / 3 - 1 }
	// the sheet: a grid, its outer points drawn in onto the edge's own points, so sheet and rim meet without gaps
	const lo = [0, 1].map(k => Math.min(...R.map(p => p[k])) - STEP / 2), n = [0, 1].map(k => Math.ceil((Math.max(...R.map(p => p[k])) - lo[k]) / STEP) + 2), id = [], ok = []
	for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
		let s = lo[0] + i * STEP, d = lo[1] + j * STEP, y, good = inside(s, d, R)
		if (!good) { const e = R.reduce((m, p) => Math.hypot(p[0] - s, p[1] - d) < Math.hypot(m[0] - s, m[1] - d) ? p : m); [s, d] = e; y = lip(e) } else { if (inside(s, d, W)) { good = false; [s, d] = nearest(s, d, W)[1] } y = height(s, d) }
		ok.push(good); id.push(put(s, d, up(s, d, y), 0, s, d))
	}
	const tri = (a, b, c) => idx.push(a, b, c), cell = (a, b, c, e) => { tri(a, b, c); tri(b, e, c) }
	for (let j = 0; j + 1 < n[1]; j++) for (let i = 0; i + 1 < n[0]; i++) { const k = j * n[0] + i, q = [k, k + 1, k + n[0], k + n[0] + 1]; if (q.some(v => ok[v])) cell(...q.map(v => id[v])) }
	// below the edge: shell down to its foot, then glass set back under it
	const area = R.reduce((a, p, i) => { const q = R[(i + 1) % R.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0), way = Math.sign(area)
	const back = (P, i, o, w = 1) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [P[i][0] - (b[1] - a[1]) / l * o * way * w, P[i][1] + (b[0] - a[0]) / l * o * way * w] }
	let run = 0
	const rim = R.map((e, i) => {
		const p = R[(i + 1) % R.length], g = floor(e[0], e[1]), f = e[3] > 0.05 ? up(e[0], e[1], e[3]) : g - 3, q = back(R, i, 1.8), t = up(e[0], e[1], lip(e)), m = 4
		const col = Array.from({ length: m + 1 }, (_, k) => put(e[0], e[1], t + (f - t) * k / m, 0, run, e[2] - k)), u = [put(e[0], e[1], f, 0, run, 0), put(...q, f + 0.3, 0, run, 1.8)], v = [put(...q, f + 0.4, 1, run, f - g), put(...q, g - 3, 1, run, -3)]
		// a strip tucked under the sheet, so no gap shows where the grid meets the edge
		const o = back(R, i, 1), under = put(...o, Math.min(up(...o, height(...o)), t) - 0.6, 0, run, e[2])
		run += Math.hypot(p[0] - e[0], p[1] - e[1]); return { col, u, v, under, open: e[3] > 0.3 }
	})
	rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; cell(a.under, b.under, a.col[0], b.col[0]); for (let k = 0; k + 1 < a.col.length; k++) cell(a.col[k], b.col[k], a.col[k + 1], b.col[k + 1]); if (a.open || b.open) { cell(a.u[0], b.u[0], a.u[1], b.u[1]); cell(a.v[0], b.v[0], a.v[1], b.v[1]) } })
	// doors in the glass, under a thin canopy: [s, d, width]
	for (const [s, d, wide] of spec.doors || []) {
		const i = R.reduce((m, p, k) => Math.hypot(p[0] - s, p[1] - d) < Math.hypot(R[m][0] - s, R[m][1] - d) ? k : m, 0), a = back(R, i, 1.5), n = back(R, i, 0.5), out = [n[0] - a[0], n[1] - a[1]], g = floor(...a)
		const P = (u, v, y, kind) => put(a[0] - out[1] * u + out[0] * v, a[1] + out[0] * u + out[1] * v, g + y, kind, u + wide / 2, y), h = wide / 2
		cell(P(-h, 0, 0, 2), P(h, 0, 0, 2), P(-h, 0, 3, 2), P(h, 0, 3, 2))
		for (const y of [3, 3.3]) cell(P(-h - 0.4, -0.3, y, 0), P(h + 0.4, -0.3, y, 0), P(-h - 0.4, 2.2, y, 0), P(h + 0.4, 2.2, y, 0))
		cell(P(-h - 0.4, 2.2, 3, 0), P(h + 0.4, 2.2, 3, 0), P(-h - 0.4, 2.2, 3.3, 0), P(h + 0.4, 2.2, 3.3, 0))
	}
	// the well's glass
	const bed = W.map(([s, d], i) => put(s, d, floor(s, d) + 6, 1, i * 0.3, 1.5)), w = W.map(([s, d], i) => { const y = up(s, d, height(s, d)); return [put(s, d, y, 1, i * 2.4, 12), put(s, d, floor(s, d), 1, i * 2.4, 0)] }); w.forEach((a, i) => { const b = w[(i + 1) % w.length]; cell(a[0], b[0], a[1], b[1]); if (i > 1) tri(bed[0], bed[i - 1], bed[i]) })

	const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aS', new THREE.Float32BufferAttribute(at, 3)); geo.setIndex(idx); geo.computeVertexNormals()
	const mesh = new THREE.Mesh(geo, skin(uNight, spec.h)); mesh.castShadow = mesh.receiveShadow = true
	return mesh
}

// white panels with fine joints; glass in a bond of long panes, lit from inside at night
function skin(uNight, top) {
	const mat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.42, metalness: 0, envMapIntensity: 0.6, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aS; varying vec3 vS; varying float vTall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vTall = position.y;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>
				uniform float uNight; varying vec3 vS; varying float vTall;
				float hHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
				float hLine(float x, float w) { float f = fwidth(x), d = abs(fract(x - 0.5) - 0.5); return (1.0 - smoothstep(w, w + max(f, 0.004), d)) * clamp(1.4 - 2.5 * f, 0.0, 1.0); }`)
			.replace('#include <color_fragment>', `#include <color_fragment>
				float glass = step(0.5, vS.x), row = floor(vS.z / 3.4); vec2 pane = vec2(vS.y / 1.7 + 0.5 * mod(row, 2.0), vS.z / 3.4);
				float bar = max(hLine(pane.x, 0.03), hLine(pane.y, 0.018));
				if (vS.x > 1.5) { pane = vec2(vS.y / 1.25, 0.5); bar = 1.4 * max(hLine(pane.x, 0.08), step(2.75, vS.z)); }
				if (glass > 0.5) diffuseColor.rgb = mix(vec3(0.045, 0.085, 0.12) * (0.8 + 0.5 * hHash(floor(pane))), vec3(0.3, 0.33, 0.35), bar * 0.7);
				else diffuseColor.rgb *= 1.0 - 0.2 * max(hLine(vS.z / 1.5, 0.02), 0.5 * hLine(vS.y / 4.5, 0.008));`)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, glass);')
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
				totalEmissiveRadiance += uNight * mix(vec3(0.62, 0.66, 0.74) * mix(0.34, 0.14, clamp(vTall / ${top.toFixed(1)}, 0.0, 1.0)), vec3(1.0, 0.8, 0.5) * (0.28 + 0.3 * hHash(floor(pane) + 3.0)) * (1.0 - 0.7 * bar), glass);`)
	}
	mat.customProgramCacheKey = () => 'heydarAliyevCenter'
	return mat
}
