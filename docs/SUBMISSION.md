# Cutoff: submission text for Codegeist 2026

One section per field of the Devpost form, in the order the form asks for them. The text under each `##` heading is what goes
into that field, nothing more. `tests/submission.test.ts` checks the limits, the install link, the App ID and the figures against
their sources; `semak_hantar.py` reads the same sections through `hantar.json`.

## Project name

Cutoff: plot evidence for EUDR shipments in Jira

## Elevator pitch

Cutoff checks every farm plot behind a shipment against EU deforestation rules and the EU's own 2020 forest map, inside Jira, before you file the due diligence statement.

## About the project

### Inspiration

I live in Malaysia. From 30 December 2026, palm oil and rubber exporters here have to give their EU buyers the coordinates of
every plot the goods came from. The same rule covers cocoa, coffee, soya, wood and cattle. The European Commission estimates
that about 275,000 companies import these goods, and that a business handles 42 shipments a year on average. Six of the seven
commodities alone came to about EUR 60 billion of imports a year.

The coordinates arrive as files from many suppliers, and the mistakes look small: a single point for a 6 ha farm, latitude and
longitude swapped, an outline that crosses itself, coordinates rounded to five digits. Some of these the EU Information System
refuses. Others pass and describe the wrong land. Either way someone finds out late, when the shipment should already be moving.

Cutoff is for teams that already track each shipment as a Jira work item with an owner and a date. The check runs on that work
item, so the answer and the follow-up work stay where the shipment is.

### What it does

1. **Checks the file.** Paste or upload GeoJSON. Thirteen geometry checks run, each with a reason, a fix and the rule it comes
   from, quoted.
2. **Looks at the forest map.** For each plot with usable geometry, Cutoff reads the JRC Global Forest Cover 2020 map at about
   10 m per pixel and counts the forest pixels inside the outline.
3. **Decides on the work item.** The Cutoff panel shows one decision for the shipment (`Evidence complete`, `Needs review` or
   `Blocked`), every reason behind it, and who has to act: the supplier or your own team.
4. **Turns reasons into work.** *Create follow-up tasks* lists the sub-tasks first and creates them after you confirm. Each
   sub-task says who acts and how to fix it.
5. **Exports clean files.** One GeoJSON file per country of production and an evidence summary to print. Blocked plots stay out.

Around that core: a Rovo agent that answers *Which shipments are blocked and why?* from the same stored decisions, the same four
reading actions served as a Forge MCP server, a Teamwork Graph connector with one document per plot set, a *Related work* list
read from the Teamwork Graph API, and two workflow rules that can stop a transition while a shipment is `Blocked`. The app works
in English and Bahasa Melayu, in the light or dark theme Jira is using.

### How we built it

- `engine/` is plain TypeScript with no Forge or browser code and no third-party dependency. Geodesic area on WGS 84, the thirteen
  checks, the shipment decision and the export all live there. The Jira app, the demo site and the tests share it.
- Every threshold, outcome and quoted rule sits in `config/rules.json` and `config/sources.json`, not in code. A test checks each
  quote against a stored copy of the official page it comes from.
- Forest screening runs in a Forge resolver: it asks the JRC map service for an image of the plot's surroundings, decodes the PNG
  in plain JavaScript and counts the forest pixels inside the outline. Screening a 5 ha plot took 1.2 s (p95 of 20 plots, run
  inside Forge), and 40 ms from the cache. The map service is the only outside address the app calls.
- Plot sets, decisions and evidence notes are stored in Forge SQL on the customer's own site.
- The screens are Custom UI in React with Atlassian Design System tokens: a global page, a work item panel and an admin page.
- Modules: `jira:globalPage`, `jira:issuePanel`, `jira:adminPage`, `rovo:agent` with five actions, `rovo:mcp`, `graph:connector`
  and two `jira:workflowValidator` rules.

### Challenges we ran into

- A Forge resolver has 25 seconds; the slowest case for the map service with retries is longer. The page now screens one plot per
  call and shows progress, with the time budget in config.
- The Teamwork Graph endpoint refuses API tokens, so a script cannot try the *Related work* queries. We checked them against the
  live schema and ran the app's own code from a temporary web trigger in development.
- Jira does not open app panels by itself. It keeps a panel a user added as an issue property, so *Load sample* now writes that
  property on its five work items; the judges' guide still says where the *View app actions* icon is.

### Accomplishments that we're proud of

