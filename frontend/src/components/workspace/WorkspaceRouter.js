import React, { useEffect, useState } from 'react';
import ResourceModule from './ResourceModule';
import CurrencyModule from './CurrencyModule';
import { api } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';

import {
  Card,
  StatCard,
  EmptyState,
  DataTable,
  PageHeader,
  Button,
  DisclaimerBanner,
  Field
} from '../ui';

import './workspace.css';
import '../../styles/workspace-modules.css';

const userNav = [
  ['Overview', '/app/dashboard', '◫'],
  ['Income', '/app/income', '↗'],
  ['Tax calculator', '/app/tax-calculator', '％'],
  ['Withholding', '/app/withholding', '⌁'],
  ['Expenses', '/app/expenses', '−'],
  ['Reports', '/app/reports', '▤'],
  ['Currency', '/app/currency', '⇄'],
  ['Documents', '/app/documents', '▣'],
  ['Tax preparation', '/app/tax-preparation', '✓'],
  ['Notifications', '/app/notifications', '♧'],
  ['Support', '/app/support', '?'],
  ['Settings', '/app/settings', '⚙']
];

const adminNav = [
  ['Overview', '/admin/overview', '◫'],
  ['Users', '/admin/users', '♙'],
  ['Roles', '/admin/roles', '⌘'],
  ['Tax rules', '/admin/tax-rules', '％'],
  ['Content', '/admin/content', '▤'],
  ['Support', '/admin/support', '?'],
  ['Announcements', '/admin/announcements', '◇'],
  ['Audit logs', '/admin/audit-logs', '≡'],
  ['Settings', '/admin/settings', '⚙'],
  ['Analytics', '/admin/analytics', '⌁'],
  ['Currency rates', '/admin/currency-rates', '⇄'],
  ['Privacy requests', '/admin/privacy-requests', '⌑']
];

const titles = {
  '/app/dashboard': 'Your financial overview',
  '/admin/overview': 'Platform overview',
  '/app/tax-calculator': 'Tax estimate',
  '/app/tax-preparation': 'Tax preparation',
  '/app/settings': 'Profile & settings',
  '/admin/settings': 'System settings',
  '/app/currency': 'Currency converter',
  '/admin/currency-rates': 'Manual currency rates',
  '/admin/privacy-requests': 'Privacy requests'
};

function Dashboard({ admin }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api
      .get(admin ? '/admin/overview' : '/dashboard')
      .then(result => {
        if (active) setData(result?.data ?? result);
      })
      .catch(() => {
        if (active) {
          setError(
            'Connect the dashboard endpoint to display live platform information.'
          );
        }
      });

    return () => {
      active = false;
    };
  }, [admin]);

  const values = data || {};

  return (
    <>
      <PageHeader
        eyebrow={admin ? 'PLATFORM CONTROL' : 'FINANCIAL WORKSPACE'}
        title={admin ? 'Platform overview' : 'Your financial overview'}
        description={
          admin
            ? 'Monitor platform operations and administrative activity.'
            : 'A clear view of your income, estimated tax and financial records.'
        }
      />

      <div className="tx-module-stats">
        <StatCard
          label={admin ? 'Registered users' : 'Total income'}
          value={
            admin
              ? values.registeredUsers ?? '—'
              : values.totalIncome != null
                ? `PKR ${Number(values.totalIncome).toLocaleString()}`
                : '—'
          }
          detail="Live API value"
        />

        <StatCard
          label={admin ? 'Income records' : 'Estimated tax'}
          value={
            admin
              ? values.incomeRecords ?? '—'
              : values.estimatedTax != null
                ? `PKR ${Number(values.estimatedTax).toLocaleString()}`
                : '—'
          }
          detail="No client-side estimate assumed"
        />

        <StatCard
          label={admin ? 'Open support tickets' : 'Withholding recorded'}
          value={
            admin
              ? values.openTickets ?? '—'
              : values.totalWithholding != null
                ? `PKR ${Number(values.totalWithholding).toLocaleString()}`
                : '—'
          }
          detail="From connected records"
        />

        <StatCard
          label={admin ? 'System status' : 'Estimated balance'}
          value={
            admin
              ? values.demoMode ? 'Demo mode' : '—'
              : values.estimatedBalance != null
                ? `PKR ${Number(values.estimatedBalance).toLocaleString()}`
                : '—'
          }
          detail="Server-returned information"
        />
      </div>

      {error && <div className="tx-module-message">{error}</div>}

      <Card
        title={admin ? 'Recent platform activity' : 'Recent financial activity'}
        description="Activity appears here when returned by the API."
      >
        {Array.isArray(values.recentTransactions) && values.recentTransactions.length > 0 ? (
          <DataTable
            columns={[{ key: 'source', label: 'Source' }, { key: 'date', label: 'Date' }, { key: 'amount', label: 'Amount (PKR)' }]}
            rows={values.recentTransactions}
          />
        ) : (
          <EmptyState title="No activity available" description="There are no server records to display yet." />
        )}
      </Card>

      {!admin && (
        <DisclaimerBanner>
          Tax estimates are informational only. TAXORA does not submit tax
          returns to FBR.
        </DisclaimerBanner>
      )}
    </>
  );
}

