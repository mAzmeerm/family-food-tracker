import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { startSettings } from './utils/settings';

startSettings();

// After a new deploy, an open page may ask for a file that no longer exists. Reload once to get the new version.
window.addEventListener('vite:preloadError', (event) => {
  const lastReload = Number(sessionStorage.getItem('updateReload'));
  if (!navigator.onLine || Date.now() - lastReload < 60_000) return;
  sessionStorage.setItem('updateReload', String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
