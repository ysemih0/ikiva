// Fixed-window limiter with the same .limit({ key }) shape as Workers rate limit bindings.
export function limiter(limit, period) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.until <= now) hits.delete(k);
  }, 60000).unref();
  return {
    async limit({ key }) {
      const now = Date.now();
      let h = hits.get(key);
      if (!h || h.until <= now)
        hits.set(key, (h = { n: 0, until: now + period * 1000 }));
      h.n++;
      return { success: h.n <= limit };
    },
  };
}
