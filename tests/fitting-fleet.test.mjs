import test from 'node:test';
import assert from 'node:assert/strict';
import {loadBundledDataset,parseEft,BOOSTER_SIDE_EFFECT_IDS} from 'eve-fit-engine/node';
import {calculateFitting} from '../app/lib/fitting-calculate.ts';
import {fitItem,editorPayload} from '../app/lib/fitting-editor.ts';
const ds=await loadBundledDataset();
const base=eft=>({eft,level:5,states:{},drones:{},damage:{name:'Omni',em:.25,thermal:.25,kinetic:.25,explosive:.25}});
const target=base('[Armageddon Navy Issue, Target]\nLarge Armor Repairer II');
const eos=base('[Eos, Booster]\nArmor Command Burst II, Armor Energizing Charge\nArmor Command Burst II, Rapid Repair Charge');
const boost=(input=eos)=>[{id:'eos',name:'Eos',input}];
test('Eos armor bursts affect recipient resists and repair cycles without consuming fitting resources',()=>{
 const a=calculateFitting(target,ds),b=calculateFitting({...target,fleetSources:boost()},ds);
 assert.ok(b.stats.defense.ehpTotalAgainstProfile>a.stats.defense.ehpTotalAgainstProfile);assert.ok(b.stats.tank.armorRepairPerSecondSustained>a.stats.tank.armorRepairPerSecondSustained);
 assert.equal(b.stats.fitting.cpuUsed,a.stats.fitting.cpuUsed);assert.equal(b.stats.fitting.powerUsed,a.stats.fitting.powerUsed);assert.equal(b.stats.fitting.slots.HI.used,a.stats.fitting.slots.HI.used);assert.equal(b.fit.modules.length,a.fit.modules.length);assert.equal(b.eft,a.eft);assert.equal(b.fleetBuffs.length,2);
 const buff=b.fleetBuffs.find(x=>x.buffId===13);assert.ok(buff);const expected=1-(1-a.stats.defense.armor.resistances.em)*(1+buff.value/100);assert.ok(Math.abs(expected-b.stats.defense.armor.resistances.em)<1e-8);
});
test('offline or uncharged sources do not boost; strongest duplicate wins',()=>{
 const a=calculateFitting(target,ds),b=calculateFitting({...target,fleetSources:boost({...eos,states:{'HI:0':'OFFLINE','HI:1':'OFFLINE'}})},ds);assert.equal(a.stats.defense.ehpTotalAgainstProfile,b.stats.defense.ehpTotalAgainstProfile);
 const c=calculateFitting({...target,fleetSources:boost(base('[Eos, Empty]\nArmor Command Burst II'))},ds);assert.equal(c.fleetBuffs.length,0);
 const one=calculateFitting({...target,fleetSources:boost()},ds),two=calculateFitting({...target,fleetSources:[...boost(),{id:'second',name:'Second Eos',input:eos}]},ds);assert.equal(two.stats.defense.ehpTotalAgainstProfile,one.stats.defense.ehpTotalAgainstProfile);
 const weak=boost({...eos,level:0});const both=calculateFitting({...target,fleetSources:[...weak,...boost()]},ds);assert.equal(both.stats.defense.ehpTotalAgainstProfile,one.stats.defense.ehpTotalAgainstProfile);
});
test('source skills and mindlinks change recipient boosts',()=>{
 const a=calculateFitting({...target,fleetSources:boost()},ds);const b=calculateFitting({...target,fleetSources:boost({...eos,level:0})},ds);assert.ok(a.stats.defense.ehpTotalAgainstProfile>b.stats.defense.ehpTotalAgainstProfile);
 const mindlink=[...ds.typesByBucket.implants.values()].find(t=>t.name==='Armored Command Mindlink');assert.ok(mindlink);
 const c=calculateFitting({...target,fleetSources:boost({...eos,eft:eos.eft+'\n\n'+mindlink.name+' x1'})},ds);assert.ok(c.stats.defense.ehpTotalAgainstProfile>a.stats.defense.ehpTotalAgainstProfile);
});
test('booster picker uses booster slots and side effects survive editor roundtrip',()=>{
 const type=[...ds.typesByBucket.implants.values()].find(t=>t.name==='Standard Exile Booster');assert.ok(type);
 let fit=parseEft(target.eft,ds).fit;fit=fitItem(fit,type,'implants',ds,null);assert.equal(fit.boosters.length,1);assert.equal(fit.implants.length,0);fit=fitItem(fit,type,'implants',ds,null);assert.equal(fit.boosters.length,1);
 const effects=type.effects.filter(e=>BOOSTER_SIDE_EFFECT_IDS.has(e.id)).map(e=>e.id);assert.ok(effects.length>0);fit.boosters[0].activeSideEffects=effects;
 const payload=editorPayload(fit,ds);assert.deepEqual(payload.boosterEffects[type.id],effects);const a=calculateFitting({...target,...payload},ds);assert.deepEqual(a.fit.boosters[0].activeSideEffects,effects);const plain=calculateFitting({...target,...payload,boosterEffects:{}},ds);assert.notDeepEqual(a.stats.defense,plain.stats.defense);
});
