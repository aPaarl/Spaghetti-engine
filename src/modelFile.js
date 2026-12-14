// ============================================================================
// Model files: export with their configuration, validated import (0.7 phase 3)
// ============================================================================
// Roadmap tasks 0.7.15 (record the simulation configuration with the model and
// its results) and 0.7.16 (validate a file before it becomes a model). Pure
// functions, tested in tests/test_model_file.mjs.
//
// Compatibility. An exported file keeps the shape every earlier version
// wrote and read: concepts, edges, scenarios and settings at the top level.
// Everything added in 0.7 (format, version, the name, the run record, checks
// and notes) sits beside them, so a file from 0.7 still opens in 0.6, and a
// file from 0.4 to 0.6 opens here unchanged.
import { t as tr } from "./i18n.js";
import { settingsSnapshot, describeSettings } from "./simulationReport.js";

export const MODEL_FORMAT = "spaghetti-engine-model";
/** 1 = the plain files of 0.4 to 0.6 (no format field); 2 = 0.7, with the records below. */
export const MODEL_FORMAT_VERSION = 2;
/** Above this many concepts the app becomes too slow to be useful; such a file is refused. */
export const MAX_CONCEPTS = 3000;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

const LIMITATIONS =
  "Fuzzy cognitive map. Weights and starting values express the judgement of the people who drew the map, not measured quantities. " +
  "Simulated runs show what the map's assumptions imply under the recorded settings; they are not forecasts and do not establish causal effects.";

/**
 * The content of an exported model file.
 *   lastRun  { at, settings, runs: [{ scenarioId, name, status, iterations, final }] } or null
 *   checks   [{ id, level, title }] from the Model check, at the time of export
 */
export function buildModelFile({ name = "", concepts, edges, scenarios, settings, appVersion = "", lastRun = null, checks = [], now = Date.now() }) {
  const snap = settingsSnapshot(settings);
  return {
    format: MODEL_FORMAT,
    formatVersion: MODEL_FORMAT_VERSION,
    app: { name: "The Spaghetti Engine", version: appVersion },
    exportedAt: new Date(now).toISOString(),
    name: String(name || ""),
    concepts, edges, scenarios, settings,
    simulation: {
      method: "Fuzzy cognitive map, A(t+1) = f(A(t) + W A(t)) (relative rule) or f(W A(t)) (absolute rule)",
      settings: snap,
      settingsInWords: describeSettings(snap).map((r) => `${r.label}: ${r.value}`),
      lastRun: lastRun ? {
        at: new Date(lastRun.at ?? now).toISOString(),
        settings: lastRun.settings || snap,
        runs: (lastRun.runs || []).map((r) => ({ scenarioId: r.scenarioId, name: r.name, status: r.status, iterations: r.iterations, final: r.final })),
      } : null,
    },
    checks: checks.map((c) => ({ id: c.id, level: c.level, title: c.title })),
    notes: LIMITATIONS,
  };
}

/** Line and column of a character offset, for a readable JSON error. */
function lineCol(text, pos) {
  const before = text.slice(0, pos);
  const line = before.split("\n").length;
  return { line, column: pos - before.lastIndexOf("\n") };
}

const fail = (code, message) => ({ ok: false, error: { code, message }, warnings: [] });

/**
 * Reads the text of a file as a model. `sanitize` is the app's sanitizeModel
 * (passed in so this module stays free of the React code). Returns
 *   { ok: true, data, warnings, meta } or { ok: false, error: { code, message } }
 * data is the sanitized model with its list of repairs (data.fixes); meta
 * has the recorded name, format version, app version, export date and run.
 * Nothing is changed in the app by this function: the caller decides.
 */
export function readModelFile(text, sanitize, { bytes } = {}) {
  if (typeof text !== "string" || !text.trim()) return fail("empty", tr("The file is empty."));
  if ((bytes ?? text.length) > MAX_FILE_BYTES) return fail("too-large", tr("The file is larger than 20 MB, far more than any model needs. Check that this is a model file."));
  let raw;
  try {
    raw = JSON.parse(text.replace(/^﻿/, ""));
  } catch (err) {
    const m = /position (\d+)/.exec(String(err?.message || ""));
    const where = m ? lineCol(text, Number(m[1])) : null;
    const looksCsv = /^[^{[\n]*[,;\t][^\n]*\n/.test(text.trim());
    return fail("not-json", (looksCsv
      ? tr("This looks like a table (CSV), not a model file. A weight matrix can be brought in with Paste a matrix on the Model editor tab.")
      : tr("The file is not valid JSON, so it cannot be a model saved with Export JSON."))
      + (where ? " " + tr("The first problem is at line {line}, column {column}.", where) : ""));
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return fail("not-model", tr("The file holds JSON, but not a model: a model file is an object with a list of concepts."));
  }
  if (!Array.isArray(raw.concepts)) {
    const other = Array.isArray(raw.nodes) || Array.isArray(raw.links) || Array.isArray(raw.elements);
    return fail("no-concepts", other
      ? tr("This looks like a network file from another program (it has nodes or links, not concepts and edges). Export the network from that program as a weight matrix and use Paste a matrix on the Model editor tab.")
      : tr("The file has no list of concepts, so it is not a Spaghetti Engine model."));
  }
  if (raw.concepts.length > MAX_CONCEPTS) {
    return fail("too-many", tr("The file has {n} concepts; the app handles at most {max}. Split the model, for example by module.", { n: raw.concepts.length, max: MAX_CONCEPTS }));
  }
  const warnings = [];
  if (raw.format !== undefined && raw.format !== MODEL_FORMAT) {
    return fail("other-format", tr("The file says it is a \"{f}\", not a Spaghetti Engine model.", { f: String(raw.format) }));
  }
  const version = raw.format === MODEL_FORMAT ? Number(raw.formatVersion) || 1 : 1;
  if (version > MODEL_FORMAT_VERSION) {
    warnings.push(tr("The file was saved by a newer version of the app (file format {v}). Parts it added may be left out.", { v: version }));
  }
  const data = sanitize(raw);
  if (!data) return fail("not-model", tr("The file could not be read as a model."));
  if (!data.concepts.length) {
    return fail("empty-model", raw.concepts.length
      ? tr("None of the {n} entries in the list of concepts is a usable concept.", { n: raw.concepts.length })
      : tr("The model in the file has no concepts."));
  }
  const droppedConcepts = raw.concepts.length - data.concepts.length;
  if (droppedConcepts > 0) warnings.push(tr("{n} entries in the list of concepts were not concepts and were left out.", { n: droppedConcepts }));
  return {
    ok: true, data, warnings,
    meta: {
      name: typeof raw.name === "string" ? raw.name.trim() : "",
      formatVersion: version,
      appVersion: raw.app?.version ? String(raw.app.version) : "",
      exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : "",
      lastRun: raw.simulation?.lastRun || null,
    },
  };
}

/** Counts for the preview shown before an imported file becomes a model. */
export function importSummary(data) {
  const modules = new Set(data.concepts.map((c) => String(c.category || "").trim()).filter(Boolean));
  return {
    concepts: data.concepts.length,
    relationships: data.edges.length,
    scenarios: data.scenarios.filter((s) => s.id !== "baseline").length,
    modules: modules.size,
    settings: describeSettings(settingsSnapshot(data.settings)).map((r) => `${r.label}: ${r.value}`),
    repairs: data.fixes?.length || 0,
  };
}
