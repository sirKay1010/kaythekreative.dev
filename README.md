# kaythekreative.dev

The personal site of Kayode "Kay" Kolawole. One person, two sides: a software engineer and a photographer and filmmaker.

The name carries both. **kaythekreative** is the kreative side, and **.dev** is the engineer side.

## The idea

**Same Kay, turned over. Pick a side.**

The landing is a split screen, with a blueprint on the left and ember on the right. A particle mark floats on the seam and turns over as you lean. It shows `</>` for the engineer side and a camera for the kreative side, and halfway through the turn it stands up as the K. Pick a side to go in.

| Route | Side | What lives there |
| --- | --- | --- |
| `/` | Both | The landing: pick a side |
| `/engineer` | Kay the Engineer | Work, freelance and contract hire, experience, tools, contact |
| `/kreative` | Kay the kreative | Kreativity in progress: the photo and film side is still being made |

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack) and TypeScript
- Tailwind CSS 4
- Canvas 2D particle effects, with no WebGL or animation library, to keep pages light on mobile data
- Self-hosted fonts: Martian Mono, Fraunces and Instrument Sans
- Formspree for the contact forms

## Running it

```bash
npm install
npm run dev         # http://localhost:3000
npm run build
npm run lint
npm run type-check
```

## Where things live

```
src/lib/content.ts          all copy and data: edit here first
src/lib/shapes.ts           particle shapes and the landing marks
src/app/engineer/page.tsx   the engineer side
src/app/kreative/page.tsx   the kreative side
src/components/landing/     the landing
src/components/site/        shared nav, footer, contact form
```

Project notes, design rules and decisions live in [`CLAUDE.md`](CLAUDE.md).
