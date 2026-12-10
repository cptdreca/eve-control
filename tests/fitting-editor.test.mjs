import test from 'node:test';
import assert from 'node:assert/strict';
import {loadBundledDataset,parseEft} from 'eve-fit-engine/node';
import {editorPayload,fitItem} from '../app/lib/fitting-editor.ts';
import {calculateFitting} from '../app/lib/fitting-calculate.ts';
const ds=await loadBundledDataset();
const type=name=>{for(const bucket of Object.values(ds.typesByBucket))for(const t of bucket.values())if(t.name===name)return t;throw Error(name);};
const base=()=>parseEft('[Rifter, Editor]\n200mm AutoCannon II, Republic Fleet EMP S\n200mm AutoCannon II, Republic Fleet EMP S',ds).fit;
test('add module, replace selected slot, and reject incompatible ammunition',()=>{
 let fit=base();fit=fitItem(fit,type('Small Armor Repairer II'),'modules',ds,null);assert.equal(fit.modules.length,3);
 fit=fitItem(fit,type('150mm Light AutoCannon II'),'modules',ds,{slot:'HI',position:0});assert.equal(fit.modules.length,3);assert.equal(fit.modules[0].typeID,type('150mm Light AutoCannon II').id);assert.equal(fit.modules[0].chargeTypeID,undefined);
 fit=fitItem(fit,type('Republic Fleet EMP S'),'charges',ds,{slot:'HI',position:0});assert.equal(fit.modules[0].chargeTypeID,type('Republic Fleet EMP S').id);
 assert.throws(()=>fitItem(fit,type('Antimatter Charge L'),'charges',ds,{slot:'HI',position:0}));assert.throws(()=>fitItem(fit,type('Republic Fleet EMP S'),'charges',ds,null));
});
test('removing a module renumbers state keys without losing offline state',()=>{
 const fit=base();fit.modules=fit.modules.slice(1);fit.modules[0].state='OFFLINE';const payload=editorPayload(fit,ds);assert.equal(payload.states['HI:0'],'OFFLINE');assert.equal(payload.states['HI:1'],undefined);
 const result=calculateFitting({...payload,level:5,damage:{name:'Omni',em:.25,thermal:.25,kinetic:.25,explosive:.25}},ds);assert.equal(result.stats.offense.weaponDps,0);
});
test('adding drones stacks inventory and preserves active counts across EFT roundtrip',()=>{
 let fit=base();fit=fitItem(fit,type('Warrior II'),'drones',ds,null,3);fit=fitItem(fit,type('Warrior II'),'drones',ds,null,2);assert.equal(fit.drones[0].countTotal,5);fit.drones[0].countActive=2;const payload=editorPayload(fit,ds);assert.equal(payload.drones[type('Warrior II').id],2);assert.equal(parseEft(payload.eft,ds).fit.drones[0].countTotal,5);
});
