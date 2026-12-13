// Shared profile theming + defaults for /profile and its edit modal.

export const COLORS = [
  { name: "Electro Purple", value: "9b59b6" },
  { name: "Immernachtreich Violet", value: "6c5ce7" },
  { name: "Royal Gold", value: "f1c40f" },
  { name: "Ocean Blue", value: "3498db" },
  { name: "Crimson", value: "e74c3c" },
  { name: "Verdant", value: "2ecc71" },
];

function hash(input) {
  let h = 0x811c9dc5;
  const s = String(input);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Stable color code (hex string, no #) for a user. */
export function colorCodeFromId(id) {
  return COLORS[hash(id) % COLORS.length].value;
}

/** Stable decimal color for an embed. */
export function colorFromId(id) {
  return parseInt(colorCodeFromId(id), 16);
}

/** Use a saved override if valid, otherwise the deterministic default. */
export function resolveColor(saved, id) {
  if (saved && /^[0-9a-f]{6}$/i.test(saved)) return parseInt(saved, 16);
  return colorFromId(id);
}

const DEFAULT_STATUSES = [
  "The brave wanderer continues their sojourn through unknown lands…",
  "Following the threads of fate, one quiet step at a time.",
  "Awaiting the Prinzessin's next decree…",
  "Somewhere between the Immernachtreich and the mortal realm.",
  "Collecting stories—and perhaps a little Mora.",
];

/** Deterministic default status so the card doesn't flicker between renders. */
export function defaultStatus(id) {
  return DEFAULT_STATUSES[hash(String(id) + ":status") % DEFAULT_STATUSES.length];
}

export function defaultBio(name) {
  return `*${name} has yet to inscribe their tale in the royal archives.*`;
}

const TITLES = [
  { min: 100000, title: "👑 Prinzessin's Favorite" },
  { min: 50000, title: "💎 Royal Treasurer" },
  { min: 20000, title: "🏅 Knight of the Realm" },
  { min: 5000, title: "⚔️ Seasoned Adventurer" },
  { min: 1000, title: "🧭 Wandering Adventurer" },
  { min: 0, title: "🌙 Wandering Soul" },
];

export function moraTitle(mora) {
  return TITLES.find(t => mora >= t.min).title;
}

/** Contextual flavor line from Oz. */
export function ozNote(mora, rank) {
  if (rank && rank <= 3) return "Oz murmurs: a legend among mortals, the Prinzessin is watching.";
  if (mora <= 0) return "Oz suggests /daily to begin filling thy coffers.";
  if (mora < 1000) return "Oz suggests /daily or /dispatch to grow thy fortune.";
  return "All deeds, great or small, are watched over by the Raven of Midnight.";
}

export function formatMora(mora) {
  return Number(mora || 0).toLocaleString("en-US");
}
