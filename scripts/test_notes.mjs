#!/usr/bin/env node
// Checks the map notes' links, text and .zip (src/notesCore.mjs):  node scripts/test_notes.mjs
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { viewHash, parseView, notesText, pictureName, zip } from '../src/notesCore.mjs'

let bad = 0
const check = (what, ok) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what) }
const view = { pos: [49.8371234, 40.3661234, 31.25], look: [49.838, 40.367, 4], fov: 74, t: Date.UTC(2026, 11, 23, 9) }
const h = viewHash(view), back = parseView(h)
check('a view survives its link', JSON.stringify(back) === JSON.stringify(view))
check('broken links are refused', ['', '#view=', '#view=1,2,3', h + ',1', h.replace('74', '0'), h.replace('49.8371234', '9.8'), h.replace('49.8371234', ''), h + 'x', '#sight=old-city', viewHash({ ...view, look: view.pos })].every(s => parseView(s) === null))
const note = { n: 3, text: 'roof is too low\n# not a heading', at: [49.838, 40.367, 14], up: 11.2, view, mode: 'walk', weather: 61, what: 'a building', picture: {} }
const md = notesText([note], 'http://x/')
check('the text has the remark, the spot, the link and Baku time', ['> roof is too low\n> # not a heading', '40.367000, 49.838000', '11.2 m above', 'http://x/' + h, '13:00'].every(s => md.includes(s)))
check('pictures are named only when they come along', !md.includes('.jpg') && notesText([note], '', true).includes(pictureName(note)))
const dir = mkdtempSync(join(tmpdir(), 'notes-'))
try {
	const pic = Uint8Array.from({ length: 70000 }, (_, i) => i * 7 & 255), f = join(dir, 'n.zip')
	writeFileSync(f, zip([{ name: 'notes.md', data: new TextEncoder().encode(md) }, { name: 'note-03.jpg', data: pic }]))
	check('unzip finds the archive sound', /No errors/.test(execFileSync('unzip', ['-t', f]).toString()))
	check('files come back unchanged', execFileSync('unzip', ['-p', f, 'note-03.jpg']).equals(Buffer.from(pic)) && execFileSync('unzip', ['-p', f, 'notes.md']).toString() === md)
} finally { rmSync(dir, { recursive: true }) }
console.log(bad ? `${bad} failed` : 'all ok')
process.exit(bad ? 1 : 0)
