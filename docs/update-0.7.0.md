# Documentation text for version 0.7.0

This file holds the text that version 0.7.0 adds to the three documents, in the style of docs/update-0.6.0.md. The User Manual and the Methodological Annex each receive a chapter "Update for Version 0.7.0", placed after the chapter "Update for Version 0.6.0". The Development Log for 0.7.0 replaces the 0.6.0 log. Version 0.7.0 covers the four phases of the 0.7 roadmap (notes in docs/roadmap-0.7-phase1.md to docs/roadmap-0.7-phase4.md). The Word and PDF documents are built from Fred's V0.6.0 Word files at release time, as for 0.6.0.

---

## User Manual: Update for Version 0.7.0

This chapter describes the changes in version 0.7.0. Like the chapters on versions 0.5.4 to 0.6.0, it takes precedence over the later sections where they differ. Version 0.7 adds no new analysis. It makes the existing work easier to do, easier to read and easier to trust.

### U.34 Undo, checks while you edit, and an example to start with

Every change to a concept, relationship, scenario or simulation setting can be undone with Undo (Ctrl+Z) and redone with Redo (Ctrl+Y), on the Network tab, in the Model editor and on the Scenarios & Simulation tab. Typing in one field counts as one change. When a concept or relationship has a problem, such as a missing or duplicate name or a weight of 0, a short note appears beside its fields. New users can open a small example of a local food system from the start page, from Your models or from the Getting started guide. Its values are illustrative and invented for learning.

### U.35 Placing and moving concepts on the Network tab

Drag a box around several concepts, or Shift+click them, to select a group. Drag one of them to move the group. The bar above the map lines the selection up, spreads it evenly or tidies it into a grid, and can zoom to it or delete it. Cards snap to the edges and centres of their neighbours while you drag (hold Alt to place freely); the View menu switches the guides and a grid on or off. Arrow keys nudge the selection by 10 pixels (20 with the grid on; Shift moves five times as far). Ctrl+A selects every concept and Esc ends the selection. New concepts are placed in the nearest free spot. The Network tab now responds faster on large maps: on a map of 150 concepts and 450 relationships, selecting a concept or dragging one takes about a fifth of the time it took in 0.6.

### U.36 Reading simulation results

After Run simulation, the Scenarios & Simulation tab first shows one card per run, saying how it ended:

| Status | Meaning |
|---|---|
| Settled | Every concept stopped changing within the convergence threshold, and the last steps were shrinking quickly. The end values are a steady state. |
| Settled slowly | The run met the threshold, but each step was still almost as large as the one before, so the concepts may still move. Re-run with a smaller threshold and more iterations. The card names the concepts that drift because nothing acts on them and no scenario holds them. |
| Repeating cycle | The values return to the same state every 2 to 8 iterations. |
| Did not settle | The run reached the iteration limit. |
| Diverged | Without a squashing function, the values grew without bound. |

Each scenario card also counts how many concepts end higher or lower than the reference and names the three that move most. *Compare with* makes any computed run the reference, so two scenarios can be compared directly. *Iteration by iteration* plays the runs step by step and shows when they settle. *Settings and starting values behind these results* lists the settings every run used and what each scenario changes. The analysis workbook (sheets Baseline Equilibrium, Scenarios Summary and Convergence Diagnostics) and the analysis report state the same status and its explanation for every run, and the report adds a table of how each run ended. On the Sensitivity Analysis tab the reading names the shape of each response (steady, rising, falling, threshold or reversing) and warns where a run did not settle.

### U.37 Model files, importing and saving

Export JSON now records, beside the model and its settings, the app version, the date, the method, the last run with its settings and results, the open Model check items and the limitations of the method. Keep this file with any result you report: with it, the result can be reproduced exactly. Older versions of the app can still open the file, and files from earlier versions still open in 0.7.

Import JSON checks a file before anything changes. A file that is not a model, such as broken JSON or a table, is refused with the reason, and your models stay as they were. A model is shown in a short preview (what it contains, which version saved it and its settings) and opens as a new model only when you confirm.

