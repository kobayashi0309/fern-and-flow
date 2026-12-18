// THEME DATA — the swappable layer of the specialist engine.
//
// Everything in this file is specific to this shop's trade (aquascaping). The
// engine in specialist.js knows nothing about plants or aquariums: it only
// knows the claim shape below and the attribute kinds declared in SETUP.
// To turn this site into another trade's specialist shop, replace this file
// (catalog subjects, claims, setup attributes) and the catalog in script.js;
// the engine, the planner and the agent actions carry over unchanged.
//
// Knowledge is held as claims, not as flat facts, after the shared Claim
// pattern: every claim carries its evidence and its source, a claim that is
// replaced points at its replacement through "supersedes" instead of being
// deleted, and claims that disagree are both kept and marked "contested" so
// the disagreement stays visible to the agent and the visitor.

/**
 * The setup profile a visitor describes, and how the engine compares it.
 *
 * Each attribute declares its kind: "ordinal" attributes compare by the order
 * of "levels", "range" attributes hold a [min, max] the setup value must sit
 * inside, "flag" attributes are true/false, and "gear" attributes list the
 * equipment types a setup owns.
 */
export const SETUP = {
  light: { kind: "ordinal", levels: ["low", "medium", "high"] },
  co2: { kind: "flag" },
  temperatureC: { kind: "range", unit: "°C" },
  ph: { kind: "range", unit: "pH" },
  equipment: { kind: "gear" },
};

/**
 * The knowledge pool: one claim per row.
 *
 * Fields:
 * - id: stable claim id, cited in every answer the engine grounds.
 * - subject: a catalog id from script.js (or "shop" for shop-wide claims).
 * - predicate: what the claim is about. "needs.<attribute>" is a requirement
 *   the compatibility check tests against the setup; "care.<topic>" is care
 *   guidance; "effect.<attribute>" is a change this item makes to the setup,
 *   which the check tests against the other items; "place.zone" is the
 *   layout zone the planner uses.
 * - value: the claimed value (level name, [min, max] range, flag, or text).
 * - evidence: why the shop believes this, in one line.
 * - source: where the claim comes from.
 * - status: "current", or "contested" when another live claim disagrees.
 * - contests: for contested claims, the ids of the claims they disagree with.
 * - supersedes: the id of the claim this one replaced, or null.
 */
