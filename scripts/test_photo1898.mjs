// node scripts/test_photo1898.mjs: an old photograph lies over the scene where it should (src/photo1898.mjs)
import { existsSync } from 'node:fs'
import { PHOTOS, fitPhoto } from '../src/photo1898.mjs'
let bad = 0
const ok = (what, v) => { console.log((v ? 'ok   ' : 'FAIL ') + what); if (!v) bad++ }
for (const p of PHOTOS) for (const [W, H] of [[1440, 723], [390, 844], [2560, 1300]]) {
	const from = [10, 20], aim = [130, -200], r = fitPhoto(p, from, aim, W, H), b = r.box
	ok(`${p.id} ${W}x${H}: inside the window`, b.left >= 0 && b.top >= 0 && b.left + b.width <= W && b.top + b.height <= H)
	// the aim, seen by that camera, must fall on its own column of the picture
	const dx = aim[0] - from[0], dz = aim[1] - from[1], ahead = dx * r.dir[0] + dz * r.dir[1], right = -dx * r.dir[1] + dz * r.dir[0]
	const x = W / 2 + right / ahead * (H / 2) / Math.tan(r.fov * Math.PI / 360)
	ok(`${p.id} ${W}x${H}: the aim on its column`, Math.abs(x - (b.left + p.aimX * b.width / p.w)) < 0.5)
}
for (const p of PHOTOS) ok(p.id + ': the picture is there', existsSync(new URL('../' + p.img, import.meta.url)))
process.exit(bad ? 1 : 0)
