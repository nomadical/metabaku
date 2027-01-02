// The Ministry of Labour and Social Protection of the Population (2010), Salatın Əsgərova street 85: its measures, shared with
// scripts/test_labour_ministry.mjs. Front: a panorama of May 2026 from the monument's square, nine pictures solved together against the
// outline's length (about 40 cm); west side and wing: a panorama of 2019 (about 30 cm in place, less sure in depth); entrance: press photos.
// References only. Outline: OpenStreetMap (ODbL); its height (51 m) is too low by the pictures.
// The frame, in metres: x along the front from its middle to the east (the right hand of who looks at it), z out to the square from the
// glass, y up from the street before the middle
export const HALF = 22.5, DEEP = -16.2, PIER = 21, PROUD = 0.4 // PIER: where the white frame's inner edge runs; PROUD: how far it stands out
export const FLOOR = 1.35, FOOT = 6.15, BEAM = [6.3, 7.4], ROOF_Y = 64.6, CAP = 66, TOP = 66.9, CROWN = 69
export const PODIUM = { half: 20.6, low: [1.35, 4.2], high: [4.85, 6] }
// the white bars, one a storey: two high storeys, then even ones; L, R: where each ends at the wave of green glass
export const BARS = [11.5, 16.1, ...Array.from({ length: 14 }, (_, i) => +(19.45 + 3.35 * i).toFixed(2))]
export const L = [-5.5, -5.75, -6.1, -6.6, -7.25, -7.85, -8.2, -8.15, -7.7, -7.05, -6.65, -6.25, -6, -5.95, -5.85, -5.8]
export const R = [5.8, 5.55, 5.25, 4.7, 4.28, 4.1, 4.05, 4.1, 4.1, 4.25, 4.7, 5.05, 5.2, 5.35, 5.45, 5.5]
export const OVER = 0.45, MID = 6.3 // the bars run this far past the white line; MID: half the width of the raised middle
// a smooth line through [y, x] pairs
export const through = P => y => {
	let i = 1; while (i < P.length - 1 && y > P[i][0]) i++
	const a = P[i - 1], b = P[i], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), s = (p, q) => (q[1] - p[1]) / (q[0] - p[0]), m = k => k <= 0 || k >= P.length - 1 ? 0 : (s(P[k - 1], P[k]) + s(P[k], P[k + 1])) / 2, h = b[0] - a[0]
	return a[1] * (1 + 2 * t) * (1 - t) ** 2 + m(i - 1) * h * t * (1 - t) ** 2 + b[1] * t * t * (3 - 2 * t) + m(i) * h * t * t * (t - 1)
}
const wave = (A, s) => through([[BEAM[1], A[0] - s * 0.05], ...BARS.map((y, i) => [y, A[i] - s * OVER]), [CAP + 0.01, s * -MID]])
export const left = wave(L, 1), right = wave(R, -1)
// the sides: a strip of blue glass up the grey wall (z from, to), a paler field from PALE to the front
export const STRIP = { z: [-8.7, -7.35], y: [6.6, 64.3] }, PALE = -2.9
// behind: the west arm with its green glass, the rest low (east side: a night picture), round an open court. z of its far end: the outline's
export const ARM = { x: [-22.4, -9.85], end: -34.4, foot: 6.4, top: 19.6, bars: [11.4, 16.1], barEnd: -24.3 }, LOW = { x: 22.4, z: -26.9, end: -34, top: 6.2, court: 2.6 }
export const TERRACE = { half: 21.9, z: 5 }, PORTAL = { x: [3.55, 5.1], z: [5.4, 6.9], top: 7.7, beam: [6.15, 7.05] }, STEPS = { half: 3.4, z: 5, n: 8, tread: 0.33 }, GRASS = 8
export const NAME = 'ƏMƏK VƏ ƏHALİNİN SOSİAL MÜDAFİƏSİ NAZİRLİYİ'
