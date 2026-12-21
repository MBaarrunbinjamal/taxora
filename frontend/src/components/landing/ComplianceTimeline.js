
import '../../styles/features.css';

const defaultSteps = [
  {
    number: '01',
    title: 'Collect Information',
    description: 'Gather your income details, expenses and relevant financial records.',
    status: 'PREPARATION'
  },
  {
    number: '02',
    title: 'Review Your Details',
    description: 'Check your information and identify missing or incorrect entries.',
    status: 'VERIFICATION'
  },
  {
    number: '03',
    title: 'Calculate Your Tax',
    description: 'Review your taxable income and applicable tax calculations.',
    status: 'CALCULATION'
  },
  {
    number: '04',
    title: 'Prepare Your Filing',
    description: 'Organize the information required for your tax filing.',
    status: 'SUBMISSION READY'
  }
];

function ComplianceTimeline({ steps = defaultSteps }) {
  return (
    <section className="compliance-section" id="segments">
      <div className="compliance-inner">
        <div className="compliance-intro">
          <span className="tax-section-label">02 / YOUR JOURNEY</span>
          <h2>
            From confusion
            <br />
            <span>to compliance.</span>
          </h2>
          <p>
            A structured approach to managing your tax responsibilities,
            one step at a time.
          </p>
        </div>

        <div className="compliance-timeline">
          {steps.map((step, index) => (
            <div className="compliance-step" key={step.number}>
              <div className="compliance-step-marker">
                <span>{step.number}</span>
                {index !== steps.length - 1 && (
                  <div className="compliance-connector" />
                )}
              </div>

              <div className="compliance-step-content">
                <span className="compliance-step-status">{step.status}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>

              <span className="compliance-step-index">
                STEP {step.number}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ComplianceTimeline;
