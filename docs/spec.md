# Spec: the Accountable MVP

What the MVP does and how it's designed, from the agreed `docs/intent.md`. The technology is in `docs/TECH_STACK.md` and the look follows `docs/BRAND.md`. The build plan comes next, in `docs/plan.md`.

## Concerns

None open. These were raised and settled on 23 December 2026:

1. **Stage colors:** the brand has five colors for six stages, and Raspberry is also the alert color. The four open stages take Sea Green, Marigold, Coral and Cerulean in brand order, Won is Midnight, Lost is Sea Mist, and Raspberry is kept for late and overdue.
2. **Readable small text:** the brand's white text on Cerulean and Raspberry has a contrast of 3.96 and 3.62, below the 4.5 that the accessibility guideline (WCAG AA) asks of normal text. Small white text goes on slightly darker shades, and the exact brand colors are used everywhere else.
3. **Backups:** all the data is in one file. `docs/STATUS.md` will explain how to back it up by copying the file while the app is stopped. Automatic backups can come later.
4. **A deal with a new company:** the organization, contact and deal are added one at a time. Add contact and Add deal buttons on an organization's page fill in the organization. Creating records from inside another form can come later.
5. **Deleting a won deal:** it's allowed, and the confirmation says how much won revenue will go from the dashboard.
6. **Deal values:** whole US dollars. Cents can come when invoicing arrives with ERP.

## Requirements

### Records

Fields marked * are required.

| Record | Fields |
|---|---|
| Organization | name*, website, industry, notes |
| Contact | name*, email, phone, job title, organization, status* (Lead, Qualified or Customer; starts as Lead) |
| Deal | name*, organization, main contact, stage* (starts as New), value* (whole dollars, 0 or more), probability* (0 to 100%), close date* (starts as 30 days from today) |
| Activity | type* (note, call or email), the one contact or deal it's logged on*, description*, when it happened* (starts as now, can't be in the future), follow-up date, done |

- Names don't have to be unique.
- Industry is free text that suggests the industries already in use.
- A website must be an `http` or `https` address. If someone types `acme.com`, the app adds `https://`. An email must be a valid address.
- Choosing a main contact fills in the deal's organization if it's empty. The two don't have to match.
- Something that still needs to happen is a follow-up date on an activity, not an activity dated in the future.

### Stages and probability

| Stage | Usual probability |
|---|---|
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100%, fixed |
| Lost | 0%, fixed |

New, Qualified, Proposal and Negotiation are the open stages. **Expected revenue** is value times probability, added up and then rounded to the nearest dollar.

When a deal's stage changes, by dragging or by editing, all of this is saved together or not at all:

1. The probability becomes the new stage's usual one. In the edit form, the person can then change it before saving, except on Won and Lost.
2. **Open to Won or Lost:** the expected close date is remembered, and the close date becomes today. In the edit form, the person can then change it before saving.
3. **Won to Lost, or Lost to Won:** the close date becomes today, and the remembered date stays as it was.
4. **Won or Lost to open:** the remembered date comes back. A deal that was added as Won or Lost has none, so it gets 30 days from today.
5. **To Won:** the main contact, if there is one, becomes a customer. Moving the deal out of Won doesn't undo this.
6. The stage change is recorded in the deal's timeline, and any change of contact status in the contact's timeline.

Adding a deal straight into Won or Lost sets its close date to today, and adding one as Won also makes its main contact a customer. The close date of a won or lost deal can't be in the future.

A deal is **late** when its stage is open and its close date is before today.

### Every table

Organizations, Contacts and Deals each have a table with:

- a search box that matches any text shown in the table, ignoring case
- headings that sort up, then down, when clicked; stages and statuses sort in their natural order, and empty values go last
- an Add button, and Edit and Delete on each row
- 25 rows a page
- the search, sort, filter and page kept in the web address, so they survive a refresh and the Back button

