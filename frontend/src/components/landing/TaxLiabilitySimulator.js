
import React, { useMemo, useState } from 'react';

export default function TaxLiabilitySimulator({
  taxRules = [],
  currency = 'PKR',
  onCalculate,
}) {
  const [income, setIncome] = useState(2500000);
  const [withholding, setWithholding] = useState(150000);

  const formatCurrency = (value) =>
    new Intl.NumberFormat('en-PK', {
      maximumFractionDigits: 0,
    }).format(value);

  const result = useMemo(() => {
    if (!taxRules.length) return null;

    let tax = 0;
    let previousLimit = 0;

    for (const slab of taxRules) {
      const upperLimit = slab.upTo ?? Infinity;
      const taxableInSlab = Math.max(
        0,
        Math.min(income, upperLimit) - previousLimit
      );

      tax += taxableInSlab * slab.rate + (slab.fixedTax || 0);

      previousLimit = upperLimit;

      if (income <= upperLimit) break;
    }

    return {
      grossTax: Math.max(0, tax),
      payable: Math.max(0, tax - withholding),
    };
  }, [income, withholding, taxRules]);

  const handleCalculate = () => {
    if (result) {
      onCalculate?.({
        income,
        withholding,
        ...result,
      });
    }
  };

  return (
    <section className="tax-simulator" id="tax-simulator">
      <div className="simulator-header">
        <span className="calculator-kicker">INTERACTIVE / 002</span>
        <h2>Tax Liability Simulator</h2>
        <p>Adjust your financial figures to explore your tax position.</p>
      </div>

      <div className="simulator-layout">
        <div className="simulator-controls">
          <div className="simulator-control">
            <div className="simulator-control-heading">
              <label>Annual Income</label>
              <strong>{currency} {formatCurrency(income)}</strong>
            </div>

            <input
              type="range"
              min="0"
              max="20000000"
              step="50000"
              value={income}
              onChange={(e) => setIncome(Number(e.target.value))}
            />
          </div>

          <div className="simulator-control">
            <div className="simulator-control-heading">
              <label>Tax Already Withheld</label>
              <strong>{currency} {formatCurrency(withholding)}</strong>
            </div>

            <input
              type="range"
              min="0"
              max="5000000"
              step="10000"
              value={withholding}
              onChange={(e) => setWithholding(Number(e.target.value))}
            />
          </div>

          <button
            type="button"
            className="calculator-submit"
            onClick={handleCalculate}
            disabled={!result}
          >
            Update Simulation ↗
          </button>
        </div>

        <div className="simulator-result">
          <span>ESTIMATED TAX POSITION</span>

          {result ? (
            <>
              <strong>
                {currency} {formatCurrency(result.payable)}
              </strong>
              <div className="simulator-stat">
                <span>Gross Tax</span>
                <b>{formatCurrency(result.grossTax)}</b>
              </div>
              <div className="simulator-stat">
                <span>Withholding Credit</span>
                <b>{formatCurrency(withholding)}</b>
              </div>
            </>
          ) : (
            <>
              <strong>--</strong>
              <p>Connect your verified fiscal-year tax rules to activate calculations.</p>
            </>
          )}

          <span className="simulator-disclaimer">
            ESTIMATES ONLY · NOT AN OFFICIAL FBR ASSESSMENT
          </span>
        </div>
      </div>
    </section>
  );
}
