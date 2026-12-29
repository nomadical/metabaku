// Building colours (the Baku palette), shared by the OSM buildings and the GBA houses' worker.
// No three.js here, so a worker can import it: makePalette takes the colour class, THREE.Color on the page,
// Rgb in a worker (the same HSL maths, so the same colours).

// three.js Color.setHSL without the rest (it converts nothing in the default working colour space)
export class Rgb {
	constructor(r = 1, g = 1, b = 1) { this.r = r; this.g = g; this.b = b }
	setHSL(h, s, l) {
		h = ((h % 1) + 1) % 1; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l))
		if (s === 0) { this.r = this.g = this.b = l; return this }
		const p = l <= 0.5 ? l * (1 + s) : l + s - l * s, q = 2 * l - p
		this.r = hue2rgb(q, p, h + 1 / 3); this.g = hue2rgb(q, p, h); this.b = hue2rgb(q, p, h - 1 / 3)
		return this
	}
}
function hue2rgb(p, q, t) {
	if (t < 0) t += 1
	if (t > 1) t -= 1
	if (t < 1 / 6) return p + (q - p) * 6 * t
	if (t < 1 / 2) return q
	if (t < 2 / 3) return p + (q - p) * 6 * (2 / 3 - t)
	return p
}

// Which buildings are glass towers: those flagged in the data (b.g), tall commercial ones, and anything from 90 m up.
// Height alone says little: of 24 untyped buildings of 45 m and more seen in street panoramas 20 were housing in stone,
// render or panels (scripts/style_seen.json). The 90 m line and the commercial ones are a guess: few were seen.
export const isGlass = b => !!(b.g || (b.h >= 45 && b.k === 2) || (b.h >= 90 && b.k === 0))
// the clad housing towers of the 2000s on
export const isTower = b => b.h >= 45 && b.k <= 1 && !isGlass(b)