| Table | Columns | Filter |
|---|---|---|
| Organizations | name, industry, website, contacts, open deals, open value | none |
| Contacts | name, status, organization, job title, email, phone | status |
| Deals | name, organization, main contact, stage, value, probability, close date | stage |

Late deals show a Late badge by their close date. Add and Edit use the same form, in a dialog. Closing a form with unsaved changes asks first.

### Record pages

- **Organization:** its details, its contacts and its deals, with Add contact and Add deal buttons that fill in the organization.
- **Contact:** their details, their organization, the deals where they're the main contact, and their timeline.
- **Deal:** its details, its organization and main contact, whether it's late, and its timeline.

Each has Edit and Delete. After a delete, the app goes back to that record's table.

### Timeline and follow-ups

- The timeline is newest first. It mixes logged activities with entries the app adds: a deal being added, a stage change ("Moved from Proposal to Negotiation") and a contact status change ("Status changed from Qualified to Customer").
- A contact's timeline also includes everything in the timelines of the deals where they're currently the main contact, with the deal's name on each entry.
- Logged activities can be edited and deleted. The entries the app adds can't.
- An activity with a follow-up date is a task until it's marked done, whatever happens to its deal. Its done box is in the timeline and on the dashboard, and can be unticked.

### Pipeline

- Six columns, one per stage. Each card shows the deal's name, organization, value, probability and close date, and stands out if it's late. Clicking a card opens the deal.
- A card can be dropped anywhere in any column, and stays there. It can also be moved with the keyboard.
- The Add button on each column opens the deal form at that stage. A new deal, or one whose stage was changed in the form, goes to the top of its column.
- The board shows the total value and expected revenue of all open deals, and each column shows its own. They change as soon as a card moves.
- If a move can't be saved, the card goes back and a message says so.
- A column shows its first 50 cards, with a button for the next 50, so that a very full board stays quick. Its totals always cover all of them, and a card dropped below the last one shown goes just after it.
- Won and Lost show deals with a close date in the last 90 days, and their totals cover the same deals. Each says "Last 90 days" and links to the Deals table filtered to that stage.

### Dashboard

| Part | What it shows |
|---|---|
| Key figures | revenue won this month, deals won this month, open pipeline value, expected revenue |
| Line chart | revenue won per month for the last 12 months, including this one |
| Bar chart | number of deals won per month for the same months |
| Funnel | the value that reached New, Qualified, Proposal, Negotiation and Won, with the share of value that carried on from the stage before |
| Follow-ups | every task not done, oldest date first, marked Overdue, Today or Upcoming, with its contact or deal and the deal's stage; the first 8 show, with a button for the rest |
| Recent activity | the latest 6 timeline entries across all contacts and deals, each linked to its record |

- Months go by the close date of won deals. A month with none shows as zero.
- The funnel covers all deals at their current value. A deal counts at its furthest open stage and every stage before it, so one added at Proposal also counts in New and Qualified. This includes lost deals. Won counts only deals that are won now, so dragging a card to Won by mistake and back doesn't affect it. A won deal counts in every stage.
- Marking a follow-up done removes it from the list, and a message offers Undo.

### Deleting

Every delete asks first and says exactly what will happen, using real numbers. For example: "Delete Northwind Traders? Its 3 contacts and 2 deals will be kept, with no organization." For a won deal, it also says how much won revenue will go from the dashboard.

| Deleting | Kept, with the link removed | Deleted too |
|---|---|---|
| Organization | its contacts and deals | nothing |
| Contact | their deals, with those deals' timelines | the contact's own activities and status changes |
| Deal | its organization and contact | the deal's activities and stage changes |

### Sample data

About 15 organizations in at least 6 industries, 40 contacts and 45 deals, with activities on most of them. It includes:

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
| `npm run empty` | Deletes everything and leaves the app empty. |
| `npm test` | Runs all the tests. |

