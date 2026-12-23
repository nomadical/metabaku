// How wet, puddled and snowy the ground is, worked out from the last day's weather: rain wets it within
// minutes, a film dries in one to four hours (faster in sun, wind and warmth), puddles outlast it, snow lies as
// deep as the forecast model says. No three.js here: scripts/test_surface_weather.mjs runs it under Node.

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b)
export const isSnow = c => (c >= 71 && c <= 77) || c === 85 || c === 86
export const isRain = c => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95
// 0..1: how hard it falls, for the drops in the air
export const rainRate = c => !isRain(c) ? 0 : [51, 56, 61, 80].includes(c) ? 0.35 : [53, 63, 66, 81, 95].includes(c) ? 0.65 : 1
// mm/h the weather code stands for, when the gauge still says 0
const codeRain = c => !isRain(c) ? 0 : c <= 57 ? 0.3 : [1, 3, 8][[0.35, 0.65, 1].indexOf(rainRate(c))]

const DRY = { wet: 0, puddle: 0 }
// `hours` of steady weather: rain mm/h, temp °C, sun W/m², wind m/s
function step({ wet, puddle }, hours, { rain = 0, temp = 10, sun = 0, wind = 0 }) {
	const drying = (0.15 + sun / 600 + wind / 40) * clamp(0.5 + temp / 25, 0.25, 1.6)
	if (rain > 0.05) return { wet: clamp(wet + rain * 6 * hours), puddle: clamp(puddle + (rain * 0.3 - drying * 0.08) * hours) }
	return { wet: clamp(wet - drying * hours), puddle: clamp(puddle - drying * 0.3 * hours) }
}

// Open-Meteo's answer (current + the past hours) -> { wet, puddle, snow }, each 0..1
export function surfaceFrom({ current: c, hourly: h }) {
	let s = DRY
	const now = Date.parse(c.time + 'Z')
	let last = null
	for (let i = 0; i < (h?.time?.length || 0); i++) {
		const t = Date.parse(h.time[i] + 'Z')
		if (t > now) break
		// an hour's precipitation is the sum up to its stamp; the snow in it (cm, about 0.7 mm of water each) doesn't wet
		const rain = Math.max(0, (h.precipitation[i] || 0) - (h.snowfall?.[i] || 0) / 0.7)
		s = step(s, 1, { rain, temp: h.temperature_2m?.[i] ?? 10, sun: h.shortwave_radiation?.[i] ?? 0, wind: h.wind_speed_10m?.[i] ?? 0 })
		last = t
	}
	const falling = isSnow(c.weather_code)
	const rain = falling ? 0 : Math.max((c.precipitation || 0) * 3600 / (c.interval || 900), codeRain(c.weather_code))
	// since the last full hour; if it is raining now, for a quarter of an hour at least
	const since = last == null ? 0.25 : clamp((now - last) / 3600e3)
	s = step(s, rain ? Math.max(since, 0.25) : since, { rain, temp: c.temperature_2m, wind: c.wind_speed_10m })
	const depth = c.snow_depth || 0 // m
	const snow = Math.max(clamp(depth / 0.05), falling ? 0.3 : 0)
	if (snow > 0.05 && c.temperature_2m > 0.5) s = { wet: Math.max(s.wet, 0.7), puddle: Math.max(s.puddle, 0.4) } // thaw
	return { ...s, snow }
}
