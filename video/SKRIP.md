# Cutoff — demo video script (draft, C3)

Target 175 s (allowed 150–200 s; event limit under 5 min). 1080p 16:9. English voice (owner's voice through `vp`), English
captions burned in as a small pill at the bottom. Order follows PRD §10 V9. Every figure on screen comes from the sample
reset state written in `JUDGES.md` (C7) or from `docs/SOURCES.md`; `{…}` marks a figure to fill from there, never to invent.
Jira shots are real captures from the build site, listed in `video/SHOTS.md` (C11). No music, or CC BY music ≥ 10 dB under
the voice. No EU, JRC, Copernicus or commodity logos; sources are named in text.

## Summary in three sentences

Cutoff is a Jira app that checks every farm plot file behind an EU-bound shipment of palm oil, rubber, cocoa, coffee, soy,
wood or cattle against the EU deforestation rules and the JRC's 2020 forest map. It puts one verdict on the shipment's work
item — Evidence complete, Needs review or Blocked — with each reason, its source and who has to act. It runs entirely on
Atlassian Forge, answers questions through a Rovo agent and publishes its evidence records to the Teamwork Graph.

## Script

| # | Time | Picture | Voice (≈ 2.4 words/s) |
|---|---|---|---|
| 1 | 0:00–0:12 | Frame 0: a supplier's GeoJSON open as text, coordinates with 3 decimals and lat/lon swapped, beside the date **30 Dec 2026** in accent. Caption: “EUDR applies from 30 December 2026.” | “From the thirtieth of December, every shipment of cocoa, coffee, palm oil or rubber into the EU needs the location of every farm it came from. Those files come from dozens of suppliers, and many of them are wrong.” |
| 2 | 0:12–0:30 | Jira work item `CUT-{n}` «Shipment …», Cutoff panel. Paste one polygon. | “This is Cutoff, inside Jira. Each shipment is already a work item. I paste a supplier's plot file into it.” |
| 3 | 0:30–0:52 | Forest pixels fill inside the plot outline; count climbs to `{x} %`. Notice line under it. | “Within seconds Cutoff asks the JRC's Global Forest Cover 2020 map about this exact plot, ten metres per pixel, and counts: {x} percent of it was forest on the thirty-first of December 2020. That is a signal to review, not a verdict, and Cutoff says so.” |
| 4 | 0:52–1:15 | Geometry reasons list: point for a 6 ha plot (G5), swapped coordinates (G7), self-crossing ring (G4), 3 decimals (G3); each row opens its quote. | “It also checks the geometry the way the EU Information System will: a six-hectare plot sent as a single point, latitude and longitude swapped, a polygon that crosses itself, too few decimals. Every row shows the rule it comes from.” |
| 5 | 1:15–1:30 | Shipment verdict lozenge `Blocked` + “who acts: supplier {name}”. Then `Needs review` and `Evidence complete` shipments in the project list. | “The shipment gets one verdict: Blocked, Needs review, or Evidence complete — and the name of who has to act.” |
| 6 | 1:30–1:42 | Click «Create follow-up tasks» → sub-tasks appear with prepared text. | “One click turns each reason into a follow-up task for the supplier, with the fix already written.” |
| 7 | 1:42–1:58 | Rovo chat with the Cutoff agent: “Which shipments are blocked and why?” → answer listing `{n}` shipments. | “Ask the Cutoff agent in Rovo which shipments are blocked and why, or whether one is ready to declare.” |
| 8 | 1:58–2:12 | Rovo Search finds a Cutoff evidence record (Teamwork Graph connector). Caption names the connector. | “Cutoff's Teamwork Graph connector publishes each evidence set — supplier, country, plots, verdict, no coordinates and no farmer names — so the whole organisation can find it.” |
| 9 | 2:12–2:24 | «Export»: one clean GeoJSON per country + evidence summary page. | “When the evidence is complete, export one clean file per country, ready for you to upload yourself.” |
| 10 | 2:24–2:40 | Plain card, ink on page: the three limits. | “What Cutoff does not do: it does not file anything with the EU, it does not decide compliance, and its forest data is one official map among several. Sample plots are synthetic.” |
| 11 | 2:40–2:55 | Install link, «Load sample», demo site URL; end card with JRC attribution (short form) and “Made with Natural Earth”. | “Install it from one link, press Load sample, and see all three verdicts in under three minutes. Built on Atlassian Forge for Codegeist.” |

Voice total = 300 words (counted from the table) ≈ 125 s spoken; the remaining ≈ 50 s are on-screen beats with no voice
(pixel count, verdict stamp, Rovo answer). Count again after edits; keep ≤ 400 words for 175 s.

## Rules for the final cut

- Bonus scenes 7–8 stay only if they are live on the Rovo site when shots are taken (PRD §5.6 ladder, decided Mon 21 Dec
  12:00 MYT); otherwise replace with what the form actually claims.
- Scene 3 must use a plot whose result is reproducible from the stored sample screening (PRD §5.4), so the video and the
  judge's first run show the same number.
- Words never used: the forbidden claim word listed in PRD §2 and §4.4 (verdict labels only), “seamless”, “unlock”, “revolutionize”. No mention of how the video or the app was made.
