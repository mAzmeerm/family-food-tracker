import React, { useEffect, useState } from 'react';

let show: (message: string) => void = () => {};
export const toast = (message: string) => show(message);

export const Toast: React.FC = () => {
  const [message, setMessage] = useState('');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    show = (text) => {
      setMessage(text);
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(''), 3000);
    };
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm md:bottom-6">
      {message && <p className="rounded-xl bg-ink px-4 py-3 text-white shadow-lg shadow-ink/20">{message}</p>}
    </div>
  );
};
