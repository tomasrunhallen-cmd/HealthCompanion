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

export function searchNotes(notes: { id: string; date: DateKey; transcript: string }[], query: string, around = 60): NoteHit[] {
  const words = norm(query).trim().split(' ').filter((w) => w.length >= 2);
  if (!words.length) return [];
  return notes
    .filter((n) => { const t = norm(n.transcript); return words.every((w) => t.includes(w)); })
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((n) => {
      const text = n.transcript.replace(/\s+/g, ' ').trim();
      const at = norm(text).indexOf(words[0]);
      const from = Math.max(0, at - around), to = Math.min(text.length, at + words[0].length + around);
      return { id: n.id, date: n.date, snippet: `${from > 0 ? '…' : ''}${text.slice(from, to).trim()}${to < text.length ? '…' : ''}` };
    });
}
