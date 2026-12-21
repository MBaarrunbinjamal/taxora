import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { Card, DataTable, DisclaimerBanner, EmptyState, Field, PageHeader, Button } from '../ui';

export default function CurrencyModule() {
  const [currencies, setCurrencies] = useState([]);
  const [history, setHistory] = useState([]);
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('PKR');
  const [amount, setAmount] = useState('1');
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [currencyResponse, historyResponse] = await Promise.all([
        api.get('/currency/list'),
        api.get('/currency-conversions')
      ]);
      const currencyRows = currencyResponse?.data || [];
      setCurrencies(Array.isArray(currencyRows) ? currencyRows : []);
      setHistory(Array.isArray(historyResponse?.data) ? historyResponse.data : []);
      const activeCurrencies = currencyRows.filter(item => item.active);
      if (activeCurrencies.length) {
        setFrom(current => activeCurrencies.some(item => item.code === current) ? current : activeCurrencies[0].code);
        setTo(current => activeCurrencies.some(item => item.code === current) ? current : (activeCurrencies.some(item => item.code === 'PKR') ? 'PKR' : activeCurrencies[0].code));
      }
    } catch (error) {
      setMessage(error.message || 'Could not load currency information.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const convert = async event => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setQuote(null);
    try {
      const response = await api.get(`/currency/rate?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=${encodeURIComponent(amount)}`);
      setQuote(response?.data || null);
    } catch (error) {
      setMessage(error.message || 'Currency conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  const saveConversion = async () => {
    if (!quote) return;
    setBusy(true);
    try {
      await api.post('/currency-conversions', {
        fromCurrency: quote.from,
        toCurrency: quote.to,
        amount: quote.amount,
        exchangeRate: quote.rate,
        conversionDate: new Date().toISOString().slice(0, 10)
      });
      setMessage('Conversion saved to your history.');
      const response = await api.get('/currency-conversions');
      setHistory(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      setMessage(error.message || 'Could not save conversion.');
    } finally {
      setBusy(false);
    }
  };

  const currencyOptions = currencies.filter(item => item.active).map(item => <option key={item.code} value={item.code}>{item.code} — {item.name}</option>);

  return (
    <div className="tx-module">
      <PageHeader eyebrow="CURRENCY TOOLS" title="Currency converter" description="Convert using the latest manually maintained TAXORA reference rates." action={<Button variant="secondary" onClick={load} disabled={busy}>Refresh rates</Button>} />
      <Card title="Convert an amount" description="Rates are maintained by TAXORA administrators and use PKR as the base currency.">
        <form className="tx-module-form" onSubmit={convert}>
          <Field label="Amount"><input type="number" min="0" step="any" required value={amount} onChange={event => setAmount(event.target.value)} /></Field>
          <Field label="From"><select value={from} onChange={event => setFrom(event.target.value)}>{currencyOptions}</select></Field>
          <Field label="To"><select value={to} onChange={event => setTo(event.target.value)}>{currencyOptions}</select></Field>
          <Button disabled={busy || !currencies.length}>{busy ? 'Please wait…' : 'Convert'}</Button>
        </form>
        {quote && <div className="tx-module-message" role="status"><strong>{Number(quote.amount).toLocaleString()} {quote.from} = {Number(quote.convertedAmount).toLocaleString(undefined, { maximumFractionDigits: 6 })} {quote.to}</strong><br />Rate: {Number(quote.rate).toPrecision(8)}<br /><small>{quote.source}</small><br /><Button onClick={saveConversion} disabled={busy}>Save conversion</Button></div>}
        {message && <p className="tx-module-message" role="status">{message}</p>}
      </Card>
      <Card title="Available currencies" description="Currencies without an active manual rate cannot be converted.">
        {currencies.length ? <DataTable columns={[{ key: 'code', label: 'Code' }, { key: 'name', label: 'Currency' }, { key: 'rateToPKR', label: '1 unit in PKR' }, { key: 'active', label: 'Status' }]} rows={currencies.map(item => ({ ...item, rateToPKR: item.rateToPKR ?? 'Rate not set', active: item.active ? 'Active' : 'Inactive' }))} /> : <EmptyState title="No rates available" description={busy ? 'Loading rates…' : 'Ask an administrator to add currency rates.'} />}
      </Card>
      <Card title="Your conversion history" description="Your saved conversion records.">
        {history.length ? <DataTable columns={[{ key: 'conversionDate', label: 'Date' }, { key: 'fromCurrency', label: 'From' }, { key: 'toCurrency', label: 'To' }, { key: 'amount', label: 'Amount' }, { key: 'convertedAmount', label: 'Converted' }, { key: 'exchangeRate', label: 'Rate' }]} rows={history.map(item => ({ ...item, conversionDate: item.conversionDate ? new Date(item.conversionDate).toLocaleDateString() : '—' }))} /> : <EmptyState title="No saved conversions" description="Convert an amount and save it to build your history." />}
      </Card>
      <DisclaimerBanner>Rates are manually maintained and indicative only. They are not live bank, remittance, card-settlement or official tax rates. Historical rates are not currently stored.</DisclaimerBanner>
    </div>
  );
}
