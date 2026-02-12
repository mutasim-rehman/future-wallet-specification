import { useState, useEffect } from 'react'
import { Simulator } from './Simulator'
import { Dashboard } from './Dashboard'
import { QuillLoading } from './QuillLoading'
import { Scene3D } from './Scene3D'
import { IntroScene3D } from './IntroScene3D'
import { DemoSidebar } from './DemoSidebar'
import { generateMockResult, type SimulationRequest, type CashFlowInput, type SimulationResponse } from './api'
import './App.css'

function App() {
  const [result, setResult] = useState<SimulationResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [isDemo, setIsDemo] = useState(false)
  const [showIntro, setShowIntro] = useState(true)
  const [introProgress, setIntroProgress] = useState(0)

  useEffect(() => {
    if (!showIntro) return

    let frame: number
    const start = performance.now()
    const duration = 2000

    const loop = (now: number) => {
      const elapsed = now - start
      const ratio = Math.min(1, elapsed / duration)
      const eased = 0.2 + 0.8 * ratio
      setIntroProgress(Math.round(eased * 100))
      if (ratio < 1 && showIntro) {
        frame = requestAnimationFrame(loop)
      }
    }

    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [showIntro])

  const buildDefaultRequest = (): SimulationRequest => {
    const startDate = '2026-01-01'
    const income = 4000
    const expense = 2000
    const numDays = 90

    const flows: CashFlowInput[] = [
      { id: 'job', name: 'Salary', flow_type: 'income', currency: 'USD', amount: income, start_date: startDate, frequency_days: 30 },
      { id: 'rent', name: 'Rent', flow_type: 'expense', currency: 'USD', amount: expense, start_date: startDate, frequency_days: 30 },
    ]

    return {
      start_date: startDate,
      num_days: numDays,
      base_currency: 'USD',
      initial_cash: { USD: 5000 },
      cash_flows: flows,
    }
  }

  const handleIntroDemo = () => {
    const req = buildDefaultRequest()
    const mock = generateMockResult(req)
    setResult(mock)
    setIsDemo(true)
    setShowIntro(false)
  }

  const handleIntroSimulate = () => {
    setShowIntro(false)
  }

  const handleResult = (r: SimulationResponse, fromDemo = false) => {
    setResult(r)
    setIsDemo(fromDemo)
  }

  return (
    <div className="app">
      {showIntro && (
        <div className="intro-overlay">
          <div className="intro-inner">
            <IntroScene3D />
            <div className="intro-copy">
              <h1>Future Wallet</h1>
              <p>Booting your financial simulation engine...</p>
              <div className="intro-progress">
                <div className="intro-progress-track">
                  <div className="intro-progress-fill" style={{ width: `${introProgress}%` }} />
                </div>
                <span className="intro-progress-label">
                  {introProgress < 90 ? 'Calibrating scenarios…' : 'Ready'}
                </span>
              </div>
              <div className="intro-actions">
                <button type="button" className="intro-button ghost" onClick={handleIntroDemo}>
                  Take a demo
                </button>
                <button type="button" className="intro-button primary" onClick={handleIntroSimulate}>
                  Start simulation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="loading-overlay">
          <QuillLoading />
        </div>
      )}

      <header className="header">
        <div className="header-brand">
          <span className="logo">Future Wallet</span>
          <span className="tagline">Financial Projection Engine</span>
        </div>
        <span className="badge">DATAFEST&apos;26</span>
      </header>

      <main className="main">
        <aside className="sidebar">
          {isDemo && result ? (
            <DemoSidebar onStartSimulation={() => setIsDemo(false)} />
          ) : (
            <Simulator onResult={handleResult} loading={loading} setLoading={setLoading} />
          )}
        </aside>

        <section className="content">
          {result ? (
            <Dashboard data={result} isDemo={isDemo} />
          ) : (
            <div className="empty-state">
              <Scene3D />
              <h2>Run a simulation</h2>
              <p>Configure your scenario in the panel and hit Simulate or Try Demo to see your financial trajectory.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
