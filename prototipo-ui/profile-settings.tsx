import { useEffect, useState, type FormEvent } from 'react';
import { Download, Plus, Upload } from 'lucide-react';
import { profileLimits } from '../src/learning/profile-store';
import type { useProfileSession } from './use-profile-session';

type ProfileSession = ReturnType<typeof useProfileSession>;

export default function ProfileSettings({ storage }: { storage: ProfileSession }) {
  const [newName, setNewName] = useState('');
  const [name, setName] = useState(storage.activeProfile?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => { setName(storage.activeProfile?.name ?? ''); }, [storage.activeProfile?.id, storage.activeProfile?.name]);

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setNotice('');
    try { await action(); setNotice(success); }
    catch (cause) { setNotice(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(false); }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    void run(async () => { await storage.addProfile(newName); setNewName(''); }, 'Perfil creado. Empiezas con un recorrido propio.');
  }

  return <section className="card profile-settings">
    <div className="card-header"><h2 className="card-title">Perfiles y copias</h2></div>
    <div className="card-body">
      <p>Cada persona tiene su recorrido e intentos. Los datos se guardan en este navegador.</p>
      <fieldset disabled={busy || storage.loading}>
        <label htmlFor="settings-profile">Perfil activo</label>
        <select id="settings-profile" className="form-select" value={storage.activeProfile?.id ?? ''} onChange={event => void run(() => storage.switchProfile(event.target.value), 'Perfil abierto.')}>
          {storage.safeProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
        </select>
        <form className="profile-form" onSubmit={event => { event.preventDefault(); void run(() => storage.renameActiveProfile(name), 'Nombre actualizado.'); }}>
          <label htmlFor="profile-name">Nombre del perfil</label>
          <input id="profile-name" className="form-control" autoComplete="off" maxLength={profileLimits.nameLength.max} value={name} onChange={event => setName(event.target.value)} required />
          <button className="btn btn-outline-secondary" type="submit">Guardar nombre</button>
        </form>
        <form className="profile-form" onSubmit={add}>
          <label htmlFor="new-profile-name">Añadir otra persona</label>
          <input id="new-profile-name" className="form-control" autoComplete="off" maxLength={profileLimits.nameLength.max} value={newName} onChange={event => setNewName(event.target.value)} required disabled={storage.profiles.length >= profileLimits.maxProfiles} />
          <button className="btn btn-outline-secondary" type="submit" disabled={storage.profiles.length >= profileLimits.maxProfiles}><Plus size={16} />Crear perfil</button>
          <p className="small text-secondary">{storage.profiles.length} de {profileLimits.maxProfiles} perfiles activos. Para liberar un lugar, archiva un perfil; conservará su recorrido.</p>
        </form>
        <details className="profile-form">
          <summary>Archivar el perfil activo</summary>
          <p>Se conservarán sus intentos, presentaciones y punto de estudio. Podrás restaurarlo cuando haya un lugar disponible. Abriremos otro perfil activo.</p>
          <button className="btn btn-outline-secondary" type="button" disabled={storage.profiles.length <= 1 || storage.blocked} onClick={() => void run(storage.archiveActiveProfile, 'Perfil archivado. Su recorrido está conservado y el lugar está disponible.')}>
            Archivar {storage.activeProfile?.name}
          </button>
          {storage.profiles.length <= 1 && <p className="small text-secondary">Debe quedar al menos un perfil activo. Crea otro antes de archivar este.</p>}
        </details>
        {storage.archivedProfiles.length > 0 && <section aria-labelledby="archived-profiles-title">
          <h3 id="archived-profiles-title">Perfiles archivados</h3>
          {storage.profiles.length >= profileLimits.maxProfiles && <p>Archiva un perfil activo para poder restaurar uno de estos.</p>}
          <ul className="list-unstyled">{storage.archivedProfiles.map(profile => <li className="profile-form" key={profile.id}>
            <strong>{profile.name}</strong>
            <button className="btn btn-outline-secondary" type="button" disabled={storage.profiles.length >= profileLimits.maxProfiles || storage.blocked} onClick={() => void run(() => storage.restoreArchivedProfile(profile.id), 'Perfil restaurado con su recorrido anterior.')} aria-label={`Restaurar y abrir ${profile.name}`}>Restaurar y abrir</button>
            <button className="btn btn-outline-secondary" type="button" onClick={() => void run(() => storage.exportArchivedBackup(profile.id), 'Copia del perfil archivado preparada para descargar.')} aria-label={`Descargar copia de ${profile.name}`}>Descargar copia</button>
          </li>)}</ul>
        </section>}
        <div className="profile-copy-actions">
          <button className="btn btn-outline-secondary" type="button" onClick={() => void run(storage.exportBackup, 'Copia preparada para descargar.')}><Download size={16} />Descargar copia</button>
          <label htmlFor="profile-backup"><Upload size={16} />Restaurar una copia</label>
          <input id="profile-backup" className="form-control" type="file" accept="application/json,.json" onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void run(async () => {
              if(file.size>profileLimits.maxBackupBytes)throw new Error('El archivo supera el tamaño permitido para una copia.');
              await storage.importBackup(await file.text());
            }, 'Copia restaurada sin reemplazar otros perfiles.');
          }} />
        </div>
      </fieldset>
      <p className="small text-secondary">La copia conserva los intentos y su fecha. Los perfiles vinculados sincronizan sus eventos con la cuenta validada; los demás permanecen locales.</p>
      {notice && <p role="status" className="profile-notice">{notice}</p>}
    </div>
  </section>;
}
