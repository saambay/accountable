# Plan: the Accountable MVP

How to build what `docs/spec.md` describes, for the reasons in `intent.md`, beside this file. Read both first: this plan points to the spec's rules and doesn't repeat them. The technology is in `docs/TECH_STACK.md`, and the look follows `docs/BRAND.md` and mockup C, `docs/mockups/c-color-blocks.html`.

## Files that change

Apart from `docs/STATUS.md`, every file is new. `README.md`, `course/`, `community_contributions/` and `docs/mockups/` stay as they are. `.gitignore` already covers the database, `node_modules`, `.venv` and test output.

### Repo root and commands

| File | What it's for |
|---|---|
| `package.json`, `package-lock.json` | the `dev`, `seed`, `empty` and `test` commands, and the `frontend` workspace |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12, backend packages and pytest settings |
| `scripts/dev.mjs` | checks, installs, then starts the backend and frontend, and stops both together |
| `scripts/seed.mjs`, `scripts/empty.mjs` | ask for "yes", then call the backend's sample data module |
| `scripts/test.mjs` | runs type checking, pytest, Vitest and Playwright. Runs them all even if one fails, and fails if any did |
| `scripts/lib/` | shared by the four: version checks, installing, port checks, starting and stopping programs, the typed "yes" |
| `playwright.config.ts` | end-to-end settings: installed Chrome, one worker, its own ports and database |

Three environment variables let tests run beside the real app: `ACCOUNTABLE_DB` (from the spec), `ACCOUNTABLE_API_PORT` (8000) and `ACCOUNTABLE_WEB_PORT` (5173).

### Backend: `backend/app/`

| File | What it's for |
|---|---|
| `main.py` | the app, its routes, host and JSON checks, and first-run setup |
| `database.py` | connections, foreign keys on, transactions, creating the tables |
| `tables.py` | the six tables and their constraints |
| `clock.py` | `today()` and `now()`. Nothing else reads the clock, so tests can set the date |
| `responses.py` | the response envelope, and errors turned into plain English |
| `stages.py` | stage names, order, usual probabilities, and `expected_revenue()` |
| `organizations/`, `contacts/`, `deals/`, `activities/`, `dashboard/` | each has `routes.py`, `rules.py`, `queries.py` and `schemas.py` where it needs them |
| `sample_data/` | the made-up records, `load_sample_data()`, `clear_all()`, and the command that `seed` and `empty` call |

`deals/` also owns the pipeline and moving cards. `activities/` also owns events and timelines. Tests are in `backend/tests/`, one file per area.

### Frontend: `frontend/`

| Files | What they're for |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `components.json` | setup |
| `src/theme.css` | brand colors, fonts, and the darker small-text shades as Tailwind tokens |
| `src/app/` | routes, navigation bar, error and not-found pages |
| `src/api/` | the API client, types and TanStack Query hooks |
| `src/lib/` | money, date and website formats, and `expectedRevenue()` |
| `src/components/ui/` | shadcn/ui components, restyled |
| `src/components/` | shared parts: data table, form dialog, delete dialog, timeline, activity form, record picker, badges, loading, empty and error states |
| `src/dashboard/`, `src/organizations/`, `src/contacts/`, `src/deals/`, `src/pipeline/` | each section's pages, forms and charts |

Vitest tests sit beside the code they test, as `*.test.ts(x)`.

### End to end and docs

| File | What it's for |
|---|---|
| `e2e/fixtures.ts` | resets the data before each file, and fails a test on any unexpected console error |
| `e2e/*.spec.ts` | the tests listed under Proof |
| `docs/STATUS.md` | how to install Node.js and uv, run, reset, empty and back up the app, and what's done |

## Order of work

Eight phases. Each leaves a working app and is a commit point, on the `mvp` branch. In each one: write the tests first and see them fail, build until they pass, run `npm test`, then update `docs/STATUS.md`. Write each end-to-end test in the phase that builds what it covers. From phase 4 on, also look at each new screen in a real browser at 1280 and 1440 pixels wide.

### Phase 1: An app that starts

1. Set up the root files, the backend with `/api/health`, and the frontend with an empty page for each of the five sections.
2. Write `dev.mjs`: check the Node.js and uv versions and the ports, install only when a lock file has changed, start both programs, and stop both on Ctrl+C.
3. Add the theme, the bundled fonts and the navigation bar from mockup C.
4. Write `test.mjs`, with one real test of each kind.
5. Check the newest libraries work together (see Risks), and record the versions in the lock files.

**Done when:** a fresh clone starts with `npm run dev`, all five sections open, it starts again with the network off, and `npm test` passes.

### Phase 2: Records and rules

