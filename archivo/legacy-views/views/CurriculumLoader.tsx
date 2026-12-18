import { Component, Suspense, lazy, type ReactNode } from 'react';

const Curriculum = lazy(() => import('./Curriculum'));

class CurriculumError extends Component<{ children:ReactNode; pending:boolean; onStudy:()=>void }, { failed:boolean }> {
  state={failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() {
    if(!this.state.failed)return this.props.children;
    return <section><h1>No se pudo abrir el temario</h1><p role="alert">La carga del temario falló. Este error no modifica tu sesión de estudio.</p><div className="actions"><button onClick={this.props.onStudy}>Volver a estudiar</button><button disabled={this.props.pending} onClick={()=>location.reload()}>Recargar y reintentar</button></div><p>{this.props.pending?'Espera a que termine el guardado antes de recargar.':'Puedes continuar estudiando o recargar para volver a cargar el temario.'}</p></section>;
  }
}

export default function CurriculumLoader({pending,onStudy,initialChapterId,activeUnitId,onStudyUnit}:{pending:boolean;onStudy:()=>void;initialChapterId?:string|null;activeUnitId:string;onStudyUnit:(unitId:string)=>void}) {
  return <CurriculumError pending={pending} onStudy={onStudy}><Suspense fallback={<p role="status">Cargando índice…</p>}><Curriculum pending={pending} initialChapterId={initialChapterId} activeUnitId={activeUnitId} onStudyUnit={onStudyUnit}/></Suspense></CurriculumError>;
}
