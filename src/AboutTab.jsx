// "About & documentation": what the Spaghetti Engine is, how to start, the
// documentation as PDF downloads, who it is for, how to cite it, and who to
// contact. Written as a plain research page: prose, lists and a table, a
// real map as the figure, and no slogans, gradients or icon tiles.
import React, { useState } from "react";
import {
  BookOpen, FileText, ScrollText, Copy, Check, Users, GraduationCap,
  Microscope, ArrowRight, Landmark, ExternalLink, Gamepad2, Compass, HelpCircle,
  Sprout, ArrowLeft, Merge,
} from "lucide-react";
import pkg from "../package.json";
import manifest from "./docs-manifest.json";
import { AUDIENCE_PAGES, AUDIENCE_PAGES_NL } from "./audiencePages.js";
import { t as tr, pick } from "./i18n.js";

export const APP_VERSION = pkg.version;
export const CONTACT = {
  name: "Alfred Paarlberg",
  email: "alfred.paarlberg@wur.nl",
};

const BASE = import.meta.env.BASE_URL || "/";
const CITE_YEAR = 2026;
const docUrl = (file) => `${BASE}docs/${file}`;

const DOCS = [
  {
    key: "manual", icon: BookOpen, title: tr("User Manual"), audience: tr("For everyone who uses the tool"),
    blurb: tr("How to build a model, run every analysis, read the results, export your work, and solve common problems. Includes a primer on fuzzy cognitive maps and a glossary.")
  },
  {
    key: "annex", icon: ScrollText, title: tr("Methodological Annex"), audience: tr("For researchers and reviewers"),
    blurb: tr("The formal, mathematical, and theoretical basis of every method in the tool, with the equations behind each reported number.")
  },
  {
    key: "devlog", icon: FileText, title: tr("Development Log"), audience: tr("For developers and collaborators"),
    blurb: tr("What changed in this release, the implementation choices behind it, the defects found and fixed, how the work was verified, and the known limitations.")
  },
];

const AUDIENCES = [
  { id: "researchers", icon: Microscope, title: tr("Researchers"), text: tr("Traceable models of complex systems") },
  { id: "facilitators", icon: Users, title: tr("Facilitators"), text: tr("Build maps live with stakeholders") },
  { id: "policy", icon: Landmark, title: tr("Policy makers"), text: tr("Test what-if questions and interventions") },
  { id: "stakeholders", icon: Sprout, title: tr("Local stakeholders"), text: tr("Make your knowledge of the system visible") },
  { id: "education", icon: GraduationCap, title: tr("Students and teachers"), text: tr("Learn with the guide and the game") },
];