function Calculator() {
  const [income, setIncome] = useState('');
  const [year, setYear] = useState('FY2025-26');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async event => {
    event.preventDefault();

    setBusy(true);
    setError('');
    setResult(null);

    try {
      const response = await api.post('/tax/calculate-demo', {
        annualIncome: Number(income),
        taxYear: year
      });

      setResult(response?.data ?? response);
    } catch {
      setError(
        'The tax estimate API is not connected. No tax amount has been fabricated.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Tax estimate"
        description="Request an estimate from a reviewed, versioned tax-rule service."
      />

      <Card
        title="Estimate inputs"
        description="Enter annual income and the applicable tax year."
      >
        <form className="tx-module-form" onSubmit={submit}>
          <Field label="Annual income (PKR)">
            <input
              type="number"
              min="0"
              required
              value={income}
              onChange={event => setIncome(event.target.value)}
              placeholder="Enter gross annual income"
            />
          </Field>

          <Field label="Tax year">
            <select value={year} onChange={event => setYear(event.target.value)}>
              <option>FY2025-26</option>
              <option>FY2026-27</option>
            </select>
          </Field>

          <Button disabled={busy}>
            {busy ? 'Calculating…' : 'Request estimate'}
          </Button>
        </form>
      </Card>

      {error && <div className="tx-module-message">{error}</div>}

      {result && (
        <Card
          title="Calculation response"
          description="Breakdown and assumptions returned by the tax service."
        >
          <pre className="tx-json-result">
            {JSON.stringify(result, null, 2)}
          </pre>
        </Card>
      )}

      <DisclaimerBanner>
        Estimates depend on the accuracy of your information and the applicable
        reviewed tax-rule version. They are not official assessments or
        professional tax advice.
      </DisclaimerBanner>
    </>
  );
}

function Preparation() {
  const steps = [
    'Confirm personal and tax-year details',
    'Review all income sources',
    'Review withholding deductions',
    'Organize eligible expense records',
    'Attach supporting documents',
    'Review the estimate and assumptions'
  ];

  const [done, setDone] = useState([]);
  const [pack, setPack] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const generatePack = async () => {
    setBusy(true);
    setMessage('');
    try {
      const response = await api.post('/tax-preparation/pack', { taxYear: 'FY2025-26' });
      setPack(response?.data ?? response);
      setMessage('Preparation pack generated and saved.');
    } catch (error) {
      setMessage(error.message || 'Could not generate preparation pack.');
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader
        title="Tax preparation"
        description="Organize your records before discussing or submitting a return through the appropriate official process."
      />

      <Card
        title="Preparation checklist"
        description={`${done.length} of ${steps.length} steps reviewed`}
      >
        <div className="tx-prep-list">
          {steps.map((step, index) => (
            <label key={step}>
              <input
                type="checkbox"
                checked={done.includes(index)}
                onChange={event =>
                  setDone(old =>
                    event.target.checked
                      ? [...old, index]
                      : old.filter(item => item !== index)
                  )
                }
              />

              <span>{step}</span>
              <small>STEP 0{index + 1}</small>
            </label>
          ))}
        </div>

        <div className="tx-prep-progress">
          <span
            style={{
              width: `${(done.length / steps.length) * 100}%`
            }}
          />
        </div>

        <p className="tx-muted">
          {Math.round((done.length / steps.length) * 100)}% reviewed
        </p>
      </Card>

      <div className="tx-module-form">
        <Button onClick={generatePack} disabled={busy}>{busy ? 'Generating…' : 'Generate preparation pack'}</Button>
        {message && <p className="tx-muted">{message}</p>}
        {pack?.id && <p className="tx-muted">Saved pack ID: {String(pack.id)}</p>}
      </div>

      <DisclaimerBanner>
        This checklist creates an organizational preparation workflow only.
        TAXORA does not file or submit returns to FBR.
      </DisclaimerBanner>
    </>
  );
}

function Settings() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState({ username: '', fullName: '', email: '', occupation: '', taxpayerCategory: '', country: 'Pakistan', preferredCurrency: 'PKR', defaultTaxYear: 'FY2025-26' });
  const [preferences, setPreferences] = useState({ inApp: true, email: false, taxReminders: true, documentReminders: true, securityAlerts: true });
  const [privacyType, setPrivacyType] = useState('export');
  const [privacyDetails, setPrivacyDetails] = useState('');
  const [privacyRequests, setPrivacyRequests] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/profile'), api.get('/notification-preferences'), api.get('/privacy-requests')])
      .then(([profileResponse, preferenceResponse, privacyResponse]) => {
        if (!active) return;
        const data = profileResponse?.data || profileResponse?.user || {};
        setProfile({
          username: data.username || '', fullName: data.fullName || data.name || '', email: data.email || '',
          occupation: data.occupation || '', taxpayerCategory: data.taxpayerCategory || '', country: data.country || 'Pakistan',
          preferredCurrency: data.preferredCurrency || 'PKR', defaultTaxYear: data.defaultTaxYear || 'FY2025-26'
        });
        setPreferences(old => ({ ...old, ...(preferenceResponse?.data || {}) }));
        setPrivacyRequests(Array.isArray(privacyResponse?.data) ? privacyResponse.data : []);
      })
      .catch(error => { if (active) setMessage(error.message || 'Could not load account settings.'); });
    return () => { active = false; };
  }, []);

  const saveProfile = async event => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api.put('/profile', {
        username: profile.username, fullName: profile.fullName, occupation: profile.occupation,
        taxpayerCategory: profile.taxpayerCategory, country: profile.country,
        preferredCurrency: profile.preferredCurrency, defaultTaxYear: profile.defaultTaxYear
      });
      await refreshUser();
      setMessage('Profile saved successfully.');
    } catch (error) { setMessage(error.message || 'Could not save profile.'); }
    finally { setBusy(false); }
  };

  const savePreferences = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.put('/notification-preferences', preferences);
      setMessage('Notification preferences updated.');
    } catch (error) { setMessage(error.message || 'Could not update preferences.'); }
    finally { setBusy(false); }
  };

  const submitPrivacyRequest = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await api.post('/privacy-requests', { type: privacyType, details: privacyDetails });
      setMessage(response?.message || 'Privacy request submitted for review.');
      setPrivacyDetails('');
      const history = await api.get('/privacy-requests');
      setPrivacyRequests(Array.isArray(history?.data) ? history.data : []);
    } catch (error) { setMessage(error.message || 'Could not submit privacy request.'); }
    finally { setBusy(false); }
  };

  const exportPersonalData = async () => {
    setBusy(true);
    try {
      const response = await api.get('/privacy/export');
      const blob = new Blob([JSON.stringify(response, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'taxora-personal-data.json';
      link.click();
      window.URL.revokeObjectURL(url);
      setMessage('Personal data export downloaded.');
    } catch (error) { setMessage(error.message || 'Could not export personal data.'); }
    finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Profile & settings" description="Manage your account information, notification preferences and privacy requests." />
      <Card title="Profile information">
        <form className="tx-module-form" onSubmit={saveProfile}>
          <Field label="Username"><input required minLength="3" value={profile.username} onChange={event => setProfile({ ...profile, username: event.target.value })} /></Field>
          <Field label="Full name"><input value={profile.fullName} onChange={event => setProfile({ ...profile, fullName: event.target.value })} /></Field>
          <Field label="Email address"><input type="email" disabled value={profile.email} /></Field>
          <Field label="Occupation"><input value={profile.occupation} onChange={event => setProfile({ ...profile, occupation: event.target.value })} /></Field>
          <Field label="Taxpayer category"><input value={profile.taxpayerCategory} onChange={event => setProfile({ ...profile, taxpayerCategory: event.target.value })} placeholder="Freelancer / salaried / business" /></Field>
          <Field label="Country"><input value={profile.country} onChange={event => setProfile({ ...profile, country: event.target.value })} /></Field>
          <Field label="Preferred currency"><select value={profile.preferredCurrency} onChange={event => setProfile({ ...profile, preferredCurrency: event.target.value })}><option>PKR</option><option>USD</option><option>GBP</option><option>EUR</option><option>AED</option><option>SAR</option><option>CAD</option><option>AUD</option></select></Field>
          <Field label="Default tax year"><select value={profile.defaultTaxYear} onChange={event => setProfile({ ...profile, defaultTaxYear: event.target.value })}><option>FY2025-26</option><option>FY2026-27</option></select></Field>
          <Button disabled={busy}>Save profile</Button>
        </form>
      </Card>
      <Card title="Notification preferences">
        <form className="tx-module-form" onSubmit={savePreferences}>
          {Object.entries({ inApp: 'In-app notifications', email: 'Email notifications', taxReminders: 'Tax reminders', documentReminders: 'Document reminders', securityAlerts: 'Security alerts' }).map(([key, label]) => <label className="tx-toggle-row" key={key}><span>{label}</span><input type="checkbox" checked={Boolean(preferences[key])} onChange={event => setPreferences(old => ({ ...old, [key]: event.target.checked }))} /></label>)}
          <Button disabled={busy}>Save preferences</Button>
        </form>
      </Card>
      <Card title="Privacy & personal data" description="Export the data stored in your TAXORA account or submit a privacy request for staff review.">
        <Button variant="secondary" onClick={exportPersonalData} disabled={busy}>Export my data (JSON)</Button>
        <form className="tx-module-form" onSubmit={submitPrivacyRequest}>
          <Field label="Request type"><select value={privacyType} onChange={event => setPrivacyType(event.target.value)}><option value="export">Data export</option><option value="correction">Data correction</option><option value="deletion">Data deletion request</option></select></Field>
          <Field label="Details"><textarea rows="3" maxLength="2000" value={privacyDetails} onChange={event => setPrivacyDetails(event.target.value)} placeholder="Describe your request" /></Field>
          <Button disabled={busy}>Submit privacy request</Button>
        </form>
        <p className="tx-muted">A correction or deletion request is sent for review; submitting it does not automatically change or delete stored data.</p>
        <h3>My privacy request history</h3>
        {privacyRequests.length ? <DataTable columns={[{ key: 'type', label: 'Request' }, { key: 'status', label: 'Status' }, { key: 'createdAt', label: 'Submitted' }]} rows={privacyRequests.map(item => ({ ...item, createdAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—' }))} /> : <p className="tx-muted">No privacy requests submitted.</p>}
      </Card>
      {message && <div className="tx-module-message" role="status">{message}</div>}
    </>
  );
}

export default function WorkspaceRouter({ path, navigate }) {
  const { user, logout } = useAuth();
  const admin = path.startsWith('/admin');
  const nav = admin ? adminNav : userNav;
  const [open, setOpen] = useState(false);

  const key = path.split('/').pop();

  const resourceMap = {
    income: 'income',
    withholding: 'withholding',
    expenses: 'expenses',
    reports: 'reports',
    documents: 'documents',
    notifications: 'notifications',
    users: 'users',
    roles: 'roles',
    'tax-rules': 'tax-rules',
    content: 'content',
    announcements: 'announcements',
    'audit-logs': 'audit-logs',
    analytics: 'analytics',
    'currency-rates': 'currency-rates',
    'privacy-requests': 'privacy-requests',
    support: admin ? 'support' : 'support-center',
    settings: 'settings'
  };

  let content;

  if (path.endsWith('/dashboard') || path.endsWith('/overview')) {
    content = <Dashboard admin={admin} />;
  } else if (path === '/app/tax-calculator') {
    content = <Calculator />;
  } else if (path === '/app/tax-preparation') {
    content = <Preparation />;
  } else if (path === '/app/currency') {
    content = <CurrencyModule />;
  } else if (path.endsWith('/settings') && !admin) {
    content = <Settings />;
  } else {
    content = (
      <ResourceModule resource={resourceMap[key] || 'analytics'} />
    );
  }

  return (
    <div className="tx-workspace tx-shell">
      <aside className={`tx-sidebar ${open ? 'is-open' : ''}`}>
        <button className="tx-brand" onClick={() => navigate('/')}>
          <span className="tx-brand-mark">T</span>
          <span>
            TAXORA
            <small>
              {admin ? 'ADMIN CONSOLE' : 'FINANCIAL WORKSPACE'}
            </small>
          </span>
        </button>

        <div className="tx-side-label">
          {admin ? 'PLATFORM MANAGEMENT' : 'YOUR WORKSPACE'}
        </div>

        <nav>
          {nav.map(([label, href, icon]) => (
            <button
              key={href}
              className={`tx-nav-link ${path === href ? 'active' : ''}`}
              onClick={() => {
                navigate(href);
                setOpen(false);
              }}
            >
              <span>{icon}</span>
              {label}
            </button>
          ))}
        </nav>

        <div className="tx-sidebar-bottom">
          <span className="tx-avatar">{admin ? 'AD' : 'U'}</span>
          <div>
            <b>{user?.username || (admin ? 'Administrator' : 'Your account')}</b>
            <small>{user?.email || (admin ? 'Platform access' : 'Personal workspace')}</small>
          </div>
        </div>
      </aside>

      <div className="tx-main-area">
        <header className="tx-topbar">
          <button className="tx-menu-btn" onClick={() => setOpen(v => !v)}>
            ☰
          </button>

          <span>
            {admin ? 'Admin' : 'Workspace'} <i>/</i>{' '}
            {titles[path] || key.replaceAll('-', ' ')}
          </span>

          <div className="tx-top-actions">
            <span className="tx-tax-year">Tax year · FY2025-26</span>

            <button className="tx-profile-btn" onClick={async () => { try { await logout(); } finally { navigate('/login'); } }} aria-label="Sign out" title="Sign out">↗</button>
            <button
              className="tx-profile-btn"
              onClick={() =>
                navigate(admin ? '/admin/settings' : '/app/settings')
              }
            >
              U
            </button>
          </div>
        </header>

        <main className="tx-content">{content}</main>
      </div>
    </div>
  );
}