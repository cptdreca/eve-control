import {NextRequest, NextResponse} from 'next/server';
import {readSession} from '../../lib/session';
import {goalDatabase} from '../../lib/goal-store';
import {validOmegaDate} from '../../lib/omega';

const headers = {'Cache-Control': 'private, no-store'};
export async function GET(request: NextRequest) { return handle(request, false); }
export async function PUT(request: NextRequest) { return handle(request, true); }
async function handle(request: NextRequest, write: boolean) {
  const reply = (data: unknown, status = 200) => NextResponse.json(data, {status, headers});
  try {
    if (write && request.headers.get('origin') && request.headers.get('origin') !== request.nextUrl.origin) return reply({error: 'Anfrage nicht erlaubt.'}, 403);
    const {data: session} = await readSession(request);
    if (!session) return reply({error: 'Bitte zuerst mit EVE anmelden.'}, 401);
    const db = goalDatabase();
    if (write) {
      let body;
      try { body = await request.json() as {characterId?: unknown; expiresOn?: unknown} | null; } catch { return reply({error: 'Ungültige Eingabe.'}, 400); }
      if (!body || !session.characters.some(c => c.characterId === body.characterId)) return reply({error: 'Charakter nicht verbunden.'}, 403);
      if (body.expiresOn !== null && !validOmegaDate(body.expiresOn)) return reply({error: 'Bitte ein gültiges Ablaufdatum eingeben.'}, 400);
      if (body.expiresOn === null) await db.prepare('DELETE FROM character_omega WHERE character_id = ?').bind(body.characterId).run();
      else await db.prepare('INSERT INTO character_omega (character_id, expires_on) VALUES (?, ?) ON CONFLICT(character_id) DO UPDATE SET expires_on = excluded.expires_on').bind(body.characterId, body.expiresOn).run();
      return reply({characterId: body.characterId, expiresOn: body.expiresOn});
    }
    const entries = await Promise.all(session.characters.map(async c => {
      const row = await db.prepare('SELECT expires_on FROM character_omega WHERE character_id = ?').bind(c.characterId).first<{expires_on: string}>();
      return [c.characterId, row?.expires_on ?? null] as const;
    }));
    return reply({dates: Object.fromEntries(entries)});
  } catch { return reply({error: 'Omega-Daten konnten nicht geladen oder gespeichert werden. Bitte erneut versuchen.'}, 503); }
}
