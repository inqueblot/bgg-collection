import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/figtree';
// For the phone spines. Browsers only download these when a spine is shown.
import '@fontsource-variable/cinzel';
import '@fontsource-variable/jost';
import '@fontsource/alfa-slab-one';
import '@fontsource/bebas-neue';
import '@fontsource/lobster';
import '@fontsource/righteous';
import App from './App.jsx';
import './style.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
