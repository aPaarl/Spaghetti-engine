// ============================================================================
// Placing and moving cards on the Network tab (0.7 phase 2)
// ============================================================================
// Pure geometry, so the rules can be tested without React or React Flow.
// A "rect" is { id, x, y, w, h } with x/y the card's TOP-LEFT corner in flow
// coordinates (the same convention as a concept's `position`).

/** Where the left, centre and right (or top, middle, bottom) of a rect are. */
const xs = (r) => [r.x, r.x + r.w / 2, r.x + r.w];
const ys = (r) => [r.y, r.y + r.h / 2, r.y + r.h];

/**
 * Aligns rects along one side. mode is left | hcenter | right | top | vmiddle |
 * bottom. Returns Map id -> { x, y }. The rects line up with the outermost one
 * on that side (left aligns to the leftmost left edge, and so on); centre
 * alignment uses the centre of the selection's bounding box.
 */
export function alignRects(rects, mode) {
  const out = new Map();
  if (rects.length < 2) return out;
  const minX = Math.min(...rects.map((r) => r.x)), maxX = Math.max(...rects.map((r) => r.x + r.w));
  const minY = Math.min(...rects.map((r) => r.y)), maxY = Math.max(...rects.map((r) => r.y + r.h));
  rects.forEach((r) => {
    let { x, y } = r;
    if (mode === "left") x = minX;
    else if (mode === "right") x = maxX - r.w;
    else if (mode === "hcenter") x = (minX + maxX) / 2 - r.w / 2;
    else if (mode === "top") y = minY;
    else if (mode === "bottom") y = maxY - r.h;
    else if (mode === "vmiddle") y = (minY + maxY) / 2 - r.h / 2;
    out.set(r.id, { x: Math.round(x), y: Math.round(y) });
  });
  return out;
}

/**
 * Spreads rects so the gaps between them are equal along one axis
 * ("x" or "y"). The first and last card stay where they are. With fewer than
 * three cards there is nothing to spread; if the cards overlap so much that
 * the gaps would be negative, they are laid out at minGap instead.
 */
export function distributeRects(rects, axis, minGap = 24) {
  const out = new Map();
  if (rects.length < 3) return out;
  const pos = axis === "x" ? "x" : "y", size = axis === "x" ? "w" : "h";
  const sorted = [...rects].sort((a, b) => a[pos] + a[size] / 2 - (b[pos] + b[size] / 2));
  const first = sorted[0], last = sorted[sorted.length - 1];
  const span = last[pos] + last[size] - first[pos];
  const total = sorted.reduce((s, r) => s + r[size], 0);
  let gap = (span - total) / (sorted.length - 1);
  if (gap < minGap) gap = minGap;
  let at = first[pos];
  sorted.forEach((r) => {
    out.set(r.id, pos === "x" ? { x: Math.round(at), y: r.y } : { x: r.x, y: Math.round(at) });
    at += r[size] + gap;
  });
  return out;
}

/**
 * Tidies rects into a compact grid that starts at the selection's top-left
 * corner, in reading order (top to bottom, then left to right, by current
 * position), so the cards keep roughly their order. Columns are as wide as
 * the widest card.
 */
export function gridRects(rects, { gapX = 40, gapY = 36, columns } = {}) {
  const out = new Map();
  if (rects.length < 2) return out;
  const n = rects.length;
  const cols = Math.max(1, columns || Math.ceil(Math.sqrt(n)));
  const rowsOf = Math.ceil(n / cols);
  // reading order: band the cards into rows by their vertical centre
  const sorted = [...rects].sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
  const ordered = [];
  for (let i = 0; i < rowsOf; i++) ordered.push(...sorted.slice(i * cols, (i + 1) * cols).sort((a, b) => a.x - b.x));
  const colW = Math.max(...rects.map((r) => r.w));
  const x0 = Math.min(...rects.map((r) => r.x)), y0 = Math.min(...rects.map((r) => r.y));
  let y = y0;
  for (let row = 0; row < rowsOf; row++) {
    const items = ordered.slice(row * cols, (row + 1) * cols);
    const rowH = Math.max(...items.map((r) => r.h));
    items.forEach((r, k) => out.set(r.id, { x: Math.round(x0 + k * (colW + gapX)), y: Math.round(y) }));
    y += rowH + gapY;
  }
  return out;
}

