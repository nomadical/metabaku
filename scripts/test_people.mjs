// The people's files and their walk (peopleCore.mjs): node scripts/test_people.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { parsePerson, clips, sample, apply, pose, curve, CLIPS, SEAT, LEVELS } from '../src/peopleCore.mjs'

assert.ok(Math.abs(curve([1, 2, 3, 4], 0.25) - 2) < 1e-9 && Math.abs(curve([1, 2, 3, 4], 1.25) - 2) < 1e-9, 'a curve goes through its points and is closed')
const cast = [...fs.readFileSync(new URL('./people/cast.py', import.meta.url), 'utf8').matchAll(/^ {4}(\w+)=dict\(.*?height=([\d.]+).*?low='(\w+)'/gm)].map(m => [m[1], +m[2], { skirt: 0.78, longskirt: 0.62 }[m[3]] ?? 1])
const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/people: \[([^\]]*)\]/)[1].match(/\w+/g)
assert.ok(cast.length >= 12); assert.deepEqual(cast.map(c => c[0]), page, 'the page loads the whole cast')
for (const [name, tall, soft] of cast) {
	const read = f => { const b = fs.readFileSync(new URL(`../data/models/people/${f}`, import.meta.url)); return parsePerson(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
	const p = read(name + '.bin'), nb = p.bones.length
	assert.ok(fs.statSync(new URL(`../data/models/people/${name}.bin`, import.meta.url)).size < 80e3, name + ': what loads with the page stays small')
	p.levels.unshift(...read(name + '.near.bin').levels) // the full detail, loaded close by
	assert.ok(Math.abs(p.height - tall) < 0.01, name + ' is as tall as made')
	assert.equal(p.levels.length, LEVELS)
	p.parent.forEach((q, i) => assert.ok(q < i, 'parents come first'))
	const tris = p.levels.map(l => l.index.array.length / 3)
	assert.ok(tris[0] < 17000 && tris[1] < 2600 && tris[2] < 520, name + ' triangles ' + tris)
	for (const l of p.levels) {
		const n = l.position.array.length / 4
		assert.ok(l.index.array.every(i => i < n)); assert.ok(l.bone.array.every(i => i < nb))
		for (let i = 0; i < n; i++) assert.equal(l.weight.array[i * 4] + l.weight.array[i * 4 + 1] + l.weight.array[i * 4 + 2] + l.weight.array[i * 4 + 3], 255, 'weights add up')
		const slots = new Set(l.color.array.filter((_, i) => i % 4 === 3)); for (const s of [0, 1, 2, 3, name === 'scarf' ? 8 : 4, 5]) assert.ok(slots.has(s), `${name}: slot ${s}`)
	}
	const c = clips(p, soft)
	assert.ok(c.stride > 0.42 * tall * soft && c.stride < 1.6, name + ' stride ' + c.stride)
	const M = new Float32Array(nb * 12), at = (b, q) => apply(M.subarray(p.bones.indexOf(b) * 12), q), J = b => p.joints[p.bones.indexOf(b)]
	let low = 9, high = -9, hips = []
	for (let i = 0; i < 64; i++) {
		sample(c.walk, i / 64, nb, M, 0)
		const y = Math.min(...['l', 'r'].map(s => { const f = J('foot.' + s), t = J('toes.' + s); return Math.min(at('foot.' + s, [f[0], 0, f[2] - 0.05])[1], at('toes.' + s, [t[0], 0, t[2] + 0.06])[1]) }))
		low = Math.min(low, y); high = Math.max(high, y); hips.push(at('hips', J('hips'))[1])
		// a knee never bends forwards: the ankle stays behind the line from hip to knee
		for (const s of 'lr') { const [h, k, a] = ['thigh.', 'shin.', 'foot.'].map(b => at(b + s, J(b + s))); assert.ok((k[2] - h[2]) * (a[1] - k[1]) - (k[1] - h[1]) * (a[2] - k[2]) < 0.012, 'knee ' + s + ' at ' + i) }
	}
	assert.ok(low > -0.035 && high < 0.035, `${name}: a foot is on the ground (${low.toFixed(3)} .. ${high.toFixed(3)})`)
	assert.ok(Math.max(...hips) - Math.min(...hips) < 0.07, 'the body does not bounce')
	if (!p.child) for (const k of ['sit', 'eat']) for (let i = 0; i < 24; i++) { // on a chair (no child sits on one yet), both feet on the floor, the hands over the table's edge
		sample(c[k], i / 24, nb, M, 0)
		const hip = at('thigh.l', J('thigh.l')); assert.ok(Math.abs(hip[1] - SEAT - 0.085) < 0.04, `${name} ${k}: hips at ${hip[1].toFixed(2)}`)
		for (const s of 'lr') { const f = at('foot.' + s, J('foot.' + s)), kn = at('shin.' + s, J('shin.' + s)); assert.ok(f[1] - J('foot.' + s)[1] < 0.04 && kn[2] > 0.3 && kn[1] < 0.64, `${name} ${k}: foot ${f[1].toFixed(2)}, knee ${kn.map(v => v.toFixed(2))}`); const h = at('hand.' + s, J('hand.' + s)); assert.ok(h[1] > 0.76, `${name} ${k}: hand ${s} in the table, ${h.map(v => v.toFixed(2))}`) }
	}
	for (const k of Object.keys(CLIPS)) { const a = new Float32Array(nb * 12), z = new Float32Array(nb * 12); sample(c[k], 0, nb, a, 0); sample(c[k], 0.9999, nb, z, 0); assert.ok(a.every((v, i) => Math.abs(v - z[i]) < 0.01), k + ' closes') }
	console.log(name, { tris, stride: +c.stride.toFixed(2), low: +low.toFixed(3), high: +high.toFixed(3) })
}
console.log('all passed')
