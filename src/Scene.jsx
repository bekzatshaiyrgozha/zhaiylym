import { useEffect, useRef, useState } from 'react'
import places from './data/places.json' with { type: 'json' }
import { LEVEL_COLOR, ZONES } from './conditions.js'

const RIVERS = [['Assy', 0.34], ['Assy', 0.74], ['Zhinishke', 0.5], ['Kara Archa Sai', 0.5], ['Kokbulak', 0.5]]

/** Places a river name on the middle part of its line. */
function riverLabels() {
  const seen = new Set()
  return RIVERS.flatMap(([en, k]) => {
    const lines = places.water.filter((w) => w.name?.en === en)
    if (!lines.length) return []
    const line = lines.reduce((a, b) => (b.path.length > a.path.length ? b : a))
    const at = line.path[Math.floor((line.path.length - 1) * k)]
    const key = at.join()
    if (seen.has(key)) return []
    seen.add(key)
    return [{ name: line.name, at }]
  })
}
const rivers = riverLabels()

export default function Scene({ api, pastures, lang, layer, year, selected, onSelect, plan, herd, day, onFrame, onReady, onFail, onTourEnd, active, t, herdText }) {
  const canvas = useRef(null)
  const layerRef = useRef(null)
  const [ready, setReady] = useState(false)
  const call = useRef({})
  call.current = { onSelect, onFrame, onTourEnd }
  const level = Object.fromEntries(pastures.map((p) => [p.id, p.condition]))

  useEffect(() => {
    let world = null
    let gone = false
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = Math.min(screen.width, screen.height) < 700
    import('./scene/world.js')
      .then(({ createWorld }) => createWorld(canvas.current, { year, small, calm, onPick: (code) => call.current.onSelect(code), onFrame: (dt) => call.current.onFrame(dt), onTouch: () => call.current.onTourEnd() }))
      .then((w) => {
        if (gone) return w.dispose()
        world = w
        api.current = w
        if (import.meta.env.DEV) window.zhaiylym = w
        setReady(true)
        w.start()
        onReady()
      })
      .catch((error) => {
        console.error(error)
        if (!gone) onFail()
      })
    return () => {
      gone = true
      api.current = null
      world?.dispose()
    }
  }, [])

  useEffect(() => void (ready && api.current?.setColours(pastures.map((p) => LEVEL_COLOR[p.condition]))), [ready, pastures])
  useEffect(() => void (ready && api.current?.setLayer(layer)), [ready, layer])
  useEffect(() => void (ready && api.current?.setLines(active)), [ready, active])
  useEffect(() => void (ready && api.current?.setYear(year)), [ready, year])
  useEffect(() => void (ready && api.current?.select(selected)), [ready, selected])
  useEffect(() => void (ready && api.current?.setPath(plan)), [ready, plan])
  useEffect(() => void (ready && api.current?.setHerd(herd)), [ready, herd])
  useEffect(() => void (ready && api.current?.setDay(day)), [ready, day])
  useEffect(() => void (ready && api.current?.showRoute(active)), [ready, active])
  useEffect(() => {
    if (!ready) return
    api.current?.setLabels(
      [...layerRef.current.children].map((el) => ({
        el, at: el.dataset.at?.split(',').map(Number), ele: Number(el.dataset.ele) || 0, lift: Number(el.dataset.lift) || 0.5, herd: el.dataset.herd !== undefined, always: el.dataset.herd !== undefined, max: Number(el.dataset.max) || 0,
      })),
    )
  }, [ready, lang, active, plan])

  return (
    <div className="scene">
      <canvas ref={canvas} aria-label={t.place} role="img" />
      <div className="labels" ref={layerRef} aria-hidden="true">
        {active && <span className="l-herd" data-herd>{herdText}</span>}
        {places.peaks.map((p) => <span key={`p${p.name.en}`} className="l-peak" data-at={p.at} data-ele={p.ele} data-lift="1.2"><b>{p.name[lang]}</b>{p.ele} {t.m}</span>)}
        {places.spots.filter((p) => p.id === 'observatory').map((p) => <span key={p.id} className="l-spot" data-at={p.at} data-lift="2.4">{p.name[lang]}</span>)}
        <span className="l-spot camp" data-at={places.camp} data-lift="2">{t.camp}</span>
        {active && ZONES.map((z) => <span key={z.code} className={`l-zone ${level[z.code]} ${selected === z.code ? 'on-zone' : ''}`} data-at={z.at} data-lift="0.6">{z.code}</span>)}
        {rivers.map((r, i) => <span key={`r${i}`} className="l-river" data-at={r.at} data-lift="0.3" data-max="230">{r.name[lang]}</span>)}
        {places.spots.filter((p) => p.id === 'place').map((p) => <span key={p.name.en} className="l-place" data-at={p.at} data-lift="0.3" data-max="170">{p.name[lang]}</span>)}
      </div>
    </div>
  )
}
