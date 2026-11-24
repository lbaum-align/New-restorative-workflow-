---
name: weekly-report
description: "Fill in Lior's rows in the UCD team weekly Confluence report. Auto-fetches Lior's active Jira tickets from the iTero UCD board, shows them as a numbered list, then asks only for the summary text and Figma link per project. Use when Lior says 'weekly report', 'fill in the wiki', or 'update the wiki'."
---

# Weekly Confluence Report — Lior's Rows

Fills in Lior's section in the UCD team weekly report on Confluence, matching the Eden/Tami row style exactly: project name in the Project column, description + Figma + Jira hyperlinks in the Summary column, status in the Status column.

---

## Fixed Context (never ask the user for these)

| Item | Value |
|---|---|
| **Atlassian cloudId** | `ef7596b0-87aa-4271-bb48-c8f2739de91b` |
| **Lior's accountId** | `712020:fd7d05f7-a293-4317-9ae2-16e5ad616172` |
| **Confluence space key** | `~712020c653509288d146c48762e1726499ee57` |
| **Jira project** | `TR` |
| **Kanban board** | Board 1277 — "iTero UCD" |
| **Page title pattern** | `Week {N} ({Month} {D}, {Year})` e.g. "Week 42 (Oct 15, 2026)" |
| **Confluence base URL** | `https://aligntech.atlassian.net/wiki` |
| **Jira base URL** | `https://cloud.jira.aligntech.com/browse/` |

---

## Step 1 — Auto-Fetch Lior's Active Tickets

**Do this immediately when the skill is invoked — before asking the user anything.**

Run this JQL query to get Lior's recently active open tickets:

```
project = TR AND assignee = "712020:fd7d05f7-a293-4317-9ae2-16e5ad616172" AND statusCategory != Done AND updated >= -14d ORDER BY updated DESC
```

Display the results as a numbered list. For each ticket show: `#N — TR-XXXXX — [Summary] — [Status]`

Example output:
```
Here are your active tickets from the iTero UCD board:

 1. TR-106261  — Hidden menu – UX/UI improvements         — In Progress
 2. TR-112864  — UX/UI support - View Tool context menu   — In Progress
 3. TR-111616  — [UI UX] - Chatbot Improvements           — In Progress
 4. TR-111237  — UX - Real-time guided scan arrows        — In Progress
 5. TR-89027   — [scanner] Screen - Home page             — In Progress
 6. TR-111586  — UXUI support - MIDC Homepage             — Ready for Development
 7. TR-108641  — Multilayer Improvements Q3               — In Progress
 8. TR-111046  — ROI Calculator                           — In Code Review
 ...
```

---

## Step 2 — Ask the User What to Write

Show the numbered list, then ask in one compact message:

```
Which of these are you reporting on this week?
For each one, tell me:
- The project display name (short label for the report, e.g. "Hidden Menu – UX/UI Improvements")
- What you did this week (1–2 sentences)
- Figma link
- Status for the report

You can reference tickets by number (#1, #3) instead of typing the full URL.
```

**What you will auto-fill** (never ask for these):
- Jira URL — derived from the ticket key: `https://cloud.jira.aligntech.com/browse/TR-XXXXX`
- Project column — from whatever display name the user provides (or cleaned-up version of the Jira title if they skip it)

**What the user must provide** (ask for these):
- Summary text — what they actually did this week
- Figma link — Claude cannot know this
- Status — confirm or let them override (default: use Jira status mapped to report style)

**Jira status → Report status mapping:**

| Jira status | Report status |
|---|---|
| In Progress | In progress |
| Open | In progress |
| In Development | In progress |
| Ready for Development / Ready for dev | Ready for development |
| In Code Review | Ready for development |
| Done / Closed / Resolved | Done |
| 5. Ready for PI | In progress |
| 6. In Progress | In progress |

---

## Step 3 — Find the Current Week's Confluence Page

If the user shares the page URL, extract the page ID from it and use it.

Otherwise, search Confluence using CQL:
```
title ~ "Week" AND space = "~712020c653509288d146c48762e1726499ee57" ORDER BY lastmodified DESC
```
Pick the most recent result whose title matches the current week's pattern.

Fetch the full page:
- `getConfluenceContent` with `content_format: "html"`, `detail: "full"`
- Save the `snapshotToken` — you need it to write

