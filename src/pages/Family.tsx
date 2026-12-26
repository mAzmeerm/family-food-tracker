import React, { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { toast, warnIfRefused } from '../components/Toast';
import { useAuth } from '../hooks/useAuth';
import { useRestaurants } from '../hooks/useRestaurants';
import { addFamilyMember, deleteFamilyMember, renameFamilyMember } from '../services/familyMemberService';
import { FamilyMember } from '../types';

export const Family: React.FC = () => {
  const { members, pending } = useRestaurants();
  const { user, logout } = useAuth();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<FamilyMember | null>(null);
  const [removing, setRemoving] = useState<FamilyMember | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const taken = (newName: string, except?: string) =>
    members.some((m) => m.id !== except && m.name.toLowerCase() === newName.toLowerCase());

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const newName = name.trim();
    if (!newName) return;
    if (taken(newName)) return setError(`${newName} sudah ada dalam keluarga.`);
    warnIfRefused(addFamilyMember(newName).saved, `${newName} tak dapat ditambah.`);
    setError('');
    setName('');
    toast(`${newName} ditambah`);
  };

  const handleRename = (e: React.FormEvent) => {
    e.preventDefault();
    const newName = editing!.name.trim();
    if (!newName) return;
    if (taken(newName, editing!.id)) return setError(`${newName} sudah ada dalam keluarga.`);
    warnIfRefused(renameFamilyMember(editing!.id, newName), 'Nama tak dapat ditukar. Cuba lagi.');
    setError('');
    setEditing(null);
  };

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 md:py-10">
      <h1 className="text-3xl font-bold tracking-tight">Keluarga</h1>
      <p className="mt-1 mb-2 text-muted">Nama yang boleh beri bintang.</p>

      <ul>
        {members.map((member) => (
          <li key={member.id} className="flex items-center gap-3 border-b border-hairline py-3">
            {editing?.id === member.id ? (
              <form onSubmit={handleRename} className="flex min-w-0 flex-1 gap-2">
                <input
                  aria-label={`Nama baru untuk ${member.name}`}
                  maxLength={100}
                  autoFocus
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="field"
                />
                <button type="submit" disabled={!editing.name.trim()} className="btn btn-primary">Simpan</button>
                <button type="button" onClick={() => setEditing(null)} className="btn">Batal</button>
              </form>
            ) : (
              <>
                <span className="avatar" aria-hidden="true">{member.name.charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{member.name}</span>
                <button type="button" onClick={() => setEditing(member)} aria-label={`Tukar nama ${member.name}`} className="btn">
                  Tukar nama
                </button>
                <button
                  type="button"
                  onClick={() => setRemoving(member)}
                  disabled={members.length < 2}
                  aria-label={`Buang ${member.name}`}
                  className="btn text-danger"
                >
                  Buang
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={handleAdd}>
        <label htmlFor="new-member" className="label">Tambah orang</label>
        <div className="flex gap-2">
          <input
            id="new-member"
            maxLength={100}
            autoComplete="off"
            placeholder="Nama"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
          />
          <button type="submit" disabled={!name.trim()} className="btn btn-primary">Tambah</button>
        </div>
        {error && <p role="alert" className="error mt-2">{error}</p>}
      </form>

      <p className="mt-12 mb-2 text-sm break-words text-muted">Log masuk sebagai {user?.email}</p>
      <button type="button" onClick={() => setLoggingOut(true)} className="btn w-full">Log keluar</button>

      {removing && (
        <ConfirmDialog
          title={`Buang ${removing.name}?`}
          message="Review lama kekal."
          confirmText="Buang"
          onConfirm={async () => {
            warnIfRefused(deleteFamilyMember(removing.id), `${removing.name} tak dapat dibuang. Cuba lagi.`);
            setRemoving(null);
          }}
          onCancel={() => setRemoving(null)}
        />
      )}
      {loggingOut && (
        <ConfirmDialog
          title="Log keluar?"
          message={
            pending
              ? 'Ada rekod yang belum disegerakkan. Kalau kau log keluar sekarang, rekod itu akan hilang.'
              : 'Salinan tempat dan draf pada peranti ini akan dipadam.'
          }
          confirmText="Log keluar"
          onConfirm={logout}
          onCancel={() => setLoggingOut(false)}
        />
      )}
    </div>
  );
};
