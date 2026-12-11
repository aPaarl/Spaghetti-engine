// Run diagnostics: convergence status, settings record and scenario content (src/runDiagnostics.js).
// Run from the project folder:  node tests/test_run_diagnostics.mjs
import { createRequire } from "node:module";
import { assessRun, stepSizes, contractionRatio, cyclePeriod, unheldDrivers, runRecord, settingDifferences, scenarioChanges, describeChanges } from "../src/runDiagnostics.js";
import { LOCAL_FOOD, examplePayload } from "../src/exampleModels.js";
const engine = createRequire(import.meta.url)("./engine.cjs");
const S = engine.DEFAULT_SETTINGS;

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };
const C = (id, v = 0) => ({ id, name: id.toUpperCase(), initialValue: v });
const E = (s, t, w) => ({ id: `${s}${t}`, source: s, target: t, weight: w });
const run = (cs, es, sc = engine.BASELINE_SCENARIO, st = S) => engine.simulate(cs, es, sc, st);

// building blocks
const series = [0, 0.5, 0.75, 0.875].map((v, i) => ({ iteration: i, values: { a: v } }));
ok(stepSizes(series).map((x) => x.toFixed(3)).join() === "0.000,0.500,0.250,0.125", "step sizes are the largest change per iteration");
ok(Math.abs(contractionRatio(stepSizes(series)) - 0.5) < 1e-12, "the ratio of a halving sequence is 0.5");
ok(contractionRatio([0, 0.1]) === null, "one step gives no ratio");
const flip = [1, -1, 1, -1, 1].map((v, i) => ({ iteration: i, values: { a: v } }));
ok(cyclePeriod(flip, 0.001) === 2, "a two-step flip is a cycle of period 2");

// 1. A fast, clean fixed point is "settled".
{
  const cs = [C("a", 0.8), C("b")], es = [E("a", "b", 0.5)];
  const sc = { ...engine.BASELINE_SCENARIO, lockedConcepts: { a: 0.8 } };
  const r = run(cs, es, sc);
  const d = assessRun(r, S, { drivers: unheldDrivers(cs, es, sc) });
  ok(r.converged && d.status === "settled", `a held driver feeding one concept settles cleanly (ratio ${d.ratio?.toFixed(3)})`);
  ok(unheldDrivers(cs, es, sc).length === 0, "a held driver is not listed as drifting");
}

// 2. The example's baseline meets the threshold while its drivers still drift.
{
  const p = examplePayload(LOCAL_FOOD, S);
  const r = run(p.concepts, p.edges, p.scenarios[0]);
  const drivers = unheldDrivers(p.concepts, p.edges, p.scenarios[0]);
  const d = assessRun(r, S, { drivers });
  ok(r.converged, "the simulator reports the example baseline as converged");
  ok(d.status === "slow" && d.residual > 0.01, `the diagnostic flags it as still drifting (ratio ${d.ratio.toFixed(4)}, at least ${d.residual.toFixed(3)} still to move)`);
  ok(drivers.map((c) => c.id).sort().join() === "fuel,policy", "the two unheld drivers are named");
  ok(/Fuel price/.test(d.text) && /Local food policy/.test(d.text), "and the explanation names them");
  // the warning is justified: a tighter run does move further
  const tight = run(p.concepts, p.edges, p.scenarios[0], { ...S, convergenceThreshold: 1e-5, maxIterations: 3000 });
  const moved = Math.max(...Object.keys(r.final).map((k) => Math.abs(tight.final[k] - r.final[k])));
  ok(moved > d.residual, `a tighter run moves further (${moved.toFixed(2)}), so the estimate is a lower bound`);
  // the policy scenario holds one driver but not the other
  ok(unheldDrivers(p.concepts, p.edges, p.scenarios[1]).map((c) => c.id).join() === "fuel", "in the policy scenario only the fuel price is unheld");
}

// 3. Stopped at the cap.
{
  const p = examplePayload(LOCAL_FOOD, S);
  const st = { ...S, maxIterations: 10 };
  const d = assessRun(run(p.concepts, p.edges, p.scenarios[0], st), st);
  ok(d.status === "not-settled" && d.hitCap && d.iterations === 10, "a run cut off by the iteration limit is 'did not settle'");
}

// 4. Diverged (no squashing, strong reinforcing loop).
{
  const st = { ...S, squashFunction: "linear" };
  const r = run([C("a", 0.5), C("b", 0.5)], [E("a", "b", 1), E("b", "a", 1)], engine.BASELINE_SCENARIO, st);
  ok(assessRun(r, st).status === "diverged", "a runaway linear run is 'diverged'");
}

// 5. A cycle.
{
  const d = assessRun({ series: flip, converged: false, diverged: false, iterationsRun: 4 }, { convergenceThreshold: 0.001, maxIterations: 4 });
  ok(d.status === "cycle" && d.period === 2, "a repeating state is reported as a cycle with its period");
}

// 6. Settings record and differences.
{
  const a = runRecord(S), b = runRecord({ ...S, lambda: 2 }), c = runRecord({ ...S, extra: "ignored" });
  ok(settingDifferences([a, c]).length === 0, "settings that do not affect results are not recorded");
  const diff = settingDifferences([a, b, c]);
  ok(diff.length === 1 && diff[0][0] === "lambda" && diff[0][2].join() === "1,2,1", "a differing steepness is disclosed with each value");
  ok(settingDifferences([a]).length === 0, "one record has nothing to compare");
}

// 7. What a scenario changes.
{
  const sc = { lockedConcepts: { a: 1, b: 0.5 }, initialOverrides: { a: 1, c: 0.2 }, weightOverrides: { e1: 0.1 }, timing: { b: { start: 3 } } };
  const ch = scenarioChanges(sc);
  ok(ch.held === 1 && ch.timed === 1 && ch.startValues === 1 && ch.weights === 1 && ch.structure === 0 && ch.settings === 0, "held, timed, start values and weights are counted separately");
  ok(describeChanges(ch) === "1 concept held, 1 timed intervention, 1 start value changed, 1 weight changed", "and described in one line");
  ok(describeChanges(scenarioChanges(engine.BASELINE_SCENARIO)) === "no changes (the model as it is)", "the baseline changes nothing");
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