- `seed` and `empty` ask for a typed "yes". Adding `-- --yes` skips the question for tests and scripts. With nobody there to answer and no `--yes`, they stop without changing anything.
- `docs/STATUS.md` explains how to back up the data by copying the database file while the app is stopped.
- Both work while the app is running. Refresh the browser to see the result.
- The sample data loads by itself only when the database is first created. An app that was emptied stays empty after a restart.
- `npm run dev` gives a plain-English message if Node.js or uv is missing or too old, or if another program is using its port. If Node.js itself is missing, npm can't run at all, so `docs/STATUS.md` covers installing it.

### Quality

- Laptop and desktop screens, from 1280 pixels wide. Light mode only.
- Runs in current Google Chrome. Other browsers aren't tested in the MVP.
- Comfortable with 5,000 records of each kind.
- Everything can be done with the keyboard, with a visible focus. Color is never the only sign of something: late and overdue also have words.
- Every screen has a loading state, an empty state that says what to add first, and an error state with Try again.

## Design

### How it fits together

```
Browser: React app  --/api-->  FastAPI on 127.0.0.1:8000  -->  SQLite file
(Vite on localhost:5173, which passes /api on to the backend)
```

- **The backend owns the rules.** Stage changes, late deals, dashboard figures and "today" are worked out there, using the computer's own date. The form shows the likely probability and date as a preview, and the backend decides.
- **One exception:** the pipeline's totals are added up in the browser from the cards on the board, so they change at once.
- **The database file** is `backend/data/accountable.db`, which git ignores. The `ACCOUNTABLE_DB` environment variable points the tests at their own file.

### Folders

```
package.json, pyproject.toml, uv.lock
scripts/        dev, seed, empty and test commands (Node, no extra packages)
backend/
  app/          main, database, tables, and a module for each area:
                organizations, contacts, deals, activities, dashboard, sample data
  tests/
frontend/
  src/          a folder for each section, plus shared components, API client and theme
e2e/            Playwright tests
```

In each backend area, the web routes, the rules and the database queries are kept apart. The queries sit behind plain functions, ready for Supabase later.

### Libraries

| Need | Choice |
|---|---|
| Pages and web addresses | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core` and `@dnd-kit/sortable`) |
| Styling and components | Tailwind CSS with shadcn/ui, restyled to the brand |
| Forms and checks | React Hook Form with Zod |
| Icons, messages | Lucide, Sonner |
| Fonts | Fontsource packages, bundled with the app |
| Backend | FastAPI, Pydantic, SQLAlchemy Core, Uvicorn |

dnd-kit's stable packages accept React 19 but were last released in December 2024. Its replacement, `@dnd-kit/react`, is still below version 1. If the stable version gives trouble, the fallback is `@hello-pangea/dnd`, which is made for boards like this one.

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
- Deleting an organization or contact clears the links to it. Deleting a contact or deal deletes its activities and events. The database does both, so SQLite's foreign key checks must be turned on for every connection. They're off by default.
- Close and follow-up dates are plain dates. Times are stored in UTC and shown in local time.
- `app_meta` records that the sample data was loaded, in the same transaction as the data. That's how the app tells a new database from an emptied one.

### API

JSON under `/api`. Every response has the same shape: `{"success": true, "data": ..., "error": null}`, or on failure `{"success": false, "data": null, "error": {"message": ..., "fields": {...}}}` with the right HTTP status.

| Address | Methods |
|---|---|
| `/organizations`, `/contacts`, `/deals` | GET list, POST |
| `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | GET with linked records, PATCH, DELETE |
| `/contacts/{id}/timeline`, `/deals/{id}/timeline` | GET |
| `/pipeline` | GET cards by column, in order |
| `/deals/{id}/move` | POST `{stage, before_deal_id}` |
| `/activities` | POST |
| `/activities/{id}` | PATCH (including done), DELETE |
| `/dashboard` | GET |
| `/health` | GET |

