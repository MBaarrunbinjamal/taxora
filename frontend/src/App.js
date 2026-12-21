
import React, { useCallback, useEffect, useState } from 'react';

import LandingPage from './components/landing/LandingPage';
import WorkspaceRouter from './components/workspace/WorkspaceRouter';
import PublicPage from './components/public/PublicPage';
import LegalPage from './pages/public/LegalPage';
import { useAuth } from './context/AuthContext';

import './App.css';
import './styles/tokens.css';
import './styles/taxora-app.css';

const knownPaths = [
  '/',
  '/features',
  '/how-it-works',
  '/about',
  '/faq',
  '/contact',
  '/login',
  '/signup',
  '/verify-email',
  '/legal',

  '/app/dashboard',
  '/app/income',
  '/app/tax-calculator',
  '/app/withholding',
  '/app/expenses',
  '/app/reports',
  '/app/documents',
  '/app/tax-preparation',
  '/app/notifications',
  '/app/currency',
  '/app/settings',
  '/app/support',

  '/admin',
  '/admin/overview',
  '/admin/users',
  '/admin/roles',
  '/admin/tax-rules',
  '/admin/content',
  '/admin/support',
  '/admin/announcements',
  '/admin/audit-logs',
  '/admin/settings',
  '/admin/analytics',
  '/admin/currency-rates',
  '/admin/privacy-requests'
];

export default function App() {
  const [path, setPath] = useState(window.location.pathname);

  const { user, loading, isAdmin } = useAuth();

  const navigate = useCallback((next) => {
    let target = knownPaths.includes(next) ? next : '/';

    // /admin is the entry point for the admin dashboard
    if (target === '/admin') {
      target = '/admin/overview';
    }

    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }

    setPath(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname);
    };

    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const isAdminPath =
    path === '/admin' || path.startsWith('/admin/');

  const isPrivate =
    path.startsWith('/app/') || isAdminPath;

  // Redirect /admin to the actual overview page
  useEffect(() => {
    if (path === '/admin') {
      navigate('/admin/overview');
    }
  }, [path, navigate]);

  // Protect private and admin routes
  useEffect(() => {
    if (loading || !isPrivate) return;

    if (!user) {
      navigate('/login');
      return;
    }

    if (isAdminPath && !isAdmin) {
      navigate('/app/dashboard');
    }
  }, [loading, user, isAdmin, isPrivate, isAdminPath, navigate]);

  if (isPrivate && loading) {
    return (
      <div className="tx-auth-loading" role="status">
        Loading your TAXORA workspace…
      </div>
    );
  }

  if (isPrivate && (!user || (isAdminPath && !isAdmin))) {
    return null;
  }

  if (path === '/admin') {
    return null;
  }

  if (path === '/') {
    return <LandingPage navigate={navigate} />;
  }

  if (path === '/legal') {
    return <LegalPage />;
  }

  if (isPrivate) {
    return <WorkspaceRouter path={path} navigate={navigate} />;
  }

  return <PublicPage path={path} navigate={navigate} />;
}
