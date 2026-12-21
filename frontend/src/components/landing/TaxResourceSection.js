
import '../../styles/engagement.css';

const defaultResources = [
  {
    number: '01',
    category: 'TAX FUNDAMENTALS',
    title: 'Understanding Taxable Income',
    description: 'Learn how income, deductions and taxable income fit together.',
    readTime: '5 MIN READ'
  },
  {
    number: '02',
    category: 'DOCUMENTATION',
    title: 'Organizing Financial Records',
    description: 'Understand which financial records to organize before filing.',
    readTime: '4 MIN READ'
  },
  {
    number: '03',
    category: 'COMPLIANCE',
    title: 'Understanding Tax Filing',
    description: 'Explore the general stages involved in preparing a tax return.',
    readTime: '6 MIN READ'
  }
];

function TaxResourceSection({ resources = defaultResources, onResourceSelect }) {
  return (
    <section className="tax-resource-section" id="resources">
      <div className="engagement-container">
        <div className="engagement-heading">
          <span className="tax-section-label">04 / KNOWLEDGE CENTER</span>
          <h2>
            Understand more.
            <br />
            <span>Stay informed.</span>
          </h2>
          <p>Explore practical resources to make financial decisions with greater clarity.</p>
        </div>

        <div className="tax-resource-grid">
          {resources.map((resource) => (
            <article className="tax-resource-card" key={resource.number}>
              <div className="tax-resource-top">
                <span>{resource.number} / RESOURCE</span>
                <span>↗</span>
              </div>

              <span className="tax-resource-category">{resource.category}</span>
              <h3>{resource.title}</h3>
              <p>{resource.description}</p>

              <div className="tax-resource-bottom">
                <span>{resource.readTime}</span>
                <button
                  type="button"
                  onClick={() => onResourceSelect?.(resource)}
                >
                  EXPLORE <span>↗</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TaxResourceSection;
