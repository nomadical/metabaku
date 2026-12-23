#!/usr/bin/env node
// Checks the wet-ground model (src/surfaceWeatherCore.mjs) on made-up days:  node scripts/test_surface_weather.mjs
import { surfaceFrom } from '../src/surfaceWeatherCore.mjs'

const NOW = Date.UTC(2026, 3, 10, 14, 45), stamp = t => new Date(t).toISOString().slice(0, 16)
// rain: mm in each of the last hours, latest last
function day(rain, now = {}, { temp = 12, sun = 100, snowfall = [] } = {}) {
	const n = 24, get = (a, i) => a[a.length - n + i] || 0, H = Math.floor(NOW / 3600e3) * 3600e3
	const all = v => Array(n).fill(v)
	return surfaceFrom({
		current: { time: stamp(NOW), interval: 900, temperature_2m: temp, precipitation: 0, weather_code: 3, wind_speed_10m: 4, snow_depth: 0, ...now },
		hourly: { time: all(0).map((_, i) => stamp(H - (n - 1 - i) * 3600e3)), precipitation: all(0).map((_, i) => get(rain, i)), snowfall: all(0).map((_, i) => get(snowfall, i)), temperature_2m: all(temp), shortwave_radiation: all(sun), wind_speed_10m: all(4) },
	})
}
let bad = 0
const check = (what, s, ok) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, Object.entries(s).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')) }
let s
s = day([]); check('dry day', s, !s.wet && !s.puddle && !s.snow)
s = day([], { weather_code: 61 }); check('rain just started, gauge still 0: wet, hardly a puddle', s, s.wet > 0.9 && s.puddle < 0.3)
s = day([3, 3, 3], { weather_code: 63, precipitation: 0.8 }); check('three hours of rain: soaked, puddles', s, s.wet === 1 && s.puddle > 0.8)
s = day([4, 4, 0]); check('an hour after rain: still damp, puddles', s, s.wet > 0.05 && s.wet < 0.7 && s.puddle > 0.5)
s = day([4, 4, 0, 0, 0, 0]); check('four hours after: dry but for puddles', s, !s.wet && s.puddle > 0.1)
s = day([4, 4, ...Array(16).fill(0)]); check('the day after: dry', s, !s.wet && !s.puddle)
const hot = day([4, 4, 0], {}, { temp: 32, sun: 800 }), cold = day([4, 4, 0], {}, { temp: 3, sun: 0 })
check('dries faster in summer sun', hot, hot.wet < cold.wet)
s = day([], { weather_code: 73, snow_depth: 0.03, temperature_2m: -2 }, { temp: -2, snowfall: [1, 1, 1] }); check('snowing below zero: snow, not wet', s, s.snow > 0.5 && !s.wet)
s = day([], { snow_depth: 0.03, temperature_2m: 4 }, { temp: 4 }); check('thaw: snow and wet', s, s.snow > 0.5 && s.wet > 0.5)
s = surfaceFrom({ current: { time: stamp(NOW), temperature_2m: 10, precipitation: 0, weather_code: 0, wind_speed_10m: 2 } }); check('no history in the answer: dry', s, !s.wet && !s.snow)
process.exit(bad ? 1 : 0)
