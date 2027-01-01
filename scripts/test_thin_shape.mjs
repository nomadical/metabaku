// Checks the shapes drawn from far off (src/thinShape.mjs): node scripts/test_thin_shape.mjs
import { thin, squares, weld, shapes } from '../src/thinShape.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], cell = [0.25, 0.25, 0.25]
const place = (pos, r) => Array.from(r.tris, i => [...pos.slice(r.at[i] * 3, r.at[i] * 3 + 3)])
const area = T => { let s = 0; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); s += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2 } return s }
{ // a wall in strips of 5 cm, with a bead of small faces on it
	const P = []; for (let i = 0; i < 200; i++) P.push(...quad([i * 0.05, 0, 0], [(i + 1) * 0.05, 0, 0], [(i + 1) * 0.05, 4, 0], [i * 0.05, 4, 0]))
	const wall = P.length; for (let i = 0; i < 40; i++) { const x = 5 + i % 5 * 0.01, y = 2 + i * 0.001; P.push(x, y, 0.05, x + 0.02, y, 0.05, x, y + 0.02, 0.06) }
	const pos = Float32Array.from(P), r = thin(pos, null, cell), T = place(pos, r), xs = T.map(p => p[0])
	ok('a wall in fine strips takes a fifth of the triangles or less', r.tris.length / 3 <= wall / 9 / 5 + 2, r.tris.length / 3)
	ok('and is as large as before', Math.abs(area(T) - 40) < 1.1, area(T)); ok('from end to end', Math.min(...xs) === 0 && Math.max(...xs) > 9.74, [Math.min(...xs), Math.max(...xs)])
	ok('nothing moves by more than a cell', r.at.every((j, i) => [0, 1, 2].every(k => Math.abs(pos[i * 3 + k] - pos[j * 3 + k]) < 0.25)))
	const edge = new Map(), key = p => p.map(v => v.toFixed(4)).join(); let holes = 0
	for (let i = 0; i < T.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = T[i + a], q = T[i + b], k = [key(p), key(q)].sort().join('|'); edge.set(k, [(edge.get(k)?.[0] || 0) + 1, p, q]) }
	for (const [n, p, q] of edge.values()) if (n === 1 && !(p[1] === q[1] || p[0] < 0.25 && q[0] < 0.25 || p[0] > 9.74 && q[0] > 9.74)) holes++
	ok('no gap opens inside it', holes === 0, holes)
}
{ // a sheet 2 cm thick, 1 m square: its two faces fall onto each other
	const pos = Float32Array.from([...quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]), ...quad([0, 0, 0.02], [0, 1, 0.02], [1, 1, 0.02], [1, 0, 0.02])])
	ok('a thin sheet keeps both faces where each is seen from one side', thin(pos, null, cell).tris.length === 12, thin(pos, null, cell).tris.length)
	ok('the same triangle is not drawn twice', thin(Float32Array.from([...pos.slice(0, 18), ...pos.slice(0, 18)]), null, cell).tris.length === 6)
	const twice = Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0.02, 1, 1, 0.02, 1, 0, 0.02]); ok('and only one face where it is seen from both', thin(twice, null, cell, true).tris.length === 3 && thin(twice, null, cell).tris.length === 6)
}
{ // a bar 2 cm wide across the edge of a cell: a quarter metre wide if it stayed
	const bar = Float32Array.from(quad([0.24, 0, 0], [0.26, 0, 0], [0.26, 1, 0], [0.24, 1, 0]))
	bar[0] = 0.24; const wide = Float32Array.from([0.01, 0, 1, 0.01, 1, 1, 0.01, 0, 2, ...bar.map((v, i) => i % 3 === 2 ? 1 : v)])
	ok('a bar that would swell goes, if it stands free', thin(wide, null, cell).tris.length === 9 && thin(wide, null, cell, false, i => i > 2).tris.length === 3, [thin(wide, null, cell).tris.length, thin(wide, null, cell, false, i => i > 2).tris.length])
}
{ // an index, coordinates below nought, squares
	const pos = Float32Array.from([-130, 0, -10, -120, 0, -10, -120, 5, -10, 10, 0, 10, 20, 0, 10, 20, 5, 10]), index = [0, 1, 2, 3, 4, 5], S = squares(pos, index, 60)
	ok('squares hold every triangle once', S.length === 2 && S.flat().sort().join() === index.join(), S); ok('large triangles stay as they are', thin(pos, index, cell).tris.join() === index.join())
}
{ // a red letter 3 cm before a white board
	const at = z => quad([0, 0, z], [1, 0, z], [1, 1, z], [0, 1, z]), position = [Float32Array.from([...at(0.01), ...at(0.04)]), 3, false], color = [Uint8Array.from({ length: 48 }, (_, i) => i < 24 ? 255 : i % 4 ? 0 : 255), 4, true]
	const all = shapes({ list: { position, color }, cell }), own = shapes({ list: { position, color }, cell, apart: 'color' }); ok('a letter does not sink into its board', all[0].away.index.length === 6 && own[0].away.index.length === 12, [all[0].away.index.length, own[0].away.index.length])
}
{ // a grille: bars 3 cm wide, 2 m long
	const P = []; for (let i = 0; i < 10; i++) P.push(...quad([i * 0.25 + 0.05, 0, 0], [i * 0.25 + 0.08, 0, 0], [i * 0.25 + 0.08, 2, 0], [i * 0.25 + 0.05, 2, 0])); const position = [Float32Array.from(P), 3, false]
	const go = shapes({ list: { position }, cell })[0].away, stay = shapes({ list: { position }, cell, spare: 0.01 })[0].away; ok('the bars of a grille stay, in their places', go.index.length === 0 && stay.index.length === 60 && [...stay.index].flatMap(i => [...stay.list.position[0].slice(i * 3, i * 3 + 3)]).join() === [...position[0]].join(), [go.index.length, stay.index.length])
}
{ // a small moulding stands 8 cm before a wall, and comes first
	const pos = Float32Array.from([...quad([0.02, 0.02, 0.1], [0.06, 0.02, 0.1], [0.06, 0.06, 0.1], [0.02, 0.06, 0.1]), ...quad([0.01, 0.01, 0.02], [4, 0.01, 0.02], [4, 3, 0.02], [0.01, 3, 0.02])]), r = thin(pos, null, cell)
	ok('the wall stays where it is, the moulding gives way', r.tris.length === 6 && place(pos, r).every(p => Math.abs(p[2] - 0.02) < 1e-6), place(pos, r))
}
{ // corners alike are kept once, all they carry stays; what thinWorker.mjs is asked for
	const pos = Float32Array.from(quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0])), aK = Uint8Array.from({ length: 24 }, (_, i) => i % 4 ? 0 : 76), list = { position: [pos, 3, false], aK: [aK, 4, true] }, w = weld(list, [0, 1, 2, 3, 4, 5])
	const back = [...w.index].flatMap(i => [...w.list.position[0].slice(i * 3, i * 3 + 3)]); ok('a square has four corners, not six, and looks the same', w.list.position[0].length === 12 && back.join() === [...pos].join() && w.list.aK[0].length === 16 && w.list.aK[2], w)
	aK[0] = 9; ok('corners that differ in anything stay apart', weld(list, [0, 1, 2, 3, 4, 5]).list.position[0].length === 15)
	const [s] = shapes({ list, cell, size: 60 }), [f] = shapes({ list, cell, bars: [76] }); ok('in squares both forms come, whole only the thin one', s.near.index.length === 6 && s.away.index.length === 6 && f.near === null && f.away.index.length === 6)
}
process.exit(bad ? 1 : 0)
