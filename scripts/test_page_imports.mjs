// The page loads: index.html and every module it asks for, workers too, are parsed and linked as a browser does, without
// running them. Catches what the other tests can't see and a merge easily leaves behind: a name imported twice, a file
// that isn't there (or only in other capitals, which a Mac forgives and the server doesn't), a name nobody exports.
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

if (!vm.SourceTextModule) { // linking without running is still behind a flag in Node
	const r = spawnSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', fileURLToPath(import.meta.url)], { stdio: 'inherit' })
	process.exit(r.status ?? 1)
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), SITE = 'http://page/'
const names = new Map(), namesIn = d => { if (!names.has(d)) names.set(d, new Set(readdirSync(d))); return names.get(d) }
function fromDisk(path) {
	let dir = root
	for (const part of dirname(path).split('/').filter(p => p !== '.')) { if (!namesIn(dir).has(part)) return null; dir = join(dir, part) }
	return namesIn(dir).has(basename(path)) ? readFileSync(join(dir, basename(path)), 'utf8') : null
}

// where a module that doesn't parse goes wrong, which the linking itself doesn't say: 'src/x.mjs:12: what'
function syntaxError(code, name, lineOffset, e) {
	const dir = mkdtempSync(join(tmpdir(), 'page-imports-'))
	try {
		writeFileSync(join(dir, 'x.mjs'), code)
		const line = spawnSync(process.execPath, ['--check', join(dir, 'x.mjs')], { encoding: 'utf8' }).stderr.match(/x\.mjs:(\d+)/)?.[1]
		return Error(`${name}:${line ? +line + lineOffset : '?'}: ${e.message}`)
	} finally { rmSync(dir, { recursive: true }) }
}