When the browser cannot save, the top bar says whether its storage is full or blocked and offers a download. If the saved copy of a model can no longer be read, it is kept aside and can be downloaded instead of being overwritten. When a tab shows an error, *Download the model* takes the model out of the app.

The Model check now also warns about how the model behaves in a run: driving concepts whose starting value fades, concepts with very strong combined inputs, reinforcing loops without a squashing function, and asynchronous updating, which gives different results each time.

### U.38 Keyboard, screen readers and small screens

The first Tab stop is *Skip to main content*. Menus in the top bar open with Enter, Space or the arrow keys; arrow keys move through the actions, and Esc closes the menu and returns to its button. Dialogs take the focus when they open, keep it inside while open, close with Esc and return the focus to where it was. On the Network tab every concept can be reached with Tab and selected with Enter; the Inspector then offers every edit, including adding a relationship. The Model editor is the full alternative to the map: every concept and relationship can be read and edited there as a table. The app works on tablets (768 pixels and wider) for building and analysis. On phones it is usable for viewing a model and its results and for small edits; building a model is easier on a tablet or computer.

---

## Methodological Annex: Update for Version 0.7.0

### U.25 How a run ends

A run stops when the largest change of any concept in one iteration falls below the convergence threshold (for maxLag + 1 iterations in a row when relationships have lags), or at the iteration limit. The app classifies the run in five kinds. Let d be the last step (the largest change in the last iteration) and r the geometric mean of the ratios of successive steps over the last five iterations. A converged run is *settled slowly* when the remaining movement, estimated as the sum of a geometric series, d r / (1 - r), exceeds 0.01 (or when r is 1 or larger), and *settled* otherwise. A run that did not converge is a *cycle* of period p (2 to 8) when its last state equals the state p and 2p iterations earlier within the threshold, *diverged* when, without a squashing function, a concept passes 1000, and *not settled* otherwise. Only a settled run's end values are a fixed point of the update.

The estimate of the remaining movement is a lower bound when the steps shrink more slowly than geometrically, which is the usual case near a fixed point where the slope of the transfer function is close to 1. This happens under the relative update rule A(t+1) = f(A(t) + W A(t)) for a concept that nothing acts on and that is not held: tanh shrinks its value by a factor close to 1 at every step. In the local food example, the baseline meets the default threshold of 0.001 after fewer than 100 iterations, is flagged with at least 0.08 still to move, and in fact moves about 0.26 further when the threshold is set to 0.00001. The engine was not changed, so all earlier results, including the worked examples of sections U.21 and U.22, are unchanged.

### U.26 Response shapes in the sensitivity analysis

The shape of a sensitivity curve is read from the steps between neighbouring points: *flat* when the whole range is under 0.05; *reversing* when it both rises and falls by at least 0.05 in total; a *threshold* when at least 60 % of the movement happens in one fifth of the steps (with at least five steps); otherwise *rising* or *falling*. Points where the run did not settle are counted and named.

### U.27 Reproducibility and the model file

A model file of format version 2 records the model (concepts with their starting values and modules; relationships with source, target, sign, weight and delay; scenarios with their starting values, held concepts, timings and weight changes), the settings (transfer function, steepness, update rule, update mode, convergence threshold and iteration limit), the method, the app version, the date, the last run (its date, the settings it used and for each scenario its status, number of iterations and end values) and the open Model check items. Synchronous runs are deterministic: the same file and settings give the same results to the last digit, which the automated tests check by exporting, importing and re-running a model. Asynchronous runs depend on a random update order and are reproducible only with the same random sequence; the Model check warns about this.

### U.28 Validation warnings

The Model check adds four warnings that depend on the settings. (1) Under the relative rule with a bounded transfer function, a concept with outgoing but no incoming relationships and a starting value other than 0 fades towards 0 (see U.25). (2) Under the absolute rule A(t+1) = f(W A(t)), such a concept becomes 0 after the first iteration unless a scenario holds it. (3) When the absolute incoming weights of a concept add up to 3 or more, a bounded transfer function is close to -1 or +1 for most inputs, so scenarios may hardly move it. (4) Without a squashing function, a directed cycle with a positive product of weights (a reinforcing loop, searched up to length 8) can make the run diverge.

