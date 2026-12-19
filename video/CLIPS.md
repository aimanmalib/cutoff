# Video clips

<!-- Written by scripts/semak-rakaman.mjs from video/clips.json. Do not edit by hand. -->

Three live screen recordings of Cutoff inside Jira, on `one-atlas-asus.atlassian.net`, replace three still captures of the judge video. The voice and the captions stay as they are; each clip is cut to the seconds of its scene.

| Clip | Scene in the film | Replaces | Length |
|---|---|---|---|
| `r1-load-sample.mp4` | decisions (42–52 s) | `03-sample-loaded.png` | 8–15 s |
| `r2-review-panel.mp4` | review (67–83 s) | `06-review-forest.png` | 8–16 s |
| `r3-held.mp4` | held (95–109 s) | `10-held.png` | 6–14 s |

## Rules for every clip

- MP4 with one video stream (a WebM recording converted with `ffmpeg -i in.webm -c:v libx264 out.mp4` is fine), exactly 1920 × 1080 pixels, 24–60 frames a second, no sound. All clips together 20–45 s.
- Collapse the Jira sidebar first: it names other apps. Theme: light. The mouse pointer must be visible and move at a calm pace.
- No notification, e-mail address or other app on screen. Never edit a clip; if the screen says something else than the words below, keep the clip and write down what it says.
- Write `catatan.txt` last: one line for each clip (file name, time in UTC, what the screen said), without any e-mail address.

### `r1-load-sample.mp4`

Open: Apps → Cutoff. If the strip offers «Remove sample» instead of «Load sample», remove the sample first (confirm, wait until it is gone), then reload the page. Browser zoom 125 %.

1. Start recording with the mouse pointer visible, resting near the strip.
2. Select «Load sample» and keep recording while it works. Do not scroll until the five work items are listed.
3. Stop two seconds after the list with the three decisions is complete.

Must be readable: «Load sample» · «Sample loaded in project CUT.» · «Evidence complete» · «Needs review» · «Blocked»

### `r2-review-panel.mp4`

Open: The CUT board or the issue list, with CUT-3 in view. Browser zoom 150 %.

1. Start recording, then open CUT-3 with the pointer.
2. Open the Cutoff panel if it is not open yet («View app actions» → Cutoff) and wait for the decision.
3. Scroll slowly to the map of plot SCU-007 and hold still for two seconds once the forest share shows.

Must be readable: «Needs review» · «Plot on the 2020 forest map» · «SCU-007» · «100 % forest on 31 Dec 2020»

### `r3-held.mp4`

Open: /browse/CUT-4. Browser zoom 125 %.

1. Put the rule on the transition first: `node scripts/ukur-peraturan.mjs one-atlas-asus.atlassian.net CUT --hold=cutoff-not-blocked` (exit 0).
2. Start recording. Change the status of CUT-4 to Done (through In Progress if Done is not offered) with the pointer; keep recording until Jira's refusal has been on screen for two seconds. CUT-4 must not be Done.
3. Take the rule off straight after: the same command with `--release` (exit 0). Never leave it on.

Must be readable: «Cutoff holds this transition: the shipment is «Blocked».» · «RPS-003»
