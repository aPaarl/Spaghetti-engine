// Undo/redo history for model edits (src/editHistory.js, roadmap 0.7.05).
// Run from the project folder:  node tests/test_edit_history.mjs
import { emptyHistory, commit, undo, redo, editKey, COALESCE_MS, LIMIT } from "../src/editHistory.js";

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };

// A tiny model store that mimics the app: every edit commits first, then
// replaces the concepts or edges array (never mutates it).
function store(concepts = [], edges = []) {
  let model = { concepts, edges }, h = emptyHistory();
  return {
    get model() { return model; },
    get history() { return h; },
    edit(next, key, now) { h = commit(h, model, key, now); model = { ...model, ...next }; },
    commitOnly(key, now) { h = commit(h, model, key, now); },
    undo() { const r = undo(h, model); h = r.history; if (r.restore) model = r.restore; return !!r.restore; },
    redo() { const r = redo(h, model); h = r.history; if (r.restore) model = r.restore; return !!r.restore; },
  };
}
const named = (n) => [{ id: "c1", name: n }];

// 1. Typing a name letter by letter is one undo step.
{
  const s = store(named("Rain"));
  const key = editKey("concept", "c1", { name: "x" });
  ["Rainf", "Rainfa", "Rainfal", "Rainfall"].forEach((n, i) => s.edit({ concepts: named(n) }, key, 1000 + i * 200));
  ok(s.history.past.length === 1, "four keystrokes in one field make one history entry");
  s.undo();
  ok(s.model.concepts[0].name === "Rain", "one Undo restores the whole old name");
  s.redo();
  ok(s.model.concepts[0].name === "Rainfall", "Redo brings the typed name back");
}

// 2. A pause longer than COALESCE_MS starts a new step.
{
  const s = store(named("A"));
  const key = editKey("concept", "c1", { name: "x" });
  s.edit({ concepts: named("AB") }, key, 0);
  s.edit({ concepts: named("ABC") }, key, COALESCE_MS + 1);
  ok(s.history.past.length === 2, "typing again after a pause is a separate step");
  s.undo();
  ok(s.model.concepts[0].name === "AB", "Undo then goes back only to the text before the pause");
}

// 3. Different fields, and the same field of another concept, never merge.
{
  const s = store(named("A"));
  s.edit({ concepts: named("AB") }, editKey("concept", "c1", { name: 1 }), 0);
  s.edit({ concepts: [{ id: "c1", name: "AB", description: "d" }] }, editKey("concept", "c1", { description: 1 }), 10);
  s.edit({ concepts: [{ id: "c1", name: "AB", description: "d" }, { id: "c2", name: "X" }] }, editKey("concept", "c2", { name: 1 }), 20);
  ok(s.history.past.length === 3, "edits to different fields or concepts are separate steps");
}

// 4. A caller that commits before calling an update function that commits
//    again records one entry, not two (an empty Undo step is confusing).
{
  const s = store([], [{ id: "e1", weight: 0.5 }]);
  s.commitOnly(null, 0); // the button's own commitHistory()
  s.edit({ edges: [{ id: "e1", weight: -0.5 }] }, editKey("edge", "e1", { weight: 1 }), 1);
  ok(s.history.past.length === 1, "a double commit before one change is recorded once");
  s.undo();
  ok(s.model.edges[0].weight === 0.5, "and a single Undo reverses that change");
}

// 5. Unkeyed commits (adding or deleting) are always their own step.
{
  const s = store(named("A"));
  s.edit({ concepts: [...named("A"), { id: "c2", name: "B" }] }, null, 0);
  s.edit({ concepts: named("A") }, null, 1);
  ok(s.history.past.length === 2, "an add and a delete are two steps, even in quick succession");
}

// 6. A new edit after Undo clears the redo stack; Undo ends a typing run.
{
  const s = store(named("A"));
  const key = editKey("concept", "c1", { name: 1 });
  s.edit({ concepts: named("AB") }, key, 0);
  s.undo();
  ok(s.history.future.length === 1, "Undo puts the change on the redo stack");
  s.edit({ concepts: named("AX") }, key, 10);
  ok(s.history.future.length === 0, "a new edit after Undo clears Redo");
  ok(s.history.past.length === 1, "and typing after Undo starts a fresh step rather than merging into an old one");
}

// 7. Undo and Redo with nothing to do change nothing.
{
  const s = store(named("A"));
  ok(!s.undo() && !s.redo() && s.model.concepts[0].name === "A", "Undo and Redo on an empty history are harmless");
}

// 8. The stack is bounded.
{
  const s = store(named("0"));
  for (let i = 1; i <= LIMIT + 20; i++) s.edit({ concepts: named(String(i)) }, null, i);
  ok(s.history.past.length === LIMIT, `history keeps the last ${LIMIT} steps`);
  let n = 0; while (s.undo()) n++;
  ok(n === LIMIT && s.model.concepts[0].name === "20", "undoing everything stops at the oldest kept step");
}

// 9. Keys.
ok(editKey("edge", "e1", { weight: 1, lag: 2 }) === editKey("edge", "e1", { lag: 0, weight: 0 }), "the key does not depend on the order of the patched fields");
ok(editKey("edge", "e1", () => ({})) === "edge:e1", "a function patch gets a key for the whole relationship");

// 10. Scenarios and settings are part of the snapshot (0.7).
{
  const sc0 = [{ id: "baseline", name: "Baseline" }], st0 = { maxIterations: 100 };
  let model = { concepts: named("A"), edges: [], scenarios: sc0, settings: st0 }, h = emptyHistory();
  const edit = (next, key, now) => { h = commit(h, model, key, now); model = { ...model, ...next }; };
  edit({ scenarios: [...sc0, { id: "s1", name: "New" }] }, null, 1);
  ok(h.past.length === 1, "adding a scenario is an undo step");
  edit({ scenarios: model.scenarios.map((x) => (x.id === "s1" ? { ...x, name: "Ne" } : x)) }, editKey("scenario", "s1", { name: 1 }), 5000);
  edit({ scenarios: model.scenarios.map((x) => (x.id === "s1" ? { ...x, name: "Nex" } : x)) }, editKey("scenario", "s1", { name: 1 }), 5500);
  ok(h.past.length === 2, "typing a scenario name is one step");
  edit({ settings: { maxIterations: 300 } }, "settings:maxIterations", 9000);
  ok(h.past.length === 3, "changing a setting is a step");
  let r = undo(h, model); h = r.history; model = r.restore;
  ok(model.settings === st0 && model.scenarios.length === 2, "Undo restores the setting and leaves the scenarios");
  r = undo(h, model); h = r.history; model = r.restore;
  r = undo(h, model); h = r.history; model = r.restore;
  ok(model.scenarios === sc0, "undoing every step removes the added scenario");
  h = commit(h, model, null, 20000); h = commit(h, model, null, 30000);
  ok(h.past.length === 1, "a commit with nothing changed is not recorded twice");
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
