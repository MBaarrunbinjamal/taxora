import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App';

import { AuthProvider } from './context/AuthContext';
import { TaxYearProvider } from './context/TaxYearContext';
import { ToastProvider } from './context/ToastContext';

import './index.css';

const root = ReactDOM.createRoot(
  document.getElementById('root')
);

root.render(
  <React.StrictMode>
    <AuthProvider>
      <TaxYearProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </TaxYearProvider>
    </AuthProvider>
  </React.StrictMode>
);