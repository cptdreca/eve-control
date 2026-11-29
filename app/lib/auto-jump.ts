import {LIGHT_YEAR,restriction,type System,type Ship} from './jump-plan.ts';
export function findJumpRoute(ship:Ship,systems:System[],startName:string,endName:string,jdc:number,jfc:number,jf:number):System[]{
 if([jdc,jfc,jf].some(v=>!Number.isInteger(v)||v<0||v>5))throw Error('Ungültige Skill-Level.');
 const start=systems.find(s=>s.name.toLowerCase()===startName.trim().toLowerCase()),end=systems.find(s=>s.name.toLowerCase()===endName.trim().toLowerCase());
 if(!start||!end)throw Error('Start- oder Zielsystem nicht im Universumskatalog gefunden. Bitte aus der Liste auswählen.');
 if(start.id===end.id)throw Error('Start und Ziel sind identisch.');
 if(restriction(start)||restriction(end))throw Error('Start oder Ziel ist nicht per regulärem Sprungantrieb erreichbar.');
 if(end.security>=.45)throw Error('Highsec ist kein zulässiges Cyno-Ziel. Bitte ein Lowsec- oder Nullsec-System wählen.');
 if(start.security>=.45&&![898,902].includes(ship.groupId))throw Error('Dieser Schiffstyp kann nicht im Highsec starten.');
 const rate=ship.consumption*(1-.1*jfc)*(1+ship.jfBonus/100*jf);
 const range=Math.min(ship.range*(1+.2*jdc),Math.floor(ship.fuelBay/ship.fuelVolume)/rate);
 if(!Number.isFinite(range)||range<=0)throw Error('Keine nutzbare Sprungreichweite.');
 // Spatial buckets avoid scanning the entire universe for every visited system.
 const coords=(s:System)=>[s.position.x/LIGHT_YEAR,s.position.y/LIGHT_YEAR,s.position.z/LIGHT_YEAR];
 const point=new Map(systems.map(s=>[s.id,coords(s)]));const grid=new Map<string,System[]>();
 for(const s of systems){if(restriction(s)||s.security>=.45)continue;const key=coords(s).map(v=>Math.floor(v/range)).join(',');const bucket=grid.get(key)||[];bucket.push(s);grid.set(key,bucket);}
 const queue=[start],previous=new Map<number,System|null>([[start.id,null]]);let head=0;
 while(head<queue.length){const current=queue[head++],p=point.get(current.id)!,cell=p.map(v=>Math.floor(v/range));
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(const next of grid.get([cell[0]+x,cell[1]+y,cell[2]+z].join(','))||[]){
 if(previous.has(next.id))continue;const q=point.get(next.id)!;if(Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])>range)continue;
 previous.set(next.id,current);if(next.id===end.id){const route:System[]=[next];let back:System|null=current;while(back){route.push(back);back=previous.get(back.id)!;}route.reverse();if(route.length>100)throw Error('Route umfasst mehr als 99 Sprünge. Bitte in Teilstrecken planen.');return route;}queue.push(next);
 }}throw Error('Keine durchgehende Sprungroute für dieses Schiff und diese Skills gefunden. Es werden keine Stargate-Strecken ergänzt.');
}
