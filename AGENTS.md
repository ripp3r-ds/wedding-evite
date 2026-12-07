<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Working on this site

A single-page wedding site for Rithwik & Kalyani, opened almost entirely on
phones via a WhatsApp link or the QR code on their keepsake frame. **Design
mobile-first and check narrow, short viewports before anything else.** The
intended feel is a posh, traditional South Indian (Telugu) invitation card, so
err towards restraint and craft over extra effects.

The wedding is over. `/` is the **wedding story** (photographs, two inline films,
links to the Google Photos albums, a wishes box). The original invitation is kept
at `/invitation`. **`main` auto-deploys to the live URL the QR code points at, so
work on a branch and never push to `main` without being asked.**

`README.md` documents what the site *does*. This file covers what tends to go wrong
when changing it.

## Shape of the code

- `app/page.tsx` — the story: scroll container, locked-until-welcome gate, the
  "Our story" button on the welcome, the fixed backdrop and the reading-progress
  line. Chapter data lives in `lib/story-chapters.ts`.
- `app/invitation/page.tsx` — the original invitation (event array, ceremony cards,
  RSVP form, scroll container). Its metadata is in `app/invitation/layout.tsx`.
- `app/components/wedding-opening.tsx` — the landing act state machine, shared by
  both pages (`variant="story"` for the story).
- `app/components/story-*.tsx`, `married-for.tsx` — chapter cards, gallery and
  lightbox, inline video, thank-you and wishes, the count-up.
- `app/globals.css` — the entire visual system, hand-written, ~3000 lines. Add
  styles here, in the existing commented section that matches (`act 1: the seal`,
  `portraits`, `the card`, `STORY CHAPTERS`, …).

Tailwind v4 is imported at the top of `globals.css`, but the project does not style
with utility classes — every component uses semantic class names resolved in that
file. Follow that. Note that because Tailwind *is* loaded, a stray utility-looking
class name in markup will silently take effect and fight the hand-written rules.

Animation is `framer-motion`. There is no component library and no CSS-in-JS.

## The landing acts

`wedding-opening.tsx` drives a `data-act` attribute on `.landing`, and most landing
CSS is written as `.landing[data-act="..."] …`. The acts are
`sealed → unsealing → announcing → revealed`.

Two things about this are deliberate and easy to break:

- **`announcing` mounts the background photo, the names and the scratch card all at
  once.** There used to be a separate `scratching` act, and splitting them back out
  reintroduces a visible stall where the user stares at an empty stage.
- **`revealed` does not immediately mount the hero portrait and countdown.** A
  `heroReady` flag delays them until the scratch panel has finished its exit
  animation. Mounting them while the panel still occupies space makes the whole
  stage squeeze and snap back.

Act timings are tuned against each other — the door-flap swing, the seal fade-out
and the `unsealing → announcing` timeout overlap on purpose so text starts rising
while the doors are still moving. Changing one in isolation usually reintroduces
dead air after the tap. The user is sensitive to this; retime as a set.

`variant="story"` keeps every one of those timings and replaces only the scratch
step: the date panel is the same `.scratch-card.is-scratched` markup without a
canvas, and `announcing → revealed` fires on a 3.6s timer (long enough for the
blessing to finish rising) instead of on the scratch. It also swaps the countdown
for `MarriedFor`, which reuses the countdown's classes, and leaves the backdrop
photo at 0.3 opacity behind the date instead of dissolving it.

## The story page

- **Real photographs, generated data.** Photos come from `scripts/story-photos.json`
  through `scripts/build-story-photos.mjs`, which writes `public/images/story/**`
  and `lib/story-photos.ts`. Never edit the generated file by hand. Camera
  originals (15 GB) stay out of the repo, and sharp strips their EXIF/GPS.
- **Hero crops.** Each chapter's `heroPosition` is derived against the same 1 / 1.15
  oval and the same `f`/`t`/`W` maths below, with `zoom` left at 1. Portrait heroes
  (2:3) show ~77% of their height and all of their width, so only the vertical value
  matters. Landscape heroes (wedding, vratham, reception) show ~58% of their width,
  so the horizontal value centres the couple and the vertical is irrelevant. Redo the
  numbers when a hero changes.
- **No section-to-section navigation.** Chapters run to several screens, so a
  button that jumped a chapter at a time skipped most of it. The story is just
  scrolled; only the welcome has a button. Do not reintroduce scroll snapping.
- **Backdrops.** Story sections are transparent. `StoryBackdrop` is one fixed
  layer behind the scroller holding the current chapter's photo (the hero unless
  the chapter sets `backdrop`), multiplied with a `--tint` per scene and shaded.
  The current section is the one crossing a band across the middle of the screen,
  and the photos crossfade over 1.4s, so there are no colour seams. Only the
  current photo and its neighbours are mounted. **Never fade a whole section in**:
  a transparent section several screens tall shows the bare page behind it. Animate
  the portrait, card and tiles instead. The paper grain, laid lines and gold section
  frame belong to `/invitation` only.
