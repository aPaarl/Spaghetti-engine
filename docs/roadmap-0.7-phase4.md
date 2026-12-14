# Version 0.7, phase 4: polish and release

Status note for tasks 0.7.21 to 0.7.28 of the 0.7 roadmap (14 December 2026). As in the earlier phases, the
note records what was checked, what was found and fixed, and what is left. The release text itself is in
docs/update-0.7.0.md (manual, annex and development log) and CHANGELOG.md.

## How the checks were run

All checks were scripted against the running app in headless Chrome and Edge over the DevTools protocol,
with the local food example open and the advanced tools on, so they can be repeated before the release.

- **Accessibility:** axe-core 4.14.0 with the WCAG 2.0, 2.1 and 2.2 A and AA rules, on the twelve tabs (after
  running each tab's analysis), the model menu, the My models dialog, the Network tab with a concept and with
  a relationship selected, the Model editor and the Scenarios tab after a run, at 1400, 768 and 390 pixels
  wide, and the start page in Dutch.
- **Keyboard:** 45 Tab stops from the top of the page, each checked for a visible focus style; the model menu,
  the My models dialog and a concept on the canvas operated with Tab, Enter, the arrow keys and Esc only.
- **Layouts:** Network, Model editor, Sensitivity Analysis and Scenarios at 1400 x 900, 1024 x 768,
  768 x 1024 and 390 x 844 with touch emulation, checked for horizontal overflow and small targets.
- **Load time:** the production build served locally, with the cache off, unthrottled and at 10 and
  4 Mbit/s.

## Findings and fixes

| Task | Found | Done |
| --- | --- | --- |
| 0.7.21 Accessibility | Contrast failures in four controls (a grey count on a light lagoon banner, red Delete links, white on green and orange in the sign toggle); a checkbox nested inside a scenario tab (not announced by screen readers); a 13 px checkbox target; the weight slider and number field without labels. | Darker colours; checkbox and scenario button as siblings with arrow-key movement; target spacing; labels. Re-run: no violations in any state, in Chrome and Edge. |
| 0.7.22 Keyboard | No skip link. The top bar menus could be opened but the focus stayed on the button and arrow keys did nothing. Dialogs opened without taking the focus, so Tab left them and Esc did not close them; the focus was lost when they closed. | Skip to main content as the first Tab stop. Menu-button pattern (Enter, Space, arrows, Home, End, Esc returns to the button). One focus manager for every modal dialog: focus in, Tab kept inside, focus returned on close. Every Tab stop shows a focus ring. |
| 0.7.23 Tablet and phone | No horizontal overflow at any width; the canvas, tables and analysis tabs fit. Small targets only where WCAG's spacing exception applies (Dismiss, Change scope: 21-23 px with space around). | Support boundary written into the manual (U.38): building and analysis on tablets; viewing and small edits on phones. |
| 0.7.24 Performance | Network tab: see phase 3 (select and drag about five times faster). Start-up: one script of 630 kB compressed; usable after 0.55 s locally, 0.96 s at 10 Mbit/s and 1.8 s at 4 Mbit/s. Large libraries (workbook, layout engine, Word) already load only when used. | No further change: the measurements do not justify splitting the start bundle now. |
| 0.7.25 Browsers | Chrome and Edge: accessibility, keyboard, import, export and checks behave the same, no console errors. Firefox and Safari are not installed on this computer. | Firefox and Safari moved to the beta test (below). |
| 0.7.26 Manual | The 0.7 changes were described only in the phase notes. | Manual sections U.34 to U.38 and annex sections U.25 to U.30 in docs/update-0.7.0.md. |
| 0.7.27 Release notes | No changelog. | CHANGELOG.md; development log 0.7.0 in docs/update-0.7.0.md. Version set to 0.7.0-beta.1, so exported files and the About page show that a beta made them. |
| 0.7.28 Beta | Needs outside testers. | Plan and checklist below. |

## Public beta plan (0.7.28)

**Who.** Five to eight people: two or three who have used the tool in a workshop or for a paper, two or three
first-time users (for example MSc students), and if possible one keyboard or screen-reader user.

**Where.** A Netlify deploy preview of the release branch (or a second site), so the live 0.6 site stays as it
is until the release.

**Tasks (about 45 minutes, timed, without help), matching the success metrics of roadmap section 7:**
1. Open the example and say what the model is about (orientation).
2. Make a new model with four concepts and four relationships (target: under 5 minutes).
3. Run the baseline and one scenario, and say how each run ended and which concepts moved most (target:
   first simulation under 8 minutes from the start).
4. Export the model, import it again, and check that the result is the same.
5. Undo two edits; move three concepts together and line them up.
6. With the keyboard only: open My models, open the example, select a concept and change its name.
7. On a tablet or phone: open a model and read its scenario results.

**Recorded per tester:** completion of each task without help, time for tasks 2 and 3, browser and device,
errors seen, and three things that were unclear.

**Browsers to cover:** Chrome, Edge, Firefox (Windows), Safari (macOS and iPad).

## Release checklist

- [ ] No open critical defects from the beta (a defect is critical when work can be lost, a result is wrong, or
  a core task cannot be completed).
- [ ] At least 90 % of tester tasks completed without help (roadmap target), or the gaps documented.
- [ ] Firefox and Safari checked on the core workflow.
- [ ] One screen-reader pass (NVDA or VoiceOver) over the core workflow.
- [ ] `npm test` and the production build pass; the translation check reports no missing Dutch texts.
- [ ] Version set to 0.7.0 in package.json and package-lock.json.
- [ ] Manual, annex and development log 0.7.0 built from the V0.6.0 Word files (docs/update-0.7.0.md),
  PDFs and manifest updated, Word files in share folder V0.7.0.
- [ ] Netlify credits available for the deploy; live site checked after the push.

## After phase 4

Done after phase 4 (branch roadmap-0.7-polish): the five kinds of ending in the workbook and the report;
undo for scenarios and settings; one grey scale for text (neutral, with slate kept for surfaces and borders,
and light slate on dark backgrounds); the usability test protocol (docs/usability-test-0.7.md).
