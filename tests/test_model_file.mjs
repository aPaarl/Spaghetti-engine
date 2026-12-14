// Model files: export with configuration, validated import, round trips and invalid files;
// model library saving and damaged data; validation warnings (0.7.15-0.7.19).
// Run from the project folder:  node tests/test_model_file.mjs
import { createRequire } from "node:module";
const store = {};
let full = false;
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { if (full) { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; } store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
const { buildModelFile, readModelFile, importSummary, MODEL_FORMAT, MODEL_FORMAT_VERSION } = await import("../src/modelFile.js");
const lib = await import("../src/modelLibrary.js");
const { simulationChecks, hasReinforcingLoop } = await import("../src/modelChecks.js");
const { LOCAL_FOOD, examplePayload } = await import("../src/exampleModels.js");
const engine = createRequire(import.meta.url)("./engine.cjs");
const { sanitizeModel, simulate, DEFAULT_SETTINGS: S } = engine;

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };
const p = examplePayload(LOCAL_FOOD, S);
const settings = { ...S, lambda: 2, convergenceThreshold: 1e-4 };

// 1. Export: model, configuration and run record.
const run = simulate(p.concepts, p.edges, p.scenarios[0], settings);
const file = buildModelFile({
  name: "Local food", concepts: p.concepts, edges: p.edges, scenarios: p.scenarios, settings, appVersion: "0.7.0",
  lastRun: { at: 0, runs: [{ scenarioId: "baseline", name: "Baseline", status: "settled", iterations: run.iterationsRun, final: run.final }] },
  checks: [{ id: "x", level: "tip", title: "A check", text: "not exported" }], now: Date.UTC(2026, 11, 11),
});
ok(file.format === MODEL_FORMAT && file.formatVersion === MODEL_FORMAT_VERSION && file.app.version === "0.7.0", "the file records its format, format version and app version");
ok(file.exportedAt === "2026-12-11T00:00:00.000Z" && file.name === "Local food", "and the export date and model name");
ok(file.simulation.settings.lambda === 2 && file.simulation.settings.convergenceThreshold === 1e-4, "the simulation settings are recorded");
ok(file.simulation.settingsInWords.some((l) => /Steepness/.test(l)) && /relative rule/.test(file.simulation.method), "with the method and the settings in words");
ok(file.simulation.lastRun.runs[0].final.local === run.final.local && file.simulation.lastRun.settings.lambda === 2, "the last run's results and the settings they were made with are recorded");
ok(file.checks.length === 1 && file.checks[0].text === undefined && /not forecasts/.test(file.notes), "open checks (titles only) and the limitations are recorded");

// 2. Round trip: export, read, identical model.
const text = JSON.stringify(file, null, 2);
const back = readModelFile(text, sanitizeModel);
ok(back.ok && back.warnings.length === 0 && back.data.fixes.length === 0, "an exported file reads back without warnings or repairs");
const strip = (cs) => cs.map(({ id, name, category, initialValue, position }) => ({ id, name, category, initialValue, position }));
ok(JSON.stringify(strip(back.data.concepts)) === JSON.stringify(strip(p.concepts)), "concepts come back unchanged");
ok(JSON.stringify(back.data.edges.map((e) => [e.id, e.source, e.target, e.weight])) === JSON.stringify(p.edges.map((e) => [e.id, e.source, e.target, e.weight])), "relationships come back with direction, sign and weight");
ok(JSON.stringify(back.data.settings) === JSON.stringify(settings), "settings come back unchanged");
ok(back.data.scenarios.length === p.scenarios.length && back.data.scenarios[1].lockedConcepts.policy === p.scenarios[1].lockedConcepts.policy, "scenarios come back with their held concepts");
ok(back.meta.name === "Local food" && back.meta.appVersion === "0.7.0" && back.meta.formatVersion === 2, "the recorded name and versions are read");
const rerun = simulate(back.data.concepts, back.data.edges, back.data.scenarios[0], back.data.settings);
ok(JSON.stringify(rerun.final) === JSON.stringify(run.final), "a run of the re-imported model reproduces the recorded result exactly");
const twice = readModelFile(JSON.stringify(buildModelFile({ ...back.data, name: back.meta.name, appVersion: "0.7.0", now: Date.UTC(2026, 11, 11) })), sanitizeModel);
ok(JSON.stringify(twice.data.edges) === JSON.stringify(back.data.edges), "a second round trip changes nothing");

// 3. Older files (0.4 to 0.6) still open.
const legacy = JSON.stringify({ concepts: p.concepts, edges: p.edges, scenarios: p.scenarios, settings: S });
const lr = readModelFile(legacy, sanitizeModel);
ok(lr.ok && lr.meta.formatVersion === 1 && lr.warnings.length === 0, "a file without a format field is read as format 1");
const bare = readModelFile(JSON.stringify({ concepts: [{ id: "a", name: "A" }, { id: "b", name: "B" }], edges: [{ source: "a", target: "b", weight: "0,5" }] }), sanitizeModel);
ok(bare.ok && bare.data.edges[0].weight === 0.5 && bare.data.scenarios[0].id === "baseline", "a minimal hand-written file is completed (decimal comma, baseline)");
ok(readModelFile("﻿" + legacy, sanitizeModel).ok, "a byte order mark at the start is accepted");

