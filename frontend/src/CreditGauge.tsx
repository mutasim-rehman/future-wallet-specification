interface Props {
  score: number
  min?: number
  max?: number
}

export function CreditGauge({ score, min = 300, max = 850 }: Props) {
  const pct = Math.max(0, Math.min(1, (score - min) / (max - min)))

  const getColor = () => {
    if (pct < 0.33) return '#c94a4a'
    if (pct < 0.66) return '#c9a84a'
    return '#4a9e4a'
  }

  return (
    <div className="credit-gauge">
      <div className="gauge-track">
        <div className="gauge-fill" style={{ width: `${pct * 100}%`, backgroundColor: getColor() }} />
      </div>
      <div className="gauge-value">
        <span className="gauge-number">{Math.round(score)}</span>
        <span className="gauge-label">Credit</span>
      </div>
    </div>
  )
}
