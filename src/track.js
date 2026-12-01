import { ZONES } from './conditions.js'

const byCode = Object.fromEntries(ZONES.map((z) => [z.code, z]))
const MOVE = 0.8 // share of the first day that is spent walking to the next zone

/** Where the herd grazes inside a zone: a slow loop around its middle. */
function loop(zone, days) {
  const r = Math.sqrt(zone.area * 1e4) * 0.2
  return [zone.at[0] + Math.sin(days * 0.9) * r, zone.at[1] + Math.sin(days * 0.63 + 0.8) * r * 0.7]
}

/** Position of the herd (local metres) on a day of the plan. Day 0 is the camp. */
export function track(plan, day, camp) {
  const steps = plan?.steps ?? []
  if (!steps.length || day <= 0) return { at: camp, step: null, moving: false }
  const passed = Math.max(0, day)
  const i = Math.max(0, steps.findLastIndex((x) => x.from - 1 <= passed))
  const step = steps[i]
  const zone = byCode[step.id]
  const since = Math.min(passed, step.to) - (step.from - 1)
  if (since < MOVE) {
    const before = steps[i - 1]
    const from = before ? loop(byCode[before.id], before.to - (before.from - 1) - MOVE) : camp
    const to = loop(zone, 0)
    const k = since / MOVE
    return { at: [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k], step, moving: true }
  }
  return { at: loop(zone, since - MOVE), step, moving: false }
}
