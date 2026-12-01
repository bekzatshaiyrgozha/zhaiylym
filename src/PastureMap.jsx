import { blockReason } from './planner.js'

const center = (points) => {
  const xy = points.split(' ').map((p) => p.split(',').map(Number))
  return [0, 1].map((i) => xy.reduce((s, p) => s + p[i], 0) / xy.length)
}

export default function PastureMap({ pastures, selected, onSelect, t, lang }) {
  return (
    <svg className="map" viewBox="0 0 760 500" role="group" aria-label={t.map}>
      <defs>
        <pattern id="rest" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="12" className="hatch" /></pattern>
      </defs>
      {pastures.map((p) => {
        const [x, y] = center(p.points)
        const why = blockReason(p)
        const label = `${p.id}, ${p.name[lang]}: ${t[p.condition]}${why ? `, ${why === 'rest' ? t.rest : t.noWater}` : ''}`
        return (
          <g key={p.id} className={`plot ${p.condition}`} role="button" tabIndex={0} aria-label={label} aria-pressed={selected === p.id}
            onClick={() => onSelect(p.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(p.id))}>
            <polygon points={p.points} />
            {why && <polygon points={p.points} fill="url(#rest)" className="over" />}
            <text x={x} y={y - 4} className="plot-id">{p.id}</text>
            <text x={x} y={y + 22} className="plot-note">{why === 'rest' ? t.rest : why === 'water' ? t.noWater : t[p.condition]}</text>
          </g>
        )
      })}
      <path className="river" d="M 740 360 C 660 350 640 440 560 440 S 430 420 380 480" />
      {selected && <polygon className="ring" points={pastures.find((p) => p.id === selected).points} />}
    </svg>
  )
}
