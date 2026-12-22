# Cutoff for judges

Jira. Rovo optional. Teamwork Graph step needs an org admin.

About 10 minutes. Cutoff checks the plot coordinate files behind a commodity shipment and puts one decision on the Jira
work item: `Evidence complete`, `Needs review` or `Blocked`, with every reason, who must act, and the source behind it.

**Install link:** <!-- install-link -->[Install Cutoff in Jira](https://developer.atlassian.com/console/install/53d66154-57cb-447f-8878-432a2ab10fe3?signature=AYABeDc6lLNVKyQe8SEaqt1pjYwAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBZKtG%2FCJK8trXBYcpyvcONgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDOQe89SFd2J4OYdrcwIBEIA7zBpL52Vpt%2FY%2FOp%2BQ0jBvNtoY0iBHvJ5raCR5jJQCcC1h%2BrnzSUAJe88luadOhrBiXrdL2XszK%2FapRGEAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEwWCVaDMiTzA4BTExzP2dCAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMIEn61o6hGU6b%2BV72AgEQgDugyetk9vv0Kcp6jPD%2FzlzmpjVPg6iis1VjA5l0hFIdn89hpfJYeWMucOiWDkkVScj%2FXazOSrCSl4OZqQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdZELzKlCuPUzaHU5Jy2UXcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwdMg1rTragh0IIM3YCARCAOyCIAwIBhMoDajV2bX%2Bejqvxwa5JxHRqzX5nenwMsrkB48nTmZ3k0V0YQe44JtGxHN6zRxUx7ahbyK%2FzAgAAAAAMAAAQAAAAAAAAAAAAAAAAANLII%2FjbIECZa7oJtFYoZGn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIB2YXDkd1OUMYLkmOE268hHBOE%2BNEtelyhDvC6uVsfxYdOO6p4TCcjnoXfHM%2Bo20nN8BbJt8W9c1qHO4Ty2DbDCb8%3D&product=jira)<!-- /install-link --> (the same link is on the submission page).
Install it on a Jira Cloud site where you are a Jira admin (the app asks for permission to create the sample project).

## Six steps

1. **Open Cutoff.** In Jira, open *Apps → Cutoff*. The page has a plot file form on the left and a strip *Try it with sample data*.
2. **Load the sample.** Close any Jira tip that covers the page, then select **Load sample**. Cutoff creates the project `CUT` (*Cutoff sample*) and five shipment work
   items, and saves six plot sets from fictional suppliers. If you may not create projects, it asks you to pick an
   existing project instead. The strip then lists the five shipments with their decisions.
3. **Open a blocked shipment.** Select the palm oil shipment. *Load sample* opens the Cutoff panel on each sample work item. If
   a panel is not there, select the app icon beside the work item title (*View app actions*) and choose **Cutoff**. The panel
   says `Blocked` and names each plot: a point given for a 6 ha plot, and a polygon whose outline crosses itself. Each
   reason shows the check, the quoted source, and who acts (the supplier).
4. **Open the shipment that needs review.** Select the 61 t cocoa shipment. The panel leads with the plot that sits inside a
   protected forest that was forest on 31 December 2020 (JRC Global Forest Cover 2020, 10 m): its map opens on that plot,
   drawn over the forest pixels. Beside that reason the panel says «Compliance acts» and offers **Record evidence**; a
   person's name appears only after someone has recorded evidence. Two suppliers claim the same land, and one file has only
   five decimal digits.
   Select **Create follow-up tasks**: Cutoff shows the sub-tasks first, then creates them after you confirm; each sub-task
   says who acts and how to fix it.
5. **Export a clean shipment.** Open the soya shipment (`Evidence complete`) and select **Export**: one clean GeoJSON file
   per country of production and an evidence summary you can print. Cutoff never submits anything anywhere.
6. **Try your own polygon.** Back on the Cutoff page, paste any GeoJSON polygon (or select *Use an example plot*) and
   select **Check plots**. Within seconds you see the share of the plot that was forest in 2020, drawn on the map, and
   what is wrong with the geometry. *Use an example plot* does not fill in production dates, so *File checks* also says
   «No date or time range of production is recorded for this plot set.» That is the expected result.

Sample plots are synthetic shapes. They do not represent real farms or companies.

## Numbers you should see

Right after **Load sample** (no evidence recorded yet). Generated from the sample data by `scripts/jana-contoh.mjs`;
the 2020 forest answers were read from the JRC map once, dated, and **Re-run live** reads them again.

<!-- numbers:start (scripts/jana-contoh.mjs) -->
| What | Count |
|---|---|
| Suppliers (all fictional) | 6 |
| Plot sets | 6 |
| Plots | 40 |
| Countries | 5 (BR, CI, GH, ID, VN) |
| Commodities | 4 (cocoa, coffee, oil palm, soya) |
| Shipment work items | 5 |
| Evidence complete / Needs review / Blocked | 2 / 1 / 2 |
| Plots with forest on 31 Dec 2020 | 1 |
| Plots blocked by a geometry check | 8 |

| # | Shipment | Plot sets | Plots | Decision | Because |
|---|---|---|---|---|---|
| 1 | Soya beans, 240 t (NW-26-101) | Tamarind Plateau Growers (sample), BR | 8 | **Evidence complete** | — |
| 2 | Green coffee, 38 t (NW-26-102) | Blue Hill Coffee Collective (sample), VN | 7 | **Evidence complete** | — |
| 3 | Cocoa beans, 61 t (NW-26-103) | Sunfield Cocoa Union (sample), CI; Kestrel Cocoa Partners (sample), CI | 13 | **Needs review** | forest in 2020, no evidence yet, G3 Six decimal digits, G10 No overlap with other suppliers |
| 4 | Palm oil, 120 t (NW-26-104) | Riverbend Palm Smallholders (sample), ID | 6 | **Blocked** | G5 Points only for plots up to 4 ha, G4 Closed, simple rings without holes |
| 5 | Cocoa beans, 22 t (NW-26-105) | Goldleaf Farmers Group (sample), GH | 6 | **Blocked** | G7 Inside the country of production |
<!-- numbers:end -->

**How far to trust the forest map.** Cutoff screens plots against one forest map, so we checked that map on 740 plantation
outlines mapped on OpenStreetMap. We ran a second map from another team over the same 740 outlines (ESA WorldCover 2020,
method frozen before the run). It sees tree cover on 733 of them, because it counts plantation trees as trees. The JRC forest
map does not, and flags 42. WorldCover sees tree cover on 41 of those 42. Method, threshold and every outline:
[INDEPENDENT-CHECK.md](INDEPENDENT-CHECK.md).

## Optional: Rovo (2 minutes)

On a site with Rovo, open Rovo Chat, choose the *Cutoff* agent, and ask the three starter questions. The agent answers
only from Cutoff's actions (the same decisions as the panel, and only work items you can see); it runs no model of its
own. Keys below are those of a new `CUT` project from step 2.

1. «Which shipments are blocked and why?» Expected: CUT-4 (palm oil: a point given for a 6 ha plot, a polygon whose
   outline crosses itself) and CUT-5 (cocoa, 22 t: latitude and longitude written the wrong way round).
2. «What is missing from Riverbend Palm Smallholders?» Expected: the same two problems, the plots they concern, and that
   the supplier acts, with the fix for each.
3. «Is CUT-3 ready to declare?» Expected: no, `Needs review`: five-decimal coordinates, two suppliers claiming the same
   land, and a plot that was forest in 2020 without reviewed evidence, with the note that the forest result is a
   screening signal, not a compliance decision.

Then ask «Create the follow-up tasks for CUT-3». The agent lists the sub-tasks and creates them only after you agree.
You can also paste a GeoJSON polygon into the chat with its country: the agent runs the same geometry checks as the page
(forest screening stays on the Cutoff page).

The same four reading actions are also an MCP server, *Cutoff plot checks*: custom agents in Rovo Studio can use them,
and once a site admin turns the tools on (Atlassian Administration → Apps → Sites → your site → Connected apps → Cutoff → Tools → Enable tools),
an MCP client can connect to `https://mcp.atlassian.com/forge/53d66154-57cb-447f-8878-432a2ab10fe3` and sign in as you.
Creating sub-tasks is not one of its tools; it stays with the agent, which asks first.

## Optional: Teamwork Graph (3 minutes of clicks, org admin; Rovo Search took about 20 minutes on one of our two sites)

Cutoff ships a Teamwork Graph connector, *Cutoff*, that sends one searchable document per plot set: supplier,
commodity, country, plot count, area and the set's verdict. It never sends coordinates, plot names or people.

1. As an org admin open **Atlassian Administration → Apps → Sites →** your site **→ Connected apps → Cutoff → View app
   details → Connections**, and select **Connect** on *Cutoff*. There is nothing to fill in.
2. Cutoff sends the plot sets it already holds right away; later sets are sent when they are saved.
3. In Rovo Search, search for `Goldleaf Farmers Group`. Expected: the document *Plot set Goldleaf Farmers Group
   (sample): cocoa, GH (Blocked)*; it opens the Cutoff page. With the sample loaded there are six such documents.
   Rovo Search does not list them at once: on one of our two sites they appeared 18 minutes after Connect
   (18 December 2026). The Connections page shows *Connected* straight away. If the results open with a *Jira* filter,
   select **Clear filters**: the filter hides everything that is not a Jira work item.
4. If they are not listed, that can be the site. On our second site, which has no *Ask Rovo* button in the top bar, Rovo
   Search still found only the Jira work item, with no filter, three hours after Cutoff sent the six documents
   (22 December 2026). The page showed *Connected* and no document was rejected. We do not know why they are not listed there.

**Remove sample** also removes the sample documents from the graph. Disconnecting removes every Cutoff document.
Details: [data scope, permissions, sync and deletion](CONNECTOR.md).

Cutoff also reads from the graph, with no admin step: on CUT-3, after **Create follow-up tasks**, the panel's
**Related work** lists the new sub-tasks with their Jira status. It asks the Teamwork Graph API as you, so it shows
only work items you can see, and new sub-tasks appear once Jira has indexed them (select **Refresh**). Since 19 December
2026 Teamwork Graph has answered the query for sub-tasks and links with «not implemented» on our production site.
The panel then lists the sub-tasks from a second query, the project's 25 most recently updated work items, names any
sub-task that is not among them, and says that linked and parent work is not offered on the site yet.

## Optional: hold the transition (3 minutes, Jira admin)

Cutoff adds two workflow rules. Neither does anything until an admin puts it on a transition.

1. In the `CUT` project, open the workflow editor from the project settings, select a transition to *Done*, add a rule,
   choose *Cutoff: shipment is not blocked*, and update the workflow.
2. Move CUT-4 (palm oil) through that transition. Expected: Jira refuses and says *Cutoff holds this transition: the
   shipment is «Blocked»*, with the two problems and their plots. CUT-1 (soya) moves.
3. The second rule, *Cutoff: evidence is complete*, also holds CUT-3, which still needs a review.

Follow-up sub-tasks always pass, so your team can close them. Take the rule off the transition before you uninstall
Cutoff: Jira keeps holding a transition whose rule belongs to a missing app.

## Remove the sample

On the Cutoff page select **Remove sample**. One confirmation says exactly what goes; after it, Cutoff lists what it
removed. Plot sets you saved yourself stay. The project `CUT` goes to the Jira trash; **Load sample** brings it back from
there with the same five work items, so you can start over at any time.

## What Cutoff creates on your site

- The Jira project `CUT` (*Cutoff sample*), only if you load the sample and it does not exist yet. Remove sample moves
  it to the Jira trash.
- Five sample work items in that project, and any follow-up sub-tasks you ask for.
- Plot sets, plots, evidence notes and an activity log in the app's own storage on your site (Forge SQL). Nothing leaves
  your site except requests for map images to the JRC forest map service.
- Only if an org admin connects the Teamwork Graph connector: one summary document per plot set in your Atlassian
  Teamwork Graph (no coordinates, no people), removed with the sample or when the connector is disconnected.
