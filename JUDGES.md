# Judges' guide — Fern & Flow Aquascaping (3 minutes)

**Live site:** https://kobayashi0309.github.io/fern-and-flow/
**What it is:** a working aquascaping shop whose assistant is a *specialist*:
it answers from the shop's own claim-based knowledge pool, checks plants
against your tank before recommending them, and drafts layouts on a planner
canvas you share with it. Conformance: **Result: PASS** with the organizer's
own `check_site.mjs` (see EVIDENCE.md).

## Try this (in order)

1. **Ask a care question** in the assistant: *"Would Dwarf Hairgrass carpet
   in a low-light tank without CO2?"* — It answers from the knowledge pool
   (tool `website_get_care_guide`), citing the shop's evidence: high light
   needed, CO2 recommended.
2. **Describe a tank and ask for a check:** *"My tank: low light, no CO2,
   25 °C, pH 7. Check Dwarf Hairgrass, Monte Carlo and Anubias."* —
   `website_check_compatibility` returns **2 problems and 4 warnings**, each
   grounded in a named claim — and clears the Anubias.
3. **Ask for a layout:** *"Propose an iwagumi layout and put it on the
   planner."* — The proposal places the Seiryu feature stone on the golden
   point (x = 0.382) with a smaller support stone, and gives a
   claim-grounded reason for every placement. Scroll to the **Layout
   planner**: drag pieces yourself, then ask the assistant *"what's in my
   layout?"* — you share one draft. The planner's "Add the layout's items
   to my cart" button turns a plan into a cart.
4. **Ask about Seiryu Stone's pH effect** — the shop's two sources
   *disagree*, and the assistant says so, showing both claims instead of
   hiding one. Disagreement is data, not an error.
5. **Order as usual:** add items, place the demo order — the browser asks
   you to confirm the irreversible step first (conformance P4 verified).

## The numbers

| Measure | Value |
|---|---|
| Conformance (organizer's script, published URL) | **PASS** — 26 PASS, 0 FAIL |
| Automated tests | **30 / 30** (18 site + 12 specialist) |
| Model-call size | 15,971 of the 16,000-char budget, with 9 agent actions |
| Knowledge pool | 55 claims over 10 catalog items, 100% with evidence + source |
| Contested claims | 1 group kept visible (Seiryu pH), never silently resolved |
| Compatibility bench | 5 scenarios: correct verdicts in all 5, including the cross-item pH warning and the aquasoil covering a root feeder's substrate need |
| Layout proposals | 3 styles; iwagumi = 10 placements, feature stone on the golden point |

## The engine is trade-agnostic — only the data is aquascaping

Nothing in the machinery knows what an aquarium is:

- **Engine** (`specialist.js`, the planner, the cart, the five specialist
  actions): works on any *claims* — subject, predicate, value, evidence,
  source, status — and on a setup declaration that says how each attribute
  compares (ordinal scale, numeric range, flag, gear list). Compatibility
  rules, contested-claim handling (superseded claims become history,
  contested ones widen ranges and are reported), and layout composition
  from placement-zone claims are all generic.
- **Data** (`knowledge-data.js` + the catalog in `script.js`): this shop's
  trade — which plants need what light, which stone shifts pH, which zones
  items belong in, which layout styles the shop offers.

Replace the data file and the catalog, and the same site becomes another
trade's specialist shop — a camera shop whose pool knows lens mounts and
sensor formats, a bakery whose pool knows allergens and shelf life — with
the same grounded care guides, compatibility checks and planner, and no
engine changes. Depth of expertise is a data problem, and data is the part
a real shop already has.
