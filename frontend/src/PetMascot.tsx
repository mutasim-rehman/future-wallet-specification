import { useEffect, useState } from 'react'

interface Props {
  state: string
  vibe: string
}

export function PetMascot({ state, vibe }: Props) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const isHappy = state === 'healthy' || (state === 'okay' && vibe === 'calm')
  const isSad = state === 'sick' || vibe === 'stressed'
  const isTired = state === 'tired' || vibe === 'cautious'

  return (
    <div className={`pet-mascot ${mounted ? 'pet-visible' : ''}`}>
      <svg viewBox="0 0 200 200" className="pet-svg">
        <defs>
          <radialGradient id="pet-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isSad ? '#e8d5d5' : isHappy ? '#e8f0e8' : '#e8e8d8'} />
            <stop offset="100%" stopColor={isSad ? '#d4c4c4' : isHappy ? '#d4e4d4' : '#d4d4c4'} />
          </radialGradient>
          <linearGradient id="pet-body" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f5e6d3" />
            <stop offset="100%" stopColor="#e8d4b8" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="85" fill="url(#pet-bg)" />
        <ellipse cx="100" cy="115" rx="50" ry="45" fill="url(#pet-body)" />
        {/* eyes */}
        <g className={isSad ? 'pet-eyes-sad' : isTired ? 'pet-eyes-tired' : 'pet-eyes'}>
          <ellipse cx="75" cy="95" rx="8" ry="10" fill="#2c1810" />
          <ellipse cx="125" cy="95" rx="8" ry="10" fill="#2c1810" />
          {isHappy && <circle cx="77" cy="93" r="2" fill="white" />}
          {isHappy && <circle cx="127" cy="93" r="2" fill="white" />}
        </g>
        {/* mouth */}
        <path
          d={isSad ? 'M 85 120 Q 100 115 115 120' : isHappy ? 'M 85 125 Q 100 135 115 125' : 'M 90 122 L 110 122'}
          fill="none"
          stroke="#2c1810"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* ears */}
        <ellipse cx="55" cy="55" rx="15" ry="25" fill="url(#pet-body)" transform="rotate(-20 55 55)" />
        <ellipse cx="145" cy="55" rx="15" ry="25" fill="url(#pet-body)" transform="rotate(20 145 55)" />
      </svg>
    </div>
  )
}
