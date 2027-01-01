# Spec: Accountable

What Accountable does today and how it's designed. This is the authority on both: if the code and this document disagree, one of them is wrong and needs fixing. The technology is in `docs/TECH_STACK.md` and the brand is in `docs/BRAND.md`.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM for one salesperson, who uses it every day on their own computer. It does the everyday CRM essentials really well, and it should feel sharp, modern and professional, and be a pleasure to use.

It has five sections:

- **Dashboard**, the landing page: how sales are going at a glance.
- **Organizations:** the companies we do business with.
- **Contacts:** the people we deal with, including leads and customers.
- **Deals:** the potential sales, with each one's stage, value and close date.
- **Pipeline:** the deals as cards on a board, one column per stage.

It runs on one computer, started with one command, and works without the internet once it's installed. Every change is kept, through a browser refresh and a restart. It comes with realistic sample data, so every screen looks alive the first time it starts. It has a light mode, which is the default, and a dark mode.

## Requirements

### Records

Fields marked * are required.

| Record | Fields |
|---|---|
| Organization | name*, website, industry, notes |
| Contact | name*, email, phone, job title, organization, status* (Lead, Qualified or Customer; starts as Lead) |
| Deal | name*, organization, main contact, stage* (starts as New), value* (whole US dollars, 0 or more), probability* (0 to 100%), close date* (starts as 30 days from today) |
| Activity | type* (note, call or email), the one contact or deal it's logged on*, description*, when it happened* (starts as now, can't be in the future), follow-up date, done |

- A lead is a contact with the Lead status, so there's no separate list of leads.
- An organization can have many contacts and many deals. A contact can have no organization, and a deal can have no organization or main contact.
- Names don't have to be unique.
- Industry is free text that suggests the industries already in use.
- A website must be an `http` or `https` address. If someone types `acme.com`, the app adds `https://`. An email must be a valid address.
- Choosing a main contact fills in the deal's organization if it's empty. The two don't have to match.
- Something that still needs to happen is a follow-up date on an activity, not an activity dated in the future.
- Limits: 10,000 characters for notes and descriptions, 2,000 for a website, 200 for all other text, and $999,999,999,999 for a deal's value. Dates run from 1900 to 2100.

### Stages and probability

| Stage | Usual probability |
|---|---|
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100%, fixed |
| Lost | 0%, fixed |

New, Qualified, Proposal and Negotiation are the open stages. **Expected revenue** is value times probability, added up and then rounded to the nearest dollar, with halves rounded up.

When a deal's stage changes, by dragging or by editing, all of this is saved together or not at all:

1. The probability becomes the new stage's usual one. In the edit form, the person can then change it before saving, except on Won and Lost.
2. **Open to Won or Lost:** the expected close date is remembered, and the close date becomes today. In the edit form, the person can then change it before saving.
3. **Won to Lost, or Lost to Won:** the close date becomes today, and the remembered date stays as it was.
4. **Won or Lost to open:** the remembered date comes back. A deal that was added as Won or Lost has none, so it gets 30 days from today.
5. **To Won:** the main contact, if there is one, becomes a customer. Moving the deal out of Won doesn't undo this, and neither does giving a deal that's already won a different main contact make that contact a customer.
6. The stage change is recorded in the deal's timeline, and any change of contact status in the contact's timeline.

A probability set by hand is kept until the stage changes.

Adding a deal straight into Won or Lost sets its close date to today, and adding one as Won also makes its main contact a customer. The close date of a won or lost deal can be changed, but it can't be in the future.

A deal is **late** when its stage is open and its close date is before today.

### Every table

Organizations, Contacts and Deals each have a table with:

- a search box that matches any text shown in the table, ignoring case
- headings that sort up, then down, when clicked; stages and statuses sort in their natural order, and empty values go last. Until one is clicked, rows are in order of name
- an Add button, and Edit and Delete on each row
- 25 rows a page
- the search, sort, filter and page kept in the web address, so they survive a refresh and the Back button

