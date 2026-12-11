// The example model for first use (src/exampleModels.js, roadmap 0.7.07).
// Run from the project folder:  node tests/test_example_models.mjs
import { createRequire } from "node:module";
import { EXAMPLE_MODELS, LOCAL_FOOD, examplePayload } from "../src/exampleModels.js";
import { conceptIssues, edgeIssues } from "../src/elementChecks.js";
const engine = createRequire(import.meta.url)("./engine.cjs");

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };

for (const ex of EXAMPLE_MODELS) {
  const p = examplePayload(ex, engine.DEFAULT_SETTINGS);
  const clean = engine.sanitizeModel(p);
  ok(clean && clean.fixes.length === 0, `${ex.id}: the import check accepts it without repairs`);
  ok(clean.concepts.length === ex.concepts.length && clean.edges.length === ex.edges.length, `${ex.id}: nothing is dropped on import`);
  ok(/illustrative/i.test(ex.name + ex.description) && /not empirical|not an empirical|invented/i.test(ex.description), `${ex.id}: it is labelled as illustrative, not empirical`);
  ok(ex.concepts.every((c) => conceptIssues(c, ex.concepts, ex.edges).length === 0), `${ex.id}: no concept has a point-of-edit warning`);
  ok(ex.edges.every((e) => edgeIssues(e, ex.concepts, ex.edges).length === 0), `${ex.id}: no relationship has a point-of-edit warning`);
  ok(ex.concepts.every((c) => c.description && c.category), `${ex.id}: every concept has a definition and a module`);
  ok(ex.edges.every((e) => e.description), `${ex.id}: every relationship explains itself`);
  for (const sc of p.scenarios) {
    const r = engine.simulate(p.concepts, p.edges, sc, engine.DEFAULT_SETTINGS);
    ok(r.converged, `${ex.id}: scenario "${sc.name}" settles (${r.iterationsRun} iterations)`);
  }
  // examplePayload returns a copy: editing it leaves the example untouched
  p.concepts[0].position.x = 999; p.scenarios[1].lockedConcepts.policy = 0;
  ok(ex.concepts[0].position.x !== 999 && ex.scenarios[1].lockedConcepts.policy === 0.8, `${ex.id}: opening it twice gives two independent copies`);
}

// The policy scenario tells a story a first-time user can check by reasoning.
{
  const p = examplePayload(LOCAL_FOOD, engine.DEFAULT_SETTINGS);
  const [base, policy] = p.scenarios.map((sc) => engine.simulate(p.concepts, p.edges, sc, engine.DEFAULT_SETTINGS).final);
  ok(policy.production > base.production, `stronger policy raises local production (${base.production.toFixed(3)} to ${policy.production.toFixed(3)})`);
  ok(policy.imports < base.imports, `and lowers imported food (${base.imports.toFixed(3)} to ${policy.imports.toFixed(3)})`);
  ok(policy.income > base.income && policy.demand > base.demand, "and raises farm income and demand for local food");
  ok(policy.prices > base.prices, "with a trade-off to discuss: fewer imports mean higher food prices");
}

// The Dutch version has the same structure, with every text translated.
{
  const en = examplePayload(LOCAL_FOOD, engine.DEFAULT_SETTINGS);
  const nl = examplePayload(LOCAL_FOOD, engine.DEFAULT_SETTINGS, "nl");
  ok(nl.concepts.every((c, i) => c.name && c.description && c.category && c.name !== en.concepts[i].name), "Dutch: every concept has a translated name, definition and module");
  ok(nl.edges.every((e, i) => e.description && e.description !== en.edges[i].description && e.weight === en.edges[i].weight), "Dutch: every relationship explanation is translated, weights unchanged");
  ok(nl.scenarios[1].name !== en.scenarios[1].name && !("nameNl" in nl.scenarios[1]), "Dutch: the scenario is translated and carries no extra fields");
  const a = engine.simulate(en.concepts, en.edges, en.scenarios[1], engine.DEFAULT_SETTINGS).final;
  const b = engine.simulate(nl.concepts, nl.edges, nl.scenarios[1], engine.DEFAULT_SETTINGS).final;
  ok(Object.keys(a).every((k) => a[k] === b[k]), "Dutch: the results are identical to the English version");
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
