// Search in the notes, the person's own and imported ones (1 December): every word typed must
// stand in the note, in any order, case and accents of å, ä, ö kept. The person chooses what to
// read and what, if anything, to take to Prata.

import type { DateKey } from '../domain/types';

export interface NoteHit {
  id: string;
  date: DateKey;
  /** A piece of the note around the first word found, with … where it is cut. */
  snippet: string;
}

const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ');

export function searchNotes(
  notes: { id: string; date: DateKey; transcript: string }[],
  query: string,
  around = 60,
  /** An optional span of dates, both ends included (1 December). With no words, every note in it. */
  range: { from?: DateKey | null; to?: DateKey | null } = {},
): NoteHit[] {
  const words = norm(query).trim().split(' ').filter((w) => w.length >= 2);
  const { from, to } = range;
  if (!words.length && !from && !to) return [];
  return notes
    .filter((n) => n.transcript.trim() && (!from || n.date >= from) && (!to || n.date <= to))
    .filter((n) => { const t = norm(n.transcript); return words.every((w) => t.includes(w)); })
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((n) => {
      const text = n.transcript.replace(/\s+/g, ' ').trim();
      const at = words.length ? norm(text).indexOf(words[0]) : 0;
      const len = words.length ? words[0].length : 0;
      const start = Math.max(0, at - around), end = Math.min(text.length, at + len + around * (words.length ? 1 : 2));
      return { id: n.id, date: n.date, snippet: `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}` };
    });
}
