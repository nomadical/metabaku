// lightReach.mjs: the patches fit the three.js the page loads, and leave its lights alone but for the tests round them
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/lightReach.mjs', import.meta.url), 'utf8').replace(/^import .*three'$/m, 'const THREE = {}')
const { patch } = await import('data:text/javascript,' + encodeURIComponent(src))
const url = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/"three": "\.(\/lib\/[^"]+)"/)[1]
const lights = (await import('..' + url)).ShaderChunk.lights_fragment_begin
const count = (s, t) => s.split(t).length - 1, a = patch(lights)
for (const t of ['RE_Direct( directLight', '#pragma unroll_loop_start', '#pragma unroll_loop_end', '#endif']) assert.equal(count(a, t) - (t === '#endif' ? 1 : 0), count(lights, t), t)
assert.equal(count(a, '{'), count(a, '}'), 'braces')
// three unrolls loops by this pattern: each still found, with its light inside
const loops = [...a.matchAll(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\w+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g)]
assert.equal(loops.length, count(a, '#pragma unroll_loop_start'))
assert.match(loops.find(l => l[2] === 'NUM_POINT_LIGHTS')[3], /if \( any\([\s\S]*getPointLightInfo[\s\S]*RE_Direct/)
assert.match(loops.find(l => l[2] === 'NUM_DIR_LIGHTS')[3], /getDirectionalLightInfo[\s\S]*if \( lrFacing \) {[\s\S]*getShadow[\s\S]*RE_Direct/)
assert.throws(() => patch('nothing'), /changed/)
console.log('light reach: ok')
