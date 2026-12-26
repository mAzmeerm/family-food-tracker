import React, { useState } from 'react';
import { version } from '../../package.json';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { InstallButton } from '../components/InstallButton';
import { toast, warnIfRefused } from '../components/Toast';
import { useAuth } from '../hooks/useAuth';
import { useRestaurants } from '../hooks/useRestaurants';
import { addFamilyMember, deleteFamilyMember, renameFamilyMember } from '../services/familyMemberService';
import { FamilyMember } from '../types';
import { getTheme, Language, language, setLanguage, setTheme, t, Theme } from '../utils/settings';

const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'ms', label: 'Bahasa Melayu' },
  { value: 'en', label: 'English' },
];

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: t('Ikut telefon', 'Same as phone') },
  { value: 'light', label: t('Cerah', 'Light') },
  { value: 'dark', label: t('Gelap', 'Dark') },
];

export const Settings: React.FC = () => {
  const { members, pending } = useRestaurants();
  const { user, logout } = useAuth();
  const [theme, chooseTheme] = useState(getTheme);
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
    if (taken(newName)) return setError(t(`${newName} sudah ada dalam keluarga.`, `${newName} is already in the family.`));
    warnIfRefused(addFamilyMember(newName).saved, t(`${newName} tak dapat ditambah.`, `${newName} couldn’t be added.`));
    setError('');
    setName('');
    toast(t(`${newName} ditambah`, `${newName} added`));
  };

  const handleRename = (e: React.FormEvent) => {
    e.preventDefault();
    const newName = editing!.name.trim();
    if (!newName) return;
    if (taken(newName, editing!.id)) return setError(t(`${newName} sudah ada dalam keluarga.`, `${newName} is already in the family.`));
    warnIfRefused(renameFamilyMember(editing!.id, newName), t('Nama tak dapat ditukar. Cuba lagi.', 'The name couldn’t be changed. Try again.'));
    setError('');
    setEditing(null);
  };

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 md:py-10">
      <h1 className="text-3xl font-bold tracking-tight">{t('Tetapan', 'Settings')}</h1>

      <h2 id="language" className="label">Bahasa / Language</h2>
      <div role="group" aria-labelledby="language" className="flex flex-wrap gap-2">
        {LANGUAGES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            lang={value}
            aria-pressed={language === value}
            onClick={() => language !== value && setLanguage(value)}
            className="btn"
          >
            {label}
          </button>
        ))}
      </div>

      <h2 id="theme" className="label">{t('Tema', 'Theme')}</h2>
      <div role="group" aria-labelledby="theme" className="flex flex-wrap gap-2">
        {THEMES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            onClick={() => {
              setTheme(value);
              chooseTheme(value);
            }}
            className="btn"
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">{t('Bahasa dan tema untuk peranti ini sahaja.', 'Language and theme apply to this device only.')}</p>

      <InstallButton className="mt-6" />

      <h2 className="mt-10 text-xl font-bold">{t('Keluarga', 'Family')}</h2>
      <p className="mb-2 text-muted">{t('Nama yang boleh beri bintang.', 'The names that can give stars.')}</p>

      <ul>
        {members.map((member) => (
          <li key={member.id} className="flex items-center gap-3 border-b border-hairline py-3">
            {editing?.id === member.id ? (
              <form onSubmit={handleRename} className="flex min-w-0 flex-1 gap-2">
                <input
                  aria-label={t(`Nama baru untuk ${member.name}`, `New name for ${member.name}`)}
                  maxLength={100}
                  autoFocus
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="field"
                />
                <button type="submit" disabled={!editing.name.trim()} className="btn btn-primary">{t('Simpan', 'Save')}</button>
                <button type="button" onClick={() => setEditing(null)} className="btn">{t('Batal', 'Cancel')}</button>
              </form>
            ) : (
              <>
                <span className="avatar" aria-hidden="true">{member.name.charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{member.name}</span>
                <button type="button" onClick={() => setEditing(member)} aria-label={t(`Tukar nama ${member.name}`, `Rename ${member.name}`)} className="btn">
                  {t('Tukar nama', 'Rename')}
                </button>
                <button
                  type="button"
                  onClick={() => setRemoving(member)}
                  disabled={members.length < 2}
                  aria-label={t(`Buang ${member.name}`, `Remove ${member.name}`)}
                  className="btn text-danger"
                >
                  {t('Buang', 'Remove')}
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={handleAdd}>
        <label htmlFor="new-member" className="label">{t('Tambah orang', 'Add someone')}</label>
        <div className="flex gap-2">
          <input
            id="new-member"
            maxLength={100}
            autoComplete="off"
            placeholder={t('Nama', 'Name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
          />
          <button type="submit" disabled={!name.trim()} className="btn btn-primary">{t('Tambah', 'Add')}</button>
        </div>
        {error && <p role="alert" className="error mt-2">{error}</p>}
      </form>

      <p className="mt-12 mb-2 text-sm break-words text-muted">{t('Log masuk sebagai', 'Signed in as')} {user?.email}</p>
      <button type="button" onClick={() => setLoggingOut(true)} className="btn w-full">{t('Log keluar', 'Log out')}</button>

      <p className="mt-8 text-center text-sm text-muted">
        Jejak Makan v{version}
        <br />
        {t('Dibuat oleh', 'Made by')}{' '}
        <a
          href="https://github.com/mAzmeerm"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block py-1 font-semibold text-brand underline"
        >
          mAzmeerm<span className="sr-only"> (GitHub)</span>
        </a>
      </p>

      {removing && (
        <ConfirmDialog
          title={t(`Buang ${removing.name}?`, `Remove ${removing.name}?`)}
          message={t('Review lama kekal.', 'Past reviews stay.')}
          confirmText={t('Buang', 'Remove')}
          onConfirm={async () => {
            warnIfRefused(deleteFamilyMember(removing.id), t(`${removing.name} tak dapat dibuang. Cuba lagi.`, `${removing.name} couldn’t be removed. Try again.`));
            setRemoving(null);
          }}
          onCancel={() => setRemoving(null)}
        />
      )}
      {loggingOut && (
        <ConfirmDialog
          title={t('Log keluar?', 'Log out?')}
          message={
            pending
              ? t('Ada rekod yang belum disegerakkan. Kalau kau log keluar sekarang, rekod itu akan hilang.', 'Some records haven’t synced. If you log out now, they will be lost.')
              : t('Salinan tempat dan draf pada peranti ini akan dipadam.', 'The copy of your places and drafts on this device will be deleted.')
          }
          confirmText={t('Log keluar', 'Log out')}
          onConfirm={logout}
          onCancel={() => setLoggingOut(false)}
        />
      )}
    </div>
  );
};
