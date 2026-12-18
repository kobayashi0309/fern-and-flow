// The specialist engine: trade-agnostic.
//
// This module knows nothing about aquariums. It works on any knowledge pool
// shaped like knowledge-data.js: claims with subjects, predicates, evidence
// and a status, plus a setup declaration that says how each attribute
// compares. The shop's trade lives entirely in knowledge-data.js and in the
// catalog; swap those two data sources and this same engine advises another
// trade's specialist shop.
//
// Claim handling follows the shared Claim pattern: a claim another claim
// supersedes is history, not fact, and is never used; claims marked
// "contested" are all used, their disagreement is reported with them, and
// ranges are widened to the union so a contested number never silently
// picks a side.

/**
 * The claims in a pool that are still live: not superseded by a later claim.
 *
 * :param pool: The pool, {setup, claims} or a bare claims array.
 * :return: The live claims.
 */
export function liveClaims(pool) {
  const claims = Array.isArray(pool) ? pool : pool.claims;
  const replaced = new Set();
  for (const claim of claims) {
    if (claim.supersedes) replaced.add(claim.supersedes);
  }
  return claims.filter((claim) => !replaced.has(claim.id));
}

/**
 * Group a subject's live claims by predicate.
 *
 * :param pool: The knowledge pool.
 * :param subject: The subject id (a catalog id).
 * :return: An object of predicate -> claims, in pool order.
 */
export function claimsByPredicate(pool, subject) {
  const grouped = {};
  for (const claim of liveClaims(pool)) {
    if (claim.subject !== subject) continue;
    if (!grouped[claim.predicate]) grouped[claim.predicate] = [];
    grouped[claim.predicate].push(claim);
  }
  return grouped;
}

/**
 * The contested groups among a subject's claims: predicates where live
 * claims disagree and are marked contested.
 *
 * :param grouped: Claims grouped by predicate, from claimsByPredicate.
 * :return: A list of {predicate, claims} for the contested predicates.
 */
export function contestedGroups(grouped) {
  const groups = [];
  for (const [predicate, claims] of Object.entries(grouped)) {
    if (claims.length > 1 && claims.some((claim) => claim.status === "contested")) {
      groups.push({ predicate, claims });
    }
  }
  return groups;
}

/**
 * A subject's care guide: every live claim about it, with the evidence and
 * the contested disagreements kept visible.
 *
 * :param pool: The knowledge pool.
 * :param subject: The subject id.
 * :return: {subject, claims, contested} or null when the pool knows nothing
 *   about the subject.
 */
export function careGuide(pool, subject) {
  const grouped = claimsByPredicate(pool, subject);
  if (Object.keys(grouped).length === 0) return null;
  const claims = [];
  for (const list of Object.values(grouped)) claims.push(...list);
  return {
    subject,
    claims: claims.map(publicClaim),
    contested: contestedGroups(grouped).map((group) => ({
      predicate: group.predicate,
      note: "Sources disagree; both claims are kept and neither is hidden.",
      claims: group.claims.map(publicClaim),
    })),
  };
}

/**
 * A claim as answers may show it: the value, why, and where from.
 *
 * :param claim: The claim.
 * :return: The public shape.
 */
export function publicClaim(claim) {
  return {
    id: claim.id,
    predicate: claim.predicate,
    value: claim.value,
    evidence: claim.evidence,
    source: claim.source,
    status: claim.status,
  };
}

/**
 * Compare one requirement claim against the setup value for its attribute.
 *
 * :param setupDecl: The pool's setup declaration.
 * :param attribute: The attribute name, such as "light".
 * :param required: The claim's value.
 * :param given: The setup's value, or undefined when the visitor gave none.
 * :return: Null when it fits (or cannot be judged), else a problem text.
 */
function requirementProblem(setupDecl, attribute, required, given) {
  if (given === undefined || given === null) return null;
  const decl = setupDecl[attribute];
  if (!decl) return null;
  if (decl.kind === "ordinal") {
    const need = decl.levels.indexOf(required);
    const have = decl.levels.indexOf(given);
    if (need === -1 || have === -1) return null;
    if (have < need) return `needs ${attribute} at ${required} level or above, the setup has ${given}`;
    return null;
  }
  if (decl.kind === "range") {
    if (given < required[0] || given > required[1]) {
      return `needs ${attribute} between ${required[0]} and ${required[1]}${decl.unit ? " " + decl.unit : ""}, the setup has ${given}`;
    }
    return null;
  }
  if (decl.kind === "flag") {
    if (required === "required" && given !== true) return `requires ${attribute}, which the setup does not have`;
    return null;
  }
  return null;
}

