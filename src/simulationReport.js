// ============================================================================
// Reading simulation runs (0.7 phase 2: roadmap tasks 0.7.08 to 0.7.13)
// ============================================================================
// Pure functions behind the simulation dashboard on the Scenarios & Simulation
// tab, so the rules can be tested without React. A "run" is the object
// simulate() returns: { series: [{ iteration, values }], final, converged,
// diverged, lastDelta, iterationsRun }.
import { t as tr } from "./i18n.js";

// ---- settings -------------------------------------------------------------

/** The settings that decide a run's outcome, with defaults filled in. */
export function settingsSnapshot(settings = {}) {
  const squash = settings.squashFunction ?? "tanh";
  return {
    squashFunction: squash,
    // steepness has no effect on a step function or on no squashing at all
    lambda: squash === "trivalent" || squash === "linear" ? null : (settings.lambda ?? 1),
    updateRule: settings.updateRule ?? "relative",
    mode: settings.mode ?? "synchronous",
    maxIterations: settings.maxIterations ?? 100,
    convergenceThreshold: settings.convergenceThreshold ?? 0.001,
  };
}

const SQUASH_NAMES = () => ({
  tanh: tr("Hyperbolic tangent"), sigmoid: tr("Sigmoid"), trivalent: tr("Trivalent (step)"), linear: tr("None (linear, unbounded)"),
});

/** One row per setting: label, value in words, and what it means. */
export function describeSettings(snap) {
  const s = snap || settingsSnapshot();
  return [
    { key: "squashFunction", label: tr("Squashing function"), value: SQUASH_NAMES()[s.squashFunction] || s.squashFunction,
      explain: s.squashFunction === "linear"
        ? tr("No squashing: values are not kept between -1 and +1, so a model whose feedback amplifies itself runs away.")
        : tr("Keeps every concept's value between -1 and +1 by bending large inputs flat.") },
    ...(s.lambda === null ? [] : [{ key: "lambda", label: tr("Steepness (lambda)"), value: String(s.lambda),
      explain: tr("How sharply a concept responds to its inputs. Higher values push concepts towards -1 or +1; low values can make every concept fade to 0.") }]),
    { key: "updateRule", label: tr("Update rule"), value: s.updateRule === "absolute" ? tr("Absolute (from inputs only)") : tr("Relative (adds to current state)"),
      explain: s.updateRule === "absolute"
        ? tr("A concept's new value comes only from the concepts that influence it.")
        : tr("A concept's new value builds on its own current value plus the influences on it.") },
    { key: "mode", label: tr("Update mode"), value: s.mode === "asynchronous" ? tr("asynchronous") : tr("synchronous"),
      explain: s.mode === "asynchronous"
        ? tr("Concepts update one at a time in a random order, so two runs of the same model can differ.")
        : tr("All concepts update at once from the previous iteration: the same model always gives the same result.") },
    { key: "maxIterations", label: tr("Max iterations"), value: String(s.maxIterations),
      explain: tr("A run stops here even if it has not settled.") },
    { key: "convergenceThreshold", label: tr("Convergence threshold"), value: String(s.convergenceThreshold),
      explain: tr("A run counts as settled once no concept changes by more than this from one iteration to the next.") },
  ];
}

/** The settings that differ between two snapshots: [{ key, label, before, after }]. */
export function settingsDifferences(a, b) {
  if (!a || !b) return [];
  const rowsA = Object.fromEntries(describeSettings(a).map((r) => [r.key, r]));
  const rowsB = Object.fromEntries(describeSettings(b).map((r) => [r.key, r]));
  return Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k]).map((k) => ({
    key: k, label: (rowsA[k] || rowsB[k])?.label || k,
    before: rowsA[k]?.value ?? tr("not used"), after: rowsB[k]?.value ?? tr("not used"),
  }));
}

// ---- run status -----------------------------------------------------------

/** Remaining movement above which a converged run counts as still drifting. */
export const DRIFT_TOLERANCE = 0.01;

