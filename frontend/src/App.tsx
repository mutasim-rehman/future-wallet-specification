import { useState } from 'react'
import { Simulator } from './Simulator'
import { Dashboard } from './Dashboard'
import { QuillLoading } from './QuillLoading'
import type { SimulationResponse } from './api'
import './App.css'

function App() {
  const [result, setResult] = useState<SimulationResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [isDemo, setIsDemo] = useState(false)

  const handleResult = (r: SimulationResponse, fromDemo = false) => {
    setResult(r)
    setIsDemo(fromDemo)
  }

  return (
    <div className="app">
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
          <Simulator onResult={handleResult} loading={loading} setLoading={setLoading} />
        </aside>

        <section className="content">
          {result ? (
            <Dashboard data={result} isDemo={isDemo} />
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📊</div>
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