/**
 * Snaps a card being dragged to the cards around it. Compares the moving
 * card's left, centre and right with every other card's left, centre and
 * right (and the same for top, middle and bottom), and takes the closest
 * match within `threshold` flow units on each axis. Returns the offset to add
 * to the dragged position and the guide lines to draw: { dx, dy, guides },
 * guides being { axis: "x" | "y", at, from, to } in flow coordinates.
 */
export function snapToGuides(moving, others, threshold = 6) {
  let best = { x: null, y: null };
  const mx = xs(moving), my = ys(moving);
  for (const o of others) {
    const ox = xs(o), oy = ys(o);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const d = ox[j] - mx[i];
      if (Math.abs(d) <= threshold && (!best.x || Math.abs(d) < Math.abs(best.x.d))) best.x = { d, at: ox[j], o };
      const e = oy[j] - my[i];
      if (Math.abs(e) <= threshold && (!best.y || Math.abs(e) < Math.abs(best.y.d))) best.y = { d: e, at: oy[j], o };
    }
  }
  const dx = best.x ? best.x.d : 0, dy = best.y ? best.y.d : 0;
  const guides = [];
  const snapped = { ...moving, x: moving.x + dx, y: moving.y + dy };
  if (best.x) {
    // every card lined up on this x, not just the one that won, so the guide
    // runs through all of them
    const on = others.filter((o) => xs(o).some((v) => Math.abs(v - best.x.at) < 0.5));
    const top = Math.min(snapped.y, ...on.map((o) => o.y)), bottom = Math.max(snapped.y + snapped.h, ...on.map((o) => o.y + o.h));
    guides.push({ axis: "x", at: best.x.at, from: top - 12, to: bottom + 12 });
  }
  if (best.y) {
    const on = others.filter((o) => ys(o).some((v) => Math.abs(v - best.y.at) < 0.5));
    const left = Math.min(snapped.x, ...on.map((o) => o.x)), right = Math.max(snapped.x + snapped.w, ...on.map((o) => o.x + o.w));
    guides.push({ axis: "y", at: best.y.at, from: left - 12, to: right + 12 });
  }
  return { dx, dy, guides };
}

/** Rounds a position to the nearest grid point. */
export const snapToGrid = (p, size = 20) => ({ x: Math.round(p.x / size) * size, y: Math.round(p.y / size) * size });

const overlaps = (a, b, gap) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/**
 * The free spot nearest to `want` ({ x, y, w, h }) where a card of that size
 * overlaps no rect in `rects` (with `gap` space around it). Tries candidate
 * positions on a card-sized grid up to `rings` steps away, nearest first,
 * preferring a spot straight below or above (so New effect, used twice on one card, stacks the new cards
 * in a column instead of piling them up). Gives `want` back if nothing is free
 * within `rings` rings.
 */
export function findFreeSpot(rects, want, { gap = 24, stepX, stepY, rings = 8 } = {}) {
  const sx = stepX || want.w + gap, sy = stepY || want.h + gap;
  const free = (p) => !rects.some((r) => overlaps({ ...want, ...p }, r, gap));
  const start = { x: want.x, y: want.y };
  if (free(start)) return start;
  // every candidate within `rings` steps, nearest first; horizontal steps
  // count for more, so a free spot in the same column wins over one beside it
  const cands = [];
  for (let i = -rings; i <= rings; i++) for (let j = -rings; j <= rings; j++) {
    if (!i && !j) continue;
    cands.push({ x: want.x + i * sx, y: want.y + j * sy, d: Math.hypot(i * sx * 2, j * sy) });
  }
  cands.sort((a, b) => a.d - b.d);
  const hit = cands.find(free);
  return hit ? { x: Math.round(hit.x), y: Math.round(hit.y) } : start;
}

/** The ids of the rects that lie at least partly inside a box (for tests and keyboard select). */
export function rectsInBox(rects, box) {
  return rects.filter((r) => overlaps(r, box, 0)).map((r) => r.id);
}
