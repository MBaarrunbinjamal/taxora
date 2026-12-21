import React, { useEffect, useState } from 'react';

export default function EditorialHeader({
  isMenuOpen = false,
  onToggleMenu,
  onNavigateDashboard,
  engineHref = '#calculator',
}) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      id="editorial-header"
      className={`editorial-header${isScrolled ? ' is-scrolled' : ''}`}
    >
      <div className="editorial-header-left">
        <button
          id="editorial-menu-btn"
          type="button"
          className="hud-menu-btn"
          aria-label="Open Navigation Menu"
          aria-expanded={isMenuOpen}
          aria-controls="editorial-nav-overlay"
          onClick={onToggleMenu}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <line x1="3" y1="7" x2="21" y2="7" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="17" x2="21" y2="17" />
          </svg>
          <span>MENU</span>
        </button>
      </div>

      <a href="#top" className="editorial-header-center">
        <span
          className="brand-wordmark"
          style={{ fontSize: '18px', letterSpacing: '0.14em' }}
        >
          TAXORA
        </span>
        <span className="brand-sub" style={{ fontSize: '10px' }}>
          FY 2025–26 · FBR IRIS
        </span>
      </a>

      <div className="editorial-header-right">
        <a href={engineHref} className="hud-cta-pill hud-cta-secondary">
          <span>Tax Calculator</span>
        </a>
        <button
          type="button"
          className="hud-cta-pill is-solid"
          onClick={onNavigateDashboard}
        >
          <span>Launch Dashboard</span>
        </button>
      </div>
    </header>
  );
}
