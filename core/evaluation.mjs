import { match } from "./model.mjs";
// Offline comparisons only. All strategies share the identical eligible pool.
export function benchmark(p, pool, random = Math.random) {
  const eligible = pool.flatMap(({ id, p: other }) => {
    const result = match(p, other);
    if (!result) return [];
    const simple = (a, b) =>
      [0, 1, 2, 3, 4, 5].reduce((s, i) => {
        const key = "2-" + i,
          x = a.answers[key];
        return s + Number(x?.w > 0 && x?.w < 3 && x.want === b.answers[key]?.x);
      }, 0);
    return [
      {
        id,
        random: random(),
        simple: simple(p, other) + simple(other, p),
        full: result.score ?? -1,
      },
    ];
  });
  const ranking = (mode) =>
    [...eligible]
      .sort((a, b) => b[mode] - a[mode] || a.random - b.random)
      .map((x) => x.id);
  return {
    random: ranking("random"),
    simple: ranking("simple"),
    full: ranking("full"),
  };
}
export function partition(pairs, holdoutUsers) {
  const sets = { test: [], train: [], excluded: [] };
  for (const pair of pairs) {
    const n =
      Number(holdoutUsers.has(pair.actor)) +
      Number(holdoutUsers.has(pair.peer));
    sets[["train", "excluded", "test"][n]].push(pair);
  }
  return sets;
}
export function quota(used, cap) {
  if (!Number.isFinite(cap) || cap <= 0 || !Number.isFinite(used) || used < 0)
    return "unknown";
  return used >= cap
    ? "stop"
    : used >= 0.95 * cap
      ? "critical"
      : used >= 0.85 * cap
        ? "reduce"
        : used >= 0.7 * cap
          ? "watch"
          : "normal";
}
