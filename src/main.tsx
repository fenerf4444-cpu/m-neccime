import {StrictMode, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './fonts.css';
import './index.css';
import {keepAppUpdated} from './services/appUpdate.ts';
import {endSplash} from './services/splash.ts';

keepAppUpdated();

/** Its effect runs once the first screen is in the page, so no empty screen shows in between. */
function Drawn() {
  useEffect(endSplash, []);
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
    <Drawn />
  </StrictMode>,
);
