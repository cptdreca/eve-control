// SPDX-License-Identifier: GPL-3.0-or-later
'use client';
import {runFittingCalculation} from './lib/fitting-worker-client';
import {FittingBrowser} from './FittingBrowser';
import {FittingSlots} from './FittingSlots';
import {loadFittingDataset} from './lib/fitting-dataset';
import {editorPayload,fitItem,type SlotTarget} from './lib/fitting-editor';
import {parseEft} from 'eve-fit-engine';
import type {Fit,FittingDataset,SdeType,TypeBucket} from 'eve-fit-engine';
import {useEffect,useRef,useState} from 'react';
import type {ModuleState,SkillProfile,DamageProfile} from 'eve-fit-engine';
import type {FittingInput,FittingResult,FittingBase,FleetSource} from './lib/fitting-calculate';
import meta from './lib/fitting-version.json';
const demo='[Rifter, Beispiel]\n\nGyrostabilizer II\nSmall Armor Repairer II\n\n1MN Afterburner II\n\n200mm AutoCannon II, Republic Fleet EMP S\n200mm AutoCannon II, Republic Fleet EMP S\n200mm AutoCannon II, Republic Fleet EMP S';
const profiles:DamageProfile[]=[{name:'Omni',em:.25,thermal:.25,kinetic:.25,explosive:.25},{name:'Serpentis (50% Therm / 50% Kin)',em:0,thermal:.5,kinetic:.5,explosive:0},{name:'EM',em:1,thermal:0,kinetic:0,explosive:0},{name:'Thermal',em:0,thermal:1,kinetic:0,explosive:0},{name:'Kinetic',em:0,thermal:0,kinetic:1,explosive:0},{name:'Explosive',em:0,thermal:0,kinetic:0,explosive:1}];
const n=(x:number,digits=1)=>Number.isFinite(x)?x.toLocaleString('de-DE',{maximumFractionDigits:digits}):'—';
type Payload={eft:string;states:Record<string,ModuleState>;drones:Record<string,number>;boosterEffects?:Record<string,number[]>};
export type FittingSnapshot={input:FittingBase;result:FittingResult};
type Saved={id:string;name:string;payload:Payload};
export function FittingTool({characterId,name,fleetSources=[],onSnapshot,initialPayload}:{characterId:string;name:string;fleetSources?:FleetSource[];onSnapshot?:(snapshot:FittingSnapshot|null)=>void;initialPayload?:FittingBase}){
 const[eft,setEft]=useState(initialPayload?.eft||demo),[states,setStates]=useState<Payload['states']>(initialPayload?.states||{}),[drones,setDrones]=useState<Payload['drones']>(initialPayload?.drones||{}),[mode,setMode]=useState(initialPayload?.skillProfile?'character':String(initialPayload?.level??5)),[damage,setDamage]=useState(0),[result,setResult]=useState<FittingResult|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[library,setLibrary]=useState<Saved[]>([]),[savedId,setSavedId]=useState(''),[fitName,setFitName]=useState(''),[libraryBusy,setLibraryBusy]=useState(false);
 const[dataset,setDataset]=useState<FittingDataset|null>(null),[target,setTarget]=useState<SlotTarget|null>(null);
 const[boosterEffects,setBoosterEffects]=useState<Record<string,number[]>>(initialPayload?.boosterEffects||{});
 const snapshotCallback=useRef(onSnapshot);
 useEffect(()=>{snapshotCallback.current=onSnapshot;},[onSnapshot]);
 const fleetKey=JSON.stringify(fleetSources);
 useEffect(()=>{if(result)void calculate();},[fleetKey]);
 const worker=useRef<{cancel:()=>void}|null>(null),requestId=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{requestId.current++;worker.current?.cancel();if(timer.current)clearTimeout(timer.current);},[]);
 useEffect(()=>{if(initialPayload)void calculate();},[]);
 const endpoint=`/api/fit-library?characterId=${characterId}`;
 async function loadLibrary(){setLibraryBusy(true);try{const r=await fetch(endpoint,{cache:'no-store'});const d=await r.json() as {fits:Saved[];error:string};if(!r.ok)throw Error(d.error);setLibrary(d.fits);return true;}catch(e){setNotice(e instanceof Error?e.message:'Bibliothek nicht verfügbar.');return false;}finally{setLibraryBusy(false);}}
 function stop(){requestId.current++;worker.current?.cancel();worker.current=null;if(timer.current)clearTimeout(timer.current);setBusy(false);}
 async function calculate(text=eft,nextStates=states,nextDrones=drones,nextMode=mode,nextDamage=damage,nextBoosterEffects=boosterEffects){
  setError('');setNotice('');setBusy(true);const id=++requestId.current;
  try{
   if(!dataset){const loaded=await loadFittingDataset();if(id!==requestId.current)return;setDataset(loaded);}
   let skillProfile:SkillProfile|undefined;
   if(nextMode==='character'){const r=await fetch(`/api/fitting-skills?characterId=${characterId}`,{cache:'no-store'});const data=await r.json() as SkillProfile&{error:string};if(!r.ok)throw Error(data.error);skillProfile=data;}
   if(id!==requestId.current)return;
   if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>{stop();setError('Berechnung dauert zu lange. Bitte erneut versuchen.');},60000);
   const base:FittingBase={eft:text,states:nextStates,drones:nextDrones,skillProfile,level:nextMode==='0'?0:5,damage:profiles[nextDamage],boosterEffects:nextBoosterEffects};const input:FittingInput={...base,fleetSources};const job=runFittingCalculation(input);worker.current=job;
   const computed=await job.result;if(id!==requestId.current)return;if(timer.current)clearTimeout(timer.current);setBusy(false);setResult(computed);snapshotCallback.current?.({input:base,result:computed});
  }catch(e){if(id===requestId.current){if(timer.current)clearTimeout(timer.current);setBusy(false);setError(e instanceof Error?e.message:'Berechnung fehlgeschlagen.');setResult(null);snapshotCallback.current?.(null);}}
 }
 function edit(text:string){stop();setBoosterEffects({});snapshotCallback.current?.(null);setTarget(null);setEft(text);setStates({});setDrones({});setResult(null);setError('');setNotice('');}
 async function copy(){try{await navigator.clipboard.writeText(result?.eft||eft);setNotice('EFT-Fitting kopiert.');}catch{setNotice('Kopieren nicht möglich. Bitte den Fittingtext markieren und kopieren.');}}
 async function save(){setLibraryBusy(true);setNotice('');try{const id=savedId||crypto.randomUUID();const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,name:fitName.trim()||result?.fit.name||'Mein Fitting',payload:{eft,states,drones,boosterEffects}})});const d=await r.json() as {error:string};if(!r.ok)throw Error(d.error);setSavedId(id);if(await loadLibrary())setNotice('Fitting gespeichert.');}catch(e){setNotice(e instanceof Error?e.message:'Speichern fehlgeschlagen.');}finally{setLibraryBusy(false);}}
 async function remove(){if(!savedId||!confirm('Dieses gespeicherte Fitting löschen?'))return;setLibraryBusy(true);try{const r=await fetch(endpoint,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:savedId})});if(!r.ok)throw Error('Löschen fehlgeschlagen.');setSavedId('');await loadLibrary();setNotice('Fitting gelöscht.');}catch(e){setNotice(e instanceof Error?e.message:'Löschen fehlgeschlagen.');}finally{setLibraryBusy(false);}}
 function applyFit(fit:Fit){
  if(!dataset)return;const payload=editorPayload(fit,dataset);setEft(payload.eft);setStates(payload.states);setDrones(payload.drones);setBoosterEffects(payload.boosterEffects);void calculate(payload.eft,payload.states,payload.drones,mode,damage,payload.boosterEffects);
 }
 function pickItem(type:SdeType,bucket:TypeBucket,count:number){
  if(!dataset)return;
  try{
   if(bucket==='ships'){
    if(result&&result.fit.modules.length&&!confirm('Neues Schiff öffnen? Nicht gespeicherte Änderungen am aktuellen Fitting werden ersetzt.'))return;
    const parsed=parseEft(`[${type.name}, Neues Fitting]`,dataset);setSavedId('');setFitName('');setTarget(null);applyFit(parsed.fit);return;
   }
   if(!result)throw Error('Zuerst ein Schiff auswählen oder ein Fitting berechnen.');
   applyFit(fitItem(result.fit,type,bucket,dataset,target,count));
  }catch(e){setError(e instanceof Error?e.message:'Item konnte nicht hinzugefügt werden.');}
 }
 const stats=result?.stats;
 return <section className="tool-panel fitting-tool pyfa-workspace">
 <header className="pyfa-toolbar"><div><small>EVE CONTROL</small><h2>Fitting Workspace</h2></div><div className="tool-actions"><button onClick={()=>void calculate()} disabled={busy}>{busy?'Berechnet…':'Neu berechnen'}</button>{busy&&<button onClick={stop}>Abbrechen</button>}<button onClick={copy}>EFT kopieren</button>{characterId&&<button onClick={save} disabled={busy||libraryBusy}>Fitting speichern</button>}<a href={characterId?`/fitting?characterId=${encodeURIComponent(characterId)}`:'/fitting'} target="_blank" rel="noreferrer">Große Ansicht</a></div></header>
 <div className="tool-fields"><label>Skillprofil<select value={mode} disabled={busy} onChange={e=>{setMode(e.target.value);void calculate(eft,states,drones,e.target.value,damage);}}><option value="5">Alle Skills V</option><option value="0">Alle Skills 0</option>{characterId&&<option value="character">{name} · aktive EVE-Skills</option>}</select></label><label>Eingehendes Schadensprofil<select value={damage} disabled={busy} onChange={e=>{setDamage(Number(e.target.value));void calculate(eft,states,drones,mode,Number(e.target.value));}}>{profiles.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}</select></label></div>

 {error&&<p role="alert" className="tool-error">{error} {mode==='character'&&<a href="/auth/eve?features=inventory">Skill-Leseberechtigung freigeben</a>}</p>}
 {notice&&<p className="pyfa-notice" role="status">{notice}</p>}
 <div className="pyfa-columns">
 <aside className="pyfa-sidebar" aria-label="Fittings und Item-Browser">
 {characterId&&<><h3>Fitting-Bibliothek · {name}</h3><p>Bis zu 100 Fittings pro Charakter, auch auf anderen Geräten verfügbar. „EFT kopieren“ überträgt keinen Modulzustand; gespeicherte Fittings behalten deine Zustände und Drohnenauswahl.</p><div className="tool-actions"><button onClick={loadLibrary} disabled={libraryBusy}>Bibliothek laden</button><select aria-label="Gespeichertes Fitting" value={savedId} disabled={libraryBusy||busy} onChange={e=>{const saved=library.find(f=>f.id===e.target.value);setSavedId(e.target.value);if(saved){stop();setEft(saved.payload.eft);setStates(saved.payload.states||{});setDrones(saved.payload.drones||{});setBoosterEffects(saved.payload.boosterEffects||{});setFitName(saved.name);void calculate(saved.payload.eft,saved.payload.states||{},saved.payload.drones||{},mode,damage,saved.payload.boosterEffects||{});}}}><option value="">Neues Fitting</option>{library.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></div><label>Name zum Speichern<input value={fitName} maxLength={150} onChange={e=>setFitName(e.target.value)} placeholder="Mein Fitting"/></label><div className="tool-actions"><button disabled={libraryBusy||busy||!eft.trim()} onClick={save}>Fitting speichern</button><button disabled={libraryBusy||!savedId} onClick={remove}>Gespeichertes Fitting löschen</button></div></>}
 {!characterId&&<section className="pyfa-library-intro"><h3>Deine Fittings</h3><p>Für die gespeicherte Bibliothek das Tool in der <a href="/">Charakterübersicht</a> öffnen.</p></section>}
 <FittingBrowser dataset={dataset} fit={result?.fit} target={target} busy={busy} onStart={()=>void calculate()} onPick={pickItem}/>
 </aside>
 <div className="pyfa-center" aria-label="Schiff und Module">
 {result?<FittingSlots result={result} dataset={dataset} target={target} busy={busy} onTarget={setTarget} onChange={applyFit}/>:<div className="pyfa-welcome"><span>◇</span><h3>Dein nächstes Schiff</h3><p>Workspace starten und links ein Schiff wählen. Danach Module hinzufügen oder ein vorhandenes EFT-Fitting importieren.</p><button disabled={busy} onClick={()=>void calculate()}>{busy?'Workspace wird geladen…':'Workspace starten'}</button></div>}
 <details className="pyfa-import"><summary>EFT importieren / Text bearbeiten</summary>
 <label>Fitting (EFT)<textarea value={eft} maxLength={50000} rows={10} spellCheck={false} onChange={e=>edit(e.target.value)}/></label>
 <div className="tool-actions"><button onClick={()=>void calculate()} disabled={busy||!eft.trim()}>{busy?'Datensatz laden / berechnen…':'Fitting berechnen'}</button>{busy&&<button onClick={stop}>Abbrechen</button>}<button onClick={copy}>EFT kopieren</button><label className="tool-file">EFT-Datei importieren<input type="file" accept=".txt,.cfg,.eft,text/plain" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>50000){setError('Datei ist zu groß (maximal 50 KB).');return;}edit(await file.text());setSavedId('');e.target.value='';}}/></label></div>

 </details>
 </div>
 <aside className="pyfa-statistics" aria-label="Fitting-Statistiken" aria-busy={busy}><h3>Schiffswerte {busy&&<small>· werden aktualisiert</small>}</h3>
 {result&&stats?<>{result.warnings.length>0&&<div role="alert" className="tool-error"><strong>Fitting prüfen</strong><ul>{result.warnings.map((w,i)=><li key={i}>{w}</li>)}</ul></div>}
 {result.fleetBuffs.length>0&&<div className="fleet-applied"><strong>Flottenboosts aktiv</strong><p>EHP ohne externe Boosts: {n(result.baselineStats.defense.ehpTotalAgainstProfile,0)} · mit Boosts: {n(stats.defense.ehpTotalAgainstProfile,0)}</p><ul>{result.fleetBuffs.map(b=><li key={b.buffId}>{b.source}: {b.charge} · {n(b.value)}{b.percent?' %':''} · Reichweite {n(b.range/1000)} km</li>)}</ul></div>}<div className="fit-stats"><div><span>Gesamt-DPS</span><strong>{n(stats.offense.totalDps)}</strong><small>Waffen {n(stats.offense.weaponDps)} · Drohnen {n(stats.offense.droneDps)} · Fighter {n(stats.offense.fighterDps)}</small><small>Mit Nachladen: {n(stats.offense.totalSustainedDps)} DPS · Alpha {n(stats.offense.alphaStrike)}</small></div><div><span>Effektive HP · {profiles[damage].name}</span><strong>{n(stats.defense.ehpTotalAgainstProfile,0)}</strong><small>Shield {n(stats.defense.shield.hp,0)} · Armor {n(stats.defense.armor.hp,0)} · Hull {n(stats.defense.hull.hp,0)} HP</small></div><div><span>Capacitor</span><strong>{stats.capacitor.stable?`Stabil bei ${n(stats.capacitor.stablePercent*100)} %`:`Leer nach ${n((stats.capacitor.secondsToEmpty||0)/60)} min`}</strong><small>{n(stats.capacitor.capacity)} GJ · Verbrauch {n(stats.capacitor.usagePerSecond)} GJ/s · Peak-Recharge {n(stats.capacitor.peakRechargeRate)} GJ/s</small></div><div><span>Reparatur · HP/s</span><strong>{n(stats.tank.armorRepairPerSecondSustained)} Armor</strong><small>{n(stats.tank.shieldRepairPerSecondSustained)} Shield aktiv · {n(stats.tank.passiveShieldRegenPeak)} Shield passiv (Peak) · {n(stats.tank.hullRepairPerSecondSustained)} Hull</small></div><div><span>CPU / Powergrid</span><strong>{n(stats.fitting.cpuUsed)} / {n(stats.fitting.cpuMax)} tf</strong><progress aria-label="CPU-Auslastung" max={Math.max(1,stats.fitting.cpuMax)} value={stats.fitting.cpuUsed} className={stats.fitting.cpuUsed>stats.fitting.cpuMax?'over-budget':''}/><progress aria-label="Powergrid-Auslastung" max={Math.max(1,stats.fitting.powerMax)} value={stats.fitting.powerUsed} className={stats.fitting.powerUsed>stats.fitting.powerMax?'over-budget':''}/><small>{n(stats.fitting.powerUsed)} / {n(stats.fitting.powerMax)} MW · Kalibrierung {n(stats.fitting.calibrationUsed,0)} / {n(stats.fitting.calibrationMax,0)}</small></div><div><span>Navigation</span><strong>{n(stats.navigation.maxVelocity)} m/s</strong><small>Align {n(stats.navigation.alignTimeSeconds)} s · Warp {n(stats.navigation.warpSpeed)} AU/s · Zielreichweite {n(stats.targeting.maxTargetingRange/1000)} km</small></div></div>
 <h3>Resistenzen</h3><div className="tool-table-wrap"><table><thead><tr><th>Schicht</th><th>EM</th><th>Thermal</th><th>Kinetic</th><th>Explosive</th></tr></thead><tbody>{(['shield','armor','hull'] as const).map(layer=><tr key={layer}><th>{layer}</th>{(['em','thermal','kinetic','explosive'] as const).map(kind=><td key={kind}>{n(stats.defense[layer].resistances[kind]*100)} %</td>)}</tr>)}</tbody></table></div>

 </>:<p>Die Werte erscheinen nach der Berechnung.</p>}
 </aside></div>
 <p className="tool-footnote">Engine eve-fit-engine {meta.engine} · SDE vom {meta.builtAt.slice(0,10)}. Command-Burst-Flottenboosts aus markierten Tabs werden innerhalb ihrer Reichweite angenommen. Separate Tank-Simulation oben für feste Szenarien; keine Wurmloch- oder Remote-Reparatureffekte; keine Garantie identischer Ergebnisse mit jeder Pyfa-Version. DPS bezeichnet theoretischen Schaden, keine Zielanwendung.</p><p className="tool-footnote"><a href="https://github.com/capsuleers-app/capsuleers.fitting-engine">Engine-Quellcode (GPL-3.0-or-later)</a> · <a href="/licenses/eve-fit-engine-LICENSE.txt">Lizenz</a> · <a href="/licenses/eve-fit-engine-NOTICE.txt">Urheberhinweise / Pyfa</a> · <a href="/licenses/EVE-SDE-LICENSE.md">EVE-Datenlizenz</a> · <a href="https://github.com/cptdreca/eve-control">EVE-Control-Quellcode</a></p>

 </section>;
}
