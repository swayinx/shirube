import { useState } from 'react';
import { Cloud, LogOut, RefreshCw } from 'lucide-react';
import type { useProfileSession } from './use-profile-session';
import { Card } from './layout';
import { freshSession } from '../src/course/session';
import { profileLimits } from '../src/learning/profile-store';

type Storage = ReturnType<typeof useProfileSession>;
const labels = {
  local: 'Guardado localmente', pending: 'Pendiente de sincronizar', syncing: 'Sincronizando',
  synced: 'Sincronizado', offline: 'Sin conexión', error: 'No se pudo sincronizar', 'auth-required': 'Acceso por comprobar',
} as const;

export default function SyncPanel({ storage, locked = false }: { storage: Storage; locked?: boolean }) {
  const [backupReady, setBackupReady] = useState(false);
  const [ownsProfile, setOwnsProfile] = useState(false);
  const [selected, setSelected] = useState('');
  const [archiveId, setArchiveId] = useState('');
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const session = storage.session;
  const hasHistory = JSON.stringify(session) !== JSON.stringify(freshSession());
  const working = busy || storage.loading;

  async function run(action: () => Promise<unknown>) {
    setBusy(true); setNotice('');
    try { await action(); setNotice(''); }
    catch (cause) { setNotice(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(false); }
  }

  return <Card title="Acceso y sincronización">
    <p role="status" aria-live="polite"><Cloud size={16} /> {labels[storage.syncState]}{storage.pendingCount > 0 ? ` · ${storage.pendingCount} cambios pendientes` : ''}</p>
    {storage.identity && <p>Cuenta validada: <strong>{storage.identity.email}</strong></p>}
    {!storage.identity && storage.binding && storage.syncState === 'offline' && <p>Perfil vinculado previamente. La conexión confirmará la cuenta antes de sincronizar.</p>}
    {storage.syncMessage && <p>{storage.syncMessage}</p>}
    {storage.offlineMessage && <p>{storage.offlineMessage}</p>}

    {locked ? <>
      <p>El contenido del perfil anterior está oculto hasta validar la cuenta. Puedes abrir un perfil local sin vinculación o volver a comprobar el acceso.</p>
      {storage.safeProfiles.length > 0 && <div>
        <label htmlFor="safe-profile">Perfil local o de esta cuenta</label>
        <select id="safe-profile" className="form-select" disabled={working} value={selected} onChange={event => setSelected(event.target.value)}>
          <option value="">Elige un perfil</option>{storage.safeProfiles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <button className="btn btn-outline-secondary" disabled={!selected || working} onClick={() => void run(() => storage.switchProfile(selected))}>Abrir perfil seguro</button>
      </div>}
      <form onSubmit={event => { event.preventDefault(); void run(async () => { await storage.addProfile(newName); setNewName(''); }); }}>
        <label htmlFor="empty-profile">Crear perfil vacío para esta cuenta</label>
        <input id="empty-profile" className="form-control" disabled={working} value={newName} onChange={event => setNewName(event.target.value)} maxLength={profileLimits.nameLength.max} required />
        <button className="btn btn-outline-secondary" disabled={working || storage.profiles.length >= profileLimits.maxProfiles}>Crear perfil vacío</button>
      </form>
      {storage.profiles.length >= profileLimits.maxProfiles && <p role="status">No hay espacio para otro perfil. Libera un lugar con el flujo de archivo de perfiles; el historial archivado se conserva.</p>}
      {locked && storage.safeProfiles.length > 0 && storage.profiles.length > 1 && <details>
        <summary>Archivar un perfil para liberar espacio</summary>
        <p>Archivar conserva el recorrido y permite restaurarlo más adelante. El perfil archivado no se abrirá para estudiar con esta cuenta.</p>
        <label htmlFor="profile-to-archive">Perfil que se archivará</label>
        <select id="profile-to-archive" className="form-select" disabled={working} value={archiveId} onChange={event => setArchiveId(event.target.value)}>
          <option value="">Elige un perfil</option>{storage.safeProfiles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <button className="btn btn-outline-secondary" disabled={!archiveId || working || storage.profiles.length <= 1} onClick={() => void run(() => storage.archiveProfileById(archiveId))}>Archivar y conservar el recorrido</button>
      </details>}
      <button className="btn btn-primary" disabled={working} onClick={() => { void storage.recheckAccess(); }}>Volver a comprobar acceso</button>
      <button className="btn btn-outline-secondary" disabled={working} onClick={() => void run(storage.reloadAccess)}>Recargar acceso</button>
      {storage.archivedProfiles.length>0&&<section aria-label="Perfiles archivados de esta cuenta">
        <p>Puedes restaurar un perfil archivado de esta cuenta para volver a abrir su recorrido.</p>
        {storage.archivedProfiles.map(item=><button key={item.id} className="btn btn-outline-secondary"
          disabled={working||storage.profiles.length>=profileLimits.maxProfiles}
          onClick={()=>void run(()=>storage.restoreArchivedProfile(item.id))}>Restaurar y abrir {item.name}</button>)}
      </section>}
    </> : storage.binding ? <>
      <button className="btn btn-primary" disabled={working || storage.syncState === 'auth-required'} onClick={() => void run(storage.syncNow)}><RefreshCw size={16} />Sincronizar ahora</button>
      {storage.syncState === 'auth-required' && <button className="btn btn-outline-secondary" disabled={working} onClick={() => void storage.recheckAccess()}>Volver a comprobar acceso</button>}
    </> : <>
      {hasHistory ? <>
        <p>Para vincular este recorrido, descarga primero su copia y confirma que pertenece a esta persona. No enviaremos historial sin esa confirmación.</p>
        <button className="btn btn-outline-secondary" disabled={working} onClick={() => void run(async () => { await storage.prepareSyncImportBackup(); setBackupReady(true); setOwnsProfile(false); })}>Descargar copia para vincular</button>
        {backupReady && <label><input type="checkbox" checked={ownsProfile} onChange={event => setOwnsProfile(event.target.checked)} /> Confirmo que este perfil y la copia son míos.</label>}
        {backupReady && <button className="btn btn-primary" disabled={!ownsProfile || working} onClick={() => void run(() => storage.linkCurrentProfile(true))}>Vincular e importar este perfil</button>}
      </> : <>
        <p>Este perfil está vacío. Puedes vincularlo sin importar el recorrido local de otra persona.</p>
        <button className="btn btn-primary" disabled={working} onClick={() => void run(() => storage.linkCurrentProfile(false))}>Vincular perfil vacío</button>
      </>}
    </>}
    <p>La sesión se comparte con otras aplicaciones de Cloudflare Access. Cerrar sesión conserva el aprendizaje de este navegador. Si quedan cambios pendientes de envío, se descarga una copia antes de salir.</p>
    <button className="btn btn-outline-secondary" disabled={working} onClick={() => void run(storage.logoutAccess)}><LogOut size={16} />Cerrar sesión de acceso</button>
    {notice && <p role="alert">{notice}</p>}
  </Card>;
}
