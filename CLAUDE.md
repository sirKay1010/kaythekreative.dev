# kaythekreative.dev: Kay the Engineer / Kay the kreative

Personal site for Kayode "Kay" Kolawole. One person, two sides: a software engineer (KayTheEngineer) and a photographer and filmmaker (kaythekreative). Target launch: **31 December 2026**.

**Name and domain: kaythekreative.dev** (decided December 2026, available). The name is the kreative side and the `.dev` is the engineer side, so the URL itself is both. The project, package and repo all use this name.

## The concept

**Same Kay, turned over. Pick a side.** (This echoes a line on the OrderUp site, which Kay built: "the same object, turned over. Pick your side.")

- The landing (`/`) is a split screen: blueprint (engineer) on the left, ember (kreative) on the right, so first-time visitors see two sides at a glance.
- One particle mark floats in the centre and turns over as you lean (igloo-style dissolve and re-form): `</>` on the engineer side, a camera on the kreative side. Halfway through the turn, edge on to the seam, the particles stand up as the K. The K is the hinge, not the hero (Kay is unsure about its weight; keep it small and brief). Particles left of the seam render as cyan pixels, right of it as warm bokeh. The seam slides toward whichever side is showing.
- Cursor: left third `</>`, middle the K, right third camera. Mobile: tilt the phone to turn (swipe if motion is off), then tap. Left alone it loops K, `</>`, K, camera. Clicking a side lets the mark go, outer edge first, each particle curling off and shrinking as it glides away, and routes to `/engineer` or `/kreative` as the last of it clears.
- The screen is a window onto a wider world, on phones and desktop alike (on desktop the cursor leans: toward a side turns the mark, on toward the edge goes further out): leaning pans it, the mark steps aside, and leaning further keeps panning, slowly, out to three times as far. Pieces of each side sit out in that world at different depths (closer ones bigger and faster, distant ones smaller, slower and dimmer) and fade in as the view reaches them, then back out on the way back (engineer: code, a CV stat, availability, a live GMT clock, a drawing title block; kreative: REC timecode, a photo of Kay, taglines, Instagram). Copy in `landingPeek`, placement in `Peek.tsx`. A tiny gauge at the top centre shows the lean, as a phone leaning with the real one on phones and a mouse on desktop. The photo is a PLACEHOLDER silhouette until `landingPeek.kreative.photo` is set.
- Headline: "KAY THE" (mono, full cream) on its own line above the decoding word, ENGINEER (Martian Mono) or *kreative* (Fraunces italic). At the K it scrambles to "..." (mono), and the name decodes again on whichever side the mark turns to. Top left is Kay's name, top right is "kaythekreative". No CV or email links on the landing: those live inside each side.
- Both sides carry a "turn it over" switch to the other side. Every turn-over link (the nav pill, the footer's "Now meet Kay the...", the about card) is a `TurnLink`, and plays the particle flip (`TurnOver`, in the root layout) from where it was clicked: the particles stream into this side's mark, turn over through the K while the ground turns behind a sliding seam (cyan pixels left of it, warm light right of it), and glide off to show the other page. Reduced motion just goes to the page.
- The nav's K (top left of each side) is the K in particles (`ParticleK`), swaying and breathing; pointing at it loosens the particles for a moment.

## Kay's decisions (don't relitigate without asking)

- Both halves get equal weight. The engineer side leans toward **freelance and contract work**. Visitors on either side should be able to reach out for that side's work.
- Kay is remote and open to travel. He currently works at GTBank (GTCO) Gambia.
- GTQR at GTBank is Kay's full-time job, not contract work: keep it out of the contract offers (it stays in Selected work and Experience).
- **GTQR is confidential.** Never show real screens. Use the blurred, invented mock (`GtqrMock.tsx`). No raw figures for GTQR anywhere (no merchant counts, test counts or totals): results only as relative measures, such as a percentage improvement, and only ones Kay has given. Check with Kay before adding any more detail.
- The engineer hero's numbers are general (products, years, teams, countries), never about one product.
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
src/app/page.tsx              landing → components/landing/Landing.tsx
src/app/engineer/page.tsx     drawing sheets on a fixed grid: cover (Kay's name typing out as Kay forms in particles, a cycling verb,
                              Kay small with his stats down a dimension line beside him, title block), work (equal cards, ending on a
                              blank sheet), experience (callouts on a dimension line) with
                              tools and education folded shut until clicked, hire (schedule table), contact (request for build)
src/app/kreative/page.tsx     scene, intro, gallery, booking offers, contact
src/app/kreative/shoot-day/   DRAFT of the kreative side as a shoot day, beside the current /kreative so Kay can compare (noindex).
                              Story hero, viewfinder intro, contact sheet, clapperboards, call sheet. Copy in `shootDay` (content.ts)
src/app/kreative/final/       THE ONE BEING BUILT: the kreative side from the best of /kreative and /kreative/shoot-day, section by
                              section as Kay specifies. Becomes /kreative when done, and the other two go. Settled: the hero, a
                              viewfinder with Kay on a plain ground; then the work as a story, "Your kreative place" first, whose tracking bar switches
                              between Photography, Films and Brand videos. A pill opens that kind of work's own page
                              (final/[work]: /photography, /films, /brand-videos) on its set (?set=portraits). Photography is
                              Kay's "Selected frames" from the first /kreative; films and brand videos use the same wall in their
                              own shapes until Kay says otherwise. Data in `kreativeWork`, where they live in `kreativeHome`.
                              Below the story, the shoot day's clapperboards and call sheet stand in until Kay gets to them
src/app/opengraph-image.tsx   social preview image
src/lib/content.ts            ALL copy and data. Edit here first.
src/lib/shapes.ts             particle shapes (Lucide outlines, the K, and marks: code, camera)
src/lib/kGeometry.ts          the solid geometric K path (social preview image)
src/components/landing/       Landing.tsx (canvas rAF loop, no re-renders), kit.tsx (headline, chrome, helpers),
                              tilt.ts (phone tilt against gravity), Peek.tsx (the pieces of each side's world)
src/components/SocialMorph.tsx   "Find me elsewhere": the socials as particle sculptures on a turntable (socialTable.ts), the one
                                 in focus big in the middle, its neighbours small either side; next brings one forward
src/components/ScrambleText.tsx  decode text effect
src/components/engineer/      GtqrMock, WorkGrid (project cards and detail view), SheetTransition (sheet change), CursorTrail,
                              TypedLine (the hero's name line), VerbCycle (build, create, code), Mark (the mustard highlighter),
                              AboutKay (Kay small in the hero with a detail callout A; click and the particles fly out to form him
                              at full size in the about card, Detail A; /engineer#about opens it), portrait.ts (the particle engine both use),
                              ParticlePortrait (the small figure: Kay's face in cyan pixels; turns on one axis toward the cursor, kept to
                              about 16° so the photo's missing back never shows)
public/kay/                   the portrait's points (4 bytes each: x, y, depth, brightness), 20 KB phones, 40 KB desktop.
                              Rebuilt from the photo by scripts/portrait/build.sh (python3 + numpy, sharp); the photo is not in the repo
src/components/kreative/final/   FocusHero: the whole screen is the viewfinder on a plain dark ground: "Kreative with a K." at the top, Kay
                              with the sax in the middle (public/kay/kay-sax.webp, cut out of Kay's photo, its tones as shot; Kay's
                              choice for now), the words below, and real focus between them (tap to choose). Only the ground was to
                              go plain: keep Kay and the order. Copy and focus points in `kreativeHero`.
                              WorkStory (the story; low light, pills stop under the pointer), WorkBar (the tracking bar, shared with
                              the work pages), WorkWall (the wall, its sets as pills, a shot lifting off it to open). The pills glide
                              from the story to the page with React's ViewTransition (styles at the end of globals.css)
src/components/kreative/shoot/   the shoot day: StoryScene (places tapped through like a Spotify story), Viewfinder (tap to focus),
                              ContactSheet (film strips, picks circled in grease pencil, the loupe), FramePicture (a frame, or its
                              drawn placeholder), Slates (offers as clapperboards), CallSheet (the booking form; golden hour for
                              Banjul worked out in src/lib/goldenHour.ts)
src/components/site/          SideNav, ParticleK (the nav's K), SectionNav (sliding marker), ContactForm (Formspree), SiteFooter,
                              TurnLink and TurnOver (the particle flip to the other side)
```

## Design system

- **Engineer:** graphite `#0b0d0f`, blueprint grid (`.blueprint`), cyan accent `#6fd3ff`, Martian Mono for display and labels. Highlighter mustard `#d4a935` (`eng-mark`; it began as a neon `#ffe45c`, which read too bright, and Kay chose mustard over a softer yellow and saffron) brightens it: the checker's highlighter going over the drawing. Use it for one highlighted phrase per sheet (`Mark`), the calls to act, the sheet numbers and a few small marks. Cyan stays the drawing itself. Motifs: drawing title block, dimension lines, sheet numbers, snapping crosshair. Readability: text never sits straight on the grid. It sits on solid plates sized to it (cards, a schedule table, callouts, chips, the form), so the grid stays visible around the words; big headings get a soft clearing. Each sheet reads its own way: avoid one repeated block treatment.
- **Kreative:** ember `#170c08`, film grain (`.grain`), coral `#ff7a4d` and gold `#f2b562`, Fraunces italic with the SOFT axis. Motifs: light leaks, viewfinder, REC timecode, glowing chips (`.chip-rim`). In the shoot-day draft, red grease pencil `#f0432c` (`kre-pencil`) does for this side what the mustard highlighter does for the engineer: it marks Kay's picks, and the stamp.
- **Shared:** cream `#f3ede4` for the K. Instrument Sans for body text.
- Fonts are self-hosted in `src/app/fonts` via `next/font/local`.
- Keep custom CSS classes inside `@layer components` in `globals.css`, or they override Tailwind utilities.
- Respect `prefers-reduced-motion` everywhere. Keep pages light: many visitors are on mobile data in West Africa.

## Placeholders waiting on Kay

Search the code for `PLACEHOLDER`.

- Kreative hero footage: set `SCENE_VIDEO` in `KreativeScene.tsx` to a 10 to 20 second slow camera-move clip.
- A 3:4 photo of Kay for the landing's kreative world: set `landingPeek.kreative.photo` (e.g. `/kay.jpg` in `public`).
- Shoot-day draft: 12 frames (3:2) in `shootDay.rolls`, a clip per scene in `shootDay.scenes`, past clients for the slates.
- The work (`kreativeWork` in `content.ts`): photos in any shape, films (16:9) and brand videos (9:16) with a poster each, and a
  clip for each of the three places. The sets and titles are stand-ins too.
- Gallery photos (`gallery` in `content.ts`), YouTube or TikTok handle, House of Shalie stack, kreative offer proof lines, intro wording.
- Placeholder lines: "Golden hour, somewhere in Banjul" and "Booking shoots for 2027".
- `public/resume.pdf` is the old 2025 CV and includes a phone number. Replace it with the new CV.
- The about card's words (`engineerAbout.body` in `content.ts`) are a first draft from Kay's details on the site. Kay to rewrite.
- A relative measure for GTQR (for example a percentage improvement), if Kay wants one on the GTQR card.

## Next up

1. **Kay Wrapped 2026:** a tap-through, story-style year in review in the Spotify style.
2. Real footage and photos on the kreative side.
3. Domain: register **kaythekreative.dev** and point it at the deployment.
4. Polish, mobile QA, performance pass, launch.

## Branches (decided 6 December 2026)

- `main` serves the old site on kaythekreative.dev until launch. Don't merge into it until Kay says go live (the launch PR).
- `redesign/two-sides` is the staging line, shown at https://next.kaythekreative.dev.
- Each piece of work gets its own branch off `redesign/two-sides` and merges back into it, so the preview keeps up.
  `redesign/nav-landing-touches` is merged. Now: `redesign/kreative` (the kreative page).

## Commands

```
npm run dev         # http://localhost:3000
npm run build
npm run lint
npm run type-check
```
