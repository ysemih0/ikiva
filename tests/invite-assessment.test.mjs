import test from "node:test";
import assert from "node:assert/strict";
import { blank } from "../core/tr.mjs";
import { compare } from "../core/modes.mjs";
import {
  inviteQuestions,
  inviteReady,
  preferenceQuestions,
  inviteReport,
  unanswered,
} from "../core/invite-assessment.mjs";

const example = (keys) => ({
  ...blank,
  answers: Object.fromEntries(keys.map((key, i) => [key, { x: 2 + (i % 4) }])),
});

test("project assessment fills only the missing mode inputs and accepts complete saved answers", () => {
  const keys = ["13-6", "13-7", "13-9", "13-10"];
  assert.deepEqual(inviteQuestions(example([]), "project"), keys);
  assert.deepEqual(inviteQuestions(example(keys.slice(0, 3)), "project"), [
    "13-10",
  ]);
  assert(inviteReady(example(keys), "project"));
  assert.deepEqual(inviteQuestions(example(keys), "project"), []);
});

test("core values do not stand in for a mode-specific assessment", () => {
  const values = example(Array.from({ length: 10 }, (_, i) => "1-" + i));
  for (const mode of ["friend", "mind", "project"]) {
    assert(!inviteReady(values, mode));
    assert(inviteQuestions(values, mode).every((key) => !key.startsWith("1-")));
  }
  assert(!inviteQuestions(example([]), "romantic").includes("2-3"));
  assert.deepEqual(inviteQuestions(example([]), "bad-mode"), []);
});

test("each person can be ready while shared project coverage is too low for a score", () => {
  const a = example(["13-6", "13-7", "13-9", "13-10"]);
  const b = example([
    "13-0",
    "13-1",
    "13-2",
    "13-3",
    "13-4",
    "13-5",
    "13-9",
    "13-10",
  ]);
  assert(inviteReady(a, "project"));
  assert(inviteReady(b, "project"));
  assert.equal(compare(a, b, "project").score, null);
});

test("romantik davet tamamlanması beklentiye ve puana bağlı değil", () => {
  const keys = inviteQuestions(blank, "romantic");
  assert.equal(keys.length, 19);
  const p = example(keys);
  for (const entry of Object.values(p.answers)) entry.x = 1;
  assert.equal(compare(p, p, "romantic").coverage, 0);
  assert(inviteReady(p, "romantic"));
  assert.deepEqual(inviteQuestions(p, "romantic", true), []);
  assert.equal(preferenceQuestions(p).length, 9);
  p.answers["2-0"].want = 0;
  assert(!preferenceQuestions(p).includes("2-0"));
  p.answers["2-1"] = { x: 0, w: 1, want: 1 };
  assert.deepEqual(inviteQuestions(p, "romantic"), ["2-1"]);
  assert(!preferenceQuestions(p).includes("2-1"));
});

test("yanıtsızlar atlanan sorularla sınırlı kalır, sonraki yanıtlar tekrar açılmaz", () => {
  for (const mode of ["friend", "mind", "project", "romantic"]) {
    const keys = inviteQuestions(blank, mode);
    const p = example(keys.slice(1));
    assert.deepEqual(inviteQuestions(p, mode, true), [keys[0]]);
    delete p.answers[keys[2]];
    assert.deepEqual(unanswered(p, keys), [keys[0], keys[2]]);
  }
});

test("ortak eğilimler kişisel ve hassas maddeleri içermez, endeksi değiştirmez", () => {
  const p = example([
    "2-0",
    "2-1",
    "2-3",
    "4-1",
    "4-2",
    "4-4",
    "6-0",
    "7-3",
    "8-3",
    "9-3",
  ]);
  assert.deepEqual(inviteReport(p, p, "romantic").themes, []);
  const q = example(["2-0", "2-1", "2-2"]);
  const a = structuredClone(q);
  const { themes, ...result } = inviteReport(a, q, "romantic");
  assert.deepEqual(result, compare(a, q, "romantic"));
  assert.deepEqual(themes, [{ id: "goals", similar: true }]);
  a.answers["2-1"].x = 1;
  a.answers["2-2"].x = 1;
  assert.deepEqual(inviteReport(q, a, "romantic").themes, [
    { id: "goals", similar: false },
  ]);
  assert.deepEqual(inviteReport(q, a, "friend"), compare(q, a, "friend"));
});
