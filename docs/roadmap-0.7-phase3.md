# Version 0.7, phase 3: reliability, validation and documentation, and a faster Network tab

Status note for tasks 0.7.14 to 0.7.20 of the 0.7 roadmap (14 December 2026), plus a request made with it:
make the Network tab respond faster. As in phases 1 and 2, the note starts with an audit of what 0.6 and the
earlier phases already had, then says what this change adds, how it was tested and what is left.

## Audit: what was already there

| Task | Already in place | Gap found |
| --- | --- | --- |
| 0.7.14 Methodological documentation | Manual and annex describe the update rules, transfer functions, convergence and the analyses. | No text on how runs are classified (settled, slow, cycle, not settled, diverged), on what an exported file records, or on the limits of the results. |
| 0.7.15 Configuration with model and result data | Export JSON wrote concepts, relationships, scenarios and settings. The workbook and report recorded settings. | The JSON file had no format version, app version, date or model name, and no record of the last run or of the settings it used. |
| 0.7.16 JSON import validation | Every import passed through `sanitizeModel`, which repairs what it can and lists the repairs. | Anything that failed gave one generic message. The model was replaced at once, with no preview of what the file holds. |
| 0.7.17 Save/load reliability | Models autosave per model in `localStorage`; a failed write showed "Not saved". | A full storage and a blocked storage were not told apart. A stored model whose text no longer parsed opened as empty and was then overwritten by the next autosave. |
| 0.7.18 Model validation warnings | The Model check covers names, connections, weights of 0 and modules. | Nothing warned about how the settings make the model behave: drivers that fade, saturation, runaway loops, non-reproducible asynchronous runs. |
| 0.7.19 Automated tests | Worked examples, lags, staged interventions, transition points, layout and others (18 files). | No direct tests of the update equation against hand calculations, of reproducibility, or of file round trips and invalid files. |
| 0.7.20 Error handling and recovery | Error boundaries around each tab and the canvas, with automatic retry. | The error screen offered only "Try again"; there was no way to take the model out of a view that keeps failing. |
| Network tab speed | Drag positions kept out of the model until the drop; nodes and lines reused when unchanged. | Measured below: selecting a card redrew every line, and dragging one card redrew every line on every frame. |

## What this change adds

**Slowly settling runs (from PR #25).** A run that meets the convergence threshold while each step is still
almost as large as the one before is now reported as *settled slowly* instead of *settled*. The remaining
movement is estimated from the last steps as a geometric series, d r / (1 - r), where d is the last step and r
the mean ratio of successive steps; above 0.01 the run is flagged. The explanation names the concepts that
cause it in the usual case: concepts that nothing acts on and that the scenario does not hold, which under the
relative update rule lose their starting value only slowly. The estimate is a lower bound: in the local food
example the baseline is flagged with at least 0.08 still to move and in fact moves about 0.26 when the
threshold is tightened to 0.00001. The engine itself is unchanged, so the worked examples of the annex keep
their numbers. Rules: `src/simulationReport.js`; used on the run cards, in the comparison CSV and in the
sensitivity sweep notes.

**Exported files record their configuration (0.7.15).** Export JSON now writes, beside the concepts,
relationships, scenarios and settings: the file format and its version (2), the app version, the export date,
the model name, the method and settings in words, the last run (its date, the settings it used, and for each
scenario how it ended, the iterations and the end values), the open Model check items, and a short statement
of the limitations. Older versions of the app read the same file, because the parts they know stay where they
were. Code: `src/modelFile.js` (`buildModelFile`).

**Imports are validated, then previewed (0.7.16).** A file is checked in full before anything changes
(`readModelFile`). An empty file, a file larger than 20 MB, broken JSON (with the line and column of the first
problem), a table (CSV), a network file from another program, another file format, a file without concepts
and a file with more than 3000 concepts are each refused with their own explanation; the models in the app
stay as they were. A readable file is shown first: how many concepts, relationships, scenarios and modules it
has, when and with which version it was saved, its simulation settings and how many problems will be repaired.
It is imported only after confirmation, as a new model. Files from 0.4 to 0.6 (no format field) open as
before; a file from a newer version opens with a warning.

**Saving and recovery (0.7.17, 0.7.20).** A failed save now says why: the browser's storage is full (with the
advice to download a copy and delete models that are no longer needed) or the site may not store data (for
example in a private window). The notice is a button that downloads the model. A stored model whose text no
longer parses is copied aside before anything can overwrite it; a banner says so and offers the damaged text as
a download. The error screen of a tab or of the canvas now also offers "Download the model", which takes the
open model as last saved in the browser.

