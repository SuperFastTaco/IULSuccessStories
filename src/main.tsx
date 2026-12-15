import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import { pageAt } from './routes';

const root = document.getElementById('root')!;
const page = pageAt(window.location.pathname);
if (!page) throw new Error('Missing public page');
const app = (
  <StrictMode>
    <ErrorBoundary>
      <App page={page} />
    </ErrorBoundary>
  </StrictMode>
);

if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  // The Vite development shell has no static markup.
  document.title = page.title;
  createRoot(root).render(app);
}
