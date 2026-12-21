
import '../../styles/features.css';

const features = [
  {
    number: '01',
    title: 'Tax Planning',
    description: 'Organize your financial information and prepare for your tax responsibilities.',
    tag: 'PLAN'
  },
  {
    number: '02',
    title: 'Tax Calculation',
    description: 'Explore your income, deductions and estimated tax position.',
    tag: 'CALCULATE'
  },
  {
    number: '03',
    title: 'Digital Records',
    description: 'Keep your important financial documents organized in one place.',
    tag: 'ORGANIZE'
  },
  {
    number: '04',
    title: 'Compliance Support',
    description: 'Understand filing requirements and keep track of important tasks.',
    tag: 'COMPLY'
  }
];

function TaxFeatureGrid({ items = features, onFeatureSelect }) {
  return (
    <section className="tax-feature-section" id="features">
      <div className="tax-feature-inner">
        <div className="tax-feature-heading">
          <span className="tax-section-label">01 / THE TAXORA SYSTEM</span>
          <h2>
            Financial clarity.
            <br />
            <span>Without complexity.</span>
          </h2>
          <p>
            Everything you need to understand, organize and manage
            your tax journey.
          </p>
        </div>

        <div className="tax-feature-grid">
          {items.map((feature) => (
            <button
              className="tax-feature-card"
              key={feature.number}
              type="button"
              onClick={() => onFeatureSelect?.(feature)}
            >
              <div className="tax-feature-card-top">
                <span>{feature.number}</span>
                <span className="tax-feature-arrow">↗</span>
              </div>

              <div className="tax-feature-card-content">
                <span className="tax-feature-tag">{feature.tag}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>

              <div className="tax-feature-line" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TaxFeatureGrid;
    