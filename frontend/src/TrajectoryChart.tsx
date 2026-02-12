import { AreaChart, Area, LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts'

interface Props {
  data: number[]
  label?: string
  variant?: 'area' | 'line'
  formatValue?: (v: number) => string
}

export function TrajectoryChart({ data, label = 'Net Worth', variant = 'area', formatValue = (v) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}` }: Props) {
  const chartData = data.map((v, i) => ({ day: i, value: v }))

  return (
    <div className="trajectory-chart">
      <h4 className="chart-title">{label}</h4>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height={180}>
          {variant === 'area' ? (
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b7355" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#8b7355" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="areaStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8b7355" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#5c4033" stopOpacity={1} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" hide />
              <YAxis hide domain={['auto', 'auto']} />
              <Tooltip
                content={({ active, payload }) =>
                  active && payload?.[0] ? (
                    <div className="chart-tooltip">
                      Day {payload[0].payload.day}: {formatValue(payload[0].value as number)}
                    </div>
                  ) : null
                }
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="url(#areaStroke)"
                strokeWidth={2}
                fill="url(#areaFill)"
              />
            </AreaChart>
          ) : (
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8b7355" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#5c4033" stopOpacity={1} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" hide />
              <YAxis hide domain={[0, 1]} />
              <Tooltip
                content={({ active, payload }) =>
                  active && payload?.[0] ? (
                    <div className="chart-tooltip">
                      Day {payload[0].payload.day}: {formatValue(payload[0].value as number)}
                    </div>
                  ) : null
                }
              />
              <Line type="monotone" dataKey="value" stroke="url(#lineGradient)" strokeWidth={2} dot={false} fill="none" />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}
