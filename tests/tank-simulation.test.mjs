import test from 'node:test';
import assert from 'node:assert/strict';
import {loadBundledDataset} from 'eve-fit-engine/node';
import {simulateTank,missileFactor,recharge,absorbDamage} from '../app/lib/tank-simulation.ts';
const ds=await loadBundledDataset();
const fit=eft=>({eft,states:{},drones:{},level:5,damage:{name:'Omni',em:.25,thermal:.25,kinetic:.25,explosive:.25}});
const config={attacker:fit('[Thunderchild, Attack]\nLarge Vorton Projector II, ElectroPunch Ultra L'),target:fit('[Jaguar, Target]\nSmall Shield Booster II\n1MN Afterburner II'),count:5,seconds:60,range:20000,speed:0,signature:null,transversal:1,mode:'volley'};
test('missile/Vorton formula uses min of sig and speed factors, not their product',()=>{assert.equal(missileFactor(250,100,.7,34,0),34/250);assert.equal(missileFactor(250,100,.7,34,1000),Math.min(1,34/250,Math.pow(100*34/(250*1000),.7)));assert.equal(missileFactor(250,100,.7,10000,0),1);});
test('five Thunderchilds scale single-target DPS and do not multiply chain targets',()=>{
 const one=simulateTank({...config,count:1},ds),five=simulateTank(config,ds);assert.ok(one.appliedDps>0);assert.ok(one.appliedDps<one.rawDps);assert.ok(Math.abs(five.appliedDps-5*one.appliedDps)<1e-8);assert.ok(Math.abs(five.rawDps-5*one.rawDps)<1e-8);assert.ok(five.initialVolley>five.appliedDps);
});
test('fast small target receives less Vorton damage; range and lock limits enforced',()=>{
 const still=simulateTank(config,ds),fast=simulateTank({...config,speed:2000},ds),small=simulateTank({...config,signature:10},ds),far=simulateTank({...config,range:50000},ds);assert.ok(fast.appliedDps<still.appliedDps);assert.ok(small.appliedDps<still.appliedDps);assert.equal(far.appliedDps,0);assert.equal(far.destroyedAt,null);
});
test('damage spills raw remainder through each layer using its own resistances',()=>{
 const hp={shield:10,armor:20,hull:30};const stats={defense:{shield:{resistances:{em:.5}},armor:{resistances:{em:.25}},hull:{resistances:{em:0}}}};for(const layer of Object.values(stats.defense))Object.assign(layer.resistances,{thermal:0,kinetic:0,explosive:0});absorbDamage(hp,stats,{em:40,thermal:0,kinetic:0,explosive:0});assert.equal(hp.shield,0);assert.equal(hp.armor,5);assert.equal(hp.hull,30);
});
test('synchronized alpha can kill at time zero; averaged damage is delayed',()=>{const c={...config,count:50,signature:400};assert.equal(simulateTank(c,ds).destroyedAt,0);assert.ok(simulateTank({...c,mode:'average'},ds).destroyedAt>0);});
test('cap failure shuts off local modules and samples remain bounded',()=>{
 const r=simulateTank({...config,range:100000,seconds:600},ds);assert.ok(r.capFailureAt!==null);assert.ok(r.events.some(e=>e.message.includes('deaktiviert')));assert.equal(r.destroyedAt,null);for(const s of r.samples)for(const key of ['shield','armor','hull','cap'])assert.ok(s[key]>=0&&s[key]<=100.00001);
});
test('recharge stays capped and recovers from empty; invalid settings/empty weapons rejected',()=>{assert.equal(recharge(100,100,100,1),100);assert.ok(recharge(0,100,100,1)>0);assert.throws(()=>simulateTank({...config,count:0},ds));assert.throws(()=>simulateTank({...config,attacker:fit('[Thunderchild, Empty]')},ds));});