- Lists return every record, and the browser does the searching, sorting and paging. That suits one person's data on their own computer.
- A move names the card it was dropped above, or nothing for the end of the column. This works even when older won and lost deals are hidden. The backend then renumbers the column.
- Error messages are written for the person using the app. The details go to the backend's log.

### Security

There's no sign-in, so nothing outside this computer may reach the data. The backend listens only on `127.0.0.1`, rejects requests for any other host name, accepts only JSON and doesn't allow other websites to call it. Every value is checked with Pydantic, queries go through SQLAlchemy, and what people type is always shown as plain text.

### Look

The mockups settle the layout. These points hold for all of them:

- A navigation bar at the side with the Accountable name and the five sections.
- Page background `#F0F4F5`, with white rounded panels and no outlines. No border on a single edge, no line across the top of the page, and very little gradient.
- Instrument Sans for headings and text, and JetBrains Mono for figures. Instrument Serif appears only as an occasional accent.
- Sea Green for the main button, with Midnight text.
- Money as `$12,500`, shortened to `$1.2M` only on chart axes.

| Use | Color |
|---|---|
| New, Qualified, Proposal, Negotiation | `#06D6A0`, `#FFC145`, `#F78C6B`, `#118AB2` |
| Won, Lost | `#073B4C`, `#CDD8DB` |
| Late, overdue, errors | `#EF476F` |
| Behind small white text, in blue and red | `#0F7799`, `#C43A5B` |
| Small text in green, marigold, coral, blue, red | `#037C5D`, `#8A6825`, `#A15B46`, `#0F7799`, `#C43A5B` |

The small-text shades are darkened brand colors with a contrast of at least 4.6 on both the page and the panels. Sea Green, Marigold, Coral and Sea Mist are faint against white, so charts label their values directly and don't rely on color alone.

**Chosen mockup:** C, Color blocks (`docs/mockups/c-color-blocks.html`), chosen on 23 December 2026 over A, Morning brief, and B, Control desk. It's the most striking of the three, which suits the intent's "visually stunning" dashboard, and its solid color makes the stages easy to spot. The trade-offs are stronger color for all-day use and larger cards, so the pipeline scrolls sooner than in B.

What to carry into the build:

- **Navigation:** a white, rounded bar at the side, with an icon above each label and the current section in Midnight.
- **Dashboard, top row:** solid panels in Sea Green (revenue and the line chart), Marigold (deals won and the bar chart) and Coral (open pipeline and expected revenue). Text and chart marks on them are Midnight.
- **Dashboard, second row:** white panels for the funnel as descending blocks, follow-ups and recent activity.
- **Pipeline:** a panel with the board's totals and a bar showing each open stage's share of the value, then columns with solid stage-colored headings and white cards that lead with the value.
- **Shape and type:** large rounded corners and big, bold figures.

What to improve on the mockup: overdue follow-ups also show their date, and the funnel's labels don't wrap at 1280 pixels wide. The mockup doesn't cover the tables, record pages and forms, so they follow the same style with white panels, keeping solid color for headings, stages and main buttons.

### Testing

`npm test` runs all three kinds and fails if any test fails. The aim is at least 80% coverage of the frontend and backend code.

- **Backend (pytest):** every rule in "Stages and probability", each kind of delete, the order of cards after moves, the dashboard figures checked against a small hand-worked set of deals, late and overdue at the edges of a day, and sample data loading once only.
- **Frontend (Vitest):** forms and their checks, search, sort and filter, pipeline totals, a failed move going back, and money and date formats.
- **End to end (Playwright, in Chrome):** each success criterion in `docs/intent.md` that a test can check, including a refresh and a restart, with no errors in the browser's console. These use their own ports and database, so they can run while the app is open.

Success criteria 7 and 8 also need a person: the look is compared with the chosen mockup, and someone uses the whole app in a real browser before it's called done.

## Not in the MVP

Everything the intent leaves out. This spec also leaves out automatic backups, creating a record from inside another record's form, and undoing a delete.