| Table | Columns | Filter |
|---|---|---|
| Organizations | name, industry, website, contacts, open deals, open value | none |
| Contacts | name, status, organization, job title, email, phone | status |
| Deals | name, organization, main contact, stage, value, probability, close date | stage |

Late deals show a Late badge by their close date. A website opens in a new tab, and an email address starts an email in the computer's own program.

### Forms

- Add and Edit use the same form, in a dialog. A message confirms each save and each delete.
- Closing a form with unsaved changes asks first, and so does leaving the page or closing the tab.
- A problem shows by the field it's about, and the form stays open with what was typed.
- An organization or main contact is chosen from a list that can be searched. It shows up to 50 matches, each with its industry or organization to tell apart two with the same name.
- An organization, contact and deal are added one at a time: a form can't create the record it links to.

### Record pages

- **Organization:** its details, including its open value, its contacts and its deals, with Add contact and Add deal buttons that fill in the organization.
- **Contact:** their details, their organization, the deals where they're the main contact, and their timeline.
- **Deal:** its details, its organization and main contact, whether it's late, and its timeline.

Each has Edit and Delete. After a delete, the app goes back to that record's table. The page of a record that doesn't exist, or was deleted in another tab, says so and links to the table.

### Timeline and follow-ups

- The Log activity button on a contact's or deal's timeline adds a note, call or email.
- The timeline is newest first. It mixes logged activities with entries the app adds: a deal being added ("Deal added at New"), a stage change ("Moved from Proposal to Negotiation") and a contact status change ("Status changed from Qualified to Customer").
- A contact's timeline also includes everything in the timelines of the deals where they're currently the main contact, with the deal's name on each entry.
- Logged activities can be edited and deleted. The entries the app adds can't.
- An activity with a follow-up date is a task until it's marked done, whatever happens to its deal. Its done box is in the timeline and on the dashboard, and can be unticked. Removing the follow-up date also clears the done mark.

### Pipeline

- Six columns, one per stage. Each card shows the deal's name, organization, value, probability and close date, with a Late badge if it's late. Clicking a card opens the deal.
- A card can be dropped anywhere in any column, and stays there. It can also be moved with the keyboard: Space picks it up and drops it, the arrow keys move it, Escape puts it back and Enter opens the deal.
- The Add button on each column opens the deal form at that stage, and the one at the top of the page starts at New. A new deal, or one whose stage was changed in the form, goes to the top of its column.
- The board shows the total value and expected revenue of all open deals, and each open stage's share of that value. Each column shows its own total and expected revenue. They change as soon as a card moves.
- If a move can't be saved, the card goes back and a message says so.
- A column shows its first 50 cards, with a button for the next 50, so that a very full board stays quick. Its totals always cover all of them, and a card dropped below the last one shown goes just after it.
- Won and Lost show deals with a close date in the last 90 days, including the day exactly 90 days ago, and their totals cover the same deals. Each says "Last 90 days" and links to the Deals table filtered to that stage.

### Dashboard

| Part | What it shows |
|---|---|
| Key figures | revenue won this month, deals won this month, open pipeline value with the number of open and late deals, expected revenue |
| Line chart | revenue won per month for the last 12 months, including this one |
| Bar chart | number of deals won per month for the same months |
| Funnel | the value that reached New, Qualified, Proposal, Negotiation and Won, with the share of value that carried on from the stage before |
| Follow-ups | every task not done, oldest date first, marked Overdue, Today or Upcoming, with its date, its contact or deal and the deal's stage; the first 8 show, with a button for the next 50, so that a very long list stays quick |
| Recent activity | the latest 6 timeline entries across all contacts and deals, each linked to its record |

