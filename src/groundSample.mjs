// ground(x, z): the terrain height under a point, the same bilinear lookup as the shader's terrainH.
// No three.js, so a worker can build one from the height grid it was sent.
// grid.patch: a finer piece laid into the grid (the Old City's, data/terrain_oldcity.json): { x0, z0, step, w, h, data },
// whose edge is the coarse ground's own, so the two meet without a step. It is read on the two triangles the ground mesh
// draws each of its cells with (terrainLod.mjs), not bilinearly: on its short steep slopes the two part by decimetres,
// and the ground came up through the lanes.
export const inPatch = (p, x, z) => !!p && x >= p.x0 && z >= p.z0 && x <= p.x0 + (p.w - 1) * p.step && z <= p.z0 + (p.h - 1) * p.step
export function makeGround({ x0, z0, step, w, h, patch, tri }, data, on = true) {
	const fine = on && patch ? makeGround({ ...patch, patch: null, tri: true }, patch.data) : null
	return function ground(x, z) {
		if (!on) return 0
		if (fine && inPatch(patch, x, z)) return fine(x, z)
		const fx = (x - x0) / step, fz = (z - z0) / step
		if (!(fx >= 0 && fz >= 0 && fx <= w - 1 && fz <= h - 1)) return 0
		const i = Math.min(Math.floor(fx), w - 2), j = Math.min(Math.floor(fz), h - 2), a = fx - i, b = fz - j, k = j * w + i
		if (tri) return a + b <= 1 ? data[k] + a * (data[k + 1] - data[k]) + b * (data[k + w] - data[k]) : data[k + w + 1] + (1 - a) * (data[k + w] - data[k + w + 1]) + (1 - b) * (data[k + 1] - data[k + w + 1])
		return (data[k] * (1 - a) + data[k + 1] * a) * (1 - b) + (data[k + w] * (1 - a) + data[k + w + 1] * a) * b
	}
}