### U.29 Verification in version 0.7

Twenty test files run with every change (564 checks in 0.7.0). New in 0.7: the update equation is checked against hand calculations for each update rule and transfer function, for summed signed inputs, held concepts, weight changes, bounds, convergence, the iteration limit, divergence and reproducibility (tests/test_simulation_math.mjs); model files are checked by round trips, old files and every kind of invalid file (tests/test_model_file.mjs); and the run classification, including slow settling, by tests/test_simulation_report.mjs.

### U.30 Limitations

A fuzzy cognitive map expresses the judgement of the people who drew it. Weights and starting values are not measured quantities, and simulated runs show what the map's assumptions imply under the recorded settings. They are not forecasts and do not establish causal effects. Iterations have no calendar meaning.

---

## Development Log, version 0.7.0

### Title table

| Field | Value |
|---|---|
| Version | 0.7.0-beta.1 (prototype, public beta) |
| Log entry date | 16 December 2026 |
| Status | The software was deployed on 14 December 2026 (commit f8cbe9c on the GitHub main branch); these documents and this log followed in a separate push titled Documentation 0.7.0-beta.1. Netlify deploys the site automatically. The final 0.7.0 release follows the public beta. |
| Live URL | spaghetti-engine.netlify.app |
| Source repository | github.com/aPaarl/Spaghetti-engine, main branch |
| Previous version | 0.6.0, 30 November 2026, commit 7d36edc |
| Prepared by | A. Paarlberg |

### 1. Purpose of This Log

This Development Log records the changes from version 0.6.0 to version 0.7.0 of The Spaghetti Engine. Version 0.7 is the usability, interpretability and reliability release of the 0.7 roadmap. It adds no new analysis; it changes how models are built, how results are read and how work is kept and checked.

### 2. Summary of Version 0.7.0

| Area | Change |
|---|---|
| Editing | Undo and redo for every edit to the model, scenarios and settings; checks beside the fields being edited; an example model for first use. |
| Network tab | Group selection, alignment, snapping, nudging and free-spot placement; selecting and dragging about five times faster on large maps. |
| Simulation results | Run overview with five kinds of ending, including slow settling; comparison with any run; iteration explorer; settings beside the results. |
| Sensitivity | Response shapes and unsettled points named. |
| Model files | Format version 2 with app version, date, settings, last run, checks and limitations; old files open unchanged. |
| Import and saving | Validation before import with a preview; reasons for failed saves; damaged saved copies kept aside; a download from error screens. |
| Model check | Four warnings about simulation behaviour. |
| Accessibility | WCAG 2.2 AA audit with no remaining automated findings; skip link; keyboard menus and dialogs. |
| Tests | New test files for the simulation mathematics, model files and run classification; 564 checks in 20 files. |

### 3. The Changes in Detail

**3.1 Phase 1 (commit dabf678).** src/editHistory.js (undo history, coalescing typing in one field); src/elementChecks.js (checks per concept or relationship); src/exampleModels.js (local food example). Focus ring for every control.

**3.2 Phase 2 (commit 30eddf2).** src/simulationReport.js (settings snapshot, run status, change series, comparisons, response shapes) and src/SimulationDashboard.jsx; src/canvasEditing.js (align, distribute, grid, snapping guides, free spot). The Network tab keeps a group selection and writes a group drop as one change.

**3.3 Phase 3 (commit 1bc9204).** src/modelFile.js (export format 2, import validation, preview counts); src/modelChecks.js (behaviour warnings); src/modelLibrary.js (reason for a failed save, damaged copies kept aside); the slow-settling status ported from pull request #25. Network tab: handlers passed to React Flow keep one identity, and relationships subscribe only to the position and size of their two concepts.

**3.4 Phase 4 (commit efe74e8).** Accessibility fixes from an axe-core 4.14.0 audit (contrast of three controls, scenario tabs no longer nest a checkbox inside a tab), a skip link, the menu-button keyboard pattern for the top bar menus, one focus manager for every modal dialog, and labels on the weight slider. Checked in Chrome and Edge at 1400, 1024, 768 and 390 pixels wide.