- Months go by the close date of won deals. A month with none shows as zero.
- Each month's figure in the charts shows under the pointer, or with the arrow keys.
- The funnel covers all deals at their current value. A deal counts at its furthest open stage and every stage before it, so one added at Proposal also counts in New and Qualified. This includes lost deals. Won counts only deals that are won now, so dragging a card to Won by mistake and back doesn't affect it. A won deal counts in every stage, and a lost deal that was never at an open stage counts at New only.
- Marking a follow-up done removes it from the list, and a message offers Undo.

### Light and dark mode

- The app starts in light mode, whatever the computer's own setting is.
- A toggle at the bottom of the navigation bar, on every page, switches mode. It names the mode it switches to: a moon with "Dark mode" in light mode, and a sun with "Light mode" in dark mode.
- The whole app changes at once, without reloading: every section, chart, dialog and message, and Chrome's own parts, such as date boxes and scroll bars.
- The choice is remembered in the browser, through a refresh and a restart of the app. The app opens in that mode, with no flash of the other one. `npm run seed` and `npm run empty` don't change it.
- If Accountable is open in two tabs, the other one changes when it's refreshed.
- If Chrome is set to block storage, the app opens in light mode, and the toggle works until the page is refreshed.
- In a window too short for the whole navigation bar, the bar scrolls, so the toggle can always be reached.

### Deleting

Every delete asks first and says exactly what will happen, using real numbers. For example: "Delete Northwind Traders? Its 3 contacts and 2 deals will be kept, with no organization. This can't be undone." A won deal can be deleted, and the message then also says how much won revenue will go from the dashboard.

| Deleting | Kept, with the link removed | Deleted too |
|---|---|---|
| Organization | its contacts and deals | nothing |
| Contact | their deals, with those deals' timelines | the contact's own activities and status changes |
| Deal | its organization and contact | the deal's activities and stage changes |
| Activity | its contact or deal | its follow-up |

### Sample data

15 organizations in 11 industries, 40 contacts and 45 deals, with activities on most of the deals. It includes:

- contacts at every status and deals at every stage
- deals won in each of the last 12 months, with believable ups and downs, and deals lost along the way
- open deals closing over the next 3 months, and 3 to 5 late ones
- follow-ups overdue, due today and due in the next two weeks
- a believable stage history for every deal, so the funnel narrows naturally

Dates are worked out from the day the data is loaded. The people and companies are made up, and emails and websites use `example.com` addresses.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app and prints the address to open. Installs or updates what it needs first. |
| `npm run seed` | Deletes everything and loads the sample data. |
| `npm run empty` | Deletes everything and leaves the app empty, ready for real records. |
| `npm test` | Runs all the tests. |
| `npm run check` | Checks the code and runs all the tests. |
| `npm run check:quick` | The same, without the end-to-end tests. |
| `npm run format` | Fixes the code's layout. |

- Only Node.js 24 or later, uv 0.8 or later and Google Chrome need installing beforehand, and gitleaks 8.19 or later to check the code. `docs/STATUS.md` explains how, for someone non-technical.
- `seed` and `empty` ask for a typed "yes". Adding `-- --yes` skips the question for tests and scripts. With nobody there to answer and no `--yes`, they stop without changing anything.
- Both work while the app is running. Refresh the browser to see the result.
- The sample data loads by itself only when the database is first created. An app that was emptied stays empty after a restart.
- `npm run dev` gives a plain-English message if Node.js or uv is missing or too old, or if another program is using its port. If Node.js itself is missing, npm can't run at all, so `docs/STATUS.md` covers installing it.
- Backups are made by hand, by copying the database file while the app is stopped. `docs/STATUS.md` explains how.

### Quality

- Laptop and desktop screens, from 1280 pixels wide.
- Runs in current Google Chrome. Other browsers aren't tested.
- Comfortable with 5,000 records of each kind: every section is usable within 2 seconds.
- Everything can be done with the keyboard, with a visible focus. Color is never the only sign of something: late and overdue also have words, and a stage's name always shows.
- Every screen has a loading state, an empty state that says what to add first, and an error state with Try again. If newer data can't be loaded, what's on the screen stays, with a message that it may be out of date.
- An address that doesn't exist says so and links to the dashboard.

