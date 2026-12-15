// ============================================================================
// Simulation dashboard parts (0.7 phase 2: roadmap tasks 0.7.08 to 0.7.13)
// ============================================================================
// Shown on the Scenarios & Simulation tab once runs exist:
//  RunOverview         one card per run: how it ended and what moved most
//  IterationExplorer   step through the runs iteration by iteration
//  RunSettingsPanel    the settings and scenario inputs behind the results
// The rules (status, comparisons, inputs) are in simulationReport.js.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Repeat, AlertTriangle, TrendingUp, Play, Pause, StepBack, StepForward, RotateCcw, Info } from "lucide-react";
import { t as tr } from "./i18n.js";
import {
  runStatus, statusLabel, statusExplain, describeSettings, settingsDifferences, settingsSnapshot,
  changeSeries, valuesAt, mostChangingConcepts, compareRuns, scenarioInputs, inputKindsText,
} from "./simulationReport.js";

const fmt = (v, d = 2) => (v > 0 ? "+" : v < 0 ? "-" : "") + Math.abs(v).toFixed(d);

const STATUS_STYLE = {
  settled: { Icon: CheckCircle2, cls: "border-emerald-300 bg-emerald-50 text-emerald-900" },
  slow: { Icon: AlertTriangle, cls: "border-amber-300 bg-amber-50 text-amber-900" },
  cycle: { Icon: Repeat, cls: "border-amber-300 bg-amber-50 text-amber-900" },
  "not-settled": { Icon: AlertTriangle, cls: "border-amber-300 bg-amber-50 text-amber-900" },
  diverged: { Icon: TrendingUp, cls: "border-red-300 bg-red-50 text-red-900" },
};

