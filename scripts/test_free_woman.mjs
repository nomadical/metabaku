// The Free Woman monument: the bronze's file, where it stands, the stone under it, and the wiring. node scripts/test_free_woman.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as K from '../src/freeWomanCore.mjs'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url)), json = f => JSON.parse(read(f))
const { freeWoman: L, labourMinistry: M } = json('data/landmarks.json'), m = json('data/monuments.json'), mon = (m.monuments || m.items || Object.values(m).find(Array.isArray)).find(e => e.id === 'n4540883889')
const a = L.turn * Math.PI / 180, frame = ([lon, lat]) => { const e = (lon - L.at[0]) * 84800, n = (lat - L.at[1]) * 110540; return [e * Math.sin(a) + n * Math.cos(a), e * Math.cos(a) - n * Math.sin(a)] }

// the bronze: on the middle of the pillar's top, turned away from the ministry, at its real size
const [x, z] = frame(mon.at); assert.ok(Math.abs(x) < 0.05 && Math.abs(z - K.FIGURE.z) < 0.05, `the figure stands on the pillar (${x}, ${z})`)
assert.ok(Math.abs(mon.f - (L.turn + 90)) < 2, 'she looks south, away from the ministry'); assert.equal(mon.ph, K.PILLAR.h); assert.equal(mon.fh, K.FIGURE.h); assert.equal(mon.own, 1); assert.equal(mon.ped, 'none'); assert.ok(mon.up > 0.4 && mon.up < 1.3)
const b = read(`data/models/${mon.model}.glb`); assert.equal(b.toString('latin1', 0, 4), 'glTF'); assert.ok(b.length < 1e6, 'under 1 MB')
const g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), p = g.accessors[g.meshes[0].primitives[0].attributes.POSITION], s = g.nodes.find(n => n.mesh === 0)?.scale || [1, 1, 1], ext = p.normalized ? null : [0, 1, 2].map(i => (p.max[i] - p.min[i]) * s[i])
if (ext) assert.ok(ext[1] > 4 && ext[1] < 6.2, `height with the veil that hangs down the pillar ${ext[1]}`)

// the stone
assert.ok(Math.abs(K.UP - 0.45) < 1e-9); assert.ok(Math.abs(K.depth(0) - 2.3) < 1e-9 && Math.abs(K.depth(K.PILLAR.h) - 1.3) < 1e-9)
assert.ok(K.PILLAR.courses * K.PILLAR.course < K.PILLAR.h); assert.ok(Math.hypot(K.PILLAR.half, K.PILLAR.front) < K.STEPS.r, 'the pillar stands on the platform')
const E = L.ring.map(frame); assert.ok(E.every(([u, v]) => Math.abs(u) <= K.TERRACE.half + 0.05 && v <= K.PLAZA.edge + 0.05 && v >= K.TERRACE.back - 0.05), 'the outline in the data is the paving')
// clear of the ministry's own terrace (its frame: 9.5 m out)
const q = M.at, back = L.ring.map(([lon, lat]) => (lon - q[0]) * 84800 * Math.cos(a) - (lat - q[1]) * 110540 * Math.sin(a)); assert.ok(Math.min(...back) > 12, 'well before the ministry')

// wiring
const src = read('src/landmarks.mjs').toString(), page = read('index.html').toString(), body = read('src/freeWoman.mjs').toString()
assert.ok(/import \{ freeWoman \}/.test(src) && /doc\.freeWoman\) group\.add\(freeWoman/.test(src)); assert.ok(page.includes('userData.solids'), 'the walk knows its steps'); assert.ok(body.includes('userData.solids'))
assert.ok(read('scripts/build_landmarks.mjs').toString().includes('freeWoman: {ring')); assert.ok(json('scripts/monument_specs.json').n4540883889?.model === 'free_woman' || JSON.stringify(json('scripts/monument_specs.json')).includes('"model":"free_woman"'))
console.log('test_free_woman ok')
