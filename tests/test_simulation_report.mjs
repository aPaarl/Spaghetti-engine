// Reading simulation runs (src/simulationReport.js, 0.7 phase 2: tasks 0.7.08 to 0.7.13).
// Run from the project folder:  node tests/test_simulation_report.mjs
// The run objects here are built by hand in the shape simulate() returns; the
// engine itself is tested in the other files.
import {
  settingsSnapshot, describeSettings, settingsDifferences, runStatus, statusLabel, statusExplain, isSteady,
  changeSeries, valuesAt, mostChangingConcepts, compareRuns, scenarioInputs, inputKindsText, responseShape,
  contractionRatio, unheldDrivers,
} from "../src/simulationReport.js";
import { createRequire } from "node:module";
import { LOCAL_FOOD, examplePayload } from "../src/exampleModels.js";
const engine = createRequire(import.meta.url)("./engine.cjs");

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };
const run = (rows, extra = {}) => ({
  series: rows.map((values, iteration) => ({ iteration, values })),
  final: rows[rows.length - 1], converged: false, diverged: false, iterationsRun: rows.length - 1, lastDelta: 0.1, ...extra,
});

// settings
const def = settingsSnapshot({});
ok(def.squashFunction === "tanh" && def.lambda === 1 && def.updateRule === "relative" && def.mode === "synchronous" && def.maxIterations === 100 && def.convergenceThreshold === 0.001,
  "the snapshot fills in the defaults the engine uses");
ok(settingsSnapshot({ squashFunction: "linear", lambda: 3 }).lambda === null, "steepness is not recorded when it has no effect");
ok(describeSettings(def).every((r) => r.label && r.value && r.explain.length > 20), "every setting is described with a plain explanation");
ok(!describeSettings(settingsSnapshot({ squashFunction: "trivalent" })).some((r) => r.key === "lambda"), "no steepness row for a step function");
const diff = settingsDifferences(def, settingsSnapshot({ lambda: 2, maxIterations: 200 }));
ok(diff.map((d) => d.key).sort().join() === "lambda,maxIterations", "the differences list exactly the settings that changed");
ok(diff.find((d) => d.key === "lambda").before === "1" && diff.find((d) => d.key === "lambda").after === "2", "with the value before and after");
ok(settingsDifferences(def, settingsSnapshot({})).length === 0, "identical settings give no differences");

// status
const settled = run([{ a: 0 }, { a: 0.5 }, { a: 0.6 }, { a: 0.6005 }], { converged: true });
ok(runStatus(settled).kind === "settled" && runStatus(settled).iterations === 3, "a converged run is settled, with its iteration count");
ok(isSteady(runStatus(settled)), "and its end values may be read as a steady state");
const cyc = run(Array.from({ length: 30 }, (_, i) => ({ a: i % 2 ? 0.8 : -0.8, b: 0.1 })));
const st = runStatus(cyc);
ok(st.kind === "cycle" && st.period === 2, "a run flipping between two states is a cycle of period 2");
ok(!isSteady(st), "a cycle is not a steady state");
const cyc3 = run(Array.from({ length: 40 }, (_, i) => ({ a: [0.1, 0.5, -0.4][i % 3] })));
ok(runStatus(cyc3).period === 3, "a period-3 cycle is recognised");
const drift = run(Array.from({ length: 101 }, (_, i) => ({ a: i / 100 })));
ok(runStatus(drift).kind === "not-settled", "a run still changing at the cap has not settled");
ok(runStatus(run([{ a: 0 }, { a: 2000 }], { diverged: true })).kind === "diverged", "a run that ran away is reported as diverged");
ok(runStatus(null) === null, "no run, no status");
ok(statusLabel(runStatus(settled)) === "Settled after 3 iterations", "the label reads in plain words");
ok(statusLabel(st) === "Repeats every 2 iterations" && /not a steady state/.test(statusExplain(st)), "a cycle is labelled and its end values flagged");
ok(/Max iterations/.test(statusExplain(runStatus(drift))), "an unsettled run says what to try");

// iterations
const cs = changeSeries(settled.series);
ok(cs.length === 3 && Math.abs(cs[0].change - 0.5) < 1e-9 && Math.abs(cs[1].change - 0.1) < 1e-9, "the change per iteration is the largest change of any concept");
ok(valuesAt(settled, 1).a === 0.5 && valuesAt(settled, 99).a === 0.6005 && valuesAt(settled, -3).a === 0, "values at an iteration hold the last state after the run ended");
const concepts = [{ id: "a", name: "A", initialValue: 0 }, { id: "b", name: "B", initialValue: 0.2 }, { id: "c", name: "C", initialValue: 0 }];
const r1 = run([{ a: 0, b: 0, c: 0 }, { a: 0.9, b: 0.1, c: 0 }], { converged: true });
const r2 = run([{ a: 0, b: 0, c: 0 }, { a: 0.9, b: 0.1, c: 0.4 }], { converged: true });
ok(mostChangingConcepts([r1, r2], concepts, 2).map((c) => c.id).join() === "a,c", "the concepts that change most come first");

