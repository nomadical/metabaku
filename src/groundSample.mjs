// ground(x, z): the terrain height under a point, the same lookup as the shader's terrainH: on the two triangles the
// ground mesh draws each grid cell with (terrainLod.mjs), not bilinearly. On steep, twisted cells the two part by up to
// metres, and the ground came up through the parks and streets laid on it.
// No three.js, so a worker can build one from the height grid it was sent.
// grid.patches: finer pieces laid into the grid (the Old City's and the bluff's, data/terrain_*.json), apart from one
// another: { x0, z0, step, w, h, data }, whose edge is the coarse ground's own, so the two meet without a step.
export const inPatch = (p, x, z) => !!p && x >= p.x0 && z >= p.z0 && x <= p.x0 + (p.w - 1) * p.step && z <= p.z0 + (p.h - 1) * p.step
// the piece a point is on, if any
export const patchAt = (patches, x, z) => { if (patches) for (const p of patches) if (inPatch(p, x, z)) return p; return null }
// a piece as it comes in its file (each height as what it differs by from the one before)
export const unpackPatch = ({ x0, z0, step, w, h, unit, d }) => { let v = 0; return { x0, z0, step, w, h, data: Float32Array.from(d, q => (v += q) * unit) } }
export function makeGround({ x0, z0, step, w, h, patches }, data, on = true) {
	const fine = on && patches ? patches.map(p => makeGround({ ...p, patches: null }, p.data)) : []
	return function ground(x, z) {
		if (!on) return 0
		for (let q = 0; q < fine.length; q++) if (inPatch(patches[q], x, z)) return fine[q](x, z)
		const fx = (x - x0) / step, fz = (z - z0) / step
		if (!(fx >= 0 && fz >= 0 && fx <= w - 1 && fz <= h - 1)) return 0
		const i = Math.min(Math.floor(fx), w - 2), j = Math.min(Math.floor(fz), h - 2), a = fx - i, b = fz - j, k = j * w + i
		return a + b <= 1 ? data[k] + a * (data[k + 1] - data[k]) + b * (data[k + w] - data[k]) : data[k + w + 1] + (1 - a) * (data[k + w] - data[k + w + 1]) + (1 - b) * (data[k + 1] - data[k + w + 1])
	}
}
