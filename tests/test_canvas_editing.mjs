// Placing and moving cards on the Network tab (src/canvasEditing.js, 0.7 phase 2).
// Run from the project folder:  node tests/test_canvas_editing.mjs
import { alignRects, distributeRects, gridRects, snapToGuides, snapToGrid, findFreeSpot, rectsInBox } from "../src/canvasEditing.js";

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log("PASS " + msg); } else { fail++; console.log("FAIL " + msg); } };
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const A = { id: "a", x: 0, y: 0, w: 100, h: 40 };
const B = { id: "b", x: 230, y: 70, w: 160, h: 40 };
const C = { id: "c", x: 90, y: 200, w: 120, h: 60 };

// align
let m = alignRects([A, B, C], "left");
ok([...m.values()].every((p) => p.x === 0), "align left lines every card up with the leftmost edge");
ok(m.get("b").y === 70 && m.get("c").y === 200, "align left leaves the vertical positions alone");
m = alignRects([A, B, C], "right");
ok(m.get("a").x + 100 === 390 && m.get("c").x + 120 === 390, "align right lines up the right edges");
m = alignRects([A, B, C], "vmiddle");
const mids = ["a", "b", "c"].map((id) => m.get(id).y + { a: 40, b: 40, c: 60 }[id] / 2);
ok(mids.every((v) => Math.abs(v - mids[0]) < 1), "align middle lines up the vertical centres");
m = alignRects([A, B, C], "top");
ok([...m.values()].every((p) => p.y === 0), "align top lines up the top edges");
ok(alignRects([A], "left").size === 0, "one card has nothing to align with");

// distribute
m = distributeRects([A, B, C], "y");
const ys = [["a", 40], ["c", 60], ["b", 40]].map(([id, h]) => ({ y: m.get(id).y, h })).sort((p, q) => p.y - q.y);
ok(Math.abs((ys[1].y - (ys[0].y + ys[0].h)) - (ys[2].y - (ys[1].y + ys[1].h))) <= 1, "distribute vertically makes the gaps equal");
ok(m.get("a").y === 0, "distribute keeps the first card where it is");
ok(distributeRects([A, B], "x").size === 0, "two cards are not distributed");
const stacked = [0, 1, 2, 3].map((i) => ({ id: "s" + i, x: 0, y: i * 5, w: 100, h: 40 }));
m = distributeRects(stacked, "y", 24);
const sy = [...m.values()].map((p) => p.y).sort((p, q) => p - q);
ok(sy.every((v, i) => i === 0 || v - sy[i - 1] >= 64), "cards piled on top of each other are pulled apart, not squeezed");

// grid
const nine = Array.from({ length: 9 }, (_, i) => ({ id: "g" + i, x: (i * 37) % 300, y: (i * 53) % 200, w: 100, h: 40 }));
m = gridRects(nine);
const cells = [...m.values()];
ok(new Set(cells.map((p) => p.x)).size === 3 && new Set(cells.map((p) => p.y)).size === 3, "nine cards tidy into a 3 by 3 grid");
const placed = nine.map((r) => ({ ...r, ...m.get(r.id) }));
ok(placed.every((r, i) => placed.every((s, j) => i === j || !overlap(r, s))), "no two cards overlap after tidying");
ok(Math.min(...cells.map((p) => p.x)) === 0 && Math.min(...cells.map((p) => p.y)) === 0, "the grid starts at the selection's top-left corner");

// guides
let s = snapToGuides({ x: 3, y: 120, w: 100, h: 40 }, [A]);
ok(s.dx === -3 && s.dy === 0, "a card 3 units off another card's left edge snaps onto it");
ok(s.guides.length === 1 && s.guides[0].axis === "x" && s.guides[0].at === 0, "and a vertical guide is drawn at that edge");
s = snapToGuides({ x: 400, y: 72, w: 80, h: 40 }, [B]);
ok(s.dy === -2 && s.guides.some((g) => g.axis === "y"), "tops within the threshold snap together");
s = snapToGuides({ x: 600, y: 500, w: 80, h: 40 }, [A, B, C]);
ok(s.dx === 0 && s.dy === 0 && s.guides.length === 0, "nothing near: no snap and no guide");
s = snapToGuides({ x: 4 + 25, y: 300, w: 50, h: 40 }, [A]);
ok(s.dx === -4, "centres line up too (a narrow card centred under a wide one)");

ok(JSON.stringify(snapToGrid({ x: 29, y: -11 }, 20)) === JSON.stringify({ x: 20, y: -20 }), "grid snapping rounds to the nearest point");

// free spot
const want = { x: 0, y: 0, w: 100, h: 40 };
let p = findFreeSpot([], want);
ok(p.x === 0 && p.y === 0, "an empty map keeps the wanted spot");
p = findFreeSpot([A], want);
ok(!overlap({ ...want, ...p }, A), "a taken spot gives a free one");
ok(p.x === 0, "the free spot is straight below or above, in the same column");
const col = [A];
for (let i = 0; i < 4; i++) { const q = findFreeSpot(col, want); col.push({ id: "n" + i, ...want, ...q }); }
ok(col.every((r, i) => col.every((t, j) => i === j || !overlap(r, t))), "adding four cards at the same spot gives four separate cards");
ok(new Set(col.map((r) => r.x)).size === 1, "and they stack in one column");

// box
ok(rectsInBox([A, B, C], { x: -10, y: -10, w: 250, h: 100 }).join() === "a,b", "cards partly inside a box are found");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
