// SPDX-License-Identifier: GPL-3.0-or-later
import type {FittingDataset} from 'eve-fit-engine';
import meta from './fitting-version.json';
let pending:Promise<FittingDataset>|undefined;
export function loadFittingDataset(){
 if(!pending)pending=(async()=>{
  const r=await fetch(`/fitting-data/${meta.version}.json`);if(!r.ok)throw Error('Fitting-Datensatz konnte nicht geladen werden.');
  const raw=await r.json() as Record<string,unknown>;
  const map=(v:unknown)=>new Map(Object.entries(v as Record<string,unknown>).map(([key,value])=>[Number(key),value]));
  const ds={...raw} as unknown as FittingDataset;
  for(const key of ['attributes','units','effects','metaGroups','categories','groups','marketGroups','cloneGrades','dbuffCollections','dynamicAttributes'])Object.assign(ds,{[key]:map(raw[key])});
  ds.typesByBucket=Object.fromEntries(Object.entries(raw.typesByBucket as Record<string,unknown>).map(([k,v])=>[k,map(v)])) as FittingDataset['typesByBucket'];
  const all=new Map(Object.values(ds.typesByBucket).flatMap(bucket=>[...bucket!.entries()]));
  ds.getType=id=>all.get(id);ds.loadBucket=async bucket=>ds.typesByBucket[bucket]||new Map();return ds;
 })().catch(error=>{pending=undefined;throw error;});
 return pending;
}
