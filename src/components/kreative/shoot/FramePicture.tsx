import Image from "next/image";
import type { Frame } from "@/lib/content";

/*
 * One frame of film: Kay's picture once there is one (`src` in content.ts), and until then a
 * PLACEHOLDER drawn in the same light, different for each kind: places for photos, a face for
 * portraits, a letterboxed still for film.
 */

const TONES: [string, string, string][] = [
  ["#3a130b", "#e0904f", "#ffd9a0"],
  ["#23122a", "#c0566e", "#ffc2b0"],
  ["#33200f", "#f2b562", "#fff0cf"],
  ["#1b1713", "#9a7a5c", "#f0dcc2"],
  ["#3a100a", "#ff7a4d", "#ffd0a8"],
  ["#10181d", "#5f8494", "#cfe6ee"],
];

type Props = { frame: Frame; n: number; sizes: string };

export default function FramePicture({ frame, n, sizes }: Props) {
  if (frame.src) return <Image src={frame.src} alt={frame.title} fill sizes={sizes} className="object-cover" />;
  const [dark, mid, light] = TONES[frame.tone % TONES.length];
  const id = `fr${n}`;
  const film = frame.kind === "Film";
  return (
    <svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" role="img" aria-label={`Placeholder for ${frame.title}`}>
      <defs>
        <radialGradient id={id} cx={0.3 + (n % 4) * 0.14} cy="0.34" r="0.9">
          <stop offset="0" stopColor={light} />
          <stop offset="0.22" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill={`url(#${id})`} />
      {frame.kind === "Photo" && <Place n={n} dark={dark} light={light} />}
      {frame.kind === "Portrait" && <Face n={n} dark={dark} light={light} />}
      {film && <Still n={n} dark={dark} light={light} />}
      {film && <path d="M0 0h300v21H0zM0 179h300v21H0z" fill="#070403" />}
    </svg>
  );
}

type Part = { n: number; dark: string; light: string };

// four places: the sun going down at sea, a lit street, market umbrellas, a town at blue hour
function Place({ n, dark, light }: Part) {
  switch ((n - 1) % 4) {
    case 0:
      return (
        <g>
          <circle cx="98" cy="112" r="21" fill={light} />
          <path d="M0 128h300v72H0z" fill={dark} opacity="0.88" />
          <path d="M78 136h40M70 146h56M84 157h28M76 169h44" stroke={light} strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
          <path d="M212 128c4-12 22-13 40-12l5 12z" fill={dark} />
          <path d="M234 117V84l19 28" fill="none" stroke={dark} strokeWidth="2.5" />
        </g>
      );
    case 1:
      return (
        <g>
          <path d="M0 200 128 96h44l128 104z" fill={dark} opacity="0.8" />
          {[[42, 60, 9], [88, 80, 6.5], [116, 91, 4.6], [258, 56, 9.5], [213, 78, 6.5], [184, 90, 4.6]].map(([x, y, r]) => (
            <g key={x}>
              <path d={`M${x} ${y}v${200 - y}`} stroke={dark} strokeWidth={r / 4} />
              <circle cx={x} cy={y} r={r * 2.2} fill={light} opacity="0.25" />
              <circle cx={x} cy={y} r={r} fill={light} />
            </g>
          ))}
          <path d="M147 152c0-9 6-14 6-14s6 5 6 14l-2 30h-8z" fill="#0a0504" />
        </g>
      );
    case 2:
      return (
        <g>
          {[[58, 92, 62], [150, 76, 70], [246, 96, 60]].map(([x, y, w]) => (
            <g key={x}>
              <path d={`M${x - w / 2} ${y}q${w / 2}-${w * 0.62} ${w} 0z`} fill={dark} opacity="0.9" />
              <path d={`M${x} ${y}v100`} stroke={dark} strokeWidth="3" />
            </g>
          ))}
          <path d="M0 162q75-12 150 0t150 0v38H0z" fill={dark} />
          {[30, 92, 120, 188, 214, 276].map((x, i) => (
            <circle key={x} cx={x} cy={156 + (i % 2) * 5} r="7" fill={light} opacity={0.35 + (i % 3) * 0.2} />
          ))}
        </g>
      );
    default:
      return (
        <g>
          <path d="M0 150V118h26v-20h30v24h24v-40h34v30h22v-46h30v52h26v-22h32v30h24v-14h26v38z" fill={dark} opacity="0.92" />
          <path d="M0 148h300v52H0z" fill={dark} />
          {[[36, 108], [92, 92], [98, 104], [146, 80], [152, 96], [214, 106], [262, 124]].map(([x, y]) => (
            <rect key={`${x}${y}`} x={x} y={y} width="4" height="5" fill={light} />
          ))}
        </g>
      );
  }
}

function Face({ n, dark, light }: Part) {
  const x = [150, 108, 190, 150][(n - 1) % 4];
  const s = [1, 1.18, 1.05, 1.36][(n - 1) % 4];
  return (
    <g transform={`translate(${x} ${s > 1.3 ? 112 : 104}) scale(${s})`}>
      <path d="M0-52c19 0 29 14 29 33 0 14-5 25-12 32-3 3-4 8-3 13 1 5 5 8 11 10 24 8 48 14 54 76H-79c6-62 30-68 54-76 6-2 10-5 11-10 1-5 0-10-3-13-7-7-12-18-12-32 0-19 10-33 29-33z" fill={dark} />
      <path d="M8-51c13 3 21 15 21 32 0 14-5 25-12 32" fill="none" stroke={light} strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      <path d="M39 37c17 7 34 18 39 62" fill="none" stroke={light} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
    </g>
  );
}

// film: someone behind a camera, two people dancing, a product on a table, a singer and a mic
function Still({ n, dark, light }: Part) {
  const ink = "#090504";
  switch ((n - 1) % 4) {
    case 0:
      return (
        <g fill={ink}>
          <circle cx="112" cy="82" r="15" />
          <path d="M84 180c0-44 10-72 30-72s30 24 30 72z" />
          <path d="M126 76h46v26h-46zM172 82l17-7v28l-17-7z" />
          <path d="M150 102v78M150 108l-18 72M150 108l20 72" stroke={ink} strokeWidth="3.5" />
          <circle cx="188" cy="89" r="4" fill={light} />
        </g>
      );
    case 1:
      return (
        <g fill={ink}>
          <circle cx="132" cy="74" r="12" />
          <circle cx="166" cy="72" r="12" />
          <path d="M116 180c2-52 4-90 18-90s20 20 18 40c8-24 10-42 18-42 14 0 20 46 24 92z" />
          {[40, 78, 226, 262].map((x, i) => (
            <circle key={x} cx={x} cy={50 + (i % 2) * 18} r="7" fill={light} opacity="0.55" />
          ))}
        </g>
      );
    case 2:
      return (
        <g>
          <path d="M0 136h300v44H0z" fill={dark} />
          <path d="M128 136V86c0-4 4-6 8-7V62h26v17c5 1 8 3 8 7v50z" fill={ink} />
          <path d="M136 96h26v22h-26z" fill={light} opacity="0.9" />
          <path d="M92 140h114" stroke={light} strokeWidth="2" opacity="0.4" />
        </g>
      );
    default:
      return (
        <g fill={ink}>
          <path d="M176 60 104 180H60L166 54z" fill={light} opacity="0.16" />
          <circle cx="150" cy="84" r="14" />
          <path d="M122 180c0-46 12-74 30-74 18 0 26 30 30 74z" />
          <path d="M172 180V92" stroke={ink} strokeWidth="3" />
          <ellipse cx="171" cy="88" rx="5" ry="7" />
        </g>
      );
  }
}
