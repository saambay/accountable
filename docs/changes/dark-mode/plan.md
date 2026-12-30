# Plan: dark mode

How to build the dark mode that `docs/spec.md` describes, for the reasons in `intent.md`, beside this file. Read both first: this plan points to the spec's rules and doesn't repeat them all.

**The approach:** the `<html>` element gets the class `dark`, and `theme.css` gives its color tokens other values under that class. Most components then follow by themselves. The exceptions are the places where one token does two jobs today, such as Midnight being both the text color and the Won color. Those get tokens of their own first, with light mode unchanged, and dark mode comes after.

No new packages, no backend changes and no database changes.

## Files that change

### New

| File | What it's for |
|---|---|
| `frontend/src/app/ModeToggle.tsx` | the button: switches the class on `<html>`, saves the choice, and shows a moon with "Dark mode" or a sun with "Light mode" |
| `frontend/src/app/ModeToggle.test.tsx` | its unit tests |
| `frontend/src/theme.test.ts` | checks the colors in `theme.css` against the spec's table and contrast rules |
| `e2e/dark-mode.spec.ts` | the end-to-end tests listed under Proof |
| `e2e/contrast.ts` | finds any text on the page with a contrast below 4.5 |
| `docs/changes/dark-mode/*.png` | `dashboard-light`, `dashboard-dark`, `pipeline-light` and `pipeline-dark` |

### The theme and how it loads

| File | Change |
|---|---|
| `frontend/src/theme.css` | the new tokens below, one `.dark` block with the other values and `color-scheme: dark`, and a corrected comment on the `dark` variant, which says "Light mode only" |
| `frontend/index.html` | a short script in the head that adds the class `dark` if that was the saved choice, and a link to `/src/theme.css` |
| `frontend/src/main.tsx` | no longer imports `theme.css`, since `index.html` links to it |

### Tokens

These existing tokens get another value in dark mode: `background`, `foreground`, `card`, `popover` (the page background), `accent` (Midnight), `muted-foreground` and `border` (Midnight). The other shadcn/ui names point to these, so they follow. The brand colors themselves, `white`, `destructive`, `input` and `ring` never change.

| New token | Light mode | Dark mode | Used for |
|---|---|---|---|
| `chosen`, `chosen-foreground` | Midnight, white | Sea Mist, Midnight | current section, chosen filter, messages |
| `won`, `won-foreground` | Midnight, white | Sea Mist, Midnight | Won |
| `lost`, `lost-foreground` | Sea Mist, Midnight | Midnight, Sea Mist | Lost |
| `hover` | Sea Mist | Midnight | plain buttons under the pointer |
| `overlay` | Midnight at 45% | Midnight at 80% | the tint behind a dialog |
| `card-lifted` | white | Midnight | a card being dragged |
| `faint-line` | Midnight at 16% | the same | chart lines, now written into `chartParts.tsx` |
| `sea-green-text`, `marigold-text`, `coral-text`, `cerulean-text`, `raspberry-text` | today's `-dark` shades | the spec's lighter shades | small text in those colors |

`cerulean-dark` and `raspberry-dark` stay, only for backgrounds behind white text. `sea-green-dark`, `marigold-dark` and `coral-dark` go, replaced by the `-text` tokens.

### Components, only their color classes

| File, in `frontend/src/` | Change |
|---|---|
| `app/Navigation.tsx` | `chosen` for the current section. Also adds the toggle, below the `Sections` navigation and outside it |
| `app/Layout.tsx`, `components/TableToolbar.tsx` | `chosen` for messages and the chosen filter |
| `components/stageColors.ts` | `won` and `lost`, and Midnight text on New, Qualified and Proposal |
| `components/badges.tsx`, `activities/Entry.tsx`, `dashboard/KeyFigures.tsx`, `dashboard/FollowUps.tsx` | Midnight text, icons and ticks on Sea Green, Marigold and Coral |
| `dashboard/chartParts.tsx` | `faint-line`. The charts' Midnight and the readout stay as they are, because their panels do |
| `components/ui/window.ts` | `overlay`, and dialogs use `card` instead of `popover` |
| `components/ui/command.tsx` | `accent` for the highlighted choice |
| `components/ui/button.tsx` | `hover` |
| `components/OutsideLink.tsx`, `components/RecordLink.tsx`, `components/RecordPage.tsx`, `app/NotFoundPage.tsx`, `dashboard/FollowUps.tsx`, `pipeline/StageColumn.tsx` | `cerulean-text` for links |
| `components/Field.tsx` | `raspberry-text` for errors and the required mark |
| `activities/FollowUp.tsx` | `sea-green-text` for the done box |
| `pipeline/DealCard.tsx` | `card-lifted` while it's dragged |

