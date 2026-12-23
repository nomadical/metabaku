// Flicker scan, the parts without a page: patches of fighting pixels in one picture, and the same place seen
// from several views told once. Checked by scripts/test_flicker.mjs.

// win, max, min: RGBA floats per pixel: the surface that won the depth test, and the most and least of every
// surface as near as that one; rgb is colour 0..1, a is the id of what was drawn (0: nothing). Returns patches
// { px, contrast, mix, a, b, at }: ids, how much the two differ in colour, how evenly they share the patch
// (0: one wins in this view, 0.5: speckle) and a pixel near the patch's middle.
export function patches(win, max, min, w, h, { contrast = 0.06, minPx = 16 } = {}) {
	const n = w * h, hit = new Uint8Array(n), ch = new Uint8Array(n)
	for (let i = 0; i < n; i++) {
		if (!win[i * 4 + 3]) continue
		let c = 0
		for (let k = 1; k < 3; k++) if (max[i * 4 + k] - min[i * 4 + k] > max[i * 4 + c] - min[i * 4 + c]) c = k
		if (max[i * 4 + c] - min[i * 4 + c] >= contrast) { hit[i] = 1; ch[i] = c }
	}
	// two surfaces that merely cross are equally near along a line: only pixels with hits all round count
	const solid = new Uint8Array(n)
	for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
		const i = y * w + x
		if (hit[i] && hit[i - 1] && hit[i + 1] && hit[i - w] && hit[i + w] && hit[i - w - 1] && hit[i - w + 1] && hit[i + w - 1] && hit[i + w + 1]) solid[i] = 1
	}
	const out = [], stack = []
	for (let s = 0; s < n; s++) {
		if (solid[s] !== 1) continue
		const a = min[s * 4 + 3], b = max[s * 4 + 3], cells = []
		stack.push(s); solid[s] = 2
		while (stack.length) {
			const i = stack.pop(); cells.push(i)
			for (const j of [i - 1, i + 1, i - w, i + w]) if (solid[j] === 1 && min[j * 4 + 3] === a && max[j * 4 + 3] === b) { solid[j] = 2; stack.push(j) }
		}
		if (cells.length < minPx) continue
		let hi = 0, con = 0, cx = 0, cy = 0
		for (const i of cells) {
			const c = i * 4 + ch[i], d = max[c] - min[c]
			con += d; cx += i % w; cy += Math.floor(i / w)
			if (win[c] > (max[c] + min[c]) / 2) hi++
		}
		const k = cells.length; cx /= k; cy /= k
		let at = cells[0], bd = Infinity
		for (const i of cells) { const d = (i % w - cx) ** 2 + (Math.floor(i / w) - cy) ** 2; if (d < bd) { bd = d; at = i } }
		out.push({ px: k, contrast: con / k, mix: Math.min(hi, k - hi) / k, a, b, at })
	}
	return out
}

// finds [{ pair, p: [x, y, z], area, contrast, mix, view }] -> places: the same pair within `near` metres is one,
// told from the view that shows most of it; the largest first
export function places(finds, near = 20) {
	const out = []
	for (const f of [...finds].sort((a, b) => b.area * b.contrast - a.area * a.contrast)) {
		const was = out.find(o => o.pair === f.pair && Math.hypot(...o.p.map((v, i) => v - f.p[i])) < near)
		if (was) { was.seen++; was.mix = Math.max(was.mix, f.mix) } else out.push({ ...f, seen: 1 })
	}
	return out
}
