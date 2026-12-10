import {NextRequest,NextResponse} from 'next/server';
import {readSession,writeSession} from '../../lib/session';
import {refreshCharacter,esi} from '../../lib/eve';
export async function GET(request:NextRequest){
 const headers={'Cache-Control':'private, no-store'};
 try{
  const stored=await readSession(request);if(!stored.data)return NextResponse.json({error:'Bitte anmelden.'},{status:401,headers});
  const id=request.nextUrl.searchParams.get('characterId');const c=stored.data.characters.find(c=>c.characterId===id);if(!c)return NextResponse.json({error:'Charakter nicht verbunden.'},{status:404,headers});
  const refreshed=await refreshCharacter(c);stored.data.characters=stored.data.characters.map(x=>x.characterId===id?refreshed.character:x);
  let response;
  try{const data=await esi(`/characters/${id}/skills/`,refreshed.accessToken) as {skills:{skill_id:number;active_skill_level:number}[]};response=NextResponse.json({name:c.name,isDefault:false,source:'esi',sourceCharacterID:id,skills:Object.fromEntries(data.skills.map(s=>[s.skill_id,s.active_skill_level]))},{headers});}
  catch{response=NextResponse.json({error:'Skills konnten nicht geladen werden. Bitte Charakter für Skills neu freigeben.',reconnect:true},{status:502,headers});}
  await writeSession(response,stored.data,stored.id);return response;
 }catch{return NextResponse.json({error:'Skills derzeit nicht verfügbar.'},{status:503,headers});}
}