### Docs

`docs/STATUS.md` after each phase, and `docs/spec.md` for the gaps listed under Risks.

## Order of work

Four phases on the `dark-mode` branch. Each leaves a working app and ends in a commit. In each one, write the tests first and see them fail, build until they pass, run `npm run check`, and look at the result in Chrome.

### Phase 1: Prepare the colors, with nothing to see

1. Before changing anything, take light mode pictures of every section, a record page, a form with errors, an open list, a delete dialog and a message. Use sample data in a temporary database, and keep the pictures outside the repo.
2. Write `e2e/contrast.ts`, and a test that runs it on those screens in light mode. If it finds a problem that's already there, report it and don't change light mode.
3. Add the new tokens with their light values only, and move the components to them.
4. Give everything on Sea Green, Marigold and Coral its Midnight text explicitly.
5. Link `theme.css` from `index.html` instead of importing it.
6. Take the pictures again, on the same day with the same database, and compare them pixel by pixel.

**Done when:** the two sets of pictures are identical and `npm run check` passes.

Commits: `refactor: give each use of a color its own token`, then `refactor: load the theme before the app`.

### Phase 2: The toggle and the dark colors

1. Write `theme.test.ts` and `ModeToggle.test.tsx`, and the end-to-end tests for switching, remembering and no flash.
2. Add the `.dark` block to `theme.css`.
3. Build `ModeToggle`. It reads the current mode from the class on `<html>`, so there's one source of truth. It saves `light` or `dark` in the browser's storage as `accountable-mode`. A plain `mode` could clash with another project, since many use port 5173 too.
4. Add the script to the head of `index.html`. Anything but a saved `dark` means light.
5. Put the toggle at the bottom of the navigation bar, and let the bar scroll when the window is too short for it.

**Done when:** the toggle works on every page by mouse and keyboard, and a reload in dark mode never shows light.

Commit: `feat: add dark mode with a toggle in the navigation bar`.

### Phase 3: Every screen in dark mode

1. Run the contrast test on every screen in dark mode too, and add the tests for the solid panels, Won and Lost, dialogs and lists.
2. Go through each section, form, dialog, list, message, chart readout, and loading, empty and error state in Chrome, at 1280 and 1440 pixels wide. Fix what looks wrong in the tokens, never with a dark style in a component.
3. Drag a card over other cards, and look at Chrome's own parts: the date box and its calendar, drop-down lists, checkboxes and scroll bars.

**Done when:** the contrast test passes on every screen in both modes, and nothing on any screen is hard to make out.

Commit: `fix:` or `test:`, one for each separate thing found.

### Phase 4: Finish

1. Compare light mode with the phase 1 pictures once more, leaving out the toggle. If the day has changed, take the first set again from the commit before phase 1.
2. Save the four screenshots at 1280 pixels wide, from sample data in a temporary database, never from the real one.
3. Update `docs/spec.md` and `docs/STATUS.md`, and remove anything left unused.
4. Run `npm run check` and do the by-hand checks under Proof.

**Done when:** everything under Proof is ticked.

Commit: `docs: record dark mode as built, with screenshots`.

## Risks

### What could go wrong

| Risk | What we'll do |
|---|---|
| **Unreadable text on solid colors.** Most badges, the dashboard panels and the timeline icons take their text color from the page. In dark mode that becomes Sea Mist, with a contrast of only 1.1 to 1.6 on Marigold, Sea Green and Coral. | Phase 1 sets Midnight on each one, and the contrast test looks at all the text on every screen. |
| **One token with two jobs.** Dialogs and lists share `popover`, but in dark mode dialogs are black and lists aren't. The blue and red shades are used both as text, which changes, and behind white text, which doesn't. | Split them in phase 1, while any mistake would still show as a difference in light mode. |
| **A flash of light.** The app's JavaScript loads the styles today, so the page is white until it runs. | The script in the head sets the class and the linked stylesheet holds back the first paint. Vite does serve `theme.css` this way: checked with the version installed. A test holds back the app's JavaScript and checks that the page is already dark. |
| **Light mode changes by accident.** | Compare the pictures in phases 1 and 4. They aren't kept as an automatic test, because the sample data moves with the date and Linux draws text differently. |
| **The toggle doesn't fit a short window.** The five sections end 494 pixels down, so with the toggle the bar needs a window about 620 pixels high. | The bar scrolls when it's shorter than that. A test covers it. |
| **A mistyped token.** CSS ignores it without an error. | `theme.test.ts` fails if the `.dark` block names a token that the theme doesn't have. |
| **The storage name is in two files,** `index.html` and `ModeToggle.tsx`, because the script has to run before the app loads. | The reload test fails if they differ. |
| **The contrast check is our own code.** The usual tool, `@axe-core/playwright`, would be a new package. | Panels here are flat colors, so a short helper is enough. If it grows past about 50 lines, stop and ask about the package. |

