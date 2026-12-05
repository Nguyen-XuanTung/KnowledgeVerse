import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { initPwaUpdater } from './infrastructure/pwaUpdater.ts';
import './ui/styles/tokens.css';
import './ui/styles/global.css';

initPwaUpdater();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
