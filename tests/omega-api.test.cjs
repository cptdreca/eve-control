const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const omega={};vm.runInNewContext(compile('app/lib/omega.ts'),{exports:omega,Date});
function setup(session={characters:[{characterId:'42'}]}){
 const rows=new Map(),exports={};let queries=0;
 vm.runInNewContext(compile('app/api/omega/route.ts'),{exports,require:name=>{
  if(name==='next/server')return {NextResponse:{json:(body,options)=>({body,...options})}};
  if(name.endsWith('/session'))return {readSession:async()=>({data:session})};
  if(name.endsWith('/omega'))return omega;
  if(name.endsWith('/goal-store'))return {goalDatabase:()=>({prepare:sql=>({bind:(...args)=>({first:async()=>{queries++;return rows.has(args[0])?{expires_on:rows.get(args[0])}:null},run:async()=>{queries++;if(sql.startsWith('DELETE'))rows.delete(args[0]);else rows.set(args[0],args[1]);}})})})};
  throw Error(name);
 }});
 const request=(body,origin='https://app.eve-control.de')=>({nextUrl:new URL('https://app.eve-control.de/api/omega'),headers:new Map([['origin',origin]]),json:async()=>body});
 return {put:(body,origin)=>exports.PUT(request(body,origin)),get:()=>exports.GET(request()),rows,queries:()=>queries};
}
test('login, membership, origin and date validation precede database writes',async()=>{
 const unauth=setup(null);assert.equal((await unauth.put({})).status,401);assert.equal(unauth.queries(),0);
 const t=setup();
 for(const [body,origin,status] of [[{characterId:'99',expiresOn:'2027-01-01'},undefined,403],[{characterId:'42',expiresOn:'2027-02-29'},undefined,400],[{characterId:'42'},undefined,400],[{characterId:'42',expiresOn:null},'https://other.example',403]])assert.equal((await t.put(body,origin)).status,status);
 assert.equal(t.queries(),0);
});
test('dates persist, update and delete; reads only return connected characters',async()=>{
 const t=setup();t.rows.set('99','2027-01-01');
 for(const date of ['2027-01-01','2027-02-01']){assert.equal((await t.put({characterId:'42',expiresOn:date})).status,200);const r=await t.get();assert.equal(r.body.dates['42'],date);assert.equal(r.body.dates['99'],undefined);assert.equal(r.headers['Cache-Control'],'private, no-store');}
 assert.equal((await t.put({characterId:'42',expiresOn:null})).status,200);assert.equal((await t.get()).body.dates['42'],null);
});
