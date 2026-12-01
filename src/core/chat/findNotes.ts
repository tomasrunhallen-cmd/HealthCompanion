// Older notes for Prata (1 December): the person often does not know the date, so the app looks
// both for a time named in the message ("i mars", "våren 2025", "förra sommaren") and for the
// message's own words in earlier notes, including notes imported from another diary. A few notes
// at most, cut short, and only for the message that asked: nothing older is sent otherwise.
// Words about being wound up or low ("när var jag uppvarvad senast?") look for days the person
// rated that way. The code decides what is sent; the model only reads it.

import { addDays } from '../analysis/dates';
import type { DateKey } from '../domain/types';

export interface NoteDay {
  date: DateKey;
  text: string;
  mood: number | null;
}

export interface FoundNotes {
  notes: NoteDay[];
  /** Why they were found, in words, for the line under the reply. */
  reason: 'time' | 'state' | 'words' | 'time_words' | null;
}

export const FIND_MAX = 5;
export const FIND_NOTE_MAX = 300;

const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const SEASONS: Record<string, number[]> = { vår: [3, 4, 5], våren: [3, 4, 5], sommar: [6, 7, 8], sommaren: [6, 7, 8], höst: [9, 10, 11], hösten: [9, 10, 11], vinter: [12, 1, 2], vintern: [12, 1, 2], jul: [12], julen: [12] };
const UP = /\b(uppvarv|manisk|mani\b|hypoman|uppskruvad|speedad)/i;
const DOWN = /\b(nedstämd|deprimerad|depression|deppig|låg period|botten)/i;
const STOP = new Set(['jag', 'mig', 'min', 'mitt', 'mina', 'och', 'att', 'det', 'som', 'en', 'ett', 'på', 'i', 'är', 'var', 'av', 'för', 'med', 'till', 'den', 'har', 'hade', 'de', 'om', 'så', 'men', 'när', 'kan', 'inte', 'vad', 'hur', 'då', 'nu', 'också', 'efter', 'från', 'vid', 'mycket', 'lite', 'något', 'någon', 'några', 'mer', 'bara', 'ska', 'skulle', 'vill', 'kunde', 'blev', 'blir', 'varit', 'vara', 'eller', 'dig', 'du', 'din', 'ditt', 'hej', 'tror', 'känns', 'känner', 'tänker', 'minns', 'kommer', 'ihåg', 'senast', 'förra', 'året', 'året', 'gången', 'gång', 'ibland', 'alltid', 'aldrig', 'själv', 'andra', 'sådär', 'okej', 'bra', 'dålig', 'dag', 'dagen', 'dagar', 'kväll', 'natt', 'vecka', 'veckan', 'månad']);

const norm = (t: string) => t.toLowerCase().replace(/[^a-zåäöéü0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
/** A crude Swedish stem: the first five letters, so "jobbet", "jobbig" and "jobba" meet. */
const stem = (w: string) => w.slice(0, 5);
const terms = (t: string) => [...new Set(norm(t).split(' ').filter((w) => w.length >= 4 && !STOP.has(w) && !/^\d+$/.test(w)).map(stem))];

/** A time named in the message, as a span of dates, or null. */
export function timeIn(message: string, today: DateKey): { from: DateKey; to: DateKey } | null {
  const m = norm(message);
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
  const iso = m.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/);
  if (iso) return { from: addDays(iso[0], -3), to: addDays(iso[0], 3) };
  const yearIn = m.match(/\b(20\d\d)\b/);
  const named = yearIn ? Number(yearIn[1]) : /förra året|i fjol/.test(m) ? year - 1 : /i år\b/.test(m) ? year : null;
  const last = (ms: number[]) => {
    // Without a year: the latest such time that has begun; "förra" a year before that.
    let y = named ?? year;
    if (named == null && ms[0] > month && !(ms.includes(12) && ms.includes(1))) y -= 1;
    if (named == null && /förra (våren|sommaren|hösten|vintern|julen)/.test(m)) y -= 1;
    return y;
  };
  const span = (y: number, ms: number[]) => {
    const first = ms[0], lastM = ms[ms.length - 1];
    const y2 = lastM < first ? y + 1 : y;
    const end = new Date(y2, lastM, 0).getDate();
    return { from: `${y}-${String(first).padStart(2, '0')}-01`, to: `${y2}-${String(lastM).padStart(2, '0')}-${String(end).padStart(2, '0')}` };
  };
  for (const [word, ms] of Object.entries(SEASONS)) if (new RegExp(`\\b${word}\\b`).test(m)) return span(last(ms), ms);
  const day = m.match(new RegExp(`\\b(\\d{1,2}) (${MONTHS.join('|')})\\b`));
  if (day) {
    const mo = MONTHS.indexOf(day[2]) + 1;
    const y = named ?? (mo > month || (mo === month && Number(day[1]) > Number(today.slice(8))) ? year - 1 : year);
    const d = `${y}-${String(mo).padStart(2, '0')}-${String(Number(day[1])).padStart(2, '0')}`;
    return { from: addDays(d, -3), to: addDays(d, 3) };
  }
  const mon = MONTHS.findIndex((x) => new RegExp(`\\b${x}\\b`).test(m));
  if (mon >= 0) return span(last([mon + 1]), [mon + 1]);
  if (named != null && named !== year) return { from: `${named}-01-01`, to: `${named}-12-31` };
  return null;
}

/**
 * The notes that fit the message, newest first, at most FIND_MAX, each cut to FIND_NOTE_MAX.
 * `notes` must already leave out what may not be sent (notes the emergency rule stopped) and the
 * newest notes Prata gets anyway.
 */
export function findNotes(notes: NoteDay[], message: string, today: DateKey): FoundNotes {
  const time = timeIn(message, today);
  const state = UP.test(message) ? 'up' : DOWN.test(message) ? 'down' : null;
  const words = terms(message);
  let pool = notes.filter((n) => n.text.trim() && n.date < today);
  if (time) pool = pool.filter((n) => n.date >= time.from && n.date <= time.to);
  if (state) pool = pool.filter((n) => n.mood != null && (state === 'up' ? n.mood >= 2 : n.mood <= -2));
  // How rare each word is in all notes: a word in nearly every note says little.
  const docs = notes.map((n) => new Set(terms(n.text)));
  const rare = (t: string) => docs.filter((d) => d.has(t)).length <= Math.max(2, notes.length * 0.05);
  const scored = pool.map((n) => {
    const own = new Set(terms(n.text));
    const hits = words.filter((t) => own.has(t));
    return { n, score: hits.length + hits.filter(rare).length };
  });
  let chosen: NoteDay[];
  let reason: FoundNotes['reason'];
  if (time || state) {
    // A time or a state asked for: the notes there, the ones sharing the message's words first.
    chosen = scored.sort((a, b) => b.score - a.score || b.n.date.localeCompare(a.n.date)).slice(0, FIND_MAX).map((s) => s.n);
    reason = time ? (scored.some((s) => s.score > 0) ? 'time_words' : 'time') : 'state';
  } else {
    // Words only: two shared words, or one rare one, before anything is sent.
    chosen = scored.filter((s) => s.score >= 2).sort((a, b) => b.score - a.score || b.n.date.localeCompare(a.n.date)).slice(0, FIND_MAX).map((s) => s.n);
    reason = chosen.length ? 'words' : null;
  }
  return {
    notes: chosen.sort((a, b) => b.date.localeCompare(a.date)).map((n) => ({ ...n, text: n.text.trim().replace(/\s+/g, ' ').slice(0, FIND_NOTE_MAX) })),
    reason: chosen.length ? reason : null,
  };
}
