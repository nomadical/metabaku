#!/usr/bin/env node
// Modules are imported as './x.mjs?v=N' so browsers fetch a changed one afresh. That only works if everyone asks for
// the same N (each is a module of its own, loaded twice over, and an old N may come from the cache) and N goes up
// with every change, in the importers too. Checks both, against a git ref; --fix brings the numbers in line.
//   node scripts/check_versions.mjs [--base origin/main] [--fix]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), fix = process.argv.includes('--fix')
const base = process.argv.includes('--base') ? process.argv[process.argv.indexOf('--base') + 1] : 'origin/main'
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] })
const REF = /(['"`])(\.{1,2}\/(?:[\w-]+\/)*([\w-]+\.mjs))(?:\?v=(\d+))?\1/g
const files = ['index.html', ...readdirSync(join(root, 'src')).filter(f => f.endsWith('.mjs')).map(f => 'src/' + f)]
const now = new Map(files.map(f => [f, readFileSync(join(root, f), 'utf8')]))
const isComment = (text, i) => /^\s*(\/\/|\*)/.test(text.slice(text.lastIndexOf('\n', i) + 1, i))

function versions(texts) { // module -> Map(version -> [files asking for it])
	const out = new Map()
	for (const [f, text] of texts) for (const m of text.matchAll(REF)) {
		if (isComment(text, m.index)) continue
		if (!out.has(m[3])) out.set(m[3], new Map())
		const v = m[4] ? +m[4] : 0, by = out.get(m[3])
		by.set(v, [...(by.get(v) || []), f])
	}
	return out
}
const before = new Map()
for (const f of files) try { before.set(f, git('show', `${base}:${f}`)) } catch { /* new since then */ }
if (!before.size) { console.error(`nothing at ${base}: give another --base`); process.exit(2) }
const was = versions(before), top = m => Math.max(0, ...(was.get(m)?.keys() || []))

let problems
for (;;) {
	problems = []
	const want = new Map()
	for (const [m, by] of versions(now)) {
		const max = Math.max(...by.keys()), f = 'src/' + m
		const changed = before.has(f) && before.get(f) !== now.get(f)
		if (by.size > 1 || by.has(0)) problems.push(`${m}: asked for as ${[...by].map(([v, fs]) => `v=${v || 'none'} (${fs.join(', ')})`).join(', ')}`)
		if (changed && max <= top(m)) problems.push(`${m}: changed since ${base}, still v=${max}`)
		const v = Math.max(max, 1, changed || (was.get(m)?.size > 1) ? top(m) + 1 : 0)
		if (by.size > 1 || !by.has(v)) want.set(m, v)
	}
	if (!fix || !want.size) break
	for (const [f, text] of now) now.set(f, text.replace(REF, (all, q, path, m, v, i) => want.has(m) && !isComment(text, i) ? `${q}${path}?v=${want.get(m)}${q}` : all)) // changes the importers: round again
}
if (fix) for (const [f, text] of now) if (text !== readFileSync(join(root, f), 'utf8')) { writeFileSync(join(root, f), text); console.log('updated', f) }
for (const p of problems) console.error(p)
if (!problems.length) console.log('module versions agree')
process.exit(problems.length ? 1 : 0)