### Gaps in the spec, and what we'll do

These are small choices the spec leaves open. Say so if you want any of them different. Phase 4 adds them to the spec.

1. **A card being dragged** turns Midnight in dark mode. A shadow is all that lifts it off the others today, and shadows don't show on black.
2. **The "A" logo** stays Sea Green on Midnight in both modes, and so does the browser tab's icon.
3. **The tint behind a dialog** is Midnight at 80%. At today's 45%, the edge of a black dialog over a black panel has a contrast of only 1.18. At 80% it's 1.48, still soft, so judge it by eye in phase 3.
4. **Accountable open in two tabs:** the other tab changes when it's refreshed.
5. **If Chrome is set to block storage,** the app opens in light mode and the toggle works until the page is refreshed.
6. **The focus outline** stays Cerulean. On a Sea Mist message its contrast is 2.72, against 3.05 on today's Midnight one. That affects only the Undo button, so look at it in phase 3.

## Proof

`npm run check` runs everything here except the by-hand checks. The backend doesn't change, so its tests stay as they are.

### Unit tests (Vitest)

**The toggle: `ModeToggle.test.tsx`**
- In light mode it offers "Dark mode", and in dark mode "Light mode"
- Clicking it switches the page to dark and saves `dark`. Clicking again switches back and saves `light`
- When the page opens already dark, it offers "Light mode"
- It's there on a page that doesn't exist, and isn't inside the `Sections` navigation

**The colors: `theme.test.ts`**
- Both modes have the values in the spec's table
- In dark mode, text, quieter text and the five small-text colors have a contrast of at least 4.6 on the page, the panels and Midnight
- In light mode, the same colors have at least 4.6 on the page and the panels
- The text on `chosen`, `won` and `lost` has at least 4.6 in both modes, and so does Midnight on Sea Green, Marigold and Coral
- Every token in the `.dark` block is also in the theme

### End-to-end tests (Playwright, in Chrome)

All in `e2e/dark-mode.spec.ts`. Like the others, each fails on any unexpected error in the browser's console.

| Test | What it proves | Success criterion |
|---|---|---|
| Starts in light mode | With Chrome set to prefer dark, the app still opens light | |
| Switches and is remembered | The toggle changes the page without reloading it, a reload keeps dark, and switching back and reloading keeps light | 2 |
| On every page | The toggle is on all five sections, a record page and a page that doesn't exist, and dark mode stays on between them | |
| No flash | With the app's JavaScript held back, the page's background is already `#04232E` | |
| By keyboard | Tab reaches the toggle with a visible focus, Enter and Space switch it, and the focus stays on it | |
| Short window | At 1280 by 560 pixels, the toggle can still be reached and clicked | |
| Contrast, in each mode | All text has at least 4.5 on every section and record page, in a form with errors, an open list with a highlighted choice, a delete dialog, a message with Undo, and a chart's readout | |
| Solid colors | The dashboard's three panels and the New, Qualified, Proposal and Negotiation headings are the same color in both modes | |
| Won and Lost | They swap colors on the pipeline, and their names still show | |
| Dialogs and lists | In dark mode, a dialog is black, a list opened over it has the page's color, its highlighted choice is Midnight, and date boxes use Chrome's dark style | |

The existing end-to-end tests also have to pass unchanged, which shows that light mode still works as before.

### Checked by hand

- [ ] Light mode matches the pictures from before the change, apart from the toggle
- [ ] Every screen in dark mode, at 1280 and 1440 pixels wide, looked at against `docs/BRAND.md`
- [ ] A salesperson's day in dark mode: add a contact and a deal, log a call with a follow-up, drag the deal to Won, mark the follow-up done and undo it
- [ ] Dark mode is still on after the app is stopped and started, and after `npm run seed`, tried with a temporary database
- [ ] The four screenshots are saved in `docs/changes/dark-mode/` and show only sample data (success criterion 3)
- [ ] `npm run check` passes (success criterion 1)
