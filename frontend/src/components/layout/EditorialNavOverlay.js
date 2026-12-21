import React, { useEffect } from 'react';

const NAV_ITEMS = [
  { num: '01', label: '3D Sovereign Studio', href: '#top' },
  { num: '02', label: 'PKR Calculator & Slabs', href: '#calculator' },
  { num: '03', label: 'WHT Credit Recovery', href: '#intelligence' },
  { num: '04', label: 'Wealth & FBR Compliance', href: '#segments' },
  { num: '05', label: 'Authenticated Client Portal →', href: '/app/dashboard', isPortal: true },
];

/**
 * Component 2/12 — Fullscreen Dark-Glass Editorial Navigation Overlay
 */
export default function EditorialNavOverlay({
  isOpen = false,
  onClose,
  onNavigatePortal,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleLinkClick = (e, item) => {
    if (item.isPortal && onNavigatePortal) {
      e.preventDefault();
      onNavigatePortal(item.href);
    }
    onClose?.();
  };

  return (
    <div
      id="editorial-nav-overlay"
      className={`editorial-nav-overlay${isOpen ? ' is-open' : ''}`}
      aria-hidden={!isOpen}
      role="dialog"
      aria-label="Site Navigation"
    >
      <div className="overlay-topbar">
        <span className="t-mono-sm kicker-gold">TAXORA · SOVEREIGN NAVIGATION</span>
        <button
          id="editorial-menu-close"
          type="button"
          className="hud-menu-btn"
          aria-label="Close Navigation Menu"
          onClick={onClose}
        >
          <span>CLOSE ✕</span>
        </button>
      </div>

      <div className="overlay-links-grid">
        <nav className="overlay-nav-list" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.num}
              href={item.href}
              className="overlay-nav-item"
              onClick={(e) => handleLinkClick(e, item)}
            >
              <span className="overlay-nav-num">{item.num}</span>
              <span className="overlay-nav-title">{item.label}</span>
            </a>
          ))}
        </nav>

        <div className="overlay-meta-card">
          <span className="t-label-sm kicker-gold">ACTIVE FISCAL PROTOCOL</span>
          <p className="t-title-lg" style={{ color: 'var(--warm-cream)' }}>
            Finance Act 2025–26
          </p>
          <p className="t-body-sm text-navy-muted">
            Structured income ledger, withholding deduction tracking, and
            transparent Pakistani tax estimates for freelancers, gig workers,
            and executives.
          </p>
          <div
            style={{
              borderTop: '1px solid var(--navy-border)',
              paddingTop: '12px',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span className="t-mono-sm text-navy-muted">RULE ENGINE</span>
            <span className="t-mono-sm text-teal tabular-nums">FY 2025–26 DRAFT</span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <span className="t-mono-sm text-navy-muted">
          KARACHI · LAHORE · ISLAMABAD
        </span>
        <span className="t-mono-sm text-teal">
          ESTIMATE PREPARATION · NON-FILING PORTAL
        </span>
      </div>
    </div>
  );
}
