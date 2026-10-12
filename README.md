# Kalyani & Rithwik Wedding Invitation

## Run locally

```bash
npm install
npm run dev
```

## Deploy both invitations on Vercel

Keep the existing Rithwik invitation project on the `main` production branch.
For this Kalyani version, create a second Vercel project connected to the same
GitHub repository, then set that project's **Production Branch** to
`feature/kalyani_pov`. There is no need to create a `main2` branch.

1. In Vercel, select **Add New → Project** and import `ripp3r-ds/wedding-evite`
   again. Push `feature/kalyani_pov` to GitHub first if it is not listed as a
   branch yet. Give this project a distinct name, such as
   `wedding-evite-kalyani`.
2. In the new project's **Settings → Git**, set **Production Branch** to
   `feature/kalyani_pov`. Do not change the existing project's Production
   Branch from `main`.
3. In **Settings → Domains**, assign a separate domain or subdomain to this
   project. A Vercel-provided deployment URL works without a custom domain.
   The two projects cannot serve the same domain at once.
4. Set the Kalyani project's environment variables for its production domain:
   `NEXT_PUBLIC_SITE_URL` must be the Kalyani site's full `https://` origin,
   and `NEXT_PUBLIC_RSVP_WHATSAPP_NUMBER` must be the intended RSVP number,
   including country code and digits only. Configure
   `NEXT_PUBLIC_GOOGLE_SCRIPT_URL` too if this version should log RSVP replies.
   These settings are per-project, so they do not change Rithwik's site.
5. Deploy the Kalyani project. New commits pushed to `feature/kalyani_pov` will
   deploy to its production domain. The same branch appears as a preview in the
   original project, while `main` remains production for the original project.

Before sharing Kalyani's production URL, replace the Haldi image with her
approved photo and update the Haldi address and map link in `app/page.tsx`.
Until the map link is supplied, the Haldi card intentionally omits its map
button rather than linking guests to Rithwik's location.

## The opening sequence

The landing is a single pinned screen that plays three acts, driven by the `data-act`
attribute on `.landing` in [`wedding-opening.tsx`](./app/components/wedding-opening.tsx):

1. **`sealed`** — a royal backdrop (mandala engraving, gold dust, temple frame) behind
   "You are invited" and a wax [`WaxSeal`](./app/components/wax-seal.tsx) button carrying the
   **R & K** monogram, set in the invitation's own Cinzel Decorative display face so it reads
   as engraved lettering. The seal is the only interactive element.
2. **`unsealing`** — tapping the seal dissolves the whole sealed panel at once and the paper
   flaps unfold, left leading right.
3. **`announcing`** — `opening.webp` fades up in the background while the names and the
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

Replace the supplied WebP portraits in `public/images/couple/`:

- `opening.webp`
- `haldi.webp`
- `wedding.webp`
- `reception.webp`

The shared [`WeddingPortrait`](./app/components/wedding-portrait.tsx) component maps each scene to its image and renders it in one of three frames via its `variant` prop — `arch` (the landing hero), `medallion` (ceremony cards) or `bleed` (full-bleed backdrop). The opening portrait is preloaded; ceremony portraits are lazy-loaded.

For this version, `haldi.webp` should be replaced with Kalyani's approved Haldi
photo before the production link is shared.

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
