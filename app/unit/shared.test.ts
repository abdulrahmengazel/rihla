import { describe, expect, it, vi } from 'vitest';
import { createJsonClient, HttpRequestError } from '../src/shared/json-client';
import { readStored, writeStored, withStorageRollback } from '../src/shared/storage-contract';

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

describe('shared storage', () => {
  it('writes validated values and falls back on invalid reads', () => {
    const storage = memory();
    writeStored(storage, 'count', 0, isNumber, String);
    expect(readStored(storage, 'count', Number, isNumber, 7)).toBe(0);
    storage.setItem('count', 'bad');
    expect(readStored(storage, 'count', Number, isNumber, 7)).toBe(7);
    expect(() => writeStored(storage, 'count', NaN, isNumber, String)).toThrow();
  });

  it('compensates partial writes without clearing unrelated data', () => {
    const storage = memory();
    storage.setItem('count', '4');
    storage.setItem('other', 'keep');
    expect(() =>
      withStorageRollback(storage, ['count', 'extra'], () => {
        storage.setItem('count', '5');
        storage.setItem('extra', 'added');
        throw Error('quota');
      }),
    ).toThrow('restore-failed');
    expect(storage.getItem('count')).toBe('4');
    expect(storage.getItem('extra')).toBeNull();
    expect(storage.getItem('other')).toBe('keep');
  });
});

describe('shared JSON client', () => {
  it('deduplicates concurrent requests, expires and evicts entries', async () => {
    let now = 0;
    const fetcher = vi.fn(async () => Response.json({ ok: true }));
    const client = createJsonClient({
      decode: (body: unknown) => body,
      ttl: () => 10,
      timeoutMs: 1000,
      maxEntries: 2,
      fetcher,
      now: () => now,
    });
    await Promise.all([client.get('a'), client.get('a')]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    now = 10;
    await client.get('a');
    expect(fetcher).toHaveBeenCalledTimes(2);
    client.evict((key) => key === 'a');
    await client.get('a');
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('rejects HTTP errors without caching the failed response', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(Response.json('ready'));
    const client = createJsonClient({
      decode: (body: unknown) => body,
      ttl: () => 10,
      timeoutMs: 1000,
      maxEntries: 2,
      fetcher,
    });
    await expect(client.get('a')).rejects.toBeInstanceOf(HttpRequestError);
    await expect(client.get('a')).resolves.toBe('ready');
  });
});