- **Gallery rows.** `balancedRows` in `story-gallery.tsx` splits the photos, in
  order, into rows of even summed aspect ratio (target `ROW_RATIO`). Each tile has
  `flex: ratio 1 0%` and `aspect-ratio: ratio`, so every row, the last included,
  spans the full width with equal-height, uncropped tiles at any width.
- **Films.** Only the Engagement and Wedding glimpses are self-hosted (720p, ~5 MB,
  `preload="none"`, poster frame). Anything longer links out to Google Photos. Do not
  commit the 4K originals. Playing a film calls `setMusicDucked(true)`; leaving the
  chapter pauses it.
- **Wishes** post to the Apps Script web app and are shown only once ticked in the
  sheet. Spam control is a honeypot, length limits and a server-side burst guard.
  Without `NEXT_PUBLIC_GOOGLE_SCRIPT_URL` the box degrades to a message.
- **Chapters are `as const`** in `lib/story-chapters.ts` and `photoId` must be a key
  of `storyPhotos`. A chapter's `scene` must exist as `.event-stop[data-scene]` in
  the CSS, and its `artefact` as an `ArtefactKind`. Haldi is two chapters sharing the
  `haldi` scene.

## Portrait cropping (the recurring trap)

All four couple photos are 848×1264 (ratio 0.671) and the subjects sit high in the
frame. Fitting them into an oval has caused more revisions than anything else.

`WeddingPortrait` takes a `zoom` prop that applies `transform: scale()` with
`transform-origin: 50% 0%`, so **the top edge stays pinned and the visible window
shrinks downward**. Combined with `object-position`, the maths is:

```
f = 0.671 / R                 # visible fraction of image height, R = frame w/h
t = objectPositionY * (1 - f) # top of the window, as a fraction of the image
W = f / zoom                  # window height after the zoom
```

A feature at image fraction `F` lands at `(F - t) / W` of the frame. Work the
numbers before changing `zoom` or `objectPosition`; guessing reliably clips heads.

The ovals are `aspect-ratio: 1 / 1.15`, not square. An ellipse pinches towards the
top, so a squarer frame cuts the sides of their heads no matter how the zoom is set.
If you change the aspect ratio, every `zoom`/`objectPosition` pair needs redoing.

`.wedding-portrait` has `overflow: hidden` — that clipping is what keeps the zoomed
photo inside the oval. **Decoration that must extend beyond the oval cannot live on
the portrait**; put it on the wrapper (`.event-portrait` / `.landing-hero-portrait`)
pseudo-elements, which are not clipped. Box-shadow rings on the portrait itself are
unclipped and do work.

## Scene theming

Each ceremony section sets `data-scene` on `.event-stop`, which supplies
`--scene-veil`, `--scene-glow`, `--accent` and `--accent-soft`. Scene-specific rules
are written as `.event-stop[data-scene="haldi"] .event-portrait::before`.

Each scene gets **one** decorative ring around the oval and no more. The portrait
previously carried an inner hairline, a glint border, its own border and two
box-shadow rings on top of the frame, which read as clutter and crowded the faces.
Frame colours should track what is actually in the photograph — the wedding frame is
cream and maroon because those are the garlands the couple wear.

Artefact layers (marigolds, thalambralu, diyas) come from `celebration-artefacts.tsx`
and position themselves with a seeded `mulberry32` PRNG so server and client markup
match. **Do not introduce `Math.random()` there** or you will get hydration errors.

## Constraints that will bite

- The `events` array in `app/invitation/page.tsx` must stay `as const`, and the ids
  must stay `haldi` / `wedding` / `reception` — `RsvpState` keys and `form[event.id]`
  indexing depend on the literal types.
- `.invitation-scroller[data-locked="true"]` is what keeps guests on the landing
  until the date is revealed. It needs both `overflow-y: hidden` and
  `touch-action: none`; dropping the latter lets touch devices scroll past the gate.
- `@media (prefers-reduced-motion: reduce)` near the bottom of `globals.css` kills
  animation globally via `*, *::before, *::after`, so new keyframes do not need their
  own guard. Reduced-motion paths through the landing are also handled in JS (`reduced`
  shortcuts every timeout) — keep both working.
- `.landing-stage` is centre-justified, so `padding-top` only shifts its content down
  by **half** the value. Offsets there look wrong until you account for it.
- `.event-stop` has `min-height: 100svh`, which overrides an inline `height`.
- `.landing-stage` must paint above `.paper-flap` (z-index 6) or the wax seal
  disappears behind the doors.

## Copy

The story is written in the couple's voice and signed from them both; the
invitation at `/invitation` stays in its original third-person voice. Keep it
specific and warm rather than generic, and do not invent facts about the day.
Use plain English event names (Haldi,
Wedding, Reception) rather than transliterating from Telugu. No references to
alcohol or non-vegetarian food.

**No em dashes anywhere in guest-facing copy** (this rule is about the site's text,
not these notes). Recast the sentence or use a comma instead.

## Before you finish

```bash
npm run lint && npx tsc --noEmit && npm run build
```

Animation *feel* — pacing, smoothness, whether a crop looks right — cannot be checked
programmatically. Where a change is a judgement call, say which numbers you derived
and which you guessed, so the user knows what to look at.
