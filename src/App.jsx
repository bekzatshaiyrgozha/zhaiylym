import { useEffect, useMemo, useRef, useState } from 'react'
import { GrassLine, YearColumns } from './Charts.jsx'
import { LEVEL_COLOR, LEVELS, pasturesFor, percentOfNormal, YEARS, ZONES } from './conditions.js'
import meta from './data/meta.json' with { type: 'json' }
import places from './data/places.json' with { type: 'json' }
import FlatMap from './FlatMap.jsx'
import { LANGS, T } from './i18n.js'
import { ANIMALS, NORMS, SOURCE_URL } from './norms.js'
import { anonymousReport, blockReason, buildPlan, capacityDays, herdNeed } from './planner.js'
import Scene from './Scene.jsx'
import { download, useStored } from './store.js'
import { track } from './track.js'

const PRESETS = { small: { sheep: 300, cattle: 25, horses: 15, camels: 0 }, group: { sheep: 1500, cattle: 160, horses: 90, camels: 0 }, all: { sheep: 5200, cattle: 560, horses: 330, camels: 0 } }
const CODE = 'https://github.com/bekzatshaiyrgozha/zhaiylym/tree/main/tools/geo'
const START = [4, 15] // 15 May
const hasGl = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}
const dateOf = (day, t) => {
  const d = new Date(2027, START[0], START[1] + Math.max(0, day - 1))
  return `${d.getDate()} ${t.months[d.getMonth()]}`
}