/**
 * Whether a piece of required gear is covered, by the setup's own gear list
 * or by another selected item whose claims say it covers that gear (the way
 * a nutrient substrate covers a root feeder's root tabs).
 *
 * :param gear: The required gear text from the claim.
 * :param setup: The setup profile.
 * :param othersGrouped: The other selected subjects' grouped claims.
 * :return: True when covered.
 */
function gearCovered(gear, setup, othersGrouped) {
  const words = gear.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !["and", "the", "for", "with"].includes(w));
  const covers = (text) => {
    const hay = text.toLowerCase();
    return words.filter((w) => hay.includes(w)).length >= Math.ceil(words.length / 2);
  };
  for (const owned of setup.equipment || []) {
    if (covers(owned) || owned.toLowerCase().includes(gear.toLowerCase())) return true;
  }
  for (const grouped of othersGrouped) {
    for (const claim of grouped["care.equipment-note"] || []) {
      if (covers(claim.value)) return true;
    }
  }
  return false;
}

/**
 * Check a set of subjects against a visitor's setup, and against each other.
 *
 * Every problem or warning cites the claims it rests on, with their
 * evidence, so the assistant's answer is grounded in the pool rather than
 * in the model's memory. Contested effect claims widen to the union of
 * their values and are reported as disagreements, never silently resolved.
 *
 * :param pool: The knowledge pool, {setup, claims}.
 * :param subjects: The subject ids to check (cart items, a layout, a list).
 * :param setup: The setup profile; any subset of the declared attributes.
 * :return: {checked, setup, issues, notes} — issues carry a severity of
 *   "problem" (a requirement the setup fails) or "warning" (a risk).
 */
export function checkCompatibility(pool, subjects, setup) {
  const issues = [];
  const notes = [];
  const groupedBySubject = new Map();
  for (const subject of subjects) groupedBySubject.set(subject, claimsByPredicate(pool, subject));

  for (const subject of subjects) {
    const grouped = groupedBySubject.get(subject);
    for (const [predicate, claims] of Object.entries(grouped)) {
      if (!predicate.startsWith("needs.")) continue;
      const attribute = predicate.slice("needs.".length);
      for (const claim of claims) {
        if (attribute === "co2") {
          if (setup.co2 === false && (claim.value === "recommended" || claim.value === "required")) {
            issues.push({
              severity: claim.value === "required" ? "problem" : "warning",
              subject,
              message: `${subject}: CO2 is ${claim.value} but the setup has no CO2 injection — ${claim.evidence}`,
              claimIds: [claim.id],
            });
          }
          continue;
        }
        if (attribute === "equipment") {
          if (setup.equipment === undefined) continue;
          const others = subjects.filter((s) => s !== subject).map((s) => groupedBySubject.get(s));
          for (const gear of claim.value) {
            if (!gearCovered(gear, setup, others)) {
              issues.push({
                severity: "warning",
                subject,
                message: `${subject}: needs "${gear}", which neither the setup nor the other selected items cover — ${claim.evidence}`,
                claimIds: [claim.id],
              });
            }
          }
          continue;
        }
        const problem = requirementProblem(pool.setup, attribute, claim.value, setup[attribute]);
        if (problem) {
          issues.push({
            severity: "problem",
            subject,
            message: `${subject}: ${problem} — ${claim.evidence}`,
            claimIds: [claim.id],
          });
        }
      }
    }
    for (const group of contestedGroups(grouped)) {
      notes.push({
        subject,
        message: `${subject}: sources disagree on ${group.predicate} (${group.claims.map((c) => c.id).join(" vs ")}); both claims are kept and the check uses the wider range.`,
        claimIds: group.claims.map((c) => c.id),
      });
    }
  }

  // Cross-item effects: an item that shifts an attribute is tested against
  // every other item's range for that attribute.
  for (const subject of subjects) {
    const grouped = groupedBySubject.get(subject);
    for (const [predicate, claims] of Object.entries(grouped)) {
      if (!predicate.startsWith("effect.")) continue;
      const attribute = predicate.slice("effect.".length);
      const given = setup[attribute];
      if (typeof given !== "number") continue;
      const low = Math.min(...claims.map((c) => c.value[0]));
      const high = Math.max(...claims.map((c) => c.value[1]));
      const contested = claims.length > 1 && claims.some((c) => c.status === "contested");
      for (const other of subjects) {
        if (other === subject) continue;
        for (const need of groupedBySubject.get(other)[`needs.${attribute}`] || []) {
          const shiftedLow = given + low;
          const shiftedHigh = given + high;
          if (shiftedLow < need.value[0] || shiftedHigh > need.value[1]) {
            issues.push({
              severity: "warning",
              subject: other,
              message: `${other}: ${subject} shifts ${attribute} by ${low} to ${high}${contested ? " (sources disagree; widest range used)" : ""}, which can push the setup's ${attribute} ${given} outside the ${need.value[0]}–${need.value[1]} this item needs — ${claims[0].evidence}`,
              claimIds: [...claims.map((c) => c.id), need.id],
            });
          }
        }
      }
    }
  }

  return { checked: subjects, setup, issues, notes };
}

