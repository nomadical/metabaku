// Which shape each tree of a tile near the camera is drawn in, tree by tree: a tile is half a kilometre wide, and one tree
// close by made all of it be drawn in full. No three.js here: tiles.mjs draws them, scripts/test_tree_pick.mjs checks it.

// from: { matrix, color, n }: sixteen and three numbers a tree; cam: { x, y, z }, ground: the tile's height; within: metres
// up to which a tree has its full shape; leaf: { x, y: z, z: radius } within which trees stand in leaves (leafTrees.mjs) and
// have no other shape, or null; full, mid: { matrix, color, n }, where they go, after the n already there
export function pickTrees(from, cam, ground, within, leaf, full, mid) {
	const M = from.matrix, C = from.color, dy = cam.y - ground, w2 = within * within - dy * dy, r2 = leaf ? leaf.z * leaf.z : -1
	for (let i = 0; i < from.n; i++) {
		const o = i * 16; if (!M[o] && !M[o + 2]) continue // left out: scaled to nothing
		const x = M[o + 12], z = M[o + 14]
		if (leaf && (x - leaf.x) ** 2 + (z - leaf.y) ** 2 < r2) continue
		const to = (x - cam.x) ** 2 + (z - cam.z) ** 2 < w2 ? full : mid, p = to.n++ * 16, q = p / 16 * 3
		for (let k = 0; k < 16; k++) to.matrix[p + k] = M[o + k]
		to.color[q] = C[i * 3]; to.color[q + 1] = C[i * 3 + 1]; to.color[q + 2] = C[i * 3 + 2]
	}
}
// the most trees that can be picked at once: those of a tile and all round it. tiles: [{ tx, tz, near: { count } }]
export const mostAtOnce = tiles => { const by = new Map(tiles.map(t => [t.tx + ',' + t.tz, t.near.count])); let most = 0; for (const t of tiles) { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += by.get((t.tx + i) + ',' + (t.tz + j)) || 0; most = Math.max(most, n) } return most }
