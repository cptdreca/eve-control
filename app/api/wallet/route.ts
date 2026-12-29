import {NextRequest,NextResponse} from 'next/server';
import {readSession,writeSession} from '../../lib/session';
import {refreshCharacter} from '../../lib/eve';
import {LedgerError,readLedgerPage} from '../../lib/wallet-ledger';
export async function GET(request:NextRequest){
 const headers={'Cache-Control':'private, no-store'};
 try{
  const stored=await readSession(request);if(!stored.data)return NextResponse.json({error:'Bitte zuerst mit EVE anmelden.'},{status:401,headers});
  const id=request.nextUrl.searchParams.get('characterId')||stored.data.activeCharacterId;
  const character=stored.data.characters.find(c=>c.characterId===id);if(!character)return NextResponse.json({error:'Charakter nicht verbunden.'},{status:404,headers});
  const page=Number(request.nextUrl.searchParams.get('page')||1);if(!Number.isInteger(page)||page<1||page>10000)return NextResponse.json({error:'Ungültige Seite.'},{status:400,headers});
  const refreshed=await refreshCharacter(character);stored.data.characters=stored.data.characters.map(c=>c.characterId===id?refreshed.character:c);
  let response;
  try{response=NextResponse.json(await readLedgerPage(id,refreshed.accessToken,page),{headers});}
  catch(e){response=NextResponse.json({error:e instanceof LedgerError?e.message:'Wallet konnte nicht geladen werden.',reconnect:e instanceof LedgerError&&e.reconnect},{status:502,headers});}
  await writeSession(response,stored.data,stored.id);return response;
 }catch{return NextResponse.json({error:'EVE-Verbindung nicht verfügbar. Bitte erneut versuchen oder Charakter neu verbinden.',reconnect:true},{status:503,headers});}
}
