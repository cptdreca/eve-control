import {NextRequest,NextResponse} from 'next/server';
import {readSession,writeSession} from '../../lib/session';
import {refreshCharacter} from '../../lib/eve';
import {readAssets,AssetError} from '../../lib/assets';
export async function GET(request:NextRequest){
 const headers={'Cache-Control':'private, no-store'};
 try {
  const stored=await readSession(request);if(!stored.data)return NextResponse.json({error:'Bitte zuerst mit EVE anmelden.'},{status:401,headers});
  const id=request.nextUrl.searchParams.get('characterId')||stored.data.activeCharacterId;
  const character=stored.data.characters.find(c=>c.characterId===id);if(!character)return NextResponse.json({error:'Charakter nicht verbunden.'},{status:404,headers});
  const refreshed=await refreshCharacter(character);stored.data.characters=stored.data.characters.map(c=>c.characterId===id?refreshed.character:c);
  let response;
  try {response=NextResponse.json(await readAssets(id,refreshed.accessToken),{headers});}
  catch(error){response=NextResponse.json({error:error instanceof AssetError?error.message:'Inventar konnte nicht geladen werden.',reconnect:error instanceof AssetError&&error.reconnect},{status:502,headers});}
  await writeSession(response,stored.data,stored.id);return response;
 }catch{return NextResponse.json({error:'EVE-Verbindung nicht verfügbar. Bitte erneut versuchen oder Charakter neu verbinden.',reconnect:true},{status:503,headers});}
}
