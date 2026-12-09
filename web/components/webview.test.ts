import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";

test("preview starts on the configured HTTPS domain", () => {
  const result = spawnSync(
    process.execPath,
    [
      "-e",
      `
    import React from 'react';
    import { renderToStaticMarkup } from 'react-dom/server';
    import Webview from './components/webview';
    console.log(renderToStaticMarkup(React.createElement(Webview, {codegroundId:'demo'})));
  `,
    ],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        NEXT_PUBLIC_CODEGROUND_DOMAIN: "example.test",
        NEXT_PUBLIC_CODEGROUND_SECURE: "true",
      },
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /src="https:\/\/app-demo.example.test"/);
  assert.match(result.stdout, /title="Application preview"/);
});