**Validation warnings about behaviour (0.7.18).** The Model check (on the Model editor and the Network tab)
adds warnings that depend on the settings (`src/modelChecks.js`): drivers with a starting value that nothing
holds (they fade under the relative rule, or drop to 0 under the absolute rule); concepts whose incoming
weights add up to 3 or more (they saturate at -1 or +1); a reinforcing loop when no squashing function is used
(the run can diverge); and asynchronous updating (results differ between runs).

**Automated tests (0.7.19).** Three new and one extended test file, 89 new checks:
- `tests/test_simulation_math.mjs` (22): one update by hand for each rule and transfer function, signed sums
  of several inputs, locks, weight overrides, bounds, convergence and the iteration limit, divergence,
  reproducibility (synchronous runs, and asynchronous runs given the same random sequence), and that the order
  of relationships does not matter.
- `tests/test_model_file.mjs` (45): the exported records, the round trip (the re-imported model reproduces the
  recorded result exactly; a second round trip changes nothing), old files, every refusal above, the preview
  counts, a save into full storage, damaged stored text kept aside, and the behaviour warnings.
- `tests/test_simulation_report.mjs` (+9): the slowly settling check, ported from PR #25.

All 20 test files pass (556 checks).

## Network tab: what was measured and what changed

Measured in a headless Chrome on a model of 150 concepts and 450 relationships, with the React Profiler of the
development build (production is faster; the ratios are what matter). Times are React render time per action.

| Action | Before | After |
| --- | --- | --- |
| Hover onto a card | 30-50 ms | 8-11 ms |
| Select a card | 390-530 ms | 40-100 ms |
| Drag a card, per frame | 92-109 ms | 17-28 ms |
| Drop the card | 500-820 ms | 130 ms |
| Click the empty canvas | 250-400 ms | 20 ms |

Two causes were found. First, the handlers handed to React Flow (for bending and reconnecting a line, for
hover, and the change handlers) got a new identity whenever the selection changed, and React Flow passes them
to every line, so all 450 lines were redrawn on each click. They now keep one identity (`useEventCallback`).
Second, each line read both of its cards through `useInternalNode`, which re-renders whenever React Flow
rebuilds any detail of a card; during a drag it does that for every card on every frame, so all lines were
redrawn about 23 times a second. Lines now subscribe only to the position and size of their two cards
(`useNodeBox`), so only the lines attached to the moving card are redrawn.

## Text for the manual and the annex

*How a run ends (annex).* A run stops when the largest change of any concept in one iteration falls below the
convergence threshold, or at the iteration limit. The app reports five outcomes. *Settled*: the threshold was
met and the last steps were shrinking quickly, so the end values are a steady state. *Settled slowly*: the
threshold was met, but each step was still nearly as large as the one before; the remaining movement,
estimated as d r / (1 - r), is above 0.01, so the end values may not yet be the steady state. *Repeating
cycle*: the values return to the same state every 2 to 8 iterations. *Did not settle*: the iteration limit was
reached. *Diverged*: without a squashing function the values grew without bound. Only settled runs should be
read as steady states; the others should be re-run with a smaller threshold and more iterations, or reported
with their status.

*What a model file contains (manual).* A file saved with Export JSON contains the model (concepts,
relationships with their direction, sign and weight, modules, scenarios) and the simulation settings, and since
0.7 also the app version, the date, the method, the last run with its settings and results, the open Model check
items and the limitations of the method. Keep the file with any result you report: with it, the result can be
reproduced exactly.

*Importing a file (manual).* Import JSON checks the file first. A file that is not a model is refused with the
reason, and nothing in the app changes. A model is shown in a short preview and opens as a new model only after
you confirm. Problems that can be repaired (a missing name, a number written with a comma, a relationship to a
concept that does not exist) are repaired and listed.

*Limitations (annex).* A fuzzy cognitive map expresses the judgement of the people who drew it; weights and
starting values are not measured quantities. Simulated runs show what the map's assumptions imply under the
recorded settings. They are not forecasts and do not establish causal effects.

## Left for later

- The analysis workbook and the Word report do not yet carry the run outcomes in five kinds; they still say
  converged or not.
- The library has no automatic backup of earlier versions of a model; undo covers the session only.
- Network tab: a full Inspector re-render on the first selection (about 10-15 ms) and the recomputation of
  the line routing after a drop remain; both are now small next to what was removed.
