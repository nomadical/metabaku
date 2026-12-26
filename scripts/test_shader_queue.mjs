#!/usr/bin/env node
// Tests src/shaderQueue.mjs: an object is ready only when all its shaders are, work stays within the frame's budget,
// the other lighting states come last and leave the light as it was.
import assert from 'node:assert/strict'
import { createShaderQueue } from '../src/shaderQueue.mjs'

let clock = 0, light = 'now'
const scene = { isScene: true }, log = [], ready = []
const model = (n, parent = scene) => { const ms = Array.from({ length: n }, (_, i) => ({ isMesh: true, material: {}, id: i, parent })); return { ms, traverse(f) { f({}); ms.forEach(f) } } }
const states = ['dusk', 'day'].map(s => ({ enter() { const was = light; light = s; return () => { light = was } } }))
const q = createShaderQueue({ compile: m => { log.push([m, light]); clock += 3; return new Promise(r => ready.push(r)) }, states, budget: 4, now: () => clock })
const settle = () => new Promise(r => setTimeout(r, 0))

const a = model(5); let shown = false
q.prepare(a).then(() => { shown = true })
q.update(); assert.equal(log.length, 2, 'two of 3 ms each fill a 4 ms budget')
q.update(); q.update(); assert.equal(log.length, 5)
q.update(); assert.equal(log.length, 5, 'the rest of the day waits until the object is ready')
ready.slice(0, 4).forEach(r => r()); await settle(); assert.equal(shown, false)
ready[4](); await settle(); q.update(); await settle(); assert.equal(shown, true); assert.equal(q.waiting, 0)
a.ms[4].parent = null // replaced meanwhile
for (let i = 0; i < 20 && q.later; i++) { q.update(); assert.equal(light, 'now', 'the light is put back') }
assert.deepEqual(log.slice(5).map(([m, l]) => l + m.id), ['dusk0', 'dusk1', 'dusk2', 'dusk3', 'day0', 'day1', 'day2', 'day3'])

let empty = false; q.prepare(model(0)).then(() => { empty = true }); await settle(); assert.equal(empty, true); assert.equal(q.waiting, 0)
// a shader that fails doesn't keep the object hidden
const bad = createShaderQueue({ compile() { throw new Error('no') }, states: [] }), warn = console.warn; console.warn = () => {}
let out = false; bad.prepare(model(1)).then(() => { out = true }); bad.update(); await settle(); bad.update(); await settle(); console.warn = warn; assert.equal(out, true)

// built programs are asked once, all together when the graphics process has caught up, before the object shows
const uses = [], prog = (id, ok = true) => ({ ok, isReady() { return this.ok }, getUniforms() { uses.push(id) }, getAttributes() {} })
let go = null, waits = 0
const P = [prog(0), prog(1, false)], c = createShaderQueue({ compile: () => { P.push(prog(P.length)); return Promise.resolve() }, states: [], programs: () => P, caughtUp: () => { waits++; return new Promise(r => { go = r }) }, now: () => clock })
c.update(); assert.equal(waits, 0, 'one is still building: wait for it')
P[1].ok = true; c.update(); c.update(); assert.equal(waits, 1); assert.deepEqual(uses, [])
go(); await settle(); assert.deepEqual(uses, [0, 1])
let seen = false; c.prepare(model(1)).then(() => { seen = true })
c.update(); await settle(); c.update(); await settle(); assert.equal(waits, 2); assert.equal(seen, false, 'not before its program is asked')
go(); await settle(); c.update(); await settle(); assert.deepEqual(uses, [0, 1, 2]); assert.equal(seen, true)
P.push(prog(3, false), prog(4)); c.update(); assert.equal(waits, 2); clock += 1001; c.update(); assert.equal(waits, 3, 'one that takes long does not hold up the rest')
go(); await settle(); assert.deepEqual(uses, [0, 1, 2, 4])
console.log('shader queue: ok')
