import { compare, modeIds } from "./modes.mjs";
import { categories } from "./model.mjs";
import { group, modular, sections } from "./tr.mjs";

const ids = (g, is = sections[g].map((_, i) => i)) =>
  is.map((i) => g + "-" + i);
const facets = (g, names) =>
  ids(
    g,
    modular[g].flatMap(([, name], i) => (names.includes(name) ? [i] : [])),
  );

// Starting points for eliciting existing model inputs, not scoring rules. Completing the
// same starting sections gives a new pair an overlapping basis for a comparison.
const sectionsByMode = {
  friend: [
    ids(12, [0, 1, 2, 3, 4, 5, 6, 7]),
    ids(10, [0, 1, 2, 3]),
    ids(5, [0, 1, 2, 12]),
    ids(11),
    ids(10),
    ids(12),
    ids(1),
    ids(3),
  ],
  mind: [
    facets(7, ["open", "nfc"]),
    ids(7),
    ids(12, [0, 1, 2, 3, 4, 5, 6, 9, 10]),
    ids(3),
  ],
  project: [facets(13, ["time", "horizon", "speed", "plan"]), ids(13), ids(12)],
  romantic: [
    ids(1),
    ids(2, [0, 1, 2]),
    ...categories
      .filter((x) => !["values", "goals"].includes(x.id))
      .map((x) => x.keys),
    ids(2),
  ],
};
const isMode = (mode) => modeIds.includes(mode);
export const validInviteQuestion = (mode, key) =>
  isMode(mode) &&
  key !== "2-3" &&
  sectionsByMode[mode].some((part) => part.includes(key));

// Evaluate only one's own existing answers against oneself to derive readiness, never a
// displayed score. The actual pair's coverage still has to be checked after both approve.
export const inviteReady = (p, mode) =>
  isMode(mode) && compare(p, p, mode).score != null;

export function inviteQuestions(p, mode, extend = false) {
  if (!isMode(mode)) return [];
  if (!extend && inviteReady(p, mode)) return [];
  const hypothetical = { ...p, answers: { ...p.answers } };
  const keys = [];
  for (const part of sectionsByMode[mode]) {
    for (const key of part) {
      if (!validInviteQuestion(mode, key) || keys.includes(key)) continue;
      const g = group(key);
      const r = p.answers[key];
      const needsPreference =
        !extend && mode === "romantic" && g >= 2 && !r?.want;
      if (r?.x && !needsPreference) continue;
      keys.push(key);
      // A private, transient estimate only selects a short question set. No placeholder
      // answers are written; the model will run again on what the person actually chose.
      const x = r?.x || (g === 2 ? 1 : 2 + (Number(key.split("-")[1]) % 4));
      hypothetical.answers[key] = {
        ...r,
        x,
        ...(mode === "romantic" && g >= 2 && !r?.want ? { want: x, w: 1 } : {}),
      };
    }
    if (!extend && keys.length && inviteReady(hypothetical, mode)) break;
  }
  return keys;
}
