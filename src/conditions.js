import zoneData from './data/zones.json' with { type: 'json' }

export const YEARS = zoneData.years
export const ZONES = zoneData.zones
export const LEVELS = ['good', 'satisfactory', 'poor', 'veryPoor']
export const LEVEL_COLOR = { good: '#3fb27f', satisfactory: '#d8cf6a', poor: '#e58a3c', veryPoor: '#c8443f' }

/** Peak summer NDVI of one year as a percent of the zone's own average over all years. */
export function percentOfNormal(ndvi, index) {
  const mean = ndvi.reduce((a, b) => a + b, 0) / ndvi.length
  return Math.round((ndvi[index] / mean) * 100)
}

/** Our own rule, not an official scale. It is explained in tools/geo/README.md. */
export function levelOf(percent) {
  if (percent >= 100) return 'good'
  if (percent >= 90) return 'satisfactory'
  if (percent >= 80) return 'poor'
  return 'veryPoor'
}

/** Zones as the planner needs them: satellite condition of the year, replaced by what the herder saw. */
export function pasturesFor(year, edits = {}) {
  const i = Math.max(0, YEARS.indexOf(year))
  return ZONES.map((z) => {
    const percent = percentOfNormal(z.ndvi, i)
    return { id: z.code, area: z.area, at: z.at, percent, satellite: levelOf(percent), condition: levelOf(percent), water: true, ...edits[z.code] }
  })
}
