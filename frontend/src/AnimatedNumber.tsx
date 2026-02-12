import { useEffect, useRef, useState } from 'react'

interface Props {
  value: number
  format?: (n: number) => string
  duration?: number
}

export function AnimatedNumber({ value, format = (n) => n.toFixed(2), duration = 1200 }: Props) {
  const [display, setDisplay] = useState(value)
  const startRef = useRef(value)

  useEffect(() => {
    let cancelled = false
    const startVal = startRef.current
    startRef.current = value
    const startTime = performance.now()

    const tick = (now: number) => {
      if (cancelled) return
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = startVal + (value - startVal) * eased
      setDisplay(current)
      if (progress < 1) requestAnimationFrame(tick)
    }

    requestAnimationFrame(tick)
    return () => { cancelled = true }
  }, [value, duration])

  return <span>{format(display)}</span>
}
