// Measures of the 28 May metro station's entrance hall (rebuilt 2013 to 2015) on Station Square: a folded shell the colour of pale bronze
// round a glass hall, its two long faces leaning out to a prow over the square that stands on a tapering foot.
// Plan after OSM's outline and aerial imagery (the lean of its high edges taken off); heights read against people and the foot in photos
// (Commons 2016, November 2024 and 2026; visitors' panoramas, September 2023 and May 2026; news photos of the opening). All looked at, not copied.
// Metres in the building's own frame: x along the square's front from under the prow's tip to the east corner, z out of it, y up from the
// paving at the foot. Not in the photos, so guessed: the north and east walls, the roof's own heights, the hall inside.
export const SOFFIT = 6.2, FLOOR = 1.2, DECK = 8.4, COPE = 0.75 // the shell's underside, the hall's floor, the low roof, the pale strip along the top edge
// the shell's top edge: the prow, the east corner, the north-east and the north-west one
export const TIP = [0, 16.5, 0], EAST = [77.5, 11.2, 0], NE = [82.1, 10.4, -37.4], NW = [20.8, 11, -44.7]
// its lower edge: the corner over the foot, and where the two faces end
export const FOLD = [7.5, SOFFIT, -5.9], EAST_LOW = [76.4, SOFFIT, -1.9], NW_LOW = [22.2, SOFFIT, -43.4]
export const BANDS = 6 // the faces' panels, one above the other, grooves between
// the roof seen from above: the two bands behind the prow, the raised plane whose edge crosses the low roof
export const INNER = [11.8, 14.4, -9.35], INNER_E = [74.3, 10.9, -1.9], INNER_N = [22.4, 10.7, -41.9], APEX = [64.6, 12.3, -5.9]
// the foot: its corner at the ground, how wide each of its two faces is above and below
export const FOOT = { at: [9.6, -7.3], top: 5.6, low: 2.7 }
// the glass hall's walls, from the north-west round by the south to the east: [x, z]
export const HALL = { nw: [27, -42.6], sw: [15.4, -9.6], se: [74.6, -3.9], ne: [80.9, -37.2] }
// along the front, from the south-west corner in metres: doors [from, leaves, metres a leaf], posters [from, to]
export const DOORS = [[1.6, 6, 1.15], [22.4, 2, 1.1], [43.6, 4, 1.1]], POSTERS = [[13, 20.4], [27.5, 35.5]]
export const DOOR_H = 2.7, SIDE = { glass: 9, doors: [1.2, 4, 1.1] } // the west side: glass by the foot, then brown panels
// the terrace before the glass and its steps
export const TERRACE = [[13.2, -5.2], [30, 0.9], [79, 1.8]], WEST = [[11.9, -9.4], [19.2, -27.8]], STEPS = 7, RISE = 0.17, TREAD = 0.36
// the square's white-edged beds nearest the station, read off the aerial imagery, metres east and north of `C`; one is narrower
// than there, to clear the drawn underpass stairs
export const C = [49.84881, 40.37994], TIP_AT = [-31.5, -43.3], TURN = 63.1
export const BEDS = [
	[[34.8, -18.6], [40.2, -16.9], [38.6, -20.7]], [[25.9, -21.3], [31, -19.8], [38, -22.6], [36.1, -28.7], [29.1, -27.1]],
	[[7.1, -30.2], [15.8, -25.8], [17, -30.9]], [[3.4, -32.1], [21.5, -36.6], [20.2, -38.6], [3.2, -34.2]],
	[[25.7, -32.1], [34.2, -33.9], [31.6, -43.2], [30.8, -43]],
	[[-63.7, -43.6], [-38.9, -35.7], [-37.9, -38.9], [-62.8, -46.8]]]
