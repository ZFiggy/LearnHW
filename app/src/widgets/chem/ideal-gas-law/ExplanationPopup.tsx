import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export default function ExplanationPopup({ anchor, title, children, onClose, wide = false, avoidSelector }: {
  anchor: Element
  wide?: boolean
  avoidSelector?: string
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = panel.current
    if (!element) return
    function position() {
      if (!element) return
      const rect = anchor.getBoundingClientRect()
      const width = element.offsetWidth
      const height = element.offsetHeight
      let left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left))
      const below = rect.bottom + 8
      const preferredTop = below + height <= window.innerHeight - 12 ? below : rect.top - height - 8
      let top = Math.max(12, Math.min(window.innerHeight - height - 12, preferredTop))
      const avoid = avoidSelector ? document.querySelector(avoidSelector)?.getBoundingClientRect() : null
      if (avoid) {
        const clampX = (value: number) => Math.max(12, Math.min(window.innerWidth - width - 12, value))
        const clampY = (value: number) => Math.max(12, Math.min(window.innerHeight - height - 12, value))
        const centeredY = clampY((window.innerHeight - height) / 2)
        const candidates = [
          { left: clampX(avoid.left >= window.innerWidth / 2 ? 12 : window.innerWidth - width - 12), top: centeredY },
          { left: clampX(avoid.right + 16), top: centeredY },
          { left: clampX(avoid.left - width - 16), top: centeredY },
          { left, top },
        ]
        const overlap = (candidate: { left: number; top: number }) =>
          Math.max(0, Math.min(candidate.left + width, avoid.right) - Math.max(candidate.left, avoid.left)) *
          Math.max(0, Math.min(candidate.top + height, avoid.bottom) - Math.max(candidate.top, avoid.top))
        const best = candidates.sort((a, b) => overlap(a) - overlap(b))[0]
        left = best.left
        top = best.top
      }
      element.style.left = `${left}px`
      element.style.top = `${top}px`
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(element)
    element.focus({ preventScroll: true })
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !element?.contains(event.target) && !anchor.contains(event.target) && !wide) onClose()
    }
    function key(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); onClose() }
    }
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', key)
      if (anchor instanceof HTMLElement && anchor.isConnected) anchor.focus({ preventScroll: true })
    }
  }, [anchor, onClose, wide, avoidSelector])
  return createPortal(
    <div className={`gas-popup${wide ? ' gas-popup--wide' : ''}`} role="dialog" aria-modal="false" aria-labelledby="gas-popup-title" ref={panel} tabIndex={-1}>
      <div className="gas-popup-heading"><h2 className="h5" id="gas-popup-title">{title}</h2><button type="button" className="btn btn--ghost" onClick={onClose} aria-label="Close explanation">×</button></div>
      {children}
    </div>, document.body,
  )
}
