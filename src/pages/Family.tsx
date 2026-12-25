import React, { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { toast } from '../components/Toast';
import { useAuth } from '../hooks/useAuth';
import { useOnline } from '../hooks/useOnline';
import { useRestaurants } from '../hooks/useRestaurants';
import { addFamilyMember, deleteFamilyMember } from '../services/familyMemberService';
import { FamilyMember } from '../types';

export const Family: React.FC = () => {
  const { members } = useRestaurants();
  const { user, logout } = useAuth();
  const online = useOnline();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState<FamilyMember | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const newName = name.trim();
    if (!newName) return;
    if (members.some((m) => m.name.toLowerCase() === newName.toLowerCase())) {
      setError(`${newName} is already in the family.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await addFamilyMember(newName);
      setName('');
      toast(`${newName} added`);
    } catch {
      setError('That name could not be added. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 md:py-10">
      <h1 className="text-3xl font-bold tracking-tight">Family</h1>
      <p className="mt-1 mb-2 text-muted">The names you can review as.</p>

      <ul>
        {members.map((member) => (
          <li key={member.id} className="flex items-center gap-3 border-b border-hairline py-3">
            <span className="avatar" aria-hidden="true">{member.name.charAt(0).toUpperCase()}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{member.name}</span>
            <button
              type="button"
              onClick={() => setRemoving(member)}
              disabled={!online || members.length < 2}
              aria-label={`Remove ${member.name}`}
              className="btn text-danger"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleAdd}>
        <label htmlFor="new-member" className="label">Add someone</label>
        <div className="flex gap-2">
          <input
            id="new-member"
            maxLength={100}
            autoComplete="off"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
          />
          <button type="submit" disabled={!online || busy || !name.trim()} className="btn btn-primary">Add</button>
        </div>
        {error && <p role="alert" className="error mt-2">{error}</p>}
      </form>

      <p className="mt-12 mb-2 text-sm break-words text-muted">Signed in as {user?.email}</p>
      <button type="button" onClick={() => setLoggingOut(true)} className="btn w-full">Log out</button>

      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.name}?`}
          message="Their past reviews stay."
          confirmText="Remove"
          onConfirm={async () => {
            await deleteFamilyMember(removing.id);
            setRemoving(null);
          }}
          onCancel={() => setRemoving(null)}
        />
      )}
      {loggingOut && (
        <ConfirmDialog
          title="Log out?"
          message="This also clears the saved copy of your places from this device."
          confirmText="Log out"
          onConfirm={logout}
          onCancel={() => setLoggingOut(false)}
        />
      )}
    </div>
  );
};
