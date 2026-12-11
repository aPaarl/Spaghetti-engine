# Version 0.7, phase 2: analytical improvements, and moving cards on the Network tab

Status note for tasks 0.7.08 to 0.7.13 of the 0.7 roadmap (11 December 2026), plus a request made with it:
make placing and moving concepts on the Network tab more efficient. As in phase 1, the note starts with an
audit of what 0.6 already had, then says what this change adds and what is left.

## Audit: what 0.6 already delivers

| Task | Already in 0.6.0 | Gap found |
| --- | --- | --- |
| 0.7.08 Simulation dashboard | Scenarios & Simulation runs the baseline and the ticked scenarios and shows one comparison figure, a grouped bar chart and a table; Method & diagnostics panel. | No overview of the runs: how each one ended and what moved most had to be read from the figure and a Yes/No "All runs converged". |
| 0.7.09 Iteration-by-iteration view | Trajectory comparison (Advanced results), only when exactly one scenario is compared; the Baseline Equilibrium tab has a convergence plot for the baseline. | No way to step through several runs, or to see at which iteration a scenario starts to differ. |
| 0.7.10 Convergence reporting | Baseline Equilibrium classifies its run (stable, oscillation, non-convergence, divergence). | Scenario runs were reported only as converged or not; a cycle and a run still drifting at the cap looked the same. Sensitivity sweeps did not check convergence at all, so a point where the run had not settled was drawn as if it had. |
| 0.7.11 Scenario comparison | Several scenarios at once, always against the baseline; all runs share the settings; a stale banner when the model changes. | Two scenarios could not be compared directly. What each scenario changes (starting values, held concepts, timing, weights) was not shown next to the results. |
| 0.7.12 Sensitivity presentation | Curves per watched concept, tornado chart, plain-language reading, elasticity and response tables. | The elasticity (average slope) hides thresholds and reversals; the tornado chart cut off at 12 without saying so. |
| 0.7.13 Parameters and initial conditions | Tooltips on each setting in Advanced options. | The settings were not shown with the results, and not recorded with them, so a later change of settings was flagged only as "stale". |
| Network: placing and moving | Drag one card; smart Auto Arrange; New effect and New cause place a connected card. | A box drag selected cards, but only one stayed selected, so a group could not be moved together. No alignment help. New cards were placed with a fixed 150 x 60 box test, so cards of other sizes could still overlap. A drop of several cards was written as one model change per card. |

## What this change adds

**Run overview (0.7.08, 0.7.10).** Above the comparison figure, one card per run says how it ended, in
four kinds kept apart in words and an icon (not colour alone): *settled after n iterations*, *repeats every
p iterations* (a cycle of period 2 to 8), *did not settle within n iterations*, and *ran away* (only
without a squashing function). Each scenario card counts how many concepts end higher, lower or about the
same (by more than 0.05) than the reference, and lists the three that move most. When a run did not settle,
a note says that its end values are where it stopped, so differences with it are not differences between
two steady states. Rules: `src/simulationReport.js`; cards: `src/SimulationDashboard.jsx`.

**Iteration by iteration (0.7.09).** A new fold under the comparison, open by default: a slider with play,
step back, step forward and restart chooses an iteration; bars show every concept's value at that iteration
in every run (the 12 that change most, or all); a chart above shows the largest change per iteration for
each run on a log scale, with the convergence threshold as a dashed line, so settling, cycling and drifting
can be seen. Clicking the chart jumps to that iteration.

