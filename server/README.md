# Project server

One Paragraph of project description goes here

## Getting Started

These instructions will get you a copy of the project up and running on your local machine for development and testing purposes. See deployment for notes on how to deploy the project on a live system.

## MakeFile

Run build make command with tests
```bash
make all
```

Build the application
```bash
make build
```

Run the application
```bash
make run
```
Create DB container
```bash
make docker-run
```

Shutdown DB Container
```bash
make docker-down
```

DB Integrations Test:
```bash
make itest
```

Live reload the application:
```bash
make watch
```

Run the test suite:
```bash
make test
```

Clean up binary from the last build:
```bash
make clean
```

## Security update requirements

Use Go 1.27.4 or later for the patched toolchain. The updated dependencies require
at least Go 1.26. Session JWTs now use the maintained `github.com/golang-jwt/jwt/v5`
library; signing keys, user fields, and token expiry remain compatible.

Run `go test ./...` with test-only `JWT_SECRET` and `CODEGROUND_TOKEN_SECRET`
values. CI also tests the codeground manager, web app, and Node/React templates.
The template images use Node.js 22 and install from their committed npm lockfiles.
