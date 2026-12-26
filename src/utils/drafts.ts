const PREFIX = 'draft:';

export const readDraft = <T>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null');
  } catch {
    return null;
  }
};

export const writeDraft = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked. The form still works, it just is not kept.
  }
};

export const removeDraft = (key: string): void => {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // Nothing was kept, so there is nothing to remove.
  }
};

export const clearDrafts = (): void => {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch {
    // Same as above.
  }
};

const SENT = 'sent:';

interface Sent {
  docId: string;
  draftKey: string;
  value: unknown;
  /** Where the draft can be opened again. */
  path: string;
  /** For an edit: when the server's copy last changed before it. Left out for something new. */
  before?: number;
}

/** Keeps a copy until the server accepts the save, and turns it back into a draft if it does not. */
export const keepUntilSaved = (sent: Sent, saved: Promise<unknown>): void => {
  // A new place and a later edit of it share one copy. A visit and an edit of its review do not.
  const key = `${SENT}${sent.docId}:${sent.draftKey.split(':')[0]}`;
  const earlier = readDraft<Sent>(key);
  // Still unanswered, so keep how it started: if it was new, it has to be added again, not edited.
  const copy: Sent = earlier
    ? { ...sent, draftKey: earlier.draftKey, path: earlier.path, before: earlier.before }
    : sent;
  writeDraft(key, copy);

  // A later save may have replaced this copy. Then it is up to that one.
  const isLatest = () => JSON.stringify(readDraft(key)) === JSON.stringify(copy);
  saved.then(
    () => isLatest() && removeDraft(key),
    () => isLatest() && restoreSent(key, copy),
  );
};

const restoreSent = (key: string, { draftKey, value }: Sent): boolean => {
  // Never replace a newer draft. This copy then waits for the next time the app opens.
  if (readDraft(draftKey)) return false;
  writeDraft(draftKey, value);
  removeDraft(key);
  return true;
};

/** Saves from an earlier visit whose answer never arrived because the app was closed. */
export const readSentKeys = (): string[] => {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX + SENT))
      .map((key) => key.slice(PREFIX.length));
  } catch {
    return [];
  }
};

/**
 * Call once the server's own list is here. `changedAt` gives when a record last changed, or null
 * when there is none. Returns where to reopen a save that was refused, if any.
 */
export const settleSent = (keys: string[], changedAt: (docId: string) => number | null): string | null => {
  let path: string | null = null;
  for (const key of keys) {
    const sent = readDraft<Sent>(key);
    if (!sent) continue;
    // Something new was refused if it is missing. An edit was refused if nothing changed.
    const refused = changedAt(sent.docId) === (sent.before ?? null);
    if (!refused) removeDraft(key);
    else if (restoreSent(key, sent)) path ??= sent.path;
  }
  return path;
};
