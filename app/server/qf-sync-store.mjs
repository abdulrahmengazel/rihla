// Server-only persistence adapter for a durable filesystem (not ephemeral serverless /tmp).
import { readFile, writeFile, rename, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

export function validateSnapshot(snapshot) {
  if (snapshot?.resource_group !== 'mushafs' || snapshot.resource_id !== 19 || !Array.isArray(snapshot.records)) throw Error('Invalid snapshot');
  const pages = new Set();
  for (const row of snapshot.records) {
    if (row.record_type === 'mushaf_page') {
      if (!Number.isInteger(row.page_number) || row.page_number < 1 || row.page_number > 604 || pages.has(row.page_number)) throw Error('Invalid page');
      pages.add(row.page_number);
    }
  }
  if (pages.size !== 604) throw Error('Incomplete snapshot');
  const populated = new Set();
  for (const row of snapshot.records) {
    if (row.record_type !== 'mushaf_word') continue;
    if (!pages.has(row.page_number) || !Number.isInteger(row.line_number) || row.line_number < 1 || row.line_number > 15 || typeof row.text !== 'string' || !row.text.trim()) throw Error('Invalid word');
    populated.add(row.page_number);
  }
  if (populated.size !== 604) throw Error('Incomplete word coverage');
}
function validateState(state) {
  if (state?.schema !== 1 || typeof state.token !== 'string' || !state.token.trim()) throw Error('Invalid checkpoint');
  validateSnapshot(state.snapshot);
}
export function createFileSyncStore(filename) {
  if (!filename) throw Error('Durable storage path required');
  const path = resolve(filename);
  let queue = Promise.resolve();
  return {
    async load() {
      let raw;
      try { raw = await readFile(path, 'utf8'); }
      catch (error) { if (error.code === 'ENOENT') return null; throw error; }
      const state = JSON.parse(raw);
      validateState(state);
      return state;
    },
    save(state) {
      const serialized = JSON.stringify(state);
      validateState(JSON.parse(serialized));
      const task = queue.then(async () => {
        await mkdir(dirname(path), { recursive: true, mode: 0o700 });
        const temp = path + '.' + randomUUID() + '.tmp';
        try {
          await writeFile(temp, serialized, { mode: 0o600, flag: 'wx', flush: true });
          await rename(temp, path);
        } finally { await rm(temp, { force: true }); }
      });
      queue = task.catch(() => {});
      return task;
    }
  };
}