export default function App() {
  const [lang, setLang] = useStored('lang', 'kk')
  const [herd, setHerd] = useStored('herd3', PRESETS.group)
  const [normId, setNormId] = useStored('norm3', 'steppe')
  const [stay, setStay] = useStored('stay3', 14)
  const [edits, setEdits] = useStored('edits3', {})
  const [year, setYear] = useState(YEARS.at(-1))
  const [selected, setSelected] = useState(null)
  const [layer, setLayer] = useState('satellite')
  const [mode, setMode] = useState(hasGl() ? '3d' : 'flat')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(!hasGl())
  const [day, setDay] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [follow, setFollow] = useState(false)
  const [touring, setTouring] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const world = useRef(null)
  const about = useRef(null)
  const dayRef = useRef(0)
  const shown = useRef(0)

  const t = T[lang] ?? T.en
  const norm = NORMS.find((n) => n.id === normId) ?? NORMS[1]
  const pastures = useMemo(() => pasturesFor(year, edits), [year, edits])
  const plan = useMemo(() => buildPlan(pastures, herd, norm, stay, places.camp), [pastures, herd, norm, stay])
  const stress = useMemo(() => YEARS.map((y) => buildPlan(pasturesFor(y, edits), herd, norm, stay, places.camp).covered), [edits, herd, norm, stay])
  const hasHerd = herdNeed(herd, norm, false) > 0
  const share = plan.capacity ? Math.round((plan.season / plan.capacity) * 100) : 0
  const zone = ZONES.find((z) => z.code === selected)
  const pasture = pastures.find((p) => p.id === selected)
  const why = pasture && blockReason(pasture)
  const at = track(plan, day, places.camp)
  const step = day > 0 ? at.step : null
  const preset = Object.keys(PRESETS).find((k) => ANIMALS.every((a) => Number(PRESETS[k][a]) === Number(herd[a])))

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    addEventListener('online', update)
    addEventListener('offline', update)
    return () => (removeEventListener('online', update), removeEventListener('offline', update))
  }, [])
  useEffect(() => void (document.documentElement.lang = lang), [lang])
  useEffect(() => {
    dayRef.current = Math.min(dayRef.current, plan.covered)
    setDay(dayRef.current)
  }, [plan])
  useEffect(() => void (world.current?.follow(follow)), [follow])

  const seek = (d) => {
    dayRef.current = d
    shown.current = d
    setDay(d)
    world.current?.setDay(d)
  }
  const advance = (dt) => {
    if (!playing) return
    const next = Math.min(plan.covered, dayRef.current + dt * 3.2)
    dayRef.current = next
    world.current?.setDay(next)
    if (Math.abs(next - shown.current) > 0.12 || next === plan.covered) {
      shown.current = next
      setDay(next)
    }
    if (next >= plan.covered) setPlaying(false)
  }
  useEffect(() => {
    if (!playing || mode === '3d') return
    let id
    let last = performance.now()
    const run = (now) => {
      advance((now - last) / 1000)
      last = now
      id = requestAnimationFrame(run)
    }
    id = requestAnimationFrame(run)
    return () => cancelAnimationFrame(id)
  }, [playing, mode, plan])

  const play = () => {
    if (!playing && dayRef.current >= plan.covered - 0.01) seek(0)
    if (!playing) setSelected(null)
    setPlaying(!playing)
  }
  const tour = () => {
    setSelected(null)
    setFollow(false)
    if (touring) world.current?.endTour()
    else world.current?.tour()
    setTouring(!touring)
  }
  const edit = (change) => setEdits({ ...edits, [selected]: { ...edits[selected], ...change } })
  const undo = () => setEdits(Object.fromEntries(Object.entries(edits).filter(([k]) => k !== selected)))
  const reset = () => {
    if (!confirm(t.delAsk)) return
    setHerd({ sheep: 0, cattle: 0, horses: 0, camels: 0 })
    setEdits({})
    setStay(14)
    setNormId('steppe')
  }
  const choose = (code) => {
    setSelected(code)
    if (code) {
      setFollow(false)
      setSheet(false)
    }
  }
  const herdText = day > 0 && step ? `${t.day} ${Math.max(1, Math.ceil(day))} · ${step.id}` : t.herdHere

  return (
    <div className={`app ${touring ? 'touring' : ''} ${sheet ? 'sheet-open' : ''} ${zone ? 'has-zone' : ''}`}>
      {mode === '3d'
        ? <Scene api={world} {...{ pastures, lang, layer, year, selected, plan, herd, day, t, herdText }} active={!touring} onSelect={choose} onFrame={advance} onReady={() => setReady(true)} onFail={() => (setFailed(true), setMode('flat'))} onTourEnd={() => setTouring(false)} />
        : <FlatMap {...{ pastures, selected, layer, year, t }} onSelect={choose} herdAt={day > 0 ? at.at : places.camp} />}
      {mode === '3d' && !ready && <div className="loading" role="status"><img src="./icon.svg" alt="" width="64" height="64" /><b>{t.loading}</b></div>}

      <header>
        <img src="./icon.svg" alt="" width="40" height="40" />
        <div className="brand"><strong>Zhaiylym</strong><span>{t.place}</span></div>
      </header>
      <div className="corner">
        <span className={online ? 'net' : 'net off'} role="status">{online ? t.online : t.offline}</span>
        <button className="ghost info" aria-label={t.about} title={t.about} onClick={() => about.current.showModal()}>i</button>
        <nav className="seg" aria-label="Language">{Object.entries(LANGS).map(([id, label]) => <button key={id} aria-pressed={lang === id} onClick={() => setLang(id)}>{label}</button>)}</nav>
      </div>

      <div className="tools">
        <div className="seg" role="group" aria-label={t.condition}>{['satellite', 'vegetation', 'condition'].map((l) => <button key={l} aria-pressed={layer === l} onClick={() => setLayer(l)}>{t[l]}</button>)}</div>
        {mode === '3d' && <div className="seg"><button onClick={() => (setSelected(null), world.current?.home())}>{t.home}</button><button onClick={() => (setSelected(null), world.current?.top())}>{t.top}</button><button aria-pressed={touring} onClick={tour}>{t.tour}</button></div>}
        {!failed && <div className="seg"><button onClick={() => (setReady(false), setMode(mode === '3d' ? 'flat' : '3d'))}>{mode === '3d' ? t.flat : t.three}</button></div>}
      </div>
      {layer !== 'satellite' && (
        <div className="legend">
          {layer === 'condition' ? LEVELS.map((c) => <span key={c}><i style={{ background: LEVEL_COLOR[c] }} /><b>{t[c]}</b>{t.levelHelp[c]}</span>) : <span className="ramp">NDVI 0.1<i />0.9</span>}
          {failed && <span>{t.noGl}</span>}
        </div>
      )}

      <aside className="panel main" aria-label={t.plan}>
        <button className="grip" aria-expanded={sheet} onClick={() => setSheet(!sheet)}>{t.plan}<span>{sheet ? t.less : t.more}</span></button>
        <section className={`result ${hasHerd && plan.missing ? 'short' : ''}`}>
          {!hasHerd ? <p>{t.empty}</p> : (
            <>
              <p className="big"><b>{plan.covered}</b><span>{t.of} {plan.season} {t.days}</span></p>
              <p className="verdict">{plan.missing ? t.short(plan.missing) : t.ok}</p>
              <div className="gauge"><i style={{ width: `${Math.min(100, (plan.covered / plan.season) * 100)}%` }} /></div>
              <p className="meta">{plan.missing ? t.shortWhy : <>{t.moves(plan.steps.length)} · {t.walk((plan.walk / 1000).toFixed(0))} · {t.used(share)}</>}</p>
            </>
          )}
        </section>
        {hasHerd && (
          <section>
            <h2>{t.stress}</h2>
            <p className="hint">{t.stressHelp}</p>
            <YearColumns years={YEARS} values={stress} max={plan.season} reference={plan.season} year={year} onYear={setYear} bad={(v) => v < plan.season} unit={t.days} label={t.stress} />
            {year === 2020 && <p className="hint">{t.few}</p>}
          </section>
        )}
        <section>
          <h2>{t.herd}</h2>
          <div className="seg wide">{Object.keys(PRESETS).map((k) => <button key={k} aria-pressed={preset === k} onClick={() => setHerd(PRESETS[k])}>{t[k]}</button>)}</div>
          <div className="herd">{ANIMALS.map((a) => <label key={a}>{t[a]}<input type="number" min="0" inputMode="numeric" value={herd[a]} onChange={(e) => setHerd({ ...herd, [a]: e.target.value === '' ? '' : Math.max(0, Math.floor(+e.target.value)) })} /></label>)}</div>
          <p className="hint">{t.example}</p>
          <label>{t.norm}<select value={norm.id} onChange={(e) => setNormId(e.target.value)}>{NORMS.map((n) => <option key={n.id} value={n.id}>{n.name[lang]}</option>)}</select></label>
          <label className="range">{t.stay}<output>{stay} {t.days}</output><input type="range" min="3" max="45" value={stay} onChange={(e) => setStay(+e.target.value)} /></label>
        </section>
        {hasHerd && plan.steps.length > 0 && (
          <section>
            <h2>{t.plan}</h2>
            <ol className="steps">{plan.steps.map((s) => (
              <li key={s.from}><button aria-current={step === s ? 'step' : undefined} onClick={() => choose(s.id)}><b className={pastures.find((p) => p.id === s.id).condition}>{s.id}</b><span>{dateOf(s.from, t)} – {dateOf(s.to, t)}</span><em>{s.to - s.from + 1} {t.days}</em></button></li>
            ))}</ol>
            <p className="hint">{t.start}</p>
          </section>
        )}
        <section>
          <h2>{t.data}</h2>
          <p><button className="link" onClick={() => about.current.showModal()}>{t.about}</button></p>
          <p className="hint">{t.dataWhy}</p>
          <div className="actions">
            <button onClick={() => download('zhaiylym-my-data.json', { herd, pastureType: norm.id, stay, year, edits, plan })}>{t.exportMine}</button>
            <button onClick={() => download('zhaiylym-anonymous.json', anonymousReport(pastures))}>{t.exportAnon}</button>
            <button className="danger" onClick={reset}>{t.del}</button>
          </div>
          <p className="hint">{t.anonWhy}</p>
        </section>
      </aside>

      {zone && (
        <aside className="panel zone" aria-live="polite" aria-label={`${t.zone} ${zone.code}`}>
          <button className="close" aria-label={t.close} onClick={() => setSelected(null)}>×</button>
          <p className="eyebrow">{t[zone.bank]}{zone.near.m < 2500 && ` · ${t.near}: ${zone.near[lang]}`}</p>
          <h2 className="title"><b>{zone.code}</b><span className={`tag ${pasture.condition}`}>{t[pasture.condition]}</span></h2>
          {why ? <p className="warn"><b>{why === 'rest' ? t.rest : t.noWater}.</b> {why === 'rest' ? t.restWhy : t.waterWhy}</p>
            : hasHerd && <p className="feeds"><b>{capacityDays(pasture, herd, norm)}</b><span>{t.days}<br />{t.feeds.toLowerCase()}</span></p>}
          <dl>
            <div><dt>{t.area}</dt><dd>{zone.area.toLocaleString('ru-RU')} {t.ha}</dd></div>
            <div><dt>{t.elevation}</dt><dd>{zone.elevation[0]}–{zone.elevation[2]} {t.m}</dd></div>
            <div><dt>{t.slope}</dt><dd>{zone.slope}°</dd></div>
            <div><dt>{t.toWater}</dt><dd>{zone.water[0]} {t.m}</dd></div>
          </dl>
          <h3>{t.ndvi}</h3>
          <GrassLine years={YEARS} values={YEARS.map((_, i) => percentOfNormal(zone.ndvi, i))} year={year} label={t.ndvi} />
          <p className="hint">{t.ndviHelp}</p>
          <h3>{t.seen}</h3>
          <div className="seg wide four">{LEVELS.map((c) => <button key={c} aria-pressed={pasture.condition === c} onClick={() => edit({ condition: c })}><i style={{ background: LEVEL_COLOR[c] }} />{t[c]}</button>)}</div>
          <label className="check"><input type="checkbox" checked={pasture.water} onChange={(e) => edit({ water: e.target.checked })} />{t.water}</label>
          {edits[zone.code] && <p className="hint">{t.yourEdit} <button className="link" onClick={undo}>{t.undo}</button></p>}
        </aside>
      )}

      {hasHerd && (
        <footer className="season">
          <button className="play" onClick={play} aria-label={playing ? t.pause : t.play}>{playing ? <svg viewBox="0 0 20 20"><path d="M5 3h4v14H5zM11 3h4v14h-4z" /></svg> : <svg viewBox="0 0 20 20"><path d="M5 2.5v15l12-7.5z" /></svg>}</button>
          <div className="line">
            <p><b>{day > 0 ? `${t.day} ${Math.max(1, Math.ceil(day))} · ${dateOf(Math.ceil(day), t)}` : t.play}</b><span>{t.year} {year}</span></p>
            <div className="track">
              {plan.steps.map((s) => <i key={s.from} className={`${pastures.find((p) => p.id === s.id).condition} ${step === s ? 'now' : ''}`} style={{ flexGrow: s.to - s.from + 1 }}><span>{s.id}</span></i>)}
              {plan.missing > 0 && <i className="missing" style={{ flexGrow: plan.missing }} />}
              <u style={{ left: `${(day / plan.season) * 100}%` }} />
              <input type="range" min="0" max={plan.season} step="0.1" value={day} aria-label={t.day} onChange={(e) => (setPlaying(false), seek(Math.min(plan.covered, +e.target.value)))} />
            </div>
          </div>
          {mode === '3d' && <button className="ghost follow" aria-pressed={follow} onClick={() => (setSelected(null), setFollow(!follow))}>{t.follow}</button>}
        </footer>
      )}
      {touring && <button className="stop-tour" onClick={tour}>{t.close}</button>}

      <dialog ref={about} onClick={(e) => e.target === about.current && about.current.close()}>
        <div>
          <button className="close" aria-label={t.close} onClick={() => about.current.close()}>×</button>
          <h2>{t.about}</h2>
          <dl className="about">{t.aboutText.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <table>
            <tbody>{meta.scenes.map((s) => <tr key={s.year}><th>{s.year}</th><td>{s.dates.map((d) => d.slice(8) + '.' + d.slice(5, 7)).join(' · ')}</td></tr>)}</tbody>
          </table>
          <p className="links"><a href={SOURCE_URL} target="_blank" rel="noreferrer">{t.source}</a><a href={CODE} target="_blank" rel="noreferrer">{t.method}</a><span>Contains modified Copernicus Sentinel data 2018–2026</span><span>© OpenStreetMap</span><span>Apache-2.0</span></p>
        </div>
      </dialog>
    </div>
  )
}
