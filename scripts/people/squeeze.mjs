#!/usr/bin/env node
// The people for the wire: <name>.person (pack.py) -> data/models/people/<name>.bin, how they look from some way off,
// loaded with the page, and <name>.near.bin, their full detail, loaded once one stands close by. Points in the order
// the triangles first use them, each number as the change from the one before, low and high bytes apart: a fifth
// smaller once gzipped. peopleCore.mjs (parsePerson) reads them.
//   node scripts/people/squeeze.mjs /work/folder/man.person ...
import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { PARTS, parsePerson } from '../../src/peopleCore.mjs'

const TYPES = { ...PARTS, index: [Uint16Array, 1] }
function read(file) {
	const b = readFileSync(file), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n).toString())
	return { head, levels: head.levels.map(l => Object.fromEntries(Object.entries(l.at).map(([k, [o, c]]) => [k, new TYPES[k][0](buf, 4 + n + o, c)]))) }
}
function inOrder(l) {
	const to = new Map(), from = []
	for (const i of l.index) if (!to.has(i)) { to.set(i, from.length); from.push(i) }
	const out = { index: l.index.map(i => to.get(i)) }
	for (const [k, [T, size]] of Object.entries(PARTS)) { out[k] = new T(from.length * size); from.forEach((i, j) => out[k].set(l[k].subarray(i * size, i * size + size), j * size)) }
	return out
}
const planes = (n, at) => { const b = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { const v = at(i); b[i] = v & 255; b[n + i] = v >> 8 } return b }
function stream(l) {
	const n = l.position.length / 4, out = []
	for (const [k, [T, size, plain]] of Object.entries(PARTS)) {
		if (plain) { out.push(new Uint8Array(l[k].buffer)); continue }
		for (let c = 0; c < size; c++) {
			const d = i => l[k][i * size + c] - (i ? l[k][(i - 1) * size + c] : 0)
			out.push(T === Uint16Array ? planes(n, i => { const s = d(i) << 16 >> 16; return (s << 1 ^ s >> 31) & 65535 }) : Uint8Array.from({ length: n }, (_, i) => d(i) & 255))
		}
	}
	let next = 0
	const back = Array.from(l.index, i => (i === next ? (next++, 0) : next - i))
	out.push(planes(back.length, i => back[i]))
	return Buffer.concat(out)
}
const file = (head, levels) => {
	const h = Buffer.from(JSON.stringify({ ...head, levels: levels.map(l => [l.position.length / 4, l.index.length]) })), n = Buffer.alloc(4)
	n.writeUInt32LE(h.length); return Buffer.concat([n, h, ...levels.map(stream)])
}
let all = [0, 0]
for (const f of process.argv.slice(2)) {
	const { head, levels } = read(f), L = levels.map(inOrder), name = basename(f, '.person')
	const parts = [file(head, L.slice(1)), file({}, L.slice(0, 1))]
	const same = (b, want) => parsePerson(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).levels.forEach((l, i) => { for (const k in TYPES) assert.deepEqual(l[k].array, want[i][k], `${name} ${k}`) })
	same(parts[0], L.slice(1)); same(parts[1], L.slice(0, 1))
	;['.bin', '.near.bin'].forEach((e, i) => { writeFileSync(new URL(`../../data/models/people/${name}${e}`, import.meta.url), parts[i]); all[i] += gzipSync(parts[i]).length })
}
console.log(`gzipped: ${(all[0] / 1e3).toFixed(0)} KB with the page, ${(all[1] / 1e3).toFixed(0)} KB close by`)