// comparing
const cmp = compareRuns(r1, r2, concepts);
ok(cmp.rows[0].id === "c" && Math.abs(cmp.rows[0].delta - 0.4) < 1e-9, "the comparison is sorted by the size of the change");
ok(cmp.up === 1 && cmp.down === 0 && cmp.same === 2, "and counts what went up, down or stayed");

// scenario inputs
const edges = [{ id: "e1", source: "a", target: "b", weight: 0.5 }];
const sc = {
  initialOverrides: { a: 1, b: -0.3, gone: 1 }, lockedConcepts: { a: 1, c: 0.5 },
  timing: { c: { start: 5, duration: 0, ramp: 0 } }, weightOverrides: { e1: 0.9 },
};
const inp = scenarioInputs(sc, concepts, edges);
ok(inp.held.map((h) => h.id).join() === "a,c", "held concepts are listed");
ok(inp.held.find((h) => h.id === "c").timing.start === 5 && inp.held.find((h) => h.id === "a").timing === null, "with their timing where one is set");
ok(inp.starts.length === 1 && inp.starts[0].id === "b" && inp.starts[0].model === 0.2, "a starting value is listed once, not again for a held concept, with the model's own value");
ok(inp.weights.length === 1 && inp.weights[0].value === 0.9 && inp.weights[0].model === 0.5, "weight overrides are listed against the model weight");
ok(inp.kinds.join() === "starts,held,timing,weights", "the kinds of change are named");
ok(scenarioInputs({}, concepts, edges).kinds.length === 0 && /nothing/.test(inputKindsText([])), "an empty scenario says it changes nothing");

// response shapes
ok(responseShape([0.1, 0.11, 0.1, 0.12]) === "flat", "a flat response");
ok(responseShape([-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]) === "rises", "a steady rise");
ok(responseShape([0.5, 0.3, 0.1, -0.1, -0.3]) === "falls", "a steady fall");
ok(responseShape([0, 0, 0, 0, 0.01, 0.6, 0.62, 0.63, 0.63, 0.64]) === "threshold", "most change in one step is a threshold");
ok(responseShape([0, 0.3, 0.5, 0.3, 0]) === "reverses", "up then down is a reversal");
ok(responseShape([0, 0.2, 0.19, 0.4, 0.6]) === "rises", "a tiny wobble against a clear trend is not a reversal");

// slowly settling runs (ported from the run diagnostics of PR #25)
ok(Math.abs(contractionRatio([0.5, 0.25, 0.125]) - 0.5) < 1e-12 && contractionRatio([0.1]) === null, "the step ratio of a halving sequence is 0.5; one step gives none");
{
  const S = engine.DEFAULT_SETTINGS;
  const C = (id, v = 0) => ({ id, name: id.toUpperCase(), initialValue: v });
  const cs = [C("a", 0.8), C("b")], es = [{ id: "ab", source: "a", target: "b", weight: 0.5 }];
  const held = { ...engine.BASELINE_SCENARIO, lockedConcepts: { a: 0.8 } };
  const r = engine.simulate(cs, es, held, S);
  ok(runStatus(r, S.convergenceThreshold, { drivers: unheldDrivers(cs, es, held) }).kind === "settled", "a held driver feeding one concept settles cleanly");
  ok(unheldDrivers(cs, es, held).length === 0, "a held driver is not listed as drifting");
  const p = examplePayload(LOCAL_FOOD, S);
  const rb = engine.simulate(p.concepts, p.edges, p.scenarios[0], S);
  const drivers = unheldDrivers(p.concepts, p.edges, p.scenarios[0]);
  const sb = runStatus(rb, S.convergenceThreshold, { drivers });
  ok(rb.converged && sb.kind === "slow" && sb.residual > 0.01, `the example baseline meets the threshold but is flagged as settling slowly (at least ${sb.residual?.toFixed(3)} still to move)`);
  ok(drivers.map((c) => c.id).sort().join() === "fuel,policy", "its two unheld drivers are named");
  ok(/Fuel price/.test(statusExplain(sb)) && /Local food policy/.test(statusExplain(sb)), "and the explanation names them");
  const tight = engine.simulate(p.concepts, p.edges, p.scenarios[0], { ...S, convergenceThreshold: 1e-5, maxIterations: 3000 });
  const moved = Math.max(...Object.keys(rb.final).map((k) => Math.abs(tight.final[k] - rb.final[k])));
  ok(moved > sb.residual, `a tighter run does move further (${moved.toFixed(2)}), so the estimate is a lower bound`);
  ok(!isSteady(sb) && /Settled slowly/.test(statusLabel(sb)), "a slowly settling run is not read as a steady state");
  ok(unheldDrivers(p.concepts, p.edges, p.scenarios[1]).map((c) => c.id).join() === "fuel", "in the policy scenario only the fuel price is unheld");
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
