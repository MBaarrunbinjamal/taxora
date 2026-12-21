import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
const ToastContext = createContext(null);
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const removeToast = useCallback(id => setToasts(items => items.filter(item => item.id !== id)), []);
  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts(items => [...items, { id, message, type }]);
    return id;
  }, []);
  const value = useMemo(() => ({ toasts, notify, removeToast,
    success: message => notify(message, 'success'),
    error: message => notify(message, 'error') }), [toasts, notify, removeToast]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside ToastProvider');
  return value;
}
