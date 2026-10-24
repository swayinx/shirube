// Reserva de infraestructura: C04 sustituirá esta entrada por worker/index.ts.
// No sirve activos ni procesa datos mientras el producto permanece pausado.
export default {
  fetch() {
    return new Response(null, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  },
};
