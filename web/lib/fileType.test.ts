import assert from "node:assert/strict";
import { test } from "node:test";
import { getFileType } from "./fileType";
test("file modes support TypeScript, uppercase extensions, and plain text", () => {
  for (const [selectedFile, mode] of [
    ["app.ts", "typescript"],
    ["app.tsx", "javascript"],
    ["APP.PY", "python"],
    ["README", "text"],
    ["config.JSON", "json"],
  ])
    assert.equal(getFileType({ selectedFile }), mode);
});
