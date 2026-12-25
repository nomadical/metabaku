import zlib from 'node:zlib'

// --- minimal PNG decoder (8-bit RGB/RGBA, not interlaced): enough for terrarium tiles
export function decodePng(buf) {
	let p = 8, w, h, ct, idat = []
	while (p < buf.length) {
		const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len)
		if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; if (data[8] !== 8 || data[12]) throw new Error('unsupported png') }
		if (type === 'IDAT') idat.push(data)
		p += 12 + len
	}
	const bpp = ct === 6 ? 4 : ct === 2 ? 3 : (() => { throw new Error('colour type ' + ct) })()
	const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride)
	for (let y = 0; y < h; y++) {
		const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
		for (let x = 0; x < stride; x++) {
			const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0
			let v = src[x]
			if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1
			else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
			out[y * stride + x] = v & 255
		}
	}
	return { w, h, bpp, data: out }
}
