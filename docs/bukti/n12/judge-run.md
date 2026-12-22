# Last judge run before Submit

21 December 2026, 05:25 to 05:40 UTC, on `sasateguh-dev.atlassian.net`, against the production app (commit 7e0cbf2, the last
app deploy). Before the clock started the sample was removed and the app uninstalled; the run then began from the install link
in the judges' guide (`docs/JUDGES.md`). All six steps passed.

| Step in the guide | Result | What the screen showed |
|---|---|---|
| Install from the link | pass | «Installation successful»; 60.3 s waiting for Atlassian |
| 1. Open Cutoff | pass | plot file form on the left, *Try it with sample data* strip |
| 2. Load the sample | pass | 4.7 s; five shipments, 2 Evidence complete / 1 Needs review / 2 Blocked |
| 3. Open a blocked shipment (CUT-4) | pass | panel opened by itself; the 6 ha point (G5) and the self-crossing polygon (G4) |
| 4. Open the shipment that needs review (CUT-3) | pass, with preparation | SCU-007 «100 % of this plot was forest on 31 Dec 2020», drawn on the map; three sub-tasks created after the preview |
| 5. Export a clean shipment (CUT-1) | pass | one GeoJSON file, 8 plots, and the evidence summary |
| 6. Try your own polygon | pass | example plot, result in 3.5 s: 30 % forest on 31 Dec 2020, drawn on the map |

Every row of «Numbers you should see» that the run read matched. The CUT-2 and CUT-5 decisions were read from the list; their panels were not opened.

**Time.** 14 min 33 s on the clock, 18 clicks and 2 addresses. That includes 2 min 40 s of preparation outside the guide
(below) and about 4 minutes in which the operator read a panel late. Without those we estimate about 8 minutes; the guide says
about 10.

## What differed from the guide

- **Step 4 needed preparation on this site.** `Load sample` restored the project `CUT` from the Jira trash together with three
  follow-up sub-tasks of an earlier run, so the panel listed them and did not offer **Create follow-up tasks**. The three old
  sub-tasks were deleted, which needed a temporary project permission (since taken back), and the button appeared. A site that
  has never had the sample does not meet this.
- **The panel names a role, not a person.** Step 4 of the guide says the panel asks a named reviewer. The panel says
  «Compliance acts» with **Record evidence**; the reviewer's name is part of the evidence record.
- **The example plot has no production dates**, so step 6 also lists G13 (production date missing) as Needs review.
