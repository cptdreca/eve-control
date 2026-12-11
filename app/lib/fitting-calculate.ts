// SPDX-License-Identifier: GPL-3.0-or-later
import {applyFleetBuffs,readFleetBuffs,type FleetBuff} from './fitting-fleet.ts';
import {computeFit,parseEft,formatEft,defaultStateForModule,canFitModuleOnShip,moduleAcceptsChargeType,checkSkills} from 'eve-fit-engine';
import type {FittingDataset,ModuleState,SkillProfile,DamageProfile,DerivedStats,Fit} from 'eve-fit-engine';
export type FittingBase={eft:string;states:Record<string,ModuleState>;drones:Record<string,number>;skillProfile?:SkillProfile;level:0|5;damage:DamageProfile;boosterEffects?:Record<string,number[]>};
export type FleetSource={id:string;name:string;input:FittingBase};
export type FittingInput=FittingBase&{fleetSources?:FleetSource[]};
export type FittingResult={fit:Fit;stats:DerivedStats;warnings:string[];names:Record<string,string>;eft:string;baselineStats:DerivedStats;fleetBuffs:FleetBuff[]};
export function calculateFitting(input:FittingInput,ds:FittingDataset):FittingResult{
 if(input.eft.length>50000)throw Error('Fitting ist zu lang (maximal 50.000 Zeichen).');
 const {fit,warnings}=parseEft(input.eft,ds);
 // EFT exports place implants/boosters in the final quantity section. The
 // engine parser currently classifies these as cargo, so restore character items.
 fit.cargo=fit.cargo.filter(item=>{const type=ds.getType(item.typeID);const implant=type?.attributes.find(a=>a.id===331)?.v;const booster=type?.attributes.find(a=>a.id===1087)?.v;
  if(implant){fit.implants.push({id:item.id,typeID:item.typeID,slot:implant});return false;}
  if(booster){fit.boosters.push({id:item.id,typeID:item.typeID,slot:booster,activeSideEffects:[]});return false;}return true;
 });
 const ship=ds.getType(fit.shipTypeID);if(!ship)throw Error('Schiff nicht erkannt. Bitte ein EFT-Fitting mit [Schiffsname, Fittingname] einfügen.');
 if(fit.modules.length>100||fit.drones.length>100)throw Error('Zu viele Module oder Drohnengruppen.');
 const messages=warnings.map(w=>`Zeile ${w.line}: ${w.text} – ${w.reason}`);
 const skills=input.skillProfile||{name:input.level===5?'All V':'All 0',source:'preset' as const,isDefault:true,skills:Object.fromEntries([...(ds.typesByBucket.skills?.keys()||[])].map(id=>[id,input.level]))};
 for(const mod of fit.modules){
  const type=ds.getType(mod.typeID);if(!type)continue;
  const state=input.states[`${mod.slotType}:${mod.position}`];
  mod.state=state||defaultStateForModule(type,ds.effects);
  const allowed=canFitModuleOnShip(type,ship,mod.slotType,{fittedModules:fit.modules.filter(m=>m.id!==mod.id),dataset:ds});if(!allowed.ok)messages.push(`${type.name}: ${allowed.reason}`);
  if(mod.chargeTypeID&&!moduleAcceptsChargeType(type,ds.getType(mod.chargeTypeID)!))messages.push(`${type.name}: Munition passt nicht zum Modul.`);
 }
 for(const drone of fit.drones){const count=input.drones[String(drone.typeID)];if(count!==undefined)drone.countActive=Math.max(0,Math.min(drone.countTotal,Math.floor(count)));}
 for(const booster of fit.boosters)booster.activeSideEffects=input.boosterEffects?.[booster.typeID]||[];
 const baselineStats=computeFit(fit,ds,{skillProfile:skills,damageProfile:input.damage}).derived;
 let stats=baselineStats;let fleetBuffs:FleetBuff[]=[];
 for(const source of (input.fleetSources||[]).slice(0,8)){
  try{const local=calculateFitting({...source.input,fleetSources:[]},ds);fleetBuffs.push(...readFleetBuffs(source.name,local.fit,local.baselineStats,ds));if(local.warnings.length)messages.push(`Boost-Geber ${source.name}: Fitting hat Warnungen.`);}catch{messages.push(`Boost-Geber ${source.name} konnte nicht berechnet werden.`);}
 }
 if(fleetBuffs.length){const boosted=applyFleetBuffs(fit,ds,skills,input.damage,fleetBuffs);stats=boosted.stats;fleetBuffs=boosted.buffs;}

 const f=stats.fitting;
 for(const [label,used,max] of [['CPU',f.cpuUsed,f.cpuMax],['Powergrid',f.powerUsed,f.powerMax],['Kalibrierung',f.calibrationUsed,f.calibrationMax],['Drohnenbandbreite',f.droneBandwidthUsed,f.droneBandwidthMax],['Drohnenbucht',f.droneBayUsed,f.droneBayMax]] as const)if(used>max+.01)messages.push(`${label} überschritten: ${used.toFixed(1)} / ${max.toFixed(1)}`);
 for(const [slot,n] of Object.entries(f.slots))if(n.used>n.max)messages.push(`${slot}: zu viele Module (${n.used}/${n.max}).`);
 for(const [kind,n] of Object.entries(f.hardpoints))if(n.used>n.max)messages.push(`${kind}: zu viele Waffen-Hardpoints (${n.used}/${n.max}).`);
 const skillCheck=checkSkills(fit,ds,skills);if(skillCheck.unmet.length>0)messages.push('Benötigte Skills fehlen im ausgewählten Skillprofil.');
 const names:Record<string,string>={};for(const item of [ship,...fit.modules.map(m=>ds.getType(m.typeID)),...fit.drones.map(d=>ds.getType(d.typeID))])if(item)names[item.id]=item.name||`Typ ${item.id}`;
 return {fit,stats,warnings:messages,names,eft:formatEft(fit,ds),baselineStats,fleetBuffs};
}
