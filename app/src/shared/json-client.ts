/** Small, injectable GET/JSON client. Cache is in memory only. */
export class HttpRequestError extends Error {
  constructor(readonly status: number) {
    super('HTTP ' + status);
    this.name = 'HttpRequestError';
  }
}
export class ApiResponseError extends Error {
  constructor(message = 'API error') {
    super(message);
    this.name = 'ApiResponseError';
  }
}
export interface JsonClientOptions<T> {
  decode: (body: unknown) => T;
  ttl: (url: string) => number;
  timeoutMs: number;
  maxEntries: number;
  fetcher?: typeof fetch;
  now?: () => number;
}

export function createJsonClient<T>(options: JsonClientOptions<T>) {
  const {
    decode,
    ttl,
    timeoutMs,
    maxEntries,
    fetcher = (input, init) => fetch(input, init),
    now = Date.now,
  } = options;
  if (
    !Number.isInteger(maxEntries) ||
    maxEntries < 0 ||
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs <= 0
  ) {
    throw new RangeError('Invalid JSON client policy');
  }
  const pending = new Map<string, Promise<T>>();
  const memory = new Map<string, { data: T; expires: number }>();

  async function get(url: string): Promise<T> {
    const cached = memory.get(url);
    if (cached && cached.expires > now()) return cached.data;
    if (cached) memory.delete(url);
    const existing = pending.get(url);
    if (existing) return existing;

    const request = (async () => {
      const response = await fetcher(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new HttpRequestError(response.status);
      const data = decode(await response.json());
      const duration = ttl(url);
      if (duration > 0 && maxEntries > 0) {
        memory.set(url, { data, expires: now() + duration });
        while (memory.size > maxEntries) {
          const oldest = memory.keys().next().value;
          if (oldest === undefined) break;
          memory.delete(oldest);
        }
      }
      return data;
    })();
    pending.set(url, request);
    try {
      return await request;
    } finally {
      pending.delete(url);
    }
  }

  /** Evict completed cache entries only; never cancel shared in-flight requests. */
  function evict(matches: (url: string) => boolean): void {
    for (const url of memory.keys()) if (matches(url)) memory.delete(url);
  }
  return { get, evict };
}
