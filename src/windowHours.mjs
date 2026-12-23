// How many windows are lit, by the hour. The facade shaders already leave some windows dark for good (empty
// rooms, houses nobody is in); of the rest, this is the share lit at a given hour of Baku's clock: homes fill up
// through the evening, go out one by one towards midnight, nearly all are dark by three, and some come on again
// before the winter sunrise. Glass office fronts are lit through the working day and the early evening, with a
// few floors left on overnight. Every window has its own hour to go out (a number of its own against the share),
// so they go one at a time. Whether it is dark enough to see them is the shaders' uNight, as before.
// No three.js: the uniform's value is a plain pair, [homes, offices].
const HOMES = [0.35, 0.2, 0.12, 0.08, 0.08, 0.12, 0.3, 0.5, 0.55, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.55, 0.65, 0.78, 0.9, 0.97, 1, 1, 0.9, 0.62]
const OFFICES = [0.1, 0.08, 0.08, 0.08, 0.08, 0.1, 0.15, 0.4, 0.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.75, 0.5, 0.35, 0.25, 0.15]

const at = (T, hour) => {
	const h = ((hour % 24) + 24) % 24, i = Math.floor(h), f = h - i
	return T[i] + (T[(i + 1) % 24] - T[i]) * f
}
// the shares at an hour (0-24, fractions welcome): [homes, offices]
export const litShare = hour => [at(HOMES, hour), at(OFFICES, hour)]

// one uniform for every shader with windows: in GLSL `uniform vec2 uLit`, a window is lit while its own number
// (0-1) is under uLit.x (homes) or uLit.y (offices)
export const uLit = { value: [1, 1] }
export function setWindowHour(hour) {
	const v = uLit.value
	v[0] = at(HOMES, hour); v[1] = at(OFFICES, hour)
}
