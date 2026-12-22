# Cutoff Teamwork Graph connector

Cutoff includes one Teamwork Graph connector, `cutoff-evidence`, shown to admins as *Cutoff*. It makes the plot sets
saved in Cutoff findable in Rovo Search and usable by Rovo agents, without leaving Atlassian. The connector has no
outside system and no settings form: the source is the Cutoff app on the same Jira site.

## Data scope

- **Source:** the plot sets stored by Cutoff in its own Forge SQL storage on the Jira site where it is installed.
- **Object type:** `atlassian:document`, one per plot set that has finished saving. External id = `cutoff-set-<set id>`.
- **Fields sent:** a title (supplier, commodity, country, verdict), a one-line description, and plain text with the
  commodity, country of production, plot count, total area in hectares, production period, the verdict of the set on
  its own (with the number of blocking reasons and reasons to review), how many plots were screened against the 2020
  forest map and how many forest plots carry reviewed evidence, and the date the set was saved. Sample sets say that
  their plots are synthetic. The link opens the Cutoff page in Jira.
- **Never sent:** coordinates or any other geometry, plot names (a plot name can be a farmer's name), evidence notes,
  reviewers, Atlassian account ids, file contents. The rule is held by a test (`tests/graph/connector.test.ts`).
- The text language is set in `config/rules.json` → `graph.locale` (English by default).

## Permissions

`capabilities.replicatesPermissions` is `false`. Every document is visible to everyone in the Atlassian workspace
(`ATLASSIAN_WORKSPACE`). This matches the app: any Jira user of the site can open the Cutoff page and see the same plot
sets. If plot sets on your site should not be visible to every user, do not connect the connector.

## Sync

- **When it starts:** only after an org admin connects it (Atlassian Administration → Apps → Sites → the site →
  Connected apps → Cutoff → View app details → Connections → Connect). Before that, nothing is sent.
- **On connect:** Cutoff stores the connection id and sends the most recent plot sets (`graph.fullSyncSets`, 200 by
  default), in batches of `graph.batch` (100, the platform maximum).
- **Incremental** (`supportsIncrementalSync: true`): a set is sent again when it finishes saving, when evidence is
  added to one of its plots, after «Re-run live» on the sample, and (most recent sets) when an admin changes the forest
  threshold or map layer on the Cutoff settings page, since that can change verdicts.
- A failed send never stops the action in Jira; it is written to the app log (`graph.sync`) and the next change sends
  the set again.

## Deletion

- `syncFidelity` is `mirror`. **Remove sample** deletes the documents of the sample sets from the graph.
- **Disconnecting** the connector removes all of its documents (Atlassian does this) and Cutoff stops sending.
- To remove every Cutoff document at once, disconnect the connector.

## Customer controls

- Connect or disconnect at any time in Atlassian Administration (Connections). There is no other setting.
- The limits above live in `config/rules.json` → `graph`; the document text lives in `locales/<language>.json` →
  `graph`.

## Reading from the graph

The connector writes. Separately, the shipment panel's **Related work** reads: one call to the Teamwork Graph API
curated query `jiraWorkItemHierarchy` for the work item, one aliased group per entry in `config/rules.json` →
`graph.related` (sub-tasks; linked, blocking and parent work items). It runs as the signed-in user
(`api.asUser().requestTeamworkGraph`), so every row is one that user can already see, and it reads only Jira work
items and their status: scopes `read:graph:issue:jira` and `read:graph:issue-status:jira`. Nothing is stored. If the
graph does not answer, that section says so and the rest of the panel is unchanged. Code: `src/graph/related.ts`.

Since 19 December 2026 Teamwork Graph has answered that query with «not implemented» on our production site. While it does,
the panel makes a second read for the sub-tasks: Jira says which work items are sub-tasks, and the curated query
`jiraSpaceWorkItems` gives their summary and status from the project's list, most recently updated first (25 work items,
`config/rules.json` → `graph.related.project`). A sub-task further down that list is named as not read. Both requests run
as the signed-in user with the same scopes. Linked, blocking and parent work has no second read; the panel says so. Code:
`src/graph/project-read.ts`.

## Code

`src/graph/document.ts` (document shape), `src/graph/sync.ts` (send, remove, connection events), wiring in
`src/index.ts` (`graphConnection`), manifest module `graph:connector`.
