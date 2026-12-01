// Search in the notes under Alla dagar: words, a span of dates, or both (1 December). Invented data only.
import { searchNotes } from '../src/core/analysis/searchNotes';

const notes = [
  { id: 'a', date: '2025-03-12', transcript: 'Bråk med chefen om projektet.' },
  { id: 'b', date: '2025-03-20', transcript: 'Lugn dag, promenad i skogen.' },
  { id: 'c', date: '2025-07-04', transcript: 'Chefen på semester, skönt.' },
  { id: 'd', date: '2025-08-01', transcript: '' },
];

describe('search in the notes', () => {
  it('every word must stand in the note, any order and case', () => {
    expect(searchNotes(notes, 'CHEFEN projektet').map((h) => h.id)).toEqual(['a']);
    expect(searchNotes(notes, 'chefen').map((h) => h.id)).toEqual(['c', 'a']);
  });
  it('a span of dates alone gives every note in it; with words, only those', () => {
    expect(searchNotes(notes, '', 60, { from: '2025-03-01', to: '2025-03-31' }).map((h) => h.id)).toEqual(['b', 'a']);
    expect(searchNotes(notes, 'chefen', 60, { from: '2025-06-01' }).map((h) => h.id)).toEqual(['c']);
    expect(searchNotes(notes, '', 60, { from: '2025-08-01', to: '2025-08-31' })).toEqual([]);
    expect(searchNotes(notes, '')).toEqual([]);
  });
});
