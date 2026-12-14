/** Frame-rate independent presentation; never feeds back into equilibrium values. */
export function approach(current: number, target: number, seconds: number, rate = 13): number {
  return current + (target - current) * -Math.expm1(-Math.max(0, seconds) * rate)
}

/** Each wave travels once and fades at both ends, without a wrapping seam. */
export function thermalWave(elapsed: number, index: number, heating: boolean) {
  const progress = Math.max(0, Math.min(1, (elapsed - index * .09) / 1.04))
  return {
    y: heating ? 370 - progress * 42 : 331 + progress * 42,
    opacity: Math.sin(progress * Math.PI) ** 2,
  }
}
