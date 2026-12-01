import { describe, expect, it } from 'vitest'
import { levelOf, pasturesFor, percentOfNormal, YEARS, ZONES } from './conditions.js'
import places from './data/places.json' with { type: 'json' }
import { LANGS, T } from './i18n.js'
import { ANIMALS, NORMS, PLAINS_NORMS } from './norms.js'
import { anonymousReport, blockReason, buildPlan, capacityDays, herdNeed } from './planner.js'
import { track } from './track.js'

const steppe = NORMS.find((n) => n.id === 'steppe')
const herd = { sheep: 100, cattle: 20, horses: 10, camels: 0 }
const big = { sheep: 5200, cattle: 560, horses: 330, camels: 0 }

describe('herdNeed', () => {
  it('uses the official hectares per animal', () => expect(herdNeed(herd, steppe, false)).toBeCloseTo(100 * 1.3 + 20 * 6.5 + 10 * 7.8))
  it('needs more land when the pasture is degraded', () => expect(herdNeed(herd, steppe, true)).toBeGreaterThan(herdNeed(herd, steppe, false)))
  it('ignores empty and negative numbers', () => expect(herdNeed({ sheep: -5, cattle: '' }, steppe, false)).toBe(0))
})

describe('norms', () => {
  it.each([...NORMS, ...PLAINS_NORMS])('$id: degraded land always needs more hectares', (n) => {
    for (const a of ANIMALS) expect(n[a][1]).toBeGreaterThan(n[a][0])
    expect(n.season[1]).toBeGreaterThan(n.season[0])
  })
})

describe('blockReason', () => {
  it('rests very poor land', () => expect(blockReason({ condition: 'veryPoor', water: true })).toBe('rest'))
  it('blocks land without water', () => expect(blockReason({ condition: 'good', water: false })).toBe('water'))
})

describe('capacityDays', () => {
  it('is a full season when the area equals the need', () => expect(capacityDays({ area: 338.1, condition: 'good' }, herd, steppe)).toBe(140))
  it('is zero for an empty herd', () => expect(capacityDays({ area: 338, condition: 'good' }, {}, steppe)).toBe(0))
})

describe('buildPlan', () => {
  it.each(YEARS.flatMap((y) => [7, 14, 40].map((s) => [y, s])))('grass of %i, stay %i: no gaps and never above capacity', (year, stay) => {
    const pastures = pasturesFor(year)
    const plan = buildPlan(pastures, big, steppe, stay, places.camp)
    const used = {}
    let next = 1
    for (const s of plan.steps) {
      expect(s.from).toBe(next)
      next = s.to + 1
      used[s.id] = (used[s.id] || 0) + s.to - s.from + 1
    }
    for (const p of pastures) expect(used[p.id] || 0).toBeLessThanOrEqual(blockReason(p) ? 0 : capacityDays(p, big, steppe))
    expect(plan.covered + plan.missing).toBe(plan.season)
  })
  it('covers the season for a small herd', () => expect(buildPlan(pasturesFor(2026), herd, steppe).missing).toBe(0))
  it('reports missing days for a herd that is too large', () => expect(buildPlan(pasturesFor(2026), { sheep: 50000 }, steppe).missing).toBeGreaterThan(0))
  it('returns an empty plan for an empty herd', () => expect(buildPlan(pasturesFor(2026), {}, steppe).steps).toEqual([]))
  it('goes to the nearest of equally healthy zones first', () => {
    const make = (id, x) => ({ id, area: 500, at: [x, 0], condition: 'good', water: true })
    expect(buildPlan([make('far', 9000), make('near', 100), make('middle', 4000)], big, steppe, 5, [0, 0]).steps.slice(0, 3).map((s) => s.id)).toEqual(['near', 'middle', 'far'])
  })
  it('skips a zone that the herder marked as dry', () => {
    const id = buildPlan(pasturesFor(2026), big, steppe).steps[0].id
    expect(buildPlan(pasturesFor(2026, { [id]: { water: false } }), big, steppe).steps.map((s) => s.id)).not.toContain(id)
  })
})

describe('real zones', () => {
  it('have a size, nine years of grass and a place inside the study area', () => {
    expect(new Set(ZONES.map((z) => z.code)).size).toBe(ZONES.length)
    for (const z of ZONES) {
      expect(z.area).toBeGreaterThan(290)
      expect(z.ndvi).toHaveLength(YEARS.length)
      for (const v of z.ndvi) expect(v > 0.2 && v < 0.95).toBe(true)
      expect(Math.abs(z.at[0]) < 13000 && Math.abs(z.at[1]) < 10000).toBe(true)
      expect(z.elevation[0] > 1800 && z.elevation[2] < 3000).toBe(true)
    }
  })
  it('compares each year with the zone’s own average', () => expect(percentOfNormal([0.4, 0.6, 0.5], 1)).toBe(120))
  it.each([[100, 'good'], [99, 'satisfactory'], [90, 'satisfactory'], [89, 'poor'], [80, 'poor'], [79, 'veryPoor']])('%i%% is %s', (p, level) => expect(levelOf(p)).toBe(level))
  it('lets the herder replace the satellite value', () => expect(pasturesFor(2026, { N5: { condition: 'veryPoor' } }).find((p) => p.id === 'N5').condition).toBe('veryPoor'))
})

describe('track', () => {
  const plan = buildPlan(pasturesFor(2026), big, steppe, 14, places.camp)
  it('starts at the camp', () => expect(track(plan, 0, places.camp).at).toEqual(places.camp))
  it('never jumps between two moments', () => {
    let last = track(plan, 0.001, places.camp).at
    for (let d = 0.01; d <= plan.covered; d += 0.01) {
      const { at } = track(plan, d, places.camp)
      expect(Math.hypot(at[0] - last[0], at[1] - last[1])).toBeLessThan(400)
      last = at
    }
  })
})

describe('anonymousReport', () => {
  it('contains no herd, name, distance or location data', () => {
    for (const row of anonymousReport(pasturesFor(2026))) expect(Object.keys(row).sort()).toEqual(['area', 'condition', 'water'])
  })
})

describe('translations', () => {
  it.each(Object.keys(LANGS))('%s has every text', (lang) => expect(Object.keys(T[lang]).sort()).toEqual(Object.keys(T.en).sort()))
})
