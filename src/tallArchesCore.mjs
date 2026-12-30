// The house with five tall arches on Nizami (LC Waikiki in 2026), next to Nizami 50, as a front with real relief: where
// its piers, shop windows, tall windows and attic are. From a public 360° photo of December 2018 taken before Nizami 50,
// reference only: it shows the western two bays closely and the others from the side; all five look alike. The shop's name
// is from photos of 2026. Heights are read off against Nizami 50's, so are good to some 0.3 m. No three.js: tallArches.mjs
// draws it, scripts/test_tall_arches.mjs checks it.
import { strip } from './reliefKitCore.mjs?v=1'

export const A = [275.5, 217.5], B = [246.4, 208.4] // left to right as the street sees it
export const STRIP = strip([[A, B]]), { END, bend } = STRIP
export const PIER = 1.62, EDGE = 1.4 // m: a pier's width, how far the outer ones' middles are from the house's ends
export const Y = { pier: 4.95, slab: 6.1, foot: 6.5, pilaster: 7.6, cap: 12.05, cornice: 12.6, step: 13.25, hood: 14.2, top: 14.8, ledge: 5.5, sill: 6.5, floor: 9.1 }
export const PITCH = (END - 2 * EDGE) / 5
export const piers = Array.from({ length: 6 }, (_, i) => EDGE + i * PITCH)
// a bay: x its middle; the shop window below, the tall window above, the low one in the attic
export const bays = Array.from({ length: 5 }, (_, i) => {
	const x = EDGE + (i + 0.5) * PITCH, hole = (w, y0, y1, o) => ({ x0: x - w / 2, x1: x + w / 2, y0, y1, ...o })
	return { x, i, shop: hole(3.2, -0.6, 4, { arch: 1, rise: 0.62, kind: 'shop' }), tall: hole(3.1, Y.sill, 11.35, { arch: 1, rise: 1.55, kind: 'tall' }), attic: hole(2.7, 12.98, 14.1, { kind: 'attic' }) }
})
