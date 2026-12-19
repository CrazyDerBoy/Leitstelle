/* Leitstelle – Oberfläche: Hauptmenü, HUD, Ansichten, Dialoge */
(() => {
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,s)=>`<svg class="i" viewBox="0 0 24 24"${s?` style="width:${s}px;height:${s}px"`:''}>${UI_ICONS[n]}</svg>`;
const eur=n=>Math.round(n).toLocaleString('de-DE')+' €';
const mio=n=>Math.abs(n)>=1e6?(n/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})+' Mio €':eur(n);
const ORG={fw:'Feuerwehr',rd:'Rettungsdienst',pol:'Polizei'};
const ORGI={fw:'flame',rd:'cross',pol:'shield'};
const S=()=>G.S;
let tt; function toast(t){ const e=$('toast'); e.textContent=t; e.classList.add('on'); clearTimeout(tt); tt=setTimeout(()=>e.classList.remove('on'),2600); }
const tryDo=f=>{ try{ f(); }catch(e){ toast(e.message); } };

/* ---------- Ton ---------- */
let actx=null; function gong(kind){ if(!S()||!S().settings.sound) return; try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); const t=actx.currentTime;
 (kind==='call'?[[880,0],[660,.18],[880,.36]]:[[523,0],[784,.12]]).forEach(([f,d])=>{ const o=actx.createOscillator(),g=actx.createGain(); o.frequency.value=f; o.type='sine'; g.gain.setValueAtTime(.0001,t+d); g.gain.exponentialRampToValueAtTime(.18,t+d+.02); g.gain.exponentialRampToValueAtTime(.0001,t+d+.25); o.connect(g).connect(actx.destination); o.start(t+d); o.stop(t+d+.3); }); }catch(e){} }

/* ---------- Dialoge ---------- */
function dlg(html){ $('dlgBox').innerHTML=html; $('dlg').classList.add('on'); }
function closeDlg(){ $('dlg').classList.remove('on'); $('dlgBox').innerHTML=''; }
$('dlg').addEventListener('click',e=>{ if(e.target.id==='dlg') closeDlg(); });
function ask(title,label,value,max=40){ return new Promise(res=>{ dlg(`<h2>${esc(title)}</h2><form id="askF"><label class="field"><span>${esc(label)}</span><input id="askI" maxlength="${max}" value="${esc(value)}" autocomplete="off"></label><div class="btns"><button type="button" class="btn ghost" id="askX" style="flex:1">Abbrechen</button><button class="btn" style="flex:1">Speichern</button></div></form>`);
 const i=$('askI'); setTimeout(()=>{i.focus();i.select()},50); $('askF').onsubmit=e=>{ e.preventDefault(); const v=i.value.trim(); closeDlg(); res(v||null); }; $('askX').onclick=()=>{ closeDlg(); res(null); }; }); }
function confirmDlg(title,text,ok='Bestätigen',red){ return new Promise(res=>{ dlg(`<h2>${esc(title)}</h2><p class="lead">${esc(text)}</p><div class="btns"><button class="btn ghost" id="cX" style="flex:1">Abbrechen</button><button class="btn ${red?'red':''}" id="cO" style="flex:1">${esc(ok)}</button></div>`); $('cX').onclick=()=>{closeDlg();res(false)}; $('cO').onclick=()=>{closeDlg();res(true)}; }); }

/* ---------- Hauptmenü ---------- */
function lastSlot(){ return G.slots().filter(s=>s.name).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0))[0]; }
function renderMenu(){
 const l=lastSlot();
 $('menuBtns').innerHTML=(l?`<button class="pri" data-m="cont">${ic('play')}Fortsetzen<small>${esc(l.name)} · Tag ${l.day}</small></button>`:'')+
  `<button class="${l?'':'pri'}" data-m="new">${ic('plus')}Neues Spiel</button><button data-m="load">${ic('save')}Spielstände</button><button data-m="settings">${ic('cog')}Einstellungen</button><button data-m="about">${ic('info')}Über das Spiel</button>`;
}
$('menuBtns').addEventListener('click',e=>{ const b=e.target.closest('[data-m]'); if(!b) return; gong('ok');
 ({cont:()=>{ if(G.load(lastSlot().slot)) enterGame(); },new:()=>wizard(),load:()=>slotsDlg(),settings:()=>settingsDlg(true),about:aboutDlg})[b.dataset.m](); });
function aboutDlg(){ dlg(`<h2>Über das Spiel</h2><p class="lead">Leitstelle ist ein Einzelspieler-Leitstellenspiel von Norvex Studios. Du übernimmst eine Integrierte Leitstelle für Feuerwehr, Rettungsdienst und Polizei in einer echten deutschen Stadt.</p>
 <div class="kv"><span>Fahrzeugtypen</span><span>${VEHICLES.length}</span><span>Einsatzarten</span><span>${G.MISSIONS.length||500}</span><span>Wachentypen</span><span>${Object.keys(STATION_TYPES).length}</span><span>Lehrgänge</span><span>${COURSES.length}</span></div>
 <p class="ft" style="margin-top:14px">Kartendaten © OpenStreetMap-Mitwirkende, Kartenkacheln von OpenFreeMap, Routen von OSRM, Adressen von Nominatim. Fahrzeuge und Einsätze sind an echte BOS-Strukturen angelehnt, Funkrufnamen folgen einem vereinfachten bundesweiten Schema.</p>
 <div style="margin-top:14px"><button class="btn" style="width:100%" onclick="document.getElementById('dlg').click()">Schließen</button></div>`); $('dlgBox').querySelector('.btn').onclick=closeDlg; }

/* Neues Spiel */
let W={};
function wizard(step=1){
 if(step===1&&!W.name) W={name:'',mode:'normal',city:null,slot:null,q:''};
 W.step=step; const steps=`<div class="steps">${[1,2,3].map(i=>`<i class="${i<=step?'on':''}"></i>`).join('')}</div>`;
 if(step===1){ dlg(`${steps}<h2>Neues Spiel</h2><p class="lead">Gib deiner Leitstelle einen Namen und wähle, wie fordernd das Spiel sein soll.</p>
  <label class="field"><span>Name der Leitstelle</span><input id="wName" maxlength="40" placeholder="z. B. ILS Nordhessen" value="${esc(W.name)}"></label>
  <div class="field"><span>Spielmodus</span><div class="big2 big3"><button data-mode="normal" aria-pressed="${W.mode==='normal'}"><b>Normal</b><small>5 Mio € Startkapital, entspanntes Tempo</small></button><button data-mode="real" aria-pressed="${W.mode==='real'}"><b>Realistisch</b><small>3 Mio €, langsamere Anfahrt, mehr Belohnung</small></button><button data-mode="sandbox" aria-pressed="${W.mode==='sandbox'}"><b>Sandkasten</b><small>Unendlich Geld, alles freigeschaltet, eigene Werkzeuge</small></button></div></div>
  <div class="btns"><button class="btn ghost" id="wX" style="flex:1">Abbrechen</button><button class="btn" id="wN" style="flex:1">Weiter</button></div>`);
  $('dlgBox').querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{ W.name=$('wName').value; W.mode=b.dataset.mode; wizard(1); });
  $('wX').onclick=()=>{ W={}; closeDlg(); }; $('wN').onclick=()=>{ W.name=$('wName').value.trim()||'Leitstelle'; wizard(2); }; return; }
 if(step===2){ dlg(`${steps}<h2>Wo liegt deine Leitstelle?</h2><p class="lead">Suche deine Stadt oder dein Dorf. Du baust deine Wachen dort, wo du sie haben willst.</p>
  <form id="wF" style="display:flex;gap:8px;margin-bottom:10px"><input class="search" id="wQ" style="margin:0" placeholder="Stadt oder Gemeinde" value="${esc(W.q)}" autocomplete="off"><button class="btn" style="height:42px">${ic('search')}</button></form>
  <div class="citylist" id="wList"></div><div class="btns" style="margin-top:12px"><button class="btn ghost" id="wB" style="flex:1">Zurück</button><button class="btn" id="wN" style="flex:1" ${W.city?'':'disabled'}>Weiter</button></div>`);
  const list=r=>{ $('wList').innerHTML=r.map((c,i)=>`<button data-i="${i}" aria-pressed="${W.city&&W.city.name===c.name&&W.city.ll[0]===c.ll[0]}"><b>${esc(c.name)}</b><br><span class="t2">${esc(c.sub)}</span></button>`).join('')||'<p class="empty" style="padding:12px">Nichts gefunden.</p>';
   $('wList').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ W.city=r[+b.dataset.i]; list(r); $('wN').disabled=false; M.setCenter(W.city.ll); M.startOrbit(W.city.ll); }); };
  list(W.res||CITIES.map(c=>({name:c[0],ll:[c[1],c[2]],sub:'Deutschland'})));
  $('wF').onsubmit=async e=>{ e.preventDefault(); W.q=$('wQ').value.trim(); if(!W.q) return; $('wList').innerHTML='<p class="empty" style="padding:12px">Suche …</p>'; W.res=await G.searchCity(W.q); list(W.res); };
  $('wB').onclick=()=>wizard(1); $('wN').onclick=()=>wizard(3); return; }
 if(step===3){ const sl=G.slots(); dlg(`${steps}<h2>Speicherplatz wählen</h2><p class="lead">Dein Spiel wird automatisch in diesem Speicherplatz gesichert.</p>
  ${sl.map(s=>`<button class="slotcard" data-s="${s.slot}" style="${W.slot===s.slot?'border-color:#18181b;background:var(--s1)':''}"><span class="no">${s.slot}</span><span>${s.name?`<b>${esc(s.name)}</b><br><span class="t2">${esc(s.city)} · Level ${s.level} · Tag ${s.day} · wird überschrieben</span>`:'<b>Leerer Speicherplatz</b>'}</span>${W.slot===s.slot?ic('check'):''}</button>`).join('')}
  <div class="btns" style="margin-top:12px"><button class="btn ghost" id="wB" style="flex:1">Zurück</button><button class="btn red" id="wN" style="flex:1" ${W.slot?'':'disabled'}>Spiel starten</button></div>`);
  $('dlgBox').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ W.slot=+b.dataset.s; wizard(3); });
  $('wB').onclick=()=>wizard(2); $('wN').onclick=()=>{ G.newGame({name:W.name,city:W.city.name,ll:W.city.ll,mode:W.mode},W.slot); closeDlg(); W={}; enterGame(true); }; }
}

