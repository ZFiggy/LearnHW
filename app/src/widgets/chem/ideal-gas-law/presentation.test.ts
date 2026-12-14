import { describe, expect, it } from 'vitest'
import { changeInput, initialState, type GasState } from './model'
import { displayNumber, graphScale, niceTicks, observation } from './presentation'

describe('classroom-readable presentation', () => {
  it('explains the inverse relationship without changing calculation precision', () => {
    const state = initialState()
    const changed = changeInput(state, 1.25)
    expect(observation(changed, state.values)).toBe('Volume halved; pressure doubled.')
    expect(displayNumber(state.values.P, 'P')).toBe('0.98')
    expect(state.values.P).toBe(0.9846840000000002)
    expect(changed.values.P).toBeCloseTo(state.values.P * 2, 12)
  })
  it('explains warming and handles small changes without claiming zero change', () => {
    const state: GasState = { ...initialState(), fixed: ['V', 'n'], input: 'T' }
    expect(observation(changeInput(state, 310), state.values)).toBe('Temperature increased by 3%; pressure increased by 3%.')
    expect(observation(changeInput(state, 300.1), state.values)).toContain('less than 1%')
    expect(observation(state, state.values)).toContain('Heat or Cool')
  })
  it('uses useful precision for amount, volume and temperature and labels nonfinite limits', () => {
    expect(displayNumber(0.105, 'n')).toBe('0.105')
    expect(displayNumber(1.25, 'V')).toBe('1.25')
    expect(displayNumber(300, 'T')).toBe('300')
    expect(displayNumber(Infinity, 'n')).toBe('No finite value')
  })
  it('gives clean ticks for classroom ranges and small mole ranges', () => {
    expect(niceTicks(1, 5)).toEqual([1, 2, 3, 4, 5])
    expect(niceTicks(0.05, 0.2)).toEqual([0.05, 0.1, 0.15, 0.2])
    expect(graphScale(0.492342, 2.46171)).toEqual({ min: 0, max: 3, ticks: [0, 1, 2, 3] })
  })
  it.each([[0, 10], [0.05, 0.2], [0.123, 9.85], [0, 0.0012], [299, 300]])('keeps graph marks inside a finite scale: %s–%s', (min, max) => {
    const scale = graphScale(min, max)
    expect(scale.min).toBeLessThanOrEqual(min)
    expect(scale.max).toBeGreaterThanOrEqual(max)
    expect(scale.max).toBeGreaterThan(scale.min)
    expect(scale.ticks.every(value => Number.isFinite(value) && value >= scale.min && value <= scale.max)).toBe(true)
  })
})
