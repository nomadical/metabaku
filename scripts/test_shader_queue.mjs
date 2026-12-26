#!/usr/bin/env node
// Tests src/shaderQueue.mjs: an object is ready only when all its shaders are, work stays within the frame's budget,
// the other lighting states come last and leave the light as it was.
import assert from 'node:assert/strict'
import { createShaderQueue } from '../src/shaderQueue.mjs'

let clock = 0, light = 'now'
const scene = { isScene: true }, log = [], ready = []
const model = (n, parent = scene) => { const ms = Array.from({ length: n }, (_, i) => ({ isMesh: true, material: {}, id: i, parent })); return { ms, traverse(f) { f({}); ms.forEach(f) } } }
const states = ['dusk', 'day'].map(s => ({ enter() { const was = light; light = s; return () => { light = was } } }))
let ended = 0
const q = createShaderQueue({ compile: m => { log.push([m, light]); clock += 3; return new Promise(r => ready.push(r)) }, states, done: () => ended++, budget: 4, now: () => clock })
const settle = () => new Promise(r => setTimeout(r, 0))

const a = model(5); let shown = false
q.prepare(a).then(() => { shown = true })
q.update(); assert.equal(log.length, 2, 'two of 3 ms each fill a 4 ms budget')
q.update(); q.update(); assert.equal(log.length, 5)
q.update(); assert.equal(log.length, 5, 'the rest of the day waits until the object is ready')
ready.slice(0, 4).forEach(r => r()); await settle(); assert.equal(shown, false)
ready[4](); await settle(); assert.equal(shown, true); assert.equal(q.waiting, 0)
assert.ok(log.every(([, l]) => l === 'now'))
a.ms[4].parent = null // replaced meanwhile
for (let i = 0; i < 20 && q.later; i++) { q.update(); assert.equal(light, 'now', 'the light is put back') }
assert.deepEqual(log.slice(5).map(([m, l]) => l + m.id), ['dusk0', 'dusk1', 'dusk2', 'dusk3', 'day0', 'day1', 'day2', 'day3'])
assert.equal(ended, 1)

let empty = false; q.prepare(model(0)).then(() => { empty = true }); await settle(); assert.equal(empty, true); assert.equal(q.waiting, 0)
// a shader that fails doesn't keep the object hidden
const bad = createShaderQueue({ compile() { throw new Error('no') }, states: [] }), warn = console.warn; console.warn = () => {}
let out = false; bad.prepare(model(1)).then(() => { out = true }); bad.update(); await settle(); console.warn = warn; assert.equal(out, true)
console.log('shader queue: ok')