/** Geometric mean ratio of successive step sizes over the last `window` steps, or null. */
export function contractionRatio(steps, window = 5) {
  const tail = steps.slice(-(window + 1));
  const ratios = [];
  for (let i = 1; i < tail.length; i++) if (tail[i - 1] > 0 && tail[i] > 0) ratios.push(tail[i] / tail[i - 1]);
  if (!ratios.length) return null;
  return Math.exp(ratios.reduce((a, r) => a + Math.log(r), 0) / ratios.length);
}

/**
 * Concepts that nothing acts on, that the scenario does not hold, and that
 * start away from 0. Under the relative update rule with a bounded curve they
 * lose their starting value only very slowly, which is the usual reason a run
 * meets the threshold while still moving.
 */
export function unheldDrivers(concepts, edges, scenario = null) {
  const hasInput = new Set(edges.map((e) => e.target));
  const locked = scenario?.lockedConcepts || {};
  const start = (c) => scenario?.initialOverrides?.[c.id] ?? c.initialValue ?? 0;
  return concepts.filter((c) => !hasInput.has(c.id) && locked[c.id] === undefined && Math.abs(start(c)) > 1e-9);
}

/**
 * How a run ended, in five kinds the interface keeps apart:
 *  settled     every concept stopped changing (within the threshold), and the
 *              last steps were shrinking quickly
 *  slow        met the threshold, but each step was still almost as large as
 *              the one before; extrapolating the steps as a geometric series
 *              (last step * r / (1 - r)) leaves more than DRIFT_TOLERANCE to
 *              move. The estimate is a lower bound when steps shrink more
 *              slowly than geometrically.
 *  cycle       the run keeps repeating the same few states (period 1 to 8)
 *  not-settled still changing when the iteration cap was reached
 *  diverged    values ran away (only possible without a squashing function)
 */
export function runStatus(run, threshold = 0.001, { drivers = [], relative = true } = {}) {
  if (!run) return null;
  const series = run.series || [];
  const iterations = run.iterationsRun ?? Math.max(0, series.length - 1);
  if (run.converged) {
    const steps = changeSeries(series).map((p) => p.change);
    const last = steps.length ? steps[steps.length - 1] : 0;
    const ratio = contractionRatio(steps);
    const residual = ratio === null ? 0 : ratio < 1 ? (last * ratio) / (1 - ratio) : Infinity;
    if (residual > DRIFT_TOLERANCE) {
      return { kind: "slow", iterations, ratio, residual, drivers: relative ? drivers.map((c) => c.name) : [] };
    }
    return { kind: "settled", iterations, ratio, residual };
  }
  if (run.diverged) return { kind: "diverged", iterations };
  const last = series[series.length - 1];
  const ids = last ? Object.keys(last.values) : [];
  for (let period = 2; period <= 8; period++) {
    // the same state `period` iterations apart, twice in a row
    const a = series[series.length - 1 - period], b = series[series.length - 1 - 2 * period];
    if (!a || !b) break;
    const same = (p, q) => ids.every((id) => Math.abs((p.values[id] ?? 0) - (q.values[id] ?? 0)) < threshold);
    if (same(last, a) && same(a, b)) return { kind: "cycle", iterations, period };
  }
  return { kind: "not-settled", iterations, lastChange: run.lastDelta };
}

/** A short label for a status, such as "Settled after 12 iterations". */
export function statusLabel(st) {
  if (!st) return tr("Not run");
  if (st.kind === "settled") return tr("Settled after {n} iterations", { n: st.iterations });
  if (st.kind === "slow") return tr("Settled slowly ({n} iterations)", { n: st.iterations });
  if (st.kind === "cycle") return tr("Repeats every {p} iterations", { p: st.period });
  if (st.kind === "diverged") return tr("Ran away at iteration {n}", { n: st.iterations });
  return tr("Did not settle within {n} iterations", { n: st.iterations });
}