**3.5 After phase 4 (commit f8cbe9c).** The analysis workbook and report state how each run ended; undo covers scenarios and settings; grey text uses one colour scale; a usability test protocol (docs/usability-test-0.7.md).

### 4. Implementation Choices

| Topic | Choice in the tool | Reason |
|---|---|---|
| Slow settling | A diagnostic on the result; the engine is unchanged. | Changing the stopping rule would move every published result, including the annex examples. |
| File format | New fields beside the old ones; format version 2. | Old versions keep reading new files, and new versions read old ones without a migration step. |
| Import | Validate the whole file, then preview, then import as a new model. | A file can never replace the open model by accident. |
| Dialog focus | One manager for every modal dialog. | Each new dialog gets the right keyboard behaviour without code of its own. |

### 5. Effect on Existing Results

The simulation engine is unchanged: every model gives exactly the same values as in 0.6.0. What changes is how results are labelled: some runs that 0.6 reported as converged are now reported as settled slowly. Model files of earlier versions open unchanged; files saved by 0.7 open in 0.6, which ignores the new fields.

### 6. Defects Found and Fixed

| Defect | Fix |
|---|---|
| A converged run could still be moving substantially (local food example: 0.26), and was reported as settled. | The slow-settling status and its explanation. |
| Selecting a concept on a large map redrew every relationship; dragging redrew every relationship on every frame. | Stable handlers and per-concept geometry subscriptions. |
| A stored model that no longer parsed opened empty and was overwritten by the next autosave. | The text is copied aside before any save and offered as a download. |
| Every failed import gave the same message. | Specific reasons, with line and column for broken JSON. |
| Dialogs opened without taking the focus, so Esc and Tab did not work in them from the keyboard. | The dialog focus manager. |
| The scenario tabs nested a checkbox inside a tab, which screen readers do not announce. | Separate checkbox and button. |

### 7. Verification

- Tests: 20 test files, 564 checks, all passing.
- Build: the production build completes; the start bundle is about 630 kB compressed and the app is usable within 1.9 s on a 4 Mbit/s connection.
- Accessibility: axe-core 4.14.0, WCAG 2.0, 2.1 and 2.2 A and AA rules, on 12 tabs, dialogs and the Inspector, at desktop, tablet and phone sizes, in English and Dutch: no violations. Keyboard: every Tab stop shows a visible focus; menus, dialogs and the canvas work from the keyboard.
- Browsers: Chrome and Edge (current versions). Firefox and Safari were not available on the test computer and are part of the beta test.

### 8. Deployment Status

Live at spaghetti-engine.netlify.app since 14 December 2026 as version 0.7.0-beta.1 (commit f8cbe9c, fast-forward of the main branch from 0.6.0, commit 7d36edc). The 0.7 documents were added on 16 December 2026. The public beta (docs/roadmap-0.7-phase4.md) runs on the live site; the version becomes 0.7.0 when it has been completed.

### 9. Prototype Scope and Known Limitations

- All limitations listed in the 0.4.0 to 0.6.0 logs still apply.
- Automated accessibility checks find only part of the WCAG issues; a check with a screen reader (NVDA, VoiceOver) is part of the beta test.
- On phones, building a model is possible but not comfortable.
- Undo covers the model, its scenarios and its settings, not the layout options or the analysis tabs' own options.

### 10. Related Documentation

| Document | Covers |
|---|---|
| The Spaghetti Engine - User Manual (version 0.7.0) | Sections U.34 to U.38 describe the 0.7 changes. |
| The Spaghetti Engine - Methodological Annex (version 0.7.0) | Sections U.25 to U.30: run classification, response shapes, reproducibility, validation warnings, verification and limitations. |
| CHANGELOG.md | The changes per version. |

### 11. Next Steps

- Run the public beta (docs/roadmap-0.7-phase4.md) and resolve release blockers.
- Run the usability test of docs/usability-test-0.7.md on 0.6.0 and on the beta.
- Version 0.8: collaboration and research workflows.
