import React, { createContext, useContext, useMemo, useState } from 'react';
const TaxYearContext = createContext(null);
export function TaxYearProvider({ children }) {
  const [taxYear, setTaxYear] = useState(process.env.REACT_APP_DEFAULT_TAX_YEAR || '2025-26');
  const value = useMemo(() => ({ taxYear, setTaxYear }), [taxYear]);
  return <TaxYearContext.Provider value={value}>{children}</TaxYearContext.Provider>;
}
export function useTaxYear() {
  const value = useContext(TaxYearContext);
  if (!value) throw new Error('useTaxYear must be used inside TaxYearProvider');
  return value;
}
