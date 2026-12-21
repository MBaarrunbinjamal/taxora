import React, { useEffect, useState } from 'react';
import { api } from '../../services/apiClient';

const userNav = [
  ['Dashboard', '/app/dashboard', '⌂'], ['Income', '/app/income', '↗'], ['Tax calculator', '/app/tax-calculator', '％'],
  ['Withholding', '/app/withholding', '▤'], ['Expenses', '/app/expenses', '−'], ['Reports', '/app/reports', '▥'],
  ['Documents', '/app/documents', '▣'], ['Tax preparation', '/app/tax-preparation', '✓'],
  ['Notifications', '/app/notifications', '♧'], ['Settings', '/app/settings', '⚙'],
];
const adminNav = [
  ['Overview', '/admin/overview', '⌂'], ['Users', '/admin/users', '♙'], ['Roles', '/admin/roles', '▦'],
  ['Tax rules', '/admin/tax-rules', '％'], ['Content', '/admin/content', '▤'], ['Support', '/admin/support', '◷'],
  ['Announcements', '/admin/announcements', '◉'], ['Audit logs', '/admin/audit-logs', '≋'],
  ['Settings', '/admin/settings', '⚙'], ['Analytics', '/admin/analytics', '▥'],
];
const meta = {
  '/app/dashboard': ['Dashboard', 'Your financial position at a glance.'],
  '/app/income': ['Income ledger', 'Record and organize income from every source.'],
  '/app/tax-calculator': ['Tax calculator', 'Create a transparent estimate for your selected tax year.'],
  '/app/withholding': ['Withholding tracker', 'Keep a record of deductions and certificates.'],
  '/app/expenses': ['Expense manager', 'Organize business expenses and supporting records.'],
  '/app/reports': ['Reports & statements', 'Generate clear summaries of your financial records.'],
  '/app/documents': ['Document vault', 'Keep invoices, receipts and certificates organized.'],
  '/app/tax-preparation': ['Tax preparation', 'Review your records and prepare an exportable summary.'],
  '/app/notifications': ['Notifications', 'Important reminders and account updates.'],
  '/app/settings': ['Profile & settings', 'Manage your account preferences and security.'],
  '/admin/overview': ['Admin overview', 'Platform operations and system activity.'],
  '/admin/users': ['User management', 'Manage accounts and access status.'],
  '/admin/roles': ['Roles & permissions', 'Configure role-based access.'],
  '/admin/tax-rules': ['Tax rule management', 'Manage reviewed, versioned tax rule sets.'],
  '/admin/content': ['Content manager', 'Manage public guidance and knowledge base content.'],
  '/admin/support': ['Support inbox', 'Review and manage support requests.'],
  '/admin/announcements': ['Announcements', 'Compose platform-wide updates.'],
  '/admin/audit-logs': ['Audit logs', 'Review sensitive administrative activity.'],
  '/admin/settings': ['System settings', 'Configure platform preferences.'],
  '/admin/analytics': ['Admin analytics', 'Review aggregated platform activity.'],
};
const money = (value) => new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(value || 0);

function Metric({ label, value, note }) {
  return <article className="tx-metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

function DataTable({ headers, rows }) {
  return <div className="tx-table-wrap"><table className="tx-table"><thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>) : <tr><td colSpan={headers.length} className="tx-empty">No records yet. Connect your API to load live data.</td></tr>}</tbody></table></div>;
}

