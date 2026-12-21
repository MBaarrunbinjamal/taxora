const roundMoney = value => Math.round((value + Number.EPSILON) * 100) / 100;
export function calculateProgressiveTax({ taxableIncome, brackets, fixedTax = 0 }) {
  const income = Number(taxableIncome);
  if (!Number.isFinite(income) || income < 0) throw new Error('Enter a valid non-negative taxable income.');
  if (!Array.isArray(brackets) || !brackets.length) throw new Error('An approved tax bracket schedule is required.');
  const sorted = [...brackets].sort((a, b) => Number(a.lower) - Number(b.lower));
  let tax = 0, previousUpper = 0;
  const breakdown = sorted.map(bracket => {
    const lower = Number(bracket.lower), upper = bracket.upper == null ? Infinity : Number(bracket.upper);
    const rate = Number(bracket.rate);
    if (!Number.isFinite(lower) || lower < 0 || upper <= lower || !Number.isFinite(rate) || rate < 0 || lower < previousUpper)
      throw new Error('Invalid or overlapping tax brackets.');
    previousUpper = upper;
    const taxableInBand = Math.max(0, Math.min(income, upper) - lower);
    const bandTax = taxableInBand * rate; tax += bandTax;
    return { lower, upper: Number.isFinite(upper) ? upper : null, rate,
      taxableInBand: roundMoney(taxableInBand), tax: roundMoney(bandTax) };
  });
  const fixed = Number(fixedTax) || 0;
  return { taxableIncome: roundMoney(income), fixedTax: roundMoney(fixed),
    variableTax: roundMoney(tax), totalTax: roundMoney(tax + fixed), breakdown };
}
export function estimateTax({ taxableIncome, ruleSet }) {
  if (!ruleSet || ruleSet.status !== 'approved') throw new Error('Tax estimate unavailable: tax rules are not approved.');
  if (!ruleSet.individual?.brackets?.length) throw new Error('Approved individual tax brackets are missing.');
  return { taxYear: ruleSet.taxYear, ruleVersion: ruleSet.version,
    ...calculateProgressiveTax({ taxableIncome, brackets: ruleSet.individual.brackets, fixedTax: ruleSet.individual.fixedTax || 0 }),
    disclaimer: 'Estimate only; not an official assessment or professional tax advice.' };
}
