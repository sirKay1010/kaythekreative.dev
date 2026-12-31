# kaythekreative.dev: The Kreative Engineer / Kreative with a K

Personal site for Kayode "Kay" Kolawole. One person, two sides: a software engineer and a photographer and filmmaker, both under one brand, kaythekreative (see "The brand"). **Live on kaythekreative.dev since 8 December 2026**; the kreative side took over `/kreative` from "Kreativity in progress" on 18 December 2026 (see "The kreative side").

**Name and domain: kaythekreative.dev** (decided December 2026, registered and live). The name is the kreative side and the `.dev` is the engineer side, so the URL itself is both. The project, package and repo all use this name.

## The concept

**Same Kay, turned over. Pick a side.** (This echoes a line on the OrderUp site, which Kay built: "the same object, turned over. Pick your side.")

- The landing (`/`) is a split screen: blueprint (engineer) on the left, ember (kreative) on the right, so first-time visitors see two sides at a glance.
- One particle mark floats in the centre and turns over as you lean (igloo-style dissolve and re-form): `</>` on the engineer side, a camera on the kreative side. Halfway through the turn, edge on to the seam, the particles stand up as the framed K, the logo, coloured by its own parts (cyan left, gold right, the rec red dot). The K is the hinge, not the hero (Kay is unsure about its weight; keep it small and brief). Particles left of the seam render as cyan pixels, right of it as warm bokeh. The seam slides toward whichever side is showing.
- On phones the mark sits dead centre, level with the words down each side, with the headline near the foot (Kay, 27 December 2026: it was crowding the top). `markAt` in `landing/mark.ts` says where, and the drifting pieces' phone heights (`y` in `Peek.tsx`) are set around it, so move them together.
- Cursor: left third `</>`, middle the K, right third camera. Mobile: tilt the phone to turn (swipe if motion is off), then tap. Left alone it loops K, `</>`, K, camera. Clicking a side lets the mark go, outer edge first, each particle curling off and shrinking as it glides away, and routes to `/engineer` or `/kreative` as the last of it clears.
- The screen is a window onto a wider world, on phones and desktop alike (on desktop the cursor leans: toward a side turns the mark, on toward the edge goes further out): leaning pans it, the mark steps aside, and leaning further keeps panning, slowly, out to three times as far. Pieces of each side sit out in that world at different depths (closer ones bigger and faster, distant ones smaller, slower and dimmer) and fade in as the view reaches them, then back out on the way back (engineer: code, a CV stat, availability, a live GMT clock, a drawing title block; kreative: REC timecode, a photo of Kay, taglines, Instagram). Copy in `landingPeek`, placement in `Peek.tsx`. A tiny gauge at the top centre shows the lean, as a phone leaning with the real one on phones and a mouse on desktop, with "Click a side" ("Tap a side" on phones) under it (`landingHint`). The pause and the light or dark switch sit either side of the gauge as two icons (`Transport` in `kit.tsx`), and the foot is clear (Kay's call, December 2026: no "turn it over" line). The photo is a PLACEHOLDER silhouette until `landingPeek.kreative.photo` is set.
- Headline: "KAY THE" (mono, full cream) on its own line above the decoding word, ENGINEER (Martian Mono) or kreative, which is Kay's wordmark in Condiment (the kit's own outlines, `word-kreative`), written in left to right. The word's line is ENGINEER's height whichever shows, so KAY THE never moves (Kay's note). At the K it scrambles to "..." (mono), and ENGINEER decodes again, or kreative writes itself in, on whichever side the mark turns to. Kay keeps this headline as it is (December 2026: he saw sketches for a new one and chose this), even though the brand retires "Kay the Engineer" and "Kay the kreative" elsewhere. Top left is Kay's full name, top right kay.the.kreative in Condiment, photo and film's wordmark, as it sits over that half (Kay's pick). No CV or email links on the landing: those live inside each side.
- Both sides carry a "turn it over" switch to the other side. Every turn-over link (the menu's, the footer's "Now meet the...", the about card) is a `TurnLink`, and plays the particle flip (`TurnOver`, in the (play) layout) from where it was clicked: the particles stream into this side's mark, turn over through the K while the ground turns behind a sliding seam (cyan pixels left of it, warm light right of it), and glide off to show the other page. Reduced motion just goes to the page.
- The nav (top left of each side) has the logo, then Kayode Kolawole and the side's plain label (Software engineer, Photographer and filmmaker).
- **The menu** (`SideMenu.tsx`, words in `sideMenu`; Kay, 29 December 2026) is at the top right of each side's bar, on phones and desktop, in both views: Step out, Turn it over, the other view, Theme. They were a tab, a pill, another tab and an icon, each in its own corner. The button is two lines in the logo's frame; pressed, the lines cross, the frame opens, and the four come down one after another, each a plate hung from the one above on two cords, swinging and settling as a sign does (all CSS, `.side-menu`). They fold up from the foot. A press on the page only closes it. The theme leaves it open. The landing has no bar and no menu, only the theme switch by its gauge.
- At the foot of each side, under the socials: the frame-lands loop for that side, then the main line. Each loop is the kit's own, with that side's wordmark: kaythekreative in Big Shoulders, kay.the.kreative in Condiment. All in view at once, so they keep one clock (`footerBeat.ts`, Kay's call): as the loop moves to each of its four stops, the main line changes its pair and the socials turn a place. `FrameLands` puts the kit's file in the page (its animation names scoped) so it can keep that time.
- The photo and film side's cursor (`FrameCursor`, mouse only) is from the logo: a solid rec red dot follows it, blinking like the REC light; resting, the logo's frame lands on it like a camera's focus (cyan square corners left, gold round ones right) and the dot hops up into the logo's own place for it, under the top-right corner, shrinking to the logo's dot (placed from the kit's small cut). Over a piece that says what it does, a word writes itself in beside the dot in the camera's lettering, like a viewfinder's readout beside its REC light (Kay, 22 December 2026): "Scroll or drag" on the stills ring and the films orbit, "View" on a print, "Play" or "Pause" on a clip, "Previous" and "Next" on an open photo's sides, "Close" on the soft orbit behind an open clip, "Open Stills" and "View" or "Watch" in the story, "Focus" on the hero, "Book this" on a booking card. It is `data-cursor="..."` on the piece (`data-cursor=""` inside one says nothing), and the frame doesn't land there. No arrow cursors anywhere: on Windows the left and right ones show as a two-sided arrow, which Kay hates. The engineering side's is `CursorTrail` (cyan pixels snapping to the grid).

