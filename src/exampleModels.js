// ============================================================================
// Example models for first use (roadmap 0.7.07, flagship 5.4)
// ============================================================================
// A small, ready-made map that a new user can open, read, change and run
// before building their own. It is opened from the landing page, the
// Getting started guide and Your models, always as a new model, so it never
// replaces work in progress.
//
// Illustrative only. The structure follows a common account of a local food
// system, but every weight and starting value is invented for teaching. The
// model says so in its description and in the note shown when it opens, and
// it must not be presented as an empirical finding.
// tests/test_example_models.mjs checks that it is well formed and that both
// of its scenarios settle.

const C = (id, name, category, initialValue, description, x, y) => ({ id, name, category, description, initialValue, currentValue: initialValue, position: { x, y } });
// Dutch texts, used when the interface is in Dutch (see examplePayload).
const NL_CONCEPTS = {
  fuel: ["Brandstofprijs", "Prijs van diesel en transportbrandstof. Een aandrijver: niets in de kaart werkt erop in."],
  policy: ["Beleid voor lokaal voedsel", "Publieke steun voor lokale producenten, zoals inkoopregels en markthallen. Een aandrijver."],
  transport: ["Transportkosten", "Kosten om voedsel van producent naar consument te brengen."],
  imports: ["Geïmporteerd voedsel", "Aandeel voedsel dat van buiten de regio komt."],
  prices: ["Voedselprijzen", "Prijzen die consumenten voor voedsel betalen."],
  demand: ["Vraag naar lokaal voedsel", "Hoeveel consumenten kiezen voor voedsel uit de regio."],
  production: ["Lokale productie", "Hoeveelheid voedsel die in de regio wordt geproduceerd en verkocht."],
  income: ["Boereninkomen", "Inkomen van boeren die in de regio verkopen."],
  pressure: ["Milieudruk", "Emissies en druk op land door productie en transport van voedsel."],
};
const NL_EDGES = {
  e_fuel_transport: "Brandstof is de belangrijkste variabele kostenpost van transport.",
  e_transport_prices: "Hogere transportkosten worden doorberekend aan consumenten.",
  e_transport_imports: "Voedsel van ver wordt minder concurrerend.",
  e_imports_prices: "Import vergroot het aanbod en de concurrentie.",
  e_imports_pressure: "Transport over lange afstand geeft extra emissies (voedselkilometers).",
  e_policy_production: "Steun verlaagt de kosten van lokaal produceren en verkopen.",
  e_policy_demand: "Campagnes en inkoopbeleid vergroten de vraag naar lokaal voedsel.",
  e_prices_demand: "Als voedsel duur is, kopen consumenten de goedkoopste optie.",
  e_demand_production: "Producenten telen wat ze kunnen verkopen.",
  e_production_imports: "Lokaal aanbod vervangt import.",
  e_production_prices: "Meer lokaal aanbod verlaagt de prijzen een beetje.",
  e_production_income: "Meer verkoop, meer inkomen.",
  e_income_production: "Boeren investeren een deel van hun inkomen opnieuw (een versterkende lus).",
  e_production_pressure: "Ook lokale productie gebruikt land en grondstoffen.",
};
const NL_MODULES = { Economy: "Economie", Farming: "Landbouw", Consumers: "Consumenten", Environment: "Milieu", Policy: "Beleid" };

const E = (source, target, weight, description) => ({ id: `e_${source}_${target}`, source, target, weight, description });

const ECON = "Economy", FARM = "Farming", PEOPLE = "Consumers", ENV = "Environment", POLICY = "Policy";