// 4. Invalid files are refused with a reason, and nothing is returned to import.
const why = (t) => readModelFile(t, sanitizeModel);
ok(why("").error?.code === "empty", "an empty file is refused");
const bad = why('{"concepts": [\n  {"id": "a",, }\n]}');
ok(bad.error?.code === "not-json" && /line 2/.test(bad.error.message), `broken JSON is refused with the line of the problem (${bad.error?.message})`);
ok(/table \(CSV\)/.test(why("name,weight\na,0.5\n").error?.message || ""), "a CSV file is recognised as a table");
ok(why("[1,2,3]").error?.code === "not-model", "a JSON list is refused");
ok(why('{"nodes": [], "links": []}').error?.code === "no-concepts" && /another program/.test(why('{"nodes": [], "links": []}').error.message), "a network file from another program is recognised");
ok(why('{"format": "something-else", "concepts": []}').error?.code === "other-format", "a file of another format is refused");
ok(why('{"concepts": []}').error?.code === "empty-model", "a model without concepts is refused");
ok(why('{"concepts": [1, "x", null]}').error?.code === "empty-model", "a list without usable concepts is refused");
ok(why(JSON.stringify({ concepts: Array.from({ length: 3001 }, (_, i) => ({ id: "c" + i, name: "c" + i })) })).error?.code === "too-many", "a file with too many concepts is refused");
ok(readModelFile("{}", sanitizeModel, { bytes: 30 * 1024 * 1024 }).error?.code === "too-large", "a very large file is refused before parsing");
const newer = why(JSON.stringify({ format: MODEL_FORMAT, formatVersion: 9, concepts: [{ id: "a", name: "A" }] }));
ok(newer.ok && /newer version/.test(newer.warnings[0]), "a file from a newer version is read with a warning");
const mixed = why(JSON.stringify({ concepts: [{ id: "a", name: "A" }, 5], edges: [{ source: "a", target: "zz", weight: 1 }] }));
ok(mixed.ok && /left out/.test(mixed.warnings[0]) && mixed.data.fixes.some((f) => /does not exist/.test(f)), "dropped entries and dangling relationships are reported");

// 5. Import summary for the preview.
const sum = importSummary(back.data);
ok(sum.concepts === p.concepts.length && sum.relationships === p.edges.length && sum.scenarios === p.scenarios.length - 1 && sum.repairs === 0, "the preview counts concepts, relationships and scenarios");

// 6. Saving: a full browser storage is reported as such, and damaged data is kept aside.
const boot = lib.bootLibrary();
const id = boot.activeId;
ok(lib.saveModel(id, { v: 1, savedAt: 1, concepts: p.concepts, edges: p.edges }).ok, "a model saves normally");
full = true;
const r = lib.saveModel(id, { v: 1, savedAt: 2, concepts: p.concepts, edges: p.edges });
ok(!r.ok && r.reason === "full", "a save into full storage fails with the reason 'full'");
full = false;
ok(JSON.parse(store[lib.modelKey(id)]).savedAt === 1, "the last good copy is still there after a failed save");
store[lib.modelKey(id)] = '{"concepts": [ {"id": "a"'; // cut off half-way
ok(lib.storedState(id).present && !lib.storedState(id).parses && lib.loadModel(id) === null, "a cut-off stored model is detected");
lib.saveModel(id, { v: 1, savedAt: 3, concepts: [], edges: [] });
ok(lib.readDamaged(id) === '{"concepts": [ {"id": "a"', "saving over it first keeps the damaged text aside");
ok(lib.storedState(id).parses, "and the new save is readable");
lib.forgetDamaged(id);
ok(lib.readDamaged(id) === null, "the kept text can be forgotten");

// 7. Validation warnings about simulation behaviour.
const ids = (issues) => issues.map((i) => i.id).sort().join();
ok(/sim-drifting-drivers/.test(ids(simulationChecks(p.concepts, p.edges, S))), "drivers with a starting value that nothing holds are flagged under the relative rule");
ok(/sim-absolute-drivers/.test(ids(simulationChecks(p.concepts, p.edges, { ...S, updateRule: "absolute" }))), "drivers are flagged as falling to 0 under the absolute rule");
const C = (id, v = 0) => ({ id, name: id, initialValue: v });
const E = (s, t, w) => ({ id: s + t, source: s, target: t, weight: w });
const loop = [E("a", "b", 0.5), E("b", "a", 0.5)];
ok(hasReinforcingLoop([C("a"), C("b")], loop) && !hasReinforcingLoop([C("a"), C("b")], [E("a", "b", 0.5), E("b", "a", -0.5)]), "a reinforcing loop is told apart from a balancing one");
ok(/sim-linear-loop/.test(ids(simulationChecks([C("a"), C("b")], loop, { ...S, squashFunction: "linear" }))) && !/sim-linear-loop/.test(ids(simulationChecks([C("a"), C("b")], loop, S))), "a reinforcing loop without squashing is flagged, and only then");
const strong = [C("a"), C("b"), C("c"), C("d"), C("x")];
ok(/sim-saturation/.test(ids(simulationChecks(strong, ["a", "b", "c", "d"].map((s) => E(s, "x", 0.9)), S))), "a concept with combined inputs of 3.6 is flagged as saturating");
ok(/sim-async/.test(ids(simulationChecks([C("a"), C("b")], loop, { ...S, mode: "asynchronous" }))), "asynchronous updating is flagged as not reproducible");
ok(simulationChecks([C("a")], [], S).length === 0, "an unfinished model gets no simulation warnings");
const big = Array.from({ length: 300 }, (_, i) => C("n" + i));
const bigEdges = big.flatMap((c, i) => [E(c.id, big[(i + 1) % 300].id, 0.3), E(c.id, big[(i + 7) % 300].id, -0.2)]);
const t0 = Date.now(); simulationChecks(big, bigEdges, S);
ok(Date.now() - t0 < 1500, `the checks stay fast on 300 concepts (${Date.now() - t0} ms)`);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
