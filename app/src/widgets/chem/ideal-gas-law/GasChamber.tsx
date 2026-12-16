import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { DETAILS, reading, type GasValues } from './model'

import { displayNumber } from './presentation'
import { approach, thermalWave } from './motion'

interface Props {
  values: GasValues
  volumeFixed: boolean
  volumeInput: boolean
  paused: boolean
  modelLimit: boolean
  effect: { kind: 'heat' | 'cool' | 'add' | 'remove'; at: number } | null
  range: { min: number; max: number }
  onVolume: (value: number) => void
  onExplain: (key: 'particles' | 'piston' | 'V' | 'P', anchor: HTMLElement | SVGElement) => void
}
const floor = 318
const heightPerLiter = 46
const pistonThickness = 12
// Liter ticks measure the gas-facing bottom edge of the piston.
const pistonY = (volume: number) => floor - volume * heightPerLiter
const gaugeAngle = (pressure: number) => -120 + Math.min(1, Math.max(0, pressure / 10)) * 240

export default function GasChamber({ values, volumeFixed, volumeInput, paused, modelLimit, effect, range, onVolume, onExplain }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const piston = useRef<SVGGElement>(null)
  const needle = useRef<SVGLineElement>(null)
  const trend = useRef<SVGTextElement>(null)
  const thermometer = useRef<SVGPathElement>(null)
  const initialVisual = useRef({ V: values.V, P: values.P, T: values.T })
  const current = useRef({ values, paused, modelLimit, effect })
  const drag = useRef(false)
  const dragOffset = useRef(0)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => { current.current = { values, paused, modelLimit, effect } }, [values, paused, modelLimit, effect])
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    let frame = 0
    let previous = 0
    let time = 0
    let visualV = current.current.values.V
    let visualP = current.current.values.P
    let visualT = current.current.values.T
    let lastAction: number | undefined
    let thermalEffects: { kind: 'heat' | 'cool'; at: number }[] = []
    let lastDrawn = ''
    let previousTargetP = visualP
    let pressureDirection = 0
    let trendUntil = 0
    const particles = Array.from({ length: 80 }, (_, i) => ({ x: (i * .618034 + .13) % 1, y: (i * .414214 + .27) % 1, vx: Math.cos(i * 2.39996) * .09, vy: Math.sin(i * 2.39996) * .09 }))
    const bounce = (value: number) => 1 - Math.abs(((value % 2) + 2) % 2 - 1)
    const styles = getComputedStyle(element)
    const blue = styles.getPropertyValue('--hw-secondary-blue').trim()
    const orange = styles.getPropertyValue('--hw-secondary-orange').trim()
    const draw = (now: number) => {
      const { values: v, paused: stopped, modelLimit: boundary, effect: action } = current.current
      const dt = previous ? Math.min((now - previous) / 1000, .05) : 0
      previous = now
      if (Math.abs(v.P - previousTargetP) > 1e-9) {
        pressureDirection = v.P > previousTargetP ? 1 : -1
        trendUntil = now + 1600
        previousTargetP = v.P
      }
      if (trend.current) trend.current.textContent = boundary ? 'Model limit' : now < trendUntil ? pressureDirection > 0 ? '↑ Increasing' : '↓ Decreasing' : 'Pressure'
      const canAnimate = !stopped && !reducedMotion && !boundary
      if (action?.at !== lastAction) {
        lastAction = action?.at
        if (canAnimate && action && (action.kind === 'heat' || action.kind === 'cool')) {
          thermalEffects.push({ kind: action.kind, at: action.at })
        }
        if (!action) thermalEffects = []
      }
      thermalEffects = canAnimate ? thermalEffects.filter(item => now - item.at < 1400).slice(-8) : []
      visualT = canAnimate ? approach(visualT, v.T, dt, 8) : v.T
      thermometer.current?.setAttribute('d', `M389 342 V${340 - visualT / 600 * 32}`)
      if (canAnimate) time += dt * Math.sqrt(Math.max(0, visualT) / 300)
      const smoothing = !canAnimate || drag.current ? 1 : 1 - Math.exp(-dt * 13)
      visualV += (v.V - visualV) * smoothing
      visualP += (v.P - visualP) * smoothing
      if (Math.abs(visualV - v.V) < .0001) visualV = v.V
      if (Math.abs(visualP - v.P) < .0001) visualP = v.P
      const top = pistonY(visualV)
      piston.current?.setAttribute('transform', `translate(0 ${top - pistonThickness})`)
      needle.current?.setAttribute('transform', `rotate(${gaugeAngle(visualP)} 65 125)`)
      const elapsed = action && canAnimate ? Math.max(0, (now - action.at) / 1000) : 3
      const active = elapsed < 1.4
      const signature = `${visualV},${v.n},${visualT},${time},${active || thermalEffects.length ? now : ''}`
      if (signature !== lastDrawn) {
        lastDrawn = signature
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        if (element.width !== Math.round(480 * dpr)) { element.width = Math.round(480 * dpr); element.height = Math.round(380 * dpr) }
        context.setTransform(dpr, 0, 0, dpr, 0, 0)
        context.clearRect(0, 0, 480, 380)
        const count = Number.isFinite(v.n) ? Math.min(80, Math.round(v.n * 400)) : 0
        if (visualV > .001) for (let i = 0; i < count; i++) {
          const p = particles[i]
          const x = 136 + bounce(p.x + time * p.vx) * 208
          const y = top + 7 + bounce(p.y + time * p.vy) * Math.max(1, floor - top - 13)
          context.beginPath(); context.arc(x, y, 3.8, 0, Math.PI * 2)
          context.fillStyle = blue; context.fill()
        }
        if (active && action && (action.kind === 'add' || action.kind === 'remove')) {
          const adding = action.kind === 'add'
          for (let i = 0; i < 9; i++) {
            const progress = Math.min(1, Math.max(0, elapsed / .9 - i * .045))
            const phase = adding ? progress : 1 - progress
            context.beginPath(); context.arc(437 - phase * 114, 282 + Math.sin(i * 1.7) * 8, 4, 0, Math.PI * 2)
            context.fillStyle = blue; context.globalAlpha = Math.sin(progress * Math.PI); context.fill()
          }
          context.globalAlpha = 1
        }
        for (const thermal of thermalEffects) {
          const heat = thermal.kind === 'heat'
          context.strokeStyle = heat ? orange : blue
          context.lineWidth = 3
          for (let i = 0; i < 5; i++) {
            const x = 179 + i * 30
            const { y, opacity } = thermalWave((now - thermal.at) / 1000, i, heat)
            context.globalAlpha = opacity * .7
            context.beginPath(); context.moveTo(x, y + 5); context.quadraticCurveTo(x - 5, y, x, y - 5); context.quadraticCurveTo(x + 5, y - 10, x, y - 15); context.stroke()
          }
          context.globalAlpha = 1
        }
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [reducedMotion])

  function move(event: PointerEvent<SVGRectElement>) {
    if (!volumeInput || !svg.current) return
    const matrix = svg.current.getScreenCTM()
    if (!matrix) return
    const y = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).y
    onVolume(Math.max(range.min, Math.min(range.max, (floor - (y - dragOffset.current)) / heightPerLiter)))
  }
  function keyMove(event: KeyboardEvent<SVGRectElement>) {
    let next = values.V
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight') next += DETAILS.V.step
    else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') next -= DETAILS.V.step
    else if (event.key === 'Home') next = range.min
    else if (event.key === 'End') next = range.max
    else return
    event.preventDefault()
    onVolume(Math.max(range.min, Math.min(range.max, next)))
  }
  return (
    <div className="gas-chamber">
      <canvas ref={canvas} className="gas-particles" aria-hidden="true" />
      <svg ref={svg} viewBox="0 0 480 390" className="gas-chamber-svg" aria-label={`Gas chamber: ${reading(values, 'V')}, ${reading(values, 'T')}. ${modelLimit ? '0 K model limit.' : volumeFixed ? 'Piston locked.' : volumeInput ? 'Drag or use arrow keys to move piston.' : 'Piston responds automatically.'}`}>
        <title>Gas particles, movable piston, heater, valve, thermometer, and pressure gauge</title>
        <rect x="130" y="60" width="220" height="260" rx="4" className="gas-glass" />
        <path d="M130 320 H350 M122 327 H358" className="gas-outline" />
        <path d="M350 282 H412 M410 272 V292" className="gas-pipe" />
        <text x="445" y="276" textAnchor="middle" className="gas-instrument-label"><tspan x="445">Gas</tspan><tspan x="445" dy="20">valve</tspan></text>
        <path d="M130 284 H118 V125 H102" className="gas-pipe" />
        <text x="65" y="55" textAnchor="middle" className="gas-instrument-label"><tspan x="65">Pressure</tspan><tspan x="65" dy="20">gauge</tspan></text>
        <circle cx="65" cy="125" r="37" className="gas-gauge" />
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1="65" y1="94" x2="65" y2="99" transform={`rotate(${-120 + i * 24} 65 125)`} className="gas-gauge-tick" />)}
        <line ref={needle} x1="65" y1="125" x2="65" y2="99" transform={`rotate(${gaugeAngle(initialVisual.current.P)} 65 125)`} className="gas-needle" />
        <circle cx="65" cy="125" r="4" className="gas-gauge-center" />
        <text x="65" y="185" textAnchor="middle" className="gas-instrument-label">0–10 atm</text>
        <text x="65" y="217" textAnchor="middle" className="gas-gauge-value">{displayNumber(values.P, 'P')} atm</text>
        <text ref={trend} x="65" y="249" textAnchor="middle" className="gas-pressure-trend">Pressure</text>
        <path d="M389 304 V346 M389 313 H396 M389 326 H396" className="gas-outline" />
        <circle cx="389" cy="349" r="8" className="gas-temperature" />
        <path ref={thermometer} d={`M389 342 V${340 - initialVisual.current.T / 600 * 32}`} className="gas-temperature-line" />
        <text x="410" y="377" textAnchor="middle" className="gas-instrument-label">Thermometer</text>
        <rect x="175" y="340" width="130" height="8" rx="4" className="gas-heater-base" />
        <g ref={piston} transform={`translate(0 ${pistonY(initialVisual.current.V) - pistonThickness})`}>
          <rect x="132" y="0" width="216" height={pistonThickness} rx="3" className={`gas-piston ${volumeFixed ? 'gas-piston--fixed' : ''}`} />
          <path d="M240 0 V-45 M214 -45 H266" className="gas-piston-rod" />
          <path d="M268 -43 H279" className="gas-piston-leader" />
          <text x="284" y="-38" className="gas-instrument-label">Piston</text>
          {volumeFixed && <g className="gas-clamps"><path d="M120 -4 H139 V17 H120 M360 -4 H341 V17 H360" /></g>}
        </g>
        {volumeInput && <rect x="130" y={pistonY(values.V) - pistonThickness / 2 - 22} width="220" height="44" className="gas-piston-hit" role="slider" tabIndex={0} aria-label="Piston volume" aria-valuemin={range.min} aria-valuemax={range.max} aria-valuenow={values.V} aria-valuetext={reading(values, 'V')} aria-orientation="vertical"
          onPointerDown={event => {
            const matrix = svg.current?.getScreenCTM()
            if (!matrix) return
            dragOffset.current = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).y - pistonY(values.V)
            drag.current = true
            event.currentTarget.setPointerCapture(event.pointerId)
            move(event)
          }}
          onPointerMove={event => { if (drag.current) move(event) }}
          onPointerUp={event => { drag.current = false; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId) }}
          onPointerCancel={() => { drag.current = false }} onKeyDown={keyMove} />}
        {[1, 2, 3, 4, 5].map(liters => <g key={liters} className="gas-scale"><line x1="353" x2="360" y1={pistonY(liters)} y2={pistonY(liters)} /><text x="365" y={pistonY(liters) + 4}>{liters} L</text></g>)}
      </svg>
      <div className="gas-chamber-actions">
        <span className="gas-piston-label">{modelLimit ? '0 K · model limit' : volumeFixed ? 'Volume fixed · piston locked' : volumeInput ? 'Drag piston up or down' : 'Piston responds automatically'}</span>
        <div className="gas-chamber-help">
          <button className="gas-piston-help" type="button" onClick={event => onExplain('piston', event.currentTarget)}>Piston = movable lid <span className="gas-help-mark" aria-hidden="true">?</span></button>
          <button className="btn btn--ghost" type="button" onClick={event => onExplain('particles', event.currentTarget)}>Why do particles move? ⓘ</button>
        </div>
      </div>
    </div>
  )
}