/* Spielstände */
function slotsDlg(inGame){
 const sl=G.slots(); dlg(`<h2>Spielstände</h2><p class="lead">Drei Speicherplätze im Browser. Mit „Code“ kannst du einen Spielstand sichern oder auf ein anderes Gerät übertragen.</p>
 ${sl.map(s=>`<div class="slotcard"><span class="no">${s.slot}</span><span>${s.name?`<b>${esc(s.name)}</b><br><span class="t2">${esc(s.city)} · Level ${s.level} · ${mio(s.cash)} · Tag ${s.day}</span>`:'<b>Leer</b>'}</span><span class="btns">${s.name?`<button class="btn sm" data-l="${s.slot}">Laden</button><button class="btn ghost sm" data-d="${s.slot}" aria-label="Löschen">${ic('trash',15)}</button>`:''}<button class="btn ghost sm" data-i="${s.slot}">Code</button></span></div>`).join('')}
 <div class="btns" style="margin-top:12px">${inGame?`<button class="btn ghost" id="sE" style="flex:1">${ic('download')}Aktuellen Stand als Code</button>`:''}<button class="btn" id="sX" style="flex:1">Schließen</button></div>`);
 const box=$('dlgBox'); $('sX').onclick=closeDlg;
 box.querySelectorAll('[data-l]').forEach(b=>b.onclick=async()=>{ if(inGame&&!await confirmDlg('Spielstand laden?','Der aktuelle Stand wurde automatisch gespeichert.','Laden')) return; G.save(); if(G.load(+b.dataset.l)){ closeDlg(); enterGame(); } });
 box.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{ if(await confirmDlg('Spielstand löschen?','Dieser Spielstand wird endgültig gelöscht.','Löschen',true)){ G.del(+b.dataset.d); slotsDlg(inGame); renderMenu(); } else slotsDlg(inGame); });
 box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ const n=+b.dataset.i; dlg(`<h2>Spielstand-Code für Platz ${n}</h2><p class="lead">Füge einen Code ein, um ihn in Platz ${n} zu laden. Der bisherige Inhalt wird ersetzt.</p><textarea class="code" id="cI" placeholder="Code hier einfügen"></textarea>
  <div class="btns" style="margin-top:10px"><button class="btn ghost" id="cB" style="flex:1">Zurück</button><button class="btn" id="cO" style="flex:1">Importieren</button></div>`);
  $('cB').onclick=()=>slotsDlg(inGame); $('cO').onclick=()=>{ try{ G.importCode($('cI').value,n); closeDlg(); enterGame(); }catch(e){ toast('Code ungültig'); } }; });
 if(inGame) $('sE').onclick=()=>{ const code=G.exportCode(); dlg(`<h2>Spielstand-Code</h2><p class="lead">Kopiere den Code und bewahre ihn auf. Über „Spielstände → Code“ lädst du ihn wieder.</p><textarea class="code" id="cO" readonly>${esc(code)}</textarea><div class="btns" style="margin-top:10px"><button class="btn ghost" id="cC" style="flex:1">Kopieren</button><button class="btn" id="cX" style="flex:1">Fertig</button></div>`);
  $('cC').onclick=async()=>{ try{ await navigator.clipboard.writeText(code); toast('Code kopiert'); }catch(e){ $('cO').select(); toast('Bitte manuell kopieren'); } }; $('cX').onclick=closeDlg; };
}

/* Einstellungen */
function settingsDlg(fromMenu){
 const st=S()?S().settings:{sound:true,speed:1,autoHosp:false,autoHire:true,buildings3d:true};
 dlg(`<h2>Einstellungen</h2>${fromMenu&&!S()?'<p class="lead">Die Einstellungen gelten für das laufende Spiel. Starte oder lade ein Spiel, um sie zu ändern.</p>':''}
 <div class="toggle"><span><b>Ton</b><br><span class="t2">Gong bei neuen Notrufen</span></span><input type="checkbox" id="oS" ${st.sound?'checked':''}></div>
 <div class="toggle"><span><b>3D-Gebäude</b><br><span class="t2">Bei schwachen Geräten ausschalten</span></span><input type="checkbox" id="o3" ${st.buildings3d?'checked':''}></div>
 <div class="toggle"><span><b>Klinik automatisch wählen</b><br><span class="t2">Nächstes passendes Krankenhaus ohne Sprechwunsch</span></span><input type="checkbox" id="oH" ${st.autoHosp?'checked':''}></div>
 <div class="toggle"><span><b>Personal automatisch einstellen</b><br><span class="t2">Wachen füllen sich bis zur Fahrzeugbesatzung auf</span></span><input type="checkbox" id="oP" ${st.autoHire?'checked':''}></div>
 <div class="toggle"><span><b>Spielgeschwindigkeit</b></span><span class="seg">${(S()&&S().mode==='sandbox'?[1,2,4,8]:[1,2,4]).map(x=>`<button data-sp="${x}" aria-pressed="${st.speed===x}">${x}×</button>`).join('')}</span></div>
 ${window.LeitstelleApp?`<div class="toggle"><span><b>App-Version</b><br><span class="t2">Build ${window.LeitstelleApp.build()}</span></span><button class="btn ghost sm" id="oU">Nach Updates suchen</button></div>`:''}
 <div style="margin-top:14px"><button class="btn" id="oX" style="width:100%">Fertig</button></div>`);
 if($('oU')) $('oU').onclick=()=>window.LeitstelleApp.checkUpdate();
 const box=$('dlgBox'); const apply=()=>{ if(!S()) return; Object.assign(S().settings,{sound:$('oS').checked,buildings3d:$('o3').checked,autoHosp:$('oH').checked,autoHire:$('oP').checked}); M.apply3d(); G.save(); hud(); };
 box.querySelectorAll('input').forEach(i=>i.onchange=apply); box.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{ if(S()){ S().settings.speed=+b.dataset.sp; G.save(); hud(); } settingsDlg(fromMenu); });
 $('oX').onclick=closeDlg;
}

/* ---------- Spielstart ---------- */
let raf=null;
function enterGame(isNew){
 document.body.classList.add('ingame'); $('menu').classList.add('hide'); M.stopOrbit(); M.clear(); view='karte'; render();
 const s=S(); const c=s.stations[0]?s.stations[0].ll:s.city.ll; M.setCenter(s.city.ll); setTimeout(()=>M.flyTo(c,s.stations.length?14.6:13.2),80);
 hud(); badges(); M.onReady(()=>M.sync(H));
 if(!raf){ const loop=t=>{ G.tick(t); raf=requestAnimationFrame(loop); }; raf=requestAnimationFrame(loop); }
 if(isNew||!s.stations.length) setTimeout(firstStation,900);
}
function firstStation(){
 dlg(`<h2>Deine erste Wache</h2><p class="lead">Wähle, womit du anfängst. Danach tippst du auf der Karte den Standort an. Du bekommst die Wache mit Personal und zwei Fahrzeugen.</p>
 ${['bf','ff','rw','pw'].map(k=>{const t=STATION_TYPES[k];return`<button class="row c-${t.org}" data-k="${k}"><span class="dot"></span><span><span class="t1">${t.name}</span><br><span class="t2">${t.desc}</span></span><span class="t1" style="font-size:14px">${mio(t.price)}</span></button>`}).join('')}`);
 $('dlgBox').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ closeDlg(); placeStation(b.dataset.k,true); });
}
function placeStation(type,first){
 $('placeTxt').textContent=`Standort für „${STATION_TYPES[type].name}“ auf der Karte antippen`; go('karte');
 M.pickPoint(async ll=>{ const name=await ask('Wache benennen','Name der Wache',G.S.stations.length||!first?defaultName(type):defaultName(type),40);
  tryDo(()=>{ const s=G.build(type,ll,name||undefined); toast(s.name+' gebaut'); M.sync(H); M.ease(ll,{zoom:15}); if(first) setTimeout(()=>toast('Der erste Notruf kommt gleich'),2600); }); hud(); });
}
function defaultName(type){ const S_=S(); const t=STATION_TYPES[type]; const n=S_.stations.filter(s=>STATION_TYPES[s.type].org===t.org).length+1; return {ff:'FF '+S_.city.name+(n>1?' '+n:''),bf:'Feuerwache '+n,rw:'Rettungswache '+n,pw:'Polizeirevier '+n}[type]||t.name; }
$('placeX').onclick=()=>M.cancelPick();

