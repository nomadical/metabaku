// Baku Palace, the tower by the Gagarin bridge with the Museum of Modern Art in its foot, Yusif Səfərov street 5: its measures, shared
// with scripts/test_baku_palace.mjs. Floors, windows, bands, slabs and roof steps: four street panoramas of 2019 solved together against
// the outline's length (windows within about 10 cm; the top storeys within about half a metre). References only. Outline: OpenStreetMap (ODbL).
// The frame, in metres: the two street fronts meet, drawn on past the cut corner, at 0, 0. The south front runs along -x (z out to the
// street), the east front along -z (x out to the street), y up from the museum's door. The two fronts are each other's mirror image, so
// places along them are given once, as s from the cut corner
export const LEG = 4.32, DEEP = 15.5, LONG = 52.4, TIP = 54.1 // LEG: the cut corner; LONG: the end wall; TIP: where its balconies end
export const FLOOR = 3.76, FIRST = 9.38, ROWS = 12, floor = n => FIRST + FLOOR * (n - 1), sill = n => floor(n) + 0.42 // the top of slab n; windows on rows 1..12
export const SLAB = { thick: 0.45, out: 1.1 }, BAY = { back: 1, out: 1.3 }
export const GROUND = 3.87, BELT = [[3.87, 4.66], [6.28, 7.22]], RIBBON = [[4.66, 6.28], [7.22, 8.61]] // dark bands and the glass over them
export const PIER = 3.6, LOGGIA = [3.6, 11.73] // the dark pier at the corner and the balconies beside it
export const WINDOWS = [[15.43, 17.51], [20.3, 21.96], [24.62, 26.74], [28.92, 30.57]], SMALL = [[32, 33.58], [41.96, 43.5]], LAST = [45.23, 46.65]
export const WIN = 1.76, LOW = { up: 0.49, high: 0.81 }, SLIT = [34.41, 34.96]
export const STRIP = { fins: [[35.57, 36.3], [40.9, 41.6]], out: 1.5, back: 1.6 } // the dark strip of loggias between two fins
export const CORNER = 47.6 // from here to the end the balconies run on round the corner
export const STEPS = [[25.5, 16], [42.5, 15], [LONG, 13]] // up to where, and the slab that is the roof there
export const POSTS = [[7.1, 7.7], [11.8, 12.9], [19.7, 20.4], [24.1, 25.5], [28.9, 29.9], [32.3, 33.1], [36.5, 37.5], [41.3, 42.5]] // of the open top storeys
export const CAP = [64.3, 68], SPIRE = 70.4, SIGN = [1.1, 1.6]
// the museum on the ground floor: glazing with white bars laid crosswise, white pillars between; the east front has the door
export const MUSEUM = { bank: [3.85, 11.9], blank: [12, 14.3], poster: [14.3, 18.6], crossed: [[19.25, 22.78], [23.7, 30.98], [31.9, 34.99], [42.1, 47.17], [47.85, 52]], door: [24.54, 26.64], high: 2.07 }
