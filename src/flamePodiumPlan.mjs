// The Flame Towers' podium: what stands where, in metres east and north of 49.8264, 40.36. No three.js.
// Read off Street View panoramas from the streets round it and Esri aerial imagery (looked at 2026-12-28, not copied or traced), good to
// one or two metres; heights by eye against the storeys. h: metres over the street before it.
export const AT = [49.8264, 40.36], KX = 84815, KY = 110540
// the slanted stone "rocks": o: a point on the street line, u: along it, n: inwards from it. Each rock: s0, s1 along the line, d deep, h high;
// lean: how far the top stands in from the foot at its left, right, front and back; dip: how much lower the top is at the right end;
// holes: openings in the street face, [kind, left, right, foot, head, how far the head is shifted], in shares of the face
export const ROCKS = [
	{ o: [-52, -41], u: [0.676, -0.737], n: [0.737, 0.676], rocks: [
		{ s: [-5, 3.4], d: 8.6, h: 14.5, lean: [0.6, 1.6, 1.4, 2], dip: 2.4, tilt: 0.1, holes: [['glass', 0.2, 0.86, 0.02, 0.27, 0.06], ['slot', 0.3, 0.72, 0.62, 0.68, 0.02]] },
		{ s: [4.2, 15], d: 12, h: 14.5, lean: [1.8, -0.6, 2.2, 1.6], dip: -1.8, tilt: -0.09, holes: [['glass', 0.1, 0.84, 0.02, 0.36, -0.08], ['slot', 0.42, 0.8, 0.74, 0.8, 0.03]] },
		{ s: [20, 30.4], d: 11, h: 20, lean: [2.2, 1.2, 2.6, 2.4], dip: 1.4, tilt: 0.12, holes: [['glass', 0.12, 0.42, 0.02, 0.2, 0.03], ['slit', 0.62, 0.7, 0.24, 0.86, 0.05]] },
		{ s: [31, 44], d: 8.6, h: 14, lean: [-0.8, 2.4, 1.6, 1.6], dip: 2.8, tilt: -0.07, holes: [['glass', 0.08, 0.56, 0.02, 0.3, 0.05], ['louvre', 0.66, 0.88, 0.04, 0.27, 0.02], ['slot', 0.2, 0.44, 0.58, 0.65, 0]] },
		{ s: [50, 66], d: 8.2, h: 14, lean: [2.4, 1.4, 1.6, 1.4], dip: -2, tilt: 0.08, holes: [['glass', 0.1, 0.44, 0.02, 0.32, 0.05], ['glass', 0.52, 0.86, 0.02, 0.28, -0.04], ['slot', 0.3, 0.7, 0.62, 0.69, 0.02]] },
	], links: [[15, 20, 9, 7], [44, 50, 7, 5]] }, // glass between two rocks: s0, s1, how far back, how high
	{ o: [66.4, -51], u: [-0.296, 0.955], n: [-0.955, -0.296], rocks: [{ s: [0, 35], d: 17, h: 20, lean: [3, 2.2, 3.4, 2], dip: 2.6, tilt: 0.07, holes: [['glass', 0.1, 0.62, 0.015, 0.5, 0.07], ['slot', 0.7, 0.93, 0.6, 0.66, 0.02], ['louvre', 0.72, 0.9, 0.05, 0.2, 0.02], ['slot', 0.2, 0.5, 0.72, 0.77, 0.02]] }], links: [], entrance: [0.1, 0.62] },
	{ o: [55, -14.6], u: [-0.31, 0.951], n: [-0.951, -0.31], rocks: [{ s: [0, 14.6], d: 15, h: 22, lean: [1.4, 2.4, 2.6, 2], dip: -2.4, tilt: -0.1, holes: [['louvre', 0.12, 0.5, 0.03, 0.2, 0.03], ['louvre', 0.12, 0.5, 0.23, 0.33, 0.03], ['slot', 0.3, 0.84, 0.62, 0.68, 0.03], ['glass', 0.62, 0.9, 0.02, 0.26, 0.02]] }], links: [] },
	{ o: [52.6, 3.4], u: [-0.29, 0.957], n: [-0.957, -0.29], rocks: [{ s: [0, 19.6], d: 13, h: 17, lean: [2, 2.6, 2.2, 1.8], dip: 2.2, tilt: 0.09, holes: [['glass', 0.08, 0.5, 0.02, 0.34, 0.05], ['louvre', 0.6, 0.86, 0.04, 0.3, 0.02], ['slot', 0.24, 0.66, 0.66, 0.72, 0.02]] }], links: [] },
]
export const CINEMA = { ring: [[-61.7, 25.1], [-54.2, 17.1], [-36.9, 15.6], [-19.7, 14.4], [-10, 15], [-8.6, 42.6], [-12.1, 51.8], [-18.9, 62.6], [-42.5, 42.9]], foot: 3.6, top: 12.5, out: 0.9 } // the red box: over a stone and glass storey
export const ATRIUM = { a: [-2, 8], b: [3, -44], half: 12, rise: 6.5 } // the lens-shaped glass vault
export const WEDGE = [[-20.4, -44.1], [-7.9, -42.9], [-5.6, -54.3], [-11.4, -62.1], [-21.5, -61]] // the sloping glass roof in its basin
// the western pool's south tip is drawn 3 m short: read off the imagery it ran into the last rock, so one of the two is that far out
export const POOLS = [[[15.9, 15.8], [23.9, 10.2], [30.8, -1.1], [35.3, -8], [33, -11.3], [26.2, -9.1], [20.5, -1.1], [15.9, 8]], [[-3.4, -62.1], [2.3, -65.6], [2.3, -72.3], [-1.1, -77.9], [-3.4, -79.6], [-7.2, -76.6], [-5.6, -73.4], [-5.6, -67.8]]]
export const TUB = [38, -35, 2.6]
export const MOUNDS = [[24, -52, 7.5, 5, 3], [7, -91, 4, 5.5, 3], [27, 18.5, 5.5, 4, 2], [29, -28, 5, 4, 3]] // terraced lawns: middle, radii, how many steps of wall
// their foot, on OSM's edge of the podium
export const SWEEP = [[60.8, -70.6], [67.5, -81], [72.6, -92], [73.6, -108], [71.6, -123.5], [63.9, -134.9], [52.3, -140.9], [36.5, -141.5], [23.8, -132.2], [14, -114]] // the striped steps sweeping round the south-east tower
export const BANDS = 9, TREAD = 0.95
export const onSweep = (p, more = 0) => p[0] > 13 && p[1] < -69 && Math.min(...SWEEP.slice(1).map((b, i) => { const a = SWEEP[i], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(a[0] + d[0] * t - p[0], a[1] + d[1] * t - p[1]) })) < BANDS * TREAD + more
// is this place [east, north] taken up by a rock, from in front of its street face to near its back, or by the cinema?
export const taken = ([e, n], m = 0) => ROCKS.some(l => l.rocks.some(r => { const x = e - l.o[0], y = n - l.o[1], s = x * l.u[0] + y * l.u[1], d = x * l.n[0] + y * l.n[1]; return s > r.s[0] + 0.6 - m && s < r.s[1] - 0.6 + m && d > -8 && d < r.d - 2.4 })) || within(CINEMA.ring, [e, n])
export const within = (P, [x, y]) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
export const toEdge = (P, [x, y]) => Math.min(...P.map((a, i) => { const b = P[(i + 1) % P.length], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(a[0] + d[0] * t - x, a[1] + d[1] * t - y) }))