const jump = (id) => (e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

function SizeLabel({ doc }) {
  if (!doc || !doc.pages) return null;
  const mb = doc.sizeKB >= 1024 ? `${(doc.sizeKB / 1024).toFixed(1)} MB` : `${doc.sizeKB} KB`;
  return <>{doc.pages} {tr("pages")}, {mb}</>;
}

// One group's page: why they would use the tool, a typical way of working
// (each step opens its tab), what they take away and what to keep in mind.
function AudiencePage({ id, onBack, onSwitch, onOpenTab, onOpenGuide, onOpenGame, onOpenCombine, onOpenWorkshop }) {
  const page = pick(AUDIENCE_PAGES, AUDIENCE_PAGES_NL)[id];
  const meta = AUDIENCES.find((a) => a.id === id);
  const doc = DOCS.find((d) => d.key === page.doc);
  const docFile = manifest.documents[page.doc];
  const actions = {
    combine: { run: onOpenCombine, label: tr("Open Combine maps"), icon: Merge },
    guide: { run: onOpenGuide, label: tr("Open the guide"), icon: Compass },
    game: { run: onOpenGame, label: tr("Play the game"), icon: Gamepad2 },
    workshop: { run: onOpenWorkshop, label: tr("Prepare a workshop"), icon: Users },
  };
  const DocIcon = doc?.icon;
  const list = (items) => (
    <ul className="space-y-2">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5 text-sm text-neutral-700 leading-relaxed"><Check size={16} className="text-lagoon-600 shrink-0 mt-0.5" />{t}</li>
      ))}
    </ul>
  );
  return (
    <div className="se-about max-w-4xl mx-auto space-y-8 pb-6">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-lagoon-700 hover:text-lagoon-900"><ArrowLeft size={15} /> {tr("Back to About")}</button>
      <header className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="space-y-1">
          <div className="text-[15px] text-neutral-600">{tr("Who it is for")}</div>
          <h1 className="se-display text-3xl font-semibold text-ink">{page.title}</h1>
        </div>
      </header>
      <p className="text-[17px] leading-relaxed text-neutral-700">{page.lead}</p>

      <section className="space-y-3">
        <h2 className="se-display text-xl font-semibold text-ink">{tr("What it helps you do")}</h2>
        {list(page.purpose)}
      </section>

      <section className="space-y-3">
        <h2 className="se-display text-xl font-semibold text-ink">{tr("A typical way of working")}</h2>
        <ol className="space-y-3">
          {page.steps.map((s, i) => {
            const act = s.action ? actions[s.action] : null;
            const ActIcon = act?.icon;
            return (
              <li key={s.title} className="rounded-md bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-lagoon-700 text-white flex items-center justify-center text-sm font-bold shrink-0">{i + 1}</span>
                <div className="flex-1 space-y-0.5">
                  <div className="text-sm font-semibold text-ink">{s.title}</div>
                  <p className="text-sm text-neutral-700 leading-relaxed">{s.text}</p>
                </div>
                {act ? (
                  <button onClick={act.run} className="self-start sm:self-center shrink-0 text-[14px] font-semibold text-lagoon-700 hover:text-lagoon-900 inline-flex items-center gap-1"><ActIcon size={14} />{act.label}</button>
                ) : (
                  <button onClick={() => onOpenTab(s.tab)} className="self-start sm:self-center shrink-0 text-[14px] font-semibold text-lagoon-700 hover:text-lagoon-900 inline-flex items-center gap-1">{tr("Open")} <ArrowRight size={14} /></button>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="rounded-md bg-white border border-slate-200 p-5 space-y-3">
          <h2 className="se-display text-lg font-semibold text-ink">{tr("What you take away")}</h2>
          {list(page.outputs)}
        </section>
        <section className="rounded-md bg-white border border-slate-200 p-5 space-y-3">
          <h2 className="se-display text-lg font-semibold text-ink">{tr("Keep in mind")}</h2>
          <ul className="space-y-2">{page.caveats.map((t) => <li key={t} className="flex gap-2.5 text-sm text-neutral-800 leading-relaxed"><HelpCircle size={16} className="text-amber-700 shrink-0 mt-0.5" />{t}</li>)}</ul>
        </section>
      </div>

      {doc && docFile && (
        <section className="rounded-md bg-white border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <DocIcon size={26} className="text-lagoon-700 shrink-0" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-ink">{tr("Recommended reading:")} {doc.title}</div>
            <p className="text-sm text-neutral-700">{doc.blurb}</p>
          </div>
          <a href={docUrl(docFile.file)} target="_blank" rel="noreferrer" className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-lagoon-700 text-white text-[14px] font-semibold hover:bg-lagoon-800"><ExternalLink size={14} /> {tr("Read online")}</a>
        </section>
      )}

      <nav className="space-y-2">
        <div className="text-[14px] font-semibold text-neutral-600">{tr("Other groups")}</div>
        <div className="flex flex-wrap gap-2">
          {AUDIENCES.filter((a) => a.id !== id).map((a) => (
            <button key={a.id} onClick={() => onSwitch(a.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-[14px] text-ink hover:border-lagoon-300 hover:text-lagoon-800">{a.title}</button>
          ))}
        </div>
      </nav>
    </div>
  );
}

export default function AboutTab({ onOpenTab, onOpenGuide, onOpenGame, onOpenCombine, onOpenWorkshop, onOpenExample }) {
  const [copied, setCopied] = useState(false);
  const [audience, setAudience] = useState(null);
  const [cited, setCited] = useState(false);
  const showAudience = (id) => { setAudience(id); setTimeout(() => document.querySelector(".se-about")?.scrollIntoView({ block: "start" }), 0); };
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the address is on screen and in the link */ }
  };
  const mailto = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`The Spaghetti Engine v${APP_VERSION}`)}`;
  const docsCurrent = manifest.version === APP_VERSION;

  if (audience && AUDIENCE_PAGES[audience]) {
    return (
      <AudiencePage
        id={audience} onSwitch={showAudience}
        onBack={() => { setAudience(null); setTimeout(() => document.getElementById("about-who")?.scrollIntoView({ block: "start" }), 0); }}
        onOpenTab={onOpenTab} onOpenGuide={onOpenGuide} onOpenGame={onOpenGame} onOpenCombine={onOpenCombine} onOpenWorkshop={onOpenWorkshop}
      />
    );
  }

  const citation = tr("Paarlberg, A. ({y}). The Spaghetti Engine (version {v}) [Computer software]. Wageningen University & Research. https://spaghetti-engine.netlify.app/", { y: CITE_YEAR, v: APP_VERSION });
  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setCited(true);
      setTimeout(() => setCited(false), 2000);
    } catch { /* clipboard blocked: the citation is on screen */ }
  };
  const link = "font-medium text-lagoon-800 underline underline-offset-2 decoration-lagoon-300 hover:decoration-lagoon-700";
  const h2 = "se-display text-[22px] font-semibold text-ink border-b border-slate-300 pb-1.5";

  return (
    <div className="se-about se-plain max-w-5xl mx-auto space-y-9 pb-6 text-neutral-800">
      {/* Introduction: two short lines and a real map, no slogan or illustration */}
      <section className="grid lg:grid-cols-[1fr_1.1fr] gap-8 items-start pt-2">
        <div className="space-y-4">
          <h1 className="se-display text-[34px] sm:text-[40px] font-semibold leading-tight text-ink">The Spaghetti Engine</h1>
          <p className="text-[18px] leading-relaxed">{tr("Build, simulate and analyse fuzzy cognitive maps in your browser.")}</p>
          <p className="text-[15px] leading-relaxed text-neutral-600">
            {tr("By {name}, Wageningen University & Research. Version {v}. No account needed; your model stays on your computer.", { name: CONTACT.name, v: APP_VERSION })}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button onClick={() => onOpenTab("network")} className="px-4 py-2 rounded-md bg-lagoon-700 text-white text-sm font-semibold hover:bg-lagoon-800">
              {tr("Start building a map")}
            </button>
            {onOpenExample && (
              <button onClick={onOpenExample} className="px-4 py-2 rounded-md border border-slate-300 bg-white text-sm font-semibold text-ink hover:border-lagoon-600" title={tr("Opens a small local food system map as a new model, with illustrative values, so you can see how a finished map looks and try a simulation.")}>
                {tr("Open the example model")}
              </button>
            )}
          </div>
          <p className="text-[15px]">
            <button onClick={onOpenGuide} className={link}>{tr("Getting started guide")}</button>
            <span className="text-neutral-400"> · </span>
            <button onClick={onOpenGame} className={link}>{tr("Meinweg game")}</button>
            <span className="text-neutral-400"> · </span>
            <button onClick={onOpenWorkshop} className={link}>{tr("Workshop planner")}</button>
          </p>
        </div>
        <figure className="space-y-2">
          <img src={`${BASE}about-example-map.png`} alt={tr("The local food system example map: eight concepts joined by positive and negative relationships, each with a weight.")} className="w-full border border-slate-300 bg-white" width="1200" height="751" />
          <figcaption className="text-[14px] leading-snug text-neutral-600">
            <span className="font-semibold text-neutral-700">{tr("Figure 1.")}</span> {tr("Example map of a local food system (illustrative values).")}
          </figcaption>
        </figure>
      </section>

      {/* Documentation */}
      <section id="documentation" className="scroll-mt-4 space-y-3">
        <h2 className={h2}>{tr("Documentation")}</h2>
        {!docsCurrent && <p className="text-[15px] text-neutral-600">{tr("These describe version {d}.", { d: manifest.version })}</p>}
        <table className="w-full text-left text-[15px]">
          <tbody>
            {DOCS.map(({ key, title, audience }) => {
              const doc = manifest.documents[key];
              return (
                <tr key={key}>
                  <td className="font-semibold text-ink whitespace-nowrap">{title}</td>
                  <td className="text-neutral-600">{audience}</td>
                  <td className="whitespace-nowrap text-right">
                    <a href={docUrl(doc.file)} target="_blank" rel="noreferrer" className={link}>{tr("Read online")}</a>
                    <span className="text-neutral-400"> · </span>
                    <a href={docUrl(doc.file)} download={doc.file} className={link}>PDF</a>
                    <span className="text-[13px] text-neutral-500"> ({doc.pages} {tr("pages")})</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Who */}
      <section id="about-who" className="scroll-mt-4 space-y-3">
        <h2 className={h2}>{tr("Who it is for")}</h2>
        <p className="leading-relaxed">
          {AUDIENCES.map(({ id, title }, i) => (
            <React.Fragment key={id}>
              {i > 0 && <span className="text-neutral-400"> · </span>}
              <button onClick={() => showAudience(id)} className={link}>{title}</button>
            </React.Fragment>
          ))}
        </p>
      </section>

      {/* Cite and contact */}
      <section id="about-cite" className="scroll-mt-4 space-y-3">
        <h2 className={h2}>{tr("Cite and contact")}</h2>
        <p className="text-[15px] leading-relaxed">
          {citation}{" "}
          <button onClick={copyCitation} className="text-[14px] text-neutral-500 hover:text-lagoon-800 inline-flex items-center gap-1 align-middle">
            {cited ? <><Check size={13} /> {tr("Copied")}</> : <><Copy size={13} /> {tr("copy")}</>}
          </button>
        </p>
        <p id="about-contact" className="text-[15px] leading-relaxed">
          <a href={mailto} className={link}>{CONTACT.email}</a>{" "}
          <button onClick={copyEmail} className="text-[14px] text-neutral-500 hover:text-lagoon-800 inline-flex items-center gap-1 align-middle">
            {copied ? <><Check size={13} /> {tr("Copied")}</> : <><Copy size={13} /> {tr("copy")}</>}
          </button>
          <span className="text-neutral-400"> · </span>
          <a href="https://github.com/aPaarl/Spaghetti-engine" target="_blank" rel="noreferrer" className={link}>{tr("Source code")}</a>
        </p>
      </section>
    </div>
  );
}
