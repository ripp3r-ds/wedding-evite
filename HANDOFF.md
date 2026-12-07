# Handoff: post-wedding story site

Read `AGENTS.md` first (it is the source of truth for pitfalls), then `README.md` (what the site does).
This file is the project log: what changed, what is unverified, and what to do next.

## State (as of 2026-12-07)

- The work shipped as `b23b02c`, merged to `main` via PR #13 (`27c32bc`). **`main` auto-deploys to the URL
  the QR code on the couple's resin frame points at, and that frame cannot be changed.** So `/` must keep working forever.
  Work on a branch, never push to `main` without being asked.
- `/` is the wedding story. `/invitation` is the archived original invitation.
- Checks before finishing any change: `npm run lint && npx tsc --noEmit && npm run build`.
  On this Windows machine PowerShell blocks `npx.ps1`/`npm.ps1`; use `npx.cmd` / `npm.cmd`.

## What changed (v1)

| Area | Change |
|---|---|
| Routes | Old `app/page.tsx` moved to `app/invitation/page.tsx` (calendar buttons hidden after `CELEBRATIONS_END`; link back to the story). New `app/page.tsx` is the story. `app/invitation/layout.tsx` keeps the invitation's own link preview + `noindex`. |
| Root metadata | `app/layout.tsx` now describes the story, `noindex`, OG image `/images/story/og.jpg` (1200x630, cut from wedding photo `0U7A9104`). |
| Opening | `wedding-opening.tsx` got `variant="story"`: same acts and timings, no scratch card, "MARRIED ON" date panel, `MarriedFor` count-up instead of `Countdown`, real-photo backdrop at 0.3 opacity. `WaxSeal` got a `label` prop. |
| Chapters | `lib/story-chapters.ts` (data, `as const`): engagement, haldi-kalyani, haldi-rithwik, wedding, vratham, reception, plus the `thanks` stop. `story-chapter.tsx` renders each (hero oval, card, video, gallery, links). |
| New components | `story-gallery.tsx` (justified wall + swipe lightbox), `story-video.tsx` (tap-to-load, pauses off-screen, ducks music), `story-thanks.tsx` (thank-you, guest upload link, wishes, album list), `married-for.tsx`. |
| Portraits | `WeddingPortrait` accepts `src` (real photos) and new scenes `engagement`, `vratham`. |
| Artefacts | New `petal` (engagement) and `leaf` (vratham) kinds. New scene themes + oval rings in `globals.css` (`engagement` rosewood/rose gold, `vratham` mango green). |
| Music | `music-toggle.tsx` exports `setMusicDucked()`; film playback fades the track out and restores it (unless the guest had paused). |
| Wishes | `lib/wishes.ts` + `scripts/google-apps-script.gs` (adds `doGet?action=wishes`, a `Wishes` sheet with an Approved checkbox, honeypot, length caps, formula-injection guard, hourly burst guard, 60s cache). |
| Media pipeline | `scripts/story-photos.json` (picks + one hero per chapter) -> `scripts/build-story-photos.mjs` -> `public/images/story/**`, `public/images/story/og.jpg`, generated `lib/story-photos.ts` (never hand-edit). `scripts/encode-story-videos.mjs` -> `public/videos/*` (720p, ~5-6 MB, needs ffmpeg). `scripts/contact-sheet.mjs` builds an HTML photo picker outside the repo. |

Content decisions the couple made: arranged marriage, so no "how we met" narrative; chronological day-by-day story.
Dates: Engagement 16 Oct (Andukuru, Guntur), both Haldis 28 Oct (Kalyani morning, Rithwik evening), Wedding 29 Oct 10:30 PM,
Vratham 30 Oct morning, Reception 30 Oct evening. Only the Engagement and Wedding glimpses play inline; all long films link to Google Photos.
Album/film/guest-upload URLs live in `lib/story-chapters.ts`.

## v2: visual refresh (uncommitted, on `feature/post-wedding-story`)

The flat per-scene gradients, laid-line texture and full-height gold frame made the story look dated, the next
button jumped past most of each multi-screen chapter, and the last gallery row left a gap. Now, scoped to
`.story-chapter` / `.story-thanks` (the invitation is untouched):
- One fixed backdrop (`story-backdrop.tsx`): the current chapter's photo, multiplied with a scene tint and shaded,
  crossfading between chapters. Sections are transparent and no longer fade in as a whole (that showed the bare page).
