// ============================================================================
// Shared pieces of the simulation results (roadmap 0.7.08 to 0.7.13)
// ============================================================================
// RunStatusNote   the convergence status of a run, when it needs a caveat
// RunStatusChip   the same status as a small label, for one scenario
// RunSettingsStrip the settings a result was produced with, beside the result,
//                 and whether the current settings differ from them
// IterationStepper step through a run iteration by iteration
// The logic lives in src/runDiagnostics.js.
import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, SlidersHorizontal, ChevronLeft, ChevronRight } from "lucide-react";
import { t as tr, getLang } from "./i18n.js";
import { RESULT_SETTINGS, settingDifferences, runRecord } from "./runDiagnostics.js";

const TONE = {
  good: "bg-lagoon-50 border-lagoon-200 text-lagoon-900",
  warn: "bg-amber-50 border-amber-300 text-amber-900",
  bad: "bg-rose-50 border-rose-300 text-rose-900",
};

/** A caveat box for a run that did not settle cleanly; nothing for a clean run. */
export function RunStatusNote({ diag }) {
  if (!diag || diag.status === "settled") return null;
  return (
    <div className={`rounded-md border p-3 text-xs flex items-start gap-2 ${TONE[diag.tone] || TONE.warn}`} role="note">
      <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="font-semibold">{diag.label}</p>
        <p className="mt-0.5 leading-snug">{diag.text}</p>
      </div>
    </div>
  );
}

/** The status of one run as a small label, with the explanation as its tooltip. */
export function RunStatusChip({ diag }) {
  if (!diag) return null;
  const Icon = diag.status === "settled" ? CheckCircle2 : AlertTriangle;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[13px] ${TONE[diag.tone] || TONE.warn}`} title={diag.text}>
      <Icon size={12} aria-hidden="true" />{diag.label}
      <span className="opacity-75">&middot; {diag.iterations} {tr("it.")}</span>
    </span>
  );
}

const fmt = (k, v) => {
  if (v === undefined || v === null) return "-";
  if (k === "convergenceThreshold") return String(v);
  if (k === "squashFunction") return v === "linear" ? tr("none (linear)") : v;
  if (k === "updateRule") return v === "absolute" ? tr("absolute (Kosko)") : tr("relative (keeps own value)");
  return String(v);
};

/**
 * The settings a result was produced with. `record` comes from runRecord()
 * at run time; `current` are the settings now. When they differ, the
 * differences are listed so the reader knows the result predates them.
 */
export function RunSettingsStrip({ record, current, startLabel = null }) {
  const diffs = useMemo(() => (record && current ? settingDifferences([record, runRecord(current)]) : []), [record, current]);
  if (!record) return null;
  const when = record.at ? new Date(record.at).toLocaleString(getLang() === "nl" ? "nl-NL" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  return (
    <div className="rounded-md border border-slate-200 bg-white/80 px-3 py-2 text-[13px] text-neutral-800" data-run-settings>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1 font-semibold text-neutral-900"><SlidersHorizontal size={13} aria-hidden="true" />{tr("Settings of this run")}</span>
        {RESULT_SETTINGS.map(([k, label]) => (
          <span key={k}><span className="text-neutral-600">{tr(label)}:</span> <span className="font-mono">{fmt(k, record.settings[k])}</span></span>
        ))}
        {startLabel && <span><span className="text-neutral-600">{tr("Start from")}:</span> {startLabel}</span>}
        {when && <span className="text-neutral-500">{tr("run at")} {when}</span>}
      </div>
      {diffs.length > 0 && (
        <p className="mt-1 text-amber-800">
          {tr("The settings have changed since this run:")} {diffs.map(([k, label, vals]) => `${tr(label)} ${fmt(k, vals[0])} → ${fmt(k, vals[1])}`).join("; ")}. {tr("Run again to update the result.")}
        </p>
      )}
    </div>
  );
}

/**
 * Steps through a run one iteration at a time: the value of every concept at
 * the chosen iteration, and how much it changed in that step. Concepts are
 * listed in the order given (the caller sorts them).
 */
export function IterationStepper({ series, concepts, colorOf = () => "#137d78" }) {
  const last = Math.max(0, (series?.length || 1) - 1);
  const [t, setT] = useState(last);
  const at = Math.min(t, last);
  const now = series?.[at]?.values || {};
  const prev = series?.[Math.max(0, at - 1)]?.values || now;
  const maxStep = Math.max(0, ...concepts.map((c) => Math.abs((now[c.id] ?? 0) - (prev[c.id] ?? 0))));
  if (!series?.length) return null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setT(Math.max(0, at - 1))} disabled={at === 0} aria-label={tr("Previous iteration")} className="p-1 rounded border border-slate-300 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft size={15} /></button>
        <input type="range" min={0} max={last} step={1} value={at} onChange={(e) => setT(Number(e.target.value))} className="flex-1 min-w-[160px] accent-lagoon-700" aria-label={tr("Iteration")} />
        <button onClick={() => setT(Math.min(last, at + 1))} disabled={at === last} aria-label={tr("Next iteration")} className="p-1 rounded border border-slate-300 hover:bg-slate-50 disabled:opacity-40"><ChevronRight size={15} /></button>
        <span className="text-xs text-neutral-900 tabular-nums min-w-[9rem]">{tr("Iteration")} <strong>{at}</strong> {tr("of")} {last}</span>
        <span className="text-xs text-neutral-600 tabular-nums">{tr("largest change in this step")}: <span className="font-mono">{maxStep.toFixed(4)}</span></span>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-neutral-600">
            <th className="font-medium">{tr("Concept")}</th>
            <th className="font-medium w-[40%]">{tr("Activation")}</th>
            <th className="font-medium text-right">{tr("Value")}</th>
            <th className="font-medium text-right">{tr("Change in this step")}</th>
          </tr>
        </thead>
        <tbody>
          {concepts.map((c) => {
            const v = now[c.id] ?? 0, raw = v - (prev[c.id] ?? 0), d = Math.abs(raw) < 5e-5 ? 0 : raw;
            return (
              <tr key={c.id}>
                <td className="pr-2">{c.name}</td>
                <td>
                  <div className="relative h-3 bg-slate-100 rounded" aria-hidden="true">
                    <div className="absolute top-0 bottom-0 left-1/2 w-px bg-slate-400" />
                    <div className="absolute top-0 bottom-0 rounded" style={{ background: colorOf(c), left: v >= 0 ? "50%" : `${50 + v * 50}%`, width: `${Math.abs(v) * 50}%` }} />
                  </div>
                </td>
                <td className="text-right font-mono">{v.toFixed(3)}</td>
                <td className={`text-right font-mono ${Math.abs(d) < 1e-6 ? "text-neutral-400" : d > 0 ? "text-green-700" : "text-orange-700"}`}>{d > 0 ? "+" : d < 0 ? "" : "\u00b1"}{d.toFixed(4)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
