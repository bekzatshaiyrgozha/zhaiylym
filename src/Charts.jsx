import { useState } from 'react'

/** Columns for one value per year. The chosen year is bright, and every column can be pressed. */
export function YearColumns({ years, values, max, year, onYear, bad, unit, label, reference }) {
  const [over, setOver] = useState(null)
  const shown = over ?? years.indexOf(year)
  const low = Math.min(...values)
  return (
    <div className="columns" role="group" aria-label={label} onPointerLeave={() => setOver(null)}>
      <div className="plot" style={reference ? { '--ref': `${(reference / max) * 100}%` } : undefined} data-ref={reference ? '' : undefined}>
        {values.map((v, i) => (
          <button key={years[i]} className={`${bad(v) ? 'bad' : ''} ${years[i] === year ? 'now' : ''}`} aria-pressed={years[i] === year} aria-label={`${years[i]}: ${v} ${unit}`}
            onPointerEnter={() => setOver(i)} onFocus={() => setOver(i)} onBlur={() => setOver(null)} onClick={() => onYear(years[i])}>
            {(i === shown || (v === low && over === null && bad(v))) && <b>{v}</b>}
            <i style={{ height: `${Math.max(2, (v / max) * 100)}%` }} />
            <span>{String(years[i]).slice(2)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** One zone's grass over the years as a line around its own average (100%). */
export function GrassLine({ years, values, year, label }) {
  const [over, setOver] = useState(null)
  const i = over ?? years.indexOf(year)
  const lo = Math.min(75, ...values) - 3
  const hi = Math.max(118, ...values) + 3
  const [w, h] = [300, 96]
  const x = (k) => 14 + (k * (w - 28)) / (years.length - 1)
  const y = (v) => 10 + ((hi - v) / (hi - lo)) * (h - 28)
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setOver(Math.min(years.length - 1, Math.max(0, Math.round((((e.clientX - r.left) / r.width) * w - 14) / ((w - 28) / (years.length - 1))))))
  }
  return (
    <figure className="grass">
      <figcaption><b>{values[i]}%</b><span>{years[i]}</span></figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${label}: ${years.map((q, k) => `${q} ${values[k]}%`).join(', ')}`} onPointerMove={move} onPointerLeave={() => setOver(null)}>
        <line x1="8" x2={w - 8} y1={y(100)} y2={y(100)} className="avg" />
        <text x={w} y={y(100) + 14} textAnchor="end">100%</text>
        <line x1={x(i)} x2={x(i)} y1="4" y2={h - 16} className="cross" />
        <polyline points={values.map((v, k) => `${x(k)},${y(v)}`).join(' ')} />
        {values.map((v, k) => <circle key={k} cx={x(k)} cy={y(v)} r={k === i ? 5 : 3} className={k === i ? 'now' : ''} />)}
        {years.map((q, k) => <text key={q} x={x(k)} y={h - 2} textAnchor="middle" className={k === i ? 'now' : ''}>{String(q).slice(2)}</text>)}
      </svg>
    </figure>
  )
}
