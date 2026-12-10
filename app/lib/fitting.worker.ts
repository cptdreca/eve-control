// SPDX-License-Identifier: GPL-3.0-or-later
import {loadFittingDataset} from './fitting-dataset';
import {calculateFitting,type FittingInput} from './fitting-calculate';
self.onmessage=async(event:MessageEvent<{id:number;input:FittingInput}>)=>{
 try {const ds=await loadFittingDataset();self.postMessage({id:event.data.id,result:calculateFitting(event.data.input,ds)});}
 catch(error){self.postMessage({id:event.data.id,error:error instanceof Error?error.message:'Berechnung fehlgeschlagen.'});}
};
