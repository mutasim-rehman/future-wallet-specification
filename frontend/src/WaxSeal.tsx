export function WaxSeal() {
  return (
    <div className="wax-seal">
      <svg viewBox="0 0 100 100" className="seal-svg">
        <defs>
          <radialGradient id="wax-glow" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#c94a4a" />
            <stop offset="50%" stopColor="#a83232" />
            <stop offset="100%" stopColor="#7a2020" />
          </radialGradient>
          <filter id="seal-shadow">
            <feDropShadow dx="1" dy="2" stdDeviation="2" floodColor="#2c1810" floodOpacity="0.4" />
          </filter>
        </defs>
        <circle cx="50" cy="50" r="45" fill="url(#wax-glow)" filter="url(#seal-shadow)" />
        <text x="50" y="58" textAnchor="middle" fill="rgba(255,255,255,0.9)" fontSize="24" fontFamily="Cormorant Garamond" fontWeight="700">
          FW
        </text>
      </svg>
    </div>
  )
}
