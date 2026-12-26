import React, { useState } from 'react';
import { Modal } from './Modal';
import { t } from '../utils/settings';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmText: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  message,
  confirmText,
  onConfirm,
  onCancel,
}) => {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await onConfirm();
    } catch (err) {
      console.error(`${confirmText} failed:`, err);
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onCancel} busy={busy}>
      <p className="mt-2 mb-5">{message}</p>
      {failed && <p role="alert" className="error mb-4">{t('Tak berjaya. Semak internet dan cuba lagi.', 'That didn’t work. Check your connection and try again.')}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={onCancel} disabled={busy} className="btn sm:order-first">{t('Batal', 'Cancel')}</button>
        <button type="button" onClick={handleConfirm} disabled={busy} className="btn btn-danger order-first sm:order-last">
          {busy ? t('Tunggu sebentar…', 'Please wait…') : confirmText}
        </button>
      </div>
    </Modal>
  );
};
