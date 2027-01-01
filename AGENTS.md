# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. What the product does today and how it's designed
- `docs/changes/<branch name>/`: a folder for each change, with its `intent.md` (why) and `plan.md` (how). Read only the current branch's folder, if it has one. The others are history
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how to write code here. Read it before changing any code
- `docs/REVIEW.md`: the policy every change is reviewed against before it merges
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`

## Keep the repo healthy

- Do this proactively, as part of every piece of work: remove unused packages, dead code and stray generated files, and keep packages and docs up to date. Put cleanups and updates in their own commits.
- Verify every single change, however small, before calling it done: run `npm run check`, and look at anything visible in a real browser. Say what you checked and what you didn't.
- Before calling a phase done or ticking a box in `plan.md`, go through each step it lists, including the checks by eye and the separate commits. If one wasn't done, say so there and leave it open.
- A busy port 5173 or 8000 doesn't mean that Accountable is running, since other projects use them too. Check which project it is before sending anyone there. To run beside one, set `ACCOUNTABLE_WEB_PORT` and `ACCOUNTABLE_API_PORT`.
- `npm run check` runs the layout, code, type and secret checks and every test. While you work, `npm run check:quick` does the same without the end-to-end tests, and `npm run format` fixes the layout. Fix what they find, and never weaken a rule to pass: if one doesn't suit the project, ask.
- Ask first before deleting data or files someone made, or moving to a new major version of a package.
