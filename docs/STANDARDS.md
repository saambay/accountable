# Coding standards

How code is written in this repo. ESLint, Oxlint, Ruff, ty and TypeScript catch many mistakes by themselves, so this covers what they can't judge. If a rule here gets in the way of clear code, say so and ask before breaking it.

## Before writing

- Read the code around the change first, and follow the pattern that's already there. Look for an existing helper or component before writing a new one.
- Build only what was asked for. No options, layers or settings for needs that don't exist yet.
- Fix the cause of a problem, not the symptom. If the cause isn't clear, find it before changing anything.

## Simple code

- Boring and obvious beats clever. Code should read well to someone seeing it for the first time.
- Name things for what they mean in the business: `remembered_date`, not `date2` or `data`.
- Each function does one thing. Aim for under 50 lines, and return early to avoid deep nesting.
- Keep files focused on one subject. At about 400 lines, consider splitting; don't go past 800.
- Share code once the same rule is needed in two places. Don't merge code that only looks alike.
- Return new values instead of changing the ones passed in.
- Give fixed values a name, such as `ROWS_PER_PAGE`, when the number alone doesn't explain itself.
- Delete unused code. Don't comment it out or keep it just in case.

## Comments

- Explain why, never what. If a comment has to say what the code does, make the code clearer.
- Write comments in plain English, and update or remove them when the code changes.
- Turning off a lint rule needs a comment on the same line saying why.

## Where things go

- The backend owns the business rules. The frontend may preview a result, but the backend decides.
- In each backend area, `routes.py` handles the web request, `rules.py` decides and `queries.py` talks to the database. Don't skip a layer or mix them.
- A change that touches several records is saved in one transaction: all of it or none.
- Get the time only from `backend/app/clock.py`, so tests can set the date.
- Code for one section lives in that section's folder. Move it to `components/` or `lib/` only when a second section needs it.
- Colors come from `frontend/src/theme.css`, never written into a component.

## Types

- Python functions have types for what they take and return. So do TypeScript functions, unless the type is only a library's own long one.
- No `any`, and no assertion just to quiet the type checker. Fix the type.

## Data and errors

- Check everything that comes from outside, in the backend, even if the form has already checked it.
- Never swallow an error. Handle it, or let it reach something that will.
- Messages to the person using the app are in plain English and say what to do next. Technical details go to the log, never to the screen.
- Never put a password, key or personal data in code, tests or logs.

## Tests

- Write the test first and see it fail. A bug fix starts with a test that shows the bug.
- Test what the app does, not how the code does it. Find things on a page by role or label, as a person would.
- Name a test after the behavior it proves, such as "deleting one keeps their deals".
- Cover the edges as well as the usual case: empty, zero, the limit, midnight, and a save that fails.
- Each test sets up what it needs, and never depends on another test, the real date or real data.
- Never skip, weaken or delete a test to make it pass. Fix the code, or say that the test is wrong and why.

## Packages

- Prefer a mature library to custom code for hard problems, such as tables, charts and dragging. Don't add one for a few simple lines.
- Before using a library in a new way, read its current docs. Several here are recent major versions, so examples from memory may be wrong.
- Ask before adding a package.

## Commits

- One logical change per commit, and the app works after each one.
- Start the message with `feat:`, `fix:`, `refactor:`, `perf:`, `test:`, `docs:`, `chore:` or `ci:`, then say what changed in plain words.
- Never bypass a failing check or hook. Fix what it found.
