import React, { useState, useSyncExternalStore } from 'react';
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

/** Installs straight away where the browser allows it. Elsewhere, shows how to do it by hand. */
export const InstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const prompt = useSyncExternalStore(subscribe, () => installPrompt);
  const hidden = useSyncExternalStore(subscribe, () => installed);
  const [showSteps, setShowSteps] = useState(false);

  if (hidden || !(prompt || isApple || isAndroid)) return null;

  const handleClick = () => {
    if (!prompt) return setShowSteps(true);
    // The browser accepts each prompt only once.
    update(null);
    prompt.prompt().catch(() => setShowSteps(true));
  };

  const steps = isApple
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

  return (
    <>
      <button type="button" onClick={handleClick} className={`btn w-full ${className}`}>
        <Download size={20} aria-hidden="true" />
        {t('Pasang app', 'Install app')}
      </button>
      {showSteps && (
        <Modal title={t('Pasang Jejak Makan', 'Install Jejak Makan')} onClose={() => setShowSteps(false)}>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className="mt-4 text-sm text-muted">
            {t('Kalau dah dipasang, buka sahaja dari skrin utama.', 'Already installed? Just open it from your home screen.')}
          </p>
          <button type="button" onClick={() => setShowSteps(false)} className="btn btn-primary mt-5 w-full">{t('Faham', 'Got it')}</button>
        </Modal>
      )}
    </>
  );
};