1. Create the tables, constraints and transactions.
2. Build the API for organizations, contacts and deals, including linked records and the counts that the delete messages need.
3. Build stage changes as one function, `change_stage()`, used by adding, editing and moving. This is the heart of the app, so test every row of the spec's rules.
4. Build activities, events and timelines.
5. Build `/pipeline` and `/deals/{id}/move`.
6. Add the security checks: host name, JSON only, no other websites.

**Done when:** every backend test under Proof passes, apart from the dashboard and sample data.

### Phase 3: Sample data and dashboard figures

1. Write the sample data, with all dates worked out from today. Create each deal's history as events, consistent with its stage and dates.
2. Load it when the database is first created, in one transaction with its `app_meta` entry.
3. Write `seed` and `empty`, including the typed "yes".
4. Build `/dashboard` and check it against the hand-worked deals under Proof.

**Done when:** `seed` and `empty` work with the app running and stopped, and an emptied app stays empty after a restart.

### Phase 4: Tables, forms and deleting

1. Build the shared table: search, sort, filter, pages, and all of it kept in the web address.
2. Build the shared form dialog, record picker and delete dialog.
3. Build Organizations first, all the way through. Then Contacts and Deals on the same parts.
4. Add the stage preview to the deal form: a new stage shows its likely probability and date.
5. Add the loading, empty and error states.

**Done when:** all three kinds of record can be added, found, sorted, filtered, edited and deleted in the browser.

### Phase 5: Record pages and follow-ups

1. Build the three record pages, with their linked records and the Add buttons that fill in the organization.
2. Build the timeline, and the form to log, edit and delete an activity.
3. Add the done box, which can be unticked.

**Done when:** a stage change made in the form shows in the deal's timeline and in its main contact's.

### Phase 6: Pipeline

1. Build the board with dnd-kit, and test it with a full column, an empty column and 1,000 cards before styling it. If it gives trouble, change to `@hello-pangea/dnd` here.
2. Add dragging by mouse and keyboard, with the card and totals changing at once, and going back if the save fails.
3. Add the totals panel, the stage share bar, Add on each column, and the 90-day Won and Lost columns.

**Done when:** a card dropped anywhere stays there after a refresh, and the totals match the backend's.

### Phase 7: Dashboard

1. Build the top row: revenue with the line chart, deals won with the bar chart, open pipeline and expected revenue.
2. Build the second row: funnel, follow-ups with Undo, and recent activity.
3. Refresh the figures after any change that affects them.
4. Compare it side by side with the mockup and fix the differences. Include the two improvements the spec asks for: dates on overdue follow-ups, and funnel labels that don't wrap at 1280 pixels.

**Done when:** all the figures match the data, and the dashboard holds up beside the mockup.

### Phase 8: Finish

1. Load 5,000 of each record into a temporary database and fix anything slow.
2. Go through every screen with only the keyboard.
3. Fill any gaps in coverage, up to at least 80% on each side.
4. Finish `docs/STATUS.md`, and follow its instructions from a fresh clone.
5. Do the by-hand checks under Proof.

**Done when:** everything under Proof is ticked.

## Risks

### What could go wrong

| Risk | What we'll do |
|---|---|
| **Very new library versions.** React Router 8, TanStack Table 9 and TypeScript 7 are all recent major versions, so examples from memory may be wrong. TanStack Table 9 came out in August 2026. | Read the current docs before using each one. If one blocks us in phase 1, use its previous major version and note it in the spec. |
| **Drag and drop.** dnd-kit's stable version was last released in December 2024. | Prove it first in phase 6. Only `src/pipeline/` uses it, so changing is contained. |
| **5,000 deals on the board.** Drawing thousands of draggable cards could be slow. | Measure 1,000 in phase 6 and 5,000 in phase 8. It was slow at 5,000, so each column now shows 50 cards at a time. |
| **Two quick drags.** The second could be saved before the first, or an old reply could undo a newer move on screen. | Save moves one at a time, and ignore older replies. The backend locks the database at the start of each change. |
| **Different rounding.** Python rounds halves to the nearest even number and JavaScript rounds them up, so the board and dashboard could differ by $1. | Add up value × probability in whole numbers, then round halves up, on both sides. Test both with the same cases. |
| **Backups that miss data.** SQLite's faster "WAL" mode can leave recent changes in a second file, so copying one file might not be a full backup. | Don't use WAL mode. |
| **Sample data on awkward days.** On the 1st of a month, this month's won deal can only close today. | Test loading on the 1st, the 31st, 29 February and New Year's Day. |
| **Dates near midnight.** Times are stored in UTC, but "today" is local. | All backend dates come from `clock.py`. Test both sides of midnight in a time zone other than UTC. |
| **Windows and Linux.** This plan was written on a Mac, and the build will probably run on one. Windows starts and stops programs differently, and a lock file made on a Mac can leave out other systems' packages. | Write the scripts with Node.js alone and no shell commands, and check the lock file lists Windows and Linux packages. **This stays unproven until someone runs it on both.** |
| **False console errors.** Chrome logs every failed request, so reloading a record that was just deleted would break the "no errors" rule. | After a delete, forget the record before leaving its page. Tests that cause a failure on purpose allow only that error. |
| **Tests touching real data.** | The tests refuse to start if `ACCOUNTABLE_DB` isn't set to a temporary file. |
| **Changing the tables later.** The app creates tables but can't alter them once they hold real data. | Fine for the MVP. The first change to a table after that needs a migration, and `docs/STATUS.md` will say so. |

