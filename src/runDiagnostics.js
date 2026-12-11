// ============================================================================
// Run diagnostics: convergence, settings and scenario content (0.7.10, 0.7.11, 0.7.13)
// ============================================================================
// Pure functions that describe one simulation run so that the result can be
// read with its status and its configuration beside it. Tested in
// tests/test_run_diagnostics.mjs.
//
// Why "slowly settling" exists. simulate() stops once the largest change in
// one iteration falls below the convergence threshold. That test cannot tell
// a run that has arrived from one that is still creeping: when each step is
// almost as large as the one before (a ratio near 1), many small steps can
// still add up to a large move. This happens, for example, with the relative
// update rule A(t+1) = f(A(t) + sum), where a concept that nothing acts on and
// that is not held loses its starting value only very slowly under tanh. The
// diagnostic extrapolates the remaining movement from the last steps, as a
// geometric series, and flags the run when that estimate is large. The
// estimate is a lower bound when the steps shrink more slowly than
// geometrically, which is the usual case near a fixed point where f' = 1.
import { t as tr } from "./i18n.js";

/** Remaining movement above which a converged run is flagged as still drifting. */
export const DRIFT_TOLERANCE = 0.01;

/** Largest change of any concept, iteration by iteration (index 0 is 0). */
export function stepSizes(series) {
  return series.map((s, i) => {
    if (!i) return 0;
    const prev = series[i - 1].values;
    let m = 0;
    for (const k of Object.keys(s.values)) m = Math.max(m, Math.abs(s.values[k] - (prev[k] ?? 0)));
    return m;
  });
}

/** Geometric mean of the ratio between successive step sizes over the last `window` steps, or null. */
export function contractionRatio(steps, window = 5) {
  const tail = steps.slice(1).slice(-(window + 1));
  const ratios = [];
  for (let i = 1; i < tail.length; i++) if (tail[i - 1] > 0 && tail[i] > 0) ratios.push(tail[i] / tail[i - 1]);
  if (!ratios.length) return null;
  return Math.exp(ratios.reduce((s, r) => s + Math.log(r), 0) / ratios.length);
}

/** The shortest period (1 to 4) with which the last states repeat within `threshold`, or 0. */
export function cyclePeriod(series, threshold) {
  const last = series[series.length - 1];
  if (!last) return 0;
  const ids = Object.keys(last.values);
  for (let p = 1; p <= 4; p++) {
    const b = series[series.length - 1 - p];
    if (!b) continue;
    if (ids.every((id) => Math.abs(last.values[id] - (b.values[id] ?? 0)) < threshold)) return p;
  }
  return 0;
}

/**
 * Concepts that keep their value only because they are held: those with no
 * incoming relationship, not locked by the scenario, and starting away from
 * 0. Under the relative update rule with a bounded curve they drift towards
 * 0 during a run, so a reader should know which ones they are.
 */
export function unheldDrivers(concepts, edges, scenario = null) {
  const hasInput = new Set(edges.map((e) => e.target));
  const locked = scenario?.lockedConcepts || {};
  const start = (c) => scenario?.initialOverrides?.[c.id] ?? c.initialValue ?? 0;
  return concepts.filter((c) => !hasInput.has(c.id) && locked[c.id] === undefined && Math.abs(start(c)) > 1e-9);
}

/**
 * The status of a run: "settled", "slow" (met the threshold while still
 * drifting), "cycle", "not-settled" or "diverged", with the numbers behind it
 * and a short explanation.
 */