export const CLAIMS = [
  // Anubias Nana Petite
  { id: "k-anubias-light", subject: "anubias-nana-petite", predicate: "needs.light", value: "low", evidence: "Grows steadily under the shop's low-light shelf; strong light only grows algae on its slow leaves.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-anubias-co2", subject: "anubias-nana-petite", predicate: "needs.co2", value: "none", evidence: "Kept for years in the shop's un-injected display tank with no deficiency signs.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-anubias-temp", subject: "anubias-nana-petite", predicate: "needs.temperatureC", value: [22, 28], evidence: "Growth stalls below 20 °C in the shop's winter tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-anubias-ph", subject: "anubias-nana-petite", predicate: "needs.ph", value: [6.0, 7.5], evidence: "Kept across the shop's soft to neutral tanks without leaf damage.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-anubias-difficulty", subject: "anubias-nana-petite", predicate: "care.difficulty", value: "easy", evidence: "The plant the shop hands to first-time keepers.", source: "Shop practice", status: "current", supersedes: null },
  { id: "k-anubias-zone", subject: "anubias-nana-petite", predicate: "place.zone", value: "foreground-hardscape", evidence: "Its rhizome must sit on wood or stone, in the front half where its small leaves read well.", source: "Shop layout practice", status: "current", supersedes: null },
  { id: "k-anubias-note", subject: "anubias-nana-petite", predicate: "care.note", value: "Tie or glue the rhizome to hardscape; a buried rhizome rots.", evidence: "The most common Anubias loss the shop sees is a buried rhizome.", source: "Shop care notes", status: "current", supersedes: null },

  // Java Fern
  { id: "k-javafern-light", subject: "java-fern", predicate: "needs.light", value: "low", evidence: "Thrives in the shop's dimmest corner tank.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-javafern-co2", subject: "java-fern", predicate: "needs.co2", value: "none", evidence: "Grows in un-injected tanks; injection only speeds it up.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-javafern-temp", subject: "java-fern", predicate: "needs.temperatureC", value: [18, 28], evidence: "Tolerates unheated room-temperature tanks down to 18 °C.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-javafern-ph", subject: "java-fern", predicate: "needs.ph", value: [6.0, 8.0], evidence: "The widest pH tolerance of any plant the shop sells.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-javafern-difficulty", subject: "java-fern", predicate: "care.difficulty", value: "easy", evidence: "Survives the shop's neglected quarantine tank year after year.", source: "Shop practice", status: "current", supersedes: null },
  { id: "k-javafern-zone", subject: "java-fern", predicate: "place.zone", value: "midground-hardscape", evidence: "Its long leaves need mid-height hardscape to tie to.", source: "Shop layout practice", status: "current", supersedes: null },

  // Bucephalandra 'Wavy Green'
  { id: "k-buce-light", subject: "bucephalandra-wavy-green", predicate: "needs.light", value: "low", evidence: "Colours deepen at medium light, but it grows and survives at low light.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-buce-co2", subject: "bucephalandra-wavy-green", predicate: "needs.co2", value: "none", evidence: "Slow but steady growth in the shop's un-injected tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-buce-temp", subject: "bucephalandra-wavy-green", predicate: "needs.temperatureC", value: [22, 28], evidence: "Melts back when a tank drops under 20 °C for long.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-buce-ph", subject: "bucephalandra-wavy-green", predicate: "needs.ph", value: [6.0, 8.0], evidence: "Collected from Borneo streams across a wide pH band; the shop keeps it at 6.2–7.6.", source: "Supplier collection notes", status: "current", supersedes: null },
  { id: "k-buce-difficulty", subject: "bucephalandra-wavy-green", predicate: "care.difficulty", value: "easy", evidence: "Forgiving if the keeper accepts slow growth.", source: "Shop practice", status: "current", supersedes: null },
  { id: "k-buce-zone", subject: "bucephalandra-wavy-green", predicate: "place.zone", value: "foreground-hardscape", evidence: "Small leaves and slow growth suit front hardscape accents.", source: "Shop layout practice", status: "current", supersedes: null },

  // Amazon Sword
  { id: "k-sword-light", subject: "amazon-sword", predicate: "needs.light", value: "medium", evidence: "Under low light the shop's swords stretch and yellow within weeks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-sword-co2", subject: "amazon-sword", predicate: "needs.co2", value: "optional", evidence: "Grows without injection when the substrate feeds its roots.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-sword-temp", subject: "amazon-sword", predicate: "needs.temperatureC", value: [22, 28], evidence: "Standard tropical range in the shop's heated tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-sword-ph", subject: "amazon-sword", predicate: "needs.ph", value: [6.5, 7.5], evidence: "Best colour in the shop's near-neutral tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-sword-difficulty", subject: "amazon-sword", predicate: "care.difficulty", value: "easy", evidence: "Hard to kill; the risk is outgrowing a small tank, not dying.", source: "Shop practice", status: "current", supersedes: null },
  { id: "k-sword-gear", subject: "amazon-sword", predicate: "needs.equipment", value: ["nutrient substrate or root tabs"], evidence: "A heavy root feeder: in plain gravel the shop's swords stall within a month.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-sword-zone", subject: "amazon-sword", predicate: "place.zone", value: "background", evidence: "A large rosette; it belongs at the back where its leaves can spread.", source: "Shop layout practice", status: "current", supersedes: null },

  // Rotala Rotundifolia
  { id: "k-rotala-light", subject: "rotala-rotundifolia", predicate: "needs.light", value: "medium", evidence: "Stays green at medium light; the pink colour needs more, but growth does not.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-rotala-co2", subject: "rotala-rotundifolia", predicate: "needs.co2", value: "optional", evidence: "Grows leggy but alive without injection in the shop's low-tech tank.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-rotala-temp", subject: "rotala-rotundifolia", predicate: "needs.temperatureC", value: [22, 28], evidence: "Standard tropical range in the shop's heated tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-rotala-ph", subject: "rotala-rotundifolia", predicate: "needs.ph", value: [6.0, 7.5], evidence: "Kept across the shop's soft to neutral tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-rotala-difficulty", subject: "rotala-rotundifolia", predicate: "care.difficulty", value: "easy", evidence: "The shop's fastest stem plant; trimming is the only real work.", source: "Shop practice", status: "current", supersedes: null },
  { id: "k-rotala-zone", subject: "rotala-rotundifolia", predicate: "place.zone", value: "background", evidence: "Tall stems read as a background hedge.", source: "Shop layout practice", status: "current", supersedes: null },

  // Dwarf Hairgrass
  { id: "k-hairgrass-light", subject: "dwarf-hairgrass", predicate: "needs.light", value: "high", evidence: "Under medium light the shop's hairgrass stays in its cup instead of carpeting.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-hairgrass-co2", subject: "dwarf-hairgrass", predicate: "needs.co2", value: "recommended", evidence: "Runners spread several times faster in the shop's injected carpet tank.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-hairgrass-temp", subject: "dwarf-hairgrass", predicate: "needs.temperatureC", value: [21, 28], evidence: "Standard tropical range in the shop's heated tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-hairgrass-ph", subject: "dwarf-hairgrass", predicate: "needs.ph", value: [6.0, 7.5], evidence: "Carpets best in the shop's soft, slightly acidic carpet tank.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-hairgrass-difficulty", subject: "dwarf-hairgrass", predicate: "care.difficulty", value: "moderate", evidence: "Needs light and patience; algae in a young carpet is the usual failure.", source: "Shop practice", status: "current", supersedes: null },
  { id: "k-hairgrass-gear", subject: "dwarf-hairgrass", predicate: "needs.equipment", value: ["high-output light", "fine-grain substrate"], evidence: "Coarse gravel defeats its runners in the shop's trial tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-hairgrass-zone", subject: "dwarf-hairgrass", predicate: "place.zone", value: "foreground-carpet", evidence: "A carpet plant: front and low, or it disappears behind everything else.", source: "Shop layout practice", status: "current", supersedes: null },

  // Monte Carlo
  { id: "k-montecarlo-light", subject: "monte-carlo", predicate: "needs.light", value: "medium", evidence: "Creeps at medium light in the shop's carpet tank; high light makes it hug the substrate.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-montecarlo-co2", subject: "monte-carlo", predicate: "needs.co2", value: "recommended", evidence: "Without injection the shop's Monte Carlo grows upward instead of creeping.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-montecarlo-temp", subject: "monte-carlo", predicate: "needs.temperatureC", value: [22, 28], evidence: "Standard tropical range in the shop's heated tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-montecarlo-ph", subject: "monte-carlo", predicate: "needs.ph", value: [6.0, 7.5], evidence: "Kept across the shop's soft to neutral tanks.", source: "Shop grow-out tanks", status: "current", supersedes: null },
  { id: "k-montecarlo-difficulty", subject: "monte-carlo", predicate: "care.difficulty", value: "moderate", evidence: "Easier than dwarf baby tears, still wants light and CO2 to carpet.", source: "Shop practice", status: "current", supersedes: null },
  { id: "k-montecarlo-zone", subject: "monte-carlo", predicate: "place.zone", value: "foreground-carpet", evidence: "Creeps over substrate and low stones at the front.", source: "Shop layout practice", status: "current", supersedes: null },

  // Seiryu Stone — including the pool's contested pair, kept visible on purpose.
  { id: "k-seiryu-effect-a", subject: "seiryu-stone", predicate: "effect.ph", value: [0.2, 0.5], evidence: "The shop's iwagumi tank rose from pH 6.4 to 6.9 in a month after adding 4 kg.", source: "Shop tank log", status: "contested", contests: ["k-seiryu-effect-b"], supersedes: null },
  { id: "k-seiryu-effect-b", subject: "seiryu-stone", predicate: "effect.ph", value: [0.0, 0.1], evidence: "With active aquasoil buffering, a supplier test tank showed almost no pH movement from the same stone.", source: "Supplier test notes", status: "contested", contests: ["k-seiryu-effect-a"], supersedes: null },
  { id: "k-seiryu-zone", subject: "seiryu-stone", predicate: "place.zone", value: "feature", evidence: "Sold as the feature stone of iwagumi-style layouts.", source: "Shop layout practice", status: "current", supersedes: null },
  { id: "k-seiryu-note", subject: "seiryu-stone", predicate: "care.note", value: "A limestone: it leaches carbonate, so soft-water shrimp tanks are a poor match.", evidence: "The shop steers soft-water shrimp keepers to inert stone instead.", source: "Shop care notes", status: "current", supersedes: null },

  // Spider Wood
  { id: "k-spiderwood-zone", subject: "spider-wood", predicate: "place.zone", value: "feature", evidence: "A branchy centerpiece; layouts are built around it.", source: "Shop layout practice", status: "current", supersedes: null },
  { id: "k-spiderwood-note", subject: "spider-wood", predicate: "care.note", value: "May float until waterlogged; tannins can tint the water tea-brown for a few weeks.", evidence: "The shop soaks display pieces for two weeks before sale when it can.", source: "Shop care notes", status: "current", supersedes: null },

  // Aquasoil Substrate
  { id: "k-aquasoil-effect-ph", subject: "aquasoil-substrate", predicate: "effect.ph", value: [-0.4, -0.2], evidence: "The shop's planted tanks drop about 0.3 pH in the first month on fresh aquasoil.", source: "Shop tank log", status: "current", supersedes: null },
  { id: "k-aquasoil-note", subject: "aquasoil-substrate", predicate: "care.note", value: "Releases ammonia for the first weeks; cycle the tank before adding livestock.", evidence: "Standard for fresh aquasoil; the shop's fish-in cycle takes three weeks.", source: "Shop care notes", status: "current", supersedes: null },
  { id: "k-aquasoil-zone", subject: "aquasoil-substrate", predicate: "place.zone", value: "base", evidence: "The base layer of the layout, 3–5 cm deep.", source: "Shop layout practice", status: "current", supersedes: null },
  { id: "k-aquasoil-gear", subject: "aquasoil-substrate", predicate: "care.equipment-note", value: "Counts as a nutrient substrate for root feeders such as Amazon Sword.", evidence: "The shop's swords grow in aquasoil with no root tabs added.", source: "Shop grow-out tanks", status: "current", supersedes: null },
];

/**
 * Layout styles the planner can propose, with the composition points each
 * style uses. Coordinates are fractions of the tank's front view: x from the
 * left, y from the top; the substrate surface sits at SUBSTRATE_Y.
 */
export const LAYOUT_STYLES = {
  iwagumi: {
    label: "Iwagumi (stone-focused)",
    rule: "One feature stone on a golden-ratio point, support stones lower beside it, carpet in front, open water above.",
    featurePoints: [{ x: 0.382, y: 0.55 }, { x: 0.618, y: 0.55 }],
  },
  "low-tech": {
    label: "Low-tech (no CO2, low light)",
    rule: "Only plants whose claims need no CO2 and at most medium light; epiphytes on the wood, tall easy stems at the back.",
    featurePoints: [{ x: 0.5, y: 0.5 }],
  },
  jungle: {
    label: "Jungle (tall and dense)",
    rule: "The tallest background plants across the back, the feature wood off-centre, carpets skipped in favour of shade-tolerant epiphytes.",
    featurePoints: [{ x: 0.35, y: 0.5 }, { x: 0.65, y: 0.5 }],
  },
};

export const SUBSTRATE_Y = 0.78;
