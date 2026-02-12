import { useEffect, useState } from 'react'

interface Props {
  active: boolean
}

export function Confetti({ active }: Props) {
  const [particles, setParticles] = useState<Array<{ x: number; delay: number; color: string }>>([])

  useEffect(() => {
    if (!active) return
    const cols = ['#8b7355', '#a83232', '#5c4033', '#c94a4a', '#2c1810']
    setParticles(
      Array.from({ length: 24 }, (_, i) => ({
        x: Math.random() * 100 - 10,
        delay: Math.random() * 0.5,
        color: cols[i % cols.length],
      }))
    )
  }, [active])

  if (!active || particles.length === 0) return null

  return (
    <div className="confetti-wrap" aria-hidden>
      {particles.map((p, i) => (
        <div
          key={i}
          className="confetti-particle"
          style={{
            left: `${p.x}%`,
            animationDelay: `${p.delay}s`,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  )
}
