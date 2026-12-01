import { describe, expect, it } from 'vitest'
import { NORMS } from './norms.js'
import { anonymousReport, blockReason, buildPlan, capacityDays, herdNeed } from './planner.js'
import { PASTURES } from './samplePastures.js'

const abay = NORMS[0]
const herd = { sheep: 100, cattle: 20, horses: 10, camels: 0 }

describe('herdNeed', () => {
  it('uses the official hectares per animal', () => expect(herdNeed(herd, abay, false)).toBe(100 * 1.5 + 20 * 7.5 + 10 * 9))
  it('needs more land when the pasture is degraded', () => expect(herdNeed(herd, abay, true)).toBeGreaterThan(herdNeed(herd, abay, false)))
  it('ignores empty and negative numbers', () => expect(herdNeed({ sheep: -5, cattle: '' }, abay, false)).toBe(0))
})

describe('blockReason', () => {
  it('rests very poor land', () => expect(blockReason({ condition: 'veryPoor', water: true })).toBe('rest'))
  it('blocks land without water', () => expect(blockReason({ condition: 'good', water: false })).toBe('water'))
})

describe('capacityDays', () => {
  it('is a full season when the area equals the need', () => expect(capacityDays({ area: 390, condition: 'good' }, herd, abay)).toBe(210))
  it('is zero for an empty herd', () => expect(capacityDays({ area: 390, condition: 'good' }, {}, abay)).toBe(0))
})

describe('buildPlan', () => {
  it.each([7, 21, 60])('never exceeds capacity or leaves gaps (stay %i)', (stay) => {
    const big = { sheep: 600, cattle: 60, horses: 40, camels: 5 }
    const plan = buildPlan(PASTURES, big, abay, stay)
    const used = {}
    let next = 1
    for (const s of plan.steps) {
      expect(s.from).toBe(next)
      next = s.to + 1
      used[s.id] = (used[s.id] || 0) + s.to - s.from + 1
    }
    for (const p of PASTURES) expect(used[p.id] || 0).toBeLessThanOrEqual(blockReason(p) ? 0 : capacityDays(p, big, abay))
    expect(plan.covered + plan.missing).toBe(plan.season)
  })
  it('covers the season for a small herd', () => expect(buildPlan(PASTURES, herd, abay).missing).toBe(0))
  it('reports missing days for a herd that is too large', () => expect(buildPlan(PASTURES, { sheep: 5000 }, abay).missing).toBeGreaterThan(0))
  it('returns an empty plan for an empty herd', () => expect(buildPlan(PASTURES, {}, abay).steps).toEqual([]))
})

describe('anonymousReport', () => {
  it('contains no herd, name, distance or location data', () => {
    for (const row of anonymousReport(PASTURES)) expect(Object.keys(row).sort()).toEqual(['area', 'condition', 'water'])
  })
})