/** What a status means for reading the results. */
export function statusExplain(st) {
  if (!st) return "";
  if (st.kind === "settled") return tr("The end values are a steady state of the model under this scenario.");
  if (st.kind === "slow") {
    const est = Number.isFinite(st.residual) ? st.residual.toFixed(2) : null;
    return (est
      ? tr("The run met the convergence threshold, but each step was still about {pct}% of the one before. Extrapolating, the concepts may still move by about {est} or more.", { pct: Math.round(st.ratio * 100), est })
      : tr("The run met the convergence threshold, but the steps were not getting smaller, so the concepts may still move."))
      + " " + tr("Re-run with a smaller threshold and more iterations to check that the result holds.")
      + (st.drivers?.length ? ` ${tr("Concepts that nothing acts on and that are not held slowly lose their starting value under the relative update rule:")} ${st.drivers.join(", ")}. ${tr("Holding them (a scenario lock) keeps them in place.")}` : "");
  }
  if (st.kind === "cycle") return tr("The model keeps switching between the same states. The end values are one moment in that cycle, not a steady state; read them with care.");
  if (st.kind === "diverged") return tr("Without a squashing function the values grew without limit. The end values are where the run was stopped, not a result.");
  return tr("The run was still changing when it was stopped. The end values are not a steady state; raise Max iterations, or check the model for strong feedback loops.");
}

/** True when a status allows the end values to be read as a steady state. */
export const isSteady = (st) => st?.kind === "settled";

// ---- iterations -------------------------------------------------------------

/** The largest change of any concept per iteration: [{ iteration, change }], from iteration 1. */
export function changeSeries(series = []) {
  const out = [];
  for (let i = 1; i < series.length; i++) {
    const a = series[i - 1].values, b = series[i].values;
    let m = 0;
    for (const id of Object.keys(b)) m = Math.max(m, Math.abs((b[id] ?? 0) - (a[id] ?? 0)));
    out.push({ iteration: series[i].iteration ?? i, change: m });
  }
  return out;
}

/** The values of a run at iteration t; a run that ended earlier keeps its last values. */
export function valuesAt(run, t) {
  const s = run?.series || [];
  if (!s.length) return {};
  return s[Math.max(0, Math.min(t, s.length - 1))].values;
}

/**
 * The concepts that change most over the runs (largest distance between any
 * two of their values across all iterations of all runs), most first.
 */
export function mostChangingConcepts(runs, concepts, limit = 12) {
  const span = new Map(concepts.map((c) => [c.id, 0]));
  runs.forEach((run) => {
    const s = run?.series || [];
    concepts.forEach((c) => {
      let lo = Infinity, hi = -Infinity;
      s.forEach((p) => { const v = p.values[c.id] ?? 0; if (v < lo) lo = v; if (v > hi) hi = v; });
      if (s.length) span.set(c.id, Math.max(span.get(c.id), hi - lo));
    });
  });
  // a concept that differs between runs at the end also counts
  if (runs.length > 1) concepts.forEach((c) => {
    const ends = runs.map((r) => r?.final?.[c.id] ?? 0);
    span.set(c.id, Math.max(span.get(c.id), Math.max(...ends) - Math.min(...ends)));
  });
  return [...concepts].sort((a, b) => span.get(b.id) - span.get(a.id)).slice(0, limit);
}

// ---- comparing runs ---------------------------------------------------------

/**
 * Concept by concept, how a run ends compared with a reference run.
 * Returns { rows, up, down, same }, rows sorted by the size of the change.
 */
