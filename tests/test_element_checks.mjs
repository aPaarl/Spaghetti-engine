// Checks for one concept or relationship at the point of edit (src/elementChecks.js, roadmap 0.7.03/04).
// Run from the project folder:  node tests/test_element_checks.mjs
import { conceptIssues, edgeIssues } from "../src/elementChecks.js";

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };
const ids = (issues) => issues.map((i) => i.id).sort().join(",");

const A = { id: "a", name: "Rainfall" }, B = { id: "b", name: "Groundwater" }, C = { id: "c", name: "rainfall " };
const N = { id: "n", name: "New concept 4" }, E = { id: "x", name: "  " };
const ab = { id: "e1", source: "a", target: "b", weight: 0.5 };

ok(ids(conceptIssues(A, [A, B], [ab])) === "", "a named, connected, unique concept has no issues");
ok(ids(conceptIssues(N, [A, B, N], [ab])) === "default-name,isolated", "a fresh concept is asked for a name and a link");
ok(ids(conceptIssues(E, [A, E], [ab])) === "empty-name,isolated", "a blank name is a warning");
ok(ids(conceptIssues(A, [A, B, C], [ab])) === "duplicate-name", "names that differ only in case and spaces count as duplicates");
ok(ids(conceptIssues(B, [B], [])) === "", "a lone first concept is not nagged about links");
ok(ids(conceptIssues(N, [A, B, N], [ab], { partialView: true })) === "default-name", "in a partial view the link check is left out");
ok(conceptIssues(null, [A], []).length === 0, "no concept, no issues");

ok(ids(edgeIssues(ab, [A, B], [ab])) === "", "a normal relationship has no issues");
ok(ids(edgeIssues({ ...ab, weight: 0 }, [A, B], [ab])) === "zero-weight", "weight 0 is flagged");
ok(ids(edgeIssues({ ...ab, weight: NaN }, [A, B], [ab])) === "zero-weight", "a missing weight is flagged as no effect");
ok(ids(edgeIssues({ ...ab, target: "a" }, [A, B], [ab])) === "self-loop", "a relationship from a concept to itself is flagged");
ok(ids(edgeIssues({ ...ab, target: "gone" }, [A, B], [ab])) === "dangling", "a relationship to a deleted concept is flagged");
ok(ids(edgeIssues(ab, [A, B], [ab, { ...ab, id: "e2" }])) === "duplicate-edge", "two relationships in the same direction are flagged");
ok(ids(edgeIssues(ab, [A, B], [ab, { id: "e2", source: "b", target: "a", weight: 0.3 }])) === "", "a relationship in the opposite direction is fine (a feedback loop)");
ok(edgeIssues(ab, [A, B], [ab]).every((i) => typeof i.text === "string" && i.text.length > 20), "every issue carries an explanation");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