- Free scrolling: the next button only appears on the welcome ("Our story"); a thin gold progress line replaces it.
- Balanced justified gallery rows (every row full width, no gap); tiles rise in as they enter.
- Card translucent; hero oval larger (36dvh, capped so the 1 / 1.15 ratio holds); simpler film frame; pill buttons.
  Footer line now in the couple's voice.
- Judgement values to tune on a phone: tints in `.story-backdrop-layer[data-scene]`, the shade stops
  (.7 / .3 / .25 / .78), `ROW_RATIO` 2.5, card opacity .7-.82. Measured backdrop luminance mid-screen is 0.11-0.24.
- Backdrops default to each chapter's hero; set `backdrop` in `lib/story-chapters.ts` to use a different photo.

## Not verified / needs the couple or a real device

1. **Wishes are untested against the real Apps Script.** Only a mock endpoint was used. Required: paste the new
   `google-apps-script.gs`, deploy a **new version** of the existing web app (URL unchanged), set
   `NEXT_PUBLIC_GOOGLE_SCRIPT_URL` on the host (inlined at build time, so redeploy after setting). Until then the box says "opens very soon".
   After setup: submit a real wish, tick Approved in the `Wishes` sheet, confirm it appears within ~1 minute.
2. **Telugu text** unconfirmed by a native reader: స్వాగతం, నిశ్చితార్థం, వ్రతం (least sure), ధన్యవాదాలు.
3. **Copy** in `lib/story-chapters.ts` was written without the couple's input. Vratham has no `place` (unknown). Do not invent facts.
4. **Real-phone check** never done (only headless Edge at 390x844 and 1280x800). Look at: hero `heroPosition` crops
   (landscape heroes are derived; judge by eye), the 3.6 s welcome hold, backdrop opacity 0.3, vratham leaf ring, engagement ring.
5. **Link preview**: WhatsApp caches old previews; the new OG card may take time to appear. Verify with a fresh share.
6. Inline video playback on iOS Safari and Android Chrome not tested on hardware.

## Known issues / rough edges

- `next dev` is slow to load the many lazy gallery images (screenshots in dev showed blank tiles); production build is fine. Verify with `npm run build && npm run start`.
- Pre-existing, left alone: React hydration warning #418 under `prefers-reduced-motion` (same on `/invitation`); `/favicon.ico` 404.
- Gallery tiles use `sizes="(max-width: 640px) 60vw, 280px"`; lightbox images use `sizes="100vw"` (fine, but heavy on large desktops).
- The hero for Kalyani's Haldi is a tight, wet-face moment; the couple may want a different hero (edit `scripts/story-photos.json` + `heroPosition`, rerun the build script).

## Suggested next steps (priority order)

1. Get the Apps Script deployed and the env var set; test wishes end to end (item 1 above).
2. Couple reviews on a phone: copy, Telugu, hero crops, photo selection. Apply edits (copy in `lib/story-chapters.ts`; photos via manifest + build script).
3. Confirm the share/QR link preview on WhatsApp; if the old card is cached, consider a cache-busting query on `og.jpg` in `app/layout.tsx`.
4. Optional polish if wanted: a small footer date/venue block for Engagement/Vratham venues; per-chapter photo counts (currently 10-15 each); a second pass on the welcome timing.
5. Optional: add `favicon` (removes the 404) and fix the reduced-motion hydration warning at its source in the landing/countdown code.
6. Keep the invitation at `/invitation` intact; do not delete it (the couple asked to keep it).

## Direction / guardrails

- Mobile-first, restrained, traditional Telugu card feel. One decorative ring per scene. Reuse the existing design system in `app/globals.css`; no utility classes, no new UI libraries.
- Do not retime landing acts in isolation (see AGENTS.md "The landing acts").
- Never commit camera originals or 4K videos; only the curated outputs in `public/`. Originals live in `C:\Users\v-saiyenu\Downloads\Marriage\` (15 GB, local only).
- Copy rules: couple's voice, no em dashes, plain English event names, nothing about alcohol or non-vegetarian food.
- Debug aids that were used and are not in the repo: a headless Edge via `playwright-core` (Edge at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`), and a 15-line Node mock of the Apps Script (GET `?action=wishes` returns a `wishes` array, POST logs the body). Recreate as needed.
