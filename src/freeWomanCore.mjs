// The Free Woman monument (Azad qadın heykəli) before the Ministry of Labour, by the Nizami metro: Fuad Əbdürrəhmanov's
// bronze of 1960 on Mikayıl Hüseynov's pillar of black granite. Its measures.
// Frame: x east along the ministry's front, z out to the south, y up from the paving round the steps; the origin is the
// middle of the round steps. Solved from two panoramas of May 2026 and one of February 2019 with the ministry as the
// yardstick (to about 40 cm), the plan beside an aerial picture. Panoramas and press photos were looked at, not copied.
export const STEPS = { n: 3, rise: 0.15, tread: 0.35, r: 3.5 } // r: of the platform on top
export const UP = STEPS.n * STEPS.rise // the platform and the terrace behind it
export const PLAZA = { r: 8.85, edge: 9.8, bank: 2 } // the paved round, its grey border, the planted slope round it
export const TERRACE = { half: 12, back: -9.6, stairs: [7, 8.5] }
// upright in front, thinner towards the top behind; courses of one height and a taller one on top
export const PILLAR = { half: 0.775, front: 1.05, foot: 2.3, top: 1.3, h: 10, courses: 12, course: 0.73 }
export const BUTTRESS = { half: 0.98, front: -0.35, foot: -2.25, head: -1.3, h: 2.4 }
export const PLINTH = { half: 1.3, front: -0.15, back: -2.6, h: 0.28 }
export const FIGURE = { h: 4, z: PILLAR.front - PILLAR.top / 2 } // where the bronze stands (data/monuments.json, scripts/build_free_woman.mjs)
// how deep the pillar reaches at a height over its foot
export const depth = y => PILLAR.foot + (PILLAR.top - PILLAR.foot) * y / PILLAR.h
