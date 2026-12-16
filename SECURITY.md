# Security

Plot files can say where real people farm, so Cutoff keeps them on the Jira site that installed it.

## Where data goes

- Plot sets, decisions, evidence notes and the activity list are stored in Forge SQL on your own site.
- The app may call one outside address, the JRC forest map service (`ies-ows.jrc.ec.europa.eu`). A request carries a rounded bounding
  box around a plot. It carries no outline, supplier name or Jira data. The manifest blocks every other address.
- The Teamwork Graph connector is off until an org admin connects it. It sends a summary per plot set, without coordinates, plot names
  or people ([`docs/CONNECTOR.md`](docs/CONNECTOR.md)).
- Follow-up tasks and the sample project are created as the signed-in user, with that user's Jira permissions, after confirmation.
- The demo site checks files in your browser and uploads nothing.

## Reporting a problem

Write to hello@sasateguh.com with the steps to reproduce it, and leave real plot files out of the message. Please do not open a public
issue for a security problem. Fixes go into the latest version only.
