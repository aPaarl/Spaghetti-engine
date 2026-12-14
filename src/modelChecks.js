// ============================================================================
// Model validation warnings about simulation behaviour (0.7 phase 3, 0.7.18)
// ============================================================================
// The Model check (in SpaghettiEngine.jsx) looks at how the map is drawn:
// names, connections, modules. These checks look at what the map will do in a
// simulation under the current settings, so that a surprising result can be
// understood before it is read as a finding. Tested in
// tests/test_model_checks.mjs. Each issue has the shape the Model check uses:
// { id, level: "warn" | "tip", title, text, concepts? }.
import { t as tr } from "./i18n.js";

/** Above this summed absolute input weight a bounded curve is mostly at -1 or +1. */
export const SATURATION_SUM = 3;

const names = (cs, max = 4) => cs.slice(0, max).map((c) => c.name || "(unnamed)").join(", ") + (cs.length > max ? ", ..." : "");

export function simulationChecks(concepts, edges, settings = {}) {
  const issues = [];
  if (concepts.length < 2 || !edges.length) return issues;
  const squash = settings.squashFunction ?? "tanh";
  const bounded = squash !== "linear";
  const relative = (settings.updateRule ?? "relative") !== "absolute";
  const hasInput = new Set(edges.map((e) => e.target));
  const roots = concepts.filter((c) => !hasInput.has(c.id) && edges.some((e) => e.source === c.id));

  // 1. Drivers that are not held drift (relative rule) or vanish (absolute rule).
  const startedRoots = roots.filter((c) => Math.abs(c.initialValue ?? 0) > 1e-9);
  if (relative && bounded && squash !== "trivalent" && startedRoots.length) {
    issues.push({
      id: "sim-drifting-drivers", level: "tip",
      title: tr("Starting values of driving concepts fade during a run"),
      text: tr("{names} start away from 0, but nothing acts on them. Under the relative update rule they slowly lose their starting value, so runs settle slowly and the result depends on when the run stops. To keep a driver at a value, hold it in a scenario.", { names: names(startedRoots) }),
      concepts: startedRoots.map((c) => c.id),
    });
  }
  if (!relative && roots.length) {
    issues.push({
      id: "sim-absolute-drivers", level: "warn",
      title: tr("Driving concepts fall to 0 under the absolute update rule"),
      text: tr("{names} have no incoming relationships. Under the absolute rule a concept's value comes only from its inputs, so these fall to 0 after the first iteration unless a scenario holds them.", { names: names(roots) }),
      concepts: roots.map((c) => c.id),
    });
  }

  // 2. Saturation: inputs so strong that a bounded curve is nearly always at an end.
  if (bounded) {
    const sum = new Map();
    edges.forEach((e) => sum.set(e.target, (sum.get(e.target) || 0) + Math.abs(e.weight || 0)));
    const sat = concepts.filter((c) => (sum.get(c.id) || 0) >= SATURATION_SUM);
    if (sat.length) {
      issues.push({
        id: "sim-saturation", level: "tip",
        title: tr("Some concepts have very strong combined inputs"),
        text: tr("The incoming weights of {names} add up to {s} or more. Such a concept tends to sit near -1 or +1, so scenarios may hardly change it. If that is not intended, use weaker weights.", { names: names(sat), s: SATURATION_SUM }),
        concepts: sat.map((c) => c.id),
      });
    }
  }

  // 3. No squashing function and a reinforcing loop: the run may run away.
  if (!bounded && hasReinforcingLoop(concepts, edges)) {
    issues.push({
      id: "sim-linear-loop", level: "warn",
      title: tr("Without a squashing function a reinforcing loop can run away"),
      text: tr("The model has at least one reinforcing feedback loop and no squashing function is used, so values may grow without limit. Such runs are stopped and marked as diverged."),
    });
  }

  // 4. Results that are not reproducible.
  if ((settings.mode ?? "synchronous") === "asynchronous") {
    issues.push({
      id: "sim-async", level: "tip",
      title: tr("Asynchronous updating: results differ between runs"),
      text: tr("Concepts update in a random order, so the same model can give different results each time. For a result to report, use synchronous updating or repeat the run and report the spread."),
    });
  }
  return issues;
}

/** True when some directed cycle has a positive product of weights. */
export function hasReinforcingLoop(concepts, edges, maxLen = 8) {
  const out = new Map(concepts.map((c) => [c.id, []]));
  edges.forEach((e) => { if (out.has(e.source) && e.weight) out.get(e.source).push(e); });
  let found = false, budget = 200000;
  const ids = concepts.map((c) => c.id);
  const order = new Map(ids.map((id, i) => [id, i]));
  const visit = (start, node, sign, depth, onPath) => {
    if (found || --budget < 0 || depth > maxLen) return;
    for (const e of out.get(node) || []) {
      const s = sign * Math.sign(e.weight);
      if (e.target === start) { if (s > 0) { found = true; return; } continue; }
      // each cycle is found from its smallest-index concept only
      if (onPath.has(e.target) || (order.get(e.target) ?? -1) < order.get(start)) continue;
      onPath.add(e.target);
      visit(start, e.target, s, depth + 1, onPath);
      onPath.delete(e.target);
    }
  };
  for (const id of ids) { visit(id, id, 1, 1, new Set([id])); if (found) break; }
  return found;
}
