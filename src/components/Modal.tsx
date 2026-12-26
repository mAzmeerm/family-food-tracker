import React, { useId, useLayoutEffect, useRef } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  busy?: boolean;
  children: React.ReactNode;
}

/** The browser's own dialog: keeps focus inside, closes with Esc and returns focus afterwards. */
export const Modal: React.FC<ModalProps> = ({ title, onClose, busy = false, children }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-hairline bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink sm:m-auto sm:max-w-md sm:rounded-3xl sm:p-6"
    >
      <h2 id={titleId} className="text-2xl font-bold tracking-tight">{title}</h2>
      {children}
    </dialog>
  );
};
