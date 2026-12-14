import { DETAILS, responseVariable, type GasState, type GasValues, type Variable } from './model'

/** Presentation only: these rounded numbers never feed the gas-law solver. */
export function displayNumber(value: number, key?: Variable): string {
  if (!Number.isFinite(value)) return 'No finite value'
  const decimals = key === 'n' ? 3 : key === 'T' ? 1 : 2
  return Number(value.toFixed(decimals)).toString()
}
export function displayReading(values: GasValues, key: Variable): string {
  return `${displayNumber(values[key], key)} ${DETAILS[key].unit}`
}
export function preciseNumber(value: number): string {
  return Number(value.toPrecision(8)).toString()
}
function describeChange(ratio: number): string {
  if (Math.abs(ratio - 2) < 0.0001) return 'doubled'
  if (Math.abs(ratio - 0.5) < 0.0001) return 'halved'
  const percent = Math.abs(ratio - 1) * 100
  const amount = percent < 1 ? 'less than 1%' : `${Math.round(percent)}%`
  return `${ratio > 1 ? 'increased' : 'decreased'} by ${amount}`
}
export function observation(state: GasState, baseline: GasValues): string {
  const output = responseVariable(state)
  const ratio = state.values[state.input] / baseline[state.input]
  if (Math.abs(ratio - 1) < 1e-8) {
    return state.input === 'V' ? 'Drag the piston to change volume and watch the gas respond.' :
      state.input === 'T' ? 'Use Heat or Cool to change temperature and watch the gas respond.' :
        'Add or remove gas and watch the other free variable respond.'
  }
  return `${DETAILS[state.input].name} ${describeChange(ratio)}; ${DETAILS[output].name.toLowerCase()} ${describeChange(state.values[output] / baseline[output])}.`
}
export function niceTicks(min: number, max: number): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) return [min]
  const raw = (max - min) / 4
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const fraction = raw / magnitude
  const step = (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10) * magnitude
  const first = Math.ceil(min / step - 1e-9)
  const last = Math.floor(max / step + 1e-9)
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => Number(((first + i) * step).toPrecision(10)))
}
export function graphScale(min: number, max: number): { min: number; max: number; ticks: number[] } {
  const ticks = niceTicks(0, max * 1.05)
  const step = ticks.length > 1 ? ticks[1] - ticks[0] : 1
  const upper = Math.max(step, Math.ceil(max / step) * step)
  const lower = Math.max(0, Math.floor(min / step) * step)
  return { min: lower, max: upper, ticks: niceTicks(lower, upper) }
}
