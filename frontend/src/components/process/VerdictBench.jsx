import { useMemo, useState } from "react";
import { computeVerdict } from "@/lib/verdict";

// The sample listing ANSME ships with. Each phrase is what a requirement is checked against.
const LISTING = [
  { id: "price", text: "₹5,499" },
  { id: "dim", text: "Dimmable in five steps." },
  { id: "light", text: "Light output: 470 lm" },
  { id: "clamp", text: "Mounting: desk clamp" },
  { id: "cable", text: "Cable length: 1.8 m" },
];
const NEEDS = [
  { id: "lumens", label: "At least 800 lumens", status: "not met", line: "light" },
  { id: "dimmable", label: "Dimmable", status: "met", line: "dim" },
  { id: "clamp", label: "Desk clamp", status: "met", line: "clamp" },
  { id: "flicker", label: "Flicker-free", status: "unknown", line: null },
];
const PRICE = 5499;
const inr = (n) => `₹${n.toLocaleString("en-IN")}`;
const NAMES = { value: "Value", rating: "Rating", confidence: "Data confidence" };

export default function VerdictBench() {
  const [budget, setBudget] = useState(7500);
  const [rating, setRating] = useState(4.8);
  const [reviews, setReviews] = useState(1240);
  const [rated, setRated] = useState(true);
  const [needs, setNeeds] = useState(["lumens", "dimmable", "clamp", "flicker"]);

  const chosen = NEEDS.filter((n) => needs.includes(n.id));
  const count = (s) => chosen.filter((n) => n.status === s).length;
  const result = useMemo(
    () =>
      computeVerdict({
        price: PRICE,
        budget,
        rating: rated ? rating : null,
        reviews: rated ? reviews : null,
        met: count("met"),
        notMet: count("not met"),
      }),
    [budget, rating, reviews, rated, needs] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const toggle = (id) => setNeeds((v) => (v.includes(id) ? v.filter((n) => n !== id) : [...v, id]));

  return (
    <div className="bench" data-no-scene-nav data-testid="verdict-bench">
      <div className="bench-listing">
        <p className="bench-title">Marlo Studio Lamp</p>
        {LISTING.map((l) => {
          const need = chosen.find((n) => n.line === l.id);
          return (
            <p key={l.id}>
              <mark className={need ? (need.status === "met" ? "is-met" : "is-broken") : ""}>{l.text}</mark>
            </p>
          );
        })}
        <p className="bench-small">A fictional listing from ANSME's test set.</p>
      </div>

      <div className="bench-inputs">
        <fieldset>
          <legend>What must it do?</legend>
          {NEEDS.map((n) => (
            <label key={n.id} className="need">
              <input type="checkbox" checked={needs.includes(n.id)} onChange={() => toggle(n.id)} />
              <span>{n.label}</span>
              <em className={`st-${n.status.replace(" ", "")}`}>{needs.includes(n.id) ? n.status : ""}</em>
            </label>
          ))}
        </fieldset>
        <label className="slide">
          <span>
            Most you'd pay <b>{inr(budget)}</b>
          </span>
          <input type="range" min="3000" max="9000" step="100" value={budget} onChange={(e) => setBudget(+e.target.value)} />
        </label>
        <label className="slide">
          <span>
            Rating <b>{rated ? `${rating.toFixed(1)} of 5` : "not published"}</b>
          </span>
          <input type="range" min="1" max="5" step="0.1" value={rating} disabled={!rated} onChange={(e) => setRating(+e.target.value)} />
        </label>
        <label className="slide">
          <span>
            Reviews <b>{rated ? reviews.toLocaleString("en-IN") : "none"}</b>
          </span>
          <input type="range" min="1" max="1500" step="1" value={reviews} disabled={!rated} onChange={(e) => setReviews(+e.target.value)} />
        </label>
        <label className="need">
          <input type="checkbox" checked={!rated} onChange={() => setRated((v) => !v)} />
          <span>The page shows no rating</span>
        </label>
      </div>

      <div className="bench-result" aria-live="polite">
        <p className={`stamp stamp-${result.verdict.split(" ")[0].toLowerCase()}`} data-testid="verdict-stamp">
          {result.verdict}
        </p>
        <p className="bench-score">
          <b data-testid="verdict-score">{result.score.toFixed(1)}</b> of 10
          {result.capped && <s aria-label={`before limits: ${result.before.toFixed(1)}`}>{result.before.toFixed(1)}</s>}
        </p>
        <ul className="bench-parts">
          {Object.entries(result.parts).map(([k, p]) => (
            <li key={k}>
              <span>{NAMES[k]}</span>
              <i style={{ "--w": p.points / 4.5 }} />
              <b>{p.points.toFixed(2)}</b>
            </li>
          ))}
          {!rated && (
            <li className="is-missing">
              <span>Rating</span>
              <i style={{ "--w": 0 }} />
              <b>left out</b>
            </li>
          )}
        </ul>
        <ul className="bench-gates">
          {result.gates.map((g) => (
            <li key={g.reason}>
              {g.reason} <span>Capped at {g.max}.</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
