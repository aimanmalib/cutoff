# Changelog

All notable changes to Cutoff, the Jira app, and to its demo site. Dates are UTC. The app versions are the
Forge production versions judges install; the site versions are the images behind `cutoff.sasateguh.com`.

## [Unreleased]

- The demo site follows the reader's device: on a dark one, every page uses the dark palette, and the forest map is drawn on
  the dark page. The token script measures the same seven contrasts on both palettes (lowest for body text: 4.78:1 light,
  5.16:1 dark), and a browser test measures every text on four pages in the dark, down to 320 px. The app is unchanged.
- That test found a web address wider than a 320 px screen (`/judges/independent-check`, 19 px over). It now breaks.

## [1.1.1] 2026-12-22

The production app (commit 9118ea2) is the same as in 1.1.0. Demo site v0.2.23, checks and texts:

- The first screen of the demo site is now the checker itself. It arrives with the first sample file answered, and the
  other four are one tap away. On an iPhone 13 the answer is visible without scrolling. The forest map that used to be
  there has its own section further down and starts counting when the reader reaches it.
- In Safari, a plot whose geometry is blocked was an empty grey box: the outline was drawn in raw degrees, a frame too small
  for that browser. It is now drawn in a fixed frame, and a browser test measures the ink of all five sample plots.
- The Forge CLI refuses to run on a Node version outside its own range. The last check before Submit, the deploy script and
  the rollback script now read that range and use the newest installed Node that fits it (`scripts/node-forge.mjs`), or name
  the version they need. Before this, the check reported three correct installs as failed. The app is unchanged.
- The same check no longer reports good links as failed on a busy computer. It asked GitHub whether a repo is private with a
  call that stopped everything else for seconds, so links loading beside it timed out. The call now runs beside them, once
  per repo.
- The submission text says the sub-tasks in *Related work* were read on the production app, with the panel text saved in
  `docs/bukti/w2/`. The judges' guide says to clear a *Jira* filter in Rovo Search, because it hides the plot set documents.
- The judges' guide and the testing instructions say that Rovo Search listed the plot set documents on one of our two sites
  only. On the other they were still missing three hours after Cutoff sent them (`docs/bukti/w2/search.txt`).

## [1.1.0] 2026-12-22

- *Related work* lists a shipment's sub-tasks again. Teamwork Graph has answered the hierarchy query with «not implemented»
  on our production site since 19 December, so the panel then reads the sub-tasks from a second Teamwork Graph query, the
  project's 25 most recently updated work items. A sub-task that is not among them is named as not read, and linked,
  blocking and parent work is still shown as not offered. No new permission. Measured in development on 22 December: three
  of three sub-tasks with their status, in three runs (`docs/bukti/v11/`).
- Deployed 22 December: production app on both Jira sites (commit 9118ea2) and demo site v0.2.22.

## [1.0.2] 2026-12-22

The production app (commit 7e0cbf2) and the demo site (v0.2.20) are the same as in 1.0.0. Tooling and evidence only:

- The last check before Submit (`scripts/semak-akhir.mjs`) reads links and Forge install lists several at a time, so it takes
  about a minute instead of more than 100 seconds. It checks the same things and prints them in the same order.
- `docs/bukti/n12/` holds the last judge run on the production app (all six steps passed, with what differed from the guide)
  and the output of that check. The first gallery caption in the submission text is shorter, to fit the form's limit.

## [1.0.1] 2026-12-21

The production app (commit 7e0cbf2) and the demo site (v0.2.20) are the same as in 1.0.0. One tooling fix:

- The check that runs once the demo site turns public now reads the page list the site deploy verifies (`/`, `/try`,
  `/judges`) instead of a removed page, so it no longer reports a correct public site as broken
  (`scripts/semak-selepas-suis.sh --senarai` prints the list). A test checks that every listed page exists.

## [1.0.0] 2026-12-21

