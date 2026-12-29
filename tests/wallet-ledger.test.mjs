import test from 'node:test';
import assert from 'node:assert/strict';
import {readLedgerPage,mergeWalletRows,filterWalletRows,walletTotals} from '../app/lib/wallet-ledger.ts';
const row=(id,amount,date='2026-12-29T10:00:00Z')=>({id,date,amount,balance:500,title:'Kopfgeld',description:'Test',party:'Pilot'});
test('income/outgoing totals count journal movements once, retain cents and ignore non-financial rows',()=>{
 const rows=[row('1',.1),row('2',.2),row('3',-10.01),row('4',null),row('5',0)];
 assert.deepEqual(walletTotals(rows),{incoming:.3,outgoing:10.01,net:-9.71});
});
test('page overlap is deduplicated and long IDs retain chronological order',()=>{
 const r=mergeWalletRows([row('9',1),row('10',2)],[row('10',3),row('9223372036854775807',4)]);
 assert.deepEqual(r.map(x=>x.id),['9223372036854775807','10','9']);assert.equal(walletTotals(r).incoming,8);
});
test('filters use UTC calendar days and combine direction/search without mutating data',()=>{
 const rows=[row('1',20),row('2',-10,'2026-12-28T23:59:59Z'),row('3',2,'2026-12-22T23:00:00Z')];const now=Date.parse('2026-12-29T12:00:00Z');
 assert.equal(filterWalletRows(rows,{direction:'all',days:1,search:''},now).length,1);
 assert.deepEqual(filterWalletRows(rows,{direction:'out',days:7,search:'PILOT'},now).map(x=>x.id),['2']);
 assert.equal(filterWalletRows(rows,{direction:'all',days:0,search:'missing'},now).length,0);assert.equal(rows.length,3);
});
test('full ESI pages, paging metadata, exact 64-bit IDs, parties, balance and no token exposure',async()=>{
 const calls=[];const fetcher=async(url,o)=>{calls.push(String(url));assert.equal(o.headers.Authorization,'Bearer secret');if(String(url).includes('/universe/names/'))return Response.json([{id:88,name:'Other Pilot'}]);if(String(url).endsWith('/wallet/'))return Response.json(1234567890.12);
 return new Response('[{"id":9223372036854775807,"date":"2026-12-29T10:00:00Z","amount":25.05,"ref_type":"player_donation","first_party_id":88,"second_party_id":42},'+Array.from({length:25},(_,i)=>JSON.stringify({id:i+1,date:'2026-12-29T09:00:00Z',amount:-1,ref_type:'transaction_tax'})).join(',')+']',{headers:{'X-Pages':'3'}});};
 const d=await readLedgerPage('42','secret',2,fetcher);assert.equal(d.rows.length,26);assert.equal(d.nextPage,3);assert.equal(d.rows[0].id,'9223372036854775807');assert.equal(d.rows[0].party,'Other Pilot');assert.equal(d.balance,1234567890.12);assert.ok(calls.some(x=>x.endsWith('?page=2')));assert.ok(!JSON.stringify(d).includes('secret'));
});
test('last page stops, optional name resolution failure never hides movements',async()=>{
 const fetcher=async url=>String(url).endsWith('/wallet/')?Response.json(50):String(url).includes('/universe/names/')?new Response('',{status:500}):Response.json([{id:1,date:'2026-12-29T10:00:00Z',amount:-1,first_party_id:88}],{headers:{'X-Pages':'1'}});
 const d=await readLedgerPage('42','t',1,fetcher);assert.equal(d.nextPage,null);assert.equal(d.rows.length,1);assert.equal(d.rows[0].party,'ID 88');
});
test('invalid pages rejected before requesting ESI; permissions and limits remain explicit',async()=>{
 await assert.rejects(readLedgerPage('42','t',0,()=>{throw Error('must not fetch');}));
 await assert.rejects(readLedgerPage('42','t',1,async()=>new Response('',{status:403})),e=>e.reconnect===true);
 await assert.rejects(readLedgerPage('42','t',1,async()=>new Response('',{status:429})),/Abfragelimit/);
});
