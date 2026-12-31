// Checks which shape trees near the camera are drawn in (src/treePick.mjs): node scripts/test_tree_pick.mjs
import { pickTrees, mostAtOnce } from '../src/treePick.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const N = 400, from = { matrix: new Float32Array(N * 16), color: new Float32Array(N * 3), n: N }
for (let i = 0; i < N; i++) { from.matrix.set([2, 0, 0, 0, 0, 8, 0, 0, 0, 0, 2, 0, i % 20 * 25, 0, Math.floor(i / 20) * 25, 1], i * 16); from.color.set([i, i / 2, 1], i * 3) }
const run = (cam, leaf = null, ground = 0) => { const made = () => ({ matrix: new Float32Array(N * 16), color: new Float32Array(N * 3), n: 0 }), full = made(), mid = made(); pickTrees(from, cam, ground, 250, leaf, full, mid); return { full, mid } }
const spots = to => Array.from({ length: to.n }, (_, i) => [to.matrix[i * 16 + 12], to.matrix[i * 16 + 14], to.color[i * 3]]), far = (p, c) => Math.hypot(p[0] - c.x, p[1] - c.z)
{
	const c = { x: 0, y: 10, z: 0 }, { full, mid } = run(c)
	ok('every tree is drawn once', full.n + mid.n === N && new Set([...spots(full), ...spots(mid)].map(String)).size === N, [full.n, mid.n])
	ok('in full up to 250 m, simpler beyond', spots(full).every(p => far(p, c) < 250) && spots(mid).every(p => far(p, c) > 249), full.n)
	ok('each keeps its own colour', [...spots(full), ...spots(mid)].every(p => p[2] === p[1] / 25 * 20 + p[0] / 25))
	ok('from high up none is near', run({ x: 200, y: 260, z: 200 }).full.n === 0 && run({ x: 200, y: 260, z: 200 }, null, 100).full.n > 0)
}
{
	const c = { x: 200, y: 2, z: 200 }, { full, mid } = run(c, { x: 200, y: 200, z: 100 }), all = [...spots(full), ...spots(mid)]
	ok('those in leaves have no other shape, all others do', all.every(p => far(p, c) >= 100) && all.length === N - Array.from({ length: N }, (_, i) => [i % 20 * 25, Math.floor(i / 20) * 25]).filter(p => far(p, c) < 100).length, all.length)
	from.matrix.fill(0, 16 * 399, 16 * 399 + 16); const r = run({ x: 0, y: 2, z: 0 }); ok('a tree that was left out stays out', r.full.n + r.mid.n === N - 1)
}
ok('there is room for a tile and all round it', mostAtOnce([{ tx: 0, tz: 0, near: { count: 5 } }, { tx: 1, tz: 1, near: { count: 7 } }, { tx: 3, tz: 0, near: { count: 9 } }]) === 12)
process.exit(bad ? 1 : 0)
