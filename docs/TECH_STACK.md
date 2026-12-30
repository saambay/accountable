This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests, and fails if anything fails
- `npm run check` checks the code and runs all the tests, and fails if anything fails
- `npm run check:quick` does the same without the end-to-end tests
- `npm run format` fixes the code's layout
- `npm run seed` resets the database to the sample data
- `npm run empty` clears the database, to start with real data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

The code checks look for likely mistakes that tests can miss:

- Prettier for the layout of the TypeScript, JavaScript and CSS, set up in `.prettierrc.json`.
- ESLint for TypeScript, React Hooks and accessibility, set up in `eslint.config.js` with the recommended rules. Its TypeScript rules don't support TypeScript 7 yet, so the repo root has TypeScript 6 only for them. When they do, remove `typescript` from the root `package.json`, and point `scripts/lib/steps.mjs` at the one TypeScript left.
- Oxlint, set up in `.oxlintrc.json`, for likely mistakes that those rules don't cover, such as in the tests.
- `tsc` for the frontend's types, using the TypeScript 7 in `frontend/`. It also checks the scripts and the end-to-end tests.
- Ruff for Python, set up in `pyproject.toml`. It also checks the code's layout.
- ty for Python's types, set up in `pyproject.toml`. Its warnings fail the check too.
- gitleaks for passwords and keys, in every commit and in the files here. A `.env` is allowed in the files, but not in a commit.

ESLint and Ruff also refuse a function with a cyclomatic complexity over 15.

Three hooks run by themselves:

- Before every commit, lefthook formats the staged files, then checks the code, the types and the staged changes for secrets. It leaves out the tests, so that it stays quick. It's set up in `lefthook.yml`, and installing the packages installs it.
- When Claude Code finishes a turn, it runs `npm run check:quick`. A failure sends it back once to fix it.
- Claude Code can't change `.env`, or run a shell command that names it.

Claude Code's two are set up in `.claude/settings.json`, with their scripts in `scripts/hooks/`.

GitHub Actions checks every push to any branch, set up in `.github/workflows/ci.yml`. It scans the commits for secrets first, then runs `npm run check` on Linux. If that fails, the run's page has the Playwright report to download, unless it failed before the end-to-end tests.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.
