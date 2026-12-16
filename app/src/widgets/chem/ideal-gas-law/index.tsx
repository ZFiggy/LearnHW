import { useCallback, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { IconLock } from '../../../components/icons'
import { Tex } from '../../../components/tex'
import GasChamber from './GasChamber'
import RelationshipGraph from './RelationshipGraph'
import ExplanationPopup from './ExplanationPopup'
import { changeInput, chooseInput, DETAILS, exchangeLock, formatNumber, initialState, inputRange, relationship, responseVariable, VARIABLES, zeroKelvinLimit, type Variable } from './model'

import { displayNumber, displayReading as reading, observation, preciseNumber } from './presentation'

type Topic = Variable | 'piston' | 'particles' | 'relationship' | 'R' | 'zero' | 'graph' | 'exact'
type Popup = { anchor: Element; topic: Topic } | { anchor: Element; lock: Variable; inputAfter?: Variable }
const explanations: Record<Topic, { title: string; text: string }> = {
  zero: { title: '0 K · Model limit', text: 'Absolute zero is a boundary of this model, not an achievable gas state. The classical particle illustration stops here; this does not assert that real quantum particles have no motion.' },
  graph: { title: 'See the relationship', text: '' },
  exact: { title: 'Set an exact value', text: '' },
  P: { title: 'Why does pressure change?', text: 'Gas particles push on the container by striking its walls. With temperature and amount fixed, squeezing the gas into half the space doubles the pressure. Pressure is calculated from the equation, or held constant when you lock it.' },
  piston: { title: 'What is the piston?', text: 'The piston is the dark, movable lid above the gas, attached to the handle. It slides up and down inside the chamber. Moving it down squeezes the gas into less space; moving it up gives the gas more space. When volume is held fixed, the red clamps keep the piston in place. When volume responds automatically, the piston moves as the gas expands or contracts.' },
  V: { title: 'Space for the gas', text: 'Volume is the space the gas can occupy. Drag the piston up to give it more space or down to compress it. A locked piston keeps that space fixed. When volume responds to another change, the piston moves automatically.' },
  T: { title: 'Heat, cool, and particle motion', text: 'Heating makes particles move faster on average; cooling slows them down. In a fixed container, hotter gas pushes harder on the walls. With pressure fixed instead, the piston can move to give the gas more space. Which values stay fixed determines what changes.' },
  n: { title: 'How much gas is inside?', text: 'Moles measure the amount of gas. Adding gas adds particles; removing gas takes particles out. Each dot here represents a large group of particles. Adding gas can raise pressure or expand the gas, depending on what you hold fixed.' },
  particles: { title: 'A view inside the gas', text: 'Particles move in all directions and bounce off the walls. Hotter particles move faster on average. Adding gas adds representative dots. This animation illustrates the gas law: the equation determines the readings, rather than individual animated collisions.' },
  relationship: { title: 'What changed, and why?', text: 'Two locked variables stay at their current values. You change one other variable, and the last responds so PV = nRT stays true. Pressure and volume can move in opposite directions; other relationships depend on the locks you choose.' },
  R: { title: 'The constant that connects the units', text: 'R is the ideal gas constant: 0.082057 L·atm/(mol·K). It stays the same. Temperature must use kelvin, which starts at absolute zero. A change from 300 K to 600 K doubles absolute temperature; doubling a Celsius number does not mean the same thing.' },
}
const rearrangements: Record<Variable, string> = { P: 'P=\\frac{nRT}{V}', V: 'V=\\frac{nRT}{P}', n: 'n=\\frac{PV}{RT}', T: 'T=\\frac{PV}{nR}' }

export default function IdealGasLawExplorer() {
  const [state, setState] = useState(initialState)
  const [baseline, setBaseline] = useState(() => initialState().values)
  const [absoluteZero, setAbsoluteZero] = useState(false)
  const [effect, setEffect] = useState<{ kind: 'heat' | 'cool' | 'add' | 'remove'; at: number } | null>(null)
  const [paused, setPaused] = useState(false)
  const [popup, setPopup] = useState<Popup | null>(null)
  const [error, setError] = useState('')
  const closePopup = useCallback(() => setPopup(null), [])
  const response = responseVariable(state)
  const range = inputRange(state)
  const limit = absoluteZero ? zeroKelvinLimit(state) : null
  const displayValues = limit?.values ?? state.values
  const caption = limit ? '0 K · Model limit. ' + limit.explanation : relationship(state, baseline)
  const explain = (topic: Topic, anchor: Element) => setPopup({ topic, anchor })

  function apply(value: number) {
    if (absoluteZero) return
    try { setState(changeInput(state, value)); setError('') }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Enter a supported value.') }
  }
  function selectInput(key: Variable) {
    setAbsoluteZero(false)
    const next = chooseInput(state, key)
    setState(next)
    setBaseline(next.values)
    setError('')
  }
  function replaceLock(unlock: Variable, lock: Variable, inputAfter?: Variable) {
    setAbsoluteZero(false)
    const exchanged = exchangeLock(state, unlock, lock)
    const next = inputAfter ? chooseInput(exchanged, inputAfter) : exchanged
    setState(next)
    setBaseline(next.values)
    setError('')
    setPopup(null)
  }
  function reset() {
    const next = initialState()
    setState(next)
    setBaseline(next.values)
    setError('')
    setPopup(null)
    setPaused(false)
    setAbsoluteZero(false)
    setEffect(null)
  }
  function submitValue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const field = event.currentTarget.elements.namedItem('value') as HTMLInputElement
    if (field.value !== String(state.values[state.input])) apply(field.value.trim() === '' ? NaN : Number(field.value))
  }

  function nudge(key: 'T' | 'n', direction: -1 | 1) {
    if (absoluteZero) return
    setEffect({ kind: key === 'T' ? direction > 0 ? 'heat' : 'cool' : direction > 0 ? 'add' : 'remove', at: performance.now() })
    apply(Math.max(range.min, Math.min(range.max, state.values[key] + direction * DETAILS[key].step)))
  }
  function enterZero(anchor: Element) {
    if (state.fixed.includes('T')) return
    if (state.input !== 'T') selectInput('T')
    setAbsoluteZero(true)
    setEffect(null)
    setError('')
    setPopup({ anchor, topic: 'zero' })
  }

  function variableCard(key: Variable) {
    const fixed = state.fixed.includes(key)
    const active = state.input === key
    const detail = DETAILS[key]
    const status = fixed ? 'Held fixed' : absoluteZero ? 'Model limit preview' : active ? 'You change' : 'Responds automatically'
    return (
      <section className={`gas-variable gas-variable--${key}${active ? ' gas-variable--active' : ''}`} aria-label={`${detail.name} apparatus controls`}>
        <div className="gas-variable-top">
          <button type="button" className="gas-variable-label" onClick={event => explain(key, event.currentTarget)} aria-label={`Explain ${detail.name.toLowerCase()}`}><span className="gas-symbol">{key}</span><span>{key === 'n' ? 'Gas amount' : detail.name}</span><span className="gas-help-mark" aria-hidden="true">?</span></button>
        </div>
        <div className="gas-variable-state">
          <output className="gas-reading" aria-label={`${detail.name} reading`}>{Number.isFinite(displayValues[key]) ? displayNumber(displayValues[key], key) : 'No finite value'}<span>{detail.unit}</span></output>
          <button type="button" className="gas-lock" aria-label={`${fixed ? 'Unlock' : 'Lock'} ${detail.name.toLowerCase()}`} aria-pressed={fixed} onClick={event => setPopup({ anchor: event.currentTarget, lock: key })}>
            {fixed ? 'Change' : 'Hold fixed'}
          </button>
        </div>
        <div className="gas-variable-status">{fixed && <IconLock size={14} />}{status}</div>
        {active && !absoluteZero && key === 'V' && <div className="gas-volume-controls">
          <label className="sr-only" htmlFor="gas-volume">Volume in liters</label>
          <input id="gas-volume" type="range" min={range.min} max={range.max} step="any" value={state.values.V} onChange={event => apply(Number(event.target.value))} aria-valuetext={reading(state.values, 'V')} />
          <span className="helper-text">Drag the piston or this slider</span>
        </div>}
        {active && (key === 'T' || key === 'n') && <div className="gas-action-pair">
          <button type="button" className="btn btn--outline" disabled={absoluteZero || !active || state.values[key] <= range.min + 1e-10} onClick={() => nudge(key, -1)}>{key === 'T' ? 'Cool' : 'Remove gas'}</button>
          <button type="button" className="btn" disabled={absoluteZero || !active || state.values[key] >= range.max - 1e-10} onClick={() => nudge(key, 1)}>{key === 'T' ? 'Heat' : 'Add gas'}</button>
        </div>}
        {fixed && key !== 'P' && <button type="button" className="btn btn--outline gas-enable-control" onClick={event => setPopup({ anchor: event.currentTarget, lock: key, inputAfter: key })}>{key === 'T' ? 'Change locks to heat / cool' : key === 'n' ? 'Change locks to add / remove gas' : 'Change locks to move piston'}</button>}
        {key === 'T' && <button type="button" className="gas-zero-button" disabled={fixed} onClick={event => absoluteZero ? setAbsoluteZero(false) : enterZero(event.currentTarget)}>{absoluteZero ? `Return to ${formatNumber(state.values.T)} K` : 'Explore 0 K · model limit'}</button>}
        {!absoluteZero && !fixed && !active && key !== 'P' && <button type="button" className="btn btn--outline gas-choose" onClick={() => selectInput(key)}>Change {key} instead</button>}
      </section>
    )
  }
  const fixedText = state.fixed.map(key => DETAILS[key].name.toLowerCase()).join(' and ')
  return (
    <main className={`page gas-page${absoluteZero ? ' gas-page--limit' : ''}`}>
      <div className="container container--wide gas-workspace">
        <header className="gas-header">
          <div><Link className="link gas-back" to="/chem">← Chemistry</Link><h1 className="h2">Ideal Gas Law Explorer</h1><p className="muted">Lock two variables. Change the gas. See what responds.</p></div>
          <div className="gas-header-actions"><button type="button" className="btn btn--outline" onClick={() => setPaused(!paused)} aria-pressed={paused}>{paused ? 'Resume particles' : 'Pause particles'}</button><button type="button" className="btn btn--ghost" onClick={reset}>Reset</button></div>
        </header>
        <section className="panel gas-lab" aria-label="Interactive ideal gas apparatus">
          <div className="gas-equation-strip">
            <div className="gas-equation-group"><div className="gas-equation" aria-label="P V equals n R T">{(['P', 'V', '=', 'n', 'R', 'T'] as const).map((term, i) => term === '=' ? <span key={i}>=</span> : <button key={term} type="button" className={`gas-equation-term gas-term--${term}`} onClick={event => explain(term, event.currentTarget)} aria-label={`Explain ${term}`}><Tex tex={term} /><span className="gas-equation-question" aria-hidden="true">?</span></button>)}</div><span className="gas-equation-hint">Click any symbol to learn what it means</span></div>
            <span className="gas-fixed-summary"><IconLock size={17} />Fixed: {state.fixed.join(' + ')}<span className="gas-equation-instruction">Use “Hold fixed” or “Change” to choose a pair.</span></span>
          </div>
          <div className="gas-apparatus">
            <div className="gas-left-controls">{variableCard('P')}{variableCard('V')}</div>
            <GasChamber values={displayValues} effect={effect} modelLimit={absoluteZero} volumeFixed={state.fixed.includes('V')} volumeInput={!absoluteZero && state.input === 'V'} paused={paused} range={state.input === 'V' ? range : { min: DETAILS.V.min, max: DETAILS.V.max }} onVolume={apply} onExplain={explain} />
            <div className="gas-right-controls">{variableCard('n')}{variableCard('T')}</div>
          </div>
          <div className="gas-reading-strip">
            <span><Tex tex={rearrangements[response]} /> <strong>{absoluteZero ? `${response} → ${Number.isFinite(displayValues[response]) ? reading(displayValues, response) : 'no finite value'}` : `${response} = ${reading(state.values, response)}`}</strong></span>
            <span>{absoluteZero ? <strong className="gas-limit-tag">0 K · Model limit, not a physical equilibrium</strong> : <><Tex tex={`PV = ${displayNumber(state.values.P * state.values.V)},\\quad nRT = ${displayNumber(state.values.n * 0.082057 * state.values.T)}`} /> <span className="helper-text">L·atm</span></>}</span>
          </div>
        </section>
        <div className="gas-explore-footer">
          <div className="gas-short-summary" aria-live="polite"><strong>{absoluteZero ? 'Absolute zero · illustrative model limit. Click “Why?” for your constraints.' : observation(state, baseline)}</strong><span>Fixed: {fixedText}.</span></div>
          <div className="gas-footer-actions">
            <button type="button" className="btn btn--ghost" onClick={event => explain(absoluteZero ? 'zero' : 'relationship', event.currentTarget)}>Why?</button>
            <button type="button" className="btn btn--outline" onClick={event => explain('graph', event.currentTarget)} aria-haspopup="dialog">Show graph</button>
            <button type="button" className="btn btn--outline" disabled={absoluteZero} onClick={event => explain('exact', event.currentTarget)}>Exact value</button>
          </div>
        </div>
        <p className="gas-model-note helper-text">Generic ideal gas · Dots represent groups of particles · Model limits: click a symbol for details.</p>
      </div>
      {popup && <ExplanationPopup anchor={popup.anchor} wide={'topic' in popup && popup.topic === 'graph'} avoidSelector={'topic' in popup && popup.topic === 'graph' ? `.gas-variable--${state.input}` : undefined} title={'lock' in popup ? state.fixed.includes(popup.lock) ? 'Which variable should be fixed instead?' : 'Which variable would you like to unlock?' : explanations[popup.topic].title} onClose={closePopup}>
        {'lock' in popup ? <>
          <p>{absoluteZero ? 'Changing locks leaves the 0 K preview and restores the last valid values. Exactly two variables will stay fixed.' : 'Keep exactly two variables fixed. Your current values will stay the same.'}</p>
          <div className="gas-popup-choices">{(state.fixed.includes(popup.lock) ? VARIABLES.filter(key => !state.fixed.includes(key)) : state.fixed).map(key => <button type="button" className="btn btn--outline" key={key} onClick={() => state.fixed.includes(popup.lock) ? replaceLock(popup.lock, key, popup.inputAfter) : replaceLock(key, popup.lock)}>{key} · {DETAILS[key].name}</button>)}</div>
          <button type="button" className="btn btn--ghost" onClick={closePopup}>Cancel</button>
        </> : popup.topic === 'graph' ? <RelationshipGraph state={state} baseline={baseline} limit={limit?.values} /> : popup.topic === 'exact' ? <form key={`${state.input}-${state.values[state.input]}`} onSubmit={submitValue} noValidate>
          <label className="label" htmlFor="gas-exact-value">{DETAILS[state.input].name} ({DETAILS[state.input].unit})</label>
          <div className="gas-exact-row"><input id="gas-exact-value" className="input" name="value" type="number" step="any" defaultValue={String(state.values[state.input])} aria-describedby="gas-input-limits" /><button className="btn" type="submit">Apply</button></div>
          <span id="gas-input-limits" className="helper-text">Allowed: {formatNumber(range.min)}–{formatNumber(range.max)} {DETAILS[state.input].unit}. Limits also protect the responding variable.</span>
          {error && <p role="alert">{error}</p>}
          <details className="gas-precise-readings"><summary>More precise readings</summary><dl>{VARIABLES.map(key => <div key={key}><dt>{DETAILS[key].name}</dt><dd>{preciseNumber(state.values[key])} {DETAILS[key].unit}</dd></div>)}</dl></details>
        </form> : <>
          <p>{explanations[popup.topic].text}</p>
          {popup.topic === 'zero' && limit && <><p>{limit.explanation}</p><button className="btn" type="button" onClick={() => { setAbsoluteZero(false); closePopup() }}>Return to {formatNumber(state.values.T)} K</button></>}
          {popup.topic === 'T' && <p>Temperature uses kelvin: 300 K is about 27 °C. Halving or doubling temperature means halving or doubling the kelvin value.</p>}
          {popup.topic === 'P' && <p>With pressure locked, think of the surroundings maintaining the same pressure. The other free variable adjusts to keep it there.</p>}
          {popup.topic === 'V' && state.fixed.includes('T') && <p>Temperature is held steady by exchanging heat with the surroundings; this compression does not automatically heat the gas.</p>}
          {popup.topic !== 'zero' && <div className="gas-popup-current"><strong>Right now</strong><p>{'P V n T'.split(' ').includes(popup.topic) ? `${DETAILS[popup.topic as Variable].name}: ${Number.isFinite(displayValues[popup.topic as Variable]) ? reading(displayValues, popup.topic as Variable) : 'No finite value'}. ` : ''}{fixedText} stay fixed.</p><p>{caption}</p></div>}
        </>}
      </ExplanationPopup>}
    </main>
  )
}
