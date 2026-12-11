// SPDX-License-Identifier: GPL-3.0-or-later
import {computeFit} from 'eve-fit-engine';
import type {Fit,FittingDataset,SkillProfile,DamageProfile,SdeType,DerivedStats} from 'eve-fit-engine';
export const burstEffects=new Set([6732,6733,6734,6735,6736]);
const pairs=[[2468,2469],[2470,2471],[2472,2473],[2536,2537]];
export type FleetBuff={source:string;charge:string;buffId:number;value:number;range:number;percent:boolean};
export function readFleetBuffs(source:string,fit:Fit,stats:DerivedStats,ds:FittingDataset):FleetBuff[]{
 const buffs:FleetBuff[]=[];
 for(const mod of fit.modules){
  const type=ds.getType(mod.typeID);if(!type?.effects.some(e=>burstEffects.has(e.id))||!['ACTIVE','OVERLOAD'].includes(mod.state)||!mod.chargeTypeID)continue;
  const snapshot=stats.moduleSnapshots[mod.id];if(!snapshot)continue;
  for(const [id,value] of pairs){const buffId=snapshot.charge?.[id]||0;const strength=snapshot.module[value]||0;if(buffId&&strength)buffs.push({source,charge:ds.getType(mod.chargeTypeID)?.name||String(mod.chargeTypeID),buffId,value:strength,range:snapshot.module[54]||0,percent:ds.dbuffCollections.get(buffId)?.operationName==='PostPercent'});}
 }
 return buffs;
}
// Feed already computed source strengths through the engine's command-buff
// dispatcher. Transient zero-cost carriers avoid reapplying recipient skills or
// hull bonuses to the source burst. They never enter saved/exported fittings.
export function applyFleetBuffs(fit:Fit,ds:FittingDataset,skills:SkillProfile,damage:DamageProfile,buffs:FleetBuff[]){
 const strongest=new Map<number,FleetBuff>();for(const b of buffs)if(Math.abs(b.value)>Math.abs(strongest.get(b.buffId)?.value||0))strongest.set(b.buffId,b);
 const types=new Map<number,SdeType>();const enriched=structuredClone(fit);const keys:string[]=[];
 [...strongest.values()].forEach((buff,i)=>{
  const typeID=-900000-i*2,chargeID=typeID-1,id=`fleet:${i}`;keys.push(id);
  types.set(typeID,{id:typeID,name:'Fleet burst carrier',categoryID:7,groupID:-900000,attributes:[{id:2469,v:buff.value},{id:73,v:60000},{id:6,v:0},{id:50,v:0},{id:30,v:0}],effects:[{id:6732,def:1}]});
  types.set(chargeID,{id:chargeID,name:'Fleet buff',categoryID:8,groupID:-900001,attributes:[{id:2468,v:buff.buffId}],effects:[]});
  enriched.modules.push({id,typeID,chargeTypeID:chargeID,slotType:'HI',position:100+i,state:'ACTIVE'});
 });
 const overlay={...ds,getType:(id:number)=>types.get(id)||ds.getType(id)};
 const stats=computeFit(enriched,overlay,{skillProfile:skills,damageProfile:damage}).derived;
 for(const key of keys)delete stats.moduleSnapshots[key];
 return {stats,buffs:[...strongest.values()]};
}
