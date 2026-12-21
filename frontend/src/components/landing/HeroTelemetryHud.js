import React from 'react';

export default function HeroTelemetryHud({
  fiscalYear = '2025–26',
  engineStatus = 'READY',
  taxMode = 'ESTIMATION',
}) {
  return (
    <aside className="hero-telemetry-hud" aria-label="TAXORA platform information">
      <div className="telemetry-top">
        <div>
          <span className="telemetry-label">PLATFORM / 001</span>
          <h3>FINANCIAL WORKSPACE</h3>
        </div>
        <span className="telemetry-status"><span className="telemetry-status-dot" />{engineStatus}</span>
      </div>
      <div className="telemetry-divider" />
      <div className="telemetry-data-grid">
        <div className="telemetry-data"><span>FISCAL YEAR</span><strong>{fiscalYear}</strong></div>
        <div className="telemetry-data"><span>JURISDICTION</span><strong>PAKISTAN</strong></div>
        <div className="telemetry-data"><span>WORKFLOW</span><strong>{taxMode}</strong></div>
        <div className="telemetry-data"><span>CURRENCY</span><strong>PKR</strong></div>
      </div>
      <div className="telemetry-divider" />
      <div className="telemetry-bottom"><span>INCOME · RECORDS · PREPARATION</span><span className="telemetry-coordinate">TAXORA / 01</span></div>
    </aside>
  );
}
