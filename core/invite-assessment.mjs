import { compare, modeIds } from "./modes.mjs";
import { categories } from "./model.mjs";
import { modular, sections } from "./tr.mjs";

const ids = (g, is = sections[g].map((_, i) => i)) =>
  is.map((i) => g + "-" + i);
const facets = (g, names) =>
  ids(
    g,
    modular[g].flatMap(([, name], i) => (names.includes(name) ? [i] : [])),
  );

// Shared starting sets are independent of the answers' values. Never manufacture a
// prediction or require someone to vary their answers to complete a questionnaire.
const starter = {
  friend: [...ids(12, [0, 1, 2, 3, 4, 5, 6, 7]), ...ids(10, [0, 1, 2, 3])],
  mind: facets(7, ["open", "nfc"]),
  project: facets(13, ["time", "horizon", "speed", "plan"]),
  romantic: [
    ...ids(1),
    ...ids(2, [0, 1, 2]),
    ...ids(4, [1, 2, 0, 7]),
    ...ids(5, [6, 5]),
  ],
};
const isMode = (mode) => modeIds.includes(mode);
export const validInviteQuestion = (mode, key) =>
  isMode(mode) && starter[mode].includes(key);

export const unanswered = (p, keys) => keys.filter((k) => !p.answers[k]?.x);

// A different completed combination of modules can already support the model.
// Only ask for the common starting set if the actual pair lacks overlap.
export const inviteReady = (p, mode) =>
  isMode(mode) &&
  (!unanswered(p, starter[mode]).length || compare(p, p, mode).score != null);

export function inviteQuestions(p, mode, common = false) {
  if (!isMode(mode) || (!common && inviteReady(p, mode))) return [];
  return unanswered(p, starter[mode]);
}

// Preference editing is a separate, voluntary task. Zero is a deliberate "no preference".
export function preferenceQuestions(p) {
  return starter.romantic.filter(
    (k) => !k.startsWith("1-") && p.answers[k]?.x && p.answers[k].want == null,
  );
}

// Only confirmed invitations receive these unscored conversation cues. No question
// ids, individual answers, directions, private scales or sensitive preferences.
export function inviteReport(a, b, mode, tx) {
  const result = compare(a, b, mode, tx);
  if (mode !== "romantic") return result;
  const themes = categories.flatMap(({ id, keys }) => {
    if (id === "values") return [];
    const common = keys.filter(
      (k) => k !== "2-3" && k !== "4-4" && a.answers[k]?.x && b.answers[k]?.x,
    );
    if (common.length < 3) return [];
    const close = common.filter(
      (k) =>
        Math.abs(a.answers[k].x - b.answers[k].x) <= (id === "goals" ? 0 : 1),
    );
    return [{ id, similar: close.length > common.length / 2 }];
  });
  return { ...result, themes };
}
