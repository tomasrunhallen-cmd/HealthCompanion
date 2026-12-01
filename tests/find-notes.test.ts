// Older notes for Prata, found by a time in the message or by its words (1 December). Invented data only.
import { findNotes, timeIn, type NoteDay } from '../src/core/chat/findNotes';

const TODAY = '2026-12-01';
const n = (date: string, text: string, mood: number | null = 0): NoteDay => ({ date, text, mood });
const notes: NoteDay[] = [
  n('2025-03-12', 'Bråk med chefen om projektet, sov dåligt efteråt.', -1),
  n('2025-03-20', 'Lugn dag, promenad i skogen.', 0),
  n('2025-07-04', 'Semester på landet, mycket bad.', 1),
  n('2025-10-02', 'Pratade fort hela dagen, tusen planer, sov fyra timmar.', 3),
  n('2026-02-14', 'Tung dag, orkade inte gå upp.', -2),
  n('2026-05-05', 'Möte med chefen igen om projektet. Samma känsla som förra gången.', -1),
];

describe('a time in the message', () => {
  it('a month without a year is the latest one that has begun; a year or "förra" moves it', () => {
    expect(timeIn('Hur hade jag det i mars?', TODAY)).toEqual({ from: '2026-03-01', to: '2026-03-31' });
    expect(timeIn('Hur var mars förra året?', TODAY)).toEqual({ from: '2025-03-01', to: '2025-03-31' });
    expect(timeIn('Hur var sommaren 2025?', TODAY)).toEqual({ from: '2025-06-01', to: '2025-08-31' });
    expect(timeIn('Vintern var tung', TODAY)).toEqual({ from: '2026-12-01', to: '2027-02-28' });
    expect(timeIn('den 12 mars förra året', TODAY)).toEqual({ from: '2025-03-09', to: '2025-03-15' });
    expect(timeIn('Jag mår okej i dag', TODAY)).toBeNull();
  });
});

describe('finding notes', () => {
  it('by time: the notes then, the ones sharing words first', () => {
    const f = findNotes(notes, 'Hur hade jag det i mars förra året med chefen?', TODAY);
    expect(f.notes.map((x) => x.date)).toEqual(['2025-03-20', '2025-03-12']);
    expect(f.reason).toBe('time_words');
  });

  it('by words, when the date is not known: two shared words or a rare one', () => {
    const f = findNotes(notes, 'Det känns som när jag bråkade med chefen om projektet', TODAY);
    expect(f.notes.map((x) => x.date)).toEqual(['2026-05-05', '2025-03-12']);
    expect(findNotes(notes, 'Jag är trött', TODAY).notes).toEqual([]);
  });

  it('by state: days rated wound up or low', () => {
    expect(findNotes(notes, 'När var jag uppvarvad senast?', TODAY).notes.map((x) => x.date)).toEqual(['2025-10-02']);
    expect(findNotes(notes, 'Har jag varit så här nedstämd förut?', TODAY).notes.map((x) => x.date)).toEqual(['2026-02-14']);
  });

  it('at most five, each cut short', () => {
    const many = Array.from({ length: 12 }, (_, i) => n(`2025-04-${String(i + 1).padStart(2, '0')}`, `April dag ${i} ${'x'.repeat(400)}`));
    const f = findNotes(many, 'Hur var april förra året?', TODAY);
    expect(f.notes).toHaveLength(5);
    expect(f.notes.every((x) => x.text.length <= 300)).toBe(true);
  });
});
