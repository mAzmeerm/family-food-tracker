import React from 'react';
import { Loader2 } from 'lucide-react';
import { t } from '../utils/settings';

export const Loading: React.FC<{ message?: string }> = ({ message = t('Memuatkan…', 'Loading…') }) => (
  <div role="status" className="flex min-h-[60dvh] flex-1 flex-col items-center justify-center gap-3 p-6 text-muted">
    <Loader2 className="size-8 animate-spin text-brand" aria-hidden="true" />
    <p className="font-medium">{message}</p>
  </div>
);
