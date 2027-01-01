// The house with the round loggias at the corner of Neftçilər avenue and Əziz Əliyev street 1A, under the Old City: its measures, shared
// with scripts/test_loggia_house.mjs. Bays and heights: street panoramas of 2019 and 2021 solved against the outline, aerial imagery for
// the roof. References only. Outline: OpenStreetMap (ODbL).
// The frame, in metres: x along the long front to the right (north) as one looks at it from the avenue, z out to the avenue, y up;
// 0, 0 is where the front bends, at the loggia's right-hand column
export const PLAN = { south: [-12.55, -5.69], bend: [0, 0], north: [35.67, 0], northBack: [36, -17.7], court: [[27.2, -17.8], [26.8, -12.25], [6.06, -12.7], [7.5, -19]], southBack: [-3.8, -23.4] }
export const SHORT = Math.hypot(12.55, 5.69), LONG = 35.67
export const PITCH = 3.92, FIRST = 2.05, BAYS = Array.from({ length: 9 }, (_, i) => FIRST + i * PITCH), Z = 3.05 // Z: the one bay left of the loggia, from the south corner
export const DOOR = 3, IRON = [3, 7, 8], STONE = [1, 3, 5, 7, 8] // bays with the door, an iron balcony, stone balconies
export const BAND = [5.2, 5.7], ENTAB = [11.2, 12.4], STRING = 16.2, CORNICE = [20.4, 22.3], RAIL = 23.4
export const SHOP = { half: 1, foot: 0.3, top: 3.55, sign: [3.95, 4.5] }
export const NOBLE = { off: 0.7, half: 0.48, sill: 6.5, spring: 8.55, arch: 1.55, at: 8.75, eye: 9.72 }
export const SECOND = { off: 0.64, half: 0.42, sill: 13, spring: 14.7 }, THIRD = { off: 0.64, half: 0.42, sill: 17, top: 18.75 }
// the loggia, in the short front's own frame (x from the south corner): its columns, how far the back wall lies behind
export const LOGGIA = { cols: [[5.75, 0], [8.45, 0.82], [11.2, 0.82], [SHORT, 0]], back: -1.9, rail2: 14, rail3: 17.7 }
