import React, { useEffect, useState } from 'react';

interface Message {
  text: string;
  action?: { label: string; run: () => void };
  duration?: number;
}

let show: (message: Message) => void = () => {};
export const toast = (text: string, options: Omit<Message, 'text'> = {}) => show({ text, ...options });

/** Saves finish on this device at once. This speaks up only if the server later refuses one. */
export const warnIfRefused = (saved: Promise<unknown>, text: string, action?: Message['action']) => {
  saved.catch((err) => {
    console.error(text, err);
    toast(text, { action, duration: 10_000 });
  });
};

export const Toast: React.FC = () => {
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    show = (next) => {
      setMessage(next);
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(null), next.duration ?? 3000);
    };
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm">
      {message && (
        <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-ink px-4 py-1 text-surface shadow-lg shadow-black/20">
          <p className="py-2">{message.text}</p>
          {message.action && (
            <button
              type="button"
              onClick={() => {
                message.action!.run();
                setMessage(null);
              }}
              className="pointer-events-auto min-h-11 shrink-0 px-2 font-bold text-peach"
            >
              {message.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
