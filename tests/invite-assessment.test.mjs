import test from "node:test";
import assert from "node:assert/strict";
import { blank } from "../core/tr.mjs";
import { compare } from "../core/modes.mjs";
import { inviteQuestions, inviteReady } from "../core/invite-assessment.mjs";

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
