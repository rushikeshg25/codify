import assert from "node:assert/strict";
import { test } from "node:test";
import { updateDrafts, pendingDrafts } from "./editor-draft";

test("empty file edits are queued with their original path", () => {
  let state = updateDrafts(
    {},
    { type: "loaded", file: "a.ts", content: "hello" },
  );
  state = updateDrafts(state, { type: "edited", file: "a.ts", content: "" });
  state = updateDrafts(state, {
    type: "loaded",
    file: "b.ts",
    content: "second",
  });
  assert.deepEqual(pendingDrafts(state), [
    ["a.ts", { content: "", sentContent: "hello" }],
  ]);
});
test("late loads and earlier sends cannot overwrite newer edits", () => {
  let state = updateDrafts(
    {},
    { type: "loaded", file: "a", content: "original" },
  );
  state = updateDrafts(state, { type: "edited", file: "a", content: "newer" });
  state = updateDrafts(state, { type: "loaded", file: "a", content: "stale" });
  state = updateDrafts(state, { type: "sent", file: "a", content: "older" });
  assert.equal(state.a.content, "newer");
  assert.equal(pendingDrafts(state).length, 1);
  state = updateDrafts(state, { type: "sent", file: "a", content: "newer" });
  assert.equal(pendingDrafts(state).length, 0);
});
test("files cannot be edited before loading, including special object keys", () => {
  assert.deepEqual(
    updateDrafts({}, { type: "edited", file: "a", content: "x" }),
    {},
  );
  const state = updateDrafts(
    {},
    { type: "loaded", file: "__proto__", content: "safe" },
  );
  assert.equal(state["__proto__"].content, "safe");
});

test("reopening an unchanged file refreshes external edits", () => {
  let state = updateDrafts(
    {},
    { type: "loaded", file: "a", content: "original" },
  );
  state = updateDrafts(state, {
    type: "loaded",
    file: "a",
    content: "terminal edit",
    previousContent: "original",
  });
  assert.equal(state.a.content, "terminal edit");
  assert.equal(pendingDrafts(state).length, 0);
});

test("a refresh cannot replace an edit sent after the request began", () => {
  let state = updateDrafts(
    {},
    { type: "loaded", file: "a", content: "original" },
  );
  state = updateDrafts(state, { type: "edited", file: "a", content: "new" });
  state = updateDrafts(state, { type: "sent", file: "a", content: "new" });
  state = updateDrafts(state, {
    type: "loaded",
    file: "a",
    content: "stale",
    previousContent: "original",
  });
  assert.equal(state.a.content, "new");
});
