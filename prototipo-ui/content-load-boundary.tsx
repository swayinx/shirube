import { Component, type ReactNode } from 'react';

/** A failed lazy view leaves the profile owner mounted and its save queue intact. */
export default class ContentLoadBoundary extends Component<{
  children: ReactNode;
  pending?: boolean;
  onHome: () => void;
}, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <section className="app-loading">
      <h1>No se pudo abrir este contenido</h1>
      <p role="alert">Puede faltar conexión o un archivo descargado. Tus datos guardados permanecen en este navegador.</p>
      <button className="btn btn-primary" disabled={this.props.pending} onClick={() => location.reload()}>Recargar y reintentar</button>
      <button className="btn btn-outline-secondary" disabled={this.props.pending} onClick={this.props.onHome}>Volver a Inicio</button>
      {this.props.pending && <p role="status">Guardando los cambios antes de continuar…</p>}
    </section>;
  }
}
