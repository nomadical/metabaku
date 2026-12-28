// lite.mjs: the link wins over the saved choice, which wins over what the graphics card says
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { isSoftware, liteChoice } from '../src/lite.mjs'
const M4 = 'ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Pro, Unspecified Version)'
const INTEL = 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)'
const SWIFT = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)'
const WARP = 'ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)'
for (const g of [M4, INTEL, '', null]) assert.equal(isSoftware(g), false, String(g))
for (const g of [SWIFT, WARP, 'llvmpipe (LLVM 15.0.7, 256 bits)']) assert.equal(isSoftware(g), true, g)
const on = o => liteChoice(o).on
assert.equal(on({ gpu: M4 }), false)
assert.equal(on({ gpu: WARP }), true)
assert.equal(on({ gpu: WARP, saved: '0' }), false, 'switched off by hand')
assert.equal(on({ gpu: M4, saved: '1' }), true)
assert.equal(on({ gpu: M4, saved: '0', search: '?lite' }), true)
assert.equal(on({ gpu: M4, saved: '1', search: '?bench&lite=0' }), false)
assert.equal(on({ gpu: 'Apple GPU', phone: true }), true, 'phones')
assert.equal(on({ gpu: 'Apple GPU', phone: true, saved: '0' }), false, 'switched off by hand on a phone')
assert.equal(on({ gpu: 'Apple GPU', phone: true, search: '?lite=0' }), false)
// the page's first script asks the same question before any module has loaded, with a copy of the pattern
const names = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8').match(/\/swiftshader[^/]*\/i/)[0]
assert.equal(names('../index.html'), names('../src/lite.mjs'))
console.log('ok')