export function makePalette(Color) {
	function wallColour(b, r1, r2) {
		const c = new Color()
		// The day's light in the scene is bluish: a wall of a true grey looks lavender, so all of them are a little warmer here
		if (b.wc) return c.setHSL(b.wc[0], b.wc[1], b.wc[2]) // measured or set by hand (scripts/drop_temporary.mjs)
		if (b.lc) return c.setHSL(b.lc[0], b.lc[1], b.lc[2] + (r1 - 0.5) * 0.04) // seen in street photos (seenLooks.mjs)
		// Soviet blocks (b.sov, buildingGeo.sovietType): five-storeys of sawn Absheron limestone (the shader draws the
		// blocks when r1 < 0.55) or panels. The 14 seen in panoramas were tan, pink-beige, grey-beige, sand, cream, grey
		// and white-grey, none in a pastel; the few painted ones here are a guess
		if (b.sov === 10 && r1 < 0.55) return r2 < 0.6 ? c.setHSL(0.082 + r2 * 0.02, 0.36 + r2 * 0.1, 0.4 + r1 * 0.12) : c.setHSL(0.062 + r1 * 0.018, 0.3 + r1 * 0.06, 0.42 + r1 * 0.1)
		if (b.sov) {
			if (r2 < 0.4) return c.setHSL(0.083 + r1 * 0.02, 0.31 + r1 * 0.1, 0.44 + r1 * 0.08) // beige, cream
			if (r2 < 0.64) return c.setHSL(0.058 + r1 * 0.016, 0.28 + r1 * 0.07, 0.43 + r1 * 0.07) // pink-beige
			if (r2 < 0.84) return c.setHSL(0.085, 0.13 + r1 * 0.09, 0.38 + r1 * 0.08)            // grey, grey-beige
			if (r2 < 0.98) return c.setHSL(0.09, 0.14, 0.5 + r1 * 0.05)                          // white-grey
			return r1 < 0.5 ? c.setHSL(0.04, 0.32, 0.44) : c.setHSL(0.56, 0.16, 0.44)           // peach, pale blue
		}
		// Stalin-era blocks and new houses clad in stone (b.st, stoneStyle.mjs): sand, some grey-beige; sand, a few off-white; b.pale: as seen
		if (b.st === 13) return !(b.pale ?? r2 >= 0.6) ? c.setHSL(0.083 + r1 * 0.014, 0.36 + r1 * 0.08, 0.42 + r1 * 0.08) : c.setHSL(0.085, 0.22 + r1 * 0.05, 0.4 + r1 * 0.07)
		if (b.st === 14) return !(b.pale ?? r2 >= 0.85) ? c.setHSL(0.08 + r1 * 0.018, 0.32 + r1 * 0.1, 0.47 + r1 * 0.09) : c.setHSL(0.09, 0.14, 0.52 + r1 * 0.05)
		if (isGlass(b)) return c.setHSL(0.55 + r1 * 0.06, 0.22 + r2 * 0.14, 0.26 + r1 * 0.08) // glass/steel towers
		// in the shares the colours were seen: mostly beige and sand, some pink-beige, grey, cream or white, red-brown
		if (isTower(b)) {
			if (r2 < 0.55) return c.setHSL(0.09 + r1 * 0.022, 0.26 + r1 * 0.1, 0.42 + r1 * 0.09)
			if (r2 < 0.75) return c.setHSL(0.045 + r1 * 0.015, 0.24 + r1 * 0.06, 0.44 + r1 * 0.06)
			if (r2 < 0.85) return c.setHSL(0.085, 0.09, 0.4 + r1 * 0.06)
			if (r2 < 0.95) return c.setHSL(0.11, 0.14, 0.52 + r1 * 0.06)
			return c.setHSL(0.03, 0.34, 0.32 + r1 * 0.04)
		}
		switch (b.k) {
			case 2: return r2 < 0.5 ? c.setHSL(0.083 + r1 * 0.018, 0.34 + r1 * 0.08, 0.38 + r1 * 0.09) : c.setHSL(0.09, 0.13, 0.4 + r1 * 0.12) // commercial: sand, white-grey (3 seen)
			case 3: return c.setHSL(0.58, 0.06, 0.32 + r1 * 0.08)              // industrial
			case 4: return c.setHSL(0.066 + r2 * 0.032, 0.36, 0.45 + r1 * 0.06)       // civic: sand to pink-beige stone (2 seen)
			case 5: return c.setHSL(0.07, 0.22, 0.28 + r1 * 0.08)              // sheds, garages
			case 8: return c.setHSL(0.08 + r2 * 0.016, 0.36 + r2 * 0.12, 0.43 + r1 * 0.08) // oil-boom stone houses: sand, tan, grey-beige (7 seen)
			case 9: return c.setHSL(0.098 + r2 * 0.018, 0.36 + r1 * 0.12, 0.47 + r1 * 0.08) // Old City houses: weathered Absheron limestone
			default:
				// in the shares seen on 31 such buildings below 45 m (scripts/style_seen.json; only 4 were small houses): 12 sand
				// or tan, 5 pink-beige, 3 grey-beige, 2 cream, 4 grey or brown-grey, 3 white or white-grey, 2 red-brown. None was
				// yellow, blue or mint: with 31 seen, up to one in ten still could be; 2% are painted here, a guess
				if (r2 < 0.39) return c.setHSL(0.082 + r1 * 0.02, 0.37 + r1 * 0.1, 0.38 + r1 * 0.1)   // sand, tan: Absheron limestone
				if (r2 < 0.55) return c.setHSL(0.058 + r1 * 0.016, 0.28 + r1 * 0.07, 0.42 + r1 * 0.08) // pink-beige
				if (r2 < 0.65) return c.setHSL(0.085, 0.21 + r1 * 0.05, 0.37 + r1 * 0.07)               // grey-beige
				if (r2 < 0.72) return c.setHSL(0.1, 0.34, 0.5 + r1 * 0.06)                            // cream
				if (r2 < 0.84) return c.setHSL(0.08, 0.13 + r1 * 0.06, 0.31 + r1 * 0.1)                // grey, brown-grey
				if (r2 < 0.93) return c.setHSL(0.09, 0.14, 0.49 + r1 * 0.06)                            // white, white-grey
				if (r2 < 0.98) return c.setHSL(0.03, 0.32, 0.31 + r1 * 0.05)                           // red-brown
				return r1 < 0.5 ? c.setHSL(0.56, 0.18, 0.42) : c.setHSL(0.4, 0.14, 0.4)                // pale blue, mint
		}
	}
	function roofColour(b, r1, r2) {
		const c = new Color()
		if (b.rc) return c.setHSL(b.rc[0], b.rc[1], b.rc[2]) // set by hand (scripts/drop_temporary.mjs)
		// the Old City's flat roofs: pale stone and lime screed, some patched with bitumen
		if (b.k === 9) return r1 < 0.9 ? c.setHSL(0.09, 0.2, 0.36 + r2 * 0.1) : c.setHSL(0.08, 0.07, 0.12 + r2 * 0.06)
		if (b.h < 8) { // old houses: painted tin
			if (r1 < 0.4) return c.setHSL(0.015, 0.55, 0.22 + r2 * 0.05)    // red
			if (r1 < 0.6) return c.setHSL(0.37, 0.4, 0.17 + r2 * 0.05)      // green
		}
		if (r1 > 0.85) return c.setHSL(0.08, 0.06, 0.19)                      // light concrete
		return c.setHSL(0.08, 0.07, 0.08 + r2 * 0.07)                         // bitumen / concrete flat roofs
	}
	// pitched tin roofs: rust red, painted green, galvanised grey, brown
	function tinColour(r1, r2) {
		const c = new Color(), v = r2 * 0.05
		if (r1 < 0.35) return c.setHSL(0.02, 0.5, 0.2 + v)
		if (r1 < 0.55) return c.setHSL(0.36, 0.32, 0.17 + v)
		if (r1 < 0.85) return c.setHSL(0.58, 0.05, 0.3 + v)
		return c.setHSL(0.06, 0.35, 0.16 + v)
	}
	return { wallColour, roofColour, tinColour }
}
