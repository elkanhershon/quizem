import React from 'react';
import { createRoot } from 'react-dom/client';
import { Builder } from './Builder';
import { loadCooperFonts } from '../cooper';
import '../theme.css';

loadCooperFonts().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Builder />
    </React.StrictMode>
  );
});

// Offline support: cache the app shell so it opens with no connection.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* offline cache unavailable */ });
  });
}
