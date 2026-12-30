/* Parsed GLTF ownership stays here. A view holds a lease, never ownership. */
export function createModelCache({ capacity = 2, dispose } = {}) {
  if (!Number.isInteger(capacity) || capacity < 1) throw new TypeError('Positive cache capacity required.');
  if (typeof dispose !== 'function') throw new TypeError('A GLTF disposer is required.');
  const entries = new Map();
  const stats = { hits: 0, misses: 0, evictions: 0, disposed: 0, cancellations: 0 };
  let clock = 0;
  const abortError = () => new DOMException('Model request cancelled.', 'AbortError');

  function destroy(entry) {
    if (entry.disposed || !entry.value || entry.refs) return;
    entry.disposed = true;
    stats.disposed++;
    dispose(entry.value);
    entry.value = null;
  }
  function retire(entry, eviction = false) {
    if (entries.get(entry.key) === entry) entries.delete(entry.key);
    entry.retired = true;
    if (eviction) stats.evictions++;
    if (!entry.refs) {
      if (entry.status === 'pending') entry.controller.abort();
      destroy(entry);
    }
  }
  function trim(reserve = 0) {
    while (entries.size + reserve > capacity) {
      const candidates = [...entries.values()].filter((entry) => !entry.refs);
      candidates.sort((a, b) => a.used - b.used);
      if (!candidates.length) break; /* Active leases are never disposed. */
      retire(candidates[0], true);
    }
  }
  function release(entry) {
    entry.refs--;
    if (entry.refs < 0) throw new Error('Cache lease released twice.');
    if (!entry.refs && entry.status === 'pending') {
      stats.cancellations++;
      retire(entry);
    } else if (entry.retired) destroy(entry);
    trim();
  }
  function start(key, load) {
    trim(1);
    const entry = { key, refs: 0, used: ++clock, status: 'pending', value: null,
      retired: false, disposed: false, controller: new AbortController(), promise: null };
    entries.set(key, entry);
    entry.promise = Promise.resolve().then(() => load({ signal: entry.controller.signal })).then((value) => {
      if (!value || typeof value !== 'object') throw new TypeError('Model loader must return a GLTF object.');
      entry.value = value;
      entry.status = 'ready';
      if (entry.retired) destroy(entry);
      trim();
      return value;
    }, (error) => {
      entry.status = 'failed';
      retire(entry);
      throw error;
    });
    /* All consumers may abort while a non-cancellable parser is still running. */
    entry.promise.catch(() => {});
    return entry;
  }

  async function acquire(key, load, { signal } = {}) {
    if (typeof key !== 'string' || !key) throw new TypeError('A cache key is required.');
    if (typeof load !== 'function') throw new TypeError('A loader is required.');
    if (signal?.aborted) throw abortError();
    let entry = entries.get(key);
    const cacheHit = entry?.status === 'ready';
    if (entry) stats.hits++;
    else { stats.misses++; entry = start(key, load); }
    entry.refs++;
    entry.used = ++clock;
    let released = false;
    const releaseOnce = () => { if (!released) { released = true; release(entry); } };
    try {
      const value = await new Promise((resolve, reject) => {
        const abort = () => { releaseOnce(); reject(abortError()); };
        signal?.addEventListener('abort', abort, { once: true });
        entry.promise.then((result) => {
          signal?.removeEventListener('abort', abort);
          if (signal?.aborted || released) { releaseOnce(); reject(abortError()); }
          else resolve(result);
        }, (error) => {
          signal?.removeEventListener('abort', abort);
          releaseOnce(); reject(error);
        });
      });
      return { key, value, cacheHit, release: releaseOnce };
    } catch (error) { releaseOnce(); throw error; }
  }

  return {
    acquire,
    forget(key) { const entry = entries.get(key); if (entry) retire(entry); },
    clear() { for (const entry of [...entries.values()]) retire(entry); },
    snapshot() {
      return { capacity, resident: [...entries.values()].filter((e) => e.status === 'ready').length,
        pending: [...entries.values()].filter((e) => e.status === 'pending').length,
        leased: [...entries.values()].filter((e) => e.refs > 0).length,
        keys: [...entries.keys()], ...stats };
    },
  };
}