## Design

### How it fits together

```
Browser: React app  --/api-->  FastAPI on 127.0.0.1:8000  -->  SQLite file
(Vite on localhost:5173, which passes /api on to the backend)
```

- **The backend owns the rules.** Stage changes, late deals, dashboard figures and "today" are worked out there, using the computer's own date. The form shows the likely probability and date as a preview, and the backend decides.
- **One exception:** the pipeline's totals are added up in the browser from the cards on the board, so they change at once. Both sides add up in whole numbers, so they always agree.
- **The database file** is `backend/data/accountable.db`, which git ignores.
- **The choice of light or dark mode** is kept in the browser's own storage, not in the database, so the backend knows nothing about it.
- **Environment variables** let the tests run beside the real app: `ACCOUNTABLE_DB` names another database file, and `ACCOUNTABLE_API_PORT` and `ACCOUNTABLE_WEB_PORT` change the ports.

### Folders

```
package.json, pyproject.toml, uv.lock
scripts/        dev, seed, empty and test commands (Node, no extra packages)
backend/
  app/          main, database, tables, stages, clock and responses, and a module for
                each area: organizations, contacts, deals, activities, dashboard, sample data
  tests/
frontend/
  src/          a folder for each section and for activities, plus the app's routes,
                shared components, API client, formats and theme
e2e/            Playwright tests
```

In each backend area, the web routes, the rules and the database queries are kept apart. The queries sit behind plain functions, ready for Supabase later. `deals` also owns the pipeline, and `activities` also owns events and timelines. Only `clock.py` reads the computer's clock, so that tests can set the date.

### Libraries

| Need | Choice |
|---|---|
| Pages and web addresses | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core` and `@dnd-kit/sortable`) |
| Styling and components | Tailwind CSS with shadcn/ui (on Radix and cmdk), restyled to the brand |
| Forms and checks | React Hook Form with Zod; date boxes are Chrome's own |
| Icons, messages | Lucide, Sonner |
| Fonts | Fontsource packages, bundled with the app |
| Backend | FastAPI, Pydantic, SQLAlchemy Core, Uvicorn |

dnd-kit's stable packages were last released in December 2024, and its replacement, `@dnd-kit/react`, was still below version 1 when they were chosen. Only `frontend/src/pipeline/` uses them. If they give trouble, the fallback is `@hello-pangea/dnd`, which is made for boards like this one.

### Data

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at, updated_at |
| `contacts` | id, name, email, phone, job_title, organization_id, status, created_at, updated_at |
| `deals` | id, name, organization_id, contact_id, stage, value, probability, close_date, expected_close_date, position, created_at, updated_at |
| `activities` | id, type, contact_id, deal_id, description, occurred_at, follow_up_date, done_at, created_at, updated_at |
| `events` | id, kind, contact_id, deal_id, from_value, to_value, occurred_at |
| `app_meta` | key, value |

- `deals.expected_close_date` is the remembered date from "Stages and probability". It's empty while a deal is open.
- `deals.position` is the card's place in its column.
- `events` holds what the app records by itself: `deal_added`, `stage_changed` and `status_changed`. The funnel reads a deal's furthest stage from it.
- An activity or event belongs to exactly one contact or one deal, and the database enforces it.
- Deleting an organization or contact clears the links to it. Deleting a contact or deal deletes its activities and events. The database does both, so SQLite's foreign key checks are turned on for every connection. They're off by default.
- Ids are never reused, so an old browser tab can't change the wrong record.
- Each change locks the database from its start, so two at once can't both act on old data. SQLite's WAL mode isn't used, because copying the one file would then not be a full backup.
- Close and follow-up dates are plain dates. Times are stored in UTC and shown in local time.
- `app_meta` records whether the sample data was loaded or cleared, in the same transaction as the change. That's how the app tells a new database from an emptied one.
- The app creates its tables but can't alter them. The first change to one needs a migration.

### API

JSON under `/api`. Every response has the same shape: `{"success": true, "data": ..., "error": null}`, or on failure `{"success": false, "data": null, "error": {"message": ..., "fields": {...}}}` with the right HTTP status.

| Address | Methods |
|---|---|
| `/organizations`, `/contacts`, `/deals` | GET list, POST |
| `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | GET, PATCH, DELETE |
| `/contacts/{id}/timeline`, `/deals/{id}/timeline` | GET |
| `/pipeline` | GET cards by column, in order |
| `/deals/{id}/move` | POST `{stage, before_deal_id}` |
| `/activities` | POST |
| `/activities/{id}` | PATCH (including done), DELETE |
| `/dashboard` | GET |
| `/health` | GET |

