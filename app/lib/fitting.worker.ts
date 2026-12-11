// SPDX-License-Identifier: GPL-3.0-or-later
import {simulateTank,type TankSimInput} from './tank-simulation';
import {loadFittingDataset} from './fitting-dataset';
import {calculateFitting,type FittingInput} from './fitting-calculate';
self.onmessage=async(event:MessageEvent<{id:number;input:FittingInput;kind?:string}>)=>{
 try {const ds=await loadFittingDataset();self.postMessage({id:event.data.id,result:event.data.kind==='tank'?simulateTank(event.data.input as unknown as TankSimInput,ds):calculateFitting(event.data.input,ds)});}
 catch(error){self.postMessage({id:event.data.id,error:error instanceof Error?error.message:'Berechnung fehlgeschlagen.'});}
};
