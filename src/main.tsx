import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Sign-in links to the app come back to this page afterwards (app:
// frontend/src/services/signInReturn.ts); a returned ?token= leaves the address bar.
try {
  const q = new URL(window.location.href);
  if (q.searchParams.has('token')) {
    q.searchParams.delete('token');
    history.replaceState(history.state, '', q.pathname + q.search + q.hash);
  }
} catch { /* ignore */ }
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a) return;
  try {
    const u = new URL(a.href);
    const m = u.searchParams.get('auth');
    if (u.hostname === 'app.embracehealth.ai' && (m === 'signin' || m === 'signup') && !u.searchParams.has('return_to')) {
      u.searchParams.set('return_to', window.location.href);
      a.href = u.toString();
    }
  } catch { /* ignore */ }
}, true);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
