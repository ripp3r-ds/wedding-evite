# Rithwik & Kalyani

The wedding is over, so the site at `/` is now our **wedding story**: the photographs and
films from each celebration, with links out to the full Google Photos albums. The original
invitation is kept, unchanged apart from the retired RSVP and calendar buttons, at
`/invitation` (the QR code on the keepsake frame points at `/`).

## Run locally

```bash
npm install
npm run dev
```

Before opening a PR: `npm run lint && npx tsc --noEmit && npm run build`.

## The wedding story (`/`)

[`app/page.tsx`](./app/page.tsx) is the scroll container. After the welcome the story scrolls
freely, with a thin progress line at the top, over one fixed backdrop
([`story-backdrop.tsx`](./app/components/story-backdrop.tsx)): the current chapter's photograph,
tinted in its scene colour, crossfading as the guest moves between chapters.
The chapters are data in [`lib/story-chapters.ts`](./lib/story-chapters.ts): Engagement,
Kalyani's Haldi, Rithwik's Haldi, The Wedding, Vratham and Reception, followed by a thank-you
section with the guest photo upload, a wishes box and every album link.

- **Welcome.** [`wedding-opening.tsx`](./app/components/wedding-opening.tsx) runs the same acts and
  timings as the invitation with `variant="story"`: the date is shown instead of scratched off,
  a real photograph sits behind it, and [`married-for.tsx`](./app/components/married-for.tsx)
  counts up from the muhurtham where the invitation counted down to it.
- **Chapters.** [`story-chapter.tsx`](./app/components/story-chapter.tsx) reuses the invitation's
  oval portrait frames, scene colours and falling artefacts. Engagement (rose petals, rosewood)
  and Vratham (mango leaves, green) are new scenes; Haldi, Wedding and Reception are the
  invitation's own.
- **Gallery.** [`story-gallery.tsx`](./app/components/story-gallery.tsx) is a justified wall that opens
  a swipeable lightbox. Photos are split into rows of even width, so every row, the last one
  included, fills the column with uncropped tiles.
- **Films.** The Engagement and Wedding glimpses play inline
  ([`story-video.tsx`](./app/components/story-video.tsx)): `preload="none"`, so nothing downloads until
  the play button is tapped, and the music fades out while a film plays. The long films are
  links to Google Photos.
- **Wishes.** [`story-thanks.tsx`](./app/components/story-thanks.tsx) posts wishes to the Apps Script
  sheet and shows only the ones ticked as approved; see "Wishes" below.

### Updating the photographs and films

Camera originals stay outside the repo. Only the picks are committed.

```bash
node scripts/contact-sheet.mjs        # browsable picker (HTML) for choosing photos
# edit scripts/story-photos.json: per chapter, the picks in capture order and one hero
node scripts/build-story-photos.mjs   # writes public/images/story/** and lib/story-photos.ts
node scripts/encode-story-videos.mjs  # needs ffmpeg; writes public/videos/** (720p, ~5 MB each)
```

`lib/story-photos.ts` is generated: it holds each photo's real dimensions so the gallery can
reserve its space. The link-preview image (`public/images/story/og.jpg`) is also cut by
`build-story-photos.mjs`. Hero crops are tuned per chapter through `heroPosition` in
`lib/story-chapters.ts`, against the same 1 / 1.15 oval as the invitation.

### Wishes

Wishes use the invitation's Google Apps Script web app, extended in
[`scripts/google-apps-script.gs`](./scripts/google-apps-script.gs). Paste the new script in, then
**deploy a new version of the existing web app** (the URL does not change). Wishes land on a
`Wishes` sheet that is created on first use, with an `Approved` checkbox per row; the site shows
only ticked rows, newest first, with up to a minute of caching. A hidden honeypot field, length
limits and an hourly burst guard keep spam out. If `NEXT_PUBLIC_GOOGLE_SCRIPT_URL` is not set for
a build, the box shows "opens very soon" and nothing is sent.

## The invitation (`/invitation`)

Everything below describes the invitation, whose landing the story reuses. The event dates
and the countdown are the invitation's own. After the celebrations the calendar buttons are
hidden and the RSVP section shows its thank-you state.

## The opening sequence

The landing is a single pinned screen that plays three acts, driven by the `data-act`
attribute on `.landing` in [`wedding-opening.tsx`](./app/components/wedding-opening.tsx):

1. **`sealed`** — a royal backdrop (mandala engraving, gold dust, temple frame) behind
   "You are invited" and a wax [`WaxSeal`](./app/components/wax-seal.tsx) button carrying the
   **R & K** monogram, set in the invitation's own Cinzel Decorative display face so it reads
   as engraved lettering. The seal is the only interactive element.
2. **`unsealing`** — tapping the seal dissolves the whole sealed panel at once and the paper
   flaps unfold, left leading right.
