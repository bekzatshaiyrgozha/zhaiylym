import { ANIMALS } from './norms.js'

const DEGRADED = new Set(['poor', 'veryPoor'])
const RANK = { good: 0, satisfactory: 1, poor: 2, veryPoor: 3 }

/** Hectares the whole herd needs for a full season on restored or degraded land. */
export function herdNeed(herd, norm, degraded) {
  return ANIMALS.reduce((sum, a) => sum + Math.max(0, Number(herd[a]) || 0) * norm[a][degraded ? 1 : 0], 0)
}

/** Why a pasture must not be grazed now, or null when it can be used. */
export function blockReason(pasture) {
  if (pasture.condition === 'veryPoor') return 'rest'
  if (!pasture.water) return 'water'
  return null
}

/** Days this pasture can feed the herd without going over the official norm. */
export function capacityDays(pasture, herd, norm) {
  const need = herdNeed(herd, norm, DEGRADED.has(pasture.condition))
  return need > 0 ? Math.floor((pasture.area / need) * norm.season[0]) : 0
}

/**
 * Builds a rotation for one season. Healthier pastures go first, no stay is longer than
 * maxStay days, and no pasture is used for more days than its capacity.
 */
export function buildPlan(pastures, herd, norm, maxStay = 21) {
  const season = norm.season[0]
  const stay = Math.max(1, Math.floor(maxStay) || 1)
  const usable = pastures
    .filter((p) => !blockReason(p))
    .map((p) => ({ p, left: capacityDays(p, herd, norm) }))
    .sort((a, b) => RANK[a.p.condition] - RANK[b.p.condition] || a.p.km - b.p.km)
  const capacity = usable.reduce((s, u) => s + u.left, 0)
  const steps = []
  let day = 1
  while (day <= season && usable.some((u) => u.left > 0)) {
    for (const u of usable) {
      const days = Math.min(stay, u.left, season - day + 1)
      if (days <= 0) continue
      const last = steps.at(-1)
      if (last?.id === u.p.id) last.to += days
      else steps.push({ id: u.p.id, from: day, to: day + days - 1 })
      u.left -= days
      day += days
    }
  }
  const covered = day - 1
  return { season, capacity, covered, missing: season - covered, steps }
}

/** Safe to publish: conditions only, with no herd size, position, date or identity. */
export function anonymousReport(pastures) {
  return pastures.map(({ id, condition, water }) => ({ area: id, condition, water }))
}
