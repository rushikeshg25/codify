This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Validation

Install the locked dependencies with `bun install --frozen-lockfile`. Run
`bun test` for login and signup schema/resolver checks, `bunx tsc --noEmit` for
type checking, and `bun run build` for the production build.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Preview and editor behavior

`lib/config.ts` is the source of the preview/API/WebSocket URLs. Set
`NEXT_PUBLIC_CODEGROUND_DOMAIN` and `NEXT_PUBLIC_CODEGROUND_SECURE=true` at build
time for HTTPS deployments. The initial preview and refresh use the same URL.

The editor keeps drafts by file for the current workspace session. A late file
response cannot overwrite another selection, loading files are read-only, and
failed loads expose Retry. Empty files are valid edits. Changes wait three
seconds before sending; disconnected drafts remain in memory and resume when the
socket reconnects. Reopening a file without queued edits reloads external changes from the server.
A response can replace only the unchanged draft that requested it. Switching files keeps unsent drafts, and closing the browser
with queued changes triggers a warning where the browser supports it. Reloading
or leaving the workspace can still discard in-memory drafts. The current server
protocol has no write acknowledgment, so **sent** does not guarantee persistence.

All advertised Ace language modes are bundled; `.ts` uses TypeScript, uppercase
extensions are accepted, and unknown files use plain text. `bun test` covers
preview configuration, draft isolation, empty edits, and mode selection in
addition to the authentication tests. Backend, pod startup, and actual disk
persistence require a running Codeground environment and separate verification.
