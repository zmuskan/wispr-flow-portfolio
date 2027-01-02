/** ANSME's own sample listing and the statuses its engine returned for it. The lamp is fictional, the output is not. */
export const LISTING = {
  title: "Marlo Studio Lamp",
  price: "₹5,499   4.8 of 5, 1,240 reviews",
  lines: [
    "Studio-grade brightness for serious work.",
    "Dimmable in five steps. Kind to tired eyes.",
    "",
    "Light output            470 lm",
    "Cable length            1.8 m",
    "Mounting                Desk clamp",
    "Material                Enamelled steel",
  ],
};
export const REQUIREMENTS = [
  { ask: "At least 800 lumens", status: "Not met", line: 3, quote: "Light output: 470 lm" },
  { ask: "Dimmable", status: "Met", line: 1, quote: "Dimmable in five steps." },
  { ask: "Desk clamp", status: "Met", line: 5, quote: "Mounting: Desk clamp" },
  { ask: "Cable at least 1.5 m", status: "Met", line: 4, quote: "Cable length: 1.8 m" },
  { ask: "Flicker-free", status: "Unknown", line: -1, quote: "The page never says. So neither does ANSME." },
];

/** SPECORA's recorded funnel, from its requirement-filtering screenshot. */
export const FILTERS = [
  { label: "No filters", left: 500 },
  { label: "Under ₹25,000", left: 220 },
  { label: "8 GB RAM", left: 117 },
  { label: "5G", left: 86 },
  { label: "NFC", left: 36 },
];
