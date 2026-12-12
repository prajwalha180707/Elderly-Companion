import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { AccessibilityProvider } from './context/AccessibilityProvider';
import { LanguageProvider } from './context/LanguageProvider';
import { AccountProvider } from './features/account/AccountProvider';
import './styles/index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root was not found in index.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <LanguageProvider>
      <AccessibilityProvider>
        <AccountProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AccountProvider>
      </AccessibilityProvider>
    </LanguageProvider>
  </StrictMode>,
);
