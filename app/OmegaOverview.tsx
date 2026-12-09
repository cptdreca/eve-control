'use client';
import {useEffect, useState} from 'react';
import {omegaStatus} from './lib/omega';

type Character = {characterId: string; name: string};
export function OmegaOverview({characters}: {characters: Character[]}) {
  const [dates, setDates] = useState<Record<string, string | null> | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch('/api/omega', {cache: 'no-store'});
        const data = await response.json() as {error?: string; dates: Record<string, string | null>};
        if (!response.ok) throw new Error(data.error);
        if (!cancelled) { setDates(data.dates); setError(''); }
      } catch { if (!cancelled) setError('Omega-Daten konnten nicht geladen werden.'); }
    }
    void load();
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [retry, characters]);
  return <section className="omega-overview" aria-labelledby="omega-heading">
    <h2 id="omega-heading">Omega-Laufzeiten</h2>
    <p>Manuell gepflegt · Ablaufdatum in EVE-Zeit (UTC), ab 00:00 Uhr. Omega gilt für den gesamten EVE-Account; trage bei dessen Charakteren dasselbe Datum ein.</p>
    {error && <p role="alert">{error} <button onClick={() => setRetry(v => v + 1)}>Erneut versuchen</button></p>}
    {!dates && !error && <p>Omega-Daten werden geladen…</p>}
    {dates && <div className="omega-list">{characters.map(c => <OmegaEntry key={c.characterId} character={c} expiresOn={dates[c.characterId] ?? null} now={now} onSaved={date => {setDates(old => ({...old, [c.characterId]: date})); setNow(Date.now());}} />)}</div>}
  </section>;
}
function OmegaEntry({character, expiresOn, now, onSaved}: {character: Character; expiresOn: string | null; now: number; onSaved: (date: string | null) => void}) {
  const [draft, setDraft] = useState(expiresOn ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const status = omegaStatus(expiresOn, now);
  async function save(value: string | null) {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/omega', {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({characterId: character.characterId, expiresOn: value})});
      const data = await response.json() as {error?: string; expiresOn: string | null};
      if (!response.ok) throw new Error(data.error || 'Speichern fehlgeschlagen.');
      onSaved(data.expiresOn); setDraft(data.expiresOn ?? ''); setMessage('Gespeichert.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Speichern fehlgeschlagen.'); }
    finally { setBusy(false); }
  }
  return <form className={`omega-entry omega-${status.tone}`} onSubmit={event => {event.preventDefault(); void save(draft);}}>
    <div><h3>{character.name}</h3><strong>{status.label}</strong>{expiresOn && <p>Ablauf: <time dateTime={expiresOn}>{expiresOn.split('-').reverse().join('.')}</time></p>}</div>
    <label htmlFor={`omega-${character.characterId}`}>Omega läuft ab am<input id={`omega-${character.characterId}`} type="date" min="2000-01-01" max="9999-12-31" required value={draft} disabled={busy} onChange={event => {setDraft(event.target.value); setMessage('');}} /></label>
    <div className="omega-actions"><button type="submit" disabled={busy}>{busy ? 'Speichert…' : 'Speichern'}</button><button type="button" disabled={busy || !expiresOn} onClick={() => void save(null)}>Datum löschen</button></div>
    <p className="omega-message" role="status">{message}</p>
  </form>;
}