- On seeded synthetic plot files in 20 producing countries, 31 / 32 ways to fail were caught in every file they were planted in
  (2 155 / 2 156 files), and 0 / 541 valid files were wrongly Blocked.
- On 740 plantation outlines mapped on OpenStreetMap in 3 producing countries, the same engine answered Blocked for 0, Needs review
  for 48 and Evidence complete for 692; 42 (5.7 %) overlap forest on the 2020 map. These are mapped outlines, not plots declared
  by suppliers (© OpenStreetMap contributors, ODbL).
- We ran a second map from another team over the same 740 outlines (ESA WorldCover 2020, method frozen before the run). It sees
  tree cover on 733 of them, because it counts plantation trees as trees. The JRC forest map does not, and flags 42. WorldCover
  sees tree cover on 41 of those 42.
- Each decision has a word and a shape, never colour alone, and reads the same in both Jira themes.

### What we learned

The rules are precise once you read the Information System's own file description and validation rules, and most real failures
are dull: rounding, swapped axes, a point where a polygon is required. The forest map is the part people ask about, but the
geometry checks are what stop a statement from being refused.

### What's next

- **Look past 2020:** a second map for clearing after 31 December 2020, shown beside the forest map for the same reviewer.
- **Suppliers send their own files:** a request form in Jira Service Management, so the plot file arrives checked instead of by
  email.

### Limits

- Cutoff does not make a compliance decision. The forest result is a screening signal from one official map: forest in 2020 means
  a person should look at the evidence, not that the plot breaks the rule.
- It does not submit to the EU Information System. You upload the exported files yourself.
- Country outlines are simplified, so a plot close to a border can be sent to review when it is fine.
- The sample plots are synthetic shapes with fictional suppliers. They do not represent real farms or companies.

Forest data: JRC Global Forest Cover 2020 v4, European Commission, Joint Research Centre. Country outlines: made with Natural
Earth. Cutoff is not affiliated with or endorsed by the European Commission.

### Best apps with Teamwork Graph integration

Cutoff both connects data into the graph and consumes data from the Teamwork Graph API.

- **Into the graph:** the `graph:connector` *Cutoff* writes one `atlassian:document` per finished plot set: supplier, country,
  commodity, number of plots, total area, decision and date, with a link back to the app. It holds no coordinates, plot names or
  people. It mirrors the app, so removing a plot set removes its document. An org admin connects it under Connected apps, with no
  outside configuration, so a plot set can be found in Rovo Search by its supplier name.
- **From the graph:** the shipment panel shows *Related work*: the sub-tasks Cutoff created, with their Jira status, read through
  the curated query `jiraWorkItemHierarchy` as the signed-in user, so it only lists what that person can see.

Data scope, permissions, sync and deletion are written down in `docs/CONNECTOR.md` in the repository.

Checked on the production app on 18 December 2026: the connector showed *Connected*, six plot set documents were sent, and Rovo
Search listed *Plot set Goldleaf Farmers Group* 18 minutes later. On CUT-3, *Related work* listed the three follow-up sub-tasks
from the Teamwork Graph API. Since 19 December 2026 Teamwork Graph has answered that read with "not implemented" on our
production site, so the panel now asks `jiraSpaceWorkItems` too. On 22 December that listed the same three in production.

### For judges: criteria and evidence

- **Technological Implementation:** paste your own polygon on the Cutoff page, step 6 of https://cutoff.sasateguh.com/judges.
- **Design:** gallery images 1 and 7: one decision first, then its reasons, in the light and dark Jira themes.
- **Potential Impact:** the same engine on real mapped plantation outlines:
  https://github.com/aimanmalib/cutoff/blob/main/docs/REAL-DATA.md
- **Innovation/Idea:** gallery image 2: the 2020 forest map drawn under the plot, inside the Jira work item. A general
  tree-cover map sees trees on 733 of our 740 test outlines; this map flags 42. On 22 December 2026 we searched the Atlassian
  Marketplace for "EUDR" and "deforestation": no listing had either word in its name or tagline.
- **Presentation:** the demo video, and one slide per criterion at https://cutoff.sasateguh.com/deck.

## Built with

atlassian-forge, jira, rovo, teamwork-graph, custom-ui, typescript, react, geojson, forge-sql, mcp, node.js, vitest, playwright, next.js

## Try it out

- https://cutoff.sasateguh.com
- https://cutoff.sasateguh.com/try
- https://cutoff.sasateguh.com/judges

## Image gallery