export function assessRun(result, settings = {}, { drivers = [] } = {}) {
  const threshold = settings.convergenceThreshold ?? 0.001;
  const cap = settings.maxIterations ?? 100;
  const series = result?.series || [];
  const steps = stepSizes(series);
  const lastChange = steps.length > 1 ? steps[steps.length - 1] : 0;
  const ratio = contractionRatio(steps);
  const iterations = result?.iterationsRun ?? Math.max(0, series.length - 1);
  const base = { iterations, cap, threshold, lastChange, ratio, residual: null, period: 0, hitCap: !result?.converged && !result?.diverged && iterations >= cap };
  const relative = settings.updateRule !== "absolute" && settings.squashFunction !== "linear";
  const driverNote = relative && drivers.length
    ? ` ${tr("Concepts that nothing acts on and that are not held slowly lose their starting value under the relative update rule:")} ${drivers.map((c) => c.name).join(", ")}. ${tr("Holding them (a scenario lock) keeps them in place.")}`
    : "";

  if (result?.diverged) {
    return { ...base, status: "diverged", label: tr("Diverged"), tone: "bad", text: tr("Activation grew without bound and the run was stopped. Its final values are where it stopped, not a steady state.") };
  }
  if (result?.converged) {
    const residual = ratio !== null && ratio < 1 ? (lastChange * ratio) / (1 - ratio) : Infinity;
    if (residual > DRIFT_TOLERANCE) {
      const est = Number.isFinite(residual) ? residual.toFixed(2) : null;
      return {
        ...base, residual, status: "slow", label: tr("Settled slowly"), tone: "warn",
        text: (est
          ? tr("The run met the convergence threshold, but each step was still about {pct}% of the one before. Extrapolating, the concepts may still move by about {est} or more.", { pct: Math.round(ratio * 100), est })
          : tr("The run met the convergence threshold, but the steps were not getting smaller, so the concepts may still move."))
          + " " + tr("Re-run with a smaller threshold and more iterations to check that the result holds.") + driverNote,
      };
    }
    return { ...base, residual, status: "settled", label: tr("Settled"), tone: "good", text: tr("Every concept stopped changing within the convergence threshold, and the last steps were shrinking quickly.") };
  }
  const period = cyclePeriod(series, threshold);
  if (period) {
    return { ...base, period, status: "cycle", label: tr("Repeating cycle"), tone: "warn", text: tr("The run settled into a cycle of {n} iterations instead of a fixed point. Its final values are one moment in that cycle.", { n: period }) };
  }
  return {
    ...base, status: "not-settled", label: tr("Did not settle"), tone: "bad",
    text: tr("The run stopped at the iteration limit ({cap}) before every concept stopped changing. Its final values are where it stopped, not a steady state. Raise the iteration limit or check the model for strong reinforcing loops.", { cap }) + driverNote,
  };
}

/** The settings that change simulation results, in a fixed order with labels. */
export const RESULT_SETTINGS = [
  ["squashFunction", "Transfer function"],
  ["lambda", "Steepness (λ)"],
  ["updateRule", "Update rule"],
  ["mode", "Update mode"],
  ["convergenceThreshold", "Convergence threshold"],
  ["maxIterations", "Iteration limit"],
];

/** A record of how a result was produced, stored next to it. */
export function runRecord(settings, { scenario = null, startFrom = "model", at = Date.now() } = {}) {
  const s = {};
  RESULT_SETTINGS.forEach(([k]) => { if (settings?.[k] !== undefined) s[k] = settings[k]; });
  return { at, settings: s, startFrom, scenario: scenario ? scenarioChanges(scenario) : null };
}

/**
 * The settings that differ between run records, as [key, label, values[]].
 * Used to disclose when compared results were not produced under the same
 * configuration (roadmap risk "scenario comparisons are misleading").
 */
export function settingDifferences(records) {
  const rs = records.filter((r) => r?.settings);
  if (rs.length < 2) return [];
  return RESULT_SETTINGS
    .map(([k, label]) => [k, label, rs.map((r) => r.settings[k])])
    .filter(([, , vals]) => vals.some((v) => v !== vals[0]));
}

/**
 * What a scenario changes, by kind (roadmap 5.3: the interface must state
 * whether a scenario changes structure, weights, initial conditions or
 * simulation parameters). Scenarios never change the structure or the
 * settings in this tool, so those are always 0, stated rather than implied.
 */
export function scenarioChanges(scenario) {
  const locked = Object.keys(scenario?.lockedConcepts || {});
  const timed = Object.keys(scenario?.timing || {}).filter((id) => locked.includes(id));
  const starts = Object.keys(scenario?.initialOverrides || {}).filter((id) => !locked.includes(id));
  return {
    held: locked.length - timed.length,
    timed: timed.length,
    startValues: starts.length,
    weights: Object.keys(scenario?.weightOverrides || {}).length,
    structure: 0,
    settings: 0,
  };
}

/** A one-line description of scenarioChanges(), for a legend. */
export function describeChanges(ch) {
  const parts = [];
  const n = (k, one, many) => (ch[k] ? `${ch[k]} ${ch[k] === 1 ? tr(one) : tr(many)}` : null);
  [n("held", "concept held", "concepts held"), n("timed", "timed intervention", "timed interventions"), n("startValues", "start value changed", "start values changed"), n("weights", "weight changed", "weights changed")]
    .forEach((p) => { if (p) parts.push(p); });
  return parts.length ? parts.join(", ") : tr("no changes (the model as it is)");
}
