# Cutoff

A payment screenshot is not a payment. Cutoff gives chat sellers one link, and both sides watch the same status until the money has actually arrived.

> Sample product of the entry starter kit. Replace this file with your own; keep the section order.

## Judges: quick start (2 minutes)

No wallet, no login, no API key. Everything runs in the browser on demo data.

1. Open the site. The phone in the hero plays one payment from request to "Paid".
2. Click **Create a payment request**, type what it is for, submit. Watch it go from waiting to arrived.
3. Run it again with **Pays too little**, then **Never pays**. These are the endings that fail.
4. Click **Watch one payment**: seller, customer and ledger on one screen. Press **Play**, or **Next step** to walk it.

| Where to look | What it shows |
|---|---|
| `/` | The problem in one sentence, the product in a frame, what is real in this build |
| `/try` | The whole product on one screen, with every state and both failures |
| `/stage` | All three actors at once, a timed stepper, a clock that runs fast |
| `/dev` | Every component in every state |

## Run it

```bash
npm ci
npm run build
npm run start        # http://localhost:3000
```

Node 22 or newer. `npm run dev` for development.

## Change it without touching code

| What | Where |
|---|---|
| Name, event, URL, links to slides / video / source, accent colour, corner radius, languages | `kit.config.json` |
| Every visible sentence, in English and Malay | `messages/en.json`, `messages/ms.json` |
| Steps, timings, scenarios, seed data, the build-status table | `data/demo.json` |
| Fonts, type scale, spacing, base colours | `design/tokens.json`, then `npm run tokens` |

The design rules are in [DESIGN.md](DESIGN.md).

## Tests

```bash
npm test             # no colour or size outside tokens, same keys in every language, motion rules
npm run e2e          # judge path + visual floor, WebKit iPhone 13 and Chromium 1440 (needs a build)
```

The e2e suite walks the judge path above, both failures, the language switch and reduced motion. The floor checks
every page at 320 px and in both languages: no horizontal overflow, every tappable thing at least 44 px, clean console.

## Deploy

`Dockerfile` builds a standalone image. `deploy/` holds a compose file, a Traefik route with compression, and
`deploy.sh` (build, start, verify, roll back). Copy `deploy/site.env.example` to `deploy/site.env` first.

## Third-party code

See [THIRD_PARTY.md](THIRD_PARTY.md): shadcn/ui components (MIT), Figtree and Geist Mono (OFL 1.1), and the npm packages.

## Honest limits

- Payments are simulated. No bank, wallet or payment provider is called, and no money moves.
- The demo customer follows a script: pays in full, pays too little, or never pays.
- There is no account system and nothing is stored; a reload starts clean.
- Payout to the seller's account is not built.
