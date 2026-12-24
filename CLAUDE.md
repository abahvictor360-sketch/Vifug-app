# Vifug-app

Vifug-app is a variant of [vifug-lyrics](https://github.com/Letvicdoit/vifug-lyrics).
**Every change made in vifug-lyrics must also land here.** The two repos do not
share git history, so changes are ported by hand, not merged or cherry-picked.

## What differs from vifug-lyrics

- Vifug-app has only `packages/desktop`, `packages/web` and `packages/mobile`.
  It has no `packages/tablet`, `packages/tv`, `receiver/`, `blog-src/`, and no
  `packages/web/src/embedded/` (the tablet's in-app server).
- No TV cast (`electron/tvcast.ts`) and no Receiver beacon (`electron/beacon.ts`).
  Drop those parts of a change, and the menu items or text that mention them.
- App-only code to keep when porting: `web/lib/hosted.ts`,
  `web/lib/browser-secrets.ts`, `api/lib/pairing.ts`,
  `web/components/safe-guide.tsx` (the app's version of the margin guide).
- Versions are not bumped when porting. Changelog entries go under
  `## [Unreleased]` in `CHANGELOG.md`, adapted from the vifug-lyrics entry with
  tablet, TV and Receiver mentions removed.

## Porting a change

1. Read the vifug-lyrics commit (`git show <sha>` in a vifug-lyrics checkout).
2. Apply it here, adapting to this repo's code. Read the file here first: the
   same file often differs.
3. Run `bun run typecheck` in `packages/desktop` and `packages/web`, and the
   tests for files you touched.
4. Set `.sync/lyrics-ported` to the full SHA of the newest vifug-lyrics `main`
   commit now ported, in the same commit as the port.
5. Commit message: `Port from vifug-lyrics: <what changed>`.

The "Track vifug-lyrics changes" workflow (`.github/workflows/lyrics-sync.yml`)
checks vifug-lyrics daily and keeps an issue labelled `lyrics-sync` listing
whatever is still waiting.

## Homepage and guide go with every change

Every new feature or change people will notice also updates `docs/index.html`
(a feature card, FAQ answer or wording) and `docs/guide.html` (the section
that covers it), in the same
work, without asking first. New or changed sentences are then translated in
`docs/i18n/<lang>.json` for every language (run `tools/site-i18n-extract.cjs`
to find them).
