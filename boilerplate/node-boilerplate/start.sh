#!/bin/sh
set -eu
# The preview must not inherit the editor's signing key.
(
  unset CODEGROUND_TOKEN_KEY
  cd codeground
  exec npm run dev
) &
cd wss
exec node index.js
