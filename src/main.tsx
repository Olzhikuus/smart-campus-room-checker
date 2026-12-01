import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Root from './practice12/Root';
import './index.css';

// Practice #12 is rendered by default; the Practice #11 app is shown at #v11 (see src/practice12/Root.tsx).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
