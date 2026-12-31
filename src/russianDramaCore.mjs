// The Russian Drama Theatre (Samad Vurghun's; the Mikado cinema of 1916, today's fronts from the rebuilding of the 2000s): its measures, in
// metres. x runs along the front on Xaqani street, 0 in the middle, to the east; z out of it; y up from the paving. No three.js.
// Plan: OSM's outline. Heights and the fronts' division: worked out from a panorama and photos, good to about half a metre.
// Photos, panoramas and aerial imagery were looked at on 2026-12-28, not copied or traced.
export const HALF = 20.45, TOP = 13.2, BASE = 0.65
export const ARCHES = { n: 7, from: -18.3, pitch: 3.65, half: 1.35, spring: 9.05 } // the front's blind arches; each holds two lower ones, further in
export const NEST = [{ half: 1.2, spring: 5.4, z: -0.72 }, { half: 1.02, spring: 3.68, z: -0.86 }], RECESS = -0.6
export const TIERS = [[4.9, 6.7, -0.12], [3.3, 4.9, -0.24], [0, 3.3, -0.36]] // the piers draw in going down: from, to, how far back
export const WINDOWS = [1, 2, 3, 4], WINDOW = [0.75, 0.95, 2.9] // bays with a window: half width, sill, head
export const GLASS = { from: 8.9, to: 15.4, head: 13.4, top: 15, deep: 14, cols: 6, rows: 11, door: [11.07, 14.32, 4.27] }
export const WING = { top: 10.6, arch: 16.95, door: 19.05, floor: 1.35, deep: 15.6 }
export const SIDE = { arch: -5, edge: -8.4, bay: 3.3, tops: [12.3, 11.5, 10.8], sills: [6.3, 5.4, 4.6], feet: [4.3, 3.7, 3.2], plane: [-0.1, -0.45, -0.8], wall: -1.2, end: -39, top: 10.4 } // the side street
export const PLAN = [[-HALF, 0], [HALF, 0], [HALF - 0.1, -15.6], [HALF - 0.2, -37], [9.3, -37], [9.4, -14], [2.5, -14], [2.4, -39], [-20.6, -39]]
export { line } from './letters.mjs?v=4'
export const archX = i => ARCHES.from + ARCHES.pitch * (i + 0.5)
// [text, height, foot]
export const FRONT_TEXT = [['SƏMƏD VURĞUN', 0.15, 2.72], ['AZƏRBAYCAN DÖVLƏT', 0.14, 2.38], ['AKADEMİK', 0.14, 2.14], ['RUS DRAM TEATRI', 0.17, 1.82]]
export const SIDE_TEXT = [['АЗЕРБАЙДЖАНСКИЙ', 0.14, 3.42], ['ГОСУДАРСТВЕННЫЙ', 0.14, 3.18], ['АКАДЕМИЧЕСКИЙ', 0.14, 2.94], ['РУССКИЙ', 0.19, 2.6], ['ДРАМАТИЧЕСКИЙ', 0.17, 2.3], ['ТЕАТР', 0.2, 1.96], ['САМЕДА ВУРГУНА', 0.12, 1.6]]
