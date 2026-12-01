// Pattern search for v6 (1 Dec): the function behind the search on the patterns page
// (patterns/PatternList.tsx). Pure, no React.
//
// Every word typed must match: as the start of a word in the name, the category or the summary,
// or anywhere in the name ("handsh" finds Pre-Action Handshake; "approval" also finds the patterns
// whose summary mentions approval). Name matches rank first, then category, then summary; ties
// keep the library's order. Case and accents are ignored.

/** `tags`: who is involved ("Agent team + one person"), matched with the lowest weight. */
export type Searchable = { id: string; name: string; summary: string; category: string; tags?: string };

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const words = (s: string) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

// a light stem, so "approval" finds "approve" and "citations" finds "citation"
const SUFFIX = /(ations?|ings?|ions?|als?|ers?|ed|es|s|e|y)$/;
const stem = (w: string) => (w.length > 4 ? w.replace(SUFFIX, "") : w);

/** The words of a query, normalised. */
export const queryWords = (q: string) => words(q);

function fieldScore(text: string, w: string, whole: number, start: number, inside: number) {
  const ws = words(text);
  if (ws.includes(w)) return whole;
  if (ws.some((x) => x.startsWith(w))) return start;
  const sw = stem(w);
  if (sw.length >= 4 && ws.some((x) => stem(x) === sw || x.startsWith(sw))) return start - 5;
  return inside && norm(text).includes(w) ? inside : 0;
}

/** Matching items, best first. An empty query returns every item in its order. */
export function searchPatterns<T extends Searchable>(items: T[], q: string): T[] {
  const qs = queryWords(q);
  if (!qs.length) return items;
  const scored: { item: T; score: number; i: number }[] = [];
  items.forEach((item, i) => {
    let total = 0;
    for (const w of qs) {
      const s = Math.max(
        fieldScore(item.name, w, 100, 80, 40),
        fieldScore(item.category, w, 30, 25, 0),
        fieldScore(item.summary, w, 12, 10, 0),
        item.tags ? fieldScore(item.tags, w, 8, 6, 0) : 0,
      );
      if (!s) return; // every word must match
      total += s;
    }
    // the exact name first, then names that start with the whole query
    const name = words(item.name).join(" "), whole = qs.join(" ");
    if (name === whole) total += 100;
    else if (name.startsWith(whole)) total += 50;
    scored.push({ item, score: total, i });
  });
  return scored.sort((a, b) => b.score - a.score || a.i - b.i).map((s) => s.item);
}

/** Splits text into parts, marking those that match a query word, for <mark>. */
export function highlight(text: string, q: string): { text: string; hit: boolean }[] {
  const qs = queryWords(q);
  if (!qs.length) return [{ text, hit: false }];
  const n = norm(text);
  if (n.length !== text.length) return [{ text, hit: false }]; // accents changed the length
  const hits = new Array<boolean>(text.length).fill(false);
  for (const q0 of qs) {
    // word starts only, so "a" doesn't light up every letter a; a stem marks "approv" in "approve"
    const w = q0.length > 4 && stem(q0).length >= 4 ? stem(q0) : q0;
    const re = new RegExp(`(^|[^a-z0-9])(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(n))) {
      const at = m.index + m[1].length;
      for (let k = at; k < at + m[2].length; k++) hits[k] = true;
      re.lastIndex = at + 1;
    }
  }
  const parts: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = parts[parts.length - 1];
    if (last && last.hit === hits[i]) last.text += text[i];
    else parts.push({ text: text[i], hit: hits[i] });
  }
  return parts;
}
