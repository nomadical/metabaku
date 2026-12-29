// Checks what all stone fronts in relief share (src/reliefKitCore.mjs): node scripts/test_relief_kit.mjs
import * as K from '../src/reliefKitCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), END = 30
{
	const one = K.strip([[[10, 0], [0, 0]]]); ok('a single wall stays straight', one.ARCS.length === 0 && one.END === 10 && far(one.bend(4).p, [6, 0]) < 1e-9 && one.bend(4).n[1] === 1, one.bend(4))
	const S = K.strip([[[20, 0], [2, 0]], [[0, -2], [0, -18]], [[2, -20], [18, -20]]], 3); let gap = 0
	for (let x = 0.01; x <= S.END; x += 0.01) gap = Math.max(gap, Math.abs(far(S.bend(x).p, S.bend(x - 0.01).p) - 0.01))
	ok('three walls join in two round corners without a gap', S.ARCS.length === 2 && gap < 1e-4 && far(S.bend(S.END).p, [18, -20]) < 1e-9, [S.ARCS, gap, S.bend(S.END)])
	ok('and all face out', [1, S.END / 2, S.END - 1].every(x => { const b = S.bend(x); return b.n[0] * (b.p[0] - 10) + b.n[1] * (b.p[1] + 10) > 0 }))
}
{ // a sheet with one shelf across it: it stands out, darkens round itself and leaves its streaks below, not above
	const q = (x0, x1, y0, y1, z) => [x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z], r = K.relief(END, [...q(0, END, -1, 20, 0.3), ...q(10, 14, 8, 8.2, 0.8)], () => true, 0.05), at = (x, y, c) => r.data[(Math.floor((y - K.Y0) / K.YR * r.h) * r.w + Math.floor(x / END * r.w)) * 4 + c], z = v => v / 255 * K.ZR + K.Z0
	ok('the relief has the shelf where it is', Math.abs(z(at(12, 8.1, 0)) - 0.8) < 0.02 && Math.abs(z(at(12, 6, 0)) - 0.3) < 0.02 && Math.abs(z(at(20, 8.1, 0)) - 0.3) < 0.02)
	ok('hollows beside it, none far off', z(at(12, 7.9, 2)) > 0.33 && Math.abs(z(at(12, 5, 2)) - 0.3) < 0.02)
	ok('streaks under it and not over it', at(12, 7.9, 3) > 60 && at(12, 8.5, 3) < 5 && at(20, 7.9, 3) < 5, [at(12, 7.9, 3), at(12, 8.5, 3), at(20, 7.9, 3)])
}
process.exit(bad ? 1 : 0)
