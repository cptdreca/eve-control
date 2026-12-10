import {NextRequest,NextResponse} from 'next/server';
import {readSession} from '../../lib/session';
import {goalDatabase} from '../../lib/goal-store';
const headers={'Cache-Control':'private, no-store'};
export async function GET(r:NextRequest){return handle(r,'GET');}
export async function POST(r:NextRequest){return handle(r,'POST');}
export async function DELETE(r:NextRequest){return handle(r,'DELETE');}
async function handle(request:NextRequest,method:string){
 const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
 try{
  if(method!=='GET'&&request.headers.get('origin')&&request.headers.get('origin')!==request.nextUrl.origin)return reply({error:'Anfrage nicht erlaubt.'},403);
  const {data:session}=await readSession(request);if(!session)return reply({error:'Bitte anmelden.'},401);
  const owner=request.nextUrl.searchParams.get('characterId');if(!session.characters.some(c=>c.characterId===owner))return reply({error:'Charakter nicht verbunden.'},403);
  const db=goalDatabase();
  if(method==='GET'){const rows=await db.prepare('SELECT id, name, payload FROM character_fits WHERE character_id = ? ORDER BY name').bind(owner).all<{id:string;name:string;payload:string}>();return reply({fits:rows.results.map(r=>({...r,payload:JSON.parse(r.payload)}))});}
  const body=await request.json() as {id?:unknown;name?:unknown;payload?:unknown};
  if(!body||typeof body.id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(body.id))return reply({error:'Ungültige Fitting-ID.'},400);
  if(method==='DELETE'){await db.prepare('DELETE FROM character_fits WHERE character_id = ? AND id = ?').bind(owner,body.id).run();return reply({ok:true});}
  const payload=JSON.stringify(body.payload);
  if(typeof body.name!=='string'||!body.name.trim()||body.name.length>150||!payload||payload.length>60000||!body.payload||typeof body.payload!=='object'||!('eft' in body.payload)||typeof body.payload.eft!=='string'||body.payload.eft.length>50000)return reply({error:'Ungültiges Fitting.'},400);
  // One bounded statement handles inserts and updates, including concurrent saves.
  const result=await db.prepare(`INSERT INTO character_fits (character_id,id,name,payload) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM character_fits WHERE character_id = ?) < 100 OR EXISTS(SELECT 1 FROM character_fits WHERE character_id = ? AND id = ?) ON CONFLICT(character_id,id) DO UPDATE SET name=excluded.name,payload=excluded.payload`).bind(owner,body.id,body.name.trim(),payload,owner,owner,body.id).run();
  return result.meta.changes?reply({ok:true}):reply({error:'Maximal 100 Fittings pro Charakter.'},400);
 }catch{return reply({error:'Fitting-Bibliothek derzeit nicht verfügbar.'},503);}
}
