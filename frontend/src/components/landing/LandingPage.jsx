import { useState } from 'react';

import '../../App.css';
import '../../styles/tokens.css';
import '../../styles/layout.css';
import '../../styles/hero.css';
import '../../styles/calculator.css';
import '../../styles/features.css';
import '../../styles/engagement.css';
import '../../styles/landing-complete.css';

import EditorialHeader from '../../components/layout/EditorialHeader';
import EditorialNavOverlay from '../../components/layout/EditorialNavOverlay';
import Footer from '../../components/layout/Footer';

import Hero3DStage from './Hero3DStage';
import HeroTelemetryHud from './HeroTelemetryHud';
import HeroCalloutPointer from './HeroCalloutPointer';
import SovereignCalculator from './SovereignCalculator';
import TaxLiabilitySimulator from './TaxLiabilitySimulator';
import VaultShowcase from './VaultShowcase';
import TaxFeatureGrid from './TaxFeatureGrid';
import ComplianceTimeline from './ComplianceTimeline';
import TaxInsightsPanel from './TaxInsightsPanel';
import TaxResourceSection from './TaxResourceSection';
import TaxFAQSection from './TaxFAQSection';
import FinalCTASection from './FinalCTASection';

export default function LandingPage({ navigate }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFeatureSelect = (feature) => {
    const destinations = {
      'Tax Planning': 'calculator',
      'Tax Calculation': 'calculator',
      'Digital Records': 'vault',
      'Compliance Support': 'segments',
    };
    scrollTo(destinations[feature.title] || 'features');
  };

  return (
    <div className="taxora-site">
      <EditorialHeader
        isMenuOpen={isMenuOpen}
        onToggleMenu={() => setIsMenuOpen((open) => !open)}
        onNavigateDashboard={() => navigate('/app/dashboard')}
        engineHref="#calculator"
      />

      <EditorialNavOverlay
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onNavigatePortal={() => navigate('/app/dashboard')}
      />

      <main id="top">
        <section className="taxora-hero" aria-label="TAXORA introduction">
          <Hero3DStage>
            <div className="hero-editorial-grid" aria-hidden="true" />
            <div className="hero-topline">
              <span>PAKISTAN'S FINANCIAL ORGANIZATION PLATFORM</span>
              <span><i /> BUILT FOR INDEPENDENT EARNERS</span>
            </div>

            <div className="hero-copy">
              <span className="hero-eyebrow"><b /> YOUR FINANCIAL CONTROL CENTER</span>
              <h1>Take control of<br />your taxes. <em>Focus on</em><br /><em>your growth.</em></h1>
              <p>Bring your income, withholding records and tax preparation into one clear, organized workspace.</p>
              <div className="hero-actions">
                <button type="button" className="hero-primary-btn" onClick={() => navigate('/signup')}>GET STARTED <span>↗</span></button>
                <button type="button" className="hero-text-btn" onClick={() => scrollTo('features')}>EXPLORE TAXORA <span>↓</span></button>
              </div>
              <div className="hero-proofline">
                <span><b>01</b> TRACK INCOME</span>
                <span><b>02</b> REVIEW TAX</span>
                <span><b>03</b> PREPARE RECORDS</span>
              </div>
            </div>

            <HeroTelemetryHud />
            <HeroCalloutPointer
              label="CURRENCY / JURISDICTION"
              value="PAKISTANI RUPEE"
              detail="PKR · PAKISTAN"
              position="right"
            />
            <div className="hero-bottom-meta">
              <span>YOUR INCOME. YOUR TAXES. UNDER CONTROL.</span>
              <span>SCROLL TO EXPLORE <b>↓</b></span>
            </div>
          </Hero3DStage>
        </section>

        <div className="landing-trust-strip">
          <span>ONE WORKSPACE</span><i />
          <span>INCOME TRACKING</span><i />
          <span>WITHHOLDING RECORDS</span><i />
          <span>TAX PREPARATION</span>
        </div>

        <TaxFeatureGrid onFeatureSelect={handleFeatureSelect} />

        <section className="landing-calculator-wrap" id="calculator-section">
          <SovereignCalculator />
        </section>

        <TaxLiabilitySimulator taxRules={[]} />
        <ComplianceTimeline />
        <TaxInsightsPanel onExplore={() => navigate('/app/dashboard')} />
        <VaultShowcase onOpenVault={() => navigate('/app/documents')} />
        <TaxResourceSection onResourceSelect={(resource) => scrollTo('faq')} />
        <TaxFAQSection />
        <FinalCTASection
          onGetStarted={() => navigate('/signup')}
          onExplore={() => scrollTo('features')}
        />
      </main>

      <Footer
        onNavigateDashboard={() => navigate('/app/dashboard')}
        onNavigatePage={navigate}
      />
    </div>
  );
}


