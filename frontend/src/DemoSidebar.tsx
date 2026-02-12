import './Simulator.css'

interface Props {
  onStartSimulation: () => void
}

export function DemoSidebar({ onStartSimulation }: Props) {
  return (
    <section className="diary-entry demo-sidebar">
      <h2 className="entry-title">Demo run</h2>
      <p className="entry-date">
        You&apos;re viewing a sample scenario so you can explore the dashboard without entering any data.
      </p>

      <div className="demo-summary">
        <p>
          This demo assumes a starting balance of <strong>$5,000</strong>, monthly income of{' '}
          <strong>$4,000</strong>, and expenses of <strong>$2,000</strong> over a 90 day horizon.
        </p>
        <p>
          Use it to feel the flows, then switch to your own numbers when you&apos;re ready.
        </p>
      </div>

      <button type="button" className="diary-button primary demo-cta" onClick={onStartSimulation}>
        Start your own simulation
      </button>
    </section>
  )
}

