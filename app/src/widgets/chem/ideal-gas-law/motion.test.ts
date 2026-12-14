import { describe, expect, it } from 'vitest'
import { approach, thermalWave } from './motion'

describe('gas illustration motion', () => {
  it('converges equally over the same time at different frame rates', () => {
    const animate = (frames: number) => {
      let value = 300
      for (let i = 0; i < frames; i++) value = approach(value, 600, 1 / frames)
      return value
    }
    expect(animate(30)).toBeCloseTo(animate(120), 10)
    expect(approach(300, 600, 1 / 60)).toBeGreaterThan(300)
    expect(approach(300, 600, 1 / 60)).toBeLessThan(600)
    expect(approach(600, 150, 1 / 60)).toBeGreaterThan(150)
  })
  it.each([true, false])('moves thermal waves continuously with invisible endpoints (heating: %s)', heating => {
    for (let index = 0; index < 5; index++) {
      expect(thermalWave(0, index, heating).opacity).toBe(0)
      expect(thermalWave(1.4, index, heating).opacity).toBeCloseTo(0, 12)
      let previous = thermalWave(0, index, heating)
      for (let frame = 1; frame <= 168; frame++) {
        const next = thermalWave(frame / 120, index, heating)
        expect(Math.abs(next.y - previous.y)).toBeLessThan(.34)
        expect(Math.abs(next.opacity - previous.opacity)).toBeLessThan(.026)
        expect(heating ? next.y <= previous.y : next.y >= previous.y).toBe(true)
        previous = next
      }
    }
  })
})
