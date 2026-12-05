/** Infrastructure port: no browser global or application-domain dependency. */
export type StorageReader = Pick<Storage, 'getItem'>;
export type StorageWriter = Pick<Storage, 'setItem'>;
export type KeyValueStorage = StorageReader & StorageWriter & Pick<Storage, 'removeItem'>;
export type StorageCatalog = KeyValueStorage & Pick<Storage, 'length' | 'key'>;
export type Validator<T> = (value: unknown) => value is T;

export function readStored<T>(
  storage: StorageReader,
  key: string,
  decode: (raw: string) => unknown,
  valid: Validator<T>,
  fallback: T,
): T {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return fallback;
    const value = decode(raw);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writeStored<T>(
  storage: StorageWriter,
  key: string,
  value: T,
  valid: Validator<T>,
  encode: (value: T) => string,
): void {
  if (!valid(value)) throw Error('Invalid stored value: ' + key);
  storage.setItem(key, encode(value));
}

/**
 * Synchronous best-effort compensation for an explicitly declared set of keys.
 * Not a cross-tab lock or an IndexedDB transaction. Snapshot before mutations.
 * Never clears unrelated keys or masks an incomplete rollback.
 */
export function withStorageRollback(
  storage: KeyValueStorage,
  keys: Iterable<string>,
  mutate: () => void,
): void {
  const previous = new Map<string, string | null>();
  for (const key of keys) previous.set(key, storage.getItem(key));
  try {
    mutate();
  } catch {
    let incomplete = false;
    for (const [key, value] of previous) {
      try {
        if (storage.getItem(key) === value) continue;
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, value);
      } catch {
        incomplete = true;
      }
    }
    throw Error(incomplete ? 'rollback-incomplete' : 'restore-failed');
  }
}
