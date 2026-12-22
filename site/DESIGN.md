# DESIGN

Read this before writing a screen. It is the contract the code follows, and the tests enforce the parts that can be measured.

## The first screen

A stranger decides in the first screen whether to keep looking. It carries five things, in this order, and nothing else:

1. **One sentence that names the problem.** Not the product, not the technology. `hero.title` in `messages/*.json`.
   Here: "Check the plot file before it holds up the shipment." If a stranger cannot say what is wrong in the world after reading it, rewrite it.
2. **What the product is, for whom**, in one sentence (`hero.lead`).
3. **The product itself**: the checker (`HeroCheck`, `components/check/hero-check.tsx`), running the app's own engine on the
   examples of `/try`. The first answer is stamped on arrival and one tap changes it. On a laptop it sits in a drawn browser
   beside the headline. On a phone it is a card with no address bar, right under the button, and the stamp must be visible
   without scrolling on an iPhone 13 (390 × 664, measured in `tests/e2e/hero.spec.ts`).
4. **One primary action** that starts the real product (`hero.primary` → `/try`). One accent-coloured button per screen.
   No second link that goes to the same place under another name.
5. **How it works, in one sentence** (`hero.how`): the mechanism, not a slogan. "How does it know?" is the first question
   anyone asks. Then one line on what trying it costs them (`hero.proofTry`). Write to the user, not to the judge.

Above it sits the event strip: what this build is, what is simulated, and links to slides, demo video and source
(`kit.config.json`; all eight BCH BLAZE 2026 winners we captured carry such a strip). On a phone it is one line
(`notice.short`), because every line above the headline pushes the answer off the first screen; `home.proof` then says the map is recorded.
Below it: the steps, the endings that fail, and "What is real in this build" (honest limits, low on the page, written by us).

**At least one real image on the first screen.** The logo is an `<img>` of the generated `app/icon.svg`, which is the floor
(a first screen of text and line icons only reads as a generic dashboard). Add a real product capture or photo as soon as you have one.

**The hero is the running product, and it rests on the first example.** Until 22 December the picture beside the headline was
a plot over a forest edge that ended on `Needs review`, on the rule that a hero rests on the conflict. It could only be
watched, and on a phone it sat below the first screen, so a visitor read about a checker without meeting one. Now the
checker is there and answers: it rests on `Evidence complete`, the answer people want, and the four files that fail are one tap
away in the same box. The conflict keeps its place further down, where the forest map counts that plot when the reader
arrives (`WorldFigure whenSeen`, `data/world-input.json`).

Keep one name for one thing. If a step is called "Sent", the final stamp can say "Paid"; if a step is called "Paid", it cannot.
Words a visitor has never heard ("demo stage", "judge path", "endings") do not go on the first screen.

This list was corrected by measurement. Pairs of readers with no context read the first screen four times (29 Nov 2026); each
round removed what they named: no product above the fold on a phone, no mechanism, "Paid" meaning two things, unlabelled
cards, a hero that showed the happy ending. Run that test on your own first screen before you ship: two fresh readers, two
images, six questions (what is this, for whom, what would you click, what proof, what confuses, score 1 to 5).

## One vertical flow

The app is one flow, end to end, on synthetic data, with no wallet, login or key:
`/` (the pitch, with the examples answered in place) → `/try` (paste or pick an example → one answer, each reason, each plot on the map) → `/judges` (the guide).
A second flow is a second product; do not start one.

## Tokens

Values are measured, not picked. Chain: `design/tokens.json` (values) + `kit.config.json` (this entry's identity)
→ `npm run tokens` → `app/tokens.css` + `app/icon.svg` → mapped to Tailwind names in `app/globals.css`.
Change the look by editing the two JSON files. Components contain no colour or size literal (`npm test` fails if one appears).

| Role | Tailwind name | Light | Dark | Use |
|---|---|---|---|---|
| Page | `background` | `#fffcf6` | `#0b1010` | page, cards, device screens |
| Ink | `foreground` | `#181818` | `#fafafa` | text, rules, device bezels, selected state |
| Accent | `primary` | `#ff2f00` | same | the one primary button, progress, the stamp. Never body text (3.6:1 light, 5.2:1 dark) |
| Accent soft | `accent` | `#ffdfd4` | `#2d140e` | reserved for emphasis backgrounds |
| Quiet fill | `secondary`, `muted` | ink 6 % / 4 % on page | same | chat bubbles, secondary badges |
| Rule | `border`, `input` | `#e3e1db`, ink 28 % | `#282c2c`, ink 28 % | table rows, field outlines |
| Event strip | `strip` | ink | ink 12 % on page | the line above the header; a white strip on a dark page would outshine the headline |

**Two palettes, chosen by the reader's device** (`kit.config.json` → `theme: "auto"`; `"light"` or `"dark"` ships one only). There is no
switch on the page: Jira's own panel follows its theme, and the site does the same. `npm run tokens` measures the same seven
contrasts on both palettes and refuses to write a palette that fails one; `tests/e2e/dark.spec.ts` then measures every text on
the rendered pages. What changes in the dark: frames keep their line and lose the shadow (a light shadow is a glow), and the
forest map is its own image on the dark page (`public/world-dark.svg`, same pixels). What does not: the forest green (data),
the screenshots of Jira, the icon and the share card. One accent. Set `accent` to a hex to rebrand; text on the accent is chosen by measured contrast.

**Type.** Figtree for everything, Geist Mono for data only (money, clock, ids, links). Self-hosted in `public/fonts`, OFL.
Seven sizes, fluid between phone (390 px) and desktop (1440 px): `text-7xl` hero · `text-3xl` page and section titles ·
`text-xl` sub-headings and captions · `text-lg` lead · `text-base` body · `text-sm` notes and controls · `text-xs` small data.
Headlines are bold with `tracking-display`. Sentence case everywhere. Lines stay under about 70 characters (`max-w-prose`).

**Space.** Tailwind's spacing scale on an 8 px unit; `mt-section` / `pt-section` between sections; `max-w-content` (1280 px) page width.
**Shape.** Radius from `kit.config.json` (`radius`), scaled per role (`rounded-lg` controls, `rounded-xl` cards, `rounded-frame` devices).
Flat surfaces: a border OR the one frame shadow, never both, and no card inside a card.

## Components

`components/ui` is shadcn/ui (add more with `npx shadcn@latest add <name>`; keep every control at least `h-touch`).
`components/kit` is reusable across entries. `components/product` is the sample product and is what you replace.

| Kit component | What it is for |
|---|---|
| `PhoneFrame`, `BrowserFrame` | The product shown as itself, in CSS-only frames |
| `Stepper` (rail, list) | Timed stepper: the bar fills for as long as the step takes |
| `CountUp` | A number that climbs to its new value (money, clock) |
| `Stamp` | The outcome landing, in one word |
| `Segmented` | Two to four exclusive choices, as native radios |
| `NoticeBar`, `BuildStatus` | The honest strip on top, the honest table at the bottom |
| `LangToggle`, `Providers`, `useT()` | Language switch and text lookup |

`data/try.json` (generated by the root `scripts/jana-laman.mjs`) holds the examples, the app texts and the engine asset URLs.

## Motion

- Animate `transform` and `opacity` only. No animated `filter: blur` or `backdrop-filter` (it crashes WebKit), no glass header.
- One unprompted moment per page: the hero run plays once. Everything else answers an action.
- The wow is something that moves and means something: several devices in one screen, a stepper against a clock, a total that climbs.
- `prefers-reduced-motion`: transforms are dropped and the hero shows its end state. State still changes.

## Every screen has all its states

Empty, working, done, and at least one failure that says what happened and what to do next, in the interface's voice.
Buttons say what they do, and the toast repeats the same words. Errors do not apologise and are never vague.
Focus moves to the heading when the state changes; status text is `aria-live`. Every tappable thing is at least 44 px.

## Words

All visible text lives in `messages/en.json` and `messages/ms.json` (same keys, tested). No text in components.
`{name}` and `{event}` come from `kit.config.json`. Name things the way the user would, not the way the system is built.

## Not here

Purple or blue gradients, emoji as icons, a grid of identical cards, rows of decorative line icons, eyebrow labels in capitals,
decorative numbering (01 / 02 / 03), stock photos, "seamless / unlock / revolutionize", fonts or icons from a third-party CDN.

## Starting a new entry from this

1. `kit.config.json`: name, slug, event, URL, repo, accent, radius.
2. `messages/*.json`: the problem sentence first, then the rest. Both languages.
3. `data/try-input.json` and `components/check/`: the examples and the checker (this entry's product).
4. `npm run tokens && npm test && npm run build && npm run e2e`, then `npm run og` for the share card.
5. Keep the honest limits (README, `home.limits`) true every time scope changes.
