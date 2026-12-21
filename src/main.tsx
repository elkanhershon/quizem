import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { loadCooperFonts } from './cooper';
import './theme.css';

loadCooperFonts().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
