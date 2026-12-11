// SPDX-License-Identifier: GPL-3.0-or-later
// Application math follows pyfa-org/Pyfa graphs/data/fitDamageStats/calc/application.py
// Copyright (C) 2010 Diego Duclos and Pyfa contributors (GPL-3.0-or-later).
import type {FittingDataset,WeaponContribution,DerivedStats} from 'eve-fit-engine';
import {calculateFitting,type FittingInput,type FittingResult} from './fitting-calculate.ts';
export type TankSimInput={attacker:FittingInput;target:FittingInput;count:number;seconds:number;range:number;speed:number|null;signature:number|null;transversal:number;mode:'volley'|'average'};
export type TankSample={time:number;shield:number;armor:number;hull:number;cap:number};
export type TankSimResult={samples:TankSample[];destroyedAt:number|null;capFailureAt:number|null;rawDps:number;appliedDps:number;application:number;initialVolley:number;warnings:string[];events:{time:number;message:string}[];attackerName:string;targetName:string;signature:number;speed:number;duration:number;remaining:{shield:number;armor:number;hull:number;cap:number}};
type Damage={em:number;thermal:number;kinetic:number;explosive:number};
const kinds=['em','thermal','kinetic','explosive'] as const;
const zero=():Damage=>({em:0,thermal:0,kinetic:0,explosive:0});
const sum=(d:Damage)=>kinds.reduce((s,k)=>s+d[k],0);
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function missileFactor(radius:number,velocity:number,drf:number,sig:number,speed:number){
 if(radius<=0)return 1;return clamp(Math.min(1,sig/radius,speed>0?Math.pow(Math.max(0,velocity*sig/(radius*speed)),Math.max(0,drf)):1),0,1);
}
export function recharge(current:number,capacity:number,rechargeSeconds:number,dt:number){
 if(capacity<=0||rechargeSeconds<=0)return current;const root=Math.sqrt(clamp(current/capacity,0,1));return capacity*Math.pow(1-(1-root)*Math.exp(-5*dt/rechargeSeconds),2);
}
export function absorbDamage(hp:{shield:number;armor:number;hull:number},stats:DerivedStats,damage:Damage){
 let fraction=1;
 for(const layer of ['shield','armor','hull'] as const){
  if(fraction<=0)break;if(hp[layer]<=0)continue;
  const applied=kinds.reduce((s,k)=>s+damage[k]*(1-stats.defense[layer].resistances[k]),0)*fraction;
  if(applied<=0)break;
  if(applied<=hp[layer]){hp[layer]-=applied;break;}
  fraction*=1-hp[layer]/applied;hp[layer]=0;
 }
}
export function applicationFactor(w:WeaponContribution,attacker:FittingResult,target:DerivedStats,ds:FittingDataset,config:Pick<TankSimInput,'range'|'speed'|'signature'|'transversal'>){
 const sig=config.signature??target.targeting.signatureRadius,speed=config.speed??target.navigation.maxVelocity;
 const type=ds.getType(w.typeID);const snapshot=attacker.stats.moduleSnapshots[w.sourceID];
 const vorton=!!type?.effects.some(e=>e.id===8037||e.id===6447);
 if(w.kind==='SMARTBOMB'&&!vorton)return config.range<=w.range.burstRange?1:0;
 if(w.kind==='DRONE')return config.range<=attacker.stats.drones.controlRange?1:0;
 if(config.range>attacker.stats.targeting.maxTargetingRange)return 0;
 if(vorton){
  if(config.range>(snapshot?.module[54]||w.range.optimal))return 0;
  return missileFactor(snapshot?.module[654]||0,snapshot?.module[653]||0,snapshot?.module[1353]??1,sig,speed);
 }
 if(w.kind==='MISSILE'){
  if(w.range.flightRange>0&&config.range>w.range.flightRange)return 0;
  return missileFactor(w.range.explosionRadius||snapshot?.charge?.[654]||0,w.range.explosionVelocity||snapshot?.charge?.[653]||0,w.range.drf||snapshot?.charge?.[1353]||1,sig,speed);
 }
 if(w.kind==='TURRET'){
  const angular=config.range>0?speed*config.transversal/config.range:0;
  const tracking=w.range.tracking;const tf=angular===0?0:tracking>0?angular*40000/(tracking*Math.max(1,sig)):Infinity;
  const rf=config.range<=w.range.optimal?0:w.range.falloff>0?(config.range-w.range.optimal)/w.range.falloff:Infinity;
  const chance=Math.pow(.5,tf*tf+rf*rf),wreck=Math.min(chance,.01);
  return wreck*3+(chance-wreck)*((.01+chance)/2+.49);
 }
 return 1;
}
export function simulateTank(config:TankSimInput,ds:FittingDataset):TankSimResult{
 for(const [label,value,min,max] of [['Angreiferzahl',config.count,1,50],['Dauer',config.seconds,1,1800],['Entfernung',config.range,0,1000000],['Transversal',config.transversal,0,1]] as const)if(!Number.isFinite(value)||value<min||value>max)throw Error(`${label}: ungültiger Wert.`);
 if(!Number.isInteger(config.count))throw Error('Angreiferzahl muss ganzzahlig sein.');
 if(config.speed!==null&&(!Number.isFinite(config.speed)||config.speed<0||config.speed>20000))throw Error('Ungültige Geschwindigkeit.');
 if(config.signature!==null&&(!Number.isFinite(config.signature)||config.signature<1||config.signature>100000))throw Error('Ungültige Signatur.');
 const attacker=calculateFitting(config.attacker,ds);let target=calculateFitting(config.target,ds);
 const weapons=attacker.stats.offense.breakdown.filter(w=>w.alpha>0&&w.cycleSeconds>0);
 if(!weapons.length)throw Error('Angreifer hat keine aktiven Waffen mit Munition oder aktiven Drohnen.');
 const rawPattern=zero();for(const w of weapons)for(const k of kinds)rawPattern[k]+=(w.damages[k]/Math.max(1e-12,w.damages.total))*(w.sustainedDps??w.dps);
 const total=sum(rawPattern);const damageProfile={name:'Angreiferschaden',...Object.fromEntries(kinds.map(k=>[k,total?rawPattern[k]/total:.25]))} as FittingInput['damage'];
 const targetInput={...config.target,damage:damageProfile,states:{...config.target.states}};
 target=calculateFitting(targetInput,ds);
 const initial=target.stats;
 const warnings=[...attacker.warnings.map(w=>`Angreifer: ${w}`),...target.warnings.map(w=>`Ziel: ${w}`)];
 if(!attacker.stats.capacitor.stable)warnings.push('Angreifer-Cap ist nicht stabil. Im Modell feuern die Angreifer dennoch dauerhaft mit unbegrenzter Nachladung.');
 if(attacker.fit.fighters.length)warnings.push('Fighter-Fähigkeiten werden nur als vereinfachter mittlerer Schaden dargestellt.');
 const states={...targetInput.states};
 type Activation={slot:string;position:number;name:string;next:number;repairAt:number|null;repairAmount:number;layer:'shield'|'armor'|'hull'|null;cost:number;cycle:number;injection:number;clip:number;loaded:number;reload:number;disabled:boolean;id:string;typeID:number};
 const modules:Activation[]=target.fit.modules.flatMap(m=>{
  if(!['ACTIVE','OVERLOAD'].includes(m.state))return [];
  const type=ds.getType(m.typeID)!;const snap=target.stats.moduleSnapshots[m.id];if(!snap)return [];
  const a=snap.module;
  const activeEffects=type.effects.map(e=>ds.effects.get(e.id)).filter(e=>e&&[1,2].includes(e.effectCategoryID??-1));
  const duration=activeEffects.map(e=>e?.durationAttributeID?a[e.durationAttributeID]:0).find(v=>v>0)||a[51]||a[73]||0;
  if(duration<=0)return [];
  const ids=new Set(type.effects.map(e=>e.id));
  const layer=ids.has(4)||ids.has(4936)?'shield':ids.has(27)||ids.has(5275)?'armor':ids.has(26)?'hull':null;
  const repairAmount=layer?a[layer==='shield'?68:layer==='armor'?84:83]||0:0;
  const charged=!!m.chargeTypeID,volume=snap.charge?.[161]||ds.getType(m.chargeTypeID||0)?.volume||0;
  const clip=charged&&volume>0&&a[38]>0?Math.max(1,Math.floor(a[38]/volume)):0;
  const reload=(a[1795]||0)/1000;
  const injection=ids.has(48)?snap.charge?.[67]||0:0;
  // Fueled ancillary shield boosters consume loaded charges instead of capacitor.
  const cost=ids.has(4936)&&charged?0:Math.max(0,a[6]||0);
  return [{slot:m.slotType,position:m.position,name:type.name||String(m.typeID),next:0,repairAt:null,repairAmount,layer,cost,cycle:duration/1000,injection,clip,loaded:clip,reload,disabled:false,id:m.id,typeID:m.typeID}];
 });
 const shots=weapons.map(w=>({w,next:0,loaded:w.chargesPerLoad||0}));
 const hp={shield:initial.defense.shield.hp,armor:initial.defense.armor.hp,hull:initial.defense.hull.hp};let cap=initial.capacitor.capacity;
 const samples:TankSample[]=[],events:TankSimResult['events']=[];let destroyedAt:number|null=null,capFailureAt:number|null=null;
 const rawDps=total*config.count;
 function damageFor(w:WeaponContribution,amount:number){const factor=applicationFactor(w,attacker,target.stats,ds,config);const d=zero();for(const k of kinds)d[k]=amount*config.count*factor*w.damages[k]/Math.max(1e-12,w.damages.total);return d;}
 const appliedDps=weapons.reduce((s,w)=>s+sum(damageFor(w,w.sustainedDps??w.dps)),0);
 const initialVolley=weapons.reduce((s,w)=>s+sum(damageFor(w,w.alpha)),0);
 function sample(t:number){samples.push({time:t,shield:100*hp.shield/Math.max(1,initial.defense.shield.hp),armor:100*hp.armor/Math.max(1,initial.defense.armor.hp),hull:100*hp.hull/Math.max(1,initial.defense.hull.hp),cap:100*cap/Math.max(1,initial.capacitor.capacity)});}
 function changed(t:number){target=calculateFitting({...targetInput,states},ds);
  for(const activation of modules){if(activation.disabled)continue;const mod=target.fit.modules.find(m=>m.slotType===activation.slot&&m.position===activation.position);if(!mod)continue;const snap=target.stats.moduleSnapshots[mod.id]?.module;if(!snap)continue;
   const type=ds.getType(activation.typeID);const duration=type?.effects.map(e=>ds.effects.get(e.id)).filter(e=>e&&[1,2].includes(e.effectCategoryID??-1)).map(e=>e?.durationAttributeID?snap[e.durationAttributeID]:0).find(v=>v>0)||snap[51]||snap[73];if(duration)activation.cycle=duration/1000;
   if(activation.layer)activation.repairAmount=snap[activation.layer==='shield'?68:activation.layer==='armor'?84:83]||0;
  }
  cap=Math.min(cap,target.stats.capacitor.capacity);for(const l of ['shield','armor','hull'] as const)hp[l]=Math.min(hp[l],target.stats.defense[l].hp);if(events.length<80)events.push({time:t,message:'Cap-Mangel: aktive Module und Zielwerte neu berechnet.'});}
 const dt=.1,steps=Math.ceil(config.seconds/dt),sampleEvery=Math.max(1,Math.ceil(steps/600));sample(0);
 for(let tick=0;tick<=steps;tick++){
  const t=Math.min(config.seconds,tick*dt);const step=tick===0?0:Math.min(dt,config.seconds-(tick-1)*dt);
  if(step>0){cap=recharge(cap,target.stats.capacitor.capacity,target.stats.capacitor.rechargeMs/1000,step);const peak=target.stats.tank.passiveShieldRegenPeak;const capacity=target.stats.defense.shield.hp;if(peak>0)hp.shield=recharge(hp.shield,capacity,2.5*capacity/peak,step);}
  for(const m of modules){
   if(m.repairAt!==null&&t+1e-8>=m.repairAt){if(m.layer)hp[m.layer]=Math.min(target.stats.defense[m.layer].hp,hp[m.layer]+m.repairAmount);m.repairAt=null;}
   if(m.disabled||t+1e-8<m.next)continue;
   if(cap+1e-8<m.cost){m.disabled=true;states[`${m.slot}:${m.position}`]='ONLINE';capFailureAt??=t;if(events.length<80)events.push({time:t,message:`${m.name} deaktiviert: zu wenig Capacitor.`});changed(t);continue;}
   cap=Math.min(target.stats.capacitor.capacity,cap-m.cost+m.injection);
   if(m.layer){if(m.layer==='shield')hp.shield=Math.min(target.stats.defense.shield.hp,hp.shield+m.repairAmount);else m.repairAt=m.next+m.cycle;}
   m.next+=m.cycle;if(m.clip>0){m.loaded--;if(m.loaded<=0){m.next+=m.reload;m.loaded=m.clip;}}
  }
  if(config.mode==='average'){
   if(step>0)for(const w of weapons)absorbDamage(hp,target.stats,damageFor(w,(w.sustainedDps??w.dps)*step));
  }else for(const shot of shots){if(t+1e-8<shot.next)continue;absorbDamage(hp,target.stats,damageFor(shot.w,shot.w.alpha));shot.next+=shot.w.cycleSeconds;if(shot.w.chargesPerLoad){shot.loaded--;if(shot.loaded<=0){shot.next+=shot.w.reloadSeconds||0;shot.loaded=shot.w.chargesPerLoad;}}}
  if(hp.hull<=1e-9){destroyedAt=t;sample(t);break;}
  if(tick%sampleEvery===0||tick===steps)sample(t);
 }
 return {samples,destroyedAt,capFailureAt,rawDps,appliedDps,application:rawDps?appliedDps/rawDps:0,initialVolley,warnings,events,attackerName:attacker.names[attacker.fit.shipTypeID],targetName:target.names[target.fit.shipTypeID],signature:config.signature??initial.targeting.signatureRadius,speed:config.speed??initial.navigation.maxVelocity,duration:destroyedAt??config.seconds,remaining:{...hp,cap}};
}
