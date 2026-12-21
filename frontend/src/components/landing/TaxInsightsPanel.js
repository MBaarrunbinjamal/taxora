
import '../../styles/features.css';

function TaxInsightsPanel({
  title = 'Your financial overview',
  subtitle = 'A clearer view of your tax information.',
  metrics = [
    { label: 'INCOME', value: '—', detail: 'Annual gross income' },
    { label: 'DEDUCTIONS', value: '—', detail: 'Recorded deductions' },
    { label: 'TAX POSITION', value: '—', detail: 'Awaiting calculation' }
  ],
  onExplore
}) {
  return (
    <section className="tax-insights-section" id="intelligence">
      <div className="tax-insights-inner">
        <div className="tax-insights-heading">
          <div>
            <span className="tax-section-label">03 / FINANCIAL INTELLIGENCE</span>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          <span className="tax-insights-indicator">
            <span />
            OVERVIEW PANEL
          </span>
        </div>

        <div className="tax-insights-dashboard">
          <div className="tax-insights-topbar">
            <span>TAXORA / FINANCIAL DATA</span>
            <span>PERSONAL OVERVIEW</span>
          </div>

          <div className="tax-insights-metrics">
            {metrics.map((metric, index) => (
              <div className="tax-insight-card" key={metric.label}>
                <span className="tax-insight-index">
                  0{index + 1} / {metric.label}
                </span>
                <strong>{metric.value}</strong>
                <p>{metric.detail}</p>
              </div>
            ))}
          </div>

          <div className="tax-insights-bottom">
            <div>
              <span className="tax-insights-bottom-label">TAXORA STATUS</span>
              <p>Your financial overview is ready to be populated.</p>
            </div>

            <button type="button" onClick={onExplore}>
              EXPLORE DASHBOARD <span>↗</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TaxInsightsPanel;
