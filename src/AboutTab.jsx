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

const STEPS = [
  { tab: "editor", title: tr("Start a model"), text: tr("Open the model menu at the top left to start a new model or open one you saved before."), link: tr("Open the Model editor") },
  { tab: "network", title: tr("Draw the map"), text: tr("Add concepts, drag to connect them, and set the direction and strength of each relationship."), link: tr("Open the Network tab") },
  { tab: "equilibrium", title: tr("See what it implies"), text: tr("Run the baseline to see where the system settles, then test interventions against it."), link: tr("Open Baseline Equilibrium") },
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
    <div className="se-about se-plain max-w-5xl mx-auto space-y-10 pb-6 text-neutral-800">
      {/* Introduction: plain text and a real map, no slogan or illustration */}
      <section className="grid lg:grid-cols-[1fr_1.05fr] gap-8 items-start pt-2">
        <div className="space-y-4">
          <h1 className="se-display text-[34px] sm:text-[40px] font-semibold leading-tight text-ink">The Spaghetti Engine</h1>
          <p className="text-[17px] leading-relaxed">
            {tr("A browser tool for building, simulating and analysing fuzzy cognitive maps. It is developed by {name} at Wageningen University & Research as part of a PhD project, and every method it uses is described in a methodological annex.", { name: CONTACT.name })}
          </p>
          <p className="text-[15px] leading-relaxed text-neutral-600">
            {tr("Version {v} (prototype). The tool runs entirely in your browser: there is no account, and your model stays on your computer.", { v: APP_VERSION })}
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
          <p className="text-[15px] leading-relaxed">
            {tr("Running a workshop?")}{" "}
            <button onClick={onOpenWorkshop} className={link}>{tr("Prepare it with the workshop planner")}</button>.
          </p>
        </div>
        <figure className="space-y-2">
          <img src={`${BASE}about-example-map.png`} alt={tr("The local food system example map: eight concepts joined by positive and negative relationships, each with a weight.")} className="w-full border border-slate-300 bg-white" width="1200" height="751" />
          <figcaption className="text-[14px] leading-snug text-neutral-600">
            <span className="font-semibold text-neutral-700">{tr("Figure 1.")}</span> {tr("The local food system example. Green arrows raise the concept they point to and dashed orange arrows lower it; the number is the weight. The values are illustrative.")}
          </figcaption>
        </figure>
      </section>

      {/* What it is */}
      <section id="about-what" className="scroll-mt-4 space-y-3 max-w-3xl">
        <h2 className={h2}>{tr("What it is and why it was made")}</h2>
        <p className="leading-relaxed">
          {pick(<>A fuzzy cognitive map is a causal map of a system. You draw the <strong>concepts</strong> that matter and join them with <strong>relationships</strong> that raise or lower one another, each with a strength. Run as a simple dynamic model, the map shows how the whole system responds when something changes.</>, <>Een fuzzy cognitive map is een causale kaart van een systeem. U tekent de <strong>concepten</strong> die ertoe doen en verbindt ze met <strong>relaties</strong> die elkaar versterken of afzwakken, elk met een sterkte. Als eenvoudig dynamisch model laat de kaart zien hoe het hele systeem reageert als er iets verandert.</>)}
        </p>
        <p className="leading-relaxed">{tr("The tool was made to support participatory processes while still providing in-depth analysis. A map can be drawn and discussed live with stakeholders, and the same map can then be analysed in depth, from structure and scenarios to sensitivity, transition points, and pathways, without changing tools or writing code.")}</p>
        <p className="leading-relaxed">{tr("The name comes from the observation that real systems look like a plate of spaghetti: everything is tangled with everything. Results are implications of the map as drawn, not forecasts.")}</p>
      </section>

      {/* Get started */}
      <section id="about-start" className="scroll-mt-4 space-y-3 max-w-3xl">
        <h2 className={h2}>{tr("Getting started")}</h2>
        <ol className="list-decimal pl-6 space-y-2 leading-relaxed marker:text-neutral-500">
          {STEPS.map(({ tab, title, text, link: label }) => (
            <li key={tab}>
              <span className="font-semibold text-ink">{title}.</span> {text}{" "}
              <button onClick={() => onOpenTab(tab)} className={link}>{label}</button>
            </li>
          ))}
        </ol>
        <p className="leading-relaxed">
          {tr("For a guided start, follow the")}{" "}
          <button onClick={onOpenGuide} className={link}>{tr("getting started guide")}</button>
          {tr(", which follows you through the tabs, or play the")}{" "}
          <button onClick={onOpenGame} className={link}>{tr("Meinweg game")}</button>
          {tr(", a 30-minute tutorial in which you build a model of a national park.")}
        </p>
      </section>

      {/* Documentation */}
      <section id="documentation" className="scroll-mt-4 space-y-3">
        <h2 className={h2}>{tr("Documentation")}</h2>
        <p className="leading-relaxed max-w-3xl">
          {docsCurrent
            ? tr("Three documents describe the tool. They are up to date with version {v}.", { v: APP_VERSION })
            : tr("Three documents describe the tool. They describe version {d}; the documents for version {v} are in preparation.", { d: manifest.version, v: APP_VERSION })}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr><th>{tr("Document")}</th><th>{tr("Contents")}</th><th>{tr("Intended for")}</th><th className="whitespace-nowrap">{tr("PDF")}</th></tr>
            </thead>
            <tbody>
              {DOCS.map(({ key, title, audience, blurb }) => {
                const doc = manifest.documents[key];
                return (
                  <tr key={key} className="align-top">
                    <td className="font-semibold text-ink whitespace-nowrap">{title}</td>
                    <td className="leading-relaxed">{blurb}</td>
                    <td className="leading-relaxed">{audience}</td>
                    <td className="whitespace-nowrap leading-relaxed">
                      <a href={docUrl(doc.file)} target="_blank" rel="noreferrer" className={link}>{tr("Read online")}</a><br />
                      <a href={docUrl(doc.file)} download={doc.file} className={link}>{tr("Download")}</a>
                      <div className="text-[13px] text-neutral-500"><SizeLabel doc={doc} /></div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Who */}
      <section id="about-who" className="scroll-mt-4 space-y-3 max-w-3xl">
        <h2 className={h2}>{tr("Who it is for")}</h2>
        <p className="leading-relaxed">{tr("Each group has a short page with what the tool offers it, a typical way of working, and what to keep in mind.")}</p>
        <ul className="space-y-1.5 leading-relaxed">
          {AUDIENCES.map(({ id, title, text }) => (
            <li key={id}>
              <button onClick={() => showAudience(id)} className={link}>{title}</button>
              <span className="text-neutral-600">: {text.charAt(0).toLowerCase() + text.slice(1)}.</span>
            </li>
          ))}
        </ul>
      </section>

      {/* How to cite */}
      <section id="about-cite" className="scroll-mt-4 space-y-3 max-w-3xl">
        <h2 className={h2}>{tr("How to cite")}</h2>
        <p className="leading-relaxed">{tr("If you use the tool in a publication, please cite it as:")}</p>
        <blockquote className="border-l-2 border-slate-300 pl-4 text-[15px] leading-relaxed">{citation}</blockquote>
        <button onClick={copyCitation} className={`${link} text-[14px] inline-flex items-center gap-1`}>
          {cited ? <><Check size={14} /> {tr("Copied")}</> : tr("Copy the citation")}
        </button>
      </section>

      {/* Contact */}
      <section id="about-contact" className="scroll-mt-4 space-y-3 max-w-3xl">
        <h2 className={h2}>{tr("Contact")}</h2>
        <p className="leading-relaxed">
          {tr("Questions, bug reports, ideas, and requests to collaborate are welcome. When reporting a problem, please mention the version ({v}) and, if you can, attach your model file (Export JSON in the model menu).", { v: APP_VERSION })}
        </p>
        <p className="leading-relaxed">
          {CONTACT.name}, <a href={mailto} className={link}>{CONTACT.email}</a>{" "}
          <button onClick={copyEmail} className="text-[14px] text-neutral-500 hover:text-lagoon-800 inline-flex items-center gap-1 align-middle">
            {copied ? <><Check size={13} /> {tr("Copied")}</> : <><Copy size={13} /> {tr("copy")}</>}
          </button>
        </p>
        <p className="leading-relaxed">
          {tr("The source code is on")} <a href="https://github.com/aPaarl/Spaghetti-engine" target="_blank" rel="noreferrer" className={link}>GitHub</a>.
        </p>
      </section>
    </div>
  );
}
