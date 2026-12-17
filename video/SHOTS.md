# Video shots

<!-- Written by scripts/semak-syot.mjs from video/shots.json. Do not edit by hand. -->

Every product picture in the final video is a capture of Cutoff inside Jira, on `one-atlas-asus.atlassian.net`, with the sample data loaded.

## Running order (173 s)

| Scene | Seconds | What it shows | Captures |
|---|---|---|---|
| problem | 12 | A broken plot file beside the date 30 December 2026 | drawn |
| paste | 12 | A polygon pasted into the Cutoff page in Jira | `01-paste.png` |
| forest | 18 | The plot over the 2020 forest map, with its share | `02-forest-map.png` |
| decisions | 10 | Five shipments, one decision each | `03-sample-loaded.png` |
| blocked | 15 | Why the palm oil shipment is blocked, with sources and who acts | `04-blocked.png`, `05-blocked-source.png`, `16-blocked-dark.png` |
| review | 16 | The cocoa shipment and the plot that was forest in 2020 | `06-review-forest.png`, `07-review-reasons.png` |
| follow-up | 12 | Sub-tasks listed first, created only after a second click | `08-follow-up.png` |
| held | 14 | Jira refusing to move the blocked shipment to Done | `10-held.png` |
| rovo | 16 | The Cutoff agent in Rovo answering two questions | `11-rovo-blocked.png`, `12-rovo-ready.png` |
| graph | 16 | Teamwork Graph: related work on the panel, plot sets in Rovo Search | `09-related-work.png`, `13-graph-search.png` |
| export | 12 | One clean file per country for the soya shipment | `14-export.png`, `15-complete.png` |
| limits | 10 | What Cutoff does not do | drawn |
| install | 10 | How to install it, built on Atlassian Forge | drawn |

## Rules for every capture

- PNG, the whole page area, exactly 1920 × 1080 pixels. Set the browser zoom given for the shot, so that the text is sharp.
- Collapse the Jira sidebar first: it names other apps. No open notification, menu or tooltip, except the one a shot asks for. Theme: light, except where a shot says dark.
- On a work item, open the Cutoff panel with the app button under the title and wait until the decision shows.
- Never edit a picture. If the screen says something else than the words below, capture it as it is and write down what it says.
- Beside the pictures, `catatan.txt` has one line per file: file name, UTC time, what the screen showed. No e-mail address.

## Captures

### `01-paste.png`

Open: Apps → Cutoff. Browser zoom 100 %.

1. Type Supplier `Demo Cocoa Farms (sample)`, choose Commodity cocoa, type Country `CI`, Production from 2026-01-01 to 2026-06-30.
2. Select «Use an example plot». Do not select «Check plots» yet. Scroll so that the form and the button are both in view.

Must be readable: «GeoJSON text» · «DEMO-PLOT-07» · «Check plots»

### `02-forest-map.png`

Open: the same page, straight after shot 01. Browser zoom 125 %.

1. Select «Check plots» and wait until both plots show a share.
2. Scroll so that the map of DEMO-PLOT-07 and its headline are in view. Do not save the plot set.

Must be readable: «30 % forest on 31 Dec 2020» · «Forest in 2020» · «Forest layer: European Commission, Joint Research Centre, GFC2020 v4 (EUPL 1.2).»

### `03-sample-loaded.png`

Open: Apps → Cutoff, reloaded. Browser zoom 125 %.

1. If the strip offers «Load sample», select it and wait. Scroll to the top.

Must be readable: «Sample loaded in project CUT.» · «Evidence complete» · «Needs review» · «Blocked» · «Sample plots are synthetic shapes. They do not represent real farms or companies.»

### `04-blocked.png`

Open: /browse/CUT-4, Cutoff panel. Browser zoom 150 %.

1. Scroll so that the decision is at the top and both reasons are in view.

Must be readable: «Blocked» · «Points only for plots up to 4 ha» · «Closed, simple rings without holes» · «RPS-003» · «RPS-005» · «Supplier acts»

### `05-blocked-source.png`

