// node scripts/test_libraries.mjs: every script the page and its workers load is in the repo, none on another server
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import earcut from '../lib/earcut-2.2.4.mjs'
import SunCalc from '../lib/suncalc-1.9.0.mjs'
const root = new URL('..', import.meta.url), html = readFileSync(new URL('index.html', root), 'utf8')
const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports
const find = (s, from) => { const k = Object.keys(map).filter(k => k === s || k.endsWith('/') && s.startsWith(k)).sort((a, b) => b.length - a.length)[0]; return k ? new URL(map[k] + s.slice(k.length), root) : /^\.{0,2}\//.test(s) ? new URL(s, from) : null }
const seen = new Set(), todo = [[html.match(/<script type="module">([\s\S]*?)<\/script>/)[1], new URL('index.html', root)]]
while (todo.length) {
	const [text, at] = todo.pop(), code = text.replace(/\/\*[\s\S]*?\*\//g, '')
	for (const m of code.matchAll(/^\s*(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|new Worker\(new URL\('([^']+)'/gm)) {
		const s = m[1] || m[2], u = find(s, at)
		assert.ok(u && u.protocol === 'file:', `${s} in ${at.pathname} comes from elsewhere`); u.search = ''
		if (seen.has(u.href)) continue
		assert.ok(existsSync(u), `${u.pathname} is not there`); seen.add(u.href); todo.push([readFileSync(u, 'utf8'), u])
	}
}
assert.ok(seen.size > 150, `${seen.size} scripts found`); assert.ok([...seen].some(s => s.includes('three.core.js')))
assert.deepEqual(earcut([0, 0, 1, 0, 1, 1, 0, 1]).length, 6)
const p = SunCalc.getPosition(new Date('2026-06-21T08:40:00Z'), 40.375, 49.85); assert.ok(p.altitude > 1.2 && p.altitude < 1.35, `the sun at noon: ${p.altitude}`)
console.log('ok', seen.size, 'scripts')