---

## Step 4 — Map Lior's Rows in the Page HTML

Find Lior's section in the table: look for the `<tr>` whose first `<td>` contains `<p><strong>Lior</strong></p>`.

For each Lior row, record the `data-local-id` of:
- **Project `<p>`** — paragraph in the Project column `<td>` (2nd cell)
- **Summary `<p>`** — paragraph in the Summary column `<td>` (3rd cell)
- **Status `<p>`** — paragraph in the Status column `<td>` (4th cell)

Do NOT overwrite the Team cell with "Lior".

If there are fewer empty Lior rows than projects to write, you will insert new rows (see Step 5).

---

## Step 5 — Compose the Edits

Use `updateConfluenceContent` with the `edits` array — **never replace the whole page body**.

### replaceNode — existing rows

```json
{
  "name": "replaceNode",
  "localId": "<p-data-local-id>",
  "value": "<p data-local-id=\"<same-id>\">CONTENT</p>"
}
```

**Project cell:**
```html
<p data-local-id="XXXX">Hidden Menu – UX/UI Improvements</p>
```

**Summary cell:**
```html
<p data-local-id="XXXX">One or two sentences of what was done this week.<br><a href="https://www.figma.com/design/...?node-id=...&amp;t=...">Figma</a> | <a href="https://cloud.jira.aligntech.com/browse/TR-XXXXX">Jira</a></p>
```

> **CRITICAL**: Any `&` in URLs must be `&amp;` inside HTML attribute values.

**Status cell:**
```html
<p data-local-id="XXXX">In progress</p>
```

### insertNodeAfter — new rows beyond the existing empty ones

Insert after the last existing Lior `<tr>`. New rows have 4 `<td>` cells matching the pattern of rows 2+:

```json
{
  "name": "insertNodeAfter",
  "localId": "<last-lior-tr-local-id>",
  "value": "<tr data-local-id=\"[new-uuid]\"><td data-local-id=\"[new-uuid-2]\" data-background=\"white\" data-colwidth=\"214\" style=\"background-color: white\"><p data-local-id=\"[new-id-1]\"></p></td><td data-local-id=\"[new-uuid-3]\" data-background=\"white\" data-colwidth=\"356\" style=\"background-color: white\"><p data-local-id=\"[new-id-2]\">PROJECT NAME</p></td><td data-local-id=\"[new-uuid-4]\" data-colwidth=\"466\"><p data-local-id=\"[new-id-3]\">SUMMARY<br><a href=\"FIGMA_URL\">Figma</a> | <a href=\"JIRA_URL\">Jira</a></p></td><td data-local-id=\"[new-uuid-5]\" data-background=\"white\" data-colwidth=\"125\" style=\"background-color: white\"><p data-local-id=\"[new-id-4]\">STATUS</p></td></tr>"
}
```

Generate random UUID-format strings for all new `data-local-id` values.

---

## Step 6 — Submit the Update

```json
{
  "cloudId": "ef7596b0-87aa-4271-bb48-c8f2739de91b",
  "contentId": "<page-id>",
  "snapshotToken": "<token-from-step-3>",
  "edits": [ ... all operations ... ]
}
```

### If `snapshot_stale` error

The page was edited between your fetch and your write. The error response contains the current token (e.g. `"v:6"`). Re-fetch with `getConfluenceContent`, get the new `snapshotToken`, verify `data-local-id` values are unchanged, retry with the new token.

---

## Eden/Tami Format Reference

Match this style exactly.

**Project column** — short plain text, no links:
> `Invisalign ART`

**Summary column** — description + `<br>` + `Figma | Jira` links:
> `Due to development effort limitations, I made minor updates to the toast message...<br><a href="...">Figma</a> | <a href="...">Jira</a>`

**Status column** — plain text:
- `In progress`
- `Done`
- `Ready for development`
- `Waiting for feedback`
- `To do`

---

## Output After Success

Confirm with:
- Page URL: `https://aligntech.atlassian.net/wiki/spaces/~712020c653509288d146c48762e1726499ee57/pages/<page-id>/`
- A compact table of what was written:

| Project | Jira | Status |
|---|---|---|
| Hidden Menu – UX/UI Improvements | TR-106261 | In progress |
| ... | ... | ... |
