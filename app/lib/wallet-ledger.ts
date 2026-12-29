export type WalletRow={id:string;date:string;amount:number|null;balance:number|null;title:string;description:string;party:string};
export type WalletPage={rows:WalletRow[];balance:number;page:number;pages:number;nextPage:number|null;fetchedAt:string};
export type WalletFilter={direction:'all'|'in'|'out';days:0|1|7|30;search:string};
export class LedgerError extends Error{reconnect:boolean;constructor(message:string,reconnect=false){super(message);this.reconnect=reconnect;}}
const labels:Record<string,string>={bounty_prizes:'Kopfgeld',bounty_prize:'Kopfgeld',ess_escrow_transfer:'ESS-Auszahlung',player_donation:'Spielerüberweisung',corporation_account_withdrawal:'Corp-Überweisung',market_transaction:'Markthandel',market_escrow:'Markt-Treuhand',brokers_fee:'Brokergebühr',transaction_tax:'Verkaufssteuer',contract_price:'Vertrag',contract_reward:'Vertragsbelohnung',contract_deposit:'Vertragskaution',contract_deposit_refund:'Kaution zurück',industry_job_tax:'Industriegebühr',manufacturing:'Produktion',repair_bill:'Reparatur',insurance:'Versicherung',mission_reward:'Missionsbelohnung',agent_mission_reward:'Missionsbelohnung',agent_mission_time_bonus_reward:'Missions-Zeitbonus',clone_activation:'Klonaktivierung',jump_clone_activation_fee:'Jump-Clone-Gebühr',skill_purchase:'Skillkauf',donation:'Spende',planetary_import_tax:'PI-Importsteuer',planetary_export_tax:'PI-Exportsteuer'};
export const walletTitle=(value:string)=>labels[value]||value.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())||'Buchung';
export function mergeWalletRows(before:WalletRow[],after:WalletRow[]){return [...new Map([...before,...after].map(r=>[r.id,r])).values()].sort((a,b)=>b.date.localeCompare(a.date)||b.id.length-a.id.length||b.id.localeCompare(a.id));}
export function filterWalletRows(rows:WalletRow[],filter:WalletFilter,now=Date.now()){
 const d=new Date(now),start=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-(filter.days-1)*86400000;
 const query=filter.search.trim().toLocaleLowerCase('de');
 return rows.filter(r=>(filter.direction==='all'||(r.amount!==null&&(filter.direction==='in'?r.amount>0:r.amount<0)))&&(!filter.days||Date.parse(r.date)>=start)&&(!query||`${r.title} ${r.description} ${r.party}`.toLocaleLowerCase('de').includes(query)));
}
export function walletTotals(rows:WalletRow[]){let incoming=0,outgoing=0;for(const r of rows){const cents=Math.round((r.amount??0)*100);if(cents>0)incoming+=cents;else outgoing-=cents;}return {incoming:incoming/100,outgoing:outgoing/100,net:(incoming-outgoing)/100};}
async function checked(response:Response){if(response.status===401||response.status===403)throw new LedgerError('Wallet-Zugriff fehlt oder ist abgelaufen. Bitte den Charakter neu verbinden.',true);if(response.status===420||response.status===429)throw new LedgerError('ESI-Abfragelimit erreicht. Bitte später erneut versuchen.');if(!response.ok)throw new LedgerError(`Wallet ist vorübergehend nicht erreichbar (HTTP ${response.status}).`);return response;}
export async function readLedgerPage(characterId:string,token:string,page=1,fetcher:typeof fetch=fetch):Promise<WalletPage>{
 if(!/^\d+$/.test(characterId)||!Number.isInteger(page)||page<1||page>10000)throw new LedgerError('Ungültiger Charakter oder ungültige Journal-Seite.');
 if(!token)throw new LedgerError('Bitte zuerst mit EVE verbinden.',true);
 const options={headers:{Authorization:`Bearer ${token}`,'X-Compatibility-Date':'2026-08-23'},cache:'no-store' as const,signal:AbortSignal.timeout(20000)};
 let response:Response,balanceResponse:Response;
 try{[response,balanceResponse]=await Promise.all([fetcher(`https://esi.evetech.net/characters/${characterId}/wallet/journal/?page=${page}`,options).then(checked),fetcher(`https://esi.evetech.net/characters/${characterId}/wallet/`,options).then(checked)]);}catch(e){if(e instanceof LedgerError)throw e;throw new LedgerError('ESI antwortet nicht. Bitte erneut versuchen.');}
 // Preserve 64-bit journal IDs as text before JSON parses them as JS numbers.
 const raw:unknown=JSON.parse((await response.text()).replace(/"id"\s*:\s*(\d+)/g,'"id":"$1"'));
 const balance:unknown=await balanceResponse.json();
 const pages=Number(response.headers.get('X-Pages')||1);
 if(!Array.isArray(raw)||typeof balance!=='number'||!Number.isFinite(balance)||!Number.isInteger(pages)||pages<1||pages>10000)throw new LedgerError('Ungültige Wallet-Antwort von ESI.');
 const entries=raw as Record<string,unknown>[];
 if(entries.some(r=>!r||!/^\d+$/.test(String(r.id))||typeof r.date!=='string'||!Number.isFinite(Date.parse(r.date))||(r.amount!=null&&(typeof r.amount!=='number'||!Number.isFinite(r.amount)))))throw new LedgerError('Eine ESI-Buchung ist unvollständig. Bitte erneut versuchen.');
 const ids=[...new Set(entries.flatMap(r=>[r.first_party_id,r.second_party_id]).filter((id):id is number=>typeof id==='number'&&Number.isSafeInteger(id)&&id>0&&String(id)!==characterId))];
 const names=new Map<number,string>();
 // Names are optional; errors here must never hide valid wallet movements.
 for(let offset=0;offset<ids.length;offset+=1000){try{const n=await fetcher('https://esi.evetech.net/universe/names/',{...options,method:'POST',headers:{...options.headers,'Content-Type':'application/json'},body:JSON.stringify(ids.slice(offset,offset+1000))});if(!n.ok)break;const values=await n.json() as {id:number;name:string}[];if(Array.isArray(values))for(const v of values)names.set(v.id,v.name);}catch{break;}}
 const rows=entries.map(r=>{const amount=typeof r.amount==='number'?r.amount:null;const parties=[r.first_party_id,r.second_party_id].filter((v):v is number=>typeof v==='number'&&v>0&&String(v)!==characterId);return {id:String(r.id),date:String(r.date),amount,balance:typeof r.balance==='number'?r.balance:null,title:walletTitle(String(r.ref_type||'')),description:String(r.description||r.reason||''),party:[...new Set(parties)].map(id=>names.get(id)||`ID ${id}`).join(' · ')};});
 return {rows:mergeWalletRows([],rows),balance,page,pages,nextPage:page<pages?page+1:null,fetchedAt:new Date().toISOString()};
}