Each line: the file to upload, then its caption. The files are cut from real Jira captures (`deck/potong.json` → `node scripts/potong-dek.mjs`).

1. `docs/galeri/01-blocked.png` Blocked palm oil shipment: a point declares 6 ha and an outline crosses itself. Each reason says who acts and cites its source.
2. `docs/galeri/02-forest-map.png` The Cutoff page after a pasted plot file: 30 % of the plot was forest on 31 December 2020, drawn over the forest pixels.
3. `docs/galeri/03-needs-review.png` A cocoa shipment that needs review: the forest plot comes first, then the file problems, each with who acts.
4. `docs/galeri/04-follow-up.png` Create follow-up tasks: the three sub-tasks are listed before anything is created.
5. `docs/galeri/05-export.png` Export: one clean GeoJSON file per country of production, and an evidence summary to print or download.
6. `docs/galeri/06-rovo.png` The Rovo agent answering which shipments are blocked and why.
7. `docs/galeri/07-blocked-dark.png` The same blocked shipment in the dark theme.
8. `docs/galeri/08-related-work.png` Related work from Teamwork Graph: the work items around the shipment that you can see.

## Demo video

https://youtu.be/v98fnBvDgAw

## Submitter

- Submitter type: Individual
- Country of residence: Malaysia
- Canada: N/A
- Organization: N/A

## Start date

- Start date: 11 December 2026
- New or existing project: New

## Installation link

https://developer.atlassian.com/console/install/53d66154-57cb-447f-8878-432a2ab10fe3?signature=AYABeDc6lLNVKyQe8SEaqt1pjYwAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBZKtG%2FCJK8trXBYcpyvcONgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDOQe89SFd2J4OYdrcwIBEIA7zBpL52Vpt%2FY%2FOp%2BQ0jBvNtoY0iBHvJ5raCR5jJQCcC1h%2BrnzSUAJe88luadOhrBiXrdL2XszK%2FapRGEAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEwWCVaDMiTzA4BTExzP2dCAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMIEn61o6hGU6b%2BV72AgEQgDugyetk9vv0Kcp6jPD%2FzlzmpjVPg6iis1VjA5l0hFIdn89hpfJYeWMucOiWDkkVScj%2FXazOSrCSl4OZqQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdZELzKlCuPUzaHU5Jy2UXcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwdMg1rTragh0IIM3YCARCAOyCIAwIBhMoDajV2bX%2Bejqvxwa5JxHRqzX5nenwMsrkB48nTmZ3k0V0YQe44JtGxHN6zRxUx7ahbyK%2FzAgAAAAAMAAAQAAAAAAAAAAAAAAAAANLII%2FjbIECZa7oJtFYoZGn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIB2YXDkd1OUMYLkmOE268hHBOE%2BNEtelyhDvC6uVsfxYdOO6p4TCcjnoXfHM%2Bo20nN8BbJt8W9c1qHO4Ty2DbDCb8%3D&product=jira

## Testing instructions

Needs: a Jira Cloud site where you are a Jira admin. Rovo is optional. The Teamwork Graph step needs an org admin. Nothing else to
set up: no account, no key, no outside service to configure.

About 10 minutes. The full guide with the numbers you should see is at https://cutoff.sasateguh.com/judges

1. Open the installation link above and install Cutoff on your Jira site.
2. In Jira, open *Apps → Cutoff* and select **Load sample**. Cutoff creates the project `CUT` (*Cutoff sample*) with five shipment
   work items and six plot sets from fictional suppliers. If you may not create projects, it asks you to pick an existing one.
3. Open the palm oil shipment. *Load sample* opens the Cutoff panel on each sample work item. If a panel is not there, select the
   app icon beside the work item title (*View app actions*) and choose **Cutoff**. The panel says `Blocked` and names each plot: a
   point given for a 6 ha plot, and a polygon whose outline crosses itself.
4. Open the 61 t cocoa shipment. The panel says `Needs review` and leads with the plot that was forest on 31 December 2020,
   drawn over the forest pixels. Select **Create follow-up tasks**: the sub-tasks are listed first and created after you confirm.
5. Open the soya shipment (`Evidence complete`) and select **Export**: one clean GeoJSON file per country of production and an
   evidence summary.
6. Back on the Cutoff page, paste any GeoJSON polygon (or select *Use an example plot*) and select **Check plots**.