## The two views

Kay's idea, 24 December 2026. **The kreative experience** is the site as described here. **The simple view** is the same pages,
structure, words, colours and lettering with the spectacle taken out: simple, but not static (Kay, after a first version that
was "a little too simple"). Add to it lightly, nothing over the top.

- **The welcome's three looks** (Kay, 30 December 2026): "The note", as described below; "Two tiles", a tile for each view under the
  heading (Simple, Kreative; empty and outlined, as the buttons are) with the note folded behind "Read my note"; and "Short note", the
  note's first two lines (only the first if an empty line follows it), a small "Read more" under them that opens the rest, then the two buttons. Which one shows and every word is Kay's in the studio, under
  Welcome (`list.welcome`, `getWelcome` in `work.ts`); `welcome` in `content.ts` is only what shows until he writes his own. In the note a
  new line begins where he pressed Enter, an empty one leaves a gap, and on a computer the box widens to keep each line on one row.
  `WelcomeScene.tsx` draws them all, for the site and the studio's previews alike, and sizes itself to its box (container queries, never `md:`).
- **The welcome** (`Welcome.tsx`) comes up on a first visit only, on whichever page that is. Kay in particles
  (`portrait.ts`, its `seam`, `gather` and `scatter`) stands on the seam, cyan pixels left and warm light right, behind a note framed
  as in the logo. The note goes with the theme (Kay, 29 December 2026; it was paper in both), and opens once out of the logo itself: the framed K comes up,
  its frame opens into the note, cool on the left and warm on the right, the words come in and the red dot lands in its corner. Under two seconds, then still
  (he wanted it less plain, with nothing too much). Its heading centred, its buttons both empty, each outlined in its own colour (Simple view square and cyan, the kreative one slightly round and gold; Kay, 30 December 2026), only a shade
  deeper under the pointer (Kay's call). He tried a speech bubble with the mouth moving and didn't like it: never make his face move. The kreative experience: he becomes the K, which on the landing is the landing's own K in its place
  (`landing/mark.ts` is shared so they match, and the landing waits on the K while `data-welcome` is set); on other pages the K is let
  go and the page is there. Simple view: he drops into one straight line. Esc goes in. Search engines and blocked cookies don't get it.
- **Switching:** on a side it is in the menu at the top right (`SideMenu`, above), with a sentence on the other view (`viewNotes`),
  and only there: Kay had the small tab at the top right of the landing and the welcome taken off (30 December 2026). It doesn't bring
  the welcome back (Kay's call). The switch is a fade, and lands on the same part of the page (`changeTo` in
  `src/lib/view.ts`). Not in the studio, on /old, or on the 404 and error pages.
- **Back** (`ViewTab.tsx`, which also says when a view's pages are in; Kay, 24 December 2026) is a tab in the top left corner of My kreative place's pages, the only ones
  further in, in both views, and stays there: to the place itself, or from an album in the simple view to all of them.
- **How it works** (`src/lib/view.ts`): a cookie, `view=simple` or `view=kreative`, kept a year. With `view=simple`, the rewrites in
  `next.config.ts` answer the same address with the page from `src/app/simple`. Both sets are static, there is no middleware, and a
  switch is a `router.refresh()`, with no reload. `/view?to=simple` sets the choice without the script. A new public page needs its
  simple twin and a line in those rewrites.
- **The simple pages** (`src/app/simple`, `src/components/simple`) are their own, not the full ones with things hidden, so they stay
  light: plain grounds, no canvases, no custom cursor. They read the same `content.ts` and studio list, so a change to words or work
  shows in both. The work pages take the same `?set=`, `?shoot=` and `?open=`. Their colours are the full site's: the verb in cyan,
  the gold highlighter (`Mark`) on the same phrases, "something." in rec red, the main line's two words. Their motions are small and
  mostly CSS (`.simple-in`, `.rise`, `.simple-card` and `.simple-go` in `globals.css`): a page fades in, sections rise as they come
  up the screen, the menu's marker slides and the page glides to the part picked.
- The start-up scripts (theme, welcome) sit first in `<body>`, not in a `<head>` of our own: with one, React now and then lost its
  place while waking a page up and drew it all again.

## Kay's decisions (don't relitigate without asking)

- Both halves get equal weight. The engineer side leans toward **freelance and contract work**. Visitors on either side should be able to reach out for that side's work.
- Kay is remote and open to travel. He currently works at GTBank (GTCO) Gambia.
- GTQR at GTBank is Kay's full-time job, not contract work: keep it out of the contract offers (it stays in Selected work and Experience).
- **GTQR is confidential.** Never show real screens. Use the blurred, invented mock (`GtqrMock.tsx`), where numbers are drawn as bars. **No figures for GTQR on the site at all** (Kay, 30 December 2026; before that, relative ones were allowed). Check with Kay before adding any more detail.
- The sixth sheet in Selected work is kept blank on purpose: it is reserved for the visitor, to work with Kay (`workReserved`; Kay, 30 December 2026). Not a project that is missing.
- The engineer hero's numbers are general (products, years, teams, countries), never about one product. The teams are 6: the five in
  Experience, and GGE, which Kay wants only as a logo (the studio's Brands) and in the count, with no Experience entry (31 December 2026).
- JusGiveaway is credited as a small team. Kay led the front end and did some backend work.
- BeepR and the old portfolio card are gone.
- "Cool, creative and functional." **Absolutely no AI defaults or generic template looks.** Every section needs a real idea behind it.
- Writing style: no em dashes, in site copy or anywhere else.

## Reference pieces Kay loves (recreate the feel, never copy assets)

1. **Spotify Wrapped "Your listening place" story.** A slow, handheld camera move through a real candlelit place. Song cards with glowing gradient rims sit pinned in the 3D scene and drift past at different depths as the camera moves. Big title at the top ("A table for two, five minutes early"). A "Because you listened to **x** and **y**. Intimate." caption at the bottom, with a "Share this story" pill and a "Next" arrow.
   - Used for: the kreative side's "My kreative place" (on `redesign/kreative`) and the planned **Kay Wrapped 2026** year-in-review.
2. **igloo.inc footer socials.** A particle sculpture on a pedestal that dissolves and re-forms into each social logo. The label sits in a corner-bracket frame, scrambling into the next name, with the neighbours faded either side.
   - Used for: `SocialMorph.tsx`. The framed K, the logo, is the "mascot" shape.

## Structure

```
src/app/(play)/               the kreative experience: the pages below. (play) is only a folder, not part of an address
src/app/simple/               the simple view's twins of them (see "The two views")
src/app/view/route.ts         remembers which view was picked
src/app/(play)/page.tsx       landing → components/landing/Landing.tsx
src/app/(play)/engineer/page.tsx  drawing sheets on a fixed grid: cover (Kay's full name typing out (his choice, over "Kay") as Kay forms in particles, a cycling verb,
                              Kay small with his stats down a dimension line beside him, title block), work (equal cards, ending on a
                              blank sheet), experience (callouts on a dimension line) with
                              tools and education folded shut until clicked, hire (schedule table), contact (request for build)
src/app/(play)/kreative/     the kreative side, built section by section as Kay specified: the hero, a
                              viewfinder framed inside the page with a low sun behind Kay; then the work as a story, "My kreative place", whose bar switches
                              between two kinds of work, photography and filmmaking (December 2026: Kay cut it from three, and
                              the purple Films place went with it). On the bar they are Stills and Stills in motion (Kay's names, 18
                              December 2026: the second is films, reels, ads and behind the scenes, not only films). Photography's pills are its albums; Filmmaking's are Films,
                              Reels and Brand ads. A pill opens that kind of work's own page ([work]: /kreative/photography,
                              /kreative/filmmaking) on its set (?set=portraits). Each page is made for what it holds (Kay asked for
                              them to differ, 21 December 2026): photography is a ring of prints, filmmaking is an orbit (see
                              Reel and Orbit below). Data in `kreativeWork`, where they live in `kreativeHome`. The story places the pills
                              itself (two lanes, three to a lane, so up to six, and up to two cards of shoots still to come on top), so sets can be
                              added and renamed in the data. It goes slowly (Kay's call, 18 December 2026: at 9 seconds a place he kept seeing
                              the same few), quicker since 24 December 2026 (his ask): a place stays 15 seconds, and a lap is 36 to 42 (a little faster again, 29 December 2026),
                              and when it comes round again its pills carry on from where they were.
                              "My kreative place" (`kreativePlace`) is the name of this section, where the work lives: it sits
                              centred above the tabs (in WorkBar, so on the work pages too) and stays put while the places change, in
                              the camera's own lettering with the REC light (Martian Mono capitals, Kay's pick). The
                              titles are Kay's: "Golden Hour" and "Rolling". The tabs are the only way between the two places: two
                              buttons, "View stills" on the left and "View stills in motion" on the right, cut to the logo's frame, with
                              Photography and Filmmaking in small under them (Kay, 24 December 2026). The one showing is lit, with the REC light,
                              and opens its page; the other has an arrow, and switches the story to it. Over them two white lengths fill as
                              the story plays, so a visitor can see the change coming, with the pause between them. They are only here:
                              the work pages have none, as nothing plays there (Kay, 29 December 2026). The nav's menu steps aside while
                              this section is up (`quiet` in SectionNav; Kay, 27 December 2026: it did nothing there), and a click
                              anywhere else in the story opens the page of the place showing (Kay's call). A
                              finger drawn across rolls the pills, both lanes, either way, and they glide on when it lets go: they
                              stop while touched and set off again a moment after (`byFinger` in WorkStory; Kay, 27 December 2026).
                              Behind each place, out-of-focus lights (Kay keeps them: no footage, it would be too busy). Over the
                              button, a line of what is there ("The portraits, the golden hour shots, the candids and all things
                              in between.", `things` and `rest`), where "Because you came for" was.
                              Between the hero and the story, "Brands I've worked with" (LogoStrip). Below the story, "What I'm booked for" (Kay's pick: simple, made a little
                              livelier), then the call sheet, standing in until Kay gets to it
src/app/studio/               Kay's private studio (see "The studio"). (desk)/ is the signed-in part: shoots, one shoot, film sets, the
                              bin, brands, the welcome, the booking cards, the privacy note. actions.ts is everything it can do; photo/route.ts develops an uploaded photo, logo/route.ts a logo
src/app/robots.ts, sitemap.ts for search engines. The sitemap lists the pages (the kreative work pages and the privacy note too), never /old or the studio
src/app/privacy/page.tsx      the privacy note, one page for both views: a release form the other way round, on paper across the seam.
                              Its words are the studio's (Privacy; `privacyNote` until Kay changes one). Every line says what the code does, so tell
                              him when the forms, the counting or what the browser keeps changes. Linked from every footer and under each form (`privacyLinks`)
src/app/not-found.tsx, error.tsx  an address that isn't on the site (404 torn down the seam) and a page that broke
                              (the logo torn and pulled apart). Both stand on the landing's seam (components/site/Seam.tsx)
src/app/icon.svg, icon1.png, apple-icon.png, manifest.ts   the kit's icons and the web app manifest
public/brand/                 the logo kit's files the site uses, with the kit's own names. The whole kit is Kay's (see "The brand")
public/old/                   the old portfolio, a static export served at /old (see "The old site")
src/app/share/[picture]/route.tsx  the pictures a shared link shows: both.png, engineer.png and kreative.png, the kit's frame-lands
                              lockups over the grounds
src/lib/meta.ts               each page's title, description, own address and share picture, the same in both views. Give a new page its own
src/lib/content.ts            ALL copy and data. Edit here first.
src/lib/work.ts               getWork(): the kreative pages' work, from the studio's list, with content.ts's stand-ins until there is some.
                              forStory() trims it to what the story draws, as everyone on the landing fetches /kreative ahead
src/lib/studio/               the studio's workings: types (shared with the site), r2 (signed requests), mux, photos (sharp makes the
                              sizes), catalogue (the list), auth and session (the sign-in). Relative .ts imports, so scripts can use them
scripts/studio/               password.ts and import.ts (see "The studio")
src/lib/shapes.ts             particle shapes (Lucide outlines, marks: code, camera) and sampleLogo (the logo's own paths, in parts)
src/lib/brand.ts              the brand's colours as hex, dark and light, for canvases and the preview image
src/lib/theme.ts              isLight() and the canvases' particle tones in both modes
src/components/landing/       Landing.tsx (canvas rAF loop, no re-renders), kit.tsx (headline, chrome, helpers),
                              tilt.ts (phone tilt against gravity), Peek.tsx (the pieces of each side's world)
src/components/SocialMorph.tsx   "Find me elsewhere": the socials as particle sculptures on a turntable (socialTable.ts), the one
                                 in focus big in the middle, its neighbours small either side; next brings one forward
src/components/ScrambleText.tsx  decode text effect
src/components/engineer/      GtqrMock, WorkGrid (project cards and detail view), SheetTransition (sheet change), CursorTrail,
                              TypedLine (the hero's name line), VerbCycle (build, create, code), Mark (the gold highlighter),
                              AboutKay (Kay small in the hero with a detail callout A; click and the particles fly out to form him
                              at full size in the about card, Detail A; /engineer#about opens it), portrait.ts (the particle engine both use),
                              ParticlePortrait (the small figure: Kay's face in cyan pixels; turns on one axis toward the cursor, kept to
                              about 16° so the photo's missing back never shows)
public/kay/                   the portrait's points (4 bytes each: x, y, depth, brightness), 20 KB phones, 40 KB desktop.
                              Rebuilt from the photo by scripts/portrait/build.sh (python3 + numpy, sharp); the photo is not in the repo
                              The points are stippled by light, so the face only reads on a dark ground: on paper (light mode) it
                              brings its own: portrait.ts traces his outline from the points (blurred onto a grid, the edge followed
                              round and eased) and cuts a graphite ground to it, a little wide, and below the chest he and it fade
                              into the paper on an oval, as a vignetted portrait does, so he looks as he does at night (Kay's call: in ink on paper
                              he read as a negative, a darkness-stippled twin wasn't him, and a square plate was too boxy)
src/components/kreative/   FocusHero: the viewfinder, a frame inside the page (December 2026: Kay found the
                              plain full-screen ground too plain), with the thirds, the camera's marks and a low sun (`.focus-sun`)
                              behind Kay that follows him at every size; a mat the page's colour covers what falls outside the frame.
                              In light mode it is daylight: the frame on the page's cream, the sun glowing gold on the paper.
                              "Kreative with a K." at the top, Kay in the middle, the words below, and real focus between them
                              (tap to choose). Keep Kay and the order. Copy in `kreativeHero`. The one sentence under him is the studio's
                              (Hero, `list.heroLine`; Kay, 29 December 2026), in both views, and `line` is what shows until he writes one. "Book a shoot" is the call sheet's own
                              lens button (Lens.tsx, shared by both, Kay's call). The photos are the studio's Hero
                              page's (HeroPicture draws them): one cut out of its background stands in front of the sun, a whole one
                              fills the frame, placed by his face, its edges drawn out to the sides. The one with the sax
                              (public/kay/kay-sax.webp) is the site's own. It goes through them all (Kay's idea, 18 December 2026),
                              in his order, at random, or keeps to one, as he sets on the studio's Hero page: the focus comes off him onto "Kreative" or "K." by turns
                              (only those two: Kay, 27 December 2026), stays there a breath as he goes soft and then right out, the next comes
                              in soft, and the camera finds him again. The next is fetched while one shows. Reduced motion and Save-Data keep to the first
                              Booked ("What I'm booked for", `kreativeOffers`): the first version's four cards; a card's letter is
                              soft until the card is looked at (hover, or the middle of a phone's screen), then brackets lock on and
                              it pulls sharp. The full Kay card carries a little of the engineer's blueprint. Each card leads to the
                              call sheet with itself written in (booking.ts is what the two share).
                              CallSheet (the booking form, approved by Kay December 2026: no Crew box, and kay.the.kreative signs it at
                              the foot; on a phone at the right, with the button just under it. It asks for things literally (`callSheetKinds`). Its golden hour, from src/lib/goldenHour.ts, is today's in Banjul until a shoot day is picked (DayPicker),
                              then that day's, with the evening drawn to scale. The full Kay brings in the blueprint and asks about the
                              website; its email's subject is [Shoot] [Build]),
                              FrameCursor (the side's cursor, from the logo), WorkStory (the story; low light, daylight on paper. Its pills are cards showing what is in their set as they float, in
                              two lanes between the title and the caption; Kay, December 2026), FloatCard (what a card carries: a shoot
                              coming soon is "Kreativity in progress" in small (SoonCard), the screen /kreative showed while the side was
                              being made (Kay's call): the viewfinder, the timecode running, the focus going word to word, nothing to open; an
                              album's photos, a small deck of 9:16 prints with its name on the front one, still until the pointer is on it, then swiped off one
                              after another (`Deck`; a finger rolls the pills instead; Kay, 24 December 2026: by themselves was "wayyy too much motion"; only the
                              upright photos when there are more than three); or one of its set's videos at a
                              time, centred on black (a reel has bars either side), with arrows to the others and a count (Kay's call;
                              with a mouse the arrows show only while it moves on the card).
                              It loops five silent seconds as it floats, and plays on with its sound. Browsers hold sound back until a visitor clicks something, so the card says
                              "Click for sound" until then; on phones the speaker on the card turns it on),
                              WorkBar (the name and the two buttons, shared with the work pages, where the one open drops its "View"; `kind` is
                              the small line under each. On the work pages the two are small, side by side, and on a computer the bar
                              is laid over the right side only, in the middle of what the buttons change, never over the list at the left
                              (`.work-page` in wip.css; Kay, 29 December 2026); on a phone it goes above it all). From one work page to the other (WorkPan) the camera pans the
                              way of the tab pressed and pulls focus: the page going drifts off and goes soft, the one coming in
                              drifts in and comes sharp, and the frame lands on its tab. Reframe: on /kreative, a link to a part of
                              the page (the nav, the hero's buttons, a booking card) is the camera reframing, the side's twin of the
                              engineer's SheetTransition: the picture goes soft with the logo's frame out at the edges and where it
                              is going beside the REC light, the page glides there, and the frame closes in as the focus lands.
                              Reel (photography; Kay's idea, 22 December 2026, from jobenetuk.dev, done its own way). It fits the
                              screen as the film page does. Down the left the shoots ("Shoots" to visitors, Kay's word, 29 December 2026; rolls in the code), two by two in a list that scrolls, the pictures
                              first and the names and numbers small under them (Kay, 22 December 2026): each a little stack of its
                              prints, three at most, the cover in front and the next two peeking out above it, fanning when looked at
                              (`ShootStack`). Each shoot is numbered ("Shoot 03"), the circled ones first as "Favorites", tagged "Selected" (`kreativePicks`; Kay's words, 29 December 2026), the one
                              being looked at framed as in the logo (`Framed` in pictures.tsx; on phones a bar along the top that opens
                              a wall of the same stacks: `ShootsBar` in Shoots.tsx, which the film page has too). On the right the roll's frames lie as small prints on a ring that turns
                              slowly, each leaning a little, with room between them and between the rings (`AIR`, `GAP`); a long
                              roll has more rings, the inner ones turning the other way, as many as make the prints bigger while the
                              middle keeps room for the roll's name (ovals on a tall phone). Only the print under the pointer lifts,
                              straightening as it does and keeping inside the frame; the ring rests under the pointer, and the wheel
                              or a drag spins it. A print pressed: the ring unrolls, every print gliding off it into a strip along the
                              foot, and the one pressed grows into the middle; arrows, keys, the wheel (a frame a notch), a swipe or
                              the strip go one after another, and Esc or Close winds it back, the
                              big one shrinking into its place. Another roll: the prints shrink away and the next roll's pop up, as
                              on the film page. Drawn straight onto the prints each frame, with no re-render, and only when something moved
                              Orbit (filmmaking; Kay's idea, 22 December 2026, from alessandroressia.com, simplified). The page fits
                              the screen and never scrolls (Kay's call; the work pages have no footer, only the works): down the left
                              the page's heading, then the sets alone (Kay's idea): the one chosen opens with its shoots under it (its
                              name folds it again), as the orbit's cards shrink away and the new set's pop up, one after another; a
                              count beside a shoot with more than one clip, no years. The list scrolls in itself (a phone has
                              photography's bar and wall instead of pills to swipe: Kay, 29 December 2026. The kinds of video are four stacks at the top of
                              the wall, then each kind's shoots). On both pages a strip under the ring or the orbit is kept for the words there (`FOOT`). On
                              the right the set's clips float as stills on a slowly turning sphere, near ones bigger and brighter; it
                              rests under the pointer, the wheel or a drag turns it, and a card reached by keyboard comes round to the
                              front. A clip pressed, or a shoot chosen on the left, glides to the middle and plays with its sound, the
                              camera's corners and REC round it, and the rest of its shoot in a strip under it between the arrows. The
                              orbit mixes the shoots, but stepping goes shoot by shoot, so a series plays in its order. The rest go
                              soft behind (blurred, still turning slowly), and around it are its details: the shoot and Kay's role on one side, the crew, the kit and a slate on the other (upright clips),
                              or in a row under it (wide ones, the picture sized to leave them room; on a short, wide screen beside it). The details are the studio's
                              Credits for that shoot, and one left empty doesn't show. Esc, Close or a press on the soft ones send it
                              back to its place in the orbit. Its controls (FilmControls, Kay's yes to the drawing, 31 December 2026): play, a
                              line to drag through it with the logo's red dot, 2x (gold while on, kept for the next films), sound with a volume
                              slider for a mouse, and full screen, its button the logo's frame. They step aside after three seconds of playing and come back with
                              the mouse or a tap; a finger held on the picture plays it at 2x until it lets go. An iPhone's full screen is Apple's
                              own player. The simple view keeps the browser's controls. On a phone it fills the screen, the picture first. Nothing streams
                              until a clip is open, and one video element is kept and reloaded, so the next plays with its
                              sound. Player (the studio's) and stream.ts (a Mux stream: Apple's browsers play it, the rest load
                              hls.js when one is needed. Never hls.js/light: Mux sends the sound apart, and that one plays it silently. A film begins at a size
                              the visitor's line can bring quickly and sharpens from there, is asked for again when the line drops, and
                              says LOADING beside the REC light until it rolls. Mux makes each size the first time someone asks for it,
                              so a film nobody has watched lately takes a few seconds more, once), pictures.tsx (shared: a shot or its stand-in, the play mark, and a pill's
                              square, which shows its set's first picture once there is one). The pills glide from the story to the
                              page with React's ViewTransition (styles in src/app/(play)/kreative/wip.css)
src/components/studio/        the studio's pages: a light table, each shoot a strip of film, picks circled in rec red pencil
src/components/site/          LogoStrip (the studio's Brands just under each side's hero, so they are seen from the first screen:
                              a one-line centred heading, then the logos in one tone sliding sideways, stopping under the pointer,
                              still and centred with reduced motion. Kay's call, 21 December 2026: the standard strip, after a
                              parts list and a credits roll. Headings in `engineerBrands` and `kreativeBrands`. The logos at 1.2
                              times `logoSize`, so their small lettering reads: Kay, 22 December 2026),
                              Logo (every use of the kit: the logo, the wordmark, the frame-lands loops), SideNav, SideMenu, SectionNav
                              (sliding marker), ContactForm (the engineering side's), useFormspree (what every form shares: where it sends, its subject, the
                              spam trap, a pause for anything sent quicker than a person can), Visits (Cloudflare Web Analytics, Kay's choice, 31 December 2026: only on the live site, once `CLOUDFLARE_ANALYTICS_TOKEN` is in Vercel, never
                              /studio or /old), KeepPictures (no save menu and no dragging on photos and videos; a determined person can still take
                              a screenshot), DayPicker (the booking
                              form's calendar in both views, instead of the browser's: a paper leaf, the day ringed in red pencil), SiteFooter, FrameLands and MainLine (the footer's sign-off),
                              ThemeSwitch (light or dark), TurnLink and TurnOver (the particle flip to the other side), Seam (the 404
                              and error pages' ground)
```

## The brand

Kay's brand brief and logo kit (December 2026) are the source; see the memory note on where they live. In short:

- **kaythekreative** is the brand on both sides. The sides' lines: **The Kreative Engineer** and **Kreative with a K**. Plain labels: Software engineer, Photographer and filmmaker. The name on the site is Kayode Kolawole (Kay's choice over the brief's "Kay"): the landing's top left, the nav, the engineering cover, the about card ("Kay, to most people."), the © line. Retired: Kay the Engineer, KayTheEngineer, Kay the kreative, except in the landing's headline, which Kay keeps.
- **The brand name is always a wordmark, in Kay's fonts,** never typed, and each side uses its own: engineering kaythekreative in Big Shoulders, photo and film kay.the.kreative in Condiment. Never the combined both-fonts name. The landing's and the 404's top right sit over the photo and film half, so they carry kay.the.kreative; so does the call sheet, where it signs on the line: the letters stand on it and the y's tail goes through (Kay, 29 December 2026). Page titles and alt text are the only typed copies.
- **The logo** is the framed K, always framed, never redrawn: use the kit's files through `<Logo variant="..."/>`. The small cut from 32 to 47px, the large from 48px, nothing under 32px. Never beside a separate copy of the name: use a frame-lands version instead. Clear space: a quarter of the frame's height.
- **The main line:** "I build things that work and frame things that matter." (`taglines.landing`, `mainLine`). Its pairs (things/things, products/memories, websites/moments, apps/stories) change with the footer's loop (every 2.3 to 2.8s); reduced motion keeps the first, screen readers get the one sentence.
- **The place line:** "Africa-based, currently in The Gambia and open to remote work." (`person.place`)
- **Each side has its own email** (`mail` in `content.ts`; Kay, 30 December 2026): sirkay1001 for everything engineering, kaythekreative1 for everything kreative. Subjects: [Build] and [Shoot] ([Kreate] is retired), and the full Kay is [Shoot] [Build].
- Retired colours (gone from the site, /old aside): mustard `#d4a935`, the off-whites `#e9edf1` and `#f5e8da`, coral `#ff7a4d`, the old REC red `#ff3b2e`, grease pencil `#f0432c`.

## Design system

- **Engineer:** graphite `#0b0d0f`, blueprint grid (`.blueprint`), cyan accent `#6fd3ff`, Martian Mono for display and labels. The highlighter, gold `#f2b562` (`eng-mark`; the brand retired the mustard `#d4a935` for the gold the two sides share), brightens it: the checker's highlighter going over the drawing. Use it for one highlighted phrase per sheet (`Mark`), the calls to act, the sheet numbers and a few small marks. Cyan stays the drawing itself. Motifs: drawing title block, dimension lines, sheet numbers, snapping crosshair. Readability: text never sits straight on the grid. It sits on solid plates sized to it (cards, a schedule table, callouts, chips, the form), so the grid stays visible around the words; big headings get a soft clearing. Each sheet reads its own way: avoid one repeated block treatment.
- **Kreative:** ember `#170c08`, film grain (`.grain`), gold `#f2b562`, Fraunces italic with the SOFT axis at 100 (set once in `@theme`, so every `font-serif` has it). Motifs: light leaks, viewfinder, REC timecode, glowing chips (`.chip-rim`). Rec red `#ff5e3e` (`rec`) is this side's accent and marker, where coral was: "Let's make **something.**", the turn-it-over pills to this side, the full Kay card, the 404's kreative half, the REC dot, warm light. It is the only red on the site: no other reds. On paper rec red is too faint for words (2.6:1), so words in it use `rec-ink`: rec red on dark, a deep red `#bd361a` on paper (Kay's pick, 4.9:1). That deep red is rec red's own light-mode shade, the way amber is gold's, not another red. Don't set it beside gold at the same size. Cyan is the reverse here: faint, and only to mark things: the left corners of the viewfinders, the booking cards and My kreative place's tabs (square, cyan; the right ones round, gold, as in the logo), the thirds, the chips' rims, the full Kay card's blueprint, and highlights (a selection is faint cyan).
- **Shared:** cream `#f3ede4` for the main text on dark. Instrument Sans for body text. Graphite `#0b0d0f` (`graphite`) is for words on the gold band, in both modes.
- **Type roles** (`@utility` in `globals.css`, from the brief): `type-label` (mono 11px, 0.18em), `type-body` (17/27), `type-eng-h1` (40/48), `type-eng-h2` (24/32), `type-eng-display` (the big cover and contact headings), `type-kre-h1` (64/66), `type-kre-h2` (36/42). Use them before a size of your own.
- **Light mode:** dark is the default; the switch in the menu and right of the landing's gauge remembers light (`localStorage` "theme", `data-theme="light"` on `<html>`, put back before the first paint). Engineering on cool paper `#edf0f2`, photo and film on cream `#f3ede4`, text ink `#0b0d0f`, faded text grey `#5f6770`, cyan deepens to `#0071a3`. Gold on paper is one deeper gold, for words, lines, marks, the logo's light files and the particles alike (`kre-gold`, `eng-mark-ink`). Gold words stay gold: no bands behind them and no turning them ink (Kay, December 2026). That gold is **amber `#c98c25`** (Kay's pick, December 2026, over the kit's deep gold `#995c09`, which read brown; it is 2.5:1 on paper, and on 31 December 2026 he saw two deeper ones for small words and kept this): `kre-gold` and `eng-mark-ink` in light mode, the particles' tones, the cursor, and the kit's -light files in `public/brand`, recoloured to match. The brand kit and guide are to be updated to it. Rec red's words are deep red (`rec-ink`). Photo and film is **daylight** on paper (Kay's pick): the viewfinder hero (its ground `--focus-ground`, the sun gold on the paper) and My kreative place (`.place`'s variables) go light with the page, so it flows as engineering does on its paper. It is the same tokens with light values, so a new piece that uses the tokens works in both. A `.stay-dark` piece would keep the dark values; none does at the moment. The engineer's portrait brings its own dark ground on paper, cut out to his outline. Canvases ask `isLight()` each frame. /old has no light mode.
- Fonts are self-hosted in `src/app/fonts` via `next/font/local`.
- Keep custom CSS classes inside `@layer components` in `globals.css`, or they override Tailwind utilities. The kreative side's own classes are in `src/app/(play)/kreative/wip.css` (same layer), loaded only by it and the studio, so the landing and the engineering side stay light.
- Respect `prefers-reduced-motion` everywhere. The landing also has a pause, left of the gauge at the top (`getStill` in `kit.tsx`, remembered between visits): it stops the mark turning by itself, its sway, the light leaks, the grain and the timecode. Anything new there that loops by itself should stop with it (`[data-still]` in `globals.css`). Keep pages light: many visitors are on mobile data in West Africa.

## The studio

`/studio` is where Kay manages his photos and videos (built December 2026; photos on Cloudflare R2, videos on Mux, $0 to run). Nothing links to it, it is noindex, and it is left out of the sitemap.

- **A shoot** holds its photos and its videos together, so the site links them: an album says "Watch the video", a video says "See the photos". Its id is its file name and address and never changes; its **title is what people read, and Kay renames it by typing on it**. Photography's pills are the shoots; filmmaking's are the film sets (Films, Reels, Brand ads, Behind the scenes), edited under Film.
- **Coming soon** is a section of its own beside On the site and Put away (Kay's call, 18 December 2026: it is for new shoots still to come, not a label for ones already there, so an ordinary shoot's page doesn't offer it). Kay names a new shoot there and picks Stills, Stills in motion or both (`addSoon`, `Soon.tsx`), and a card for it floats through My kreative place: "Kreativity in progress" in small, saying "Coming soon". Its photos and videos can go in while it waits, and none show anywhere until "It's ready, show it"; the work pages leave it out. The first two on each side show (`storySoon`), on top of the six sets.
- **Never send `undefined` to a studio action** to clear something: React leaves the field out on the way to the server and nothing changes. Send `null`.
- **Credits** (`Shoot.credits`, `CREDIT_FIELDS` in types.ts; the Credits panel under a shoot's videos): Kay's role, the client,
  the crew, the cast, the location, the camera and kit (one a line), more credits ("Styling: Ada", one a line) and a line about
  it. Shown around the shoot's videos on the filmmaking page. Kay types them: never make any up.
- **Circled** frames are "Favorites", the first roll on the photography page. The first six shoots with photos drift through My kreative place.
- **Draft and live.** Changes save to a draft (`studio/draft.json` in the private bucket). Localhost and the preview site show the draft. kaythekreative.dev shows `studio/live.json`, which only Publish writes (each one is also kept in `studio/history`). Publishing is Kay's to do, or with his yes: it changes what the live site shows, once the studio's code is on `main` (until then the live site doesn't read the list).
- **Blur and watermark** are made into the public pictures and videos, never laid over by the page, and always from the clean original, so either can be changed or taken off (`remake.ts`, through the `/studio/again` route). A blur is boxes in parts of the photo (`Photo.blurs`), photos only. Kay keeps as many watermarks as he likes (`list.watermarks`, at `/studio/watermark`), each with its own place, size and strength, and one is in use for the whole site (`list.watermark`). A change to one gives it a new id, and anything whose `mark` isn't the id in use still has to be made again (`toMark`). Publish is refused until none is left. On videos it is a Mux overlay, and changing it makes a new copy of the video, so its playback address changes.
- **Hero** (`/studio/hero-photo`) keeps the photos of Kay the kreative side goes through (`list.heroes`). He drags them into order
  (`list.heroOrder`, the sax among them as "sax"; `heroOrder()` in types.ts) and picks how the site goes through them (`list.heroPlay`):
  in his order from the first, at random, or just the first (Kay's ask, 21 December 2026). At random the page opens on a different one
  each time it is made again (at most every five minutes, and on Publish), as the first photo is part of the page. `list.hero` is kept
  as the first, for the site as it was. He puts a square on his face and says how close. They carry no watermark. A see-through PNG counts as cut out.
  The line under him is written there too, at the top (`list.heroLine`, up to 120 letters; none yet: `kreativeHero.line`).
- **Deleting for good** is from the bin, one at a time, a shoot's lot, or the whole bin (`emptyBin`, a few at a time, up to 120 a press). It takes them out of R2 and Mux, so it can't be undone, and it holds back anything the live site still shows until a publish. "Tick all" on a shoot's photos bins a whole shoot's photos at once.
- What a remake replaces goes on `list.old` and is cleared by `clearOld` (when the studio opens, through `/studio/tidy`) after ten minutes, once neither the draft nor the live list shows it.
- **When the store can't be reached** (a dropped line, an address that won't look up), the kreative pages show the last list that came
  through rather than break (`work.ts`). On a computer running the site it is kept in `.next/cache` too, and a page waits 4 seconds at
  most for the store before showing it. Live, it only stands in for an error. The studio itself still needs the store.
- **One set of stores.** Localhost, the preview and the live site share the same buckets and Mux environment, so a test upload on localhost is a real one. To test, run a build with `STUDIO_HOME=<a test name>`: it keeps a list of its own, apart from Kay's. Clear up after testing, and never touch what isn't a test.
- Originals are in the private bucket. The public one has WebP sizes only (160, 480, 960, 1600, 2400 wide), with camera details such as location stripped, at addresses nobody can guess.
- Uploads go from the browser straight to the stores. The private bucket's CORS only allows kaythekreative.dev, next.kaythekreative.dev and localhost:3000, so uploads don't work from another port.
- **Signing in:** one password, set by Kay with `npm run studio:password` (never ask for it). `STUDIO_PASSWORD_HASH` and `STUDIO_SECRET` are in `.env.local` and Vercel. Every page, action and route checks for itself (`requireKay`). Eight wrong passwords, then a quarter of an hour's wait; each guess is counted before it is looked at, so a burst can't slip through (`guess` in `session.ts`).
- **Import:** `npm run studio:import -- "<content folder>"` lists what it would send; `--go` sends it to the draft. Titles come from the folder's `content-titles.json`. It skips what is there already, so it can be run again. Number plates to blur are in the same file (`blurs`), and the watermark goes on as things go in.
- Videos are Mux "basic" quality, 1080p at most: free to prepare, about 25 cents a month to store the lot, inside the $20 credit. Don't turn on "plus" or MP4 downloads without asking: they cost.
- A video's still is the middle of it, or the nearest clear moment if that is black or a title card (`clearMoment`); Kay moves it with the slider.
- `dbf` and `naming-ceremony` show children's faces: Kay cleared both to go online on 18 December 2026.
- **Welcome** (`/studio/welcome`, `list.welcome`; Kay, 30 December 2026) is the first visit's welcome: which of its three looks people get,
  and its words, for the seasons too. The previews are the real thing at a computer's and a phone's size and follow the typing; "Play it
  full size" plays it over the studio without remembering a view (`tryWelcome`). "Put the first words back" returns to `content.ts`.
- **Booking** (`/studio/booking`, `list.offers`; Kay, 30 December 2026) is the four cards in "What I'm booked for": each one's name, what
  it is, and who it was for (a client, a shoot, an event). An empty "who for" doesn't show, and none is made up. The letters stay, as the
  call sheet knows a card by its letter. `kreativeOffers` is what shows until he changes one.
- **Privacy** (`/studio/privacy`, `list.privacy`; Kay, 31 December 2026) is the privacy note, typed on as it looks: its title, its first
  words, and its parts, which he can add to, move and take out (20 at most). Each new line in a part is a paragraph. A part with no words
  yet stays off the site. Every change dates the note. From his first change the whole note is kept in the list, so later changes to
  `privacyNote` in `content.ts` no longer reach the site.
- **Brands** (`/studio/brands`, `list.brands`; Kay's ask, 21 December 2026) are the logos of who Kay has worked with, in the strip
  under each side's hero (LogoStrip): Clients and teams, and Brands I've worked with. Each is on one side or both, on the site or put
  away, in his order; one shows only once it has a logo, so a brand can wait for its logo. A logo can be any PNG, SVG, JPEG or WebP:
  `logos.ts` finds its shape (what is see-through, or what differs from the colour round its edge) and makes `tone.webp` (the shape
  in cream; `.logo-tone` turns it ink on paper) and `colour.webp` (its background taken out, to sit on `ground`; only the studio shows
  it for now). Kay's files are in
  his content folder's `worked_with_logos`. Left out by Kay: OrderUp (his own product), FCDA Abuja, and Timothy the Writer, Creative
  Connect and Papaya / The Night Market (no logos). Platr.ng and KoladTech wait for theirs.

## Placeholders waiting on Kay

Search the code for `PLACEHOLDER`.

- A 3:4 photo of Kay for the landing's kreative world: set `landingPeek.kreative.photo` (e.g. `/kay.jpg` in `public`).
- The work (`kreativeWork` in `content.ts`): the photos, videos, albums and sets come from the studio, and the stand-ins go as
  soon as it has something to show. Still stand-ins: the filmmaking place's button and page heading
  ("Selected cuts").
- A YouTube or TikTok handle: until there is a real one, the footer leaves it out.
- Who each booking card was for: Kay writes them in the studio, under Booking.
- A Formspree form that sends to the kreative email: its address goes in `FORMS` in `useFormspree.ts`. Until then both sides' forms use
  the one address, and the subject says which side it is.
- The about card's words (`engineerAbout.body` in `content.ts`) are a first draft from Kay's details on the site. Kay to rewrite.

## The kreative side

Live at `/kreative` since 18 December 2026, when Kay had "Kreativity in progress" taken down (it lives on, small, on the cards of shoots still to come). Until then it was built at `/kreative/final`, hidden behind the red REC dot on that screen; `/kreative/final` and its work pages now redirect to `/kreative` (`next.config.ts`).

- The viewfinder hero (Kay in a framed viewfinder with a low sun behind him, "Kreative with a K." at the top), then "My kreative place" with the floating pills and its two buttons (Stills, Stills in motion). A pill opens that kind's own page. Then "What I'm booked for" and the call sheet.
- The drafts before it (`/kreative/first`, `/kreative/shoot-day`) were deleted in December 2026. They are in git, up to `aae3164`; "Kreativity in progress" is in git up to `cba32e9`.

## The old site

`/old` is the portfolio that was here before, reachable only by typing it: nothing links to it, it is not in the sitemap, and it is marked noindex (a meta tag and a header in `next.config.ts`). Keep it that way. It is a build, not source: the source is commit `23fa097`, built with `output: "export"` and `basePath: "/old"`. Its CV button uses the same `/resume.pdf`.

## Security and speed

- `next.config.ts` sets the security headers. Its content security policy only allows the site itself, Formspree, the media address, Mux and Cloudflare's visit counter (and, in /studio, sending files to the stores), so any new outside service (a video embed, a booking tool) must be added there first or the browser blocks it. It is off in `npm run dev`: test new services with a build. Cloudflare's counter has its two addresses there (its script and where the counts go), not in /studio.
- Every font in `layout.tsx` is sent to every visitor. Fraunces is italic only. Martian Mono's stand-in while it loads is "Martian stand-in" in `globals.css`.
- Files in `public/kay`, `public/work` and `public/brand` are kept by browsers for a week: give a changed file a new name.
- Every form's hidden `_gotcha` field is a spam trap. Leave it empty and hidden. Every box has a most it takes (`maxLength`).
- `.github/workflows/check.yml` lints, builds and audits every pull request, on the Node version in `.nvmrc` (22). Dependabot groups small updates into one pull request a month.

## Next up

1. The kreative side's last stand-ins (see "Placeholders waiting on Kay").
2. **Kay Wrapped 2026:** a tap-through, story-style year in review in the Spotify style.

## Branches

- `main` is the live site: whatever merges into it goes straight to kaythekreative.dev. Ask Kay before merging.
- `redesign/two-sides` is the staging line, shown at https://next.kaythekreative.dev (behind the Vercel login).
- Each piece of work gets its own branch off `redesign/two-sides` and merges back into it, so the preview keeps up.
- Work on the kreative side, like the rest, goes on a branch of its own and live through a pull request into `main`.

## Commands

```
npm run dev         # http://localhost:3000
npm run build
npm run lint
npm run type-check
npm run studio:password   # set the studio's password
npm run studio:import     # put the content folder into the studio (lists only, until --go)
```
