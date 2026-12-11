// Multi-selection and arranging tools of the Network tab (src/networkArrange.js).
// Run from the project folder:  node tests/test_network_arrange.mjs
import { snapToGrid, alignPositions, distributePositions, gridPositions, nextConceptSelection, GRID } from "../src/networkArrange.js";

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };
const near = (a, b) => Math.abs(a - b) < 1e-9;
const it = (id, x, y, width, height) => ({ id, position: { x, y }, width, height });

// snapping
ok(snapToGrid({ x: 29, y: -11 }).x === 20 && snapToGrid({ x: 29, y: -11 }).y === -20, "snapping rounds to the nearest grid point");
ok(snapToGrid({ x: 31, y: 9 }).x === 40 && snapToGrid({ x: 31, y: 9 }).y === 0, "snapping rounds up past the half-way point");

// align
const three = [it("a", 10, 100, 100, 40), it("b", 50, 20, 160, 40), it("c", 300, 60, 120, 60)];
let m = alignPositions(three, "left");
ok([...m.values()].every((p) => p.x === 10), "align left puts every card at the leftmost edge");
ok(m.get("b").y === 20, "align left leaves the other axis alone");
m = alignPositions(three, "right");
ok(m.get("a").x + 100 === 420 && m.get("b").x + 160 === 420 && m.get("c").x + 120 === 420, "align right lines up the right edges, using card widths");
m = alignPositions(three, "top");
ok([...m.values()].every((p) => p.y === 20), "align top puts every card at the top edge");
m = alignPositions(three, "middle");
const mids = three.map((r) => m.get(r.id).y + r.height / 2);
ok(mids.every((y) => near(y, mids[0])), "align middle lines up the centres");
m = alignPositions(three, "centre");
const cs = three.map((r) => m.get(r.id).x + r.width / 2);
ok(cs.every((x) => near(x, cs[0])), "align centre lines up the centres horizontally");
ok(alignPositions([three[0]], "left").get("a").x === 10, "one card is left where it is");
ok(three[0].position.x === 10 && three[1].position.x === 50, "the input is never changed");

// distribute
const row = [it("a", 0, 0, 100, 40), it("b", 130, 5, 100, 40), it("c", 600, 10, 100, 40), it("d", 400, 0, 100, 40)];
m = distributePositions(row, "x");
const xs = ["a", "b", "d", "c"].map((id) => m.get(id).x);
ok(xs[0] === 0 && xs[3] === 600, "the outer cards stay where they are");
const gaps = [1, 2, 3].map((i) => xs[i] - (xs[i - 1] + 100));
ok(gaps.every((g) => near(g, gaps[0])), `the gaps between cards are equal (${gaps.map((g) => g.toFixed(1)).join(", ")})`);
ok(m.get("b").y === 5, "distributing along x leaves y alone");
const noSize = distributePositions([it("a", 0, 0), it("b", 10, 0), it("c", 90, 0)], "x");
ok(noSize.get("b").x === 45, "without sizes, the corners are spaced evenly");
ok(distributePositions(row.slice(0, 2), "x").get("b").x === 130, "two cards cannot be distributed and stay put");
m = distributePositions([it("a", 0, 0, 10, 10), it("b", 0, 300, 10, 50), it("c", 0, 100, 10, 10)], "y");
ok(m.get("c").y === (300 + 50 - 0 - 70) / 2 + 10, "distributing along y uses card heights");

// grid
const pile = [it("a", 200, 200), it("b", 210, 205), it("c", 190, 300), it("d", 400, 210), it("e", 220, 198)];
m = gridPositions(pile, { cellWidth: 200, cellHeight: 100 });
const spots = new Set([...m.values()].map((p) => `${p.x},${p.y}`));
ok(spots.size === 5, "tidying into a grid gives every card its own cell");
ok(Math.min(...[...m.values()].map((p) => p.x)) === 190 && Math.min(...[...m.values()].map((p) => p.y)) === 198, "the grid starts at the top-left of the selection");
ok(m.get("c").y > m.get("a").y, "a card lower down stays lower in the grid");

// selection
const one = { kind: "concept", id: "a" };
ok(nextConceptSelection(null, [{ id: "a", selected: true }]).id === "a", "selecting one card gives a single selection");
let s = nextConceptSelection(one, [{ id: "b", selected: true }]);
ok(s.kind === "concepts" && s.ids.length === 2, "adding a second card gives a multi-selection");
s = nextConceptSelection(s, [{ id: "a", selected: false }]);
ok(s.kind === "concept" && s.id === "b", "removing one of two leaves a single selection");
ok(nextConceptSelection(one, [{ id: "a", selected: false }]) === null, "deselecting the only card clears the selection");
const edgeSel = { kind: "edge", id: "e1" };
ok(nextConceptSelection(edgeSel, [{ id: "a", selected: false }]) === edgeSel, "deselecting cards keeps a selected relationship");
ok(nextConceptSelection(one, [{ id: "a", selected: true }]) === one, "an unchanged selection keeps its identity (no extra render)");
const multi = { kind: "concepts", ids: ["a", "b"] };
ok(nextConceptSelection(multi, [{ id: "b", selected: true }]) === multi, "re-selecting a card already in a multi-selection keeps its identity");
s = nextConceptSelection(null, [{ id: "a", selected: true }, { id: "b", selected: true }, { id: "c", selected: true }]);
ok(s.kind === "concepts" && s.ids.join() === "a,b,c", "a box selection of three gives one multi-selection");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
