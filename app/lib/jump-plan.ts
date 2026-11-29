export const LIGHT_YEAR=9460730472580800;
export type Ship={id:number;name:string;range:number;consumption:number;jfBonus:number;fuelVolume:number;fuelBay:number;groupId:number};
export type System={id:number;name:string;security:number;region:number;position:{x:number;y:number;z:number}};
export function restriction(s:System){if(s.id>=31000000||s.id<30000000)return 'Kein reguläres K-Space-System';if([10000004,10000017,10000019,10000070].includes(s.region))return 'Region nicht per regulärem Sprungantrieb erreichbar';return '';}
export function calculate(ship:Ship,systems:System[],jdc:number,jfc:number,jf:number){
 for(const v of [jdc,jfc,jf])if(!Number.isInteger(v)||v<0||v>5)throw Error('Skills müssen zwischen 0 und 5 liegen.');
 if(systems.length<2||systems.length>100)throw Error('Bitte 2 bis 100 Systeme eingeben.');
 const range=ship.range*(1+.2*jdc),rate=ship.consumption*(1-.1*jfc)*(1+ship.jfBonus/100*jf);
 const legs=systems.slice(1).map((to,i)=>{const from=systems[i];const distance=Math.hypot(to.position.x-from.position.x,to.position.y-from.position.y,to.position.z-from.position.z)/LIGHT_YEAR;
 const problems=[restriction(from),restriction(to)];if(from.id===to.id)problems.push('Start und Ziel sind identisch');if(to.security>=.45)problems.push('Kein Cyno-Zielsprung in Highsec');if(from.security>=.45&&![902,898].includes(ship.groupId))problems.push('Dieser Schiffstyp ist nicht für Highsec ausgelegt');if(distance>range+1e-9)problems.push('Außerhalb der Sprungreichweite');
 const fuel=Math.ceil(distance*rate),volume=fuel*ship.fuelVolume;if(volume>ship.fuelBay)problems.push('Treibstoff für diesen Sprung überschreitet den Fuel Bay');
 return {from:from.name,to:to.name,distance,fuel,volume,problems:[...new Set(problems.filter(Boolean))]};});
 return {systems,range,legs,valid:legs.every(l=>!l.problems.length),distance:legs.reduce((a,l)=>a+l.distance,0),fuel:legs.reduce((a,l)=>a+l.fuel,0),volume:legs.reduce((a,l)=>a+l.volume,0),refuel:legs.reduce((a,l)=>a+l.volume,0)>ship.fuelBay};
}
