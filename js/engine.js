/* Leitstelle – Spiellogik: Spielstand, Zeit, Einsätze, Fahrzeuge, Personal, Routing */
const G = (() => {
 const SPEED = 10;               // 1 Sekunde echt = 10 Sekunden Spielzeit
 const MIN = 60000;              // eine Spielminute in Spiel-ms
 const VT = {}; VEHICLES.forEach(v => VT[v[0]] = {short:v[0],name:v[1],org:v[2],group:v[3],crewMin:v[4],crewMax:v[5],price:v[6],lvl:v[7],req:v[8],course:v[9],kenner:v[10],kmh:v[11]});
 const ROLE_OF = {}; for (const [k,[,types]] of Object.entries(ROLES)) for (const t of types) (ROLE_OF[t] = ROLE_OF[t] || []).push(k);
 const COURSE = {}; COURSES.forEach(c => COURSE[c[0]] = {name:c[0],org:c[1],min:c[2],cost:c[3],pre:c[4]});
 let MISSIONS = [];
 let S = null, slot = 1, listeners = [], last = 0, routeCache = {}, geoQueue = [], geoBusy = false, online = false;
 const rnd = (a,b) => a + Math.random()*(b-a), ri = (a,b) => Math.floor(rnd(a,b+1)), pick = a => a[Math.floor(Math.random()*a.length)];
 const uid = p => p + (S.nextId++).toString(36);
 const emit = (t,d) => listeners.forEach(f => f(t,d));
 const km = (a,b) => {const dLa=(b[1]-a[1])*Math.PI/180,dLo=(b[0]-a[0])*Math.PI/180,x=Math.sin(dLa/2)**2+Math.cos(a[1]*Math.PI/180)*Math.cos(b[1]*Math.PI/180)*Math.sin(dLo/2)**2;return 12742*Math.asin(Math.sqrt(x))};
 const offset = (ll,dkm,ang) => [ll[0]+dkm*Math.cos(ang)/(111.32*Math.cos(ll[1]*Math.PI/180)), ll[1]+dkm*Math.sin(ang)/110.57];
 const clockStr = t => {const m=Math.floor(t/MIN)+8*60;return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
 const day = t => Math.floor((t/MIN+8*60)/1440)+1;
 const xpNeed = l => 400*l + 150*l*l;

 /* ---------- Spielstand ---------- */
 function fresh(o){
  return {v:2,name:o.name||'Leitstelle',city:{name:o.city,ll:o.ll},mode:o.mode||'normal',cash:o.mode==='sandbox'?1e12:o.mode==='real'?3000000:5000000,xp:0,level:o.mode==='sandbox'?99:1,clock:0,nextId:1,
   stations:[],vehicles:[],people:[],missions:[],radio:[],hospitals:[],applicants:[],lastSpawn:0,lastCost:0,
   stats:{done:{fw:0,rd:0,pol:0},earned:0,spent:0,patients:0,prisoners:0},settings:{sound:true,speed:1,autoHosp:false,autoHire:true,buildings3d:true}};
 }
 function save(){ if(!S) return; try{ S.savedAt=Date.now(); localStorage.setItem('leitstelle_slot_'+slot, JSON.stringify(S)); }catch(e){} }
 function slots(){ const r=[]; for(let i=1;i<=3;i++){ try{ const d=JSON.parse(localStorage.getItem('leitstelle_slot_'+i)||'null'); r.push(d?{slot:i,name:d.name,city:d.city.name,level:d.level,cash:d.cash,savedAt:d.savedAt,day:day(d.clock)}:{slot:i}); }catch(e){ r.push({slot:i}); } } return r; }
 function load(i){ try{ const d=JSON.parse(localStorage.getItem('leitstelle_slot_'+i)); if(!d) return false; S=d; slot=i; migrate(); emit('loaded'); return true; }catch(e){ return false; } }
 function del(i){ try{ localStorage.removeItem('leitstelle_slot_'+i); }catch(e){} }
 function exportCode(){ return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
 function importCode(code,i){ const d=JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if(!d||!d.stations) throw new Error('Ungültiger Spielstand'); S=d; slot=i; migrate(); save(); emit('loaded'); }
 function migrate(){ S.settings=Object.assign({sound:true,speed:1,autoHosp:false,autoHire:true,buildings3d:true},S.settings||{}); S.radio=S.radio||[]; S.applicants=S.applicants||[]; }

 function newGame(o,i){
  slot=i; S=fresh(o);
  // öffentliche Krankenhäuser in der Stadt
  const H=[['Klinikum',['Innere Medizin','Chirurgie','Unfallchirurgie','Kardiologie','Neurologie','Intensivstation']],['Kreiskrankenhaus',['Innere Medizin','Chirurgie','Geburtshilfe','Kinderklinik','Psychiatrie']],['Universitätsklinikum',Object.keys(Object.fromEntries(STATION_TYPES.kh.ext))]];
  H.forEach(([n,dep],k)=>S.hospitals.push({id:uid('h'),name:n+' '+o.city,ll:offset(o.ll,k===2?6:rnd(1.5,3.5),rnd(0,6.28)),dep,own:false}));
  emit('loaded'); save();
 }
 async function loadMissions(){ try{ const r=await fetch('data/missions.json'); MISSIONS=await r.json(); }catch(e){ MISSIONS=[]; console.warn('Einsätze nicht geladen',e); } return MISSIONS.length; }

 /* ---------- Hilfen ---------- */
 const st = id => S.stations.find(s=>s.id===id);
 const veh = id => S.vehicles.find(v=>v.id===id);
 const person = id => S.people.find(p=>p.id===id);
 const mission = id => S.missions.find(m=>m.id===id);
 const stType = s => STATION_TYPES[s.type];
 function money(n,why){ if(S.mode==='sandbox'){ S.cash=1e12; if(n<0){ S.stats.spent-=n; return; } } S.cash+=n; if(n>0) S.stats.earned+=n; else S.stats.spent-=n; emit('cash',{n,why}); }
 function radio(who,org,f,txt,req){ const r={id:uid('r'),t:clockStr(S.clock),who,org,f,txt,req:req||null}; S.radio.push(r); if(S.radio.length>150) S.radio.splice(0,S.radio.length-150); emit('radio',r); return r; }
 function addXp(n){ if(S.mode==='sandbox') return; S.xp+=n; while(S.xp>=xpNeed(S.level)){ S.xp-=xpNeed(S.level); S.level++; emit('levelup',S.level); } }
 function dailyCost(){ if(S&&S.mode==='sandbox') return 0; const staff=S.people.reduce((a,p)=>a+SALARY[p.org]/30,0); const sts=S.stations.reduce((a,s)=>a+stType(s).price*.002*s.lvl,0); const vs=S.vehicles.reduce((a,v)=>a+VT[v.type].price*.001,0); return Math.round(staff+sts+vs); }

 /* ---------- Wachen ---------- */
 function canBuild(type){ const t=STATION_TYPES[type]; if(t.lvl&&S.level<t.lvl) return 'Ab Level '+t.lvl; if(S.cash<t.price) return 'Nicht genug Geld'; return ''; }
 function build(type,ll,name){
  const t=STATION_TYPES[type]; const err=canBuild(type); if(err) throw new Error(err);
  money(-t.price,'Bau '+t.name);
  const n=S.stations.filter(s=>STATION_TYPES[s.type].org===t.org&&!['kh','sfw','srd','spol'].includes(s.type)).length+1;
  const s={id:uid('s'),type,name:name||defaultStName(type,n),ll,lvl:1,ext:[],nr:n,autoHire:true};
  if(type==='kh'){ s.ext=['Innere Medizin','Chirurgie']; S.hospitals.push({id:s.id,name:s.name,ll,dep:s.ext,own:true}); }
  S.stations.push(s); addXp(50);
  if(S.stations.filter(x=>HOSTS[STATION_TYPES[x.type].org].includes(x.type)).length===1&&HOSTS[t.org].includes(type)){ for(let i=0;i<t.staff;i++) hireNew(s,true);
   const starter={fw:['LF 10','LF 10'],rd:['RTW','RTW'],pol:['FuStW','FuStW']}[t.org]; const crs=VT[starter[0]].course; if(crs){ S.people.filter(p=>p.st===s.id).slice(0,4).forEach(p=>{ if(!p.courses.includes(crs)) p.courses.push(crs); }); } starter.forEach(ty=>S.vehicles.push({id:uid('v'),type:ty,st:s.id,name:ty,call:nextCall(s,ty),fms:2,ll:s.ll.slice(),mods:[],crew:[],mission:null}));
   radio('Leitstelle','ls',2,`Willkommen in der Leitstelle ${S.name}. ${s.name} ist einsatzbereit.`); }
  emit('stations'); save(); return s;
 }
 function defaultStName(type,n){ return {ff:'FF '+S.city.name+' '+n,bf:'Feuerwache '+n,flfw:'Flughafenfeuerwehr',rw:'Rettungswache '+n,lrs:'Luftrettungsstation',pw:'Polizeirevier '+n,bepo:'Bereitschaftspolizei',sek:'Spezialeinheiten',phs:'Polizeihubschrauberstaffel',wsp:'Wasserschutzpolizei',kh:'Klinikum '+S.city.name+' '+n,sfw:'Feuerwehrschule',srd:'Rettungsdienstschule',spol:'Polizeiakademie'}[type]; }
 const slotsOf = s => stType(s).slots*s.lvl + (stType(s).slots?1:0);
 const staffCap = s => stType(s).staff*s.lvl;
 const upCost = s => Math.round(stType(s).price*.35*s.lvl);
 function upgrade(id){ const s=st(id); if(s.lvl>=stType(s).max) throw new Error('Maximale Stufe erreicht'); const c=upCost(s); if(S.cash<c) throw new Error('Nicht genug Geld'); money(-c,'Ausbau '+s.name); s.lvl++; addXp(40); emit('stations'); save(); }
 function buildExt(id,name){ const s=st(id); const e=stType(s).ext.find(x=>x[0]===name); if(!e||s.ext.includes(name)) return; if(S.cash<e[1]) throw new Error('Nicht genug Geld'); money(-e[1],name); s.ext.push(name); if(s.type==='kh'){ const h=S.hospitals.find(h=>h.id===s.id); if(h) h.dep=s.ext; } addXp(30); emit('stations'); save(); }
 function renameStation(id,n){ const s=st(id); s.name=n.trim()||s.name; const h=S.hospitals.find(h=>h.id===id); if(h) h.name=s.name; emit('stations'); save(); }
 function sellStation(id){ const s=st(id); if(S.vehicles.some(v=>v.st===id&&v.fms!==2&&v.fms!==6)) throw new Error('Erst alle Fahrzeuge zurückholen'); money(Math.round(stType(s).price*.4),'Verkauf '+s.name);
  S.vehicles=S.vehicles.filter(v=>v.st!==id); S.people.forEach(p=>{if(p.st===id)p.st=null}); S.stations=S.stations.filter(x=>x.id!==id); S.hospitals=S.hospitals.filter(h=>h.id!==id); emit('stations'); save(); }

 /* ---------- Fahrzeuge ---------- */
 function hostOk(s,vt){ const t=stType(s); if(t.org!==vt.org) return false; const g=GROUP_HOST[vt.group]; if(g) return g.includes(s.type); return HOSTS[vt.org].includes(s.type)&&!['lrs','phs','wsp'].includes(s.type); }
 function reqMissing(s,type){
  const vt=VT[type]; if(!s) return 'Keine passende Wache'; if(!hostOk(s,vt)) return 'Passt nicht auf diese Wache'; if(S.level<vt.lvl) return 'Ab Level '+vt.lvl;
  if(S.vehicles.filter(v=>v.st===s.id).length>=slotsOf(s)) return 'Keine freien Stellplätze';
  const [k,val]=vt.req.split(':'); if(k==='ext'&&!s.ext.includes(val)) return 'Erweiterung „'+val+'“ fehlt'; if(k==='st'&&s.type!==val) return 'Nur auf '+STATION_TYPES[val].name; if(k==='veh'&&!S.vehicles.some(v=>v.st===s.id&&v.type===val)) return val+' an der Wache nötig';
  return '';
 }
 function nextCall(s,type){ const vt=VT[type]; const n=S.vehicles.filter(v=>v.st===s.id&&v.type===type).length+1; const city=S.city.name;
  if(vt.org==='fw') return vt.kenner?`Florian ${city} ${s.nr}/${vt.kenner}-${n}`:`Florian ${city} ${s.nr}/${type}`;
  if(vt.org==='rd') return vt.kenner?`Rotkreuz ${city} ${s.nr}/${vt.kenner}-${n}`:`Christoph ${city.slice(0,8)} ${n}`;
  return vt.kenner?`${city} ${10+s.nr}/${vt.kenner+n-1}`:`Edelweiß ${s.nr}${n}`; }
 function buyVehicle(stId,type,o){ const s=st(stId),vt=VT[type],mods=(o.mods||[]); const price=vt.price+mods.reduce((a,m)=>a+m[1],0); const err=reqMissing(s,type); if(err) throw new Error(err); if(S.cash<price) throw new Error('Nicht genug Geld');
  money(-price,'Kauf '+type); const v={id:uid('v'),type,st:stId,name:o.name||type,call:o.call||nextCall(s,type),fms:2,ll:s.ll.slice(),mods:mods.map(m=>m[0]),crew:[],mission:null}; S.vehicles.push(v); addXp(20); emit('vehicles'); save(); return v; }
 function renameVehicle(id,name,call){ const v=veh(id); if(name!=null) v.name=name.trim()||v.name; if(call!=null) v.call=call.trim()||v.call; emit('vehicles'); save(); }
 function setFms6(id,on){ const v=veh(id); if(v.fms!==2&&v.fms!==6) throw new Error('Nur auf der Wache möglich'); v.fms=on?6:2; radio(v.call,VT[v.type].org,v.fms,on?'Außer Dienst gemeldet.':'Wieder einsatzbereit auf Wache.'); emit('vehicles'); save(); }
 function sellVehicle(id){ const v=veh(id); if(v.fms!==2&&v.fms!==6) throw new Error('Nur auf der Wache möglich'); money(Math.round(VT[v.type].price*.4),'Verkauf '+v.type); S.vehicles=S.vehicles.filter(x=>x.id!==id); emit('vehicles'); save(); }
 function moveVehicle(id,stId){ const v=veh(id),s=st(stId); if(v.fms!==2&&v.fms!==6) throw new Error('Nur auf der Wache möglich'); const err=reqMissing(s,v.type); if(err&&err!=='Ab Level '+VT[v.type].lvl) throw new Error(err); v.st=stId; v.ll=s.ll.slice(); emit('vehicles'); save(); }
 const isFree = v => v.fms===1||v.fms===2;
 function crewFor(v){ const vt=VT[v.type]; if(!vt.crewMin) return []; const pool=S.people.filter(p=>p.st===v.st&&!p.busy&&!p.training); const need=vt.course; const lead=need?pool.find(p=>p.courses.includes(need)):null; if(need&&!lead) return null;
  const crew=lead?[lead]:[]; for(const p of pool){ if(crew.length>=vt.crewMin) break; if(!crew.includes(p)) crew.push(p); } return crew.length>=vt.crewMin?crew:null; }
 function crewIssue(v){ if(!isFree(v)) return FMS_T[v.fms]; const vt=VT[v.type]; if(vt.req.startsWith('veh:')){ const c=S.vehicles.find(x=>x.st===v.st&&x.type===vt.req.slice(4)&&isFree(x)); if(!c) return vt.req.slice(4)+' nicht frei'; return crewFor(c)?'':'Keine Besatzung für '+c.type; } if(!crewFor(v)) return vt.course?'Besatzung mit „'+vt.course+'“ fehlt':'Zu wenig Personal'; return ''; }

 /* ---------- Personal ---------- */
 function genPerson(org){ const p={id:uid('p'),name:pick(FIRST)+' '+pick(LAST),org,st:null,courses:[BASE_COURSE[org]],busy:null,training:null,since:S.clock};
  const extra={fw:[['Maschinist',.5],['Atemschutz',.45]],rd:[['Notfallsanitäter',.55]],pol:[['Zugführer Polizei',.05]]}[org]; extra.forEach(([c,pr])=>{ if(Math.random()<pr) p.courses.push(c); });
  if(org==='rd'&&Math.random()<.08) p.courses.push('Notarzt'); return p; }
 function hireNew(s,silent){ const p=genPerson(stType(s).org); p.st=s.id; S.people.push(p); if(!silent) emit('people'); return p; }
 function refreshApplicants(){ S.applicants=[]; for(const org of ['fw','rd','pol']) for(let i=0;i<4;i++) S.applicants.push(genPerson(org)); }
 function hire(appId,stId){ const a=S.applicants.find(x=>x.id===appId),s=st(stId); if(!a||!s) return; if(S.people.filter(p=>p.st===stId).length>=staffCap(s)) throw new Error('Wache ist voll besetzt'); if(stType(s).org!==a.org) throw new Error('Falsche Organisation');
  money(-1500,'Einstellung'); a.st=stId; a.since=S.clock; S.people.push(a); S.applicants=S.applicants.filter(x=>x!==a); emit('people'); save(); }
 function fire(pid){ const p=person(pid); if(p.busy) throw new Error('Person ist gerade im Einsatz'); S.people=S.people.filter(x=>x!==p); emit('people'); save(); }
 function renamePerson(pid,n){ const p=person(pid); p.name=n.trim()||p.name; emit('people'); save(); }
 function transfer(pid,stId){ const p=person(pid),s=st(stId); if(p.busy) throw new Error('Person ist gerade im Einsatz'); if(stType(s).org!==p.org&&!(p.courses.includes('Pilot (Hubschrauber)'))) throw new Error('Falsche Organisation'); if(S.people.filter(x=>x.st===stId).length>=staffCap(s)) throw new Error('Wache ist voll besetzt'); p.st=stId; emit('people'); save(); }
 function courseFor(p){ return COURSES.filter(c=>(c[1]===p.org||c[0]==='Pilot (Hubschrauber)'||(c[0]==='Notarzt'&&p.org==='rd'))&&c[2]>0&&!p.courses.includes(c[0])&&(!c[4]||p.courses.includes(c[4]))).map(c=>c[0]); }
 function hasSchool(org){ return S.stations.find(s=>s.type===({fw:'sfw',rd:'srd',pol:'spol'})[org]); }
 function train(pids,course){ const c=COURSE[course]; const sch=hasSchool(c.org==='rd'||course==='Pilot (Hubschrauber)'?'rd':c.org); const mult=S.mode==='sandbox'?0:sch?1:2; const cost=c.cost*pids.length*(sch?1:1.5);
  if(S.cash<cost) throw new Error('Nicht genug Geld'); for(const id of pids){ const p=person(id); if(p.busy||p.training) throw new Error(p.name+' ist nicht verfügbar'); }
  money(-cost,'Lehrgang '+course); pids.forEach(id=>{person(id).training={course,until:S.clock+c.min*MIN*mult}}); emit('people'); save(); }

 /* ---------- Einsätze ---------- */
 const ownOrgs = () => new Set(S.stations.filter(s=>HOSTS[stType(s).org].includes(s.type)).map(s=>stType(s).org));
 function eligible(){ const orgs=ownOrgs(), types=new Set(S.vehicles.map(v=>v.type));
  return MISSIONS.filter(m=>m.lvl<=S.level&&m.orgs.every(o=>orgs.has(o))&&Object.keys(m.need).every(r=>ROLES[r][1].some(t=>types.has(t)))&&(!m.pat[1]||['RTW','S-RTW','NAW'].some(t=>types.has(t)))&&(!m.pris[1]||types.has('FuStW')||types.has('ZivKfz'))); }
 const maxOpen = () => Math.min(25, 2 + Math.ceil(S.vehicles.filter(v=>VT[v.type].crewMin>0).length/2.5));
 function spawn(force,tid){
  const pool=tid?MISSIONS.filter(m=>m.id===tid):eligible(); if(!pool.length) return null; const open=S.missions.filter(m=>!m.done).length; if(!force&&open>=maxOpen()) return null;
  const base=S.stations.filter(s=>HOSTS[stType(s).org].includes(s.type)); if(!base.length) return null;
  const tpl=pick(pool), from=pick(base), ll=offset(from.ll,rnd(.6,from.type==='ff'?5:3.5),rnd(0,6.28));
  const m={id:uid('m'),nr:++S.missionNr||(S.missionNr=1),tid:tpl.id,name:tpl.name,kw:tpl.kw,org:tpl.org,orgs:tpl.orgs,need:Object.assign({},tpl.need),reward:tpl.reward,dur:tpl.dur,
   call:pick(tpl.calls),ll,addr:pick(STREETS)+' '+ri(1,120),at:clockStr(S.clock),t0:S.clock,explored:false,sent:[],work:null,done:false,patients:[],pris:ri(tpl.pris[0],tpl.pris[1]),prisLeft:0,esc:tpl.esc||null,escDone:false,fresh:true};
  const np=ri(tpl.pat[0],tpl.pat[1]); const pool2=DIAG.filter(d=>({fire:['Rauchgasvergiftung','Verbrennungen 2. Grades','Atemnot'],trauma:['Polytrauma','Oberschenkelfraktur','Schädel-Hirn-Trauma','Prellungen','Platzwunde','Wirbelsäulenverletzung'],water:['Beinahe-Ertrinken','Unterkühlung'],tox:['Rauchgasvergiftung','Atemnot']}[tpl.diag]||[tpl.diag]).includes(d[0]));
  for(let i=0;i<np;i++){ const d=pool2.length?pick(pool2):pick(DIAG); m.patients.push({id:uid('pa'),diag:d[0],dep:d[1],na:!!d[2]&&i===0,state:'wait',veh:null}); }
  if(np){ m.need.RTW=Math.max(m.need.RTW||0,np); if(m.patients.some(p=>p.na)&&!m.need.NEF&&!m.need.RTH) m.need.NEF=1; }
  if(m.pris) m.need.FUSTW=Math.max(m.need.FUSTW||0,Math.min(m.pris,4));
  S.missions.push(m); emit('mission:new',m); geocode(m); save(); return m;
 }
 function haveRoles(m,arrived){ const c={}; for(const id of m.sent){ const v=veh(id); if(!v) continue; if(arrived&&v.fms!==4&&v.fms!==7&&!(v.fms===5&&v.mission===m.id)) continue; const roles=ROLE_OF[v.type]||[]; for(const r of roles) if(m.need[r]) c[r]=(c[r]||0)+1; } return c; }
 function fulfilled(m){ // greedy: jedes Fahrzeug nur für eine Rolle zählen
  const vs=m.sent.map(veh).filter(v=>v&&(v.fms===4)); const left=Object.assign({},m.need); const used=new Set();
  const order=Object.keys(left).sort((a,b)=>ROLES[a][1].length-ROLES[b][1].length);
  for(const r of order){ for(const v of vs){ if(left[r]<=0) break; if(used.has(v.id)) continue; if(ROLES[r][1].includes(v.type)){ used.add(v.id); left[r]--; } } }
  return left; }
 function missingRoles(m){ const l=fulfilled(m); return Object.entries(l).filter(([,n])=>n>0); }
 function enRouteRoles(m){ const c={}; m.sent.map(veh).forEach(v=>{if(v&&v.fms===3)(ROLE_OF[v.type]||[]).forEach(r=>{if(m.need[r])c[r]=(c[r]||0)+1})}); return c; }
 function aao(m){ const left=Object.assign({},m.need); const counted=new Set();
  m.sent.map(veh).forEach(v=>{ if(!v) return; for(const r of Object.keys(left).sort((a,b)=>ROLES[a][1].length-ROLES[b][1].length)) if(left[r]>0&&ROLES[r][1].includes(v.type)&&!counted.has(v.id)){ left[r]--; counted.add(v.id); } });
  const free=S.vehicles.filter(v=>isFree(v)&&!m.sent.includes(v.id)&&!crewIssue(v)).sort((a,b)=>km(a.ll,m.ll)/VT[a.type].kmh-km(b.ll,m.ll)/VT[b.type].kmh); const pick=[];
  for(const r of Object.keys(left).sort((a,b)=>ROLES[a][1].length-ROLES[b][1].length)){ for(const v of free){ if(left[r]<=0) break; if(pick.includes(v.id)) continue; if(ROLES[r][1].includes(v.type)){ pick.push(v.id); left[r]--; } } }
  return {ids:pick,missing:Object.entries(left).filter(([,n])=>n>0)}; }
 async function alarm(mid,ids){
  const m=mission(mid); if(!m||m.done) return; m.fresh=false;
  for(const id of ids){ const v=veh(id); if(!v||!isFree(v)) continue; let carrier=null;
   const vt=VT[v.type]; if(vt.req.startsWith('veh:')){ carrier=S.vehicles.find(x=>x.st===v.st&&x.type===vt.req.slice(4)&&isFree(x)); if(!carrier) continue; }
   const wasHome=v.fms===2; const crewV=carrier||v; const crew=crewFor(crewV); if(crewV.type&&VT[crewV.type].crewMin&&!crew) continue;
   (crew||[]).forEach(p=>p.busy=crewV.id); crewV.crew=(crew||[]).map(p=>p.id);
   for(const x of carrier?[carrier,v]:[v]){ x.mission=m.id; if(!m.sent.includes(x.id)) m.sent.push(x.id); x.fms=3; }
   const s=st(v.st); const delay=(wasHome&&s&&stType(s).delay)?stType(s).delay*SPEED*1000*.6:0;
   radio(crewV.call,VT[crewV.type].org,3,`Einsatz übernommen: ${m.kw}${m.explored?' '+m.name:''}, ${m.addr}.`);
   const go=async()=>{ for(const x of carrier?[carrier,v]:[v]){ await routeTo(x,m.ll,true); x.arriveFn='mission'; } };
   if(delay){ v.waitUntil=S.clock+delay; if(carrier) carrier.waitUntil=v.waitUntil; v.pendingGo=true; if(carrier) carrier.pendingGo=true; } else go();
  }
  emit('mission',m); emit('vehicles'); save();
 }
 function recall(vid){ const v=veh(vid); if(!v||v.fms!==3) return; const m=mission(v.mission); if(m) m.sent=m.sent.filter(x=>x!==vid); goHome(v); emit('mission',m); }
 function onArrive(v){
  if(v.arriveFn==='mission'){ const m=mission(v.mission); if(!m||m.done){ goHome(v); return; } v.fms=4; radio(v.call,VT[v.type].org,4,`Am Einsatzort ${m.addr}.`);
   if(!m.explored){ m.explored=true; radio(v.call,VT[v.type].org,4,`Lagemeldung: ${m.name}.${m.patients.length?' '+m.patients.length+' Patient'+(m.patients.length>1?'en':'')+'.':''}${m.pris?' '+m.pris+' Tatverdächtige.':''}`);
    if(m.esc&&!m.escDone&&Math.random()<m.esc.chance){ m.escDone=true; for(const[k,n] of Object.entries(m.esc.add)) if(n>0&&ROLES[k][1].some(t=>VT[t].lvl<=S.level)) m.need[k]=(m.need[k]||0)+n; radio(v.call,VT[v.type].org,5,'Nachforderung: '+m.esc.text+'.','nachf:'+m.id); } }
   checkWork(m); emit('mission',m); }
  else if(v.arriveFn==='hosp'){ v.fms=8; const h=S.hospitals.find(x=>x.id===v.dest); radio(v.call,'rd',8,`Am Transportziel ${h?h.name:''}.`); v.unloadAt=S.clock+5*MIN; }
  else if(v.arriveFn==='cell'){ v.fms=8; const s=st(v.dest); radio(v.call,'pol',8,`Gefangene an ${s?s.name:''} übergeben.`); v.unloadAt=S.clock+4*MIN; }
  else if(v.arriveFn==='home'){ v.fms=2; v.ll=st(v.st)?st(v.st).ll.slice():v.ll; releaseCrew(v); v.mission=null; emit('vehicles'); }
  v.arriveFn=null; emit('vehicles');
 }
 function releaseCrew(v){ (v.crew||[]).forEach(id=>{const p=person(id); if(p&&p.busy===v.id) p.busy=null}); v.crew=[]; }
 function checkWork(m){ if(m.done) return; if(!missingRoles(m).length&&!m.work){ m.work=S.clock; radio('Einsatzleiter',m.org,4,`${m.name}: alle Kräfte vor Ort, Maßnahmen laufen.`); } }
 function finish(m){
  m.done=true; m.doneAt=S.clock; const orgCount=new Set(m.sent.map(id=>VT[veh(id)?.type]?.org).filter(Boolean)).size; const bonus={1:0,2:.15,3:.3}[orgCount]||0; const pay=Math.round(m.reward*(1+bonus)*(S.mode==='real'?1.2:1));
  money(pay,m.name); addXp(Math.round(m.reward/8)); S.stats.done[m.org]++; radio('Leitstelle','ls',2,`Einsatz ${m.nr} ${m.name}: abgeschlossen. ${pay.toLocaleString('de-DE')} € gutgeschrieben${bonus?' (inkl. '+bonus*100+' % Organisationsbonus)':''}.`);
  const rtws=m.sent.map(veh).filter(v=>v&&v.fms===4&&['RTW','S-RTW','NAW','KTW','KTW Typ B','RTH','ITH','ITW','Baby-NAW'].includes(v.type));
  let pi=0; for(const v of rtws){ const p=m.patients[pi]; if(p){ p.state='transport'; p.veh=v.id; v.patient=p; v.fms=S.settings.autoHosp?7:5; pi++; if(S.settings.autoHosp) toHospital(v.id,bestHospital(p,v).id); else radio(v.call,'rd',5,`Sprechwunsch: Patient (${p.diag}) versorgt, erbitte Zielklinik.`,'hosp:'+v.id); } }
  m.patients.forEach(p=>{if(p.state==='wait')p.state='done'});
  let pr=m.pris; const pols=m.sent.map(veh).filter(v=>v&&v.fms===4&&VT[v.type].org==='pol').sort((a,b)=>(b.type==='GefKw')-(a.type==='GefKw'));
  for(const v of pols){ if(pr<=0) break; const cap=v.type==='GefKw'?8:v.type.includes('GruKw')?4:1; const n=Math.min(cap,pr); v.prisoners=n; pr-=n; v.fms=5; radio(v.call,'pol',5,`Sprechwunsch: ${n} Festgenommene${n>1?'':'r'} an Bord, erbitte Zuweisung.`,'cell:'+v.id); }
  m.sent.map(veh).forEach(v=>{ if(v&&(v.fms===4||v.fms===3)&&!v.patient&&!v.prisoners) goHome(v); });
  emit('mission:done',{m,pay}); emit('mission',m); save();
 }
 function bestHospital(p,v){ const ok=S.hospitals.filter(h=>h.dep.includes(p.dep)); return (ok.length?ok:S.hospitals).sort((a,b)=>km(v.ll,a.ll)-km(v.ll,b.ll))[0]; }
 async function toHospital(vid,hid){ const v=veh(vid),h=S.hospitals.find(x=>x.id===hid); if(!v||!h) return; v.fms=7; v.dest=hid; S.radio.forEach(r=>{if(r.req==='hosp:'+vid)r.req=null}); radio(v.call,'rd',7,`Patient aufgenommen, Transport nach ${h.name}.`); await routeTo(v,h.ll,false); v.arriveFn='hosp'; emit('vehicles'); emit('radio'); save(); }
 async function toCell(vid,sid){ const v=veh(vid),s=st(sid); if(!v||!s) return; v.fms=7; v.dest=sid; S.radio.forEach(r=>{if(r.req==='cell:'+vid)r.req=null}); radio(v.call,'pol',7,`Transport der Festgenommenen zu ${s.name}.`); await routeTo(v,s.ll,false); v.arriveFn='cell'; emit('vehicles'); emit('radio'); save(); }
 async function goHome(v){ const s=st(v.st); v.fms=1; v.patient=null; v.prisoners=0; radio(v.call,VT[v.type].org,1,'Einsatzbereit über Funk, Rückfahrt zur Wache.'); if(!s){ v.fms=2; releaseCrew(v); return; } await routeTo(v,s.ll,false); v.arriveFn='home'; emit('vehicles'); }
 function ackNachf(rid){ const r=S.radio.find(x=>x.id===rid); if(r) r.req=null; emit('radio'); }


 /* ---------- Sandkasten-Werkzeuge ---------- */
 function sbFinishAll(){ S.missions.filter(m=>!m.done).forEach(m=>{ if(!m.sent.length){ m.done=true; m.doneAt=S.clock; } else finish(m); }); emit('mission'); save(); }
 function sbRecallAll(){ S.vehicles.forEach(v=>{ const s=st(v.st); v.moving=false; v.path=null; v.pendingGo=false; v.unloadAt=null; v.patient=null; v.prisoners=0; v.arriveFn=null; v.mission=null; if(v.fms!==6) v.fms=2; if(s) v.ll=s.ll.slice(); releaseCrew(v); });
  S.missions.forEach(m=>{ if(!m.done){ m.sent=[]; m.work=null; } }); S.radio.forEach(r=>r.req=null); emit('vehicles'); save(); }
 function sbFillStaff(){ let n=0; for(const s of S.stations){ if(!stType(s).staff) continue; const org=stType(s).org; while(S.people.filter(p=>p.st===s.id).length<staffCap(s)){ hireNew(s,true); n++; } } emit('people'); save(); return n; }
 function sbAllCourses(){ for(const p of S.people){ p.training=null; for(const c of COURSES) if(c[1]===p.org&&!p.courses.includes(c[0])) p.courses.push(c[0]); } emit('people'); save(); }
 function sbMaxStations(){ for(const s of S.stations){ const t=stType(s); s.lvl=t.max; for(const [n] of t.ext) if(!s.ext.includes(n)) s.ext.push(n); if(s.type==='kh'){ const h=S.hospitals.find(h=>h.id===s.id); if(h) h.dep=s.ext; } } emit('stations'); save(); }

 /* ---------- Routing ---------- */
 const straight=(a,b)=>[a,b];
 async function route(a,b,air){
  if(air) return {path:straight(a,b),km:km(a,b)};
  const key=a.map(x=>x.toFixed(4))+'|'+b.map(x=>x.toFixed(4));
  if(routeCache[key]) return routeCache[key];
  if(online){ try{ const ctl=new AbortController(); const tm=setTimeout(()=>ctl.abort(),4000);
    const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${a[0]},${a[1]};${b[0]},${b[1]}?overview=simplified&geometries=geojson`,{signal:ctl.signal}); clearTimeout(tm);
    const j=await r.json(); if(j.routes&&j.routes[0]){ const res={path:j.routes[0].geometry.coordinates,km:j.routes[0].distance/1000}; routeCache[key]=res; return res; } }catch(e){} }
  return {path:straight(a,b),km:km(a,b)*1.35};
 }
 async function routeTo(v,to,sig){ const vt=VT[v.type]; const air=['Luftrettung','Luft','Wasserschutz'].includes(vt.group)||v.type==='MZB';
  const r=await route(v.ll.slice(),to,air); const kmh=vt.kmh*(sig?1:.8)*(S.mode==='real'?.85:1);
  v.path=r.path; v.pathKm=r.km; v.t0=S.clock; v.dur=Math.max(MIN,r.km/kmh*60*MIN); v.moving=true; }
 function posAlong(path,f){ if(path.length<2) return path[0]; const seg=[];let tot=0; for(let i=1;i<path.length;i++){ const d=km(path[i-1],path[i]); seg.push(d); tot+=d; }
  let target=tot*f; for(let i=0;i<seg.length;i++){ if(target<=seg[i]){ const t=seg[i]?target/seg[i]:0; const a=path[i],b=path[i+1]; return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; } target-=seg[i]; } return path[path.length-1]; }

 /* ---------- Geokodierung (echte Adressen, nur online) ---------- */
 function geocode(m){ if(!online) return; geoQueue.push(m.id); pump(); }
 async function pump(){ if(geoBusy||!geoQueue.length) return; geoBusy=true; const m=mission(geoQueue.shift());
  if(m&&!m.sent.length){ try{ const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${m.ll[1]}&lon=${m.ll[0]}`,{headers:{'Accept-Language':'de'}}); const j=await r.json();
   if(j&&j.address){ const a=j.address; const road=a.road||a.pedestrian||a.footway||a.path; if(road){ m.addr=road+(a.house_number?' '+a.house_number:''); if(j.lat) m.ll=[+j.lon,+j.lat]; m.district=a.suburb||a.city_district||a.village||a.town||''; emit('mission',m); } } }catch(e){} }
  setTimeout(()=>{geoBusy=false;pump()},1100); }
 async function searchCity(q){ const local=CITIES.filter(c=>c[0].toLowerCase().includes(q.toLowerCase())).map(c=>({name:c[0],ll:[c[1],c[2]],sub:'Deutschland'}));
  try{ const ctl=new AbortController(); setTimeout(()=>ctl.abort(),3500); const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=de&limit=8&q=${encodeURIComponent(q)}`,{signal:ctl.signal,headers:{'Accept-Language':'de'}});
   const j=await r.json(); const web=j.filter(x=>['city','town','village','administrative','suburb','municipality','hamlet'].includes(x.type)||x.class==='place'||x.class==='boundary').map(x=>({name:x.name,ll:[+x.lon,+x.lat],sub:x.display_name.split(',').slice(1,3).join(',').trim()}));
   return web.length?web:local; }catch(e){ return local; } }

 /* ---------- Zeit ---------- */
 function tick(now){
  if(!S||G.paused){ last=now; return; } const dtReal=Math.min(1000,now-(last||now)); last=now; const dt=dtReal*SPEED*S.settings.speed; S.clock+=dt;
  for(const v of S.vehicles){
   if(v.pendingGo&&S.clock>=v.waitUntil){ v.pendingGo=false; const m=mission(v.mission); if(m) routeTo(v,m.ll,true).then(()=>v.arriveFn='mission'); }
   if(v.moving&&v.path){ const f=Math.min(1,(S.clock-v.t0)/v.dur); v.ll=posAlong(v.path,f); if(f>=1){ v.moving=false; v.path=null; onArrive(v); } }
   if(v.unloadAt&&S.clock>=v.unloadAt){ v.unloadAt=null; if(v.patient){ const h=S.hospitals.find(x=>x.id===v.dest); const bonus=h&&h.own?1.5:1; money(Math.round(450*bonus),'Patiententransport'); S.stats.patients++; v.patient.state='done'; }
    if(v.prisoners){ const s=st(v.dest); const b=s&&s.ext.includes('Zellentrakt')?1.5:1; money(Math.round(500*v.prisoners*b),'Gefangene'); S.stats.prisoners+=v.prisoners; } goHome(v); }
  }
  for(const m of S.missions){ if(!m.done&&m.work&&S.clock>=m.work+m.dur*MIN) finish(m); if(!m.done&&m.work&&missingRoles(m).length) m.work=null; }
  S.missions=S.missions.filter(m=>!m.done||S.clock-m.doneAt<20*MIN||S.vehicles.some(v=>v.mission===m.id&&v.fms!==2));
  for(const p of S.people) if(p.training&&S.clock>=p.training.until){ p.courses.push(p.training.course); emit('trained',{p,c:p.training.course}); p.training=null; }
  const rate=S.settings.spawnRate??1; const gap=Math.max(2,9-S.stations.length*.6)*MIN/(rate||1); if(rate&&S.clock-S.lastSpawn>gap){ S.lastSpawn=S.clock; if(Math.random()<.85) spawn(rate>=4); }
  if(S.clock-S.lastCost>=60*MIN){ S.lastCost=S.clock; money(-Math.round(dailyCost()/24),'Laufende Kosten'); }
  if(S.settings.autoHire&&Math.random()<dtReal/6000){ const s=S.stations.find(s=>s.autoHire!==false&&stType(s).staff&&S.people.filter(p=>p.st===s.id).length<Math.min(staffCap(s),S.vehicles.filter(v=>v.st===s.id).reduce((a,v)=>a+VT[v.type].crewMax,0)+2)); if(s){ hireNew(s); money(-1500,'Einstellung'); } }
  if(!S.applicants.length||Math.random()<dtReal/120000) refreshApplicants();
  emit('tick');
 }
 setInterval(save,20000); addEventListener('beforeunload',save);

 const FMS_T={1:'Einsatzbereit über Funk',2:'Einsatzbereit auf Wache',3:'Einsatz übernommen',4:'Am Einsatzort',5:'Sprechwunsch',6:'Nicht einsatzbereit',7:'Patient/Gefangene an Bord',8:'Am Transportziel'};
 return {get S(){return S},VT,ROLE_OF,COURSE,FMS_T,MIN,get MISSIONS(){return MISSIONS},set online(x){online=x},get online(){return online},paused:false,
  on:f=>listeners.push(f),emit,save,slots,load,del,exportCode,importCode,newGame,loadMissions,km,clockStr,day,xpNeed,dailyCost,
  st,veh,person,mission,stType,slotsOf,staffCap,upCost,canBuild,build,upgrade,buildExt,renameStation,sellStation,reqMissing,nextCall,buyVehicle,renameVehicle,setFms6,sellVehicle,moveVehicle,isFree,crewIssue,hostOk,
  refreshApplicants,sbFinishAll,sbRecallAll,sbFillStaff,sbAllCourses,sbMaxStations,hire,fire,renamePerson,transfer,courseFor,hasSchool,train,spawn,missingRoles,enRouteRoles,fulfilled,aao,alarm,recall,toHospital,toCell,bestHospital,ackNachf,searchCity,tick,
  get slot(){return slot}};
})();