- Getting one organization includes its contacts and deals, and getting one contact includes their deals.
- Lists return every record, and the browser does the searching, sorting and paging. That suits one person's data on their own computer.
- A PATCH holds only the fields that were changed, so the stage rules apply unless the person chose something else. A field the API doesn't know is refused.
- A move names the card it was dropped above, or `null` for the end of the column. This works even when older won and lost deals are hidden. The backend then renumbers the column. If the named card is no longer in that column, the move is refused and nothing changes.
- Error messages are written for the person using the app. The details go to the backend's log.

### Security

There's no sign-in, so nothing outside this computer may reach the data. The backend listens only on `127.0.0.1`, rejects requests for any other host name, accepts only JSON and doesn't allow other websites to call it. Every value is checked with Pydantic, queries go through SQLAlchemy, and what people type is always shown as plain text.

### Look

The look follows `docs/BRAND.md`, which takes priority over any general design guidance. The layout comes from mockup C, Color blocks (`docs/mockups/c-color-blocks.html`), chosen because it's the most striking of the three and its solid color makes the stages easy to spot.

- **Navigation:** a rounded panel at the side with the Accountable name and the five sections, each with an icon above its label. The mode toggle is at the bottom, apart from the sections, and is also an icon above a label. The logo, a Sea Green "A" on Midnight, is the same in both modes, and so is the browser tab's icon.
- **What's chosen, and messages:** the current section, the chosen filter and the messages that confirm a change are Midnight with white text in light mode, and Sea Mist with Midnight text in dark mode, where Midnight would nearly disappear.
- **Dashboard, top row:** solid panels in Sea Green (revenue and the line chart), Marigold (deals won and the bar chart) and Coral (open pipeline and expected revenue). Text and chart marks on them are Midnight. These panels are the same in both modes.
- **Dashboard, second row:** plain panels for the funnel as descending blocks, follow-ups and recent activity. The funnel's labels don't wrap at 1280 pixels wide.
- **Pipeline:** a panel with the board's totals and a bar showing each open stage's share of the value, then columns with solid stage-colored headings and plain cards that lead with the value.
- **Tables, record pages and forms:** plain panels, keeping solid color for badges and main buttons.
- **Surfaces:** rounded panels with no outlines, white in light mode and black in dark mode, on the page background. No border on a single edge, no line across the top of the page, and very little gradient.
- **Dialogs and lists in dark mode:** black on black would hide where one ends, and shadows don't show. So the tint over the page behind a dialog is Midnight at 80%, against 45% in light mode, and a list that opens over a panel or dialog has the page's background color, with the highlighted choice in Midnight.
- **A card being dragged:** white with a shadow in light mode, and Midnight in dark mode, where the shadow doesn't show.
- **Focus:** a Cerulean outline in both modes. On a message in dark mode, which is Sea Mist, it has the darker shade, `#0F7799`, so that it stands out.
- **Type:** Instrument Sans for headings and text, and JetBrains Mono for figures, which are big and bold. Instrument Serif comes with the app for an occasional accent, and nothing uses it yet.
- **Main button:** Sea Green, with Midnight text, in both modes. It gets lighter under the pointer.
- **Money:** `$12,500`, shortened to `$1.2M` only on chart axes.

