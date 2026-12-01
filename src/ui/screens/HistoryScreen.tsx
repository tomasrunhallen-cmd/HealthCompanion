import React, { useMemo, useState } from 'react';
import { displaySentence } from '../../core/analysis/assess';
import { limitedGreen } from '../../core/analysis/coverage';
import { Pressable, Text, View } from 'react-native';
import { formatDateSvTitleYear } from '../../core/analysis/dates';
import { Button, Card, Dot, Field, P, Row, Screen } from '../components';
import { searchNotes } from '../../core/analysis/searchNotes';
import { ATTACH_MAX, attachedIds, sendableNotes, toggleAttached } from '../../services/chat';
import { useNav } from '../nav';
import { useDialog, useRepo } from '../state';
import { colors, LEVEL_TEXT, space, type } from '../theme';

/** Days shown at a time; imports can bring years of days. */
const PAGE = 60;

export function HistoryScreen() {
  const repo = useRepo();
  const nav = useNav();
  const dialog = useDialog();
  const [shown, setShown] = useState(PAGE);
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const range = { from: isDate(from) ? from : null, to: isDate(to) ? to : null };
  const searching = !!(query.trim() || range.from || range.to);
  const entries = useMemo(() => [...repo.entries()].reverse(), [repo, repo.revision]);
  const byEntry = useMemo(() => repo.assessmentsByEntry(), [repo, repo.revision]);
  // Search in the notes, the person's own and imported (1 December).
  const hits = useMemo(() => searchNotes(entries, query, 60, range), [entries, query, range.from, range.to]); // eslint-disable-line react-hooks/exhaustive-deps
  const sendable = new Set(sendableNotes(repo).map((n) => n.id));
  const chosen = attachedIds(repo);
  const toggle = async (id: string) => {
    if (!(await toggleAttached(repo, id))) await dialog.info('Högst fem anteckningar', `Du kan ta med högst ${ATTACH_MAX} anteckningar till ett meddelande i Prata. Ta bort någon först.`);
  };
  return (
    <Screen title="Alla dagar" back>
      <Field label="SÖK I ANTECKNINGAR" value={query} onChangeText={setQuery} placeholder="Till exempel: chefen" autoCapitalize="none" returnKeyType="search" hint="Både dina egna och importerade. Alla ord måste finnas i anteckningen." />
      {/* A span of dates, alone or with words: with no words, every note in it (1 December). */}
      <Row style={{ gap: space.s }}>
        <View style={{ flex: 1 }}><Field label="FRÅN" value={from} onChangeText={setFrom} placeholder="2025-03-01" autoCapitalize="none" hint={from && !isDate(from) ? 'Skriv som 2025-03-01.' : undefined} /></View>
        <View style={{ flex: 1 }}><Field label="TILL" value={to} onChangeText={setTo} placeholder="2025-03-31" autoCapitalize="none" hint={to && !isDate(to) ? 'Skriv som 2025-03-31.' : undefined} /></View>
      </Row>
      {chosen.length ? (
        <Card tone="accent">
          <P>{`${chosen.length === 1 ? 'En anteckning' : `${chosen.length} anteckningar`} följer med ditt nästa meddelande i Prata.`}</P>
          <Button kind="secondary" title="Öppna Prata" onPress={() => nav.push({ name: 'chat' })} />
        </Card>
      ) : null}
      {searching ? (
        <>
          <P muted>{hits.length === 0 ? 'Inga anteckningar som passar.' : hits.length === 1 ? 'En anteckning.' : `${hits.length} anteckningar, nyast först.`}</P>
          {hits.slice(0, shown).map((h) => {
            const on = chosen.includes(h.id);
            return (
              <Card key={h.id}>
                <Pressable onPress={() => nav.push({ name: 'result', entryId: h.id })} accessibilityRole="button" accessibilityHint="Visar dagen">
                  <Text style={[type.body, { fontWeight: '700' }]}>{formatDateSvTitleYear(h.date)}</Text>
                  <Text style={type.small}>{h.snippet}</Text>
                </Pressable>
                {sendable.has(h.id) ? (
                  <Button kind="ghost" title={on ? 'Tas med i Prata ✓' : 'Ta med i Prata'} label={on ? 'Ta inte med i Prata' : 'Ta med i Prata'} onPress={() => toggle(h.id)} />
                ) : <P muted>Skickas aldrig till Prata: akutregeln stoppade den.</P>}
              </Card>
            );
          })}
          {hits.length > shown ? <Button kind="secondary" title={`Visa ${Math.min(PAGE, hits.length - shown)} till`} onPress={() => setShown(shown + PAGE)} /> : null}
        </>
      ) : null}
      {searching ? null : entries.length === 0 ? <P muted>Inga inlägg ännu.</P> : null}
      {!searching && entries.length ? <Button kind="ghost" title="Räkna om historiken med nya regler" onPress={() => nav.push({ name: 'recompute' })} /> : null}
      {(searching ? [] : entries.slice(0, shown)).map((e) => {
        const a = byEntry.get(e.id) ?? null;
        return (
          <Pressable key={e.id} onPress={() => nav.push({ name: 'result', entryId: e.id })} accessibilityRole="button">
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
                <Dot level={a?.level ?? null} size={20} />
                <View style={{ flex: 1 }}>
                  <Text style={[type.body, { fontWeight: '700' }]}>{formatDateSvTitleYear(e.date)}</Text>
                  <Text style={type.small} numberOfLines={2}>
                    {a ? `${LEVEL_TEXT[a.level]}${limitedGreen(e, a) ? ', begränsat underlag' : ''} · ` : ''}
                    {e.kind === 'heavy' ? 'Orkar bara trycka' : a ? displaySentence(a) : ''}
                    {e.kind === 'imported' ? ' · Importerad' : ''}
                  </Text>
                </View>
                <Text style={{ color: colors.accent, fontSize: 20 }}>›</Text>
              </View>
            </Card>
          </Pressable>
        );
      })}
      {!searching && entries.length > shown ? (
        <Button kind="secondary" title={`Visa ${Math.min(PAGE, entries.length - shown)} till (${entries.length - shown} kvar)`} onPress={() => setShown(shown + PAGE)} />
      ) : null}
    </Screen>
  );
}
