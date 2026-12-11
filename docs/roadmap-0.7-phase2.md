# Version 0.7, phase 2: analytical improvements, and a faster Network view

Status note for tasks 0.7.08 to 0.7.13 of the 0.7 roadmap, plus the request to make placing and moving
concepts and relationships on the Network tab more efficient (11 December 2026). Builds on phase 1
(`docs/roadmap-0.7-phase1.md`).

## Audit: what 0.6 already delivers

| Task | Already in 0.6.0 | Gap found |
| --- | --- | --- |
| 0.7.08 Simulation dashboard | Baseline Equilibrium: one-sentence result, four summary tiles, convergence figure by module, steady-state bars, method panel. Scenarios: comparison figure, advanced table and trajectories. | The settings a result was produced with were not shown beside it. |
| 0.7.09 Iteration view | Convergence figure (activation per iteration). | No way to read exact values at a given iteration. |
| 0.7.10 Convergence reporting | Stable, oscillation, non-convergence and divergence on the Baseline tab; "All runs converged" in the scenario method panel; no check in the sensitivity sweep. | A run that meets the threshold while still drifting was reported as a stable equilibrium (see below). Per-scenario status was hidden in a folded panel. Sensitivity results did not report whether their runs settled. |
| 0.7.11 Scenario comparison | Side-by-side panels, change or end state, CSV, figure export, "not run yet" notice. | The comparison did not state what each scenario changes or whether all runs used the same settings. |
| 0.7.12 Sensitivity presentation | Response curves, elasticity table, tornado chart, method notes. | No convergence check of the runs behind the curves. |
| 0.7.13 Parameters and initial conditions | Settings fold on the Baseline tab; starting values panel. | As 0.7.08. |
| Network view | Single selection; drag of one card is cheap (positions committed on drop); box selection drawn but immediately reset. | Several cards could not be selected, moved or arranged together. Arrow-key moves were not undoable. No grid. |

## A finding on convergence

The simulator stops when the largest change in one iteration falls below the threshold (0.001 by default).
Under the relative update rule, A(t+1) = tanh(A(t) + sum), a concept that nothing acts on and that is not held
loses its starting value very slowly, because tanh has slope 1 at 0. The run meets the threshold while still
moving. In the local food example, the baseline stops after 81 iterations; run to a threshold of 0.00001 it
moves on by up to 0.26 (transport costs 0.62 to 0.39) as the two drivers decay towards 0. The peat meadow
worked example behaves the same way (ditch water level 0.12 at 71 iterations, 0.03 at 1552). The engine is
unchanged in this release, so the pinned annex numbers stay valid, but every result now says when this
happens. Whether drivers should be held by default is a methodological decision for a later release.

## What this change adds

**Run diagnostics (0.7.10, `src/runDiagnostics.js`).** Each run is classified as settled, settled slowly,
repeating cycle, did not settle or diverged. "Settled slowly" means the threshold was met while each step was
still close in size to the one before; the remaining movement is extrapolated as a geometric series (a lower
bound) and flagged above 0.01. The explanation names the concepts that nothing acts on and that are not held.
Shown on the Baseline tab, per run in the scenario comparison, and as a count in Sensitivity Analysis.

**Settings beside every result (0.7.08, 0.7.13).** The transfer function, steepness, update rule and mode,
threshold, iteration limit and starting values used for a result are recorded when it runs and shown with it.
When the current settings differ, the differences are listed.

**Scenario comparison (0.7.11).** A table above the comparison lists each run, what it changes (concepts held,
timed interventions, start values, weights) and its status, and states that scenarios never change the
structure or the settings. If compared results were produced with different settings, this is disclosed.

**Iteration stepper (0.7.09).** On the Baseline tab, a slider steps through the run and shows each concept's
value and its change in that step.

**Sensitivity (0.7.12).** The number of runs that settled cleanly is reported, with a warning when any did not,
and the settings strip is shown.

**Network view.** Several concepts can be selected with Ctrl or Shift and a click, by dragging a box, or with
Ctrl+A. Dragging one moves all of them, as one model update and one undo step. The Inspector then offers
align (left, centre, right, top, middle, bottom), equal gaps horizontally or vertically, tidy into a grid,
one module for all, and delete. Arrow-key moves are now undoable, merged into one step per run of presses.
"Snap to grid" in the View menu places cards on a 20-pixel grid while dragging. Escape clears the selection.

## Tests

`tests/test_run_diagnostics.mjs` (21 checks, including that the slow-drift warning on the example is
justified by a tighter run) and `tests/test_network_arrange.mjs` (27 checks). `npm test`: 18 files, 468
checks passed.

## Text for the 0.7 update chapters

*User manual.* Every result now shows its status and the settings it was produced with. "Settled slowly"
means the run met the convergence threshold while still moving; re-run with a smaller threshold and more
iterations before relying on it. On the Baseline tab you can step through a run iteration by iteration. The
scenario comparison lists what each scenario changes and whether each run settled. On the Network tab, select
several concepts (Ctrl or Shift and click, or drag a box) to move, align, spread out or delete them together,
and turn on Snap to grid in the View menu.

*Methodological annex.* The convergence test compares successive states against a threshold. Near a fixed
point where the transfer function has slope close to 1, successive steps shrink slowly and the test can stop a
run early. The tool estimates the remaining movement from the ratio of the last step sizes, r, as
d r / (1 - r), where d is the last step, and reports runs where this exceeds 0.01. The estimate is a lower
bound when the steps shrink more slowly than geometrically.
