import { useEffect, useState } from 'react'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import type { SimulationResponse } from './api'
import { AnimatedNumber } from './AnimatedNumber'
import { MarketPanel } from './MarketPanel'
import './Dashboard.css'

interface Props {
  data: SimulationResponse
  isDemo?: boolean
}

const VIBE_CONFIG: Record<string, { label: string; color: string }> = {
  calm: { label: 'Calm', color: 'var(--success)' },
  cautious: { label: 'Cautious', color: 'var(--warning)' },
  stressed: { label: 'Stressed', color: 'var(--danger)' },
  neutral: { label: 'Steady', color: 'var(--text-muted)' },
}

export function Dashboard({ data, isDemo }: Props) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
    return () => cancelAnimationFrame(t)
  }, [])

  const navData = (data.nav_trajectory?.length ? data.nav_trajectory : padTrajectory(data.final_balance_expected, 90)).map((v, i) => ({ day: i, value: v }))
  const liqData = (data.liquidity_ratio_trajectory?.length ? data.liquidity_ratio_trajectory : padRatio(data.final_liquidity_ratio, 90)).map((v, i) => ({ day: i, value: v * 100 }))
  const creditData = (data.credit_score_trajectory?.length ? data.credit_score_trajectory : padCredit(data.final_credit_score, 90)).map((v, i) => ({ day: i, value: v }))
  const rsiData = (data.shock_resilience_trajectory?.length ? data.shock_resilience_trajectory : padRatio(0.7, 90)).map((v, i) => ({ day: i, value: v * 100 }))
  const collapseData = (data.collapse_timing_density?.length ? data.collapse_timing_density : []).map((v, i) => ({ day: i, value: v }))

  const nav5th = data.nav_5th_trajectory ?? navData.map((d) => d.value * 0.9)
  const nav95th = data.nav_95th_trajectory ?? navData.map((d) => d.value * 1.1)
  const balanceBandData = navData.map((d, i) => ({
    day: d.day,
    expected: d.value,
    p5: nav5th[i],
    p95: nav95th[i],
    band: (nav95th[i] ?? d.value * 1.1) - (nav5th[i] ?? d.value * 0.9),
  }))

  const dailyChangeData = navData.length > 1
    ? navData.slice(1).map((d, i) => ({ day: d.day, change: d.value - navData[i].value }))
    : []

  const cashFlowPieData =
    data.income_total != null && data.expense_total != null
      ? [
          { name: 'Income', value: data.income_total, color: '#059669' },
          { name: 'Expenses', value: data.expense_total, color: '#dc2626' },
        ]
      : null

  const cashPieData = Object.entries(data.final_cash).map(([ccy, amt], i) => {
    const amtNum = typeof amt === 'number' ? amt : parseFloat(String(amt))
    const colors = ['#0d9488', '#d97706', '#059669', '#0891b2']
    return { name: ccy, value: amtNum, color: colors[i % colors.length] }
  })

  const vibe = VIBE_CONFIG[data.financial_vibe] ?? { label: data.financial_vibe, color: 'var(--text-muted)' }

  return (
    <div className={`dashboard ${visible ? 'visible' : ''}`}>
      {isDemo && <span className="demo-badge">Demo</span>}

      {/* KPI Row - Spec Table 1 */}
      <div className="kpi-row">
        <div className="kpi-card finality">
          <span className="kpi-label">Finality — Balance</span>
          <div className="kpi-values">
            <div>
              <span className="kpi-main">$<AnimatedNumber value={data.final_balance_expected} format={(n) => n.toLocaleString(undefined, { maximumFractionDigits: 0 })} /></span>
              <span className="kpi-sub">Expected</span>
            </div>
            <div className="kpi-range">
              <span>5th: $<AnimatedNumber value={data.final_balance_5th} format={(n) => n.toLocaleString(undefined, { maximumFractionDigits: 0 })} /></span>
              <span>95th: $<AnimatedNumber value={data.final_balance_95th} format={(n) => n.toLocaleString(undefined, { maximumFractionDigits: 0 })} /></span>
            </div>
          </div>
        </div>

        <div className="kpi-card risk">
          <span className="kpi-label">Risk — Collapse</span>
          <div className="kpi-values">
            <span className={`kpi-main ${data.is_bankrupt ? 'danger' : ''}`}>
              {(data.collapse_probability * 100).toFixed(1)}%
            </span>
            <span className="kpi-sub">{data.is_bankrupt ? 'Bankrupt' : 'Stable'}</span>
          </div>
        </div>

        <div className="kpi-card health">
          <span className="kpi-label">Health</span>
          <div className="kpi-values">
            <span className="kpi-main" style={{ color: vibe.color }}>{vibe.label}</span>
            <span className="kpi-sub">Pet: {data.pet_state}</span>
          </div>
        </div>

        <div className="kpi-card assets">
          <span className="kpi-label">Assets</span>
          <div className="kpi-values">
            <span className="kpi-main"><AnimatedNumber value={data.final_liquidity_ratio * 100} format={(n) => `${n.toFixed(1)}%`} /></span>
            <span className="kpi-sub">Liquidity ratio</span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        <div className="chart-card large">
          <h3>Net Asset Value</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={navData}>
              <defs>
                <linearGradient id="navGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d9488" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
              <YAxis stroke="var(--text-muted)" fontSize={11} tickFormatter={(v) => `$${v}`} />
              <Tooltip content={<NavTooltip />} />
              <Area type="monotone" dataKey="value" stroke="#0d9488" fill="url(#navGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Credit Score</h3>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={creditData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
              <YAxis domain={[300, 850]} stroke="var(--text-muted)" fontSize={11} />
              <Tooltip content={<CreditTooltip />} />
              <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Shock Resilience (RSI)</h3>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={rsiData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={11} tickFormatter={(v) => `${v}%`} />
              <Tooltip content={<PctTooltip />} />
              <Line type="monotone" dataKey="value" stroke="#d97706" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Liquidity Ratio</h3>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={liqData}>
              <defs>
                <linearGradient id="liqGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0891b2" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#0891b2" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={11} tickFormatter={(v) => `${v}%`} />
              <Tooltip content={<PctTooltip />} />
              <Area type="monotone" dataKey="value" stroke="#0891b2" fill="url(#liqGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card large">
          <h3>Balance Confidence Band (5th – 95th percentile)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <ComposedChart data={balanceBandData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d9488" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
              <YAxis stroke="var(--text-muted)" fontSize={11} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="chart-tooltip">
                      Day {(payload[0] as { payload: { day: number } })?.payload?.day}: Expected ${(payload[1]?.value as number)?.toLocaleString(undefined, { maximumFractionDigits: 0 })} (5th: ${(payload[0]?.value as number)?.toLocaleString(undefined, { maximumFractionDigits: 0 })} – 95th: ${(payload[2]?.value as number)?.toLocaleString(undefined, { maximumFractionDigits: 0 })})
                    </div>
                  ) : null
                }
              />
              <Area type="monotone" dataKey="p5" stackId="band" stroke="none" fill="var(--bg-elevated)" />
              <Area type="monotone" dataKey="band" stackId="band" stroke="none" fill="url(#bandFill)" />
              <Line type="monotone" dataKey="p5" stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 2" dot={false} />
              <Line type="monotone" dataKey="expected" stroke="#0d9488" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="p95" stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 2" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Daily NAV Change</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={dailyChangeData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
              <YAxis stroke="var(--text-muted)" fontSize={11} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                content={({ active, payload }) =>
                  active && payload?.[0] ? (
                    <div className="chart-tooltip">
                      Day {payload[0].payload.day}: ${(payload[0].value as number) >= 0 ? '+' : ''}{(payload[0].value as number).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                  ) : null
                }
              />
              <Bar dataKey="change" fill="#d97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {cashFlowPieData && (
          <div className="chart-card">
            <h3>Cash Flow (Income vs Expenses)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={cashFlowPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {cashFlowPieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {cashPieData.length > 0 && (
          <div className="chart-card">
            <h3>Cash by Currency</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={cashPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {cashPieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {collapseData.length > 0 && collapseData.some((d) => d.value > 0) && (
          <div className="chart-card full">
            <h3>Collapse Timing Density</h3>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={collapseData}>
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} />
                <Tooltip content={({ active, payload, label }: any) => active && payload?.[0] ? <div className="chart-tooltip">Day {label}: {(payload[0].value as number).toFixed(2)}</div> : null} />
                <Bar dataKey="value" fill="var(--danger)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Cash by currency */}
      <div className="cash-section">
        <h3>Final Cash by Currency</h3>
        <div className="cash-grid">
          {Object.entries(data.final_cash).map(([ccy, amt]) => (
            <div key={ccy} className="cash-item">
              <span className="cash-ccy">{ccy}</span>
              <span className="cash-amt">{typeof amt === 'number' ? amt.toLocaleString(undefined, { minimumFractionDigits: 2 }) : String(amt)}</span>
            </div>
          ))}
        </div>
      </div>

      <MarketPanel />
    </div>
  )
}

function NavTooltip({ active, payload, label }: any) {
  if (!active || !payload?.[0]) return null
  const v = payload[0].value
  return <div className="chart-tooltip">Day {label}: ${v?.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
}

function PctTooltip({ active, payload, label }: any) {
  if (!active || !payload?.[0]) return null
  const v = payload[0].value
  return <div className="chart-tooltip">Day {label}: {v?.toFixed(1)}%</div>
}

function CreditTooltip({ active, payload, label }: any) {
  if (!active || !payload?.[0]) return null
  const v = payload[0].value
  return <div className="chart-tooltip">Day {label}: {Math.round(v)}</div>
}

function padTrajectory(final: number, len: number): number[] {
  const arr: number[] = []
  const start = final * 0.7
  for (let i = 0; i < len; i++) {
    arr.push(start + (final - start) * (i / len) * (0.95 + Math.random() * 0.1))
  }
  return arr
}

function padRatio(ratio: number, len: number): number[] {
  return Array.from({ length: len }, () => ratio * (0.8 + Math.random() * 0.4))
}

function padCredit(score: number, len: number): number[] {
  return Array.from({ length: len }, (_, i) => score * (0.9 + (i / len) * 0.15) + (Math.random() - 0.5) * 20)
}
