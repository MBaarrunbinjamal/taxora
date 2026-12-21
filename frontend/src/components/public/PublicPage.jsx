import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/apiClient';

const pages = {
  '/features': ['A clearer way to manage your finances', 'Everything you need to organize income, understand estimated tax and keep important records together.', [['Income management','Record payments from clients, platforms and independent work.'],['Tax estimation','Understand an estimate with visible assumptions and rule-set version.'],['Withholding tracker','Keep deductions and certificate references in one place.'],['Expense records','Organize costs and supporting receipts.'],['Reports','Prepare monthly and annual financial summaries.'],['Document vault','Keep invoices and supporting files organized.']]],
  '/how-it-works': ['From scattered records to a clearer picture', 'A straightforward workflow designed around your financial records.', [['01 · Create your workspace','Set up your account and choose the relevant tax year.'],['02 · Record your income','Add payments, sources, currencies and supporting evidence.'],['03 · Review deductions','Record withholding and organize expense information.'],['04 · Understand your estimate','Review the calculation, assumptions and applicable rule version.'],['05 · Prepare your records','Generate a financial summary and preparation pack.']]],
  '/about': ['Financial clarity for independent earners', 'TAXORA is designed for Pakistani freelancers, gig workers and independent contractors who want a more organized way to manage tax-related financial information.', [['Clarity first','Make income, deductions and estimates easier to understand.'],['User control','Keep records and supporting documents organized in one workspace.'],['Transparency','Show assumptions, tax-year context and calculation rule versions.'],['Project contributor','Abdul Rafay · Student ID: 23FA-015-AF']]],
  '/faq': ['Frequently asked questions', 'Helpful information about using TAXORA.', [['Is TAXORA an FBR filing portal?','No. The preparation center organizes records and creates a preparation pack; it does not submit a return to FBR.'],['Are tax estimates official assessments?','No. Estimates depend on the information entered and the TAXORA rule set shown.'],['Can I record foreign-currency income?','The product is designed to support original currency amounts and conversion information when enabled.'],['Are my documents public?','Documents should be stored privately and made available only to authorized users.'],['Can I track withholding?','Yes. The workspace includes a withholding tracker for deductions and certificate references.']]],
  '/contact': ['Talk to the TAXORA team', 'Contact support for product questions and account assistance.']
};

