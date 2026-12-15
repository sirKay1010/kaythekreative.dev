/*
 * The logo kit's files, as they are: every use of the logo, the names and the frame-lands versions
 * goes through here. Never redraw them. The files live in public/brand, with the kit's own names.
 *
 * Each piece comes in a file for dark grounds and one for light (the -light files in deep cyan and
 * deep gold, or the ink names). Both are in the page and the theme shows one (globals.css), so a
 * switch of theme never waits on a download. The light one is lazy, so a dark page never fetches it.
 *
 * The wrapper sets the height (a class such as h-8); the width follows the file's own proportions.
 * The logo itself picks its cut from the height it is given: the small cut, with heavier corners,
 * from 32 to 47px, the large cut from 48px up. Nothing goes below 32px.
 */

const ART = {
  "logo-small": { dark: "logo/logo-small.svg", light: "logo/logo-small-light.svg", w: 240, h: 240 },
  "logo-large": { dark: "logo/logo-large.svg", light: "logo/logo-large-light.svg", w: 240, h: 240 },
  // kaythekreative in both sides' colours and both fonts: kaythe in Big Shoulders and cyan, kreative in Condiment and
  // gold. Kay's pick of the kit's three two-colour names: kreative is always in Condiment
  "name-two-colour": { dark: "wordmarks/two-colour-both-fonts-dark.svg", light: "wordmarks/two-colour-both-fonts-light.svg", w: 342.32, h: 78.42 },
  // photo and film's name, kay.the.kreative in Condiment, in ink: for paper that stays paper in both modes (the call sheet)
  "name-kreative-ink": { dark: "wordmarks/kay-the-kreative-ink.svg", light: "wordmarks/kay-the-kreative-ink.svg", w: 543.3, h: 152.9 },
  // the frame lands in motion: the logo, the first K, the K of kreative, the whole name, and back (9.8s, still with reduced motion).
  // Engineering's is the kit's loop with kreative in Condiment (the both-fonts name), rebuilt from the kit's own pieces
  // (scripts/brand/both-fonts.py: the photo and film loop's Condiment k and reative, placed as the both-fonts wordmark has them)
  "motion-engineering": { dark: "motion/frame-lands-motion-engineering-both-fonts.svg", light: "motion/frame-lands-motion-engineering-both-fonts-light.svg", w: 589.84, h: 177.53 },
  "motion-photo-and-film": { dark: "motion/frame-lands-motion-photo-and-film.svg", light: "motion/frame-lands-motion-photo-and-film-light.svg", w: 690.75, h: 234.25 },
} as const;

export type LogoVariant = "logo" | keyof typeof ART;

type Props = {
  variant: LogoVariant;
  /** the height it is drawn at, in px: picks the logo's cut, and sizes it when no class does */
  size?: number;
  className?: string;
  /** what it says to screen readers; leave empty where words beside it already say it */
  alt?: string;
  /** "fixed" keeps one file whatever the theme, for a piece whose ground never changes (dark glass, the call sheet's paper) */
  ground?: "theme" | "fixed";
};

export default function Logo({ variant, size, className = "", alt = "", ground = "theme" }: Props) {
  const key = variant === "logo" ? ((size ?? 48) < 48 ? "logo-small" : "logo-large") : variant;
  const art = ART[key];
  const style = size ? { height: size } : undefined;
  const img = "block h-full w-auto max-w-none";
  return (
    <span className={`inline-block shrink-0 ${className}`} style={style} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the kit's SVGs, served as they are */}
      <img src={`/brand/${art.dark}`} width={art.w} height={art.h} alt="" draggable={false} className={`${img} ${ground === "theme" ? "on-dark" : ""}`} />
      {ground === "theme" && (
        // eslint-disable-next-line @next/next/no-img-element -- as above
        <img src={`/brand/${art.light}`} width={art.w} height={art.h} alt="" draggable={false} loading="lazy" className={`${img} on-light`} />
      )}
    </span>
  );
}
