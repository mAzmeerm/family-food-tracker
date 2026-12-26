import { useEffect, useRef, useState } from 'react';
import { readDraft, removeDraft, writeDraft } from '../utils/drafts';

type Change<T> = Partial<T> | ((current: T) => Partial<T>);

/** Form state that survives leaving the page. Only what someone changed is kept. */
export const useDraft = <T extends object>(key: string, initial: T) => {
  const [saved] = useState(() => readDraft<T>(key));
  const [value, setValue] = useState<T>({ ...initial, ...saved });
  const [restored, setRestored] = useState(Boolean(saved));
  const changed = useRef(Boolean(saved));

  useEffect(() => {
    if (changed.current) writeDraft(key, value);
  }, [key, value]);

  const change = (next: Change<T>) => {
    changed.current = true;
    setValue((current) => ({ ...current, ...(typeof next === 'function' ? next(current) : next) }));
  };

  const discard = () => {
    changed.current = false;
    removeDraft(key);
  };

  const startOver = () => {
    discard();
    setValue(initial);
    setRestored(false);
  };

  return { value, change, discard, restored, startOver };
};