**Compare with any run (0.7.11).** A "Compare with" choice makes any run that has been computed the
reference, so two scenarios can be compared with each other; the figure's axis and panel texts name the
reference. A fold "Settings and starting values behind these results" lists the settings every run used,
each with a plain explanation (0.7.13), says that the runs share them (so the differences come from the
scenarios alone), and lists per scenario what it changes: starting values (with the model's own value),
concepts held and their timing, and weight overrides; it states that scenarios never change the structure.
If the settings were changed after the runs, the panel names exactly which ones, before and after. The CSV
export of the comparison now also has how each run ended and the settings.

**Sensitivity (0.7.10, 0.7.12, 0.7.13).** Every point of the sweep now records whether its run settled.
The reading box says at how many points (and where) a run did not settle, and that the curve shows where
the run stopped there. Each watched concept gets a response shape: hardly responds, rises steadily, falls
steadily, changes mostly in one part of the range (a threshold), or rises in one part and falls in another;
for the last two the box warns that the elasticity hides this. The shape is also a column of the elasticity
table and its CSV. The box ends with the settings used and the range. The tornado chart says how many weaker
concepts are not shown and for which concepts a run did not settle.

**Moving cards on the Network tab.**
- *Group selection that works.* A box drag (or Shift, Ctrl or Cmd + click) selects several concepts, and
  they stay selected; dragging one moves them all, as one undo step. Relationships caught in the box no
  longer take the selection away from the cards. Ctrl+A selects every concept on the map, Esc ends the
  selection, Delete deletes the selected concepts as one undo step.
- *Selection bar.* With two or more selected, a bar above the map aligns left, centre, right, top, middle
  or bottom, spreads three or more evenly across or down, tidies them into a grid in reading order, zooms to
  them, or deletes them. Each is one undo step.
- *Alignment guides.* A dragged card snaps to the left, centre or right (top, middle or bottom) of nearby
  cards within 6 screen pixels, and a guide line shows what it lines up with. Hold Alt to place freely. An
  optional 20-point grid (View > Moving cards) is also available; both choices are remembered per browser.
- *Arrow keys.* Arrow keys nudge the selected cards by 10 (Shift: 50; with the grid, 20 and 100). A burst
  of presses within 1.5 s is one undo step.
- *Free spots for new cards.* Add concept, double-click, New effect and New cause look for the nearest spot
  where the new card, at its real size, overlaps nothing, and prefer the same column, so adding several
  effects to one card stacks them instead of piling them up.
- *Speed.* A drop of several cards is now one model change instead of one per card.
The geometry is in `src/canvasEditing.js`.

**Tests.** `tests/test_simulation_report.mjs` (35 checks: settings snapshot and differences, the four run
statuses including cycles of period 2 and 3, change per iteration, comparisons, scenario inputs, response
shapes) and `tests/test_canvas_editing.mjs` (25 checks: align, distribute, grid, guides, grid snapping, free
spots). All new texts have Dutch translations.

## Not done in this change

- **Saved scenario results across sessions.** Comparisons are between runs made together with the same
  settings, which keeps them comparable by construction. Comparing with a run saved earlier under other
  settings belongs with the reproducibility work of phase 3 (0.7.15), which can reuse the settings snapshot
  and the differences list added here.
- **Monte Carlo and Transition tabs** were not changed; they already report their own diagnostics.
- **Iteration view for a single run on Baseline Equilibrium.** That tab has its own convergence plot and
  classification; it could adopt the new explorer later for consistency.
- **Usability check of the selection bar and guides** with workshop facilitators, in line with the phase 1
  baseline test.

## Text for the 0.7 update chapters

*User manual.* After Run simulation, the Scenarios & Simulation tab first shows one card per run: whether
it settled, kept repeating, did not settle or ran away, and for each scenario how many concepts end higher
or lower than the baseline and which three move most. "Compare with" lets you compare two scenarios with
each other. Under Iteration by iteration you can play the runs step by step and see when they settle.
Settings and starting values behind these results lists the settings used and what each scenario changes.
On the Sensitivity Analysis tab the reading now names the shape of each response (steady, threshold or
reversing) and warns where a run did not settle. On the Network tab, drag a box around several concepts
(or Shift+click them) to move them together; the bar above the map lines them up or spreads them evenly.
Cards snap to their neighbours while you drag (hold Alt to place freely); arrow keys nudge the selection.

*Methodological annex.* A run is classified as settled when the largest change of any concept stays below
the convergence threshold (for maxLag + 1 iterations in a row when relationships have lags), as a cycle of
period p (2 to 8) when its last state equals the state p and 2p iterations earlier within the threshold, as
diverged when, without a squashing function, a concept passes 1000, and otherwise as not settled. Only a
settled run's end values are a fixed point of the update; for the others the dashboard says so. The
response shape of a sensitivity curve is read from the steps between neighbouring points: flat when the
whole range is under 0.05; reversing when it both rises and falls by at least 0.05 in total; a threshold
when at least 60 % of the movement happens in one fifth of the steps (with at least five steps); otherwise
rising or falling.
