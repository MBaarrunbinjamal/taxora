
import React from 'react';

export default function HeroCalloutPointer({
  label = 'SOVEREIGN CURRENCY',
  value = 'PAKISTANI RUPEE',
  detail = 'PKR / 586',
  position = 'right',
}) {
  return (
    <div className={`hero-callout hero-callout-${position}`}>
      <div className="callout-marker">
        <span />
        <span />
      </div>

      <div className="callout-content">
        <span className="callout-label">{label}</span>
        <strong>{value}</strong>
        <span className="callout-detail">{detail}</span>
      </div>

      <svg
        className="callout-connector"
        viewBox="0 0 120 35"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M0 30 H65 L85 10 H120"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle cx="120" cy="10" r="2.5" fill="currentColor" />
      </svg>
    </div>
  );
}
    