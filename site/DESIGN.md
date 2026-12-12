# DESIGN

Read this before writing a screen. It is the contract the code follows, and the tests enforce the parts that can be measured.

## The first screen

A stranger decides in the first screen whether to keep looking. It carries five things, in this order, and nothing else:

1. **One sentence that names the problem.** Not the product, not the technology. `hero.title` in `messages/*.json`.
   Here: "A payment screenshot is not a payment." If a stranger cannot say what is wrong in the world after reading it, rewrite it.
2. **What the product is, for whom**, in one sentence (`hero.lead`).
3. **The product itself**, built from the same components the app uses, playing one run on load. On a laptop it sits in a
   drawn phone (`HeroPhone`). On a phone it is the product's key card with no frame around it (`HeroCard`), ABOVE the button:
   a phone does not need a picture of a phone, and a first screen that is only text loses the reader.
4. **One primary action** that starts the real product (`hero.primary` → `/try`). One accent-coloured button per screen.
   No second link that goes to the same place under another name.
5. **How it works, in one sentence** (`hero.how`): the mechanism, not a slogan. "How does it know?" is the first question
   anyone asks. Then one line on what trying it costs them (`hero.proofTry`). Write to the user, not to the judge.

Above it sits the event strip: what this build is, what is simulated, and links to slides, demo video and source
(`kit.config.json`; all eight BCH BLAZE 2026 winners we captured carry such a strip).
Below it: the steps, the endings that fail, and "What is real in this build" (honest limits, low on the page, written by us).

**At least one real image on the first screen.** The logo is an `<img>` of the generated `app/icon.svg`, which is the floor
(a first screen of text and line icons only reads as a generic dashboard). Add a real product capture or photo as soon as you have one.

**The hero rests on the conflict, not on the happy ending.** If the headline says "a screenshot is not a payment", the
picture beside it must show a screenshot that says one thing and a bank that says another (`data/demo.json` → `hero.scenario`).
A resting state where everything went fine tells the reader the product added nothing.

Keep one name for one thing. If a step is called "Sent", the final stamp can say "Paid"; if a step is called "Paid", it cannot.
Words a visitor has never heard ("demo stage", "judge path", "endings") do not go on the first screen.

This list was corrected by measurement. Pairs of readers with no context read the first screen four times (29 Nov 2026); each
round removed what they named: no product above the fold on a phone, no mechanism, "Paid" meaning two things, unlabelled
cards, a hero that showed the happy ending. Run that test on your own first screen before you ship: two fresh readers, two
images, six questions (what is this, for whom, what would you click, what proof, what confuses, score 1 to 5).

## One vertical flow

The app is one flow, end to end, on synthetic data, with no wallet, login or key:
`/` (the pitch) → `/try` (form → waiting → arrived, plus two endings that fail) → `/stage` (every actor on one screen).
`/dev` shows every component in every state. A second flow is a second product; do not start one.

## Tokens

Values are measured, not picked. Chain: `design/tokens.json` (values) + `kit.config.json` (this entry's identity)
→ `npm run tokens` → `app/tokens.css` + `app/icon.svg` → mapped to Tailwind names in `app/globals.css`.
Change the look by editing the two JSON files. Components contain no colour or size literal (`npm test` fails if one appears).

| Role | Tailwind name | Light value | Use |
|---|---|---|---|
| Page | `background` | `#fffcf6` | page, cards, device screens |
| Ink | `foreground` | `#181818` | text, rules, device bezels, selected state |
| Accent | `primary` | `#ff2f00` | the one primary button, progress, the stamp. Never body text (3.6:1) |
| Accent soft | `accent` | `#ffdfd4` | reserved for emphasis backgrounds |
| Quiet fill | `secondary`, `muted` | ink 6 % / 4 % on page | chat bubbles, secondary badges |
| Rule | `border`, `input` | `#e3e1db`, ink 28 % | table rows, field outlines |

One theme (`kit.config.json` → `theme`). One accent. Set `accent` to a hex to rebrand; text on the accent is chosen by measured contrast.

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

`lib/run.ts` is the state machine that plays one run against the clock; hero, judge path and stage all read it.
`data/demo.json` holds steps, timings, scenarios and seed rows.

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
3. `data/demo.json` and `components/product/`: your steps, your scenarios, your three screens.
4. `npm run tokens && npm test && npm run build && npm run e2e`, then `npm run og` for the share card.
5. Update the "What is real in this build" rows (`data/demo.json` → `build`) every time scope changes.
