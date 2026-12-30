// A port of ANSME's verdict rules to JavaScript, for the live demo in the Process scene.
// Source: https://github.com/zmuskan/ANSME/blob/main/backend/app/services/verdict_engine.py
// The tests in content.test.js check it against the behaviour that file documents.

export const LOW_REVIEW_COUNT = 20;
const PRIOR = 3.5;

const clamp = (v) => Math.max(0, Math.min(10, v));
const round1 = (v) => Math.round((v + 1e-9) * 10) / 10;

export function adjustedRating(rating, reviews) {
  return (reviews * rating + LOW_REVIEW_COUNT * PRIOR) / (reviews + LOW_REVIEW_COUNT);
}

export function computeVerdict({ price = null, budget = null, rating = null, reviews = null, met = 0, notMet = 0 }) {
  const used = rating != null && reviews ? adjustedRating(rating, reviews) : rating;

  const value =
    price == null ? null : budget == null ? 7 : price <= budget ? 10 : round1(clamp(10 - (10 * (price - budget)) / budget));
  const quality = used == null ? null : round1(clamp(used * 2));
  const known = (price != null) + (rating != null);
  const confidence = known === 2 ? 10 : known === 1 ? 7 : 3;

  const parts = [
    ["value", value, 0.45],
    ["rating", quality, 0.45],
    ["confidence", confidence, 0.1],
  ].filter(([, v]) => v != null);
  const weight = parts.reduce((s, [, , w]) => s + w, 0);
  const before = round1(clamp(parts.reduce((s, [, v, w]) => s + v * w, 0) / weight));

  const gates = [];
  if (notMet && notMet >= met) gates.push({ max: 5.9, reason: `The listing rules out ${notMet} of the ${notMet + met} must-haves that could be checked.` });
  else if (notMet) gates.push({ max: 7.9, reason: `The listing rules out ${notMet} of your must-haves.` });
  if (used != null && used < 2.5) gates.push({ max: 5.9, reason: `Buyers rate it poorly (${used.toFixed(1)}/5).` });
  else if (used != null && used < 3.5) gates.push({ max: 7.9, reason: `The rating is low (${used.toFixed(1)}/5).` });
  if (rating != null && reviews && reviews < LOW_REVIEW_COUNT) gates.push({ max: 7.9, reason: `The rating rests on only ${reviews} review${reviews === 1 ? "" : "s"}.` });
  if (price != null && budget != null && price > budget) gates.push({ max: 7.9, reason: `The price is ${Math.round(((price - budget) / budget) * 100)}% above your maximum.` });
  if (known < 2) gates.push({ max: 7.9, reason: `The ${price == null ? "price" : "rating"} is unknown, so this can't be “Worth it”.` });

  const limit = Math.min(10, ...gates.map((g) => g.max));
  const score = Math.min(before, limit);
  return {
    score,
    before,
    capped: score < before,
    verdict: score >= 8 ? "Worth it" : score >= 6 ? "Consider" : "Skip",
    parts: Object.fromEntries(parts.map(([k, v, w]) => [k, { score: v, points: (v * w) / weight }])),
    gates: gates.sort((a, b) => a.max - b.max),
  };
}