export default function PublicPage({ path, navigate }) {
  const { login, signup, verifyEmail } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [auth, setAuth] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const isAuth = path === '/login' || path === '/signup';
  const isSignup = path === '/signup';
  const page = pages[path] || pages['/features'];

  useEffect(() => {
    if (path !== '/verify-email') return;
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) { setNotice('Verification link is missing its token.'); return; }
    let active = true;
    setBusy(true);
    verifyEmail(token)
      .then(() => { if (active) navigate('/app/dashboard'); })
      .catch(error => { if (active) setNotice(error.message || 'Email verification failed.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [path, verifyEmail, navigate]);

 
const submit = async event => {
  event.preventDefault();
  setBusy(true);
  setNotice('');

  try {
    if (path === '/login') {
      const response = await login({
        identifier: auth.email,
        password: auth.password
      });

      const role = String(response?.user?.role || '').toLowerCase();

      if (role === 'admin' || role === 'super_admin') {
        navigate('/admin/overview');
      } else {
        navigate('/app/dashboard');
      }

    } else if (isSignup) {
      await signup({
        username: auth.username,
        email: auth.email,
        password: auth.password,
        confirmPassword: auth.confirmPassword
      });

      setNotice(
        'Account created. Please check your email and verify your account before logging in.'
      );

    } else if (path === '/contact') {
      const response = await api.post('/contact', form);

      setNotice(response?.message || 'Your message has been sent.');
      setForm({ name: '', email: '', message: '' });
    }

  } catch (error) {
    setNotice(error.message || 'The request could not be completed.');
  } finally {
    setBusy(false);
  }
};

  return <div className="tx-public">
    <header className="tx-public-header"><button className="tx-brand" onClick={() => navigate('/')}><span className="tx-brand-mark">T</span><span>TAXORA<small>YOUR FINANCIAL CONTROL CENTER</small></span></button><nav><button onClick={() => navigate('/features')}>Features</button><button onClick={() => navigate('/how-it-works')}>How it works</button><button onClick={() => navigate('/about')}>About</button><button onClick={() => navigate('/faq')}>FAQ</button></nav><div><button className="tx-public-login" onClick={() => navigate('/login')}>Log in</button><button className="tx-primary-btn" onClick={() => navigate('/signup')}>Get started ↗</button></div></header>
    {path === '/verify-email' ? <main className="tx-auth-wrap"><section className="tx-auth-card"><span className="tx-kicker">EMAIL VERIFICATION</span><h1>{busy ? 'Verifying your email…' : 'Verification status'}</h1><p>{notice || 'Please wait while we verify your account.'}</p></section></main> : isAuth ? <main className="tx-auth-wrap"><section className="tx-auth-card"><span className="tx-kicker">{isSignup ? 'CREATE YOUR WORKSPACE' : 'WELCOME BACK'}</span><h1>{isSignup ? 'Start with clarity.' : 'Sign in to TAXORA.'}</h1><p>{isSignup ? 'Create an account to organize your financial records.' : 'Access your financial workspace.'}</p>{notice && <div className="tx-notice" role="status">{notice}</div>}<form className="tx-auth-form" onSubmit={submit}>
      {isSignup && <label>Username<input required minLength="3" value={auth.username} onChange={e => setAuth({ ...auth, username: e.target.value })} autoComplete="username" /></label>}
      <label>Email address<input required type="email" value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} placeholder="you@example.com" autoComplete="email" /></label>
      <label>Password<input required type="password" minLength="6" value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} placeholder="At least 6 characters" autoComplete={isSignup ? 'new-password' : 'current-password'} /></label>
      {isSignup && <label>Confirm password<input required type="password" minLength="6" value={auth.confirmPassword} onChange={e => setAuth({ ...auth, confirmPassword: e.target.value })} autoComplete="new-password" /></label>}
      <button className="tx-primary-btn" disabled={busy}>{busy ? 'Please wait…' : isSignup ? 'Create account ↗' : 'Sign in ↗'}</button>
    </form><p className="tx-auth-switch">{isSignup ? 'Already have an account?' : 'New to TAXORA?'} <button onClick={() => navigate(isSignup ? '/login' : '/signup')}>{isSignup ? 'Log in' : 'Create an account'}</button></p></section></main> : <main className="tx-public-main"><section className="tx-public-hero"><span className="tx-kicker">TAXORA · PAKISTAN</span><h1>{page[0]}</h1><p>{page[1]}</p></section>{path === '/contact' ? <section className="tx-contact-layout"><div className="tx-contact-note"><h2>How can we help?</h2><p>Contact support for product questions and account assistance.</p></div><form className="tx-contact-form" onSubmit={submit}><label>Name<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label>Email<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label><label>Message<textarea required rows="5" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} /></label><button className="tx-primary-btn" disabled={busy}>Send message ↗</button>{notice && <div className="tx-notice">{notice}</div>}</form></section> : <section className="tx-public-grid">{page[2]?.map(([heading, desc], i) => <article className="tx-public-card" key={heading}><span>{String(i + 1).padStart(2, '0')}</span><h2>{heading}</h2><p>{desc}</p></article>)}</section>}<section className="tx-public-cta"><div><span className="tx-kicker">YOUR INCOME. YOUR TAXES. UNDER CONTROL.</span><h2>Bring your financial records together.</h2></div><button className="tx-primary-btn" onClick={() => navigate('/signup')}>Create your workspace ↗</button></section></main>}
    <footer className="tx-public-footer">
      <span>© {new Date().getFullYear()} TAXORA</span>
      <span>Project contributor: Abdul Rafay · 23FA-015-AF</span>
      <span>Estimates are informational and are not official tax assessments or professional tax advice.</span>
    </footer>
  </div>;
}
