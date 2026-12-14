// ============================================================================
// Undo/redo history for model edits (roadmap 0.7.05)
// ============================================================================
// A pure reducer, so the rules can be tested without React. A history entry is
// a snapshot { concepts, edges, scenarios, settings } taken just BEFORE an
// edit (scenarios and settings since 0.7; a snapshot without them leaves them
// as they are when restored). Three rules keep
// the history useful rather than noisy:
//
//  1. Typing in one field is one step. A commit carries an optional key, such
//     as "concept:c3:name". Commits with the same key that follow each other
//     within COALESCE_MS of the previous keystroke add no new entry, so Undo
//     after typing a name restores the whole old name, not one letter.
//  2. A commit that would record the snapshot already on top of the stack is
//     skipped. Several call sites commit before the same change (a button that
//     commits, then calls an update function that commits again); only the
//     first one counts.
//  3. The stack keeps the last LIMIT entries.
//
// Undo and redo also end any typing run, so the next keystroke after an Undo
// starts a new step.

export const COALESCE_MS = 1500;
export const LIMIT = 50;

export const emptyHistory = () => ({ past: [], future: [], lastKey: null, lastAt: 0 });

/** Records `current` (the model before the edit) unless rules 1 or 2 apply. */
export function commit(h, current, key = null, now = Date.now()) {
  if (key && key === h.lastKey && now - h.lastAt <= COALESCE_MS) {
    return { ...h, lastAt: now };
  }
  const top = h.past[h.past.length - 1];
  if (top && top.concepts === current.concepts && top.edges === current.edges && top.scenarios === current.scenarios && top.settings === current.settings) {
    return { ...h, lastKey: key, lastAt: now };
  }
  return { past: [...h.past.slice(-(LIMIT - 1)), current], future: [], lastKey: key, lastAt: now };
}

/** Returns { history, restore } where restore is the snapshot to show, or null. */
export function undo(h, current) {
  if (!h.past.length) return { history: h, restore: null };
  const restore = h.past[h.past.length - 1];
  return { history: { past: h.past.slice(0, -1), future: [current, ...h.future], lastKey: null, lastAt: 0 }, restore };
}

export function redo(h, current) {
  if (!h.future.length) return { history: h, restore: null };
  const restore = h.future[0];
  return { history: { past: [...h.past, current], future: h.future.slice(1), lastKey: null, lastAt: 0 }, restore };
}

/** The coalescing key for a patch to one concept or relationship. */
export const editKey = (kind, id, patch) =>
  (patch && typeof patch === "object" ? `${kind}:${id}:${Object.keys(patch).sort().join(",")}` : `${kind}:${id}`);