3. **`announcing`** — `opening.png` fades up in the background while the names and the
   gold-foil scratch panel ([`scratch-reveal.tsx`](./app/components/scratch-reveal.tsx))
   arrive together. Enter/Space reveals the date without scratching.
4. **`revealed`** — the date springs in, then a `heroReady` flag mounts the half-length oval
   portrait and the countdown once the scratch panel has finished exiting, so the stage never
   reflows mid-transition. Contextual **Next** buttons lead to Haldi, Wedding, Reception
   and RSVP. The ceremony story is not mounted until this point, keeping its portraits,
   SVGs and animation work out of the sealed screen.

The revealed state and last viewed section are remembered while navigating within the
browser tab. An explicit browser reload starts again from the sealed invitation, while the
RSVP draft and music preference remain intact. **Replay invitation** in the footer also
starts the opening again. Add `?guest=Name` to a shared URL to place a guest name on the
seal screen and prefill the RSVP form.

Each ceremony section carries its own palette, portrait and celebration artefacts —
marigolds for Haldi, thalambralu for the wedding, floating diyas for the reception — via
[`celebration-artefacts.tsx`](./app/components/celebration-artefacts.tsx). Artefact positions
come from a seeded PRNG so the server and client render identically, and the whole layer is
removed under `prefers-reduced-motion`.

The oval portraits are framed per scene from `.event-portrait`/`.landing-hero-portrait`
pseudo-elements: a gold rope for the opening, a rippling turmeric ring for Haldi, a strung
garland of cream buds over deep maroon for the wedding (matching the garlands the couple
actually wear), and a soft lamplit rim crowned by a single flickering diya for the reception.
Each scene gets one decorative ring and no more, so the portrait itself only carries a single
hairline.

Each ceremony card can download its own calendar event. **Save all celebrations** in the RSVP
section downloads one calendar containing the three events in the `Asia/Kolkata` timezone.
The configured durations are three hours for Haldi, four hours for the Wedding and three
hours for the Reception.

The ovals are `1 / 1.15` rather than square: an ellipse pinches towards the top, and a
squarer frame clipped the sides of their heads. `WeddingPortrait` takes a `zoom` prop that
scales the photo from its top edge, and the `zoom`/`object-position` pairs are tuned against
that exact ratio — the faces sit at 20–30% of the source image height, which the current
values land at roughly 40% of the frame with the top of their heads clear of the rim.

## Typography

Loaded with `next/font`: **Cinzel Decorative** (`--font-display`), **Cinzel**
(`--font-label`), **Cormorant Garamond** (`--font-body`), **Noto Serif Telugu**
(`--font-telugu`) and the local **Tangerine** (`--font-script`, used for the couple's names).

## Update the couple's portraits

Replace the supplied PNGs in `public/images/couple/`:

- `opening.png`
- `haldi.png`
- `wedding.png`
- `reception.png`

The shared [`WeddingPortrait`](./app/components/wedding-portrait.tsx) component maps each scene to its image and renders it in one of three frames via its `variant` prop — `arch` (the landing hero), `medallion` (ceremony cards) or `bleed` (full-bleed backdrop). The opening portrait is preloaded; ceremony portraits are lazy-loaded.

## Optional Google Sheets RSVP logging

The invitation already opens the pre-filled WhatsApp reply. Google Sheets logging is skipped until a Google Apps Script web app URL is configured.

1. Create a Google Sheet and copy its ID from the URL (the part between `/d/` and `/edit`).
2. Open **Extensions → Apps Script** and paste in [`scripts/google-apps-script.gs`](./scripts/google-apps-script.gs). Replace `YOUR_SPREADSHEET_ID` with the ID you copied.
3. Deploy the script as a **Web app**, execute it as yourself, allow access to anyone with the link, and copy its deployment URL.
4. Put `NEXT_PUBLIC_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec` in `.env.local` (or `.env`) and restart the Next.js app.

When configured, the RSVP JSON is queued with `sendBeacon`, with a keepalive `no-cors` POST
as fallback. WhatsApp remains the guest's visible confirmation step.

The RSVP payload keys match the Apps Script handler: `name`, `attendingHaldi`,
`attendingWedding`, `attendingReception`, `declined`, `travelNotes`, and `timestamp`.
The RSVP form draft is kept for the browser tab. If you change the Apps Script code, update
the existing web app deployment to a new version before testing new submissions.

## Background music

The ambience starts from the wax-seal tap so mobile autoplay policies are satisfied. It
fades in and out, pauses while the page is hidden, resumes when the guest returns, and
remembers a manual play or pause choice for the browser tab.

## Wedding countdown

The countdown targets **29 October 2026 at 10:30 PM India Standard Time**.
On the wedding day its heading changes to **Today is the day**. After the muhurtham it
switches to a celebration message, and after the Reception it becomes a thank-you state.
