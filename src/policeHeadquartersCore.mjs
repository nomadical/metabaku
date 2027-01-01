// The Baku City Main Police Department, Yusif Səfərov street: its measures, shared with scripts/test_police_headquarters.mjs.
// Front and sides: five street panoramas of 2019 solved together against the outline's length (about 10 cm in front, 30 cm on the
// sides); entrance, plinth and materials: press photos. References only. Outline: OpenStreetMap (ODbL). Opened as five storeys, 5000 m².
// The frame, in metres: x along the street front from its middle to the north (the right hand of who looks at it), z out to the street
// from the white wall, y up from the yard. The building is the same on both sides of x = 0, and its sides repeat the front's corners
export const HALF = 30.45, OUT = 0.73, DEEP = -31.5 // OUT: how far the grey corners stand out of the white wall
export const WING = 20 // where the front's corners begin
export const SIDE = { end: -10.46, far: -21.01 } // the white middle of the sides lies between
export const COURT = { half: 13.95, z: -16.4 } // open to the back
// the strips of glass in the grey corners, metres from the building's edge: along the front and along the sides
export const STRIPS = [[0, 1.46], [2.37, 4.18], [6.24, 8.08], [8.98, 10.4]], SSTRIPS = [[0, 1.7], [2.55, 4.4], [6.55, 8.4], [9.35, 11.1]]
export const LOWER = [2.45, 8.9], UPPER = [9.7, 15.05], TOPS = [16.6, 18.15] // the strips' two parts and the long window over them
export const X = [9.15, 12.17, 15.3, 18.24], ROWS = [3.66, 6.96, 10.3, 13.6], W = 0.8, H = 0.84 // the white wall's windows: middles, half sizes
export const SX = [-4.06, 0, 4.06] // on the sides, from the middle of the white part
export const BAND = { foot: 15.9, glass: [16, 17.72], at: [[7.65, 13.11], [14.47, 19.7]], side: [[-5.2, -1.85], [-1.5, 1.5], [1.85, 5.2]] }
// the middle: bent like half a bay, glass between grey piers
export const BAY = { flat: 3.2, z: 1.4, half: 7.5, end: 0.6, glass: [5.95, 18.05], mid: 1.1, strips: [[0.1, 1.9], [2.72, 4.15]], top: [20.85, 21.5], foot: 18.1 }
export const PARAPET = { white: [18, 19.7], wing: [18.25, 20.25] }
export const PLINTH = 1.9, FLOOR = 1.75, CANOPY = { half: 7.6, out: 5, y: [4.72, 5.75], cols: [2.75, 6.7] }
export const STEPS = { half: 7.2, z: 5.5, n: 11, tread: 0.33, cheek: 1.4 }
export const EMBLEM = { y: 19.95, h: 2.2 }, NAME = 'BAKI ŞƏHƏR BAŞ POLİS İDARƏSİ'
export const YARD = { x: [-39.5, 38.2], back: -6, z: [15.5, 14.3] } // z: the fence at its south and north end