Open: /browse/CUT-4, Cutoff panel. Browser zoom 150 %.

1. Open «Source» under the first reason (G5) so that the quoted text of the regulation shows.

Must be readable: «Points only for plots up to 4 ha» · «Source» · «more than four hectares»

### `06-review-forest.png`

Open: /browse/CUT-3, Cutoff panel. Browser zoom 150 %.

1. The first reason is the 2020 forest one (plot SCU-007) and the map opens on that plot: wait for the map, then scroll to it.

Must be readable: «Plot on the 2020 forest map» · «SCU-007» · «100 % forest on 31 Dec 2020»

### `07-review-reasons.png`

Open: /browse/CUT-3, Cutoff panel. Browser zoom 150 %.

1. Scroll back up so that the decision and the first reasons are in view.

Must be readable: «Needs review» · «Reasons» · «Six decimal digits»

### `08-follow-up.png`

Open: /browse/CUT-3, Cutoff panel. Browser zoom 150 %.

1. Select «Create follow-up tasks». Capture the list that asks for confirmation.
2. If CUT-3 already has sub-tasks, select «Cancel» (a second confirmation would create them twice). If it has none, confirm.

Must be readable: «Create these 3 sub-tasks under CUT-3?» · «Create 3 sub-tasks» · «Review forest evidence for plots that were forest in 2020»

### `09-related-work.png`

Open: /browse/CUT-3, Cutoff panel. Browser zoom 150 %.

1. Scroll to «Related work» and select «Refresh» until the sub-tasks are listed (Jira indexes new ones within minutes).

Must be readable: «Related work» · «From Teamwork Graph: work items around CUT-3 that you can see.» · «Sub-tasks»

### `10-held.png`

Open: /browse/CUT-4. Browser zoom 125 %.

1. Put the rule on the transition first: `node scripts/ukur-peraturan.mjs one-atlas-asus.atlassian.net CUT --hold=cutoff-not-blocked` (exit 0).
2. Change the status of CUT-4 to In Progress if Done is not offered, then to Done. Capture the refusal before it fades; CUT-4 must not be Done.
3. Take the rule off straight after the capture: the same command with `--release` (exit 0). Never leave it on.

Must be readable: «Cutoff holds this transition: the shipment is «Blocked».» · «RPS-003»

### `11-rovo-blocked.png`

Open: Ask Rovo, agent Cutoff, full screen. Browser zoom 125 %.

1. Start a new chat. Ask `Which shipments are blocked and why?` and wait for the whole answer. Copy the answer as text into the note.

Must be readable: «Which shipments are blocked and why?» · «CUT-4» · «CUT-5»

### `12-rovo-ready.png`

Open: the same chat. Browser zoom 125 %.

1. Ask `Is CUT-3 ready to declare?` and wait for the whole answer. Copy the answer as text into the note.

Must be readable: «Is CUT-3 ready to declare?» · «Needs review»

### `13-graph-search.png`

Open: Rovo Search. Browser zoom 125 %.

1. Search for `Goldleaf Farmers Group`. The Cutoff document must be in view; scroll to it if other results come first.

Must be readable: «Plot set Goldleaf Farmers Group (sample): cocoa, GH (Blocked)»

### `14-export.png`

Open: /browse/CUT-1, Cutoff panel. Browser zoom 150 %.

1. Scroll to «Export», select «Export» and wait for the file to be listed.

Must be readable: «Exported 1 file.» · «CUT-1-BR-plots.geojson» · «Print evidence summary»

### `15-complete.png`

Open: /browse/CUT-1, Cutoff panel. Browser zoom 150 %.

1. Scroll back up to the decision.

Must be readable: «Evidence complete» · «Every plot passed its checks, was screened against the 2020 forest map, and every forest plot has reviewed evidence.»

### `16-blocked-dark.png`

Open: /browse/CUT-4, Cutoff panel. Browser zoom 150 %.

1. Switch Jira to the dark theme (profile picture → Theme → Dark), frame it like shot 04, capture, then switch back to the theme it had.

Must be readable: «Blocked» · «Points only for plots up to 4 ha»
