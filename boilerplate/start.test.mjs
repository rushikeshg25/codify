import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

for (const template of ["node", "react"]) {
  test(`${template} starts both processes and only the editor inherits the key`, (t) => {
    const root = mkdtempSync(join(tmpdir(), "codify-test-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    for (const dir of ["codeground", "wss"]) mkdirSync(join(root, dir));
    for (const command of ["npm", "node"]) {
      writeFileSync(join(root, command), `#!/bin/sh
echo "$(basename "$PWD") ${command} $* \${CODEGROUND_TOKEN_KEY-unset}"
`, { mode: 0o755 });
    }
    const script = new URL(`./${template}-boilerplate/start.sh`, import.meta.url);
    const stdout = execFileSync("sh", [fileURLToPath(script)], {
      cwd: root,
      env: { PATH: root + ":" + process.env.PATH, CODEGROUND_TOKEN_KEY: "fixture" },
      encoding: "utf8",
      timeout: 5000,
    });
    assert.deepEqual(stdout.trim().split("\n").sort(), [
      "codeground npm run dev unset",
      "wss node index.js fixture",
    ]);
  });
}
