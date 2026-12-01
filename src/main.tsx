import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Universal Web Mode Bridge: when opened in a browser (http://localhost:7777) instead of Electron,
// automatically routes all window.krnl.system.* calls to the local lightweight Node daemon (/api/invoke).
if (typeof window !== 'undefined' && !window.krnl) {
  const invokeWeb = async (method: string, ...args: unknown[]) => {
    const res = await fetch('/api/invoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, args }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data && data.__error) throw new Error(data.__error);
    return data.result;
  };

  window.krnl = {
    window: {
      minimize: async () => {},
      maximize: async () => {},
      close: async () => window.close(),
    },
    system: new Proxy({} as Window['krnl']['system'], {
      get(_target, prop: string) {
        return (...args: unknown[]) => invokeWeb(prop, ...args);
      },
    }),
  };
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
