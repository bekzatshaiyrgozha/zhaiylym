import { useEffect, useState } from 'react'
import { LANGS, T } from './i18n.js'
import { ANIMALS, NORMS, SOURCE_URL } from './norms.js'
import PastureMap from './PastureMap.jsx'
import { anonymousReport, blockReason, buildPlan, capacityDays, herdNeed } from './planner.js'
import { PASTURES } from './samplePastures.js'
import { download, useStored } from './store.js'

const HERD = { sheep: 2400, cattle: 40, horses: 25, camels: 0 }

export default function App() {
  const [lang, setLang] = useStored('lang', 'kk')
  const [herd, setHerd] = useStored('herd', HERD)
  const [normId, setNormId] = useStored('norm', 'abay')
  const [stay, setStay] = useStored('stay', 21)
  const [edits, setEdits] = useStored('edits', {})
  const [selected, setSelected] = useState('D')
  const [online, setOnline] = useState(navigator.onLine)
  const t = T[lang] ?? T.en
  const norm = NORMS.find((n) => n.id === normId) ?? NORMS[0]
  const pastures = PASTURES.map((p) => ({ ...p, ...edits[p.id] }))
  const current = pastures.find((p) => p.id === selected)
  const why = blockReason(current)
  const plan = buildPlan(pastures, herd, norm, stay)
  const hasHerd = herdNeed(herd, norm, false) > 0
  const edit = (change) => setEdits({ ...edits, [selected]: { condition: current.condition, water: current.water, ...change } })
  const name = (id) => pastures.find((p) => p.id === id).name[lang]

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    addEventListener('online', update)
    addEventListener('offline', update)
    return () => (removeEventListener('online', update), removeEventListener('offline', update))
  }, [])
  useEffect(() => void (document.documentElement.lang = lang), [lang])

  const reset = () => {
    if (!confirm(t.delAsk)) return
    setHerd({ sheep: 0, cattle: 0, horses: 0, camels: 0 })
    setEdits({})
    setStay(21)
    setNormId('abay')
  }

  return (
    <>
      <header>
        <div className="brand"><img src="./icon.svg" alt="" width="44" height="44" /><div><strong>Zhaiylym</strong><span>{t.tagline}</span></div></div>
        <span className={online ? 'net' : 'net off'} role="status">{online ? t.online : t.offline}</span>
        <nav aria-label="Language">{Object.entries(LANGS).map(([id, label]) => <button key={id} aria-pressed={lang === id} onClick={() => setLang(id)}>{label}</button>)}</nav>
      </header>
      <p className="demo">{t.demo}</p>
      <main>
        <section className="panel map-panel">
          <h2>{t.map}</h2>
          <p className="muted">{t.mapHint}</p>
          <PastureMap pastures={pastures} selected={selected} onSelect={setSelected} t={t} lang={lang} />
          <div className="legend">{['good', 'satisfactory', 'poor', 'veryPoor'].map((c) => <span key={c}><i className={c} />{t[c]}</span>)}</div>
          <div className="detail" aria-live="polite">
            <h3>{current.id}. {current.name[lang]}</h3>
            <p className="facts">{t.area}: <b>{current.area} {t.ha}</b> · {t.distance}: <b>{current.km} {t.km}</b></p>
            <div className="fields">
              <label>{t.condition}<select value={current.condition} onChange={(e) => edit({ condition: e.target.value })}>{['good', 'satisfactory', 'poor', 'veryPoor'].map((c) => <option key={c} value={c}>{t[c]}</option>)}</select></label>
              <label className="check"><input type="checkbox" checked={current.water} onChange={(e) => edit({ water: e.target.checked })} />{t.water}</label>
            </div>
            {why ? <p className="warn"><b>{why === 'rest' ? t.rest : t.noWater}.</b> {why === 'rest' ? t.restWhy : t.waterWhy} {why === 'water' && hasHerd && t.gain(capacityDays(current, herd, norm))}</p>
              : hasHerd && <p className="good-note">{t.feeds}: <b>{capacityDays(current, herd, norm)} {t.days}</b></p>}
          </div>
        </section>
        <div className="side">
          <section className="panel">
            <h2>{t.herd}</h2>
            <div className="herd">{ANIMALS.map((a) => <label key={a}>{t[a]}<input type="number" min="0" inputMode="numeric" value={herd[a]} onChange={(e) => setHerd({ ...herd, [a]: e.target.value === '' ? '' : Math.max(0, Math.floor(+e.target.value)) })} /></label>)}</div>
            <label>{t.region}<select value={norm.id} onChange={(e) => setNormId(e.target.value)}>{NORMS.map((n) => <option key={n.id} value={n.id}>{n.name[lang]}</option>)}</select></label>
            <label>{t.stay}<input type="number" min="1" max="90" value={stay} onChange={(e) => setStay(e.target.value === '' ? '' : Math.min(90, Math.max(1, Math.floor(+e.target.value))))} /></label>
          </section>
          <section className="panel">
            <h2>{t.plan}</h2>
            {!hasHerd ? <p className="muted">{t.empty}</p> : (
              <>
                <div className={plan.missing ? 'result bad' : 'result'}><strong>{plan.missing ? t.short(plan.missing) : t.ok}</strong><span>{plan.missing ? t.shortWhy : t.okWhy(plan)}</span></div>
                <ol className="steps">{plan.steps.map((s) => <li key={s.from}><button onClick={() => setSelected(s.id)}><b className={pastures.find((p) => p.id === s.id).condition}>{s.id}</b><span>{name(s.id)}</span><em>{t.day} {s.from}–{s.to}</em></button></li>)}</ol>
              </>
            )}
          </section>
          <section className="panel">
            <h2>{t.data}</h2>
            <p className="muted">{t.dataWhy}</p>
            <div className="actions">
              <button onClick={() => download('zhaiylym-my-data.json', { herd, region: norm.id, stay, edits, plan })}>{t.exportMine}</button>
              <button onClick={() => download('zhaiylym-anonymous.json', anonymousReport(pastures))}>{t.exportAnon}</button>
              <button className="danger" onClick={reset}>{t.del}</button>
            </div>
            <p className="muted small">{t.anonWhy}</p>
          </section>
        </div>
      </main>
      <footer><a href={SOURCE_URL} target="_blank" rel="noreferrer">{t.source}</a><span>{t.note}</span><span>Apache-2.0</span></footer>
    </>
  )
}
