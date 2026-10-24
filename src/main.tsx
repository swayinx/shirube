import { createRoot, type Root } from 'react-dom/client';
import { lazy, Suspense } from 'react';
import ContentLoadBoundary from '../prototipo-ui/content-load-boundary';

const BeginnerApp = lazy(() => import('../prototipo-ui/inicio-cero'));

const root=(import.meta.hot?.data.root as Root|undefined)??createRoot(document.getElementById('root')!);
if(import.meta.hot)import.meta.hot.data.root=root;
root.render(
  <ContentLoadBoundary onHome={()=>{location.hash='#inicio';location.reload();}}><Suspense fallback={<main className="app-loading"><h1>Shirube</h1><p role="status">Preparando el curso…</p></main>}>
    <BeginnerApp />
  </Suspense></ContentLoadBoundary>,
);
