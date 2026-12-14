// The mathematics of simulate() checked against hand calculations and known properties (0.7.19).
// Run from the project folder:  node tests/test_simulation_math.mjs
import { createRequire } from "node:module";
const engine = createRequire(import.meta.url)("./engine.cjs");
const { simulate, DEFAULT_SETTINGS: S, BASELINE_SCENARIO: B } = engine;

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const C = (id, v = 0) => ({ id, name: id, initialValue: v });
const E = (s, t, w, extra = {}) => ({ id: s + t, source: s, target: t, weight: w, ...extra });
const one = (st) => ({ ...S, maxIterations: 1, ...st });

// 1. One update by hand: relative rule A(1) = f(A(0) + sum w A(0)).
{
  const cs = [C("a", 0.5), C("b", 0.2)], es = [E("a", "b", 0.6)];
  const r = simulate(cs, es, B, one({}));
  ok(near(r.series[1].values.b, Math.tanh(0.2 + 0.6 * 0.5)), "relative rule, tanh: b(1) = tanh(0.2 + 0.6 * 0.5)");
  ok(near(r.series[1].values.a, Math.tanh(0.5)), "a concept with no inputs keeps only its own term: a(1) = tanh(0.5)");
  const abs = simulate(cs, es, B, one({ updateRule: "absolute" }));
  ok(near(abs.series[1].values.b, Math.tanh(0.6 * 0.5)) && near(abs.series[1].values.a, 0), "absolute rule: b(1) = tanh(0.3), a(1) = 0");
  const sig = simulate(cs, es, B, one({ squashFunction: "sigmoid", lambda: 2 }));
  ok(near(sig.series[1].values.b, 2 / (1 + Math.exp(-2 * 0.5)) - 1), "bipolar sigmoid with lambda 2: 2 / (1 + e^(-2x)) - 1");
  const lam = simulate(cs, es, B, one({ lambda: 3 }));
  ok(near(lam.series[1].values.b, Math.tanh(3 * 0.5)), "lambda scales the argument of tanh");
  const tri = simulate(cs, es, B, one({ squashFunction: "trivalent" }));
  ok(tri.series[1].values.b === 1 && tri.series[1].values.a === 1, "trivalent maps positive input to 1");
  const lin = simulate(cs, es, B, one({ squashFunction: "linear" }));
  ok(near(lin.series[1].values.b, 0.5), "linear: no squashing, b(1) = 0.2 + 0.3");
}

// 2. Weights add up over several inputs, with their signs.
{
  const cs = [C("a", 1), C("b", 1), C("c", 0)], es = [E("a", "c", 0.4), E("b", "c", -0.7)];
  const r = simulate(cs, es, B, one({ updateRule: "absolute" }));
  ok(near(r.series[1].values.c, Math.tanh(0.4 - 0.7)), "inputs are summed with their signs: tanh(0.4 - 0.7)");
}

// 3. Holding a concept (scenario lock) keeps it fixed every iteration.
{
  const cs = [C("a", 0), C("b", 0)], es = [E("a", "b", 0.8), E("b", "a", -0.9)];
  const sc = { ...B, lockedConcepts: { a: 0.7 } };
  const r = simulate(cs, es, sc, S);
  ok(r.series.every((s) => s.values.a === 0.7), "a held concept stays at its held value throughout the run");
}

// 4. Weight overrides of a scenario replace the model weight.
{
  const cs = [C("a", 1), C("b", 0)], es = [E("a", "b", 0.2)];
  const r = simulate(cs, es, { ...B, weightOverrides: { ab: -0.5 } }, one({ updateRule: "absolute" }));
  ok(near(r.series[1].values.b, Math.tanh(-0.5)), "a scenario weight override is used instead of the model weight");
}

// 5. Bounded curves keep every value in [-1, 1]; zero stays zero without inputs.
{
  const cs = ["a", "b", "c", "d"].map((id, i) => C(id, [0.9, -0.9, 0.5, -0.2][i]));
  const es = [E("a", "b", 1), E("b", "c", 1), E("c", "d", 1), E("d", "a", 1), E("a", "c", 1), E("b", "d", -1)];
  for (const sq of ["tanh", "sigmoid", "trivalent"]) {
    const r = simulate(cs, es, B, { ...S, squashFunction: sq, lambda: 5 });
    ok(r.series.every((s) => Object.values(s.values).every((v) => v >= -1 && v <= 1)), `${sq}: every value stays within [-1, 1]`);
  }
  const zero = simulate([C("a"), C("b")], [E("a", "b", 0.9)], B, S);
  ok(zero.converged && Object.values(zero.final).every((v) => v === 0), "a model starting at 0 with no drivers stays at 0 and settles at once");
}

// 6. Convergence: the run stops once the largest change is below the threshold.
{
  const cs = [C("a", 0.8), C("b", 0)], es = [E("a", "b", 0.5)];
  const r = simulate(cs, es, { ...B, lockedConcepts: { a: 0.8 } }, S);
  const n = r.series.length;
  const last = Math.max(...Object.keys(r.final).map((k) => Math.abs(r.series[n - 1].values[k] - r.series[n - 2].values[k])));
  ok(r.converged && last < S.convergenceThreshold, "converged runs end with a change below the threshold");
  ok(near(r.final.b, Math.tanh(r.final.b + 0.4), 1e-3 * 10), "the end value is (close to) the fixed point b = tanh(b + 0.5 * 0.8)");
  const capped = simulate(cs, es, { ...B, lockedConcepts: { a: 0.8 } }, { ...S, maxIterations: 3 });
  ok(!capped.converged && capped.iterationsRun === 3 && capped.series.length === 4, "the iteration limit is respected and reported");
}

// 7. Linear dynamics with a reinforcing loop diverge and are stopped.
{
  const cs = [C("a", 0.5), C("b", 0.5)], es = [E("a", "b", 1), E("b", "a", 1)];
  const r = simulate(cs, es, B, { ...S, squashFunction: "linear", maxIterations: 500 });
  ok(r.diverged && !r.converged, "a linear reinforcing loop is reported as diverged");
}

// 8. Reproducibility (roadmap exit criterion): identical inputs give identical results.
{
  const cs = ["a", "b", "c"].map((id, i) => C(id, [0.3, -0.4, 0.1][i])), es = [E("a", "b", 0.7), E("b", "c", -0.5), E("c", "a", 0.6)];
  const r1 = simulate(cs, es, B, S), r2 = simulate(cs, es, B, S);
  ok(JSON.stringify(r1) === JSON.stringify(r2), "two synchronous runs with the same inputs and settings are identical");
  let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const a1 = simulate(cs, es, B, { ...S, mode: "asynchronous" }, rng);
  seed = 7;
  const a2 = simulate(cs, es, B, { ...S, mode: "asynchronous" }, rng);
  ok(JSON.stringify(a1) === JSON.stringify(a2), "asynchronous runs are identical when given the same random sequence");
  ok(JSON.stringify(cs) === JSON.stringify(["a", "b", "c"].map((id, i) => C(id, [0.3, -0.4, 0.1][i]))), "simulate does not change the concepts it is given");
}

// 9. Relationship order does not matter.
{
  const cs = ["a", "b", "c"].map((id, i) => C(id, [0.3, -0.4, 0.1][i])), es = [E("a", "b", 0.7), E("b", "c", -0.5), E("c", "a", 0.6), E("a", "c", 0.2)];
  const r1 = simulate(cs, es, B, S), r2 = simulate(cs, [...es].reverse(), B, S);
  ok(Object.keys(r1.final).every((k) => near(r1.final[k], r2.final[k], 1e-12)), "reordering the relationships gives the same result");
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