The version tagged `v1.0.0` for Codegeist 2026 judging. The production app judges install is the build deployed on
19 December from commit 7e0cbf2 (later commits change only the measurement scripts under `src/real-data/` and the docs,
not the app); the demo site is v0.2.20.


- The demo video is now the cut with three live screen recordings in place of still scenes (Load sample, a work item's
  decision and map, Jira refusing Done on a Blocked shipment): https://youtu.be/v98fnBvDgAw, same 173 s and voice. Both
  READMEs, the submission text and demo site v0.2.20 (20 December) link it.

- Cutoff's forest screening checked against a second, independently made map (ESA WorldCover 2020) on the 740 OpenStreetMap
  plantation outlines, with the method and threshold committed before the run: the second map sees tree cover on 41 of the 42
  outlines Cutoff flags as forest (`docs/INDEPENDENT-CHECK.md`). Demo site v0.2.19 (19 December) serves the page from the
  judges' guide.
- *Related work* no longer shows Teamwork Graph's raw «An operation is not implemented» error. On 19 December the graph
  answered every read on our production site that way; the section now says the read is not offered on the site yet and
  never calls the shipment empty. Real errors still say the graph did not answer. Deployed 19 December: production app on
  both Jira sites (commit 7e0cbf2) and demo site v0.2.18 (judges' guide).
- Demo site v0.2.17 (19 December): each of the three answers on the home page shows its real Cutoff panel in Jira
  (CUT-4 Blocked, CUT-3 Needs review, CUT-1 Evidence complete); the demo video shows its poster and one play button, and
  the YouTube player loads only after the press.
- Deck slide 2 (Potential Impact) carries the OpenStreetMap measurement in one line, from `data/real-data/ringkasan.json`;
  demo site v0.2.15 serves the new deck (18 December).
- The same engine and forest screening run on 740 plantation outlines mapped on OpenStreetMap in Malaysia, Indonesia and
  Côte d'Ivoire (`node scripts/real-data/ukur.mjs`, results in `docs/REAL-DATA.md`); no change to the app.
- Deployed 18 December: production app on both Jira sites (commit 638daa0) and demo site v0.2.14 carry the *Related work* change below.
- *Related work* no longer warns «could not read everything» when Teamwork Graph answers that a read is not implemented yet
  (measured on the linked, blocking and parent group on 18 December); real errors still warn. The rule is `graph.related.notSupported`
  in `config/rules.json`.
- The judges' guide says how long Rovo Search takes to list the Teamwork Graph documents (18 minutes after Connect on our
  production site) and no longer promises linked, blocking or parent work items in *Related work*. Its link to the connector
  details, a 404 on the site, now opens `/judges/connector` (site v0.2.13, 18 December).
- The submission text now opens its Inspiration with where the problem is felt and who the app is for, and the Teamwork Graph
  write-up ends with what was checked on the production app on 18 December 2026.
- The final demo video (173 s, every product picture captured in Jira) replaces the 76 s video in both READMEs, the
  submission text and the site (v0.2.11), with a new poster frame taken from it.
- Under **Evidence complete**, a shipment with no forest plot now says that none was forest on 31 Dec 2020, so no
  evidence is needed. It used to read «0 with reviewed forest evidence» (deployed 17 December).
- **Related work** asks Teamwork Graph again, up to three times in all, when the whole answer failed. On 18 December the
  graph answered «Permission checks are temporarily unavailable» and then the same list a few seconds later (deployed 18 December).
- **Related work** also asks again when only part of the answer failed, for the missing groups only, and keeps what it
  already read. After the production connector was connected on 18 December, CUT-3 listed its sub-tasks but «could not read»
  the linked work items because of a passing Teamwork Graph error (deployed 18 December).
- The demo site (v0.2.12) carries the same engine bundle and settings as the app deployed on 18 December.
- The `v1.0.0` tag is still to come.

## 2026-12-17

### Changed
- The README pictures are cut from screenshots of Cutoff in a real Jira site: the forest result on the Cutoff
  page, and the Blocked panel on CUT-4 in the light and dark themes.
