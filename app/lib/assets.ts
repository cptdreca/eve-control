export type Asset = {item_id:number;type_id:number;quantity:number;location_id:number;location_type:string;location_flag:string;is_singleton:boolean;name?:string};
export function assetRoot(asset:Asset, index:Map<number,Asset>) {
 const seen=new Set<number>([asset.item_id]);let current=asset;
 while(index.has(current.location_id)) {if(seen.has(current.location_id))return null;seen.add(current.location_id);current=index.get(current.location_id)!;}
 return current.location_id;
}
export class AssetError extends Error {reconnect:boolean;constructor(message:string,reconnect=false){super(message);this.reconnect=reconnect;}}
const headers=(token:string)=>({Authorization:`Bearer ${token}`,'X-Compatibility-Date':'2026-08-23'});
async function request(path:string,token:string,body?:number[]) {
 const r=await fetch('https://esi.evetech.net'+path,{method:body?'POST':'GET',headers:{...headers(token),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw new AssetError(r.status===403?'Für Assets fehlt die EVE-Leseberechtigung. Bitte diesen Charakter neu freigeben.':`EVE-Inventar derzeit nicht verfügbar (HTTP ${r.status}).`,r.status===403||r.status===401);
 return r;
}
export async function readAssets(id:string,token:string){
 const first=await request(`/characters/${id}/assets/?page=1`,token);
 const pages=Number(first.headers.get('x-pages')||1);
 if(!Number.isInteger(pages)||pages<1||pages>100)throw new AssetError('Dieses Inventar ist für einen einzelnen Abruf zu groß.');
 const assets=await first.json() as Asset[];
 for(let page=2;page<=pages;page++)assets.push(...await (await request(`/characters/${id}/assets/?page=${page}`,token)).json() as Asset[]);
 const index=new Map(assets.map(a=>[a.item_id,a]));
 const roots=[...new Set(assets.map(a=>assetRoot(a,index)).filter((id):id is number=>id!==null))];
 const names:Record<string,string>={};
 const ids=[...new Set([...assets.map(a=>a.type_id),...roots.filter(id=>(id>=30000000&&id<32000000)||(id>=60000000&&id<70000000))])];
 for(let start=0;start<ids.length;start+=1000){
  try {const rows=await(await request('/universe/names/',token,ids.slice(start,start+1000))).json() as {id:number;name:string}[];for(const row of rows)names[row.id]=row.name;}catch{/* Keep identifiers visible when names are unavailable. */}
 }
 const locations:Record<string,string>={};for(const root of roots)locations[root]=names[root]||`Standort ${root}`;
 // Structures require separate permission; inaccessible structures retain their ID.
 const structures=roots.filter(id=>id>=1000000000000);
 for(let start=0;start<structures.length;start+=4)await Promise.all(structures.slice(start,start+4).map(async id=>{try{const r=await request(`/universe/structures/${id}/`,token);const v=await r.json() as {name:string};locations[id]=v.name;}catch{locations[id]=`Struktur ${id} (Name nicht zugänglich)`;}}));
 return {assets:assets.map(a=>({...a,name:names[a.type_id]||`Typ ${a.type_id}`,root:assetRoot(a,index)})),locations,fetchedAt:new Date().toISOString()};
}
