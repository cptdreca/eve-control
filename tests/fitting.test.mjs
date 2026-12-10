import test from 'node:test';
import assert from 'node:assert/strict';
import {loadBundledDataset} from 'eve-fit-engine/node';
import {calculateFitting} from '../app/lib/fitting-calculate.ts';
const ds=await loadBundledDataset();
const input={eft:'[Rifter, Demo]\n200mm AutoCannon II, Republic Fleet EMP S\nSmall Armor Repairer II',states:{},drones:{},level:5,damage:{name:'Omni',em:.25,thermal:.25,kinetic:.25,explosive:.25}};
test('known Rifter values, cap simulation and ammunition loaded',()=>{
 const r=calculateFitting(input,ds);assert.equal(r.stats.offense.totalDps,44.8063);assert.equal(r.stats.capacitor.stable,false);assert.equal(r.stats.capacitor.secondsToEmpty,175.5);assert.equal(r.warnings.length,0);
});
test('offline weapon stops DPS and offline repairer changes capacitor and tank',()=>{
 const r=calculateFitting({...input,states:{'HI:0':'OFFLINE','LO:0':'OFFLINE'}},ds);assert.equal(r.stats.offense.totalDps,0);assert.equal(r.stats.tank.armorRepairPerSecond,0);assert.equal(r.stats.capacitor.stable,true);
});
test('skills and damage profiles affect derived stats; malformed imports are reported',()=>{
 const v=calculateFitting(input,ds),zero=calculateFitting({...input,level:0},ds);assert.ok(v.stats.offense.totalDps>zero.stats.offense.totalDps);assert.ok(zero.warnings.some(w=>w.includes('Skills')));
 const em=calculateFitting({...input,damage:{name:'EM',em:1,thermal:0,kinetic:0,explosive:0}},ds);assert.notEqual(em.stats.defense.ehpTotalAgainstProfile,v.stats.defense.ehpTotalAgainstProfile);
 assert.ok(calculateFitting({...input,eft:input.eft+'\nNot a real module'},ds).warnings.length>0);assert.throws(()=>calculateFitting({...input,eft:'invalid'},ds));
});
test('oversubscribed fitting is flagged; drones can be disabled',()=>{
 const over=calculateFitting({...input,eft:'[Rifter, Invalid]\n'+Array(5).fill('200mm AutoCannon II, Republic Fleet EMP S').join('\n')},ds);assert.ok(over.warnings.some(w=>w.includes('Hardpoints')||w.includes('Module')));
 const eft='[Vexor, Drones]\n\nHammerhead II x5';const a=calculateFitting({...input,eft,drones:{2185:5}},ds);assert.ok(a.stats.offense.droneDps>0);const b=calculateFitting({...input,eft,drones:{[a.fit.drones[0].typeID]:0}},ds);assert.equal(b.stats.offense.droneDps,0);
});
