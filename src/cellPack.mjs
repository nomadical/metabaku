// Shapes packed small while nobody looks at them: number arrays put byte lane by byte lane (all first bytes of the numbers, all
// second ones ...), which deflates street geometry to about a sixth, and back again bit for bit. No three.js: workers use it.
const lanes = (b, w, back) => {
	const n = b.length / w, o = new Uint8Array(b.length)
	if (back) for (let k = 0; k < w; k++) for (let i = 0, s = k * n; i < n; i++) o[i * w + k] = b[s + i]
	else for (let k = 0; k < w; k++) for (let i = 0, s = k * n; i < n; i++) o[s + i] = b[i * w + k]
	return o
}
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())
const KINDS = { Float32Array, Uint32Array, Uint16Array, Int16Array, Uint8Array, Uint8ClampedArray, Int8Array }

// list: [[array, numbers to a vertex]] -> what unpack turns into the same arrays
export async function pack(list) {
	const parts = list.map(([a, n]) => ({ kind: a.constructor.name, length: a.length, wide: a.BYTES_PER_ELEMENT * n }))
	const all = new Uint8Array(list.reduce((s, [a]) => s + a.byteLength, 0)); let o = 0
	list.forEach(([a], i) => { all.set(lanes(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), parts[i].wide), o); o += a.byteLength })
	return { parts, bytes: await through(all, new CompressionStream('deflate-raw')) }
}
export async function unpack({ parts, bytes }) {
	const all = await through(bytes, new DecompressionStream('deflate-raw')); let o = 0
	return parts.map(p => { const T = KINDS[p.kind], size = p.length * T.BYTES_PER_ELEMENT, b = lanes(all.subarray(o, o + size), p.wide, true); o += size; return new T(b.buffer) })
}
// tiles of tileSplit.mjs' splitTiles, and back
export const packTile = async t => ({ key: t.key, sphere: t.sphere, names: t.attributes.map(([n, a]) => [n, a.itemSize, a.normalized]), index: !!t.index, data: await pack([...t.attributes.map(([, a]) => [a.array, a.itemSize]), ...(t.index ? [[t.index, 3]] : [])]) })
export async function unpackTile(q) {
	const A = await unpack(q.data)
	return { key: q.key, sphere: q.sphere, attributes: q.names.map(([n, itemSize, normalized], i) => [n, { array: A[i], itemSize, normalized }]), index: q.index ? A[A.length - 1] : null }
}
