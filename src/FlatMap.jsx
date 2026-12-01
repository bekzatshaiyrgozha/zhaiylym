import meta from './data/meta.json' with { type: 'json' }
import { LEVEL_COLOR, ZONES } from './conditions.js'

const [W, H] = meta.size

/** The same map without 3D, for old devices and for people who prefer a flat view. */
export default function FlatMap({ pastures, selected, onSelect, layer, year, herdAt, t }) {
  const level = Object.fromEntries(pastures.map((p) => [p.id, p.condition]))
  return (
    <svg className="flat" viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="group" aria-label={t.place}>
      <image href="./data/satellite.webp" x={-W / 2} y={-H / 2} width={W} height={H} />
      {layer === 'vegetation' && <image href={`./data/ndvi-${year}.webp`} x={-W / 2} y={-H / 2} width={W} height={H} opacity=".85" />}
      {ZONES.map((z) => (
        <g key={z.code} role="button" tabIndex="0" aria-pressed={z.code === selected} aria-label={`${t.zone} ${z.code}, ${t[level[z.code]]}`} onClick={() => onSelect(z.code)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(z.code)}>
          <polygon points={z.ring.map((p) => p.join(',')).join(' ')} fill={LEVEL_COLOR[level[z.code]]} fillOpacity={layer === 'condition' ? 0.5 : 0.04} stroke={z.code === selected ? '#ffc04a' : '#f3ead2'} strokeWidth={z.code === selected ? 110 : 45} />
          <text x={z.at[0]} y={z.at[1]}>{z.code}</text>
        </g>
      ))}
      {herdAt && <circle cx={herdAt[0]} cy={herdAt[1]} r="190" className="herd-dot" />}
    </svg>
  )
}