export default function WorkspacePage({ path, navigate }) {
  const isAdmin = path.startsWith('/admin');
  const nav = isAdmin ? adminNav : userNav;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [records, setRecords] = useState([]);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ source: '', amount: '', date: '', description: '' });
  const [busy, setBusy] = useState(false);
  const [taxIncome, setTaxIncome] = useState('');
  const [taxResult, setTaxResult] = useState(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const title = meta[path]?.[0] || 'Workspace';
  const subtitle = meta[path]?.[1] || 'Manage your TAXORA workspace.';

  useEffect(() => {
    let active = true;
    const load = async () => {
      const key = path.split('/').pop();
      const resource = key === 'dashboard' ? 'dashboard' : key;
      const supported = ['income', 'withholding', 'expenses', 'documents', 'reports', 'notifications', 'users', 'tax-rules'];
      if (!supported.includes(resource)) return;
      try {
        const data = await api.get(resource === 'reports' ? '/reports/summary' : resource === 'support' ? '/admin/support-tickets' : `${isAdmin ? '/admin' : ''}/${resource}`);
        if (active) setRecords(Array.isArray(data) ? data : data?.items || []);
      } catch (_) {
        if (active) setRecords([]);
      }
    };
    load();
    return () => { active = false; };
  }, [path, isAdmin]);

  const addRecord = async (event) => {
    event.preventDefault();
    setBusy(true); setNotice('');
    const resource = path.endsWith('/income') ? 'income' : path.endsWith('/expenses') ? 'expenses' : 'withholding';
    try {
      const saved = await api.post(`/${resource}`, { ...form, amount: Number(form.amount) });
      setRecords((old) => [saved || { ...form, id: Date.now() }, ...old]);
      setForm({ source: '', amount: '', date: '', description: '' });
      setNotice('Record saved successfully.');
    } catch (error) {
      setNotice(`API not connected yet: ${error.message}. Your form is ready for the backend.`);
    } finally { setBusy(false); }
  };

  const calculate = async (event) => {
    event.preventDefault(); setBusy(true); setTaxResult(null);
    try { setTaxResult(await api.post('/tax/calculate-demo', { annualIncome: Number(taxIncome), taxYear: 'FY2025' })); }
    catch (_) { setNotice('Tax API is not connected. The tax calculation request could not be completed.'); }
    finally { setBusy(false); }
  };

  const isRecordPage = ['/app/income', '/app/expenses', '/app/withholding'].includes(path);
  const tableRows = records.map((r) => [r.source || r.payer || r.vendor || r.name || '—', r.description || r.category || r.email || '—', r.date || r.paymentDate || r.createdAt || '—', money(r.amount || r.grossAmount)]);

  return <div className="tx-workspace">
    <aside className={`tx-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
      <button className="tx-brand" onClick={() => navigate('/')}><span className="tx-brand-mark">T</span><span>TAXORA<small>FINANCIAL WORKSPACE</small></span></button>
      <div className="tx-side-label">{isAdmin ? 'ADMIN CONSOLE' : 'YOUR WORKSPACE'}</div>
      <nav>{nav.map(([label, href, icon]) => <button key={href} className={`tx-nav-link ${path === href ? 'active' : ''}`} onClick={() => { navigate(href); setSidebarOpen(false); }}><span>{icon}</span>{label}</button>)}</nav>
      <div className="tx-sidebar-bottom"><span className="tx-avatar">{isAdmin ? 'AD' : 'U'}</span><div><b>{isAdmin ? 'Administrator' : 'Your account'}</b><small>{isAdmin ? 'Platform access' : 'Personal workspace'}</small></div></div>
    </aside>
    <div className="tx-main-area">
      <header className="tx-topbar"><button className="tx-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button><span>Workspace <i>/</i> {title}</span><div className="tx-top-actions"><span className="tx-tax-year">Tax year · FY2025</span><button className="tx-icon-btn" aria-label="Notifications" onClick={() => navigate('/app/notifications')}>♧</button><button className="tx-profile-btn" onClick={() => navigate(isAdmin ? '/admin/settings' : '/app/settings')}>U</button></div></header>
      <main className="tx-content"><div className="tx-page-heading"><div><span className="tx-kicker">{isAdmin ? 'PLATFORM MANAGEMENT' : 'FINANCIAL OVERVIEW'}</span><h1>{title}</h1><p>{subtitle}</p></div><span className="tx-live-status"><i /> API-READY INTERFACE</span></div>
        {notice && <div className="tx-notice">{notice}<button onClick={() => setNotice('')}>×</button></div>}
        {path.endsWith('/dashboard') || path.endsWith('/overview') ? <>
          <div className="tx-metrics-grid"><Metric label={isAdmin ? 'Registered users' : 'Recorded income'} value={isAdmin ? '—' : 'PKR 0'} note="Awaiting live API data"/><Metric label={isAdmin ? 'Active users' : 'Estimated tax'} value="—" note="No calculation loaded"/><Metric label={isAdmin ? 'Open tickets' : 'Withholding recorded'} value="—" note="Awaiting records"/><Metric label={isAdmin ? 'Storage usage' : 'Estimated balance'} value="—" note="Connect dashboard endpoint"/></div>
          <div className="tx-two-col"><section className="tx-panel"><div className="tx-panel-head"><div><h2>{isAdmin ? 'Platform activity' : 'Income overview'}</h2><p>Live data will appear when the API is connected.</p></div><span className="tx-pill">FY2025</span></div><div className="tx-chart-placeholder"><div className="tx-chart-bars">{[32,48,40,65,52,78,58,88,68,96,72,84].map((h,i)=><span key={i} style={{height:`${h}%`}} />)}</div><div className="tx-chart-labels"><span>Jan</span><span>Mar</span><span>May</span><span>Jul</span><span>Sep</span><span>Dec</span></div></div></section><section className="tx-panel"><div className="tx-panel-head"><div><h2>Quick actions</h2><p>Common workspace tasks</p></div></div><div className="tx-quick-actions"><button onClick={() => navigate(isAdmin ? '/admin/users' : '/app/income')}>＋ <span>{isAdmin ? 'Manage users' : 'Add income'}<small>Create or review records</small></span></button><button onClick={() => navigate(isAdmin ? '/admin/tax-rules' : '/app/tax-calculator')}>％ <span>{isAdmin ? 'Tax rules' : 'Tax estimate'}<small>Open calculation workspace</small></span></button><button onClick={() => navigate(isAdmin ? '/admin/audit-logs' : '/app/reports')}>▤ <span>{isAdmin ? 'Audit logs' : 'View reports'}<small>Review saved information</small></span></button></div></section></div>
          <section className="tx-panel"><div className="tx-panel-head"><div><h2>Recent activity</h2><p>Transactions and updates from your account.</p></div></div><DataTable headers={['Name / Source','Description','Date','Amount']} rows={[]}/></section>
        </> : null}
        {isRecordPage && <><section className="tx-panel tx-form-panel"><div className="tx-panel-head"><div><h2>Add new record</h2><p>Enter the details below. Data will be submitted to the connected API.</p></div></div><form className="tx-form-grid" onSubmit={addRecord}><label>Source / Payer / Vendor<input required value={form.source} onChange={(e)=>setForm({...form,source:e.target.value})} placeholder="e.g. Upwork, direct client"/></label><label>Amount (PKR)<input required type="number" min="0" value={form.amount} onChange={(e)=>setForm({...form,amount:e.target.value})} placeholder="0"/></label><label>Date<input required type="date" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})}/></label><label>Description<input value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} placeholder="Optional details"/></label><button className="tx-primary-btn" disabled={busy}>{busy ? 'Saving…' : 'Save record'} <span>↗</span></button></form></section><section className="tx-panel"><div className="tx-panel-head"><div><h2>{title} records</h2><p>{records.length} records currently loaded.</p></div><button className="tx-outline-btn" onClick={()=>setRecords([])}>Clear view</button></div><DataTable headers={['Source','Description','Date','Amount']} rows={tableRows}/></section></>}
        {path === '/app/tax-calculator' && <section className="tx-panel tx-calculator-panel"><div className="tx-panel-head"><div><h2>Estimate your tax</h2><p>Calculation will be returned by your versioned tax engine API.</p></div><span className="tx-pill">FY2025</span></div><form className="tx-calc-form" onSubmit={calculate}><label>Annual income (PKR)<input type="number" min="0" required value={taxIncome} onChange={(e)=>setTaxIncome(e.target.value)} placeholder="Enter annual income"/></label><button className="tx-primary-btn" disabled={busy}>{busy ? 'Calculating…' : 'Calculate estimate'} ↗</button></form>{taxResult && <pre className="tx-result">{JSON.stringify(taxResult,null,2)}</pre>}<p className="tx-disclaimer">This is an estimate based on supplied information and the connected rule set. It is not an official assessment or professional tax advice.</p></section>}
        {path === '/app/reports' && <section className="tx-panel"><div className="tx-panel-head"><div><h2>Available reports</h2><p>Report generation endpoints can be connected here.</p></div></div><div className="tx-report-list">{['Monthly income statement','Annual income summary','Withholding statement','Expense report','Tax estimate report'].map(x=><div key={x}><span>▤</span><b>{x}</b><button onClick={()=>setNotice(`Connect the report generation endpoint for: ${x}`)}>Generate ↗</button></div>)}</div></section>}
        {path === '/app/documents' && <section className="tx-panel tx-upload-panel"><div className="tx-upload-icon">▣</div><h2>Document vault</h2><p>Upload invoices, receipts, platform statements and withholding certificates.</p><label className="tx-upload-btn">Choose files<input type="file" multiple onChange={(e)=>setNotice(`${e.target.files.length} file(s) selected. Connect the private storage upload endpoint to save them.`)}/></label><small>Files should be stored privately with per-user access controls.</small><DataTable headers={['File name','Category','Uploaded','Status']} rows={records.map(r=>[r.filename,r.category,r.uploadedAt,'Stored'])}/></section>}
        {path === '/app/tax-preparation' && <section className="tx-panel"><div className="tx-panel-head"><div><h2>Preparation checklist</h2><p>Review each area before creating your preparation pack.</p></div></div><div className="tx-checklist">{['Personal information','Income records','Expense records','Withholding records','Supporting documents','Review tax estimate'].map((x,i)=><label key={x}><input type="checkbox"/> <span><b>{x}</b><small>Mark complete after reviewing your information.</small></span><em>Step 0{i+1}</em></label>)}</div><button className="tx-primary-btn" onClick={()=>setNotice('Connect POST /api/reports/preparation-pack to generate the preparation pack.')}>Generate preparation pack ↗</button><p className="tx-disclaimer">Preparation pack only. This does not submit a tax return to FBR.</p></section>}
        {path === '/app/notifications' && <section className="tx-panel"><div className="tx-panel-head"><div><h2>Recent notifications</h2><p>Account and tax-year reminders.</p></div></div><div className="tx-empty-state">No notifications available. Connect GET /api/notifications to display updates.</div></section>}
        {path.endsWith('/settings') && <section className="tx-panel"><div className="tx-panel-head"><div><h2>Account preferences</h2><p>Profile and security settings.</p></div></div><form className="tx-form-grid" onSubmit={(e)=>{e.preventDefault();setNotice('Connect PUT /api/profile to save profile settings.')}}><label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label><label>Default currency<select defaultValue="PKR"><option>PKR</option><option>USD</option><option>GBP</option><option>EUR</option></select></label><label>Default tax year<select defaultValue="FY2025"><option>FY2025</option><option>FY2026</option></select></label><button className="tx-primary-btn">Save preferences ↗</button></form></section>}
        {isAdmin && !['/admin/overview','/admin/users','/admin/tax-rules','/admin/settings'].includes(path) && <section className="tx-panel"><div className="tx-empty-state">{title} interface is ready. Connect the corresponding admin API endpoint to load and manage live records.</div></section>}
        {path === '/admin/users' && <section className="tx-panel"><div className="tx-panel-head"><div><h2>Platform users</h2><p>Account metadata only. Financial records remain restricted by permissions.</p></div><button className="tx-outline-btn" onClick={()=>setNotice('Connect GET /api/admin/users to load accounts.')}>Refresh</button></div><DataTable headers={['Name','Email','Role','Status']} rows={records.map(r=>[r.name,r.email,r.role,r.status])}/></section>}
        {path === '/admin/tax-rules' && <section className="tx-panel"><div className="tx-panel-head"><div><h2>Tax rule sets</h2><p>Versioned tax rules require authoritative sources and reviewer approval.</p></div><span className="tx-pill">Approval required</span></div><div className="tx-empty-state">Connect GET /api/admin/tax-rules and the draft, test, approve and publish endpoints.</div></section>}
        <footer className="tx-content-footer">TAXORA · Your Income. Your Taxes. Under Control.
          <span>Project contributor: Abdul Rafay · 23FA-015-AF</span>
          <span>Estimates are informational only.</span></footer>
      </main>
    </div>
  </div>;
}
