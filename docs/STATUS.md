# Status

## The MVP

- **Plan:** done. `docs/changes/mvp/intent.md` is agreed.
- **Design:** done. `docs/spec.md` is agreed, and the chosen look is mockup C, `docs/mockups/c-color-blocks.html`.
- **Build:** done, from `docs/changes/mvp/plan.md`, one phase at a time.
  - Phase 1, an app that starts: done. The five sections open but are empty.
  - Phase 2, records and rules: done. The backend saves organizations, contacts, deals and activities, with every stage rule, timeline and pipeline move.
  - Phase 3, sample data and dashboard figures: done. A new app starts with sample data, `npm run seed` and `npm run empty` work, and the backend works out every dashboard figure.
  - Phase 4, tables, forms and deleting: done. Organizations, contacts and deals can be added, found, sorted, filtered, edited and deleted in the browser.
  - Phase 5, record pages and follow-ups: done. Every organization, contact and deal has its own page. Notes, calls and emails can be logged on contacts and deals, with follow-ups that can be marked done, and stage and status changes show in the timelines by themselves.
  - Phase 6, pipeline: done. Deals can be dragged between and within the six columns, by mouse or keyboard, and the totals change at once. A move that can't be saved goes back and says so. Each column has an Add button.
  - Phase 7, dashboard: done. It shows revenue and deals won for the last 12 months, the open pipeline, the sales funnel, follow-ups and recent activity, and keeps up with every change. Follow-ups can be marked done there, with Undo.
  - Phase 8, finish: done. With 5,000 of each record, every section opens within 2 seconds and dragging a card stays smooth. Every screen was used with only the keyboard, and the instructions here were followed from a fresh copy of the project.
- **Test, Deploy, Maintain:** not started.

## Dark mode

- **Plan:** done. `docs/changes/dark-mode/intent.md` is agreed.
- **Design:** done. `docs/spec.md` describes the product with dark mode, and `docs/changes/dark-mode/plan.md` says how to build it.
- **Build:** done, one phase at a time.
  - Phase 1, prepare the colors: done. Each use of a color has its own token, and the page loads its styles before the app.
  - Phase 2, the toggle and the dark colors: done. The toggle is at the bottom of the navigation bar on every page, and the choice is remembered with no flash of light.
  - Phase 3, every screen in dark mode: done. Tests check the contrast of all the text on every section, record page, form, list, dialog and message, and of the main buttons under the pointer, in both modes. Chrome's own pop-ups, the calendar of a date box and the choices of a drop-down list, were looked at open.
  - Phase 4, finish: done. Light mode was compared with pictures from before the change, and screenshots of the dashboard and pipeline in both modes are in `docs/changes/dark-mode/`.
- **Test:** done. `npm run check` passes, and the screenshots were taken again from the finished build.
- **Deploy:** started. The review's Important findings are fixed and `docs/IMPROVE.md` has been followed. Two nits are left: the `marigold-text` and `coral-text` tokens that nothing uses, and the build being one commit. It isn't merged yet.
- **Maintain:** not started.

## The harness

- **Docs:** done. `docs/spec.md` describes the whole product as it stands, and each change has its own folder in `docs/changes/`.
- **Coding standards:** done. They're in `docs/STANDARDS.md`, and reviews check changes against them.
- **Checks:** done. `npm run check` checks the layout, code, types and secrets, and runs all the tests.
- **Hooks:** done. Every commit is formatted and checked first, Claude Code runs the quick check when it finishes a turn, and it can't change `.env`. `docs/TECH_STACK.md` says how they're set up.
- **Checks on GitHub:** done. Every push runs `npm run check` on GitHub, set up in `.github/workflows/ci.yml`.
- **Improvement step:** done. At Deploy, before each merge, `docs/IMPROVE.md` turns repeated mistakes into rules or checks.

## Install what it needs

You need Google Chrome and these two programs. You only do this once.

1. **Node.js 24 or later.** Download the LTS version from [nodejs.org](https://nodejs.org) and run the installer.
2. **uv 0.8 or later.** Follow the steps for your computer at [docs.astral.sh/uv](https://docs.astral.sh/uv/getting-started/installation/).

Only to check or commit the code, you also need **gitleaks 8.19 or later**. On a Mac, run `brew install gitleaks`. On Windows, run `winget install -e --id Gitleaks.Gitleaks`.

Then close the terminal and open a new one, so that it finds them.

## Run the app

In a terminal, in this project's folder:

```
npm run dev
```

The first time, this installs everything else, which needs the internet. After that it works without it. When it says Accountable is running, open http://localhost:5173 in Chrome.

To stop it, press Ctrl+C in the terminal.

If another project already uses port 5173 or 8000, run Accountable on two others, and open it at the first one's address, here http://localhost:5174. On a Mac or Linux:

```
ACCOUNTABLE_WEB_PORT=5174 ACCOUNTABLE_API_PORT=8001 npm run dev
```

Your records are the same on any port, but Chrome remembers the choice of light or dark mode for each one separately.

If it won't start and the message doesn't help, delete the `node_modules` and `.venv` folders in this project's folder, connect to the internet and run `npm run dev` again. Both hold only installed programs, never your data.

## Start with your own records, or start again

Accountable starts with made-up sample data, so there's something to look at. Two commands replace **everything** in it, including anything you've entered. Both ask you to type "yes" first.

- To clear everything and start on your own records:

  ```
  npm run empty
  ```

- To delete everything and go back to the sample data:

  ```
  npm run seed
  ```

They work whether or not the app is running. If it's open, refresh the browser afterwards. An app you emptied stays empty until you add something.

## Run the tests

```
npm test
```

This runs the backend, frontend and end-to-end tests. It fails if the backend or frontend tests cover less than 80% of their code. You can leave the app open while they run.

The tests make a temporary database, and refuse to start if `ACCOUNTABLE_DB` names any other file, so they never touch your data.

## Check everything

```
npm run check
```

This checks the code's layout, likely mistakes, types and leaked secrets, then runs all the tests. It runs every step even if one fails, and lists the ones that failed at the end.

- `npm run check:quick` does the same without the end-to-end tests, which take the longest.
- `npm run format` fixes the layout.

Every commit also formats the files in it, then runs these checks without the tests. If one fails, nothing is committed: fix what it shows, add the files again and commit again.

## Where the data is

Everything is in one file, `backend/data/accountable.db`, which the app creates the first time it starts. Git ignores it.

To back it up, stop the app, then copy that file somewhere safe. To go back to a copy, stop the app and put the copy in its place, with the same name.

## Not checked yet

- Windows. So far it has only been run on a Mac, and on Linux by the checks on GitHub.
- A real screen reader. The names and messages it needs are there, but nobody has listened to them.

## Before changing the tables in the database

The app creates its tables but can't alter them once they hold real data. The first change to one needs a migration.
