import universe from '../../lib/jump-universe.json';
import {findJumpRoute} from '../../lib/auto-jump';
import catalog from '../../lib/jump-ships.json';
import {calculate,type System} from '../../lib/jump-plan';
const BASE='https://esi.evetech.net/latest';
async function esi<T>(path:string,body?:string){const r=await fetch(BASE+path,{method:body?'POST':'GET',headers:{'X-Compatibility-Date':'2026-08-23','Content-Type':'application/json'},body,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status===420||r.status===429?'ESI ist ausgelastet. Bitte später erneut versuchen.':'ESI-Daten momentan nicht verfügbar ('+r.status+').');return r.json() as Promise<T>;}
export async function POST(request:Request){try{
 const text=await request.text();if(text.length>5000)return Response.json({error:'Route zu groß.'},{status:400});const b=JSON.parse(text);const ship=catalog.ships.find(s=>s.id===b.shipId);
 if(!ship||!Array.isArray(b.systems)||b.systems.length<2||b.systems.length>20||b.systems.some((s:unknown)=>typeof s!=='string'||!s.trim()||s.length>100)||[b.jdc,b.jfc,b.jf].some(v=>!Number.isInteger(v)||v<0||v>5))return Response.json({error:'Bitte Schiff, Skills und 2 bis 20 gültige Systemnamen angeben.'},{status:400});
 if(b.automatic!==undefined&&typeof b.automatic!=='boolean')return Response.json({error:'Ungültiger Routenmodus.'},{status:400});
 if(b.automatic){if(b.systems.length!==2)return Response.json({error:'Automatische Route benötigt nur Start und Ziel.'},{status:400});const route=findJumpRoute(ship,universe.systems,b.systems[0],b.systems[1],b.jdc,b.jfc,b.jf);return Response.json({...calculate(ship,route,b.jdc,b.jfc,b.jf),ship,updated:catalog.updated,automatic:true,mapRelease:universe.release});}
 const names:string[]=b.systems.map((s:string)=>s.trim());const ids=await esi<{systems?:{id:number;name:string}[]}>('/universe/ids/?language=en',JSON.stringify([...new Set(names)]));
 const mapped=names.map(name=>{const hit=ids.systems?.find((s:{name:string;id:number})=>s.name.toLowerCase()===name.toLowerCase());if(!hit)throw Error('Sonnensystem nicht gefunden: '+name);return hit;});
 const unique=[...new Map<number,{id:number;name:string}>(mapped.map((s:{id:number;name:string})=>[s.id,s])).values()];const data=new Map<number,System>();
 for(let i=0;i<unique.length;i+=4)await Promise.all(unique.slice(i,i+4).map(async s=>{const d=await esi<{name:string;security_status:number;constellation_id:number;position:{x:number;y:number;z:number}}>('/universe/systems/'+s.id+'/');const c=await esi<{region_id:number}>('/universe/constellations/'+d.constellation_id+'/');data.set(s.id,{id:s.id,name:d.name,security:d.security_status,region:c.region_id,position:d.position});}));
 return Response.json({...calculate(ship,mapped.map((s:{id:number})=>data.get(s.id)!),b.jdc,b.jfc,b.jf),ship,updated:catalog.updated});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Route konnte nicht berechnet werden.'},{status:400});}}
