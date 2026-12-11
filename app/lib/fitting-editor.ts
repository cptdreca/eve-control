// SPDX-License-Identifier: GPL-3.0-or-later
import {formatEft,defaultStateForModule,typeFitsSlotType,moduleAcceptsChargeType,canFitModuleOnShip} from 'eve-fit-engine';
import type {Fit,FittingDataset,SdeType,TypeBucket,SlotType,ModuleState} from 'eve-fit-engine';
export const slotLabels:Record<SlotType,string>={HI:'High Slots',MED:'Mid Slots',LO:'Low Slots',RIG:'Rigs',SUBSYSTEM:'Subsysteme',SERVICE:'Services'};
export const slotOrder:SlotType[]=['HI','MED','LO','RIG','SUBSYSTEM','SERVICE'];
export type SlotTarget={slot:SlotType;position:number};
export function editorPayload(source:Fit,ds:FittingDataset){
 const fit=structuredClone(source);const states:Record<string,ModuleState>={};
 for(const slot of slotOrder)fit.modules.filter(m=>m.slotType===slot).sort((a,b)=>a.position-b.position).forEach((m,i)=>{m.position=i;states[`${slot}:${i}`]=m.state;});
 return {eft:formatEft(fit,ds),states,drones:Object.fromEntries(fit.drones.map(d=>[d.typeID,d.countActive])),boosterEffects:Object.fromEntries(fit.boosters.map(b=>[b.typeID,b.activeSideEffects]))};
}
export function fitItem(source:Fit,type:SdeType,bucket:TypeBucket,ds:FittingDataset,target:SlotTarget|null,count=1):Fit{
 const fit=structuredClone(source);const id=crypto.randomUUID();
 if(bucket==='charges'){
  const mod=target&&fit.modules.find(m=>m.slotType===target.slot&&m.position===target.position);
  if(!mod)throw Error('Zuerst einen belegten Waffen- oder Modulslot auswählen.');
  if(!moduleAcceptsChargeType(ds.getType(mod.typeID)!,type))throw Error('Diese Munition passt nicht zum ausgewählten Modul.');mod.chargeTypeID=type.id;return fit;
 }
 if(bucket==='drones'){
  const existing=fit.drones.find(d=>d.typeID===type.id);if(existing)existing.countTotal+=count;else fit.drones.push({id,typeID:type.id,countTotal:count,countActive:0});return fit;
 }
 if(bucket==='implants'){
  const boosterSlot=type.attributes.find(a=>a.id===1087)?.v;
  if(boosterSlot){fit.boosters=fit.boosters.filter(b=>b.slot!==boosterSlot);fit.boosters.push({id,typeID:type.id,slot:boosterSlot,activeSideEffects:[]});return fit;}
  const implantSlot=type.attributes.find(a=>a.id===331)?.v;
  if(!implantSlot)throw Error('Dieses Item ist kein Implantat. Booster können über EFT importiert werden.');
  fit.implants=fit.implants.filter(i=>i.slot!==implantSlot);fit.implants.push({id,typeID:type.id,slot:implantSlot});return fit;
 }
 if(bucket==='subsystems')throw Error('Subsysteme bitte über den EFT-Import ergänzen.');
 const slot=slotOrder.find(slot=>typeFitsSlotType(type,slot));if(!slot)throw Error('Dieses Item passt in keinen Modulslot.');
 const replace=target&&target.slot===slot?fit.modules.find(m=>m.slotType===slot&&m.position===target.position):undefined;
 const check=canFitModuleOnShip(type,ds.getType(fit.shipTypeID),slot,{fittedModules:fit.modules.filter(m=>m!==replace),dataset:ds});if(!check.ok)throw Error(check.reason||'Modul passt nicht auf dieses Schiff.');
 if(replace){replace.typeID=type.id;delete replace.chargeTypeID;replace.state=defaultStateForModule(type,ds.effects);}
 else fit.modules.push({id,slotType:slot,position:fit.modules.filter(m=>m.slotType===slot).length,typeID:type.id,state:defaultStateForModule(type,ds.effects)});
 return fit;
}