/** The run's status as a badge with an icon and words (never colour alone). */
export function RunStatusBadge({ status }) {
  if (!status) return null;
  const { Icon, cls } = STATUS_STYLE[status.kind] || STATUS_STYLE["not-settled"];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${cls}`} title={statusExplain(status)}>
      <Icon size={12} aria-hidden="true" />{statusLabel(status)}
    </span>
  );
}

/**
 * One card per run. The reference run (normally the baseline) shows its status
 * only; every other run also shows how many concepts end higher or lower than
 * in the reference, and the three that move most.
 */
export function RunOverview({ runs, referenceId, concepts, threshold, statusOf = (r) => runStatus(r.result, threshold) }) {
  const ref = runs.find((r) => r.id === referenceId);
  const unsteady = runs.filter((r) => r.result && statusOf(r)?.kind !== "settled");
  return (
    <div className="space-y-2">
      <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))" }}>
        {runs.map((r) => {
          const st = r.result ? statusOf(r) : null;
          const cmp = r.id !== referenceId && ref?.result && r.result ? compareRuns(ref.result, r.result, concepts) : null;
          return (
            <div key={r.id} className="rounded-md border border-slate-200 p-2.5 text-xs">
              <div className="font-semibold text-neutral-900 text-sm truncate" title={r.name}><span className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle" style={{ background: r.color }} aria-hidden="true" />{r.name}</div>
              <div className="mt-1">{r.result ? <RunStatusBadge status={st} /> : <span className="text-neutral-600 italic">{tr("Not run yet")}</span>}</div>
              {r.id === referenceId && r.result && <p className="mt-1.5 text-neutral-700">{tr("The reference: the other runs are compared with this one.")}</p>}
              {cmp && (
                <>
                  <p className="mt-1.5 text-neutral-800">
                    {tr("{up} higher, {down} lower, {same} about the same", { up: cmp.up, down: cmp.down, same: cmp.same })}
                    <span className="text-neutral-600"> ({tr("by more than 0.05")})</span>
                  </p>
                  {cmp.rows.filter((x) => Math.abs(x.delta) > 0.05).length > 0 && (
                    <ul className="mt-1 space-y-0.5">
                      {cmp.rows.filter((x) => Math.abs(x.delta) > 0.05).slice(0, 3).map((x) => (
                        <li key={x.id} className="flex justify-between gap-2">
                          <span className="truncate" title={x.name}>{x.name}</span>
                          <span className={`font-mono shrink-0 ${x.delta > 0 ? "text-lagoon-800" : "text-rose-700"}`}>{fmt(x.delta)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      {unsteady.length > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900 flex items-start gap-1.5" role="note">
          <AlertTriangle size={13} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>{unsteady.map((r) => r.name).join(", ")}</strong>{" "}
            {tr("did not clearly reach a steady state.")}{" "}
            {tr("Their end values may not be where the model settles, so differences with them are not differences between two steady states. Hover over a status for the reason; Iteration by iteration below shows what the run does.")}
          </span>
        </div>
      )}
    </div>
  );
}

/** Largest change per iteration, on a log scale, one line per run. */
function ChangeChart({ runs, t, threshold, onPick, height = 150 }) {
  const W = 640, H = height, L = 46, R = 10, T = 10, B = 26;
  const lines = runs.map((r) => ({ ...r, pts: changeSeries(r.result?.series) }));
  const maxIt = Math.max(1, ...lines.map((l) => l.pts.length));
  const all = lines.flatMap((l) => l.pts.map((p) => p.change)).filter((v) => v > 0);
  const lo = Math.min(threshold / 10, ...(all.length ? all : [threshold]));
  const hi = Math.max(1, ...all);
  const lg = (v) => Math.log10(Math.max(v, lo));
  const x = (i) => L + ((W - L - R) * i) / maxIt;
  const y = (v) => T + ((H - T - B) * (lg(hi) - lg(v))) / (lg(hi) - lg(lo) || 1);
  const decades = [];
  for (let e = Math.ceil(lg(lo)); e <= Math.floor(lg(hi)); e++) decades.push(e);
  const pick = (ev) => {
    const box = ev.currentTarget.getBoundingClientRect();
    const px = ((ev.clientX - box.left) / box.width) * W;
    onPick?.(Math.max(0, Math.min(maxIt, Math.round(((px - L) / (W - L - R)) * maxIt))));
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto cursor-crosshair select-none" role="img" onClick={pick}
      aria-label={tr("Largest change of any concept per iteration, on a logarithmic scale; the dashed line is the convergence threshold")}>
      <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="#f8fafc" />
      {decades.map((e) => (
        <g key={e}>
          <line x1={L} x2={W - R} y1={y(10 ** e)} y2={y(10 ** e)} stroke="#e2e8f0" />
          <text x={L - 4} y={y(10 ** e) + 3} fontSize={10} textAnchor="end" fill="#475569">{e >= 0 ? 10 ** e : `1e${e}`}</text>
        </g>
      ))}
      <line x1={L} x2={W - R} y1={y(threshold)} y2={y(threshold)} stroke="#0f766e" strokeDasharray="5 3" />
      <text x={W - R - 2} y={y(threshold) - 3} fontSize={10} textAnchor="end" fill="#0f766e">{tr("threshold")} {threshold}</text>
      {lines.map((l) => l.pts.length > 0 && (
        <polyline key={l.id} fill="none" stroke={l.color} strokeWidth={1.6}
          points={l.pts.map((p, i) => `${x(i + 1)},${y(p.change || lo)}`).join(" ")} />
      ))}
      <line x1={x(t)} x2={x(t)} y1={T} y2={H - B} stroke="#0f172a" strokeWidth={1} />
      <text x={L} y={H - 8} fontSize={10} fill="#475569">0</text>
      <text x={W - R} y={H - 8} fontSize={10} textAnchor="end" fill="#475569">{maxIt}</text>
      <text x={(L + W - R) / 2} y={H - 8} fontSize={10} textAnchor="middle" fill="#475569">{tr("iteration")}</text>
    </svg>
  );
}

/**
 * Step through the runs: a slider (with play, back and forward) chooses an
 * iteration; the bars show each concept's value at that iteration in every
 * run, and the chart above shows how much the runs still change per iteration.
 */
export function IterationExplorer({ runs, concepts, settings }) {
  const s = settingsSnapshot(settings);
  const maxT = Math.max(0, ...runs.map((r) => (r.result?.series?.length || 1) - 1));
  const [t, setT] = useState(maxT);
  const [playing, setPlaying] = useState(false);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => { setT(maxT); setPlaying(false); }, [maxT, runs.length]);
  const timer = useRef(0);
  useEffect(() => {
    if (!playing) return undefined;
    timer.current = setInterval(() => setT((v) => { if (v >= maxT) { setPlaying(false); return v; } return v + 1; }), Math.max(60, Math.min(400, 6000 / (maxT || 1))));
    return () => clearInterval(timer.current);
  }, [playing, maxT]);
  const results = useMemo(() => runs.map((r) => r.result).filter(Boolean), [runs]);
  const shown = useMemo(() => (showAll ? concepts : mostChangingConcepts(results, concepts, 12)), [showAll, concepts, results]);
  const linear = s.squashFunction === "linear";
  const scale = linear ? Math.max(1, ...results.flatMap((r) => shown.map((c) => Math.abs(valuesAt(r, t)[c.id] ?? 0)))) : 1;
  const stillChanging = runs.map((r) => {
    const cs = changeSeries(r.result?.series);
    const k = Math.min(t, cs.length) - 1;
    return { ...r, change: k >= 0 ? cs[k].change : null, ended: (r.result?.series?.length || 1) - 1 <= t };
  });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => { if (t >= maxT) setT(0); setPlaying((p) => !p); }} className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 text-xs hover:bg-slate-50" aria-label={playing ? tr("Pause") : tr("Play")}>
          {playing ? <Pause size={13} /> : <Play size={13} />}{playing ? tr("Pause") : tr("Play")}
        </button>
        <button onClick={() => { setPlaying(false); setT((v) => Math.max(0, v - 1)); }} className="p-1 rounded border border-slate-300 hover:bg-slate-50" aria-label={tr("One iteration back")} title={tr("One iteration back")}><StepBack size={13} /></button>
        <button onClick={() => { setPlaying(false); setT((v) => Math.min(maxT, v + 1)); }} className="p-1 rounded border border-slate-300 hover:bg-slate-50" aria-label={tr("One iteration forward")} title={tr("One iteration forward")}><StepForward size={13} /></button>
        <button onClick={() => { setPlaying(false); setT(0); }} className="p-1 rounded border border-slate-300 hover:bg-slate-50" aria-label={tr("Back to the start")} title={tr("Back to the start")}><RotateCcw size={13} /></button>
        <input type="range" min={0} max={maxT} step={1} value={t} onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }}
          className="flex-1 min-w-[10rem] accent-lagoon-600" aria-label={tr("Iteration")} />
        <span className="text-xs font-mono text-neutral-900 whitespace-nowrap text-right">{tr("Iteration {t} of {n}", { t, n: maxT })}</span>
      </div>
      <div>
        <p className="text-xs font-medium text-neutral-900 mb-1">{tr("How much the runs still change")}</p>
        <ChangeChart runs={runs} t={t} threshold={s.convergenceThreshold} onPick={(v) => { setPlaying(false); setT(v); }} />
        <p className="text-[13px] text-neutral-600">{tr("The largest change of any concept from one iteration to the next. A run has settled once its line stays under the dashed threshold; a line that keeps a regular zigzag is a cycle. Click the chart to jump to an iteration.")}</p>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-live="polite">
        {stillChanging.map((r) => (
          <span key={r.id} className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm inline-block" style={{ background: r.color }} aria-hidden="true" />
            <span className="font-medium">{r.name}:</span>
            <span className="text-neutral-700">{r.ended ? tr("run ended") : r.change === null ? tr("start") : tr("largest change {v}", { v: r.change < 0.0005 ? r.change.toExponential(1) : r.change.toFixed(3) })}</span>
          </span>
        ))}
      </div>
      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-medium text-neutral-900">{tr("Value of each concept at iteration {t}", { t })}</p>
          {concepts.length > 12 && (
            <button onClick={() => setShowAll((v) => !v)} className="text-xs text-lagoon-700 hover:underline">
              {showAll ? tr("Show the 12 that change most") : tr("Show all {n} concepts", { n: concepts.length })}
            </button>
          )}
        </div>
        <div className="space-y-1">
          {shown.map((c) => (
            <div key={c.id} className="grid items-center gap-2 text-xs" style={{ gridTemplateColumns: "minmax(8rem, 14rem) 1fr" }}>
              <span className="truncate text-neutral-900" title={c.name}>{c.name}</span>
              <div className="space-y-0.5">
                {runs.map((r) => {
                  const v = r.result ? valuesAt(r.result, t)[c.id] ?? 0 : null;
                  if (v === null) return null;
                  const w = Math.min(50, (Math.abs(v) / scale) * 50);
                  return (
                    <div key={r.id} className="relative h-2.5 bg-slate-100 rounded-sm" title={`${r.name}: ${v.toFixed(3)}`}>
                      <div className="absolute top-0 bottom-0 w-px bg-slate-400" style={{ left: "50%" }} />
                      <div className="absolute top-0 bottom-0 rounded-sm" style={{ background: r.color, left: v >= 0 ? "50%" : `${50 - w}%`, width: `${w}%` }} />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-1.5 text-[13px] text-neutral-600">
          {linear ? tr("Bars run from the centre (0); the scale is set by the largest value shown.") : tr("Bars run from the centre (0) to -1 on the left and +1 on the right.")}{" "}
          {tr("Iterations are steps of the model, not years.")}
        </p>
      </div>
    </div>
  );
}

/**
 * The settings every run in this comparison used, what each scenario changes,
 * and, if the settings have changed since the runs, exactly what changed.
 */
export function RunSettingsPanel({ runs, ranWith, currentSettings, scenarios, concepts, edges }) {
  const now = settingsSnapshot(currentSettings);
  const used = ranWith || now;
  const changed = ranWith ? settingsDifferences(ranWith, now) : [];
  return (
    <div className="space-y-4 text-xs">
      <div>
        <p className="font-semibold text-neutral-900 mb-1">{tr("Simulation settings")}</p>
        <p className="text-neutral-700 mb-1.5">{tr("Every run in this comparison used the same settings, so the differences between the runs come from the scenarios alone.")}</p>
        {changed.length > 0 && (
          <div className="mb-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-amber-900 flex items-start gap-1.5" role="note">
            <Info size={13} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{tr("The settings have changed since these runs:")} {changed.map((d) => `${d.label} ${d.before} → ${d.after}`).join("; ")}. {tr("Run the simulation again to use the new settings.")}</span>
          </div>
        )}
        <table className="w-full max-w-3xl">
          <tbody>
            {describeSettings(used).map((r) => (
              <tr key={r.key} className="border-b border-slate-100 align-top">
                <td className="py-1 pr-3 font-medium text-neutral-900 whitespace-nowrap">{r.label}</td>
                <td className="py-1 pr-3 font-mono text-neutral-900 whitespace-nowrap">{r.value}</td>
                <td className="py-1 text-neutral-700">{r.explain}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <p className="font-semibold text-neutral-900 mb-1">{tr("Starting values and what each scenario changes")}</p>
        <p className="text-neutral-700 mb-1.5">{tr("Every run starts from the starting values set in the Model editor, unless a scenario sets its own. Scenarios never add or remove concepts or relationships.")}</p>
        <div className="space-y-2">
          {runs.map((r) => {
            const sc = scenarios.find((x) => x.id === r.id);
            const inp = scenarioInputs(sc, concepts, edges);
            return (
              <div key={r.id} className="rounded-md border border-slate-200 p-2">
                <p><span className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle" style={{ background: r.color }} aria-hidden="true" /><strong>{r.name}</strong> {tr("changes")} {inputKindsText(inp.kinds)}.</p>
                {(inp.held.length > 0 || inp.starts.length > 0 || inp.weights.length > 0) && (
                  <ul className="mt-1 space-y-0.5 text-neutral-800">
                    {inp.held.map((h) => (
                      <li key={`h${h.id}`}>{tr("Holds")} <strong>{h.name}</strong> {tr("at")} <span className="font-mono">{h.value}</span>
                        {h.timing && <span className="text-neutral-600"> ({tr("from iteration {s}", { s: h.timing.start })}{h.timing.duration ? `, ${tr("for {d} iterations", { d: h.timing.duration })}` : ""}{h.timing.ramp ? `, ${tr("phased in over {r}", { r: h.timing.ramp })}` : ""})</span>}
                      </li>
                    ))}
                    {inp.starts.map((x) => <li key={`s${x.id}`}>{tr("Starts")} <strong>{x.name}</strong> {tr("at")} <span className="font-mono">{x.value}</span> <span className="text-neutral-600">({tr("model: {v}", { v: x.model })})</span></li>)}
                    {inp.weights.map((w) => <li key={`w${w.id}`}>{tr("Sets the weight of")} <strong>{w.label}</strong> {tr("to")} <span className="font-mono">{w.value}</span> <span className="text-neutral-600">({tr("model: {v}", { v: w.model })})</span></li>)}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-neutral-600">{tr("These are simulated consequences of the map as drawn, under these settings. They show what the assumptions in the map imply, not measured or predicted effects.")}</p>
    </div>
  );
}
