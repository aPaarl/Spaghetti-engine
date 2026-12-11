# Version 0.7, phase 1: foundation and usability

Status note for tasks 0.7.01 to 0.7.07 of the 0.7 roadmap (11 December 2026). The roadmap asks for its
estimates to be validated against the code before work starts. This note records that audit, what this
change adds, and what remains for later phases. Text for the "Update for Version 0.7" chapters of the manual
and annex is at the end.

## Audit: what 0.5 and 0.6 already deliver

Much of phase 1 was delivered by the 0.5 ("Guided first use") and 0.6 ("Modelling made easier") releases.

| Task | Already in 0.6.0 | Gap found |
| --- | --- | --- |
| 0.7.01 Main layout | Three-step side menu (build, structural analysis, state and scenario analysis), basic and advanced mode, landing page with a route into the Network tab, Inspector beside the canvas. | No route from the landing page to a finished map for a user who wants to look before building. |
| 0.7.02 Design tokens | Brand colours (lagoon, coral, ink), type scale and fonts as Tailwind theme tokens in `src/index.css`; one house style for charts and tables; shared `Btn` component. | No shared keyboard focus style: many buttons and links showed no visible focus. |
| 0.7.03 Concept editing | Inspector and Model editor, module chips, New effect and New cause, search, copy and paste. | Problems such as an empty or duplicate name were reported only in the Model check panel, away from the field that fixes them. |
| 0.7.04 Relationship editing | Plain-language sentence, Increases or Decreases, strength presets, delay, reverse direction. | Weight 0, a relationship from a concept to itself (possible through the Model editor) and a duplicate pair were not shown at the point of edit. Toggle buttons did not expose their state to screen readers. |
| 0.7.05 Undo and redo | Undo and redo for adding, deleting, moving, arranging, reversing and preset weights on the Network tab. | Typing in a field (names, definitions, modules, start values, descriptions), the fine weight slider and every edit in the Model editor could not be undone. Ctrl+Z did nothing outside the Network tab. |
| 0.7.06 Tooltips and inline help | Tooltips on most controls, hints under the canvas, plain-language Inspector texts, Help menu with shortcuts. | No structural gap found; small additions below. |
| 0.7.07 Onboarding and examples | Getting started guide that follows the model, the Meinweg game, the peat meadow worked example (backcasting). | No ready-made example model for a first-time user outside the backcasting tab. |

## What this change adds

**Undo and redo for every edit (0.7.05).** Every change to a concept or relationship field is now
undoable, on the Network tab and in the Model editor. Typing in one field is a single undo step: keystrokes
in the same field that follow each other within 1.5 s are merged, so one Undo restores the whole previous
name rather than one letter. Where a control already recorded a step before calling the update, no empty
second step is added. The Model editor has Undo and Redo buttons, and Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z work
there when the cursor is not in a text field. The rules are in `src/editHistory.js` and tested in
`tests/test_edit_history.mjs` (17 checks).

**Checks at the point of edit (0.7.03, 0.7.04).** The Inspector and an opened Model editor row now show the
problems of the element being edited: no name, the default "New concept" name, a name used twice (ignoring
case and spaces), a concept without any relationship, weight 0, a relationship from a concept to itself, a
relationship to a concept that no longer exists, and a second relationship in the same direction. The "not
connected" check is left out when only part of the model is shown, since a link may run outside the view.
Checks are in `src/elementChecks.js`, tested in `tests/test_element_checks.mjs` (15 checks). The Increases
and Decreases buttons and the strength presets now report their state (`aria-pressed`).

**An example model for first use (0.7.07, flagship 5.4).** "Local food system (example)" has nine concepts in
five modules, fourteen relationships with a one-line explanation each, a reinforcing loop between local
production and farm income, and two scenarios (baseline and a stronger local food policy). It opens as a new
model, never replacing work in progress, from the landing page, from Your models and from the Getting
started guide. Its name marks it as an example, and the note shown when it opens and the scenario description
state that all values are illustrative and not empirical findings. A Dutch version is used when the interface is in Dutch.
`tests/test_example_models.mjs` (18 checks) verifies that it imports without repairs, raises no warnings,
settles in both scenarios, tells the intended story (the policy raises production, income and demand and
lowers imports, at the cost of higher food prices), and that the Dutch version gives identical results.

**Focus style (0.7.02).** One visible keyboard focus ring in the brand colour for every control without a
focus style of its own (`:focus-visible`, WCAG 2.2 success criteria 2.4.7 and 2.4.11). Mouse clicks do not
show it.

**Texts (0.7.06).** All new texts have Dutch translations (`npm run i18n:check` reports none missing), and
the Increases and Decreases buttons are now translated.

## Not done in this change

- **Layout redesign (0.7.01).** The roadmap asks for the design to be validated with users before
  implementation (section 5.1). The 0.6 layout already has the canvas, concept list and properties panel the
  roadmap proposes, so further change should follow the phase 1 baseline usability test rather than precede
  it.
- **Baseline measurements (section 7).** Time to a first model, time to a first simulation and unassisted
  task success need moderated sessions with first-time users. A short protocol could reuse the workshop
  handouts.
- **A full component library (0.7.02).** Grey tones are still mixed (`slate` and `neutral`). Unifying them
  touches most of the interface and fits better with the phase 4 accessibility review.
- Undo covers concepts and relationships, not scenarios or settings, as before.

## Text for the 0.7 update chapters

*User manual.* Every change to a concept or relationship can now be undone with Undo (Ctrl+Z) and redone
with Redo (Ctrl+Y), on the Network tab and in the Model editor. Typing in one field counts as one change.
When a concept or relationship has a problem, such as a missing or duplicate name or a weight of 0, a short
note appears beside its fields in the Inspector and in the Model editor. New users can open a small example
model of a local food system from the start page, from Your models or from the Getting started guide; its
values are illustrative and invented for learning.

*Methodological annex.* The example model is a teaching device with invented weights, not a calibrated
model. Its two scenarios use the default settings (tanh, lambda 1, relative update rule, threshold 0.001,
at most 100 iterations) and both converge. The automated tests pin its qualitative result, not its numbers.
