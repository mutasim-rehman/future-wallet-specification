import { useEffect, useMemo, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import './MarketPanel.css'

type Ticker = {
  symbol: string
  name: string
  price: number
  change: number
}

const BASE_TICKERS: Ticker[] = [
  { symbol: 'FWLT', name: 'Future Wallet Index', price: 128.4, change: +1.2 },
  { symbol: 'DATA', name: 'DataFest Tech', price: 92.1, change: +0.8 },
  { symbol: 'AIHX', name: 'AI Horizons', price: 64.3, change: -0.4 },
  { symbol: 'STBL', name: 'Stability Corp', price: 51.9, change: +0.2 },
  { symbol: 'RISK', name: 'Volatility Labs', price: 37.5, change: -1.1 },
  { symbol: 'LIQD', name: 'Liquidity Pool ETF', price: 74.2, change: +0.5 },
]

type IndexPoint = { t: number; v: number }

export function MarketPanel() {
  const [tickers, setTickers] = useState<Ticker[]>(BASE_TICKERS)

  const indexData: IndexPoint[] = useMemo(() => {
    const pts: IndexPoint[] = []
    let v = 100
    for (let i = 0; i <= 40; i++) {
      const drift = 0.03
      const shock = (Math.random() - 0.5) * 0.7
      v = Math.max(90, v + drift + shock)
      pts.push({ t: i, v: parseFloat(v.toFixed(2)) })
    }
    return pts
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      setTickers((prev) =>
        prev.map((t) => {
          const delta = (Math.random() - 0.5) * 0.6
          const nextPrice = Math.max(5, t.price + delta)
          const change = ((nextPrice - t.price) / t.price) * 100
          return {
            ...t,
            price: parseFloat(nextPrice.toFixed(2)),
            change: parseFloat((t.change + change * 0.15).toFixed(2)),
          }
        }),
      )
    }, 1200)
    return () => window.clearInterval(id)
  }, [])

  return (
    <section className="market-panel">
      <div className="market-header">
        <div>
          <h3>Market microverse</h3>
          <p>Mock tickers to frame your wallet in a bigger market story.</p>
        </div>
        <span className="market-tag">SIMULATED MARKET DATA</span>
      </div>

      <div className="market-ticker-strip">
        <div className="market-ticker-marquee">
          {[...tickers, ...tickers].map((t, i) => (
            <div key={`${t.symbol}-${i}`} className="market-ticker-pill">
              <span className="ticker-symbol">{t.symbol}</span>
              <span className="ticker-price">{t.price.toFixed(2)}</span>
              <span className={`ticker-change ${t.change >= 0 ? 'up' : 'down'}`}>
                {t.change >= 0 ? '▲' : '▼'} {Math.abs(t.change).toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="market-body">
        <div className="market-chart-card">
          <div className="market-chart-header">
            <span className="chart-title">FWLT • Synthetic index</span>
            <span className="chart-value">
              {indexData[indexData.length - 1]?.v.toFixed(2)}
              <span className="chart-unit"> pts</span>
            </span>
          </div>
          <div className="market-chart">
            <ResponsiveContainer width="100%" height={140}>
              <AreaChart data={indexData}>
                <defs>
                  <linearGradient id="marketGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0d9488" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="t" hide />
                <YAxis hide />
                <Tooltip
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <div className="chart-tooltip">
                        Index {payload[0].value as number} pts
                      </div>
                    ) : null
                  }
                />
                <Area type="monotone" dataKey="v" stroke="#0d9488" fill="url(#marketGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="market-grid">
          {tickers.slice(0, 4).map((t) => (
            <div key={t.symbol} className="market-mini-card">
              <div className="mini-symbol">{t.symbol}</div>
              <div className="mini-name">{t.name}</div>
              <div className="mini-row">
                <span className="mini-price">{t.price.toFixed(2)}</span>
                <span className={`mini-change ${t.change >= 0 ? 'up' : 'down'}`}>
                  {t.change >= 0 ? '+' : '-'}
                  {Math.abs(t.change).toFixed(2)}%
                </span>
              </div>
              <div className="mini-bar-track">
                <div
                  className="mini-bar-fill"
                  style={{ width: `${Math.min(100, 50 + t.change * 3)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

