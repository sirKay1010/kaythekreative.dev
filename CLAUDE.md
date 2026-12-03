# Kay's portfolio: Kay the Engineer / Kay the kreative

Personal site for Kayode "Kay" Kolawole. One person, two sides: a software engineer (KayTheEngineer) and a photographer and filmmaker (kaythekreative). Target launch: **31 December 2026**.

## The concept

**Same Kay, turned over. Pick a side.** (This echoes a line on the OrderUp site, which Kay built: "the same object, turned over. Pick your side.")

- The landing (`/`) is split down the middle by the stem of a giant geometric K. Its stem is structure (engineer, left) and its arms open out to the right (kreative).
- Moving the cursor makes that side open wider. "Kay the ____" decodes between ENGINEER (Martian Mono) and *kreative* (Fraunces italic). Clicking a side, or swiping on mobile, swings the K open and routes to `/engineer` or `/kreative`.
- Both sides carry a "turn it over" switch to the other side.

## Kay's decisions (don't relitigate without asking)

- Both halves get equal weight. The engineer side leans toward **freelance and contract work**. Visitors on either side should be able to reach out for that side's work.
- Kay is remote and open to travel. He currently works at GTBank (GTCO) Gambia.
- **GTQR is confidential.** Never show real screens. Use the blurred, invented mock (`GtqrMock.tsx`). The site only uses figures already on his CV (734 merchants in six months, 207 tests). Check with Kay before adding any more detail.
- JusGiveaway is credited as a small team. Kay led the front end and did some backend work.
- BeepR and the old portfolio card are gone.
- "Cool, creative and functional." **Absolutely no AI defaults or generic template looks.** Every section needs a real idea behind it.
- Writing style: no em dashes, in site copy or anywhere else.

## Reference pieces Kay loves (recreate the feel, never copy assets)

1. **Spotify Wrapped "Your listening place" story.** A slow, handheld camera move through a real candlelit place. Song cards with glowing gradient rims sit pinned in the 3D scene and drift past at different depths as the camera moves. Big title at the top ("A table for two, five minutes early"). A "Because you listened to **x** and **y**. Intimate." caption at the bottom, with a "Share this story" pill and a "Next" arrow.
   - Used for: the kreative hero (`KreativeScene.tsx`) and the planned **Kay Wrapped 2026** year-in-review.
2. **igloo.inc footer socials.** A particle sculpture on a pedestal that dissolves and re-forms into each social logo. The label sits in a corner-bracket frame, scrambling into the next name, with the neighbours faded either side.
   - Used for: `SocialMorph.tsx`. The K is the "mascot" shape.

## Structure

```
src/app/page.tsx              landing → components/hinge/Hinge.tsx
src/app/engineer/page.tsx     blueprint "sheets": hero, work, hire, experience, tools, contact
src/app/kreative/page.tsx     scene, intro, gallery, booking offers, contact
src/app/opengraph-image.tsx   social preview image
src/lib/content.ts            ALL copy and data. Edit here first.
src/lib/shapes.ts             particle shapes (Lucide outlines plus the K)
src/components/hinge/         Hinge.tsx (rAF loop, no re-renders), kGeometry.ts (the K path)
src/components/SocialMorph.tsx   canvas particle morph plus label carousel
src/components/ScrambleText.tsx  decode text effect
src/components/site/          SideNav, ContactForm (Formspree), SiteFooter, KGlyph
```

## Design system

- **Engineer:** graphite `#0b0d0f`, blueprint grid (`.blueprint`), cyan accent `#6fd3ff`, Martian Mono for display and labels. Motifs: drawing title block, dimension lines, sheet numbers, snapping crosshair.
- **Kreative:** ember `#170c08`, film grain (`.grain`), coral `#ff7a4d` and gold `#f2b562`, Fraunces italic with the SOFT axis. Motifs: light leaks, viewfinder, REC timecode, glowing chips (`.chip-rim`).
- **Shared:** cream `#f3ede4` for the K. Instrument Sans for body text.
- Fonts are self-hosted in `src/app/fonts` via `next/font/local`.
- Keep custom CSS classes inside `@layer components` in `globals.css`, or they override Tailwind utilities.
- Respect `prefers-reduced-motion` everywhere. Keep pages light: many visitors are on mobile data in West Africa.

## Placeholders waiting on Kay

Search the code for `PLACEHOLDER`.

- Kreative hero footage: set `SCENE_VIDEO` in `KreativeScene.tsx` to a 10 to 20 second slow camera-move clip.
- Gallery photos (`gallery` in `content.ts`), YouTube or TikTok handle, House of Shalie stack, kreative offer proof lines, intro wording.
- Placeholder lines: "Golden hour, somewhere in Banjul" and "Booking shoots for 2027".
- `public/resume.pdf` is the old 2025 CV and includes a phone number. Replace it with the new CV.
- Confirm "5 products shipped since 2024", since OrderUp and House of Shalie are still in progress.

## Next up

1. **Kay Wrapped 2026:** a tap-through, story-style year in review in the Spotify style.
2. Real footage and photos on the kreative side.
3. Domain. Shortlist: kaythe.com, or kaythe.dev / kaythe.co (`/engineer` and `/kreative` read as "Kay the ___"). Alternatives: kaykolawole.com, plus kaythekreative.com as a redirect.
4. Polish, mobile QA, performance pass, launch.

## Commands

```
npm run dev         # http://localhost:3000
npm run build
npm run lint
npm run type-check
```