export const LOCAL_FOOD = {
  id: "local-food",
  name: "Local food system (example)",
  summary: "Nine concepts and fourteen relationships, with a baseline and one policy scenario. Every value is illustrative.",
  description: "An illustrative example for learning the tool. The structure follows a common account of a local food system, but the weights and starting values are invented for teaching. They are not empirical findings about any real place.",
  concepts: [
    C("fuel", "Fuel price", ECON, 0.5, "Price of diesel and transport fuel. A driver: nothing in the map acts on it.", 0, 0),
    C("policy", "Local food policy", POLICY, 0.2, "Public support for local producers, such as procurement rules and market halls. A driver.", 0, 320),
    C("transport", "Transport costs", ECON, 0, "Cost of moving food from producer to consumer.", 280, 0),
    C("imports", "Imported food", ECON, 0, "Share of food brought in from outside the region.", 560, 0),
    C("prices", "Food prices", ECON, 0, "Prices consumers pay for food.", 840, 80),
    C("demand", "Consumer demand for local food", PEOPLE, 0, "How much consumers choose food produced in the region.", 840, 320),
    C("production", "Local production", FARM, 0, "Volume of food produced and sold in the region.", 560, 320),
    C("income", "Farm income", FARM, 0, "Income of farms that sell in the region.", 280, 480),
    C("pressure", "Environmental pressure", ENV, 0, "Emissions and land pressure from producing and transporting food.", 560, 560),
  ],
  edges: [
    E("fuel", "transport", 0.8, "Fuel is the main variable cost of transport."),
    E("transport", "prices", 0.4, "Higher transport costs are passed on to consumers."),
    E("transport", "imports", -0.5, "Food from far away becomes less competitive."),
    E("imports", "prices", -0.3, "Imports add supply and competition."),
    E("imports", "pressure", 0.5, "Long-distance transport adds emissions (food miles)."),
    E("policy", "production", 0.5, "Support lowers the cost of producing and selling locally."),
    E("policy", "demand", 0.5, "Campaigns and procurement raise demand for local food."),
    E("prices", "demand", -0.4, "When food is expensive, consumers buy the cheapest option."),
    E("demand", "production", 0.6, "Producers grow what they can sell."),
    E("production", "imports", -0.5, "Local supply replaces imports."),
    E("production", "prices", -0.2, "More local supply lowers prices a little."),
    E("production", "income", 0.6, "More sales, more income."),
    E("income", "production", 0.4, "Farms reinvest part of their income (a reinforcing loop)."),
    E("production", "pressure", 0.2, "Local production also uses land and inputs."),
  ],
  scenarios: [
    { id: "baseline", name: "Baseline", type: "baseline", description: "", initialOverrides: {}, weightOverrides: {}, lockedConcepts: {} },
    {
      id: "s_policy", name: "Stronger local food policy", nameNl: "Sterker beleid voor lokaal voedsel", type: "intervention",
      description: "Illustrative: the local food policy is held at a high level for the whole run.",
      descriptionNl: "Illustratief: het beleid voor lokaal voedsel wordt de hele run op een hoog niveau gehouden.",
      initialOverrides: { policy: 0.8 }, weightOverrides: {}, lockedConcepts: { policy: 0.8 },
    },
  ],
};

export const EXAMPLE_MODELS = [LOCAL_FOOD];

/** A fresh copy of an example, ready to store as a new model; lang "nl" gives the Dutch texts. */
export function examplePayload(ex, settings = {}, lang = "en") {
  const nl = lang === "nl" && ex === LOCAL_FOOD;
  return {
    concepts: ex.concepts.map((c) => ({
      ...c, position: { ...c.position },
      ...(nl ? { name: NL_CONCEPTS[c.id][0], description: NL_CONCEPTS[c.id][1], category: NL_MODULES[c.category] } : {}),
    })),
    edges: ex.edges.map((e) => ({ ...e, ...(nl ? { description: NL_EDGES[e.id] } : {}) })),
    scenarios: ex.scenarios.map(({ nameNl, descriptionNl, ...s }) => ({
      ...s,
      ...(nl && nameNl ? { name: nameNl, description: descriptionNl } : {}),
      initialOverrides: { ...s.initialOverrides }, weightOverrides: { ...s.weightOverrides }, lockedConcepts: { ...s.lockedConcepts },
    })),
    settings: { ...settings },
  };
}
