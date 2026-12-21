
import React, { useState } from 'react';

export default function SovereignCalculator({
  onCalculate,
  currency = 'PKR',
}) {
  const [income, setIncome] = useState('');
  const [deductions, setDeductions] = useState('');
  const [result, setResult] = useState(null);

  const handleCalculate = (e) => {
    e.preventDefault();

    const annualIncome = Number(income);
    const totalDeductions = Number(deductions || 0);

    if (
      !Number.isFinite(annualIncome) ||
      !Number.isFinite(totalDeductions) ||
      annualIncome < 0 ||
      totalDeductions < 0 ||
      totalDeductions > annualIncome
    ) {
      setResult({ error: 'Please enter valid financial values.' });
      return;
    }

    const taxableIncome = annualIncome - totalDeductions;

    const calculation = {
      annualIncome,
      deductions: totalDeductions,
      taxableIncome,
    };

    setResult(calculation);
    onCalculate?.(calculation);
  };

  const formatCurrency = (value) =>
    new Intl.NumberFormat('en-PK', {
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <section className="sovereign-calculator" id="calculator">
      <div className="calculator-heading">
        <span className="calculator-kicker">TAXORA / CALCULATION ENGINE</span>
        <h2>Sovereign Tax Calculator</h2>
        <p>Organize your annual income and deductible amounts.</p>
      </div>

      <form className="calculator-form" onSubmit={handleCalculate}>
        <div className="calculator-field">
          <label htmlFor="annual-income">Annual Gross Income</label>
          <div className="calculator-input-wrap">
            <span>{currency}</span>
            <input
              id="annual-income"
              type="number"
              min="0"
              step="1"
              placeholder="Enter annual income"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="calculator-field">
          <label htmlFor="deductions">Eligible Deductions</label>
          <div className="calculator-input-wrap">
            <span>{currency}</span>
            <input
              id="deductions"
              type="number"
              min="0"
              step="1"
              placeholder="Enter deductions"
              value={deductions}
              onChange={(e) => setDeductions(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="calculator-submit">
          Calculate Income <span>↗</span>
        </button>
      </form>

      {result && (
        <div className={`calculator-result${result.error ? ' has-error' : ''}`}>
          {result.error ? (
            <p>{result.error}</p>
          ) : (
            <>
              <span className="calculator-result-label">
                NET INCOME AFTER DEDUCTIONS
              </span>
              <strong>
                {currency} {formatCurrency(result.taxableIncome)}
              </strong>
              <p>
                This is your income after entered deductions, not your
                calculated tax liability.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
