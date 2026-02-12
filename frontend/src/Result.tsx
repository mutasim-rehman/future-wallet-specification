import { useEffect, useState } from 'react'
import type { SimulationResponse } from './api'
import { PetMascot } from './PetMascot'
import { TrajectoryChart } from './TrajectoryChart'
import { CreditGauge } from './CreditGauge'
import { AnimatedNumber } from './AnimatedNumber'
import { WaxSeal } from './WaxSeal'
import './Result.css'
import './CreditGauge.css'

interface Props {
  data: SimulationResponse
  isDemo?: boolean
}

const VIBE_LABELS: Record<string, string> = {
  calm: 'At peace',
  cautious: 'Cautious',
  stressed: 'Under strain',
  neutral: 'Steady',
}

export function Result({ data, isDemo }: Props) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
    return () => cancelAnimationFrame(t)
  }, [])

  const vibeLabel = VIBE_LABELS[data.financial_vibe] ?? data.financial_vibe
  const navData = data.nav_trajectory?.length ? data.nav_trajectory : generatePlaceholderTrajectory(data.final_balance_expected)
  const liqData = data.liquidity_ratio_trajectory?.length ? data.liquidity_ratio_trajectory : generatePlaceholderLiquidity(data.final_liquidity_ratio)

  return (
    <section className={`result-entry ${visible ? 'result-visible' : ''}`}>
      <WaxSeal />
      {isDemo && <span className="demo-badge">Demo</span>}
      <h2 className="entry-title handwritten">Projection</h2>

      <div className="result-hero">
        <div className="result-hero-balance">
          <span className="result-label">Final balance</span>
          <span className="result-value handwritten">
            $<AnimatedNumber
              value={data.final_balance_expected}
              format={(n) => n.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            />
          </span>
        </div>
        <div className="result-hero-pet">
          <PetMascot state={data.pet_state} vibe={data.financial_vibe} />
          <div className="pet-label">
            <span className="result-vibe">{vibeLabel}</span>
            <span className="pet-state">{data.pet_state}</span>
          </div>
        </div>
      </div>

      <div className="result-charts">
        <div className="result-chart-wrap">
          <TrajectoryChart data={navData} label="Net worth over time" variant="area" />
        </div>
        <div className="result-chart-wrap">
          <TrajectoryChart data={liqData} label="Liquidity ratio" variant="line" formatValue={(v) => `${(v * 100).toFixed(1)}%`} />
        </div>
      </div>

      <div className="result-grid">
        <div className="result-card highlight">
          <span className="result-label">Credit score</span>
          <CreditGauge score={data.final_credit_score} />
        </div>
        <div className="result-card">
          <span className="result-label">Liquidity</span>
          <span className="result-value">
            <AnimatedNumber
              value={data.final_liquidity_ratio * 100}
              format={(n) => `${n.toFixed(1)}%`}
            />
          </span>
        </div>
        {data.is_bankrupt && (
          <div className="result-card alert">
            <span className="result-label">Collapse</span>
            <span className="result-value">Bankrupt</span>
          </div>
        )}
      </div>

      <div className="cash-breakdown">
        <h3>Final cash</h3>
        <ul>
          {Object.entries(data.final_cash).map(([ccy, amt]) => (
            <li key={ccy}>
              <span>{ccy}</span>
              <span>{typeof amt === 'number' ? amt.toLocaleString(undefined, { minimumFractionDigits: 2 }) : String(amt)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function generatePlaceholderTrajectory(final: number): number[] {
  const len = 90
  const arr: number[] = []
  const start = final * 0.7
  for (let i = 0; i < len; i++) {
    arr.push(start + (final - start) * (i / len) * (0.95 + Math.random() * 0.1))
  }
  return arr
}

function generatePlaceholderLiquidity(final: number): number[] {
  const len = 90
  return Array.from({ length: len }, () => final * (0.8 + Math.random() * 0.4))
}
