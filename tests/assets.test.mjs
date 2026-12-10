import test from 'node:test';
import assert from 'node:assert/strict';
import {assetRoot,readAssets} from '../app/lib/assets.ts';
const asset=(id,location,type=34)=>({item_id:id,type_id:type,quantity:10,location_id:location,location_type:'item',location_flag:'Hangar',is_singleton:false});
test('resolves nested containers and handles cycles',()=>{
 const a=asset(1,2),b=asset(2,3),c=asset(3,60003760);const index=new Map([a,b,c].map(x=>[x.item_id,x]));assert.equal(assetRoot(a,index),60003760);index.set(3,asset(3,1));assert.equal(assetRoot(a,index),null);
});
test('reads every inventory page and resolves names without exposing credentials',async()=>{
 const saved=globalThis.fetch;const paths=[];globalThis.fetch=async(url,options)=>{const u=new URL(url);paths.push(u.pathname+u.search);assert.equal(options.headers.Authorization,'Bearer test-secret');if(u.pathname==='/universe/names/')return Response.json([{id:34,name:'Tritanium'},{id:60003760,name:'Jita'}]);return Response.json([asset(u.searchParams.get('page')==='1'?1:2,60003760)],{headers:{'x-pages':'2'}});};
 try{const data=await readAssets('42','test-secret');assert.equal(data.assets.length,2);assert.equal(data.assets[0].name,'Tritanium');assert.equal(data.locations['60003760'],'Jita');assert.ok(paths.some(p=>p.endsWith('page=2')));assert.ok(!JSON.stringify(data).includes('secret'));}finally{globalThis.fetch=saved;}
});
test('missing asset permission returns an explicit reconnect error',async()=>{const saved=globalThis.fetch;globalThis.fetch=async()=>new Response('',{status:403});try{await assert.rejects(readAssets('42','token'),e=>e.reconnect===true);}finally{globalThis.fetch=saved;}});
