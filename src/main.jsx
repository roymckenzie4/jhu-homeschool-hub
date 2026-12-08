import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { SelectionProvider } from './state/selection.jsx';
import { trackEvent } from './lib/analytics.js';
import { startEmbedHeightReporting } from './lib/embedHeight.js';
import './styles/index.css';

trackEvent('page_view');
startEmbedHeightReporting();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SelectionProvider>
      <App />
    </SelectionProvider>
  </React.StrictMode>
);
