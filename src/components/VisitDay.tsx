import React from 'react';
import { toDayInput } from '../utils/helpers';
import { t } from '../utils/settings';

/** The day of the meal, as YYYY-MM-DD. */
export const VisitDay: React.FC<{ value: string; onChange: (day: string) => void }> = ({ value, onChange }) => {
  const today = toDayInput(new Date());
  const yesterday = toDayInput(new Date(Date.now() - 86_400_000));

  return (
    <div role="group" aria-label={t('Bila makan', 'Day of the meal')} className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={value === today} onClick={() => onChange(today)} className="btn">{t('Hari ini', 'Today')}</button>
      <button type="button" aria-pressed={value === yesterday} onClick={() => onChange(yesterday)} className="btn">{t('Semalam', 'Yesterday')}</button>
      <input
        type="date"
        aria-label={t('Tarikh lain', 'Another date')}
        max={today}
        value={value}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="field min-h-11 w-auto flex-1 py-1.5"
      />
    </div>
  );
};
