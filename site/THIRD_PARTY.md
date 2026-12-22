# Third-party code

Code and assets in this repository that we did not write. Everything else was written for this entry.

## Copied into the repository

| Path | Source | Licence | Changes |
|---|---|---|---|
| `components/ui/{badge,button,input,label,sonner}.tsx` | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) @ `0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, added with `shadcn` CLI 4.23.1 (style `new-york`) | MIT, © 2023 shadcn (`components/ui/LICENSE-shadcn.md`) | Sizes raised to the 44 px touch floor; colours limited to tokens; dark-mode classes and `next-themes` removed (one theme). `label.tsx` is unchanged. |
| `public/fonts/figtree-latin.woff2` | [Figtree](https://github.com/erikdkennedy/figtree) | SIL OFL 1.1 (`public/fonts/OFL-Figtree.txt`) | Latin subset, variable weight |
| `public/fonts/geist-mono-latin.woff2` | [Geist Mono](https://github.com/vercel/geist-font) | SIL OFL 1.1 (`public/fonts/OFL-GeistMono.txt`) | Latin subset, variable weight |

## Installed from npm (not copied)

| Package | Version | Licence |
|---|---|---|
| next | 16.4.6 | MIT |
| react, react-dom | 19.3.1 | MIT |
| tailwindcss, @tailwindcss/postcss | 4.3.5 | MIT |
| motion | 14.14.0 | MIT |
| radix-ui | 1.8.1 | MIT |
| cn | 0.5.2 | MIT |
| class-variance-authority | 0.7.1 | Apache-2.0 |
| lucide-react | 1.83.0 | ISC |
| sonner | 2.0.8 | MIT |
| @playwright/test (tests only) | 1.65.1 | Apache-2.0 |
| typescript (build only) | 5.9.3 | Apache-2.0 |

Licences were read from each package's `package.json` in `node_modules` at install time.

## Our own pre-event code

This repository started from our own starter kit (`mula/app` at kit commit `fe88c25a2ca4eaaa739d80966161d04dc2d8be82`, copied 2026-12-12): design tokens, `components/kit`, the test floor, the deploy template and a sample product (`components/product`, `messages/`, `data/demo.json`).
Replaced during the event (14 Dec 2026, C13): the sample product is gone. Removed: `components/product/`,
`components/kit/build-status.tsx`, `components/kit/stepper.tsx`, `data/demo.json`, `lib/money.ts`, `lib/run.ts`,
`app/(site)/stage`, `app/(site)/dev`. Written for Cutoff: `app/(site)/page.tsx`, `app/(site)/try`, `app/(site)/judges`,
`app/deck`, `components/check/`, `components/judges/`, `components/launch/`, `lib/engine.ts`, `lib/launch.ts`, `lib/gate.ts`,
`proxy.ts`, `messages/`, `data/`, `content/`, `public/engine/`, `public/product/`, `public/world.svg`, `public/world-dark.svg`, `public/og.png`,
the e2e specs and this README. `public/engine/borders.json` is Natural Earth 1:50m (public domain, see the root
`THIRD_PARTY.md`); `public/engine/forest-tile.bin` is derived from JRC GFC2020 v4 (EUPL 1.2, see `docs/DATA-SOURCES.md`).
