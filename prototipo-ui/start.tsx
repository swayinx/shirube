import { createRoot, type Root } from 'react-dom/client';
import BeginnerApp from './inicio-cero';

const root = (import.meta.hot?.data.root as Root | undefined) ?? createRoot(document.getElementById('root')!);
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(<BeginnerApp />);
