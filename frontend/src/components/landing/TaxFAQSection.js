
import { useState } from 'react';
import '../../styles/engagement.css';

const defaultQuestions = [
  {
    question: 'What is TAXORA?',
    answer: 'TAXORA is a financial organization and tax preparation platform designed to help users understand, organize and manage their tax-related information.'
  },
  {
    question: 'Does TAXORA automatically file my tax return?',
    answer: 'The current platform focuses on organizing information and preparing estimates. It does not itself submit an official tax return to FBR.'
  },
  {
    question: 'Are the tax calculations official FBR assessments?',
    answer: 'No. Calculations are estimates based on the information entered and the selected tax rules. They are not official FBR assessments.'
  },
  {
    question: 'Can I track my deductions and financial records?',
    answer: 'TAXORA is designed to help organize income, deductions and related financial records in one place.'
  },
  {
    question: 'Is my financial information secure?',
    answer: 'Security depends on the platform implementation, hosting configuration and data protection measures. Do not enter sensitive financial information until those safeguards have been verified.'
  }
];

function TaxFAQSection({ questions = defaultQuestions }) {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section className="tax-faq-section" id="faq">
      <div className="engagement-container tax-faq-layout">
        <div className="engagement-heading tax-faq-heading">
          <span className="tax-section-label">05 / FREQUENTLY ASKED</span>
          <h2>
            Questions?
            <br />
            <span>Answered.</span>
          </h2>
          <p>Some clarity before you begin your TAXORA journey.</p>
        </div>

        <div className="tax-faq-list">
          {questions.map((item, index) => {
            const isActive = activeIndex === index;

            return (
              <div className={`tax-faq-item${isActive ? ' active' : ''}`} key={item.question}>
                <button
                  type="button"
                  className="tax-faq-question"
                  aria-expanded={isActive}
                  onClick={() => setActiveIndex(isActive ? -1 : index)}
                >
                  <span className="tax-faq-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{item.question}</span>
                  <span className="tax-faq-icon">{isActive ? '−' : '+'}</span>
                </button>

                {isActive && (
                  <div className="tax-faq-answer">
                    <p>{item.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default TaxFAQSection;
