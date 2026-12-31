// Azəriqaz, 23 Yusif Səfərov street: its measures, shared with scripts/test_azeriqaz.mjs.
// Sizes and heights: the owner's front photo of 2022 solved against the outline's 61.6 m, checked by a person standing at the door in a
// panorama of 2026; street panoramas of 2019 for the glass grid and the ends; aerial imagery for the roof. References only.
// Outlines: OpenStreetMap (ODbL).
// The frame, in metres: x along the front, to the right (north) as one looks at it from the avenue, z out to the avenue, y up from the
// pavement; 0, 0 is the middle of the front, in the plane of the pillars
export const HALF = 30.8, DEEP = 17.9, LAND = 1.35, STEPS = 8, TREAD = 0.34
export const FLOOR = 4.2, SILL = 1.55 // a storey: a low row of panes, then a high one
export const LEVELS = [LAND, ...[3.4, 7.6, 11.8, 16, 20.2].map(v => v + LAND)] // the lobby, then five storeys
export const TOP = { wing: LAND + 22.5, tower: LAND + 24.7 }
const X = v => HALF - v // measured from the north end in the photo
export const PILLARS = [[X(0.75), X(0)], [X(3.8), X(2.9)], [X(15.3), X(14.2)], [X(54.9), X(53.9)], [X(61.6), X(60.6)]]
export const NORTH = { x0: X(15.3), x1: X(0), core: X(7.3), back: -5.2 }, SOUTH = { x0: X(61.6), x1: X(53.9) } // the two taller ends; beyond `core` the north one runs right through
export const GLASS = { tower: -0.55, wing: -1.1 }, PANE = 1.3
export const BARS = [[LEVELS[5], X(36.2), X(53.9)], [LEVELS[4], X(30), X(53.9)], [LEVELS[3], X(15.3), X(53.9)], [LEVELS[2], X(15.3), X(40.1)]] // the pink bars across the wing: height, from, to
export const RODS = [[X(11.6), LAND + 5.2, LAND + 21], [X(9), LAND + 7.4, LAND + 19.7], [X(6.4), LAND + 5.2, LAND + 21.2]] // and up the tower: x, from, to
export const SIGN = { x0: X(14.2), x1: X(3.8), y0: LAND + 11.5, y1: LAND + 12.85, text: [X(12.7), X(5.4)] }
export const DOOR = { x: X(9.45), w: 2.3, h: 2.9 }, CANOPY = { y: LAND + 3.8, out: 1.7 }
export const STAIR = { x0: X(14.7), x1: X(3.3), land: 1.7 }, stairEnd = STAIR.land + STEPS * TREAD
export const ground = (x, z) => 0.0078 * x - 0.016 * z - 0.07 // the pavement, by the game's terrain
export const APRON = 9.4 // the paving before it ends here
// the two-storey stone house at its north end: an L in plan
export const HOUSE = { x0: 30.95, x1: 62.4, z1: 7.4, z0: -10.5, wing: 50.3, back: -42.8, plinth: 1, band: 5.2, top: 9.6, bay: 55 }