### Gaps in the spec, and what we'll do

These are small choices the spec leaves open. Say so if you want any of them different.

1. **A deal that was never in an open stage and is now Lost** counts in the funnel at New only.
2. **"Last 90 days"** includes the day exactly 90 days ago.
3. **Changing the main contact on a deal that's already won** doesn't make the new contact a customer. Only moving to Won does.
4. **Limits:** names up to 200 characters, notes and descriptions up to 10,000, and a deal's value up to $999,999,999,999. Without a limit, a huge number would crash the save.
5. **Record numbers are never reused,** so an old browser tab can't change the wrong record after a reset.
6. **Edits send only the fields that were changed,** so the backend's stage rules apply unless the person chose something else.
7. **Date boxes** are Chrome's own, which work with the keyboard and need no extra library.

## Proof

`npm test` runs everything here except the by-hand checks.

### Backend unit tests (pytest)

**Stages: `test_stages.py`**
- Each of the six stages sets its usual probability
- Open to Won and open to Lost: remembers the expected date, and the close date becomes today
- Won to Lost and back: the close date becomes today, and the remembered date is kept
- Won or Lost to open: the remembered date comes back, or 30 days from today if there's none
- To Won: the main contact becomes a customer, with an entry in their timeline. No entry if they already were, and no error with no contact
- Out of Won: the contact stays a customer
- Adding straight into Won or Lost follows the same rules
- A probability or date chosen in the same edit is kept. Changing the probability on Won or Lost, or a future close date there, is refused
- Saving with the same stage keeps a hand-set probability and adds no entry
- If any part fails, nothing is saved

**Records: `test_organizations.py`, `test_contacts.py`, `test_deals.py`**
- Add, read, edit and list, with linked records
- Required fields, `acme.com` becoming `https://acme.com`, and `javascript:` addresses refused
- Bad emails refused, and `example.com` ones accepted
- Links can be cleared, and a link to a missing record is refused
- Value of 0 accepted. Negative, fractional and over-the-limit values refused
- Late: an open deal closing yesterday is late, one closing today isn't, and won and lost deals never are

**Deleting: `test_deleting.py`**
- Organization: its contacts and deals are kept, with no organization
- Contact: their deals, those deals' timelines and won revenue are kept. Their own activities and status changes go
- Deal: its activities and stage changes go. Its organization and contact stay
- The counts for the delete messages are right

**Moving cards: `test_pipeline.py`**
- To the top, middle and end of another column, into an empty column, and up and down in the same column
- The order is right when older won deals are hidden
- A move within a column adds no timeline entry and keeps the probability
- A new deal, or one whose stage was edited, goes to the top
- Dropping above a card that's no longer in that column gives a clear error and changes nothing
- Won and Lost include deals closed 90 days ago, and leave out 91

**Activities: `test_activities.py`**
- Belongs to exactly one contact or deal, checked by the API and the database
- Can't be in the future
- Timelines are newest first, and a contact's includes their deals' entries. Changing the main contact moves them
- Follow-ups yesterday, today and tomorrow are Overdue, Today and Upcoming, including just before and after midnight
- Done and not done again. A follow-up stays after its deal is won or lost
- Entries the app adds can't be edited or deleted

**Dashboard: `test_dashboard.py`**, with today set to 15 June 2026:

| Deal | Value | Stage now | Probability | Close date | History |
|---|---|---|---|---|---|
| A | $10,000 | New | 10% | 1 Jul 2026 | added at New |
| B | $20,000 | Proposal | 60%, by hand | 14 Jun 2026, late | through each stage |
| C | $30,001 | Negotiation | 75% | 1 Aug 2026 | through each stage |
| D | $40,000 | Won | 100% | 1 Jun 2026 | through each stage |
| E | $50,000 | Won | 100% | 1 Jul 2025 | through each stage |
| F | $60,000 | Won | 100% | 30 Jun 2025 | through each stage |
| G | $70,000 | Lost | 0% | 1 May 2026 | New, Qualified, Lost |
| H | $5,000 | Lost | 0% | 1 May 2026 | added at Lost |
| I | $8,000 | Qualified | 25% | 1 Jul 2026 | New, Won by mistake, Qualified |

