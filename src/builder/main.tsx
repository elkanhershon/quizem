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
