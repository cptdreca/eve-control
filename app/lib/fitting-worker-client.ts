// SPDX-License-Identifier: GPL-3.0-or-later
import workerUrl from './fitting.worker.ts?worker&url';
import type {FittingInput,FittingResult} from './fitting-calculate';
let worker:Worker|null=null,sequence=0;
const pending=new Map<number,{resolve:(r:FittingResult)=>void;reject:(e:Error)=>void}>();
export function runFittingCalculation(input:FittingInput){
 if(!worker){worker=new Worker(workerUrl.replace('/_next/static/','/assets/_next/static/'),{type:'module'});worker.onmessage=e=>{const job=pending.get(e.data.id);if(!job)return;pending.delete(e.data.id);if(e.data.error)job.reject(Error(e.data.error));else job.resolve(e.data.result);};worker.onerror=()=>{worker?.terminate();worker=null;for(const job of pending.values())job.reject(Error('Berechnungs-Worker konnte nicht gestartet werden.'));pending.clear();};}
 const id=++sequence;
 const result=new Promise<FittingResult>((resolve,reject)=>pending.set(id,{resolve,reject}));
 worker.postMessage({id,input});
 return {result,cancel:()=>{const job=pending.get(id);pending.delete(id);job?.reject(Error('Berechnung abgebrochen.'));}};
}
