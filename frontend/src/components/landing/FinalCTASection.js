
import '../../styles/engagement.css';

function FinalCTASection({
  title = 'Take control of your financial picture.',
  description = 'Bring your financial information together and approach tax preparation with greater confidence.',
  onGetStarted,
  onExplore
}) {
  return (
    <section className="final-cta-section" id="get-started">
      <div className="final-cta-decoration">
        <span>TAXORA / FINANCIAL CLARITY</span>
        <span>FY 2025–26</span>
      </div>

      <div className="final-cta-content">
        <span className="tax-section-label">06 / YOUR NEXT MOVE</span>
        <h2>{title}</h2>
        <p>{description}</p>

        <div className="final-cta-actions">
          <button type="button" className="final-cta-primary" onClick={onGetStarted}>
            GET STARTED <span>↗</span>
          </button>

          <button type="button" className="final-cta-secondary" onClick={onExplore}>
            EXPLORE TAXORA
          </button>
        </div>
      </div>

      <div className="final-cta-bottom">
        <span>YOUR INCOME. YOUR TAXES. UNDER CONTROL.</span>
        <span>PAKISTAN / PKR</span>
      </div>
    </section>
  );
}

export default FinalCTASection;
