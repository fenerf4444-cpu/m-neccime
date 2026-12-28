import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './fonts.css';
import './index.css';
import {keepAppUpdated} from './services/appUpdate.ts';
import {endSplash} from './services/splash.ts';

keepAppUpdated();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
endSplash();