| Use | Light mode | Dark mode |
|---|---|---|
| Page background | `#F0F4F5` | `#04232E` |
| Panels and cards | `#FFFFFF` | `#000000` |
| Text | `#073B4C` | `#CDD8DB` |
| Quieter text | `#4C6670` | `#8FA6AE` |
| New, Qualified, Proposal, Negotiation | `#06D6A0`, `#FFC145`, `#F78C6B`, `#118AB2` | the same |
| Won | `#073B4C`, with white text | `#CDD8DB`, with Midnight text |
| Lost | `#CDD8DB`, with Midnight text | `#073B4C`, with Sea Mist text |
| Contact statuses: Lead, Qualified, Customer | `#06D6A0`, `#FFC145`, `#F78C6B` | the same |
| Late, overdue, errors and Delete buttons, behind white text | `#C43A5B` | the same |
| Negotiation, behind white text | `#0F7799` | the same |
| Small text in green, marigold, coral, blue, red | `#037C5D`, `#8A6825`, `#A15B46`, `#0F7799`, `#C43A5B` | `#5CE5C0`, `#FFD27A`, `#FAAE97`, `#5DB9D8`, `#F58AA3` |

- Every color is a token in `frontend/src/theme.css`, and dark mode only gives those tokens other values. Components use the tokens and have no dark mode styles of their own.
- Text on Sea Green, Marigold and Coral is Midnight in both modes.

- The brand has five colors for six stages, and Raspberry is also its alert color. So the open stages take the first four in brand order, Won and Lost take Midnight and Sea Mist, and Raspberry, in its darker shade, is kept for late, overdue, errors and deleting.
- Won and Lost swap colors in dark mode. Midnight nearly disappears on black, so without the swap Lost would stand out and Won wouldn't.
- The brand's white text on Cerulean and Raspberry has a contrast of 3.96 and 3.62, below the 4.5 that the accessibility guideline (WCAG AA) asks of normal text. The darker shades above have at least 4.6 on both the page and the panels in light mode. In dark mode the text colors, including the lighter shades for small text, have at least 4.6 on the page, the panels and Midnight.
- Sea Green, Marigold, Coral and Sea Mist are faint against white, and Midnight is faint against black, so charts label their values directly and don't rely on color alone.

### Testing

`npm test` runs all three kinds of test and fails if anything fails. It also fails if the unit tests cover less than 80% of the frontend or the backend code. `npm run check` does that too, and also checks the code's layout, likely mistakes, functions that are too complex, types and leaked secrets.

- **Backend (pytest):** every rule in "Stages and probability", each kind of delete, the order of cards after moves, the dashboard figures checked against a small hand-worked set of deals, late and overdue at the edges of a day, and sample data loading once only.
- **Frontend (Vitest):** forms and their checks, search, sort and filter, pipeline totals, a failed move going back, and money and date formats.
- **End to end (Playwright, in Chrome):** what a salesperson does in every section, by mouse and by keyboard, including a refresh, a restart and the commands, and that the mode toggle works and is remembered after a reload, with no errors in the browser's console. They also check the speed with 5,000 records of each kind. These use their own ports and database, so they can run while the app is open.

Passing tests isn't enough. Before a change to a screen is called done, someone looks at it in a real browser, in both modes, uses it the way a salesperson would, and compares it with the brand.

## Not in the product

- Sign-in, user accounts, several people sharing the same data, and a record of who did what.
- Use from any computer other than the one it runs on.
- Following the computer's own dark mode setting.
- A layout for phones.
- AI features.
- Email, calendar or phone integrations.
- Currencies other than US dollars, and cents.
- Reports beyond the dashboard.
- Tags, custom fields, or changing the pipeline stages.
- Recording why a deal was lost, other than in a note.
- Importing or exporting data, and automatic backups.
- Creating a record from inside another record's form.
- Undoing a delete.
