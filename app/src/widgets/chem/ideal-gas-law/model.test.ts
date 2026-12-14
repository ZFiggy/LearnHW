import { describe, expect, it } from 'vitest'
import { changeInput, chooseInput, DETAILS, exchangeLock, initialState, inputRange, R, responseVariable, solve, VARIABLES, zeroKelvinLimit, type GasState, type InputVariable } from './model'

const configurations: GasState[] = []
for (let a = 0; a < VARIABLES.length; a++) {
  for (let b = a + 1; b < VARIABLES.length; b++) {
    const fixed: GasState['fixed'] = [VARIABLES[a], VARIABLES[b]]
    for (const input of ['V', 'n', 'T'] as InputVariable[]) {
      if (!fixed.includes(input)) configurations.push({ ...initialState(), fixed, input })
    }
  }
}
describe('all nine supported constraint configurations', () => {
  it('covers exactly nine configurations', () => expect(configurations).toHaveLength(9))
  it.each(configurations)('keeps the equation and both fixed values intact: %o', state => {
    const range = inputRange(state)
    for (const value of [range.min, (range.min + range.max) / 2, range.max]) {
      const next = changeInput(state, value)
      expect(next.values.P * next.values.V).toBeCloseTo(next.values.n * R * next.values.T, 10)
      for (const fixed of state.fixed) expect(next.values[fixed]).toBe(state.values[fixed])
      for (const key of VARIABLES) {
        expect(next.values[key]).toBeGreaterThanOrEqual(DETAILS[key].min - 1e-10)
        expect(next.values[key]).toBeLessThanOrEqual(DETAILS[key].max + 1e-10)
      }
      expect(() => changeInput(state, range.min - 0.01)).toThrow()
      expect(() => changeInput(state, range.max + 0.01)).toThrow()
    }
  })
})
describe('classroom relationships', () => {
  it('halving volume doubles pressure', () => {
    const state = initialState()
    expect(changeInput(state, 1.25).values.P).toBeCloseTo(state.values.P * 2, 12)
  })
  it('doubling temperature in a rigid chamber doubles pressure', () => {
    const state: GasState = { ...initialState(), fixed: ['n', 'V'], input: 'T' }
    expect(changeInput(state, 600).values.P).toBeCloseTo(state.values.P * 2, 12)
  })
  it('heating at fixed pressure increases volume', () => {
    const state: GasState = { ...initialState(), fixed: ['P', 'n'], input: 'T' }
    expect(changeInput(state, 450).values.V).toBeCloseTo(3.75, 12)
  })
  it('adding gas at fixed pressure doubles volume', () => {
    const state: GasState = { ...initialState(), fixed: ['P', 'T'], input: 'n' }
    expect(changeInput(state, 0.2).values.V).toBeCloseTo(5, 12)
  })
  it('adding gas at fixed pressure and volume reduces temperature', () => {
    const state: GasState = { ...initialState(), fixed: ['P', 'V'], input: 'n' }
    expect(changeInput(state, 0.2).values.T).toBeCloseTo(150, 12)
  })
})
describe('constraint changes and invalid input', () => {
  it('preserves full precision through every lock exchange and input swap', () => {
    for (const state of configurations) {
      for (const locked of state.fixed) for (const key of VARIABLES.filter(key => !state.fixed.includes(key))) {
        const next = exchangeLock(state, locked, key)
        expect(next.values).toBe(state.values)
        expect(next.fixed).toHaveLength(2)
        expect(next.input).not.toBe('P')
        expect(next.fixed).not.toContain(next.input)
        expect(() => inputRange(next)).not.toThrow()
      }
      const response = responseVariable(state)
      if (response !== 'P') expect(chooseInput(state, response).values).toBe(state.values)
    }
  })
  it('rejects invalid controls, values, and constraints', () => {
    const state = initialState()
    for (const value of [0, -1, NaN, Infinity]) expect(() => changeInput(state, value)).toThrow()
    expect(() => chooseInput(state, 'P')).toThrow()
    expect(() => chooseInput(state, 'T')).toThrow()
    expect(() => exchangeLock(state, 'V', 'P')).toThrow()
    expect(() => inputRange({ ...state, fixed: ['T', 'T'] })).toThrow()
    expect(() => solve({ ...state.values, T: 0 }, 'P')).toThrow()
  })
  it('never uses rounded pressure when locking it', () => {
    const state = exchangeLock(initialState(), 'n', 'P')
    expect(state.values.P).toBe(initialState().values.P)
    expect(changeInput(state, 3).values.n).toBeCloseTo(0.12, 12)
  })
})

describe('absolute zero is a separate model limit', () => {
  it('predicts zero pressure at fixed amount and volume without mutating equilibrium', () => {
    const state: GasState = { ...initialState(), fixed: ['n', 'V'], input: 'T' }
    const result = zeroKelvinLimit(state)
    expect(result.values.P).toBe(0)
    expect(result.values.T).toBe(0)
    expect(result.values.n).toBe(state.values.n)
    expect(state.values.T).toBe(300)
    expect(() => changeInput(state, 0)).toThrow()
  })
  it('predicts zero volume at fixed amount and pressure', () => {
    const state: GasState = { ...initialState(), fixed: ['n', 'P'], input: 'T' }
    expect(zeroKelvinLimit(state).values.V).toBe(0)
  })
  it('describes no finite solution at fixed positive pressure and volume', () => {
    const state: GasState = { ...initialState(), fixed: ['P', 'V'], input: 'n' }
    const result = zeroKelvinLimit(state)
    expect(result.values.n).toBe(Infinity)
    expect(result.explanation).toContain('no finite amount')
    expect(Object.values(result.values).some(Number.isNaN)).toBe(false)
  })
  it('requires unlocking temperature and leaves every fixed value intact', () => {
    expect(() => zeroKelvinLimit(initialState())).toThrow(/Unlock temperature/)
    for (const fixed of [['P', 'V'], ['P', 'n'], ['V', 'n']] as GasState['fixed'][]) {
      const state: GasState = { ...initialState(), fixed, input: 'T' }
      const limit = zeroKelvinLimit(state)
      for (const key of fixed) expect(limit.values[key]).toBe(state.values[key])
      expect(() => inputRange(state)).not.toThrow()
    }
  })
})
