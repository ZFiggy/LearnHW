import { useEffect, useRef, useState } from 'react'
import { DETAILS, inputRange, responseVariable, solve, type GasState, type GasValues } from './model'

import { graphScale, niceTicks, preciseNumber } from './presentation'

export default function RelationshipGraph({ state, baseline, limit }: { state: GasState; baseline: GasValues; limit?: GasValues }) {
  const container = useRef<HTMLElement>(null)
  const [width, setWidth] = useState(800)
  useEffect(() => {
    if (!container.current) return
    const observer = new ResizeObserver(entries => setWidth(Math.max(240, entries[0].contentRect.width)))
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  const right = width - 30
  const output = responseVariable(state)
  const normalRange = inputRange(state)
  const finiteLimit = limit && Number.isFinite(limit[output])
  const range = finiteLimit ? { ...normalRange, min: 0 } : normalRange
  const samples = Array.from({ length: 81 }, (_, i) => {
    const x = range.min + (range.max - range.min) * i / 80
    return { x, y: x === 0 ? 0 : solve({ ...state.values, [state.input]: x }, output) }
  })
  const scale = graphScale(Math.min(...samples.map(p => p.y)), Math.max(...samples.map(p => p.y)))
  const yMin = scale.min
  const yMax = scale.max
  const x = (value: number) => 70 + (value - range.min) / Math.max(1e-10, range.max - range.min) * (right - 70)
  const y = (value: number) => 210 - (value - yMin) / Math.max(1e-10, yMax - yMin) * 175
  return (
    <section className="gas-graph" id="gas-relationship-graph" ref={container} aria-label="Relationship graph">
      <div className="gas-section-heading"><span className="helper-text">{state.fixed.join(' and ')} held fixed</span><span className="helper-text">○ Starting point · ● Now</span></div>
      <svg viewBox={`0 0 ${width} 265`} role="img" aria-label={`${DETAILS[output].name} in ${DETAILS[output].unit} versus ${DETAILS[state.input].name.toLowerCase()} in ${DETAILS[state.input].unit}. The outlined dot shows the starting point; the filled dot shows current values.`}>
        {scale.ticks.map(value => {
          return <g key={value}><line x1="70" x2={right} y1={y(value)} y2={y(value)} className="gas-graph-grid" /><text x="60" y={y(value) + 4} textAnchor="end">{preciseNumber(value)}</text></g>
        })}
        <path d={`M70 25 V210 H${right}`} className="gas-graph-axis" />
        <path d={samples.map((p, i) => `${i ? 'L' : 'M'}${x(p.x)} ${y(p.y)}`).join(' ')} className="gas-graph-curve" />
        {niceTicks(range.min, range.max).map(value => <text key={value} x={x(value)} y="229" textAnchor="middle">{preciseNumber(value)}</text>)}
        <circle cx={x(baseline[state.input])} cy={y(baseline[output])} r="6" className="gas-graph-start" />
        <circle cx={x(finiteLimit ? 0 : state.values[state.input])} cy={y(finiteLimit ? 0 : state.values[output])} r="5" className="gas-graph-current" />
        <text x={(70 + right) / 2} y="255" textAnchor="middle">{DETAILS[state.input].name} ({DETAILS[state.input].unit})</text>
        <text x="70" y="16">{DETAILS[output].name} ({DETAILS[output].unit})</text>
      </svg>
      {limit && <p className="helper-text">{finiteLimit ? 'The point at 0 K is a mathematical model limit, not a physical gas state.' : 'At 0 K no finite amount exists. The graph shows the last valid equilibrium range; the zero endpoint cannot be plotted as a finite point.'}</p>}
    </section>
  )
}
