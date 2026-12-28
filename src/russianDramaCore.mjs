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
export const archX = i => ARCHES.from + ARCHES.pitch * (i + 0.5)
// letters as strokes on a grid 4 wide and 6 high: corners run together, strokes parted by |
const F = { A: '00 26 40|12 32', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33', Ə: '05 16 36 45 41 30 10 01 03 43', Ğ: '45 36 16 05 01 10 30 41 43 23|17 27', I: '00 06', İ: '00 06|07 08',
	K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', Ö: '01 05 16 36 45 41 30 10 01|17 18|37 38', O: '01 05 16 36 45 41 30 10 01', R: '00 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46|20 26', U: '06 01 10 30 41 46', V: '06 20 46', Y: '06 23 46|23 20', Z: '06 46 00 40',
	А: 'A', З: '05 16 36 45 44 33 13|33 42 41 30 10 01', Е: 'E', Р: '00 06 36 45 44 33 03', Б: '46 06 00 30 41 42 33 03', Й: '06 00 46 40|17 37', И: '06 00 46 40', Д: '-0 00 40 50|10 26 30', Ж: '20 26|06 23 46|00 23 40', Н: '00 06|40 46|03 43', С: 'C', К: 'K', Г: '00 06 46', О: 'O', У: '06 23|46 10 00', Т: 'T', В: 'B', Ы: '06 00 20 31 32 23 03|40 46', М: 'M', Ч: '06 04 13 43|46 40' }
export function line(text) { // [x0, y0, x1, y1] in units of the letters' height, and the line's width
	const out = []; let x = 0
	for (const c of text) {
		if (c === ' ') { x += 0.42; continue } let g = F[c]; if (!g) throw new Error('no letter ' + c); if (g.length === 1) g = F[g]; const slim = c === 'I' || c === 'İ'
		for (const s of g.split('|')) { const p = s.split(' ').map(q => [q[0] === '-' ? -0.4 : +q[0] === 5 && 'Д'.includes(c) ? 4.4 : +q[0], +q[1]]); for (let i = 1; i < p.length; i++) out.push([x + p[i - 1][0] * 0.15, p[i - 1][1] / 6, x + p[i][0] * 0.15, p[i][1] / 6]) } x += slim ? 0.22 : 0.82
	}
	return { strokes: out, w: x - 0.22 }
}
// [text, height, foot]
export const FRONT_TEXT = [['SƏMƏD VURĞUN', 0.15, 2.72], ['AZƏRBAYCAN DÖVLƏT', 0.14, 2.38], ['AKADEMİK', 0.14, 2.14], ['RUS DRAM TEATRI', 0.17, 1.82]]
export const SIDE_TEXT = [['АЗЕРБАЙДЖАНСКИЙ', 0.14, 3.42], ['ГОСУДАРСТВЕННЫЙ', 0.14, 3.18], ['АКАДЕМИЧЕСКИЙ', 0.14, 2.94], ['РУССКИЙ', 0.19, 2.6], ['ДРАМАТИЧЕСКИЙ', 0.17, 2.3], ['ТЕАТР', 0.2, 1.96], ['САМЕДА ВУРГУНА', 0.12, 1.6]]
