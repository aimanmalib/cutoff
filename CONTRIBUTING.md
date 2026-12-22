# Contributing

Use Node 22 (22.23.4 or later for the Forge CLI). `npm ci` installs everything, including the Forge CLI (`npx forge`), and `npm run pratonton` opens the app's screens at
<http://127.0.0.1:4320/> without an Atlassian account.

## Where things go

- A geometry rule belongs in `engine/`, which must stay free of Forge and browser imports. Add a plot file that fails the rule to
  `tests/emas/`, with its context and expected answer.
- Limits and lists belong in `config/rules.json`. Quotes belong in `config/sources.json` and must match the stored source word for word;
  `tests/sources.test.ts` checks that.
- Screen text belongs in `locales/en.json` and `locales/ms.json`, under the same keys.

## Regenerate what is generated

```bash
node scripts/jana-checks.mjs     # docs/CHECKS.md
node scripts/jana-contoh.mjs     # sample data and the numbers in docs/JUDGES.md
node scripts/jana-laman.mjs      # what the demo site takes from the app
```

The tests fail when one of these is out of date.

## Before a pull request

Run `GERBANG_TANPA_SITE=1 bash scripts/gerbang-ujian.sh` for types, unit tests, language files and the manifest. Drop the variable to
add the browser tests and the site. Keep a pull request to one topic, and use made-up plots only: never a real farm's coordinates.