// What is wrong with the page `html`, its files read by `read(path)` (null: not there): { problems, modules, workers }
async function check(html, read) {
	const problems = new Set(), workers = new Set(), lazy = new Set()
	const imports = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1] || '{}').imports || {}
	const short = url => url.replace(SITE, '').replace(/\?.*/, '')
	function resolve(spec, from, inWorker) {
		if (/^\.{0,2}\//.test(spec)) return new URL(spec, from).href
		const key = Object.keys(imports).filter(k => k === spec || k.endsWith('/') && spec.startsWith(k)).sort((a, b) => b.length - a.length)[0]
		if (!key) throw Error(`'${spec}' is not in the import map`)
		if (inWorker) throw Error(`'${spec}' needs the import map, which workers don't have`)
		return new URL(imports[key] + spec.slice(key.length), SITE).href
	}
	// modules asked for while running: import('…') and new Worker(new URL('…', here))
	function later(code, url) {
		for (const line of code.split('\n')) {
			if (/^\s*(\/\/|\*)/.test(line)) continue
			for (const m of line.matchAll(/\bimport\(\s*(['"`])([^'"`$]+)\1\s*\)/g)) if (!m[2].startsWith('node:')) lazy.add(JSON.stringify([m[2], url]))
			for (const m of line.matchAll(/new Worker\(\s*new URL\(\s*(['"`])([^'"`$]+)\1\s*,\s*([\w.]+)/g)) workers.add(new URL(m[2], m[3] === 'import.meta.url' ? url : SITE).href)
		}
	}
	async function graph(start, inWorker, count) {
		const made = new Map(), codes = new Map(), context = vm.createContext({})
		function make(url, code, lineOffset = 0) {
			if (made.has(url)) return made.get(url)
			code ??= read(short(url))
			if (code === null) throw Error(`${short(url)} is not there`)
			later(code, url)
			let m
			try { m = new vm.SourceTextModule(code, { identifier: url, context }) } catch (e) { throw syntaxError(code, short(url), lineOffset, e) }
			made.set(url, m); codes.set(url, code)
			return m
		}
		try { await make(...start).link((spec, from) => {
			try { return make(resolve(spec, from.identifier, inWorker)) } catch (e) { throw /^\S+:[\d?]+: /.test(e.message) ? e : Error(`${short(from.identifier) || 'index.html'}: ${e.message}`) }
		}) } catch (e) {
			const [, spec, name] = e.message.match(/module '(.+)' does not provide an export named '(.+)'/) || [] // doesn't say who asks
			const by = spec ? [...codes].filter(([, c]) => c.includes(spec) && RegExp(`\\b${name}\\b`).test(c)).map(([u]) => short(u) + ': ') : []
			problems.add(by.join('') + e.message)
		}
		for (const url of made.keys()) count.add(url)
	}
	const modules = new Set()
	for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
		const line = html.slice(0, m.index).split('\n').length - 1
		if (/type="module"/.test(m[1])) await graph([SITE + 'index.html', m[2], line], false, modules)
		else if (!/type=/.test(m[1])) try { new vm.Script(m[2], { filename: 'index.html', lineOffset: line }) } catch (e) { problems.add(`${e.stack.split('\n')[0]}: ${e.message}`) }
	}
	for (const url of workers) await graph([url], true, modules)
	for (const s of lazy) {
		const [spec, from] = JSON.parse(s)
		try { await graph([resolve(spec, from, false)], false, modules) } catch (e) { problems.add(`${short(from)}: ${e.message}`) }
	}
	for (const url of workers) if (!modules.has(url)) await graph([url], true, modules) // started by those
	return { problems: [...problems], modules, workers }
}

// it sees each kind of fault, on a small page
const page = code => `<script type="importmap">{ "imports": { "three": "./three.js" } }</script>\n<script type="module">\n${code}\n</script>`
const small = { 'three.js': 'export const Mesh = 1', 'src/a.mjs': "import { b } from './b.mjs?v=1'\nexport const a = b", 'src/b.mjs': 'export const b = 1', 'src/w.mjs': "import { b } from './b.mjs?v=1'", 'src/badWorker.mjs': "import { Mesh } from 'three'" }
const faults = async (code, files = small) => (await check(page(code), p => files[p] ?? null)).problems
const one = async (want, ...a) => { const got = await faults(...a); assert.equal(got.length, 1, `${want}: ${got}`); assert.match(got[0], want) }
assert.deepEqual(await faults("import { Mesh } from 'three'\nimport { a } from './src/a.mjs?v=1'\nnew Worker(new URL('./src/w.mjs?v=1', location.href))\nimport('./src/b.mjs?v=1')"), [])
await one(/^index\.html:4: .*'a' has already been declared/, "import { a } from './src/a.mjs?v=1'\nimport { a } from './src/a.mjs?v=2'")
await one(/src\/c\.mjs is not there/, "import { c } from './src/c.mjs?v=1'")
await one(/does not provide an export named 'z'/, "import { z } from './src/a.mjs?v=1'")
await one(/^src\/a\.mjs: .*does not provide an export named 'b'/, "import { a } from './src/a.mjs?v=1'", { ...small, 'src/b.mjs': 'export const c = 1' })
await one(/'four' is not in the import map/, "import 'four'")
await one(/workers don't have/, "new Worker(new URL('./src/badWorker.mjs?v=1', location.href))")
await one(/src\/gone\.mjs is not there/, "import('./src/gone.mjs?v=1')")
await one(/^index\.html:3: /, 'const = 1')

// and the real page has none
const html = readFileSync(join(root, 'index.html'), 'utf8'), { problems, modules, workers } = await check(html, fromDisk)
assert.equal(problems.length, 0, '\n' + problems.join('\n'))
const all = [html, ...readdirSync(join(root, 'src')).filter(f => f.endsWith('.mjs')).map(f => readFileSync(join(root, 'src', f), 'utf8'))]
const started = all.join('\n').split('\n').filter(l => !/^\s*(\/\/|\*)/.test(l)).join('\n').match(/new Worker\(/g).length
assert.equal(workers.size, started, 'a worker is started in a way this test does not see')
assert.ok(modules.size > 100, `only ${modules.size} modules reached`)
console.log(`page links: ${modules.size} modules, ${workers.size} workers`)
