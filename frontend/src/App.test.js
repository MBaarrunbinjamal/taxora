import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';
import { AuthProvider } from './context/AuthContext';

test('renders the TAXORA sign-in screen', async () => {
  window.history.pushState({}, '', '/login');
  render(
    <AuthProvider>
      <App />
    </AuthProvider>
  );
  expect(await screen.findByText(/Sign in to TAXORA/i)).toBeInTheDocument();
  window.history.pushState({}, '', '/');
});