/* ---------- HUD ---------- */
$('icoCash').innerHTML=ic('money',14); $('icoCost').innerHTML=ic('trend',14); $('icoLvl').innerHTML=ic('star',14); $('menuBtn').innerHTML=ic('menu'); $('sClose').innerHTML=ic('x');
function hud(){ const s=S(); if(!s) return; const sb=s.mode==='sandbox'; document.body.classList.toggle('sandbox',sb); $('hCash').textContent=sb?'∞':mio(s.cash); $('hCost').textContent=sb?'0 €':'−'+eur(G.dailyCost()); $('hLvl').textContent=sb?'Alle':s.level; $('hLvlL').textContent=sb?'Sandkasten':'Level'; $('hXp').style.width=Math.min(100,s.xp/G.xpNeed(s.level)*100)+'%';
 $('hClock').textContent=G.clockStr(s.clock)+(G.paused?' · Pause':s.settings.speed>1?' '+s.settings.speed+'×':''); $('hDay').textContent='Tag '+G.day(s.clock); }
$('hSpeed').onclick=()=>{ const s=S(); if(!s) return; if(G.paused){ G.paused=false; } else { const n=(s.mode==='sandbox'?{1:2,2:4,4:8,8:0}:{1:2,2:4,4:0,8:0})[s.settings.speed]; if(n===0){ G.paused=true; s.settings.speed=1; } else s.settings.speed=n; } hud(); toast(G.paused?'Pausiert':'Geschwindigkeit '+s.settings.speed+'×'); };
$('menuBtn').onclick=()=>{ G.paused=true; hud(); dlg(`<h2>Pause</h2><p class="lead">${esc(S().name)} · ${esc(S().city.name)} · Tag ${G.day(S().clock)}</p>
 <div style="display:flex;flex-direction:column;gap:8px">${[['res','play','Weiterspielen'],['save','save','Speichern'],['stats','chart','Statistik'],['slots','upload','Spielstände und Code'],['set','cog','Einstellungen'],['ren','edit','Leitstelle umbenennen'],['main','home','Zum Hauptmenü']].map(([k,i,n])=>`<button class="btn ${k==='res'?'':'ghost'}" data-p="${k}" style="justify-content:flex-start">${ic(i)}${n}</button>`).join('')}</div>`);
 $('dlgBox').querySelectorAll('[data-p]').forEach(b=>b.onclick=async()=>{ const k=b.dataset.p; if(k==='res'){ closeDlg(); G.paused=false; hud(); }
  if(k==='save'){ G.save(); toast('Gespeichert'); } if(k==='stats'){ G.paused=false; closeDlg(); go('stats'); } if(k==='slots') slotsDlg(true); if(k==='set') settingsDlg();
  if(k==='ren'){ const n=await ask('Leitstelle umbenennen','Name der Leitstelle',S().name); if(n){ S().name=n; G.save(); } G.paused=false; hud(); }
  if(k==='main'){ G.save(); G.paused=false; closeDlg(); toMenu(); } }); };
function toMenu(){ document.body.classList.remove('ingame'); go('karte'); $('menu').classList.remove('hide'); renderMenu(); const s=S(); M.clear(); M.startOrbit(s&&s.stations[0]?s.stations[0].ll:s?s.city.ll:undefined); }

/* ---------- Seitenleiste ---------- */
const NAV=[['einsaetze','Einsätze','list'],['funk','Funk','radio'],['wachen','Wachen','home'],['fuhrpark','Fuhrpark','truck'],['personal','Personal','users'],['sandbox','Sandkasten','cube'],['-'],['bauen','Wache bauen','plus']];
$('side').innerHTML=NAV.map(([k,n,i])=>k==='-'?'<span class="sep"></span>':`<button class="sq" data-v="${k}" aria-label="${n}" aria-current="false">${ic(i)}<span class="bd" id="b-${k}"></span><span class="tip">${n}</span></button>`).join('');
$('side').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.v==='bauen'){ buildDlg(); return; } go(view===b.dataset.v?'karte':b.dataset.v); });
$('sClose').onclick=()=>go('karte');
function badges(){ const s=S(); if(!s) return; $('b-einsaetze').textContent=s.missions.filter(m=>!m.done&&!m.sent.length).length||''; $('b-funk').textContent=s.radio.filter(r=>r.req).length||''; }

