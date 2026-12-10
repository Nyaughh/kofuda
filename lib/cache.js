// In-memory cache for warm function instances. If a refresh fails and an older
// value exists, the older value is served: a stale card beats an error card.
const store = new Map();
const MAX_ENTRIES = 500;

export async function cached(key, ttlMs, load) {
  const hit = store.get(key);
  if (hit?.value !== undefined && Date.now() - hit.at < ttlMs) return hit.value;
  if (hit?.pending) return hit.pending;

  const pending = (async () => {
    try {
      const value = await load();
      store.delete(key);
      store.set(key, { value, at: Date.now() });
      if (store.size > MAX_ENTRIES) store.delete(store.keys().next().value);
      return value;
    } catch (err) {
      if (hit?.value !== undefined) {
        // Keep the old value and wait a minute before trying again.
        store.set(key, { value: hit.value, at: Date.now() - ttlMs + 60_000 });
        return hit.value;
      }
      store.delete(key);
      throw err;
    }
  })();
  store.set(key, { ...hit, pending });
  return pending;
}

/** An error whose message is safe to show on a card. */
export class CardError extends Error {
  constructor(message, { cache = 0 } = {}) {
    super(message);
    this.public = true;
    this.cache = cache;
  }
}
