#!/usr/bin/env node
// Checks the buses' timetable (src/busService.mjs):  node scripts/test_bus_service.mjs
import { headwayOf, serviceOf, inService, keepTrip, shareAt, routeKind } from '../src/busService.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const at = (hhmm, day = 16) => Date.parse(`2026-12-${day}T${hhmm}:00+04:00`) / 1000
// the departures of a route that run between two moments, as busSim asks: one slot every headway
const departures = (r, from, to) => { const h = headwayOf(r) * 60, out = []; for (let k = Math.ceil(from / h); k * h <= to; k++) if (keepTrip(r, k * h, k)) out.push(k * h); return out }
const gaps = d => d.slice(1).map((t, i) => (t - d[i]) / 60)

check('kinds: express, city, outer, settlements', [routeKind('H1'), routeKind('E1'), routeKind('7A'), routeKind('125'), routeKind('553')].join() === '0,0,1,2,3')
const city = { number: '88', carrier: 'BakuBus MMC' }, far = { number: '553', carrier: '' }, air = { number: 'H1' }
check('a city route runs closer together than one to the settlements', headwayOf(city) < headwayOf(far), `${headwayOf(city)} and ${headwayOf(far)} min`)
check('a route that says its headway and hours is taken at its word', headwayOf({ number: '1', headwayMin: 4 }) === 4 && serviceOf({ number: '2', service: [5, 1] }).last === 1)
check('nothing leaves at three at night, or before the first bus', !inService(city, 3) && !inService(city, 5.5) && inService(city, 12))
check('hours past midnight wrap', inService({ number: '2', service: [5, 1] }, 0.5) && !inService({ number: '2', service: [5, 1] }, 2))
check('the airport express runs round the clock', inService(air, 3.5) && departures(air, at('01:00'), at('05:00')).length >= 4)
const night = gaps(departures(air, at('01:00'), at('05:00'))), day = gaps(departures(air, at('08:00'), at('09:30')))
check('every 20 minutes by day, about 45 at night', day.every(g => g === 20) && night.every(g => g >= 40 && g <= 60), `day ${day.join(' ')}; night ${night.join(' ')}`)
const peak = gaps(departures(city, at('08:00'), at('08:59'))), mid = gaps(departures(city, at('11:00'), at('15:00'))), h = headwayOf(city)
check('at the peak every slot runs', peak.every(g => g === h), peak.join(' '))
check('at midday two in three, never more than one slot skipped', mid.every(g => g === h || g === 2 * h) && Math.abs(mid.length / (240 / h) - shareAt(13)) < 0.1, mid.join(' '))
const all = gaps(departures(city, at('06:30'), at('22:30')))
check('through the whole day no gap over three slots', Math.max(...all) <= 3 * h, `longest ${Math.max(...all)} min`)
check('none after the last bus until morning', departures(city, at('00:30', 17), at('05:30', 17)).length === 0)
process.exit(bad ? 1 : 0)
