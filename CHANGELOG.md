# Changelog

The changes to The Spaghetti Engine per version. Full descriptions are in the User Manual, the
Methodological Annex and the Development Log of each version (About & documentation in the app), and in
the notes in `docs/`.

## 0.7.0 (beta)

The usability, interpretability and reliability release. No new analysis; the simulation engine is
unchanged, so every model gives the same values as in 0.6.0.

**Building a model**
- Undo and redo (Ctrl+Z, Ctrl+Y) for every change to a concept or relationship.
- Checks beside the fields being edited (missing or duplicate names, weight 0).
- An example model of a local food system for first use, with illustrative values.
- Network tab: select a group with a box or Shift+click, move it together, align, spread or tidy it into a
  grid; cards snap to their neighbours (Alt to place freely); arrow keys nudge; new cards go to the nearest
  free spot.
- Network tab responds faster: on a map of 150 concepts and 450 relationships, selecting a concept or
  dragging one takes about a fifth of the time it took.

**Reading results**
- Run overview: each run is reported as settled, settled slowly, repeating cycle, did not settle or
  diverged, with the reason.
- Compare any two scenarios; play the runs iteration by iteration; see the settings behind the results.
- Sensitivity analysis names the shape of each response and the points where a run did not settle.
- Model check warns about drivers that fade, saturating concepts, runaway loops and asynchronous updating.

**Keeping work safe and reproducible**
- Export JSON records the app version, date, settings, last run, open checks and limitations
  (file format 2). Old files open unchanged; 0.6 can open files saved by 0.7.
- Import JSON checks the file first, refuses non-models with the reason and shows a preview before importing.
- Failed saves say whether storage is full or blocked; an unreadable saved copy is kept aside and can be
  downloaded; error screens offer a download of the model.

**Accessibility**
- No findings in an automated WCAG 2.2 AA audit (axe-core) of every tab, dialog and screen size.
- Skip link, keyboard menus, dialogs that keep and return the focus, larger contrast on several controls.
- Checked at desktop, tablet (768 and 1024 px) and phone (390 px) widths, in Chrome and Edge.

**Compatibility.** Model files of every earlier version open in 0.7.0. Models saved in the browser by 0.6
open unchanged. Results saved in the browser by 0.6 are kept.

**Known limitations.** The workbook and Word report still say converged or not instead of the five kinds of
ending. Undo does not cover scenarios or settings. On phones, building a model works but is not comfortable.
Firefox and Safari are part of the beta test.

## 0.6.0 (30 November 2026)

Backcasting from a vision with a metro map of paths, empirical data, a peat meadow worked example, staged
interventions, saved analysis results, an analysis report (.docx or PDF), Dutch, accessibility improvements,
and automated tests on every pull request.

## Earlier versions

See the Development Logs of versions 0.2.0 to 0.5.7 under About & documentation.