export function compareRuns(reference, run, concepts, eps = 0.05) {
  const rows = concepts.map((c) => {
    const ref = reference?.final?.[c.id] ?? 0, v = run?.final?.[c.id] ?? 0;
    return { id: c.id, name: c.name, reference: ref, value: v, delta: v - ref };
  }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return {
    rows,
    up: rows.filter((r) => r.delta > eps).length,
    down: rows.filter((r) => r.delta < -eps).length,
    same: rows.filter((r) => Math.abs(r.delta) <= eps).length,
  };
}

/**
 * What a scenario changes compared with the model as it is. Scenarios never
 * change the structure (concepts and which relationships exist); they can set
 * starting values, hold concepts, time those holds and override weights.
 */
export function scenarioInputs(scenario, concepts, edges) {
  const name = (id) => concepts.find((c) => c.id === id)?.name ?? id;
  const known = (id) => concepts.some((c) => c.id === id);
  const held = Object.entries(scenario?.lockedConcepts || {}).filter(([id]) => known(id)).map(([id, value]) => {
    const t = scenario?.timing?.[id];
    return { id, name: name(id), value, timing: t && (t.start || t.duration || t.ramp) ? { start: t.start || 0, duration: t.duration || 0, ramp: t.ramp || 0 } : null };
  });
  const heldIds = new Set(held.map((h) => h.id));
  const starts = Object.entries(scenario?.initialOverrides || {})
    .filter(([id]) => known(id) && !heldIds.has(id))
    .map(([id, value]) => ({ id, name: name(id), value, model: concepts.find((c) => c.id === id)?.initialValue ?? 0 }));
  const weights = Object.entries(scenario?.weightOverrides || {}).map(([eid, value]) => {
    const e = edges.find((x) => x.id === eid);
    return e ? { id: eid, label: `${name(e.source)} → ${name(e.target)}`, value, model: e.weight } : null;
  }).filter(Boolean);
  const kinds = [];
  if (starts.length) kinds.push("starts");
  if (held.length) kinds.push("held");
  if (held.some((h) => h.timing)) kinds.push("timing");
  if (weights.length) kinds.push("weights");
  return { starts, held, weights, kinds };
}

/** The kinds of change in words, for "This scenario changes ...". */
export function inputKindsText(kinds) {
  const words = { starts: tr("starting values"), held: tr("concepts held at a value"), timing: tr("when measures start or stop"), weights: tr("relationship weights") };
  if (!kinds.length) return tr("nothing: it runs the model as it is");
  return kinds.map((k) => words[k]).join(", ");
}

// ---- sensitivity --------------------------------------------------------------

/**
 * The shape of a response curve (the settled value of an output at each
 * value of the swept input):
 *  flat      moves by less than eps over the whole range
 *  rises     only goes up (steps smaller than eps/4 are ignored)
 *  falls     only goes down
 *  threshold one direction, but most of the change happens in one fifth of the range
 *  reverses  goes up in one part of the range and down in another
 */
export function responseShape(values, eps = 0.05) {
  const v = values.filter((x) => Number.isFinite(x));
  if (v.length < 2) return "flat";
  if (Math.max(...v) - Math.min(...v) < eps) return "flat";
  const steps = v.slice(1).map((x, i) => x - v[i]);
  const tiny = eps / 4;
  const ups = steps.filter((d) => d > tiny).length, downs = steps.filter((d) => d < -tiny).length;
  if (ups && downs) {
    const upSum = steps.filter((d) => d > 0).reduce((s, d) => s + d, 0);
    const downSum = -steps.filter((d) => d < 0).reduce((s, d) => s + d, 0);
    // a small wobble against a clear trend is not a reversal
    if (Math.min(upSum, downSum) >= eps) return "reverses";
  }
  const total = steps.reduce((s, d) => s + Math.abs(d), 0);
  const sorted = steps.map(Math.abs).sort((a, b) => b - a);
  const k = Math.max(1, Math.round(steps.length / 5));
  const share = sorted.slice(0, k).reduce((s, d) => s + d, 0) / (total || 1);
  if (steps.length >= 5 && share >= 0.6) return "threshold";
  return v[v.length - 1] >= v[0] ? "rises" : "falls";
}

export function responseShapeText(shape) {
  return {
    flat: tr("hardly responds"),
    rises: tr("rises steadily"),
    falls: tr("falls steadily"),
    threshold: tr("changes mostly in one part of the range (a threshold)"),
    reverses: tr("rises in one part of the range and falls in another"),
  }[shape] || shape;
}
