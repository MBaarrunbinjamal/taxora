import { useCallback, useState } from 'react';
import { api } from '../services/apiClient';
export function useCalculatorSync(initialValues = {}) {
  const [values, setValues] = useState(initialValues);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const updateValue = useCallback((key, value) => setValues(current => ({ ...current, [key]: value })), []);
  const calculate = useCallback(async (payload = values) => {
    setLoading(true); setError('');
    try { const data = await api.post('/tax/calculate-demo', payload); setResult(data); return data; }
    catch (err) { setError(err.message || 'Unable to calculate estimate'); throw err; }
    finally { setLoading(false); }
  }, [values]);
  return { values, setValues, updateValue, result, loading, error, calculate };
}