- Revenue won this month is $40,000, from 1 deal
- Open pipeline is $68,001, and expected revenue is $37,501
- The 12 months run from July 2025 ($50,000) to June 2026 ($40,000), with zeros between. F is too old to show
- Funnel: New $293,001, Qualified $278,001 (95%), Proposal $200,001 (72%), Negotiation $180,001 (90%), Won $150,000 (83%)
- Separately, a $1 deal at 50% rounds to $1
- With no data, every figure is zero and nothing divides by zero
- Recent activity is the latest 6

**Sample data and safety: `test_sample_data.py`, `test_api.py`**
- The counts and mix the spec asks for, on each awkward day listed under Risks
- Every deal's history leads to its current stage, and nothing has happened in the future
- Loads once only, and stays empty after `empty`. A failed load leaves nothing behind
- Every response and error has the agreed shape, with no technical details in messages
- Other host names and anything but JSON are refused

### Frontend unit tests (Vitest)

- **Formats:** money, chart axis money, dates, and dates not shifting by a day in time zones behind UTC
- **Expected revenue:** the same cases as the backend, including the $1 one
- **Tables:** search on what's shown (such as `$12,500`), ignoring case. Sort up and down, stages in their natural order, empty values last. Filter, pages, and a page number that no longer exists
- **Web address:** search, sort, filter and page are written to it and read back
- **Forms:** required fields, website and email checks, backend errors shown by their field, and closing with unsaved changes asks first
- **Deal form:** choosing a contact fills in an empty organization only. A new stage previews its probability and date. Only changed fields are sent
- **Delete message:** the right words for none, one and several linked records, and for won revenue
- **Pipeline:** totals change as soon as a card moves. A failed move puts the card and totals back and shows a message. Two quick moves are both kept
- **Follow-ups:** marking done removes it, Undo brings it back, and the button shows the rest after 8
- **States:** loading, empty, and error with Try again

### End-to-end tests (Playwright, in Chrome)

They start the app with `scripts/dev.mjs`. Every test also checks that there are no unexpected errors in the browser's console.

| File | What it proves | Success criterion |
|---|---|---|
| `start.spec.ts` | The app opens on the dashboard, and every section has sample data. The fonts load and nothing is fetched from the internet | 1 |
| `organizations.spec.ts` | Add, search, sort, edit, delete, and refresh. Deleting shows the real numbers and keeps the contacts and deals | 2, 3 |
| `contacts.spec.ts` | The same, plus the status filter, the Back button, and the linked records | 2, 3 |
| `deals.spec.ts` | The same, plus the stage filter, the Late badge, and the message for a won deal | 2, 3, 4 |
| `pipeline.spec.ts` | Drag to another column, and higher and lower in the same one. The stage, probability and totals change, the deals list agrees, and it all survives a refresh. Late cards stand out. Add in a column. Move by keyboard. A failed save puts the card back | 4 |
| `timeline.spec.ts` | Log, edit and delete an activity. Newest first. A stage change shows on the deal and its main contact | 5 |
| `dashboard.spec.ts` | Winning a deal changes the figures and makes its contact a customer. A new follow-up appears, is marked done, and Undo brings it back | 5, 6 |
| `restart.spec.ts` | Changes are still there after the app is stopped and started | 2 |
| `commands.spec.ts` | `seed` and `empty` with "yes", with `--yes`, and with nobody to answer. Every empty screen says what to add first. Clear messages for an old Node.js, missing uv and a port in use | 1, 2 |
| `tables.spec.ts` | No sideways page scroll at 1280 pixels. Every form works by keyboard. An empty app says what to add first | 2, 7 |
| `keyboard.spec.ts` | The tables, deleting and the timeline work with the keyboard alone, with a visible focus | 2, 5 |
| `quality.spec.ts` | With 5,000 of each record, every section is usable within 2 seconds, and so is dragging a card | 7 |

### Checked by hand

Passing tests isn't enough (success criteria 7 and 8). Before calling it done:

- [x] Follow `docs/STATUS.md` from a fresh clone, as someone non-technical would
- [x] Start the app and use it with the network off
- [x] Compare the dashboard and pipeline with mockup C, side by side, at 1280 and 1440 pixels
- [x] Look at every other screen, form and message against `docs/BRAND.md`
- [x] Work through a salesperson's day in a real browser: add an organization, a contact and a deal, log a call with a follow-up, drag the deal to Won, and see it on the dashboard
- [x] Do every other action in the intent at least once, with the browser's console open and free of errors
- [x] Do the main actions using only the keyboard
- [x] Run it on Windows and on Linux, or record in `docs/STATUS.md` that this hasn't been done (recorded: it hasn't)
