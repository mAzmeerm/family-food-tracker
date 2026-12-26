import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Download } from 'lucide-react';
import { Modal } from './Modal';
import { t } from '../utils/settings';

/** Not in TypeScript's DOM types. Chrome, Edge and Samsung Internet send it; Safari and Firefox do not. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let installPrompt: InstallPromptEvent | null = null;
let installed =
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const listeners = new Set<() => void>();

const update = (prompt: InstallPromptEvent | null) => {
  installPrompt = prompt;
  listeners.forEach((listener) => listener());
};

// Listens from the start, because the browser sends this once, often before the button is on screen.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  update(event as InstallPromptEvent);
});
window.addEventListener('appinstalled', () => {
  installed = true;
  update(null);
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

// An iPad says it is a Mac, but no Mac has a touch screen.
const isApple =
  /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(navigator.userAgent);

// Chrome offers the prompt only after 30 seconds on the page, so an early tap has to wait for it.
const PROMPT_WAIT_MS = 35_000;

const isInstalled = async () => {
  try {
    // Chrome on Android only. Looks for the app named in the manifest's related_applications.
    const apps = await (navigator as { getInstalledRelatedApps?: () => Promise<unknown[]> }).getInstalledRelatedApps?.();
    return !!apps?.length;
  } catch {
    return false;
  }
};

const STEPS = isApple
  ? [
      t('Buka laman ini dalam Safari.', 'Open this page in Safari.'),
      t('Tekan butang Kongsi (kotak dengan anak panah ke atas). Kalau tak nampak, tekan ••• dahulu.', 'Tap Share (a box with an arrow pointing up). If you can’t see it, tap ••• first.'),
      t('Pilih “Tambah ke Skrin Utama”, kemudian tekan Tambah.', 'Choose “Add to Home Screen”, then tap Add.'),
      t('Buka Jejak Makan dari Skrin Utama dan log masuk sekali lagi.', 'Open Jejak Makan from the Home Screen and sign in again.'),
    ]
  : [
      t('Buka laman ini dalam Chrome.', 'Open this page in Chrome.'),
      t('Tekan menu ⋮ di penjuru atas.', 'Tap the ⋮ menu in the top corner.'),
      t('Pilih “Pasang apl” atau “Tambah pada skrin utama”.', 'Choose “Install app” or “Add to Home screen”.'),
    ];

interface InstallDialogProps {
  ready: boolean;
  onInstall: () => void;
  onClose: () => void;
}

const InstallDialog: React.FC<InstallDialogProps> = ({ ready, onInstall, onClose }) => {
  const [state, setState] = useState<'waiting' | 'installed' | 'steps'>(
    'onbeforeinstallprompt' in window ? 'waiting' : 'steps'
  );

  useEffect(() => {
    let open = true;
    isInstalled().then((found) => open && found && setState('installed'));
    const timer = setTimeout(() => setState((current) => (current === 'waiting' ? 'steps' : current)), PROMPT_WAIT_MS);
    return () => {
      open = false;
      clearTimeout(timer);
    };
  }, []);

  const waiting = !ready && state === 'waiting';

  return (
    <Modal title={t('Pasang Jejak Makan', 'Install Jejak Makan')} onClose={onClose}>
      <div role="status" className="mt-3">
        {ready ? (
          <p>{t('Dah sedia. Tekan Pasang.', 'Ready. Tap Install.')}</p>
        ) : state === 'installed' ? (
          <p>{t('App ini dah ada dalam telefon kau. Buka Jejak Makan dari skrin utama atau senarai app.', 'This app is already on your phone. Open Jejak Makan from your home screen or app list.')}</p>
        ) : waiting ? (
          <p>{t('Tunggu sekejap, telefon kau sedang bersedia. Paling lama setengah minit.', 'One moment, your phone is getting ready. It takes half a minute at most.')}</p>
        ) : (
          <>
            <ol className="list-decimal space-y-2 pl-5">
              {STEPS.map((step) => <li key={step}>{step}</li>)}
            </ol>
            <p className="mt-4 text-sm text-muted">
              {t('Kalau dah dipasang, buka sahaja dari skrin utama.', 'Already installed? Just open it from your home screen.')}
            </p>
          </>
        )}
      </div>
      {ready || waiting ? (
        <div className="mt-5 grid gap-2">
          <button type="button" onClick={onInstall} disabled={!ready} className="btn btn-primary">
            {ready ? t('Pasang', 'Install') : t('Tunggu sebentar…', 'Please wait…')}
          </button>
          <button type="button" onClick={onClose} className="btn">{t('Batal', 'Cancel')}</button>
        </div>
      ) : (
        <button type="button" onClick={onClose} className="btn btn-primary mt-5 w-full">{t('Faham', 'Got it')}</button>
      )}
    </Modal>
  );
};

/** Opens the browser's own install prompt, or waits for it. Shows the steps only where there is none. */
export const InstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const prompt = useSyncExternalStore(subscribe, () => installPrompt);
  const hidden = useSyncExternalStore(subscribe, () => installed);
  const [open, setOpen] = useState(false);

  if (hidden || !(prompt || open || isApple || isAndroid)) return null;

  const install = () => {
    if (!prompt) return setOpen(true);
    setOpen(false);
    // The browser accepts each prompt only once.
    update(null);
    prompt.prompt().catch(() => setOpen(true));
  };

  return (
    <>
      <button type="button" onClick={install} className={`btn w-full ${className}`}>
        <Download size={20} aria-hidden="true" />
        {t('Pasang app', 'Install app')}
      </button>
      {open && <InstallDialog ready={!!prompt} onInstall={install} onClose={() => setOpen(false)} />}
    </>
  );
};
