// ============================================================================
// Checks for one concept or relationship, shown where it is edited (0.7.03/04)
// ============================================================================
// The Model check panel lists the problems of the whole model. These checks
// cover the same everyday mistakes for the one element that is open in the
// Inspector, so the warning appears at the point of edit, next to the field
// that fixes it. Each issue is { id, level: "warn" | "step", text }.
import { t as tr } from "./i18n.js";

export const DEFAULT_NAME = /^New concept \d+$/;

/**
 * Issues for concept `c`. `concepts` and `edges` are the whole model;
 * `partialView` is true when only part of the model is shown, in which case
 * the "not connected" check is left out (a link may run outside the view).
 */
export function conceptIssues(c, concepts, edges, { partialView = false } = {}) {
  if (!c) return [];
  const issues = [];
  const name = (c.name || "").trim();
  if (!name) {
    issues.push({ id: "empty-name", level: "warn", text: tr("This concept has no name. Tables, figures and exports will show it as a blank.") });
  } else if (DEFAULT_NAME.test(name)) {
    issues.push({ id: "default-name", level: "step", text: tr("Still called \"New concept\". Type a name that can go up or down, such as \"Groundwater level\".") });
  }
  if (name) {
    const k = name.toLowerCase();
    if (concepts.some((o) => o.id !== c.id && (o.name || "").trim().toLowerCase() === k)) {
      issues.push({ id: "duplicate-name", level: "warn", text: tr("Another concept has the same name. Rename one of them, or delete it if it is a copy.") });
    }
  }
  if (!partialView && concepts.length > 1 && !edges.some((e) => e.source === c.id || e.target === c.id)) {
    issues.push({ id: "isolated", level: "step", text: tr("Not connected yet. Without a relationship this concept never changes in a simulation.") });
  }
  return issues;
}

/** Issues for relationship `e`. */
export function edgeIssues(e, concepts, edges) {
  if (!e) return [];
  const issues = [];
  if (!Number.isFinite(e.weight) || Math.abs(e.weight) < 1e-9) {
    issues.push({ id: "zero-weight", level: "warn", text: tr("Weight 0 means no effect, so this relationship does nothing. Choose Increases or Decreases and a strength.") });
  }
  if (e.source === e.target) {
    issues.push({ id: "self-loop", level: "warn", text: tr("This relationship points from a concept to itself.") });
  }
  const ids = new Set(concepts.map((c) => c.id));
  if (!ids.has(e.source) || !ids.has(e.target)) {
    issues.push({ id: "dangling", level: "warn", text: tr("One end of this relationship is not a concept in the model.") });
  }
  if (edges.some((o) => o.id !== e.id && o.source === e.source && o.target === e.target)) {
    issues.push({ id: "duplicate-edge", level: "warn", text: tr("There is a second relationship between the same two concepts in the same direction. Their effects add up; delete one unless that is intended.") });
  }
  return issues;
}
