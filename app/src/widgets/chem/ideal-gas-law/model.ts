export const R = 0.082057
export const VARIABLES = ['P', 'V', 'n', 'T'] as const
export type Variable = typeof VARIABLES[number]
export type InputVariable = Exclude<Variable, 'P'>
export type GasValues = Record<Variable, number>
export interface GasState {
  values: GasValues
  fixed: [Variable, Variable]
  input: InputVariable
}
export const DETAILS: Record<Variable, { name: string; unit: string; min: number; max: number; step: number }> = {
  P: { name: 'Pressure', unit: 'atm', min: 0.1, max: 10, step: 0.01 },
  V: { name: 'Volume', unit: 'L', min: 1, max: 5, step: 0.05 },
  n: { name: 'Amount of gas', unit: 'mol', min: 0.05, max: 0.2, step: 0.005 },
  T: { name: 'Temperature', unit: 'K', min: 150, max: 600, step: 10 },
}
export function initialState(): GasState {
  return { values: { P: 0.1 * R * 300 / 2.5, V: 2.5, n: 0.1, T: 300 }, fixed: ['n', 'T'], input: 'V' }
}
export function solve(values: GasValues, variable: Variable): number {
  if (VARIABLES.some(key => !Number.isFinite(values[key]) || values[key] <= 0)) {
    throw new Error('Gas values must be finite and greater than zero.')
  }
  const { P, V, n, T } = values
  switch (variable) {
    case 'P': return n * R * T / V
    case 'V': return n * R * T / P
    case 'n': return P * V / (R * T)
    case 'T': return P * V / (n * R)
  }
}
export function responseVariable(state: GasState): Variable {
  const response = VARIABLES.find(key => !state.fixed.includes(key) && key !== state.input)
  if (!response) throw new Error('Choose two fixed variables and one other variable to change.')
  return response
}
function validateState(state: GasState) {
  if (new Set(state.fixed).size !== 2 || state.fixed.some(key => !VARIABLES.includes(key)) ||
      !['V', 'n', 'T'].includes(state.input) || state.fixed.includes(state.input)) {
    throw new Error('Pressure must be fixed or calculated, with exactly two variables fixed.')
  }
  for (const key of VARIABLES) {
    const value = state.values[key]
    if (!Number.isFinite(value) || value < DETAILS[key].min - 1e-10 || value > DETAILS[key].max + 1e-10) {
      throw new Error(`${DETAILS[key].name} is outside the supported range.`)
    }
  }
  if (Math.abs(state.values.P * state.values.V - state.values.n * R * state.values.T) > 1e-9) {
    throw new Error('The values must satisfy PV = nRT.')
  }
}
export function inputRange(state: GasState): { min: number; max: number } {
  validateState(state)
  const response = responseVariable(state)
  const endpoints = [DETAILS[response].min, DETAILS[response].max]
    .map(value => solve({ ...state.values, [response]: value }, state.input))
  return {
    min: Math.max(DETAILS[state.input].min, Math.min(...endpoints)),
    max: Math.min(DETAILS[state.input].max, Math.max(...endpoints)),
  }
}
export function changeInput(state: GasState, value: number): GasState {
  const { min, max } = inputRange(state)
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`Enter a value from ${formatNumber(min)} to ${formatNumber(max)} ${DETAILS[state.input].unit}. These limits keep both changing variables in range.`)
  }
  const values = { ...state.values, [state.input]: value }
  values[responseVariable(state)] = solve(values, responseVariable(state))
  const next = { ...state, values }
  validateState(next)
  return next
}
export function chooseInput(state: GasState, input: Variable): GasState {
  const next = { ...state, input: input as InputVariable }
  validateState(next)
  return next
}
export function exchangeLock(state: GasState, unlock: Variable, lock: Variable): GasState {
  if (!state.fixed.includes(unlock) || state.fixed.includes(lock)) throw new Error('Replace one fixed variable with an unfixed variable.')
  const fixed = state.fixed.map(key => key === unlock ? lock : key) as [Variable, Variable]
  const available = VARIABLES.filter(key => key !== 'P' && !fixed.includes(key)) as InputVariable[]
  const input = available.includes(state.input) ? state.input : available[0]
  const next = { ...state, fixed, input }
  validateState(next)
  return next
}
export function formatNumber(value: number): string {
  return Number(value.toPrecision(4)).toString()
}
export function reading(values: GasValues, key: Variable): string {
  return `${formatNumber(values[key])} ${DETAILS[key].unit}`
}
export function relationship(state: GasState, baseline: GasValues): string {
  const output = responseVariable(state)
  const fixed = state.fixed.map(key => DETAILS[key].name.toLowerCase()).join(' and ')
  const ratio = state.values[output] / baseline[output]
  if (Math.abs(ratio - 1) < 0.0001) {
    return `Keep ${fixed} fixed. Change ${DETAILS[state.input].name.toLowerCase()} and watch ${DETAILS[output].name.toLowerCase()} respond.`
  }
  return `With ${fixed} fixed, ${DETAILS[state.input].name.toLowerCase()} changed from ${reading(baseline, state.input)} to ${reading(state.values, state.input)}. ${DETAILS[output].name} ${ratio > 1 ? 'increased' : 'decreased'} from ${reading(baseline, output)} to ${reading(state.values, output)} (${formatNumber(ratio)}× its starting value).`
}

/** A boundary illustration, deliberately separate from valid equilibrium state. */
export function zeroKelvinLimit(state: GasState): { values: GasValues; explanation: string } {
  if (state.fixed.includes('T')) throw new Error('Unlock temperature before exploring 0 K.')
  const inputState = chooseInput(state, 'T')
  const output = responseVariable(inputState)
  const values = { ...state.values, T: 0 }
  if (output === 'P') {
    values.P = 0
    return { values, explanation: 'With amount and volume fixed, pressure approaches 0 atm as temperature approaches 0 K. The particles stop in this classical illustration. This endpoint is a model limit, not an achievable ideal-gas equilibrium.' }
  }
  if (output === 'V') {
    values.V = 0
    return { values, explanation: 'With amount and positive pressure fixed, the equation predicts volume approaching 0 L as temperature approaches 0 K. The piston reaches the floor in this limiting illustration. Real particles occupy space, so the ideal-gas model breaks down before this endpoint.' }
  }
  values.n = Infinity
  return { values, explanation: 'With positive pressure and volume fixed, the amount required grows without bound as temperature approaches 0 K. At 0 K no finite amount can satisfy PV = nRT. There is no valid equilibrium or finite particle count to animate.' }
}
