import { createRoot } from 'react-dom/client';
import { lazy, Suspense } from 'react';

const BeginnerApp = lazy(() => import('../prototipo-ui/inicio-cero'));

createRoot(document.getElementById('root')!).render(
  <Suspense fallback={<main className="app-loading"><h1>Shirube</h1><p role="status">Preparando el curso…</p></main>}>
    <BeginnerApp />
  </Suspense>,
);
