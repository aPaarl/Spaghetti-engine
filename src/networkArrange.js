// ============================================================================
// Arranging several concepts at once on the Network tab
// ============================================================================
// Pure geometry for the multi-selection tools: align, distribute, tidy into a
// grid, and snapping to the canvas grid. Positions are React Flow positions
// (the top-left corner of a card). Card sizes are optional: when a width or
// height is known, "centre" and "middle" align the centres of the cards and
// distributing leaves equal gaps between them; without sizes every card
// counts as the same size. Each function returns a new Map id -> {x, y} and
// never changes its input. Tested in tests/test_network_arrange.mjs.

export const GRID = 20;

/** Rounds a position to the nearest grid point. */
export const snapToGrid = (p, grid = GRID) => ({ x: Math.round(p.x / grid) * grid, y: Math.round(p.y / grid) * grid });

const box = (it) => ({ id: it.id, x: it.position.x, y: it.position.y, w: it.width ?? 0, h: it.height ?? 0 });

/**
 * Aligns the items on one edge or centre line.
 * mode: "left" | "centre" | "right" | "top" | "middle" | "bottom".
 */
export function alignPositions(items, mode) {
  const b = items.filter((it) => it?.position).map(box);
  const out = new Map(b.map((r) => [r.id, { x: r.x, y: r.y }]));
  if (b.length < 2) return out;
  const min = (f) => Math.min(...b.map(f)), max = (f) => Math.max(...b.map(f));
  const mean = (f) => b.reduce((s, r) => s + f(r), 0) / b.length;
  b.forEach((r) => {
    const p = out.get(r.id);
    if (mode === "left") p.x = min((q) => q.x);
    else if (mode === "right") p.x = max((q) => q.x + q.w) - r.w;
    else if (mode === "centre") p.x = mean((q) => q.x + q.w / 2) - r.w / 2;
    else if (mode === "top") p.y = min((q) => q.y);
    else if (mode === "bottom") p.y = max((q) => q.y + q.h) - r.h;
    else if (mode === "middle") p.y = mean((q) => q.y + q.h / 2) - r.h / 2;
  });
  return out;
}

/**
 * Spreads the items evenly along one axis ("x" or "y"), keeping the two outer
 * items where they are and their order along that axis. With known sizes the
 * gaps between cards are equal; otherwise the steps between corners are.
 */
export function distributePositions(items, axis) {
  const b = items.filter((it) => it?.position).map(box);
  const out = new Map(b.map((r) => [r.id, { x: r.x, y: r.y }]));
  if (b.length < 3) return out;
  const k = axis === "y" ? "y" : "x", size = k === "x" ? "w" : "h";
  const sorted = [...b].sort((p, q) => p[k] - q[k] || String(p.id).localeCompare(String(q.id)));
  const first = sorted[0], last = sorted[sorted.length - 1];
  const span = last[k] + last[size] - first[k];
  const total = sorted.reduce((s, r) => s + r[size], 0);
  const gap = (span - total) / (sorted.length - 1);
  let at = first[k];
  sorted.forEach((r) => { out.get(r.id)[k] = at; at += r[size] + gap; });
  return out;
}

/**
 * Lays the items out in a tidy grid, row by row, in their current reading
 * order (top to bottom, then left to right), starting at the top-left corner
 * of the selection. Useful for a pile of new or pasted concepts.
 */
export function gridPositions(items, { cellWidth = 220, cellHeight = 110, columns } = {}) {
  const b = items.filter((it) => it?.position).map(box);
  const out = new Map();
  if (!b.length) return out;
  const cols = columns || Math.max(1, Math.ceil(Math.sqrt(b.length)));
  const x0 = Math.min(...b.map((r) => r.x)), y0 = Math.min(...b.map((r) => r.y));
  const order = [...b].sort((p, q) => (Math.abs(p.y - q.y) > cellHeight / 2 ? p.y - q.y : p.x - q.x) || String(p.id).localeCompare(String(q.id)));
  order.forEach((r, i) => out.set(r.id, { x: x0 + (i % cols) * cellWidth, y: y0 + Math.floor(i / cols) * cellHeight }));
  return out;
}

/**
 * The next selection after a batch of React Flow "select" changes on concept
 * cards. `prev` is the app's selection ({ kind: "concept", id },
 * { kind: "concepts", ids }, or anything else, such as a relationship).
 * Returns one concept as { kind: "concept" }, several as { kind: "concepts" },
 * and keeps a non-concept selection when no concept is involved.
 */
export function nextConceptSelection(prev, changes) {
  const set = new Set(prev?.kind === "concept" ? [prev.id] : prev?.kind === "concepts" ? prev.ids : []);
  const before = set.size;
  changes.forEach((ch) => { if (ch.selected) set.add(ch.id); else set.delete(ch.id); });
  if (!set.size) return prev?.kind === "concept" || prev?.kind === "concepts" ? null : prev;
  if (set.size === 1) {
    const [id] = set;
    return prev?.kind === "concept" && prev.id === id ? prev : { kind: "concept", id };
  }
  const ids = [...set];
  if (prev?.kind === "concepts" && before === ids.length && prev.ids.every((id) => set.has(id))) return prev;
  return { kind: "concepts", ids };
}
