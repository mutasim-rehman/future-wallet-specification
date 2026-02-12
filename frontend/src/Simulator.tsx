import { useState } from 'react'
import { runSimulation, generateMockResult, type SimulationRequest, type CashFlowInput } from './api'
import './Simulator.css'

interface Props {
  onResult: (r: any, isDemo?: boolean) => void
  loading: boolean
  setLoading: (v: boolean) => void
}

export function Simulator({ onResult, loading, setLoading }: Props) {
  const [startDate, setStartDate] = useState('2026-01-01')
  const [numDays, setNumDays] = useState(90)
  const [initialCash, setInitialCash] = useState('5000')
  const [income, setIncome] = useState('4000')
  const [expense, setExpense] = useState('2000')
  const [error, setError] = useState<string | null>(null)

  const buildRequest = (): SimulationRequest => {
    const flows: CashFlowInput[] = [
      { id: 'job', name: 'Salary', flow_type: 'income', currency: 'USD', amount: +income, start_date: startDate, frequency_days: 30 },
      { id: 'rent', name: 'Rent', flow_type: 'expense', currency: 'USD', amount: +expense, start_date: startDate, frequency_days: 30 },
    ]
    return {
      start_date: startDate,
      num_days: numDays,
      base_currency: 'USD',
      initial_cash: { USD: +initialCash },
      cash_flows: flows,
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const req = buildRequest()

    try {
      const res = await runSimulation(req)
      onResult(res, false)
    } catch (err) {
      console.error(err)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  const handleDemo = () => {
    setLoading(true)
    setError(null)
    setTimeout(() => {
      const req = buildRequest()
      const mock = generateMockResult(req)
      onResult(mock, true)
      setLoading(false)
    }, 1200)
  }

  return (
    <section className="diary-entry">
      <h2 className="entry-title">Simulation</h2>
      <p className="entry-date">Configure your scenario and project your financial trajectory.</p>

      <form onSubmit={handleSubmit} className="diary-form">
        <div className="form-row">
          <label>
            <span className="label-text">Start date</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="diary-input"
            />
          </label>
          <label>
            <span className="label-text">Days to simulate</span>
            <input
              type="number"
              min={7}
              max={365}
              value={numDays}
              onChange={(e) => setNumDays(+e.target.value)}
              className="diary-input"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            <span className="label-text">Starting cash (USD)</span>
            <input
              type="number"
              min={0}
              step={100}
              value={initialCash}
              onChange={(e) => setInitialCash(e.target.value)}
              className="diary-input"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            <span className="label-text">Monthly income</span>
            <input
              type="number"
              min={0}
              step={100}
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="diary-input"
            />
          </label>
          <label>
            <span className="label-text">Monthly expenses</span>
            <input
              type="number"
              min={0}
              step={100}
              value={expense}
              onChange={(e) => setExpense(e.target.value)}
              className="diary-input"
            />
          </label>
        </div>

        <div className="form-actions">
          <button type="submit" className="diary-button primary" disabled={loading}>
            Simulate
          </button>
          <button type="button" className="diary-button demo" onClick={handleDemo} disabled={loading}>
            Try Demo
          </button>
        </div>

        {error && (
          <p className="form-error">
            Backend unavailable. <button type="button" className="error-link" onClick={handleDemo}>View Demo</button> instead.
          </p>
        )}
      </form>
    </section>
  )
}