- The judge deck shows Cutoff inside a real Jira site on every slide with a picture (site 0.2.9).
- **Load sample** opens the Cutoff panel on each sample work item, so a shipment shows its decision when it is
  opened. A panel the user already added or collapsed is left as it is (app 3.x after 3.5.0, deployed 17 December).

### Fixed
- **Related work** says when Teamwork Graph could not read part of the answer, and names that part. It used to say there
  were no work items around the shipment (deployed 17 December).
- The demo site and its share card print the same forest share as the app for the example plot
  DEMO-PLOT-07: 30 %, counted on the same JRC map pixels the app reads in Jira (site 0.2.10). They printed 29 %
  before, counted on a coarser pixel grid.
- The Rovo agent links each work item it names to its page on your Jira site. It could write a made-up
  `example.atlassian.net` link that Rovo showed as «Can't find link» (app 3.x after 3.5.0).
- Plot sets found in Rovo Search carry the Cutoff mark inside the app itself, instead of a broken image or a link to
  another site.
- **Create follow-up tasks** no longer creates the same sub-tasks twice. Follow-ups that are already sub-tasks of the
  work item are named in the panel instead of offered again, and the Rovo agent says so too (app 3.5.0).
- **Re-run live** on the sample reads the JRC map again for every plot and dates the answers with that read. It could
  return an answer kept from an earlier read (app 3.4.0).

### Added
- The test gate script is checked under bash 3.2, the shell macOS ships, on every change to it.

### Changed
- Public pages no longer point readers at internal working notes.
- Workflow rules measured on the loaded sample in production: every expected transition was held or allowed.

## 2026-12-16 (app 3.3.0, site 0.2.8)

### Added
- Demo site with a checker that runs the same engine in the browser on synthetic files, and the demo
  video (site 0.2.0).
- Related work panel on a shipment, read from the Teamwork Graph (app 3.0.0).
- MCP server offering the four read actions of the Rovo agent as tools, off until an admin enables them (app 3.0.0).
- Workflow rules: a work item cannot move on while its verdict is Blocked, or until its evidence is complete.
- Each follow-up sub-task carries a "How to fix" line in English and Bahasa Melayu (app 3.2.0).
- Engine accuracy measured on a seeded synthetic corpus, with the figures in `docs/TEST-RESULTS.md`.
- Sourced figures on the size of the problem in `docs/SOURCES.md`, used by the README and the deck.
- Judges' deck (12 slides) on the demo site, behind the preview until the public date.

### Fixed
- A plot 8 to 25 km outside its declared country is Needs review ("near the border"), not Blocked as swapped
  coordinates (app 3.1.0).
- Needs review puts a plot in forest in 2020 with no evidence first, so the panel title and default map show it
  (app 3.2.0).
- Load sample works right after a project comes back from the Jira trash (app 3.3.0).

## 2026-12-15

### Fixed
- The sample survives Remove sample followed by Load sample.

## 2026-12-13 (site 0.1.0, waiting page)

### Added
- Cutoff page in Jira (English and Bahasa Melayu, light and dark).
- Shipment panel on the work item: verdict, reasons with the rule behind each, the 2020 forest map, follow-up
  sub-tasks, linked plot sets, evidence and history.
- Export of one clean GeoJSON file per country of production.
- One-click sample: a Jira project with five work items and six synthetic plot sets.
- Rovo agent with five actions (list shipments by verdict, explain a shipment, supplier gaps, check a GeoJSON file,
  create follow-up tasks).
- Teamwork Graph connector: one document per plot set, with no coordinates, plot labels or people.
- Waiting page at `cutoff.sasateguh.com` until the public date.

## 2026-12-12

### Added
- Geometry checks G1 to G13 on GeoJSON plot files, with limits and wording in `config/` and `locales/`.
- Forest screening against the JRC Global Forest Cover 2020 map, with retries and an "unavailable" result.
- Plot set storage in Forge SQL, migrated on install and upgrade.