Optional: ask the Rovo agent *Cutoff* «Which shipments are blocked and why?». An org admin can connect the Teamwork Graph
connector under Atlassian Administration → Apps → Sites → your site → Connected apps → Cutoff → View app details → Connections →
Connect (nothing to fill in), then search Rovo Search for `Goldleaf Farmers Group`. Rovo Search does not list the documents at
once: on one of our two sites they appeared 18 minutes after Connect (18 December 2026). On the other, which has no *Ask Rovo*
button, they were still not listed three hours after Cutoff sent them (22 December 2026), although the Connections page showed
*Connected*. **Remove sample** on the Cutoff page says exactly what it removes before it does.

## App ID

53d66154-57cb-447f-8878-432a2ab10fe3

## Main technology requirement

- **Forge:** resolvers in Node 22, Forge SQL for plot sets and decisions, Custom UI for the page, panel and admin screens, and one
  allowed outside address (the JRC map service).
- **Jira:** a global page to check plot files, a work item panel with the shipment decision, follow-up sub-tasks, an admin page,
  and two workflow rules that can hold a transition while a shipment is `Blocked`.
- **Rovo:** the *Cutoff* agent with five actions (four reading, one that creates sub-tasks after asking), and the four reading
  actions served as a Forge MCP server.
- **Teamwork Graph:** a connector that writes one document per plot set into the graph, and a *Related work* list in the panel
  read from the Teamwork Graph API as the signed-in user.

## Category

Apps for Specialized Industries

## Why this track

I am in Malaysia, where palm oil and rubber exporters now have to hand EU buyers the coordinates of every plot. That is specialist work for compliance teams, and it arrives as messy files from many suppliers. Cutoff puts that check where the shipment is already tracked.

## Bonus prize

Best apps with Teamwork Graph integration

## Bonus prize write-up

Cutoff both connects data into the graph and consumes data from the Teamwork Graph API.

- **Into the graph:** the `graph:connector` *Cutoff* writes one `atlassian:document` per finished plot set: supplier, country,
  commodity, number of plots, total area, decision and date, with a link back to the app. It holds no coordinates, plot names or
  people. It mirrors the app, so removing a plot set removes its document. An org admin connects it under Connected apps, with no
  outside configuration, so a plot set can be found in Rovo Search by its supplier name.
- **From the graph:** the shipment panel shows *Related work*: the sub-tasks Cutoff created, with their Jira status, read through
  the curated query `jiraWorkItemHierarchy` as the signed-in user, so it only lists what that person can see.

Data scope, permissions, sync and deletion are written down in `docs/CONNECTOR.md` in the repository.

Checked on the production app on 18 December 2026: the connector showed *Connected*, six plot set documents were sent, and Rovo
Search listed *Plot set Goldleaf Farmers Group* 18 minutes later. On CUT-3, *Related work* listed the three follow-up sub-tasks
from the Teamwork Graph API. Since 19 December 2026 Teamwork Graph has answered that read with "not implemented" on our
production site, so the panel now asks `jiraSpaceWorkItems` too. On 22 December that listed the same three in production.

## Forge experience

What went smoothly: Forge SQL kept data on the customer's site with plain numbered migrations; the manual bundler let one TypeScript engine
serve the app, the demo site and the tests; `forge lint` caught every manifest mistake in the Rovo and MCP modules before deploy;
the Atlassian Design System tokens gave light and dark themes for free.

What was hard: the 25 second resolver limit next to a slow public map service; issue panels that do not open on their own; a
Teamwork Graph endpoint that refuses API tokens, so queries can only be tried from inside a running app; and a scope change that
forces a major version and a fresh consent screen on every site.

One suggestion: a way to run a Teamwork Graph query from the CLI as the developer, against a development site, so a query can be
tested before it is deployed.

## AI tools

Claude Code (code and tests). ElevenLabs (voice-over).

## Survey

- Forge skill level: A lot
- Likelihood of building on Forge again: Likely

## Eligibility checkboxes

All four boxes are ticked. The first three are on the project form, the last is on the final step before Submit. The entrant is
one individual living in Malaysia, which is not among the excluded places named in the Official Rules.

- [x] I, and, if applicable, all of my teammates, are at least the age of majority where I reside (e.g. 18 in the US).
- [x] I, and, if applicable, all of my teammates, are from an eligible jurisdiction to compete.
- [x] I, and, if applicable, all of my teammates, are not employees, representatives nor agents of the Promotion Entities of this hackathon (sponsor, administrator. or any affiliates).
- [x] I, and all of my team members, have read and agree to be bound by the Official Rules and the Devpost Terms of Service.