/**
 * Propose a layout for a style, from the pool's placement claims.
 *
 * The composition is generic: the feature item goes on the style's first
 * golden point, background items spread along the back, carpets along the
 * front, hardscape epiphytes cluster at the feature. The style filters by
 * requirement claims (a low-tech style drops anything whose claims need
 * injected CO2 or high light). Every placement carries the claim-grounded
 * reason it sits where it sits.
 *
 * :param pool: The knowledge pool.
 * :param styles: The style table from the theme data.
 * :param styleKey: Which style to propose.
 * :param catalogIds: The ids the shop sells (placements only use these).
 * :return: {style, label, rule, placements, reasons} or null for an
 *   unknown style.
 */
export function suggestLayout(pool, styles, styleKey, catalogIds) {
  const style = styles[styleKey];
  if (!style) return null;
  const placements = [];
  const reasons = [];
  const zones = new Map();
  for (const id of catalogIds) {
    const grouped = claimsByPredicate(pool, id);
    const zoneClaim = (grouped["place.zone"] || [])[0];
    if (zoneClaim) zones.set(id, { zone: zoneClaim.value, claim: zoneClaim });
  }
  const fits = (id) => {
    if (styleKey !== "low-tech") return true;
    const grouped = claimsByPredicate(pool, id);
    const co2 = (grouped["needs.co2"] || [])[0];
    const light = (grouped["needs.light"] || [])[0];
    if (co2 && (co2.value === "recommended" || co2.value === "required")) return false;
    if (light && light.value === "high") return false;
    return true;
  };
  const place = (id, x, y, scale, layer, why) => {
    placements.push({ id, x, y, scale, layer });
    const zoneClaim = zones.get(id).claim;
    reasons.push({
      id,
      reason: `${why} Placement claim: ${zoneClaim.evidence}`,
      claimIds: [zoneClaim.id],
    });
  };

  const idsIn = (zone) => [...zones.entries()].filter(([, z]) => z.zone === zone).map(([id]) => id).filter(fits);

  const featurePoint = style.featurePoints[0];
  for (const id of idsIn("base")) place(id, 0.5, 0.94, 2.6, 0, "The base layer spans the tank floor.");
  const features = idsIn("feature");
  if (styleKey === "iwagumi") {
    const stone = features.find((id) => id.includes("stone")) || features[0];
    if (stone) {
      place(stone, featurePoint.x, 0.58, 1.7, 2, `The feature stone sits on the golden-ratio point (x=${featurePoint.x}), the iwagumi focal point.`);
      place(stone, featurePoint.x + 0.2, 0.66, 1.0, 2, "A smaller support stone sits lower and to the right, as iwagumi grouping asks.");
    }
  } else if (features.length > 0) {
    place(features[0], featurePoint.x, 0.55, 1.5, 2, `The feature piece anchors the layout at x=${featurePoint.x}, off-centre on purpose.`);
  }
  const backgrounds = idsIn("background");
  backgrounds.forEach((id, i) => {
    const x = backgrounds.length === 1 ? 0.82 : 0.14 + (0.72 * i) / Math.max(1, backgrounds.length - 1);
    place(id, x, 0.42, 1.3, 1, "Background height goes along the back wall.");
  });
  for (const id of idsIn("midground-hardscape")) {
    place(id, featurePoint.x + 0.06, 0.5, 1.1, 3, "Midground epiphytes ride on the feature hardscape.");
  }
  for (const id of idsIn("foreground-hardscape")) {
    place(id, featurePoint.x - 0.14, 0.68, 0.9, 3, "Foreground epiphytes sit low on front hardscape, near the feature.");
  }
  if (styleKey !== "jungle") {
    const carpets = idsIn("foreground-carpet");
    carpets.slice(0, 1).forEach((id) => {
      place(id, 0.28, 0.87, 1.4, 1, "The carpet spreads across the front floor.");
      place(id, 0.74, 0.87, 1.4, 1, "The carpet spreads across the front floor.");
    });
  }
  return { style: styleKey, label: style.label, rule: style.rule, placements, reasons };
}
