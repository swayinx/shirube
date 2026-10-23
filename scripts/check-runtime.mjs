import { withSharedCheckServer } from './lib/check-server.mjs';

// Mismo orden relativo y mismas comprobaciones que el build anterior, con una sola carga SSR.
await withSharedCheckServer(async () => {
  for (const name of ['check-response-instructions', 'check-home-overview', 'check-course-activities', 'check-teaching-flow', 'check-unit-evidence', 'check-learning-report']) {
    await import(`./${name}.mjs`);
    if (process.exitCode) throw new Error(`${name}: exit ${process.exitCode}`);
  }
});
