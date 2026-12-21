import React from 'react';

/**
 * Component 3/12 — Deep-Blue Footer with Governance & Estimate Disclaimer
 * Includes the compliance disclaimer specified in Section 13 of the TAXORA Blueprint.
 */
export default function Footer({ onNavigateDashboard, onNavigatePage }) {
  return (
    <footer className="site-footer">
      <div className="taxora-container">
        <div className="footer-inner">
          <div>
            <span className="brand-wordmark">TAXORA</span>
            <p className="t-body-sm text-navy-muted" style={{ marginTop: '4px' }}>
              Your Income. Your Taxes. Under Control. · Karachi · Lahore · Islamabad
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <a
              href="/features"
              className="t-body-sm text-navy-muted"
              onClick={(e) => {
                if (onNavigatePage) {
                  e.preventDefault();
                  onNavigatePage('/features');
                }
              }}
            >
              Features
            </a>
            <a
              href="/faq"
              className="t-body-sm text-navy-muted"
              onClick={(e) => {
                if (onNavigatePage) {
                  e.preventDefault();
                  onNavigatePage('/faq');
                }
              }}
            >
              FAQ
            </a>
            <a
              href="/legal/privacy"
              className="t-body-sm text-navy-muted"
              onClick={(e) => {
                if (onNavigatePage) {
                  e.preventDefault();
                  onNavigatePage('/legal/privacy');
                }
              }}
            >
              Privacy &amp; Terms
            </a>
            <button
              type="button"
              className="footer-link"
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
              onClick={onNavigateDashboard}
            >
              Open Authenticated Dashboard &rarr;
            </button>
          </div>
        </div>

        <p
          className="t-body-sm text-navy-muted"
          style={{ marginTop: '16px', fontSize: '12px', lineHeight: '18px' }}
        >
          Project contributor: <strong>Abdul Rafay</strong> · Student ID: <strong>23FA-015-AF</strong>
        </p>

        <p
          className="t-body-sm text-navy-muted"
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--navy-border)',
            fontSize: '12px',
            lineHeight: '18px',
          }}
        >
          Disclaimer: Tax figures shown are estimates based on user-entered information and the
          selected TAXORA rule set. TAXORA organizes preparation packs and records; it is not an
          official FBR assessment or professional tax advice.
        </p>
      </div>
    </footer>
  );
}