/* ---------- Ansichten ---------- */
let view='karte',cur=null,tab='',filt='alle',q='',buyType=null,mods=new Set(),buySt=null;const sel=new Set(),selP=new Set();
const H={mission:id=>open('einsatz',id),station:id=>open('wache',id),vehicle:id=>open('fahrzeug',id),hospital:id=>open('klinik',id)};
function go(v,id){ view=v; cur=id??null; filt='alle'; q=''; tab=''; sel.clear(); selP.clear(); render(true); }
function open(v,id){ go(v,id); const S_=S(); const ll=v==='einsatz'?G.mission(id)?.ll:v==='wache'?G.st(id)?.ll:v==='fahrzeug'?G.veh(id)?.ll:v==='klinik'?S_.hospitals.find(h=>h.id===id)?.ll:null; if(ll) M.ease(ll,{zoom:15.6,pitch:60,padding:innerWidth>899?{left:470,top:60}:{bottom:innerHeight*.62,top:60}}); }
const WIDE=['fuhrpark','personal','wachen','kauf','stats','sbpick'];
const chips=(list=[['alle','Alle'],['fw','Feuerwehr'],['rd','Rettungsdienst'],['pol','Polizei']])=>`<div class="chips">${list.map(([k,n])=>`<button class="chip" data-f="${k}" aria-pressed="${filt===k}">${n}</button>`).join('')}</div>`;
const tabs=(T)=>{ if(!tab) tab=T[0][0]; return `<div class="tabs">${T.map(([k,n])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${n}</button>`).join('')}</div>`; };
const edit=(act,id)=>`<button class="edit" data-act="${act}" data-id="${id}" aria-label="Umbenennen">${ic('edit',15)}</button>`;
let lastR=0;
function render(force){
 const nav={einsatz:'einsaetze',wache:'wachen',fahrzeug:'fuhrpark',kauf:'fuhrpark',person:'personal',klinik:'wachen',stats:'',sbpick:'sandbox'}[view]??view;
 document.querySelectorAll('#side .sq').forEach(b=>b.setAttribute('aria-current',b.dataset.v===nav));
 $('sheet').classList.toggle('closed',view==='karte'); $('sheet').classList.toggle('wide',WIDE.includes(view));
 if(view==='karte'||!S()) return; const R=V[view]; if(!R) return;
 const sb=$('sBody'); if(!force&&sb.contains(document.activeElement)&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
 const key=view+cur+tab, same=sb.dataset.k===key, y=sb.scrollTop; $('sTools').innerHTML=''; $('sSub').textContent='';
 const html=R(); if(html===null){ go('karte'); return; } sb.innerHTML=html; sb.dataset.k=key; if(same) sb.scrollTop=y; else sb.scrollTop=0; lastR=performance.now();
}
const V={};

V.einsaetze=()=>{ const s=S(); $('sTitle').textContent='Einsätze'; const open=s.missions.filter(m=>!m.done); $('sSub').textContent=`${open.length} offen · maximal ${Math.min(25,2+Math.ceil(s.vehicles.length/2.5))} gleichzeitig`;
 const l=s.missions.filter(m=>filt==='alle'||(m.explored&&m.org===filt)).sort((a,b)=>a.done-b.done||(b.fresh-a.fresh)||b.t0-a.t0);
 return chips()+(l.map(m=>{ const need=Object.values(m.need).reduce((a,b)=>a+b,0),miss=G.missingRoles(m).reduce((a,[,n])=>a+n,0); const pct=m.work?Math.min(100,(s.clock-m.work)/(m.dur*G.MIN)*100):((need-miss)/need*100);
  return`<button class="row ${m.explored?'c-'+m.org:''}" data-open="einsatz" data-id="${m.id}" style="${m.done?'opacity:.45;':''}${m.explored?'':'--c:#a1a1aa'}"><span class="dot"></span><span><span class="t1">${m.explored?esc(m.name):'Unklare Lage'}</span><br><span class="t2"><span class="kw">${m.nr} · ${esc(m.kw)}</span>${esc(m.addr)}</span><div class="prog"><i style="width:${pct}%;${m.work?'background:#facc15':''}"></i></div></span><span class="t2" style="text-align:right">${m.at}<br>${m.done?'Erledigt':m.work?'Läuft':m.sent.length?m.sent.length+' Einh.':'<b style="color:var(--red)">Neu</b>'}</span></button>`}).join('')||`<p class="empty">${s.vehicles.length?'Gerade ist es ruhig. Der nächste Notruf kommt bestimmt.':'Baue zuerst eine Wache.'}</p>`); };

V.einsatz=()=>{ const s=S(),m=G.mission(cur); if(!m) return null; $('sTitle').innerHTML=esc(m.explored?m.name:'Unklare Lage'); $('sSub').textContent=`${m.nr} · ${m.kw} · ${m.addr}${m.district?', '+m.district:''}`;
 if(!m.done) $('sTools').innerHTML=`<button class="hb" style="background:var(--red)" data-act="aao" aria-label="Alarm- und Ausrückeordnung">${ic('bell')}</button>`;
 let body=tabs([['details','Einsatzdetails'],['einheiten','Einheiten'],['patienten','Patienten'+(m.patients.length?' ('+m.patients.length+')':'')],['funk','Funk']]);
 const fu=G.fulfilled(m),er=G.enRouteRoles(m);
 if(tab==='details'){
  body+=`<div class="card"><div class="tile" style="background:#f3e8ff;color:#9333ea">${ic('phone',20)}</div><h4>Anruferaufzeichnung</h4><p>„${esc(m.call)}“</p><div class="ft">Notruf um ${m.at} Uhr</div></div>
  <div class="card"><div class="tile" style="background:#dbeafe;color:#2563eb">${ic('radar',20)}</div><h4>${m.explored?'Lage erkundet':m.sent.length?'Erkundung läuft':'Erkundung ausstehend'}</h4><p>${m.explored?`Einsatzleiter vor Ort: ${esc(m.name)}.${m.patients.length?` ${m.patients.length} Patient${m.patients.length>1?'en':''}.`:''}${m.pris?` ${m.pris} Tatverdächtige.`:''}`:'Einsatzdetails werden freigegeben, sobald die erste Einheit vor Ort ist.'}</p></div>
  <div class="card"><h4>Anforderung</h4><div class="need" style="margin-top:8px">${Object.entries(m.need).map(([k,n])=>{const got=n-Math.max(0,fu[k]);return`<span class="${got>=n?'ok':er[k]?'go':''}">${got}/${n} ${esc(ROLES[k][0])}${er[k]?' · '+er[k]+' anf.':''}</span>`}).join('')}</div>${m.explored?'':'<div class="ft">Vorläufig nach Meldebild. Nach der Erkundung kann nachgefordert werden.</div>'}</div>
  ${m.work&&!m.done?`<div class="card c-${m.org}"><h4>Maßnahmen laufen</h4><div class="prog"><i style="width:${Math.min(100,(s.clock-m.work)/(m.dur*G.MIN)*100)}%"></i></div><div class="ft">Noch etwa ${Math.max(0,Math.ceil(m.dur-(s.clock-m.work)/G.MIN))} Minuten</div></div>`:''}
  <div class="card"><h4>Vergütung</h4><p>${eur(m.reward)} · Bonus +15 % bei zwei, +30 % bei drei beteiligten Organisationen</p></div>`; }
 if(tab==='einheiten'){ const sent=m.sent.map(G.veh).filter(Boolean);
  body+=(sent.length?`<h3 class="sec" style="margin-top:0">Alarmiert <span class="n">${sent.length}</span></h3>${sent.map(v=>`<div class="row c-${G.VT[v.type].org}"><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.call)}</span><br><span class="t2">${G.FMS_T[v.fms]}${v.pendingGo?' · Alarmierung läuft':v.moving&&v.fms===3?' · noch '+Math.max(1,Math.ceil((v.t0+v.dur-s.clock)/G.MIN))+' min':''}</span></span><span style="display:flex;gap:6px;align-items:center">${v.fms===3?`<button class="btn ghost sm" data-act="recall" data-id="${v.id}">Zurück</button>`:''}<span class="fms f${v.fms}">${v.fms}</span></span></div>`).join('')}`:'');
  if(!m.done){ const free=s.vehicles.filter(v=>G.isFree(v)&&!m.sent.includes(v.id)).map(v=>({v,d:G.km(v.ll,m.ll),iss:G.crewIssue(v)})).sort((a,b)=>(!!a.iss-!!b.iss)||a.d/G.VT[a.v.type].kmh-b.d/G.VT[b.v.type].kmh);
   body+=`<h3 class="sec">Verfügbar <span class="n">${free.length}</span></h3>${free.map(({v,d,iss})=>`<label class="vsel c-${G.VT[v.type].org}${iss?' dis':''}"><input type="checkbox" data-sel="${v.id}" ${sel.has(v.id)?'checked':''} ${iss?'disabled':''}><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.call)}</span><br><span class="t2">${iss?esc(iss):`${esc(G.st(v.st)?.name)} · ${d.toFixed(1)} km · ~${Math.max(1,Math.round(d*1.35/G.VT[v.type].kmh*60))} min`}</span></span><span class="fms f${v.fms}">${v.fms}</span></label>`).join('')||'<p class="empty">Keine freien Einheiten.</p>'}`; } }
 if(tab==='patienten') body+=m.patients.length?m.patients.map((p,i)=>`<div class="card"><h4>Patient ${i+1}${m.explored?': '+esc(p.diag):''}</h4><p>${m.explored?`Fachabteilung ${esc(p.dep)}${p.na?' · Notarzt erforderlich':''}`:'Zustand unbekannt'}</p><div class="ft">${{wait:'Wartet auf Versorgung',transport:'Wird transportiert',done:'Versorgt'}[p.state]}</div></div>`).join(''):'<p class="empty">Keine Patienten gemeldet.</p>';
 if(tab==='funk'){ const calls=new Set(m.sent.map(id=>G.veh(id)?.call)); const l=s.radio.filter(r=>calls.has(r.who)||r.txt.includes(m.addr)||r.txt.includes('Einsatz '+m.nr+' ')).slice().reverse(); body+=l.map(funkRow).join('')||'<p class="empty">Noch kein Funkverkehr.</p>'; }
 if(!m.done) body+=`<div class="foot"><button class="btn ghost" data-act="aao">AAO</button><button class="btn red" data-act="alarm" ${sel.size?'':'disabled'}>${ic('bell')}${sel.size?sel.size+' alarmieren':'Einheiten wählen'}</button></div>`;
 return body; };

function funkRow(r){ const s=S(); let acts='';
 if(r.req&&r.req.startsWith('hosp:')){ const v=G.veh(r.req.slice(5)); if(v&&v.patient){ const ok=s.hospitals.map(h=>({h,d:G.km(v.ll,h.ll),fit:h.dep.includes(v.patient.dep)})).sort((a,b)=>(b.fit-a.fit)||a.d-b.d);
  acts=`<div class="btns" style="margin-top:8px">${ok.slice(0,4).map(({h,d,fit})=>`<button class="btn ${fit?'ghost':'ghost'} sm" data-act="hosp" data-v="${v.id}" data-h="${h.id}" ${fit?'':'style="opacity:.6"'}>${ic('hosp',15)}${esc(h.name)} · ${d.toFixed(1)} km${fit?'':' · ohne '+esc(v.patient.dep)}${h.own?' · eigene':''}</button>`).join('')}</div>`; } }
 if(r.req&&r.req.startsWith('cell:')){ const v=G.veh(r.req.slice(5)); if(v){ const pws=s.stations.filter(x=>x.type==='pw'||x.type==='bepo').map(x=>({x,d:G.km(v.ll,x.ll)})).sort((a,b)=>a.d-b.d);
  acts=`<div class="btns" style="margin-top:8px">${pws.map(({x,d})=>`<button class="btn ghost sm" data-act="cell" data-v="${v.id}" data-s="${x.id}">${ic('shield',15)}${esc(x.name)} · ${d.toFixed(1)} km${x.ext.includes('Zellentrakt')?' · Zellen':''}</button>`).join('')||'<span class="t2">Keine Polizeiwache vorhanden</span>'}</div>`; } }
 if(r.req&&r.req.startsWith('nachf:')) acts=`<div class="btns" style="margin-top:8px"><button class="btn sm" data-act="nachf" data-r="${r.id}" data-m="${r.req.slice(6)}">Einsatz öffnen</button></div>`;
 return `<div class="row" style="align-items:start"><span class="fms f${r.f}">${r.f}</span><span><span class="t1" style="font-size:14px">${esc(r.who)}</span><br><span style="font-size:14px;color:#3f3f46">${esc(r.txt)}</span>${acts}</span><span class="t2">${r.t}</span></div>`; }
V.funk=()=>{ const s=S(); $('sTitle').textContent='Funk'; $('sSub').textContent='Statusmeldungen und Sprechwünsche'; const l=s.radio.slice().reverse(), req=l.filter(r=>r.req);
 return (req.length?`<h3 class="sec" style="margin-top:0">Sprechwünsche <span class="n">${req.length}</span></h3><div class="card soft" style="padding:0 12px">${req.map(funkRow).join('')}</div>`:'')+`<h3 class="sec">Verlauf</h3>${l.filter(r=>!r.req).slice(0,80).map(funkRow).join('')||'<p class="empty">Noch kein Funkverkehr.</p>'}`; };

V.wachen=()=>{ const s=S(); $('sTitle').textContent='Wachen'; $('sSub').textContent=s.stations.length+' Standorte'; $('sTools').innerHTML=`<button class="hb" data-act="build" aria-label="Neue Wache bauen">${ic('plus')}</button>`;
 const l=s.stations.filter(x=>filt==='alle'||STATION_TYPES[x.type].org===filt);
 return chips()+`<div class="grid">${l.map(x=>{const t=STATION_TYPES[x.type],vs=s.vehicles.filter(v=>v.st===x.id),ps=s.people.filter(p=>p.st===x.id);return`<button class="vt c-${t.org}" data-open="wache" data-id="${x.id}"><span class="hd"><span class="dot"></span><span class="t1">${esc(x.name)}</span></span><span class="t2">${t.name}</span><span class="lv">${Array.from({length:t.max},(_,i)=>`<i class="${i<x.lvl?'on':''}"></i>`).join('')}</span><span class="t2">Stufe ${x.lvl}/${t.max}${t.slots?` · ${vs.length}/${G.slotsOf(x)} Stellplätze`:''}${t.staff?` · ${ps.length}/${G.staffCap(x)} Personal`:''}</span></button>`}).join('')||'<p class="empty">Noch keine Wache gebaut.</p>'}</div>
 <h3 class="sec">Krankenhäuser</h3>${s.hospitals.map(h=>`<button class="row" data-open="klinik" data-id="${h.id}" style="--c:var(--red)"><span class="dot"></span><span><span class="t1">${esc(h.name)}</span><br><span class="t2">${h.dep.join(', ')}</span></span><span class="t2">${h.own?'Eigene':'Öffentlich'}</span></button>`).join('')}`; };
V.klinik=()=>{ const h=S().hospitals.find(x=>x.id===cur); if(!h) return null; if(h.own){ go('wache',h.id); return V.wache(); } $('sTitle').textContent=h.name; $('sSub').textContent='Öffentliches Krankenhaus';
 return `<div class="card"><h4>Fachabteilungen</h4><div class="ext" style="margin-top:8px">${h.dep.map(d=>`<span class="on">${esc(d)}</span>`).join('')}</div></div><p class="t2">Patienten, deren Fachabteilung hier fehlt, sollten in eine andere Klinik. In eine eigene Klinik gibt es 50 % mehr Vergütung.</p>`; };
V.wache=()=>{ const s=S(),x=G.st(cur); if(!x) return null; const t=STATION_TYPES[x.type]; $('sTitle').innerHTML=esc(x.name)+edit('renSt',x.id); $('sSub').textContent=t.name+(t.staff?' · '+s.people.filter(p=>p.st===x.id).length+' Personal':'');
 const T=[['info','Übersicht']]; if(t.slots) T.push(['veh','Fahrzeuge']); if(t.staff) T.push(['staff','Personal']); if(t.ext.length) T.push(['ext',x.type==='kh'?'Abteilungen':'Erweiterungen']);
 let b=tabs(T); const vs=s.vehicles.filter(v=>v.st===x.id), ps=s.people.filter(p=>p.st===x.id);
 if(tab==='info'){ b+=`<div class="card c-${t.org}"><h4>Ausbaustufe ${x.lvl} von ${t.max}</h4><div class="lv">${Array.from({length:t.max},(_,i)=>`<i class="${i<x.lvl?'on':''}"></i>`).join('')}</div>
  <div class="kv" style="margin-top:10px">${t.slots?`<span>Stellplätze</span><span>${vs.length} / ${G.slotsOf(x)}</span>`:''}${t.staff?`<span>Personal</span><span>${ps.length} / ${G.staffCap(x)}</span>`:''}${t.delay?`<span>Ausrückzeit Ehrenamt</span><span>~${Math.round(t.delay*.6*10/60*10)/10} min</span>`:''}<span>Laufende Kosten</span><span>${eur(t.price*.002*x.lvl)} / Tag</span></div></div>
  <div class="btns">${x.lvl<t.max?`<button class="btn" data-act="up" data-id="${x.id}">${ic('up')}Ausbauen · ${mio(G.upCost(x))}</button>`:''}${t.slots?`<button class="btn ghost" data-act="buyAt" data-id="${x.id}">${ic('truck')}Fahrzeug kaufen</button>`:''}${t.staff?`<label class="btn ghost" style="gap:10px"><input type="checkbox" data-act="autohire" data-id="${x.id}" ${x.autoHire!==false?'checked':''}>Auto-Personal</label>`:''}<button class="btn ghost" data-act="sellSt" data-id="${x.id}">${ic('trash')}Verkaufen</button></div>`;
  if(['sfw','srd','spol'].includes(x.type)) b+=`<p class="t2" style="margin-top:12px">Mit dieser Schule dauern Lehrgänge für ${ORG[t.org]} halb so lang und kosten weniger.</p>`; }
 if(tab==='veh') b+=vs.map(v=>`<button class="row c-${t.org}" data-open="fahrzeug" data-id="${v.id}"><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.name)}</span><br><span class="t2">${esc(v.call)}</span></span><span class="fms f${v.fms}">${v.fms}</span></button>`).join('')+`<div style="margin-top:12px"><button class="btn" data-act="buyAt" data-id="${x.id}" ${vs.length>=G.slotsOf(x)?'disabled':''}>${ic('plus')}Fahrzeug kaufen</button></div>`;
 if(tab==='staff') b+=ps.map(personRow).join('')||'<p class="empty">Kein Personal. Stelle über „Personal → Bewerber“ ein.</p>';
 if(tab==='ext') b+=`<div style="display:flex;flex-direction:column;gap:8px">${t.ext.map(([n,p])=>{const has=x.ext.includes(n);return`<div class="row"><span class="fms" style="background:${has?'#16a34a':'#d4d4d8'}">${has?ic('check',14):''}</span><span><span class="t1" style="font-size:14px">${esc(n)}</span><br><span class="t2">${has?'Vorhanden':'Schaltet neue Fahrzeuge und Einsätze frei'}</span></span>${has?'':`<button class="btn sm" data-act="ext" data-id="${x.id}" data-n="${esc(n)}">${p?mio(p):'Gratis'}</button>`}</div>`}).join('')}</div>`;
 return b; };

V.fuhrpark=()=>{ const s=S(); $('sTitle').textContent='Fuhrpark'; $('sSub').textContent=`${s.vehicles.length} Fahrzeuge · ${VEHICLES.length} Typen`;
 let b=tabs([['mine','Meine Fahrzeuge'],['shop','Fahrzeug kaufen']]);
 if(tab==='mine'){ const l=s.vehicles.filter(v=>(filt==='alle'||G.VT[v.type].org===filt)&&(!q||(v.name+' '+v.call+' '+v.type).toLowerCase().includes(q.toLowerCase()))).sort((a,b)=>a.st.localeCompare(b.st)||a.call.localeCompare(b.call));
  b+=`<input class="search" id="q" type="search" placeholder="Suchen: Name, Funkrufname, Typ" value="${esc(q)}">`+chips()+(l.map(v=>`<button class="row c-${G.VT[v.type].org}" data-open="fahrzeug" data-id="${v.id}"><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.name)}</span><br><span class="t2">${esc(v.call)} · ${esc(G.st(v.st)?.name)}</span></span><span class="fms f${v.fms}">${v.fms}</span></button>`).join('')||'<p class="empty">Keine Fahrzeuge.</p>'); }
 if(tab==='shop'){ const l=VEHICLES.filter(v=>(filt==='alle'||v[2]===filt)&&(!q||(v[0]+' '+v[1]+' '+v[3]).toLowerCase().includes(q.toLowerCase())));
  b+=`<input class="search" id="q" type="search" placeholder="Suchen: HLF, Drehleiter, SEK …" value="${esc(q)}">`+chips()+`<div class="grid">${l.map(v=>{const lk=s.level<v[7];return`<button class="vt c-${v[2]}" data-act="buy" data-t="${esc(v[0])}" style="${lk?'opacity:.55':''}"><span class="hd"><span class="ub">${esc(v[0])}</span><span class="t2" style="margin-left:auto">${esc(v[3])}</span></span><span class="t2">${esc(v[1])}</span><span class="t2">Besatzung ${v[4]?v[4]+(v[5]>v[4]?'–'+v[5]:''):'keine (Abrollbehälter/Anhänger)'}${v[9]?' · '+esc(v[9]):''}</span>${lk?`<span class="lk">Ab Level ${v[7]}</span>`:v[8]?`<span class="lk">${esc(reqText(v[8]))}</span>`:''}<span class="pr">ab ${eur(v[6])}</span></button>`}).join('')}</div>`; }
 return b; };
function reqText(r){ const [k,v]=r.split(':'); return k==='ext'?'Erweiterung '+v:k==='st'?'Wache '+STATION_TYPES[v].name:'Benötigt '+v+' an der Wache'; }
V.kauf=()=>{ const s=S(),vt=G.VT[buyType]; if(!vt) return null; $('sTitle').textContent='Fahrzeug kaufen'; $('sSub').textContent=vt.name;
 const hosts=s.stations.filter(x=>G.hostOk(x,vt)); if(!buySt||!hosts.find(h=>h.id===buySt)) buySt=(hosts.find(h=>!G.reqMissing(h,buyType))||hosts[0])?.id; const stn=G.st(buySt);
 const err=stn?G.reqMissing(stn,buyType):'Keine passende Wache. Baue zuerst eine '+(GROUP_HOST[vt.group]?GROUP_HOST[vt.group].map(k=>STATION_TYPES[k].name).join(' oder '):'Wache für '+ORG[vt.org])+'.';
 const M_=MODULES[vt.org], total=vt.price+[...mods].reduce((a,k)=>a+M_[k][1],0);
 return `<button class="btn ghost sm" data-act="back" style="margin-bottom:12px">${ic('back',15)}Zurück</button>
 <div class="card c-${vt.org}" style="display:flex;gap:12px;align-items:center"><span class="ub" style="height:34px;font-size:14px">${esc(vt.short)}</span><span><b>${esc(vt.name)}</b><br><span class="t2">${esc(vt.group)} · Besatzung ${vt.crewMin||'keine'}${vt.crewMax>vt.crewMin?'–'+vt.crewMax:''}${vt.course?' · Pflicht: '+esc(vt.course):''} · ${vt.kmh} km/h</span></span></div>
 <label class="field"><span>Wache</span><select id="bSt">${hosts.map(h=>`<option value="${h.id}" ${h.id===buySt?'selected':''}>${esc(h.name)}</option>`).join('')||'<option>Keine passende Wache</option>'}</select></label>
 <label class="field"><span>Fahrzeugname</span><input id="bName" maxlength="30" value="${esc(vt.short)}"></label>
 <label class="field"><span>Funkrufname</span><input id="bCall" maxlength="40" value="${esc(stn?G.nextCall(stn,buyType):'')}"></label>
 ${vt.crewMin?`<div class="card soft"><h4 style="text-align:center;margin-bottom:10px">Erweiterungsslots</h4><div class="slots">${M_.map(([n,p],k)=>`<button class="slot" data-mod="${k}" aria-pressed="${mods.has(k)}">${esc(n)}<span class="p">${eur(p)}</span></button>`).join('')}</div></div>`:''}
 ${err?`<div class="card" style="background:#fffbeb;border-color:#fde68a"><p style="color:#92400e">${esc(err)}</p></div>`:''}
 <p style="text-align:center;font-weight:800;font-size:17px;margin:14px 0 0">Gesamtpreis: ${eur(total)}</p>
 <div class="foot"><button class="btn" data-act="doBuy" ${err||s.cash<total?'disabled':''}>${ic('truck')}${s.cash<total?'Nicht genug Geld':'Fahrzeug kaufen'}</button></div>`; };
V.fahrzeug=()=>{ const s=S(),v=G.veh(cur); if(!v) return null; const vt=G.VT[v.type],x=G.st(v.st); $('sTitle').innerHTML=esc(v.name)+edit('renV',v.id); $('sSub').textContent=vt.name;
 const crew=(v.crew||[]).map(G.person).filter(Boolean), iss=G.crewIssue(v), m=v.mission&&G.mission(v.mission);
 return `<div class="card c-${vt.org}"><div class="kv"><span>Funkrufname</span><span>${esc(v.call)} ${edit('renCall',v.id)}</span><span>Status</span><span><span class="fms f${v.fms}" style="vertical-align:-7px">${v.fms}</span> ${G.FMS_T[v.fms]}</span><span>Wache</span><span>${esc(x?.name)}</span><span>Höchstgeschwindigkeit</span><span>${vt.kmh} km/h</span><span>Besatzung</span><span>${vt.crewMin||'keine'}${vt.course?' · '+esc(vt.course):''}</span>${v.mods.length?`<span>Ausstattung</span><span>${v.mods.map(esc).join(', ')}</span>`:''}${m?`<span>Einsatz</span><span>${esc(m.explored?m.name:'Unklare Lage')}</span>`:''}</div>
 ${iss&&G.isFree(v)?`<div class="ft" style="color:#b45309">${esc(iss)}</div>`:''}</div>
 ${crew.length?`<h3 class="sec">Besatzung</h3>${crew.map(personRow).join('')}`:''}
 <div class="btns" style="margin-top:12px">${m?`<button class="btn" data-open="einsatz" data-id="${m.id}">Zum Einsatz</button>`:''}${v.fms===2?`<button class="btn ghost" data-act="fms6" data-id="${v.id}">Außer Dienst (6)</button>`:''}${v.fms===6?`<button class="btn green" data-act="fms2" data-id="${v.id}">Wieder einsatzbereit</button>`:''}${(v.fms===2||v.fms===6)?`<button class="btn ghost" data-act="moveV" data-id="${v.id}">${ic('swap')}Verlegen</button><button class="btn ghost" data-act="sellV" data-id="${v.id}">${ic('trash')}Verkaufen</button>`:''}</div>`; };

function personRow(p){ return `<button class="row c-${p.org}" data-open="person" data-id="${p.id}" style="align-items:start"><span class="dot" style="margin-top:6px"></span><span><span class="t1" style="font-size:14px">${esc(p.name)}</span><br><span class="t2">${esc(G.st(p.st)?.name||'Ohne Wache')}${p.busy?' · im Einsatz':''}${p.training?' · im Lehrgang '+esc(p.training.course):''}</span><div class="ext" style="margin-top:6px">${p.courses.map(c=>`<span class="on">${esc(c)}</span>`).join('')}</div></span><span class="t2">${ic('back',14).replace('M15 5l-7 7 7 7','M9 5l7 7-7 7')}</span></button>`; }
V.personal=()=>{ const s=S(); $('sTitle').textContent='Personal'; $('sSub').textContent=`${s.people.length} Einsatzkräfte · Gehälter ${eur(s.people.reduce((a,p)=>a+SALARY[p.org],0))} im Monat`;
 let b=tabs([['staff','Mitarbeiter'],['apply','Bewerber'],['train','Lehrgänge']]);
 if(tab==='staff'){ const l=s.people.filter(p=>(filt==='alle'||p.org===filt)&&(!q||(p.name+' '+p.courses.join(' ')+' '+(G.st(p.st)?.name||'')).toLowerCase().includes(q.toLowerCase())));
  b+=`<input class="search" id="q" type="search" placeholder="Suchen: Name, Lehrgang, Wache" value="${esc(q)}">`+chips()+(l.slice(0,150).map(personRow).join('')||'<p class="empty">Kein Personal.</p>')+(l.length>150?`<p class="t2">${l.length-150} weitere, bitte Suche nutzen.</p>`:''); }
 if(tab==='apply'){ const l=s.applicants.filter(a=>filt==='alle'||a.org===filt); b+=chips()+`<p class="t2" style="margin:0 0 8px">Einstellung kostet 1.500 €. Neue Bewerbungen kommen laufend nach.</p>`+(l.map(a=>{ const hosts=s.stations.filter(x=>STATION_TYPES[x.type].org===a.org&&STATION_TYPES[x.type].staff);
   return `<div class="row c-${a.org}" style="align-items:start"><span class="dot" style="margin-top:6px"></span><span><span class="t1" style="font-size:14px">${esc(a.name)}</span><br><span class="t2">${ORG[a.org]} · ${eur(SALARY[a.org])} im Monat</span><div class="ext" style="margin-top:6px">${a.courses.map(c=>`<span class="on">${esc(c)}</span>`).join('')}</div></span><span>${hosts.length?`<select data-hire="${a.id}" class="btn ghost sm" style="max-width:160px"><option value="">Einstellen …</option>${hosts.map(h=>`<option value="${h.id}">${esc(h.name)}</option>`).join('')}</select>`:'<span class="t2">Keine Wache</span>'}</span></div>`; }).join('')||'<p class="empty">Gerade keine Bewerbungen.</p>'); }
 if(tab==='train'){ const opts=[...new Set(s.people.flatMap(p=>G.courseFor(p)))]; const c=q&&COURSES.find(x=>x[0]===q)?q:opts[0]; const C=c&&G.COURSE[c];
  b+=opts.length?`<label class="field"><span>Lehrgang</span><select id="tc">${opts.map(o=>`<option ${o===c?'selected':''}>${esc(o)}</option>`).join('')}</select></label>
  <div class="card soft"><div class="kv"><span>Dauer</span><span>${C.min*(G.hasSchool(C.org)?1:2)} Spielminuten${G.hasSchool(C.org)?'':' (ohne Schule doppelt)'}</span><span>Kosten je Person</span><span>${eur(C.cost*(G.hasSchool(C.org)?1:1.5))}</span>${C.pre?`<span>Voraussetzung</span><span>${esc(C.pre)}</span>`:''}</div></div>
  <h3 class="sec">Teilnehmer wählen <span class="n">${selP.size} gewählt</span></h3>${s.people.filter(p=>G.courseFor(p).includes(c)).map(p=>`<label class="vsel c-${p.org}${p.busy||p.training?' dis':''}"><input type="checkbox" data-selp="${p.id}" ${selP.has(p.id)?'checked':''} ${p.busy||p.training?'disabled':''}><span class="dot"></span><span><span class="t1" style="font-size:14px">${esc(p.name)}</span><br><span class="t2">${esc(G.st(p.st)?.name||'')}${p.training?' · im Lehrgang':p.busy?' · im Einsatz':''}</span></span><span></span></label>`).join('')}
  <div class="foot"><button class="btn" data-act="train" data-c="${esc(c)}" ${selP.size?'':'disabled'}>${ic('school')}Lehrgang starten${selP.size?' · '+eur(C.cost*(G.hasSchool(C.org)?1:1.5)*selP.size):''}</button></div>`:'<p class="empty">Gerade kann niemand einen Lehrgang besuchen.</p>'; }
 return b; };
V.person=()=>{ const s=S(),p=G.person(cur); if(!p) return null; $('sTitle').innerHTML=esc(p.name)+edit('renP',p.id); $('sSub').textContent=ORG[p.org];
 const hosts=s.stations.filter(x=>(STATION_TYPES[x.type].org===p.org||(p.courses.includes('Pilot (Hubschrauber)')&&['lrs','phs'].includes(x.type)))&&STATION_TYPES[x.type].staff);
 return `<div class="card c-${p.org}"><div class="kv"><span>Wache</span><span>${esc(G.st(p.st)?.name||'Ohne Wache')}</span><span>Gehalt</span><span>${eur(SALARY[p.org])} im Monat</span><span>Status</span><span>${p.busy?'Im Einsatz':p.training?'Lehrgang '+esc(p.training.course)+' bis '+G.clockStr(p.training.until):'Verfügbar'}</span></div></div>
 <h3 class="sec">Ausbildung</h3><div class="ext">${p.courses.map(c=>`<span class="on">${esc(c)}</span>`).join('')}</div>
 ${G.courseFor(p).length&&!p.training?`<h3 class="sec">Lehrgang belegen</h3><div class="ext">${G.courseFor(p).map(c=>`<button class="off" data-act="train1" data-c="${esc(c)}" data-id="${p.id}">+ ${esc(c)}</button>`).join('')}</div>`:''}
 <label class="field" style="margin-top:16px"><span>Wache wechseln</span><select data-act="transfer" data-id="${p.id}">${hosts.map(h=>`<option value="${h.id}" ${h.id===p.st?'selected':''}>${esc(h.name)}</option>`).join('')}</select></label>
 <div class="btns"><button class="btn ghost" data-act="renP" data-id="${p.id}">${ic('edit')}Umbenennen</button><button class="btn ghost" data-act="fireP" data-id="${p.id}">${ic('trash')}Entlassen</button></div>`; };
V.stats=()=>{ const s=S(); $('sTitle').textContent='Statistik'; $('sSub').textContent=s.name+' · '+s.city.name; const d=s.stats.done;
 const tot=d.fw+d.rd+d.pol||1; const bar=(n,c)=>`<div style="display:grid;grid-template-columns:130px minmax(0,1fr) 50px;gap:10px;align-items:center;margin:6px 0"><span class="t2">${ORG[c]}</span><span class="prog c-${c}" style="margin:0;height:10px"><i style="width:${n/tot*100}%"></i></span><b style="text-align:right">${n}</b></div>`;
 return `<div class="grid" style="margin-bottom:12px">${[['Einsätze erledigt',d.fw+d.rd+d.pol],['Einnahmen',mio(s.stats.earned)],['Ausgaben',mio(s.stats.spent)],['Patienten transportiert',s.stats.patients],['Festnahmen übergeben',s.stats.prisoners],['Spieltag',G.day(s.clock)]].map(([k,v])=>`<div class="card" style="margin:0"><span class="t2">${k}</span><div style="font-size:24px;font-weight:800">${v}</div></div>`).join('')}</div>
 <div class="card"><h4>Einsätze nach Organisation</h4>${bar(d.fw,'fw')}${bar(d.rd,'rd')}${bar(d.pol,'pol')}</div>
 <div class="card"><h4>Bestand</h4><div class="kv"><span>Wachen</span><span>${s.stations.length}</span><span>Fahrzeuge</span><span>${s.vehicles.length}</span><span>Personal</span><span>${s.people.length}</span><span>Level</span><span>${s.level} (${Math.round(s.xp)} / ${G.xpNeed(s.level)} XP)</span></div></div>`; };


V.sandbox=()=>{ const s=S(); if(s.mode!=='sandbox') return null; $('sTitle').textContent='Sandkasten'; $('sSub').textContent='Werkzeuge ohne Grenzen';
 const rate=s.settings.spawnRate??1; const B=(act,i,t,d)=>`<button class="row" data-act="${act}" style="--c:#18181b"><span class="tile" style="margin:0;width:36px;height:36px;background:var(--s2)">${ic(i,18)}</span><span><span class="t1" style="font-size:14px">${t}</span><br><span class="t2">${d}</span></span><span></span></button>`;
 return `<div class="card"><h4>Notruf-Häufigkeit</h4><div class="seg" style="margin-top:8px;flex-wrap:wrap">${[[0,'Aus'],[.5,'Wenig'],[1,'Normal'],[2,'Viel'],[4,'Chaos']].map(([v,n])=>`<button data-act="rate" data-v="${v}" aria-pressed="${rate===v}">${n}</button>`).join('')}</div><div class="ft">Bei „Chaos“ kommen Notrufe auch über die normale Obergrenze hinaus.</div></div>
 <div class="card"><h4>Spielgeschwindigkeit</h4><div class="seg" style="margin-top:8px">${[1,2,4,8].map(x=>`<button data-act="speed" data-v="${x}" aria-pressed="${s.settings.speed===x&&!G.paused}">${x}×</button>`).join('')}<button data-act="speed" data-v="0" aria-pressed="${G.paused}">Pause</button></div></div>
 <div class="card" style="padding:4px 14px">${B('sbPick','bolt','Einsatz auslösen','Einen der '+G.MISSIONS.length+' Einsätze gezielt starten')}${B('sbFinish','check','Alle Einsätze abschließen','Offene Einsätze sofort beenden und auszahlen')}${B('sbRecall','home','Alle Fahrzeuge zurück','Sofort Status 2 auf der Wache')}${B('sbStaff','users','Personal auffüllen','Alle Wachen voll besetzen')}${B('sbCourses','school','Alle Lehrgänge','Jeder Mitarbeiter bekommt alle Lehrgänge seiner Organisation')}${B('sbMax','up','Alle Wachen voll ausbauen','Höchste Stufe und alle Erweiterungen')}</div>
 <p class="t2">Geld, Level und Lehrgangszeiten spielen im Sandkasten keine Rolle. Bauen, Kaufen und Ausbauen ist kostenlos.</p>`; };
V.sbpick=()=>{ const s=S(); $('sTitle').textContent='Einsatz auslösen'; $('sSub').textContent='Tippe einen Einsatz an, er startet sofort';
 const l=G.MISSIONS.filter(m=>(filt==='alle'||m.org===filt)&&(!q||(m.name+' '+m.kw).toLowerCase().includes(q.toLowerCase())));
 return `<button class="btn ghost sm" data-act="sbBack" style="margin-bottom:12px">${ic('back',15)}Zurück</button><input class="search" id="q" type="search" placeholder="Suchen: Wohnungsbrand, VU, SEK …" value="${esc(q)}">`+chips()+`<p class="t2" style="margin:0 0 6px">${l.length} Einsätze</p>`+
  l.slice(0,120).map(m=>`<button class="row c-${m.org}" data-act="sbSpawn" data-t="${m.id}"><span class="dot"></span><span><span class="t1" style="font-size:14px">${esc(m.name)}</span><br><span class="t2"><span class="kw">${esc(m.kw)}</span>${Object.entries(m.need).map(([k,n])=>n+'× '+ROLES[k][0]).join(', ')}</span></span><span class="t2">${eur(m.reward)}</span></button>`).join('')+(l.length>120?`<p class="t2">${l.length-120} weitere, bitte Suche nutzen.</p>`:''); };

/* ---------- Bauen ---------- */
function buildDlg(){ const s=S(); dlg(`<h2>Neue Wache bauen</h2><p class="lead">Typ wählen, dann den Standort auf der Karte antippen. Kontostand ${mio(s.cash)}.</p>
 ${Object.entries(STATION_TYPES).map(([k,t])=>{ const err=G.canBuild(k); return `<button class="row c-${t.org}" data-k="${k}" ${err?'style="opacity:.5"':''}><span class="dot"></span><span><span class="t1">${t.name}</span><br><span class="t2">${t.desc}${err?' · <b style="color:#b45309">'+err+'</b>':''}</span></span><span class="t1" style="font-size:14px;white-space:nowrap">${mio(t.price)}</span></button>`; }).join('')}
 <div style="margin-top:12px"><button class="btn ghost" id="bX" style="width:100%">Abbrechen</button></div>`);
 $('bX').onclick=closeDlg; $('dlgBox').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ const err=G.canBuild(b.dataset.k); if(err){ toast(err); return; } closeDlg(); placeStation(b.dataset.k); }); }

/* ---------- Aktionen ---------- */
$('sheet').addEventListener('click',async e=>{
 const f=e.target.closest('[data-f]'); if(f){ filt=f.dataset.f; render(true); return; }
 const t=e.target.closest('[data-tab]'); if(t){ tab=t.dataset.tab; q=''; render(true); return; }
 const o=e.target.closest('[data-open]'); if(o&&!e.target.closest('[data-act]')){ open(o.dataset.open,o.dataset.id); return; }
 const md=e.target.closest('[data-mod]'); if(md){ const k=+md.dataset.mod; mods.has(k)?mods.delete(k):mods.add(k); keepForm(); render(true); restoreForm(); return; }
 const a=e.target.closest('[data-act]'); if(!a||a.tagName==='SELECT'||a.type==='checkbox') return; const act=a.dataset.act, id=a.dataset.id, s=S();
 const m=view==='einsatz'?G.mission(cur):null;
 if(act==='aao'&&m){ const r=G.aao(m); r.ids.forEach(i=>sel.add(i)); tab='einheiten'; render(true); if(r.missing.length) toast('Es fehlen: '+r.missing.map(([k,n])=>n+'× '+ROLES[k][0]).join(', ')); return; }
 if(act==='alarm'&&m&&sel.size){ const ids=[...sel]; sel.clear(); await G.alarm(m.id,ids); toast(ids.length+' Einheit'+(ids.length>1?'en':'')+' alarmiert'); render(true); M.sync(H); return; }
 if(act==='recall') { G.recall(id); render(true); return; }
 if(act==='hosp'){ await G.toHospital(a.dataset.v,a.dataset.h); render(true); badges(); return; }
 if(act==='cell'){ await G.toCell(a.dataset.v,a.dataset.s); render(true); badges(); return; }
 if(act==='nachf'){ G.ackNachf(a.dataset.r); open('einsatz',a.dataset.m); badges(); return; }
 if(act==='build'){ buildDlg(); return; }
 if(act==='rate'){ s.settings.spawnRate=+a.dataset.v; G.save(); render(true); toast('Notruf-Häufigkeit geändert'); return; }
 if(act==='speed'){ const v=+a.dataset.v; if(v===0) G.paused=true; else { G.paused=false; s.settings.speed=v; } G.save(); hud(); render(true); return; }
 if(act==='sbPick'){ view='sbpick'; filt='alle'; q=''; render(true); return; }
 if(act==='sbBack'){ view='sandbox'; render(true); return; }
 if(act==='sbSpawn'){ if(!s.stations.some(x=>HOSTS[STATION_TYPES[x.type].org].includes(x.type))){ toast('Baue zuerst eine Wache'); return; } const m=G.spawn(true,+a.dataset.t); if(m){ toast('Einsatz gestartet: '+m.name); open('einsatz',m.id); } return; }
 if(act==='sbFinish'){ G.sbFinishAll(); toast('Alle Einsätze abgeschlossen'); M.sync(H); render(true); return; }
 if(act==='sbRecall'){ G.sbRecallAll(); toast('Alle Fahrzeuge auf der Wache'); M.sync(H); badges(); render(true); return; }
 if(act==='sbStaff'){ const n=G.sbFillStaff(); toast(n+' Mitarbeiter eingestellt'); render(true); return; }
 if(act==='sbCourses'){ G.sbAllCourses(); toast('Alle Lehrgänge vergeben'); render(true); return; }
 if(act==='sbMax'){ G.sbMaxStations(); toast('Alle Wachen voll ausgebaut'); render(true); return; }

 if(act==='up'){ tryDo(()=>{ G.upgrade(id); toast('Ausgebaut auf Stufe '+G.st(id).lvl); }); render(true); hud(); return; }
 if(act==='ext'){ tryDo(()=>{ G.buildExt(id,a.dataset.n); toast(a.dataset.n+' gebaut'); }); render(true); hud(); return; }
 if(act==='sellSt'){ const x=G.st(id); if(await confirmDlg('Wache verkaufen?',`${x.name} wird abgerissen. Du bekommst 40 % des Baupreises zurück, Fahrzeuge werden verschrottet.`,'Verkaufen',true)){ tryDo(()=>{ G.sellStation(id); go('wachen'); M.sync(H); }); hud(); } return; }
 if(act==='buyAt'){ buySt=id; view='fuhrpark'; tab='shop'; filt=STATION_TYPES[G.st(id).type].org; q=''; render(true); return; }
 if(act==='buy'){ buyType=a.dataset.t; mods.clear(); view='kauf'; render(true); return; }
 if(act==='back'){ view='fuhrpark'; tab='shop'; render(true); return; }
 if(act==='doBuy'){ tryDo(()=>{ const v=G.buyVehicle($('bSt').value,buyType,{name:$('bName').value.trim(),call:$('bCall').value.trim(),mods:[...mods].map(k=>MODULES[G.VT[buyType].org][k])}); toast(v.name+' gekauft · '+v.call); mods.clear(); view='fuhrpark'; tab='shop'; render(true); }); hud(); return; }
 if(act==='renSt'){ const x=G.st(id); const n=await ask('Wache umbenennen','Name der Wache',x.name); if(n){ G.renameStation(id,n); M.sync(H); } render(true); return; }
 if(act==='renV'){ const v=G.veh(id); const n=await ask('Fahrzeug umbenennen','Fahrzeugname',v.name,30); if(n) G.renameVehicle(id,n,null); render(true); M.sync(H); return; }
 if(act==='renCall'){ const v=G.veh(id); const n=await ask('Funkrufname ändern','Funkrufname',v.call,40); if(n) G.renameVehicle(id,null,n); render(true); return; }
 if(act==='renP'){ const p=G.person(id); const n=await ask('Mitarbeiter umbenennen','Vor- und Nachname',p.name,40); if(n) G.renamePerson(id,n); render(true); return; }
 if(act==='fms6'){ tryDo(()=>G.setFms6(id,true)); render(true); return; }
 if(act==='fms2'){ tryDo(()=>G.setFms6(id,false)); render(true); return; }
 if(act==='sellV'){ const v=G.veh(id); if(await confirmDlg('Fahrzeug verkaufen?',`${v.name} (${v.call}) wird für ${eur(G.VT[v.type].price*.4)} verkauft.`,'Verkaufen',true)){ tryDo(()=>{ G.sellVehicle(id); go('fuhrpark'); }); hud(); } return; }
 if(act==='moveV'){ const v=G.veh(id); const hosts=s.stations.filter(x=>x.id!==v.st&&G.hostOk(x,G.VT[v.type])); if(!hosts.length){ toast('Keine andere passende Wache'); return; }
  dlg(`<h2>Fahrzeug verlegen</h2><p class="lead">${esc(v.name)} an eine andere Wache verlegen. Den Funkrufnamen kannst du danach anpassen.</p>${hosts.map(h=>`<button class="row" data-h="${h.id}"><span class="dot" style="--c:var(--${G.VT[v.type].org})"></span><span><span class="t1">${esc(h.name)}</span><br><span class="t2">${esc(G.reqMissing(h,v.type)||'Platz frei')}</span></span><span></span></button>`).join('')}<div style="margin-top:12px"><button class="btn ghost" id="mX" style="width:100%">Abbrechen</button></div>`);
  $('mX').onclick=closeDlg; $('dlgBox').querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{ tryDo(()=>{ G.moveVehicle(id,b.dataset.h); toast('Verlegt nach '+G.st(b.dataset.h).name); }); closeDlg(); render(true); }); return; }
 if(act==='fireP'){ const p=G.person(id); if(await confirmDlg('Mitarbeiter entlassen?',p.name+' verlässt deine Leitstelle.','Entlassen',true)){ tryDo(()=>{ G.fire(id); go('personal'); }); } return; }
 if(act==='train'){ tryDo(()=>{ G.train([...selP],a.dataset.c); toast(selP.size+' Teilnehmer im Lehrgang '+a.dataset.c); selP.clear(); }); render(true); hud(); return; }
 if(act==='train1'){ tryDo(()=>{ G.train([id],a.dataset.c); toast('Lehrgang '+a.dataset.c+' gestartet'); }); render(true); hud(); return; }
});
$('sheet').addEventListener('change',e=>{ const el=e.target;
 if(el.dataset.sel){ el.checked?sel.add(el.dataset.sel):sel.delete(el.dataset.sel); const b=$('sBody').querySelector('[data-act=alarm]'); if(b){ b.disabled=!sel.size; b.innerHTML=ic('bell')+(sel.size?sel.size+' alarmieren':'Einheiten wählen'); } return; }
 if(el.dataset.selp){ el.checked?selP.add(el.dataset.selp):selP.delete(el.dataset.selp); render(true); return; }
 if(el.dataset.hire&&el.value){ tryDo(()=>{ G.hire(el.dataset.hire,el.value); toast('Eingestellt: '+G.person(el.dataset.hire).name); }); render(true); hud(); return; }
 if(el.dataset.act==='transfer'){ tryDo(()=>{ G.transfer(el.dataset.id,el.value); toast('Wache gewechselt'); }); render(true); return; }
 if(el.dataset.act==='autohire'){ G.st(el.dataset.id).autoHire=el.checked; G.save(); return; }
 if(el.id==='tc'){ q=el.value; selP.clear(); render(true); return; }
 if(el.id==='bSt'){ buySt=el.value; keepForm(); render(true); restoreForm(true); return; }
});
let formTmp=null; function keepForm(){ formTmp={n:$('bName')?.value,c:$('bCall')?.value}; } function restoreForm(newCall){ if(!formTmp) return; if($('bName')&&formTmp.n!=null) $('bName').value=formTmp.n; if(!newCall&&$('bCall')&&formTmp.c!=null) $('bCall').value=formTmp.c; formTmp=null; }
$('sheet').addEventListener('input',e=>{ if(e.target.id==='q'){ q=e.target.value; const p=e.target.selectionStart; render(true); const n=$('q'); if(n){ n.focus(); n.setSelectionRange(p,p); } } });

/* ---------- Ereignisse aus der Spiellogik ---------- */
let syncAt=0;
G.on((t,d)=>{
 if(t==='tick'){ const now=performance.now(); if(now-syncAt>250){ syncAt=now; M.sync(H); hud(); } if(['einsaetze','einsatz','funk','fahrzeug','wache'].includes(view)&&now-lastR>1000) render(); return; }
 if(t==='mission:new'){ const c=$('call'); c.innerHTML=`<span class="ph">${ic('phone')}</span><span><small>Notruf 112 · ${d.at} Uhr</small><b>${esc(d.addr)}</b></span><span class="go">Annehmen</span>`; c.dataset.m=d.id; c.classList.add('on'); clearTimeout(c._t); c._t=setTimeout(()=>c.classList.remove('on'),7000); gong('call'); badges(); M.sync(H); return; }
 if(t==='mission:done'){ toast(`Einsatz abgeschlossen · +${eur(d.pay)}`); gong('ok'); badges(); M.sync(H); return; }
 if(t==='levelup'){ setTimeout(()=>toast(`Level ${d} erreicht · neue Fahrzeuge und Einsätze freigeschaltet`),400); gong('ok'); return; }
 if(t==='trained'){ toast(`${d.p.name} hat den Lehrgang ${d.c} bestanden`); return; }
 if(t==='radio'){ badges(); return; }
 if(t==='loaded'){ M.clear(); return; }
});
$('call').onclick=()=>{ $('call').classList.remove('on'); open('einsatz',$('call').dataset.m); };

/* ---------- Start ---------- */
M.init($('map'));
renderMenu();
G.loadMissions().then(()=>renderMenu());
M.onReady(()=>{ const l=lastSlot(); let ll=[9.4797,51.3127]; try{ const d=l&&JSON.parse(localStorage.getItem('leitstelle_slot_'+l.slot)); if(d) ll=d.stations[0]?.ll||d.city.ll; }catch(e){} M.startOrbit(ll); });
})();
