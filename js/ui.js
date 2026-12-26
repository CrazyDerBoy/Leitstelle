/* Leitstelle – Oberfläche: Hauptmenü, HUD, Ansichten, Dialoge */
(() => {
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,s)=>`<svg class="i" viewBox="0 0 24 24"${s?` style="width:${s}px;height:${s}px"`:''}>${UI_ICONS[n]}</svg>`;
const eur=REG.cur||(n=>Math.round(n).toLocaleString('de-DE')+' €');
const mio=REG.mio||(n=>Math.abs(n)>=1e6?(n/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})+' Mio €':eur(n));
const kmT=REG.dist||(d=>d.toFixed(1)+' km'), UHR=REG.uhr??' Uhr', tempT=REG.tempT||(t=>String(t).replace('-','−')+' °C'), fmsT=n=>REG.fmsC?REG.fmsC[n]:n;
const OK_=Object.keys(REG.orgs), ORG=Object.fromEntries(OK_.map(o=>[o,REG.orgs[o].n])), ORGI=Object.fromEntries(OK_.map(o=>[o,REG.orgs[o].i]));
const S=()=>G.S;
let tt; function toast(t){ const e=$('toast'); e.textContent=t; e.classList.add('on'); clearTimeout(tt); tt=setTimeout(()=>e.classList.remove('on'),2600); }
const tryDo=f=>{ try{ f(); }catch(e){ toast(e.message); SFX.play('error'); } };

/* ---------- Ton (Klangerzeugung in sound.js) ---------- */
function newMissionSound(m){ if(m.big) return SFX.play('alarm_big',{gap:3000}); if(m.ev) SFX.play('alarm_event',{gap:4000}); if(m.org!=='fw') return SFX.play(REG.alarm?REG.alarm(m.org):'alarm_'+m.org,{gap:700}); const st=S().stations.filter(x=>STATION_TYPES[x.type].org==='fw'&&!G.NOVEH.includes(x.type)).sort((a,b)=>G.km(a.ll,m.ll)-G.km(b.ll,m.ll))[0]; SFX.play(st&&G.VOL.includes(st.type)?'alarm_ff':'alarm_fw',{gap:700}); }
function departSound(d){ const vs=(d.m.sent||[]).slice(-d.n).map(G.veh).filter(Boolean); const org=vs[0]?G.VT[vs[0].type].org:d.m.org; SFX.play('dispatch',{gap:150}); SFX.play(REG.horn?REG.horn(org):'horn_'+org,{delay:.7,dur:3.1,gain:M.map&&M.map.getZoom()>=15?.22:.4,gap:5000}); SFX.play('depart',{delay:.35,gain:.6,gap:1500}); }

/* ---------- Dialoge ---------- */
function dlg(html){ if(!$('dlg').classList.contains('on')) SFX.play('open'); $('dlgBox').innerHTML=html; $('dlg').classList.add('on'); }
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
$('menuBtns').addEventListener('click',e=>{ const b=e.target.closest('[data-m]'); if(!b) return; SFX.play('tap');
 ({cont:()=>{ if(G.load(lastSlot().slot)) enterGame(); },new:()=>wizard(),load:()=>slotsDlg(),settings:()=>settingsDlg(true),about:aboutDlg})[b.dataset.m](); });
function aboutDlg(){ dlg(`<h2>Über das Spiel</h2><p class="lead">Leitstelle ist ein Einzelspieler-Leitstellenspiel von Norvex Studios. Du übernimmst eine Leitstelle für Feuerwehr, Rettungsdienst und Polizei in einer echten deutschen Stadt und steigst vom Disponenten zum Leiter der Leitstelle auf. Dienstgrade richten sich nach dem Bundesland.</p>
 <div class="kv"><span>Fahrzeugtypen</span><span>${VEHICLES.length}</span><span>Einsatzarten</span><span>${G.MISSIONS.length||500}</span><span>Bundesländer</span><span>16</span><span>Wachentypen</span><span>${Object.keys(STATION_TYPES).length}</span><span>Lehrgänge</span><span>${COURSES.length}</span></div>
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
  list(W.res||CITIES.map(c=>({name:c[0],ll:[c[1],c[2]],sub:STATES[c[3]].name,state:c[3]})).sort((a,b)=>a.name.localeCompare(b.name)));
  $('wF').onsubmit=async e=>{ e.preventDefault(); W.q=$('wQ').value.trim(); if(!W.q) return; $('wList').innerHTML='<p class="empty" style="padding:12px">Suche …</p>'; W.res=await G.searchCity(W.q); list(W.res); };
  $('wB').onclick=()=>wizard(1); $('wN').onclick=()=>wizard(3); return; }
 if(step===3){ const sl=G.slots(); dlg(`${steps}<h2>Speicherplatz wählen</h2><p class="lead">Dein Spiel wird automatisch in diesem Speicherplatz gesichert.</p>
  ${sl.map(s=>`<button class="slotcard" data-s="${s.slot}" style="${W.slot===s.slot?'border-color:#18181b;background:var(--s1)':''}"><span class="no">${s.slot}</span><span>${s.name?`<b>${esc(s.name)}</b><br><span class="t2">${esc(s.city)} · Level ${s.level} · Tag ${s.day} · wird überschrieben</span>`:'<b>Leerer Speicherplatz</b>'}</span>${W.slot===s.slot?ic('check'):''}</button>`).join('')}
  <div class="btns" style="margin-top:12px"><button class="btn ghost" id="wB" style="flex:1">Zurück</button><button class="btn red" id="wN" style="flex:1" ${W.slot?'':'disabled'}>Spiel starten</button></div>`);
  $('dlgBox').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ W.slot=+b.dataset.s; wizard(3); });
  $('wB').onclick=()=>wizard(2); $('wN').onclick=()=>{ G.newGame({name:W.name,city:W.city.name,ll:W.city.ll,state:W.city.state,mode:W.mode},W.slot); closeDlg(); W={}; enterGame(true); }; }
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
  $('cC').onclick=async()=>{ try{ await navigator.clipboard.writeText(code); toast('Code kopiert'); }catch(e){ const x=$('cO'); if(x) x.select(); toast('Bitte manuell kopieren'); } }; $('cX').onclick=closeDlg; };
}

/* Einstellungen */
function lodText(){ const l=LOD2.status, a='Amtliche 3D-Modelle (BKG): '; return ({ok:a+l.buildings.toLocaleString('de-DE')+' Gebäude in der Umgebung geladen',lädt:a+'werden geladen',aus:a+'laden, sobald du nah an der Karte bist','keine Daten':a+'hier keine vorhanden, Ersatz aus OpenStreetMap'})[l.state]||a+esc(l.state)+', Ersatz aus OpenStreetMap'+(l.err?' ('+esc(l.err)+')':''); }
function settingsDlg(fromMenu){
 const st=S()?S().settings:{sound:true,speed:1,autoHosp:false,autoHire:true,buildings3d:true,siren:true,blue:true};
 dlg(`<h2>Einstellungen</h2>${fromMenu&&!S()?'<p class="lead">Die Einstellungen gelten für das laufende Spiel. Starte oder lade ein Spiel, um sie zu ändern.</p>':''}
 <div class="toggle"><span><b>Ton</b><br><span class="t2">Alle Geräusche an oder aus</span></span><input type="checkbox" id="oS" ${st.sound?'checked':''}></div>
 <div class="toggle"><span><b>Martinshorn</b><br><span class="t2">Folgt den Fahrzeugen auf der Karte, je näher du bist, desto lauter</span></span><input type="checkbox" id="oM" ${st.siren!==false?'checked':''}></div>
 ${S()?[['alarm','Alarmierung'],['siren','Sondersignal'],['env','Umgebung und Wetter'],['ui','Bedienung und Funk']].map(([k,n])=>`<label class="vol"><span>${n}</span><input type="range" min="0" max="1" step="0.05" value="${SFX.vol(k)}" data-vol="${k}" aria-label="Lautstärke ${n}"></label>`).join(''):''}
 <div class="toggle"><span><b>Blaulicht auf der Karte</b><br><span class="t2">Blinkt bei Einsatzfahrten und Notarzt-Transporten</span></span><input type="checkbox" id="oB" ${st.blue!==false?'checked':''}></div>
 ${S()&&!REG.words?`<div class="toggle"><span><b>Weibliche Form für dich</b><br><span class="t2">z. B. Disponentin, Brandmeisterin</span></span><input type="checkbox" id="oF" ${st.fem?'checked':''}></div>
 `:''}${S()?`<div class="toggle"><span><b>Bundesland der Leitstelle</b><br><span class="t2">Bestimmt Dienstgrade und Veranstaltungen</span></span><select id="oL" class="btn ghost sm">${Object.entries(STATES).map(([k,v])=>`<option value="${k}" ${S().state===k?'selected':''}>${v.name}</option>`).join('')}</select></div>`:''}
 ${S()?`<div class="toggle" style="flex-wrap:wrap"><span><b>Einsatz-Häufigkeit</b><br><span class="t2">Neue Einsätze kommen erst, wenn du die offenen alarmiert hast</span></span><span class="seg" style="flex-wrap:wrap">${G.RATES.filter(r=>S().mode==='sandbox'||(r[0]>0&&r[0]<4)).map(([v,n])=>`<button data-rate="${v}" aria-pressed="${G.rateOf()===v}">${n}</button>`).join('')}</span></div>`:''}
 <div class="toggle"><span><b>3D-Gebäude</b><br><span class="t2">${lodText()}</span></span><input type="checkbox" id="o3" ${st.buildings3d?'checked':''}></div>
 <div class="toggle"><span><b>Klinik automatisch wählen</b><br><span class="t2">Nächstes passendes Krankenhaus ohne Sprechwunsch</span></span><input type="checkbox" id="oH" ${st.autoHosp?'checked':''}></div>
 <div class="toggle"><span><b>Personal automatisch einstellen</b><br><span class="t2">Wachen füllen sich bis zur Fahrzeugbesatzung auf</span></span><input type="checkbox" id="oP" ${st.autoHire?'checked':''}></div>
 <div class="toggle"><span><b>Spielgeschwindigkeit</b></span><span class="seg">${(S()&&S().mode==='sandbox'?[1,2,4,8]:[1,2,4]).map(x=>`<button data-sp="${x}" aria-pressed="${st.speed===x}">${x}×</button>`).join('')}</span></div>
 ${window.LeitstelleApp?`<div class="toggle"><span><b>App-Version</b><br><span class="t2">Build ${window.LeitstelleApp.build()}</span></span><button class="btn ghost sm" id="oU">Nach Updates suchen</button></div>`:''}
 <div style="margin-top:14px"><button class="btn" id="oX" style="width:100%">Fertig</button></div>`);
 if($('oU')) $('oU').onclick=()=>window.LeitstelleApp.checkUpdate();
 const box=$('dlgBox'); const DEMO={alarm:'alarm_fw',siren:REG.horn?REG.horn('fw'):'horn_fw',env:'thunder_far',ui:'done'}; box.querySelectorAll('[data-vol]').forEach(i=>{ i.oninput=()=>{ const st=S().settings; st.vol=Object.assign({},SFX.VOL,st.vol,{[i.dataset.vol]:+i.value}); SFX.volumes(); }; i.onchange=()=>{ i.oninput(); SFX.play(DEMO[i.dataset.vol],{gap:300,dur:i.dataset.vol==='siren'?1.6:0}); G.save(); }; });
 const apply=()=>{ if(!S()) return; Object.assign(S().settings,{sound:$('oS').checked,siren:$('oM').checked,blue:$('oB').checked,fem:$('oF')?$('oF').checked:false,buildings3d:$('o3').checked,autoHosp:$('oH').checked,autoHire:$('oP').checked}); if($('oL')&&$('oL').value!==S().state){ G.setState($('oL').value); toast('Bundesland: '+STATES[S().state].name); } SFX.volumes(); SFX.play('toggle'); M.apply3d(); M.sync(H); G.save(); hud(); };
 box.querySelectorAll('input[type=checkbox],select#oL').forEach(i=>i.onchange=apply); box.querySelectorAll('[data-rate]').forEach(b=>b.onclick=()=>{ S().settings.spawnRate=+b.dataset.rate; G.save(); settingsDlg(fromMenu); }); box.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{ if(S()){ S().settings.speed=+b.dataset.sp; G.save(); hud(); } settingsDlg(fromMenu); });
 $('oX').onclick=closeDlg;
}

/* ---------- Spielstart ---------- */
let raf=null;
let poiTry=0, pkR=0; function poiLoad(force){ if(!S()||!G.online) return; G.loadPoi(force).then(ok=>{ if(ok&&S().poi&&S().poi.list.length&&!S().poiToast){ S().poiToast=1; toast(`${S().poi.list.length} echte Orte aus OpenStreetMap geladen`); } if(!ok&&poiTry++<2) setTimeout(()=>poiLoad(force),20000); }); }
function enterGame(isNew){
 document.body.classList.add('ingame'); $('menu').classList.add('hide'); M.stopOrbit(); M.clear(); view='karte'; render();
 const s=S(); const c=s.stations[0]?s.stations[0].ll:s.city.ll; M.setCenter(s.city.ll); setTimeout(()=>M.flyTo(c,s.stations.length?15.9:14.6),80);
 hud(); badges(); M.onReady(()=>{ M.sync(H); setTimeout(poiLoad,400); });
 if(!raf){ const loop=t=>{ G.tick(t); raf=requestAnimationFrame(loop); }; raf=requestAnimationFrame(loop); }
 if(isNew||!s.stations.length) setTimeout(firstStation,900);
}
function firstStation(){
 dlg(`<h2>Deine erste Wache</h2><p class="lead">Wähle, womit du anfängst. Danach tippst du auf der Karte den Standort an. Du bekommst die Wache mit Personal und zwei Fahrzeugen.</p>
 ${(REG.firstSt||['bf','ff','rw','pw']).map(k=>{const t=STATION_TYPES[k];return`<button class="row c-${t.org}" data-k="${k}"><span class="dot"></span><span><span class="t1">${t.name}</span><br><span class="t2">${t.desc}</span></span><span class="t1" style="font-size:14px">${mio(t.price)}</span></button>`}).join('')}`);
 $('dlgBox').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ closeDlg(); placeStation(b.dataset.k,true); });
}
async function placeStation(type,first){ if(G.online&&!(S().poi&&S().poi.v)&&type!=='kh'){ dlg('<h2>Echte Wachen werden gesucht</h2><p class="lead">OpenStreetMap wird nach Wachen in deinem Gebiet durchsucht.</p>'); const t0=Date.now(); poiLoad(); while(Date.now()-t0<9000&&!(S().poi&&S().poi.v)) await new Promise(r=>setTimeout(r,250)); closeDlg(); } const t=STATION_TYPES[type], real=['kh'].includes(type)?[]:G.realStations(t.org,S().city.ll,type).slice(0,12); if(real.length&&!G.NOVEH.includes(type)){
  dlg(`<h2>Standort wählen</h2><p class="lead">Übernimm eine Wache, die es hier wirklich gibt, oder wähle selbst einen Platz.</p><button class="row" id="plF" style="--c:#18181b"><span class="dot"></span><span><span class="t1">Selbst auf der Karte wählen</span><br><span class="t2">Tippe ein Haus an, es wird zur Wache</span></span><span></span></button><h3 class="sec">Echte Wachen in ${esc(S().city.name)}</h3>${real.map((r,i)=>`<button class="row c-${t.org}" data-r="${i}"><span class="dot"></span><span><span class="t1">${esc(r.name)}</span><br><span class="t2">${kmT(r.d)} vom Zentrum</span></span><span></span></button>`).join('')}<div style="margin-top:12px"><button class="btn ghost" id="plX" style="width:100%">Abbrechen</button></div>`);
  $('plX').onclick=()=>{ closeDlg(); if(first&&!S().stations.length) firstStation(); }; $('plF').onclick=()=>{ closeDlg(); pickSite(type,first); }; $('dlgBox').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{ const r=real[+b.dataset.r]; closeDlg(); go('karte'); M.flyTo(r.ll,17,{duration:1200}); buildAt(type,r.ll,first,r.name); }); return; }
 pickSite(type,first); }
function pickSite(type,first){ $('placeTxt').textContent=`Haus oder Platz für „${STATION_TYPES[type].name}“ antippen`; go('karte'); M.pickPoint(ll=>{ if(M.isWater(ll)&&!(REG.waterSt||['wsp']).includes(type)){ toast('Hier ist Wasser, bitte an Land bauen'); pickSite(type,first); return; } if(REG.waterSt&&REG.waterSt.includes(type)&&!M.nearWater(ll)){ toast('Boote brauchen Wasser: bitte direkt am Ufer bauen'); pickSite(type,first); return; } buildAt(type,ll,first,defaultName(type)); }); }
async function buildAt(type,ll,first,def){ const name=await ask('Wache benennen','Name der Wache',def,40); if(name===null||name===undefined){ if(first&&!S().stations.length) firstStation(); return; }
 tryDo(()=>{ const s=G.build(type,ll,name||def); toast(s.name+' gebaut'); M.sync(H); M.ease(ll,{zoom:16.8}); if(first) setTimeout(()=>toast('Der erste Einsatz kommt gleich'),2600); }); hud(); }
function defaultName(type){ const S_=S(); const t=STATION_TYPES[type]; const n=S_.stations.filter(s=>STATION_TYPES[s.type].org===t.org).length+1; return REG.stName?REG.stName(type,n,S_.city.name,S_.state):{ff:'FF '+S_.city.name+(n>1?' '+n:''),bf:'Feuerwache '+n,rw:'Rettungswache '+n,pw:'Polizeirevier '+n}[type]||t.name; }
$('placeX').onclick=()=>M.cancelPick();

/* ---------- HUD ---------- */
$('icoCash').innerHTML=ic('money',14); $('icoCost').innerHTML=ic('trend',14); $('icoLvl').innerHTML=ic('star',14); $('menuBtn').innerHTML=ic('menu'); $('sClose').innerHTML=ic('x');
const SHORT={'Stellvertretender Leiter der Leitstelle':'Stv. Leiter','Stellvertretende Leiterin der Leitstelle':'Stv. Leiterin','Leiter der Leitstelle':'Leiter Leitstelle','Leiterin der Leitstelle':'Leiterin Leitstelle','Disponent in Ausbildung':'Disponent i. A.','Disponentin in Ausbildung':'Disponentin i. A.'};
let wxKey='';
function hud(){ const s=S(); if(!s) return; const sb=s.mode==='sandbox'; document.body.classList.toggle('sandbox',sb); const r=G.playerRank();
 $('hCash').textContent=sb?'∞':mio(s.cash); $('hCost').textContent=sb?'0 €':'−'+eur(G.dailyCost()); $('hLvl').textContent=sb?'Sandkasten':'Level '+s.level; $('hLvlL').textContent=(REG.short&&REG.short[r.fn])||SHORT[r.fn]||r.fn; $('hXp').style.width=sb?'100%':Math.min(100,s.xp/G.xpNeed(s.level)*100)+'%';
 $('hClock').textContent=G.clockStr(s.clock)+(G.paused?' · Pause':s.settings.speed>1?' '+s.settings.speed+'×':''); $('hDay').textContent=G.dateStr();
 const w=G.weather(), dl=G.daylight(), k=w.k+dl.night; if(k!==wxKey){ wxKey=k; $('hWxI').innerHTML=ic(dl.night&&(w.k==='klar'||w.k==='hitze')?'moon':w.i,18); }
 const tr=G.traffic(); $('hWxN').textContent=w.n+(dl.night?' · Nacht':'')+(tr.f<.95?' · '+tr.n:''); $('hWxT').textContent=tempT(w.temp);
 $('side').querySelector('[data-v=filter]')?.classList.toggle('fon',Object.entries(s.settings.filter||{}).some(([k,v])=>k!=='open'&&v===false)||!!s.settings.filter.open);
}
$('hRank').onclick=()=>{ if(S()) go(view==='rang'?'karte':'rang'); };
$('hWx').onclick=()=>{ if(S()) go(view==='kalender'?'karte':'kalender'); };
$('hSpeed').onclick=()=>{ const s=S(); if(!s) return; if(G.paused){ G.paused=false; } else { const n=(s.mode==='sandbox'?{1:2,2:4,4:8,8:0}:{1:2,2:4,4:0,8:0})[s.settings.speed]; if(n===0){ G.paused=true; s.settings.speed=1; } else s.settings.speed=n; } hud(); toast(G.paused?'Pausiert':'Geschwindigkeit '+s.settings.speed+'×'); };
$('menuBtn').onclick=()=>{ G.paused=true; hud(); dlg(`<h2>Pause</h2><p class="lead">${esc(S().name)} · ${esc(S().city.name)} · Tag ${G.day(S().clock)}</p>
 <div style="display:flex;flex-direction:column;gap:8px">${[['res','play','Weiterspielen'],['save','save','Speichern'],['rang','medal','Dienstgrad'],['stats','chart','Statistik'],['kal','cal','Kalender und Wetter'],['slots','upload','Spielstände und Code'],['set','cog','Einstellungen'],['ren','edit','Leitstelle umbenennen'],['main','home','Zum Hauptmenü']].map(([k,i,n])=>`<button class="btn ${k==='res'?'':'ghost'}" data-p="${k}" style="justify-content:flex-start">${ic(i)}${n}</button>`).join('')}</div>`);
 $('dlgBox').querySelectorAll('[data-p]').forEach(b=>b.onclick=async()=>{ const k=b.dataset.p; if(k==='res'){ closeDlg(); G.paused=false; hud(); }
  if(k==='save'){ G.save(); toast('Gespeichert'); } if(k==='stats'||k==='rang'||k==='kal'){ G.paused=false; closeDlg(); go(k==='kal'?'kalender':k); hud(); } if(k==='slots') slotsDlg(true); if(k==='set') settingsDlg();
  if(k==='ren'){ const n=await ask('Leitstelle umbenennen','Name der Leitstelle',S().name); if(n){ S().name=n; G.save(); } G.paused=false; hud(); }
  if(k==='main'){ G.save(); G.paused=false; closeDlg(); toMenu(); } }); };
function toMenu(){ document.body.classList.remove('ingame'); go('karte'); $('menu').classList.remove('hide'); renderMenu(); const s=S(); M.clear(); M.startOrbit(s&&s.stations[0]?s.stations[0].ll:s?s.city.ll:undefined); }

/* ---------- Seitenleiste ---------- */
const NAV=[['einsaetze','Einsätze','list'],['funk','Funk','radio'],['wachen','Wachen','home'],['fuhrpark','Fuhrpark','truck'],['personal','Personal','users'],['abdeckung','Abdeckung','radar'],['kalender','Kalender','cal'],['stats','Statistik','chart'],['sandbox','Sandkasten','cube'],['-'],['filter','Kartenfilter','filter'],['bauen','Wache bauen','plus'],['mehr','Mehr','dots']];
const CORE=['einsaetze','funk','wachen','bauen','mehr'];
$('side').innerHTML=NAV.map(([k,n,i])=>k==='-'?'<span class="sep"></span>':`<button class="sq${CORE.includes(k)?'':' xt'}" data-v="${k}" aria-label="${n}" aria-current="false">${ic(i)}<span class="bd" id="b-${k}"></span>${k==='filter'?'<span class="dotf"></span>':''}<span class="tip">${n}</span></button>`).join('');
$('side').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.v==='mehr'){ $('side').classList.toggle('more'); return; } $('side').classList.remove('more'); if(b.dataset.v==='bauen'){ buildDlg(); return; } if(b.dataset.v==='filter'){ filterDlg(); return; } go(view===b.dataset.v?'karte':b.dataset.v); });
$('sClose').onclick=()=>go('karte');
function badges(){ const s=S(); if(!s) return; $('b-einsaetze').textContent=s.missions.filter(m=>!m.done&&!m.sent.length).length||''; $('b-funk').textContent=s.radio.filter(r=>r.req).length||''; }

/* ---------- Ansichten ---------- */
let view='karte',cur=null,tab='',filt='alle',q='',buyType=null,mods=new Set(),buySt=null;const sel=new Set(),selP=new Set();
/* Kurzinfo beim Antippen auf der Karte: erst eine kleine Karte, das ganze Fenster nur auf Wunsch */
let pk=null;
const H={mission:id=>peek('m',id),station:id=>peek('s',id),vehicle:id=>peek('v',id),hospital:id=>peek('h',id),empty:()=>closePeek()}; window.UIT={go,placeStation,settingsDlg}; window.UIH=H;
function closePeek(){ pk=null; $('peek').classList.remove('on'); }
function peek(k,id){ if(view!=='karte'){ ({m:()=>open('einsatz',id),s:()=>open('wache',id),v:()=>open('fahrzeug',id),h:()=>open('klinik',id)})[k](); return; } pk={k,id}; renderPeek(); $('peek').classList.add('on'); }
function renderPeek(){ if(!pk||!S()) return; const s=S(), k=pk.k, id=pk.id; let h='';
 const B=(act,ico,t,cls='ghost',extra='')=>`<button class="btn ${cls} sm" data-pk="${act}" ${extra}>${ic(ico,15)}${t}</button>`;
 if(k==='m'){ const m=G.mission(id); if(!m){ closePeek(); return; } const a=!m.done&&G.aao(m), e=escLeft(m), need=Object.entries(m.need).map(([r,n])=>n+'× '+ROLES[r][0]).join(', ');
  const st=m.failed?'Von der Nachbarleitstelle übernommen':m.done?(m.rating?'Erledigt · '+'★'.repeat(m.rating.stars):'Erledigt'):m.work?'Maßnahmen laufen':m.sent.length?m.sent.length+(m.sent.length>1?' Einheiten':' Einheit')+' alarmiert':e?(e.fail?'Übernahme in '+e.min+' min':'Verschlimmert sich in '+e.min+' min'):'Neu';
  h=`<div class="pkh c-${m.org}"><span class="tile">${ic(ORGI[m.org],18)}</span><span><b>${esc(m.name)}</b><br><span class="t2">${m.nr} · ${esc(m.kw)} · ${esc(m.addr)}</span></span></div>
   <div class="t2" style="margin:8px 0 2px">${esc(st)}${m.patients.length?' · '+m.patients.length+' Patient'+(m.patients.length>1?'en':''):''}${m.pris?' · '+m.pris+' Tatverdächtige':''}</div><div class="t2 pkneed">${esc(need)}</div>
   <div class="btns">${a&&a.ids.length?B('aao','bell',`AAO alarmieren · ${a.ids.length}`,'',''):''}${B('open','list','Einsatz öffnen')}</div>${a&&a.missing.length&&!m.sent.length?`<div class="t2" style="color:#b45309;margin-top:6px">Fehlt: ${a.missing.map(([r,n])=>n+'× '+ROLES[r][0]).join(', ')}</div>`:''}`; }
 if(k==='v'){ const v=G.veh(id); if(!v){ closePeek(); return; } const vt=G.VT[v.type], m=v.mission&&G.mission(v.mission);
  h=`<div class="pkh c-${vt.org}"><span class="tile">${ic('truck',18)}</span><span><b>${esc(v.call)}</b><br><span class="t2">${esc(v.type)}${v.ext?' · Nachbarleitstelle '+esc(v.nb):''}</span></span></div>
   <div class="t2" style="margin:8px 0 2px"><span class="fms f${v.fms}" style="vertical-align:-6px">${fmsT(v.fms)}</span> ${G.FMS_T[v.fms]}${m?' · '+esc(m.name):''}${v.patrol?' · Streife '+esc(v.patrol.name):''}${v.post?' · verlegt':''}</div>
   <div class="btns">${B('follow','target',M.following===v.id?'Folgen beenden':'Folgen')}${!v.ext?B('open','list','Fahrzeug öffnen'):''}${G.PATROL_TYPES.includes(v.type)&&!v.ext?(v.patrol?B('endpatrol','x','Streife beenden'):G.isFree(v)?B('patrol','radar','Auf Streife'):''):''}</div>`; }
 if(k==='s'){ const x=G.st(id); if(!x){ closePeek(); return; } const t=G.stType(x), vs=s.vehicles.filter(v=>v.st===x.id), free=vs.filter(G.isFree).length;
  h=`<div class="pkh c-${t.org}"><span class="tile">${ic('home',18)}</span><span><b>${esc(x.name)}</b><br><span class="t2">${esc(t.name)} · Stufe ${x.lvl}/${t.max}</span></span></div>
   <div class="t2" style="margin:8px 0 2px">${vs.length} Fahrzeuge, davon ${free} frei · ${s.people.filter(p=>p.st===x.id).length} Personal${G.VOL.includes(x.type)?' · '+G.ffAvail(x).here+' Ehrenamtliche erreichbar':''}</div><div class="btns">${B('open','list','Wache öffnen')}</div>`; }
 if(k==='h'){ const x=s.hospitals.find(h=>h.id===id); if(!x){ closePeek(); return; } const full=x.dep.filter(d=>!G.bedFree(x,d));
  h=`<div class="pkh"><span class="tile" style="background:#dc2626;color:#fff">${ic('hosp',18)}</span><span><b>${esc(x.name)}</b><br><span class="t2">${x.dep.length} Fachabteilungen</span></span></div><div class="t2" style="margin:8px 0 2px">${full.length?'Abgemeldet: '+full.map(esc).join(', '):'Alle Abteilungen nehmen auf'}</div><div class="btns">${B('open','list','Klinik öffnen')}</div>`; }
 $('peek').innerHTML=`<button class="pkx" data-pk="x" aria-label="Schließen">${ic('x',16)}</button>`+h; }
$('peek').addEventListener('click',async e=>{ const b=e.target.closest('[data-pk]'); if(!b||!pk) return; const a=b.dataset.pk, {k,id}=pk;
 if(a==='x'){ closePeek(); return; }
 if(a==='open'){ closePeek(); ({m:()=>open('einsatz',id),s:()=>open('wache',id),v:()=>open('fahrzeug',id),h:()=>open('klinik',id)})[k](); return; }
 if(a==='aao'){ const m=G.mission(id), r=G.aao(m); const n=await G.alarm(m.id,r.ids); toast(n+' Einheiten alarmiert'); badges(); renderPeek(); M.sync(H); return; }
 if(a==='follow'){ M.setFollow(M.following===id?null:id); renderPeek(); return; }
 if(a==='patrol'){ patrolDlg(id); return; }
 if(a==='endpatrol'){ await G.endPatrol(id); toast('Streife beendet'); renderPeek(); return; } });
function patrolDlg(vid){ const v=G.veh(vid), hs=G.hotspots(); if(!hs.length){ toast('Keine Polizeiwache für Streifen'); return; }
 dlg(`<h2>Auf Streife schicken</h2><p class="lead">${esc(v.call)} fährt im gewählten Gebiet Streife und bleibt dabei alarmierbar. Dort ist es bei Einsätzen schneller und es passiert etwas weniger.</p>${hs.map((h,i)=>`<button class="row c-pol" data-i="${i}"><span class="dot"></span><span><span class="t1">${esc(h.name)}</span><br><span class="t2">${esc(h.kind)}${h.n?' · '+h.n+' Einsätze zuletzt':''} · ${kmT(h.d)} von der Wache</span></span><span></span></button>`).join('')}<div style="margin-top:12px"><button class="btn ghost" id="pX" style="width:100%">Abbrechen</button></div>`);
 $('pX').onclick=closeDlg; $('dlgBox').querySelectorAll('[data-i]').forEach(b=>b.onclick=async()=>{ closeDlg(); try{ await G.patrol(vid,hs[+b.dataset.i]); toast(v.call+' auf Streife: '+hs[+b.dataset.i].name); }catch(e){ toast(e.message); } renderPeek(); render(true); }); }
/* Kameraknöpfe */
let nextI=0;
function nextMission(){ const s=S(); if(!s) return; const l=G.sortMissions(s.missions.filter(m=>!m.done),'prio'); if(!l.length){ toast('Kein offener Einsatz'); return; } const m=l[nextI++%l.length]; if(view!=='karte') go('karte'); M.flyTo(m.ll,16.4,{duration:900}); setTimeout(()=>peek('m',m.id),350); }
$('cam').addEventListener('click',e=>{ const b=e.target.closest('[data-cam]'); if(!b||!S()) return; const c=b.dataset.cam;
 if(c==='next') nextMission(); if(c==='stations'){ if(view!=='karte') go('karte'); M.fitStations(); } if(c==='north') M.north(); if(c==='unfollow'){ M.setFollow(null); renderPeek(); } });
function go(v,id){ view=v; cur=id??null; filt='alle'; q=''; tab=''; sel.clear(); selP.clear(); render(true); }
function open(v,id){ go(v,id); const S_=S(); const ll=v==='einsatz'?G.mission(id)?.ll:v==='wache'?G.st(id)?.ll:v==='fahrzeug'?G.veh(id)?.ll:v==='klinik'?S_.hospitals.find(h=>h.id===id)?.ll:null; if(ll) M.ease(ll,{zoom:15.6,pitch:60,padding:innerWidth>899?{left:470,top:60}:{bottom:innerHeight*.62,top:60}}); }
const WIDE=['fuhrpark','personal','wachen','kauf','stats','sbpick'];
function filterDlg(){ const s=S(); const F=s.settings.filter; const T=(k,n,d)=>`<div class="toggle"><span><b>${n}</b>${d?`<br><span class="t2">${d}</span>`:''}</span><input type="checkbox" data-fk="${k}" ${(k==='open'?F[k]:F[k]!==false)?'checked':''}></div>`;
 dlg(`<h2>Kartenfilter</h2><p class="lead">Was soll auf der Karte zu sehen sein? Die Auswahl wird gespeichert.</p>
 <h3 class="sec" style="margin-top:0">Bereiche</h3>${OK_.map(o=>T(o,ORG[o])).join('')}
 <h3 class="sec">Ebenen</h3>${T('mis','Einsätze')}${T('stn','Wachen')}${T('veh','Fahrzeuge unterwegs')}${T('route','Routen der Fahrzeuge')}${T('fx','Rauch und Feuer an Einsatzstellen')}${T('hosp','Öffentliche Krankenhäuser')}${T('open','Nur offene Einsätze','Erledigte Einsätze ausblenden')}
 <div class="btns" style="margin-top:14px"><button class="btn ghost" id="fR" style="flex:1">Alles zeigen</button><button class="btn" id="fX" style="flex:1">Fertig</button></div>`);
 $('dlgBox').querySelectorAll('[data-fk]').forEach(i=>i.onchange=()=>{ F[i.dataset.fk]=i.checked; G.save(); M.sync(H); hud(); });
 $('fR').onclick=()=>{ Object.assign(F,{...Object.fromEntries(OK_.map(o=>[o,true])),mis:true,stn:true,veh:true,hosp:true,open:false}); G.save(); M.sync(H); hud(); filterDlg(); }; $('fX').onclick=closeDlg; }
const chips=(list=[['alle','Alle'],...OK_.filter(o=>OK_.length<5||!S()||view==='sbpick'||S().stations.some(s=>STATION_TYPES[s.type].org===o)).map(o=>[o,ORG[o]])])=>`<div class="chips">${list.map(([k,n])=>`<button class="chip" data-f="${k}" aria-pressed="${filt===k}">${n}</button>`).join('')}</div>`;
const tabs=(T)=>{ if(!tab) tab=T[0][0]; return `<div class="tabs">${T.map(([k,n])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${n}</button>`).join('')}</div>`; };
const edit=(act,id)=>`<button class="edit" data-act="${act}" data-id="${id}" aria-label="Umbenennen">${ic('edit',15)}</button>`;
let lastR=0;
function render(force){
 const nav={einsatz:'einsaetze',wache:'wachen',fahrzeug:'fuhrpark',kauf:'fuhrpark',person:'personal',klinik:'wachen',rang:'',sbpick:'sandbox'}[view]??view;
 document.querySelectorAll('#side .sq').forEach(b=>b.setAttribute('aria-current',b.dataset.v===nav));
 if(view!=='karte') closePeek(); $('sheet').classList.toggle('closed',view==='karte'); $('sheet').classList.toggle('wide',WIDE.includes(view)); M.setCover(view==='abdeckung'&&S()?(covOrg||S().settings.cover||REG.cover[0]):null);
 if(view==='karte'||!S()) return; const R=V[view]; if(!R) return;
 const sb=$('sBody'); if(!force&&sb.contains(document.activeElement)&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
 const key=view+cur+tab, same=sb.dataset.k===key, y=sb.scrollTop; $('sTools').innerHTML=''; $('sSub').textContent='';
 const html=R(); if(html===null){ go('karte'); return; } sb.innerHTML=html; sb.dataset.k=key; if(same) sb.scrollTop=y; else sb.scrollTop=0; lastR=performance.now();
}
const V={};

const SORTS=[['neu','Neueste'],['prio','Dringlichkeit'],['dist','Entfernung'],['lohn','Belohnung']];
function escLeft(m){ const T=G.ESC_T(); if(m.done||m.sent.length||m.idle==null) return null; const i=Math.min(2,m.wl); if(i>=2&&S().mode==='sandbox') return null; return {min:Math.max(0,Math.ceil(T[i]-(S().clock-m.idle)/G.MIN)),fail:i>=2}; }
V.einsaetze=()=>{ const s=S(); $('sTitle').textContent='Einsätze'; const open=s.missions.filter(m=>!m.done); const so=s.settings.sort||'neu';
 $('sSub').textContent=`${open.length} offen · maximal ${Math.min(25,2+Math.ceil(G.own().filter(v=>G.VT[v.type].crewMin>0).length/2.5))} gleichzeitig`;
 const l=G.sortMissions(s.missions.filter(m=>filt==='alle'||(m.explored&&m.org===filt)),so);
 return chips()+`<div class="chips" style="margin-top:-4px"><span class="t2" style="align-self:center;display:flex;gap:4px;align-items:center">${ic('sort',14)}Sortieren</span>${SORTS.map(([k,n])=>`<button class="chip" data-sort="${k}" aria-pressed="${so===k}">${n}</button>`).join('')}</div>`+(l.map(m=>{ const need=Object.values(m.need).reduce((a,b)=>a+b,0),miss=G.missingRoles(m).reduce((a,[,n])=>a+n,0); const pct=m.work?Math.min(100,(s.clock-m.work)/(m.dur*G.MIN)*100):((need-miss)/need*100);
  const e=escLeft(m), extra=so==='dist'?kmT(G.distOf(m)):so==='lohn'?eur(m.reward):so==='prio'&&!m.done?'Stufe '+Math.round(G.urgency(m)/10):'';
  const tags=(m.big?'<span class="kw" style="background:#18181b;color:#fff">Großlage</span>':'')+(m.evName?`<span class="kw" style="background:#f3e8ff;color:#7e22ce">${esc(m.evName)}</span>`:'')+(m.wl&&!m.done?`<span class="kw" style="background:#fef9c3;color:#854d0e">${m.wl}× verschlimmert</span>`:'');
  return`<button class="row ${m.explored?'c-'+m.org:''}" data-open="einsatz" data-id="${m.id}" style="${m.done?'opacity:.45;':''}${m.explored?'':'--c:#a1a1aa'}"><span class="dot"></span><span><span class="t1">${m.explored?esc(m.name):'Unklare Lage'}</span><br><span class="t2"><span class="kw">${m.nr} · ${esc(m.kw)}</span>${tags}${esc(m.addr)}</span><div class="prog"><i style="width:${pct}%;${m.work?'background:#facc15':''}"></i></div>${e?`<span class="t2" style="color:${e.fail?'var(--red)':'#b45309'};font-weight:600">${e.fail?'Nachbarleitstelle übernimmt in '+e.min+' min':'Verschlimmert sich in '+e.min+' min'}</span>`:''}</span><span class="t2" style="text-align:right">${m.at}<br>${m.failed?'<b>Übernommen</b>':m.done?(m.rating?`<span class="stars" aria-label="${m.rating.stars} von 5 Sternen">${'★'.repeat(m.rating.stars)}<i>${'★'.repeat(5-m.rating.stars)}</i></span>`:'Erledigt'):m.work?'Läuft':m.sent.length?m.sent.length+' Einh.':'<b style="color:var(--red)">Neu</b>'}${extra?'<br>'+extra:''}</span></button>`}).join('')||`<p class="empty">${G.own().length?'Gerade ist es ruhig. Der nächste Einsatz kommt bestimmt.':'Baue zuerst eine Wache.'}</p>`); };

V.einsatz=()=>{ const s=S(),m=G.mission(cur); if(!m) return null; $('sTitle').innerHTML=esc(m.explored?m.name:'Unklare Lage'); $('sSub').textContent=`${m.nr} · ${m.kw} · ${m.addr}${m.district?', '+m.district:''}`;
 if(!m.done) $('sTools').innerHTML=`<button class="hb" style="background:var(--red)" data-act="aao" aria-label="Alarm- und Ausrückeordnung">${ic('bell')}</button>`;
 let body=tabs([['details','Einsatzdetails'],['einheiten','Einheiten'],['patienten','Patienten'+(m.patients.length?' ('+m.patients.length+')':'')],['funk','Funk']]);
 const fu=G.fulfilled(m),er=G.enRouteRoles(m);
 if(tab==='details'){
  const e=escLeft(m), W=G.WX[m.wx]; body+=`<div class="card c-${m.org}"><div class="tile" style="background:var(--c);color:#fff">${ic(ORGI[m.org],20)}</div><h4>Was ist passiert</h4><p><b>${esc(m.name)}</b> in ${esc(m.addr)}${m.district?', '+esc(m.district):''}.${m.story?' '+esc(m.story):''}${m.patients.length?` ${m.patients.length} ${m.patients.length>1?'Verletzte oder Erkrankte':'Verletzte oder erkrankte Person'}${m.patients.some(p=>p.na)?', Notarzt erforderlich':''}.`:' Keine Verletzten gemeldet.'}${m.pris?` ${m.pris} Tatverdächtige vor Ort.`:''}${m.extra?` <b>${esc(m.extra)}.</b>`:''}</p>
   ${m.patients.length?`<div class="ext" style="margin-top:8px">${m.patients.map(p=>`<span class="on">${esc(p.diag)}</span>`).join('')}</div>`:''}<div class="ft">${m.done?'Einsatz beendet':m.arrived?'Erste Einheit ist vor Ort':m.sent.length?'Einheiten sind auf Anfahrt':''}</div></div>
  <div class="card"><h4>Einsatzmeldung ${m.nr}</h4><p>Eingang ${m.at}${UHR} · Stichwort ${esc(m.kw)}${m.explored?' · '+ORG[m.org]:''}${m.big?' · <b>Großlage</b>':''}</p>
   <div class="ft">${W?'Wetter beim Eingang: '+W.n:''}${m.evName?' · Veranstaltung: '+esc(m.evName):''}</div></div>
  ${m.wl&&!m.done?`<div class="card" style="background:#fefce8;border-color:#fde047"><h4>Lage hat sich ${m.wl}× verschlimmert</h4><p>Weil keine Einheit alarmiert war, braucht der Einsatz jetzt mehr Kräfte. Die Vergütung ist gestiegen.</p></div>`:''}
  ${e?`<div class="card" style="border-color:${e.fail?'#fca5a5':'#fde68a'}"><h4>${e.fail?'Nachbarleitstelle übernimmt bald':'Noch keine Einheit alarmiert'}</h4><p>${e.fail?`In etwa ${e.min} Minuten übernimmt die Nachbarleitstelle den Einsatz und stellt ihn dir in Rechnung.`:`In etwa ${e.min} Minuten verschlimmert sich die Lage.`}</p></div>`:''}
  ${m.failed?`<div class="card" style="border-color:#fca5a5"><h4>Von der Nachbarleitstelle übernommen</h4><p>Es kam keine Einheit. Es gab keine Vergütung, dafür eine Kostenerstattung an die Nachbarleitstelle.</p></div>`:''}
  ${m.rating?`<div class="card"><h4>Bewertung <span class="stars big" aria-label="${m.rating.stars} von 5 Sternen">${'★'.repeat(m.rating.stars)}<i>${'★'.repeat(5-m.rating.stars)}</i></span></h4>${m.rating.parts.map(([n,v,t])=>`<div class="rate"><span>${n}</span><span class="t2">${esc(t)}</span><div class="prog"><i style="width:${v*100}%;background:${v>=.7?'#16a34a':v>=.4?'#f59e0b':'#d7192d'}"></i></div></div>`).join('')}<div class="ft">Vergütung ${m.rating.mult>1?'+':m.rating.mult<1?'−':'±'}${Math.round(Math.abs(m.rating.mult-1)*100)} %${m.tacUsed?' · Vorgehen: '+esc(m.tacUsed):''}</div></div>`:''}
  ${(()=>{ const t=!m.done&&G.tactics(m); if(!t) return ''; const eff=o=>[o.dur!==1?`Dauer ${o.dur<1?'−':'+'}${Math.round(Math.abs(1-o.dur)*100)} %`:'Dauer normal',o.pay!==1?`Vergütung ${o.pay>1?'+':'−'}${Math.round(Math.abs(1-o.pay)*100)} %`:'',o.trans&&o.trans!==1?`Transport ${o.trans>1?'+':'−'}${Math.round(Math.abs(1-o.trans)*100)} %`:''].filter(Boolean).join(' · ');
   return `<div class="card"><h4>Vorgehen vor Ort</h4><p class="t2" style="margin:2px 0 8px">Wirkt sofort und steht fest, ohne Zufall. Gilt für die alarmierten Kräfte.</p>${t.opts.map(o=>`<button class="row tac${t.cur.id===o.id?' on':''}" data-act="tac" data-v="${o.id}" ${o.why?'disabled':''}><span class="fms" style="background:${t.cur.id===o.id?'var(--red)':'#d4d4d8'}">${t.cur.id===o.id?ic('check',14):''}</span><span><span class="t1" style="font-size:14px">${esc(o.n)}</span><br><span class="t2">${esc(o.d)}</span><br><span class="t2" style="font-weight:600;color:#3f3f46">${eff(o)}</span>${o.why?`<br><span class="t2" style="color:#b45309">${esc(o.why)}</span>`:''}</span><span></span></button>`).join('')}</div>`; })()}
  <div class="card"><h4>Anforderung</h4><div class="need" style="margin-top:8px">${Object.entries(m.need).map(([k,n])=>{const got=n-Math.max(0,fu[k]);return`<span class="${got>=n?'ok':er[k]?'go':''}">${got}/${n} ${esc(ROLES[k][0])}${er[k]?' · '+er[k]+' anf.':''}</span>`}).join('')}</div>${m.explored?'':'<div class="ft">Vorläufig nach Meldebild. Nach der Erkundung kann nachgefordert werden.</div>'}</div>
  ${m.work&&!m.done?`<div class="card c-${m.org}"><h4>Maßnahmen laufen</h4><div class="prog"><i style="width:${Math.min(100,(s.clock-m.work)/(m.dur*G.MIN)*100)}%"></i></div><div class="ft">Noch etwa ${Math.max(0,Math.ceil(m.dur-(s.clock-m.work)/G.MIN))} Minuten</div></div>`:''}
  <div class="card"><h4>Vergütung</h4><p>${eur(m.reward)} · Bonus +15 % bei zwei, +30 % bei drei beteiligten Organisationen</p></div>`; }
 if(tab==='einheiten'){ const sent=m.sent.map(G.veh).filter(Boolean);
  body+=(sent.length?`<h3 class="sec" style="margin-top:0">Alarmiert <span class="n">${sent.length}</span></h3>${sent.map(v=>`<div class="row c-${G.VT[v.type].org}"><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.call)}</span><br><span class="t2">${v.ext?'Nachbarleitstelle '+esc(v.nb)+' · ':''}${G.FMS_T[v.fms]}${v.pendingGo?' · Alarmierung läuft':v.moving&&v.fms===3?' · noch '+Math.max(1,Math.ceil((v.t0+v.dur-s.clock)/G.MIN))+' min':''}</span></span><span style="display:flex;gap:6px;align-items:center">${v.fms===3?`<button class="btn ghost sm" data-act="recall" data-id="${v.id}">Zurück</button>`:''}<span class="fms f${v.fms}">${fmsT(v.fms)}</span></span></div>`).join('')}`:'');
  if(!m.done){ const free=s.vehicles.filter(v=>G.isFree(v)&&!m.sent.includes(v.id)).map(v=>({v,d:G.km(v.ll,m.ll),iss:G.crewIssue(v)})).sort((a,b)=>(!!a.iss-!!b.iss)||a.d/G.VT[a.v.type].kmh-b.d/G.VT[b.v.type].kmh);
   const vrow=({v,d,iss})=>`<label class="vsel c-${G.VT[v.type].org}${iss?' dis':''}"><input type="checkbox" data-sel="${v.id}" ${sel.has(v.id)?'checked':''} ${iss?'disabled':''}><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.call)}</span><br><span class="t2">${iss?esc(iss):`${esc(G.st(v.st)?.name)} · ${kmT(d)} · ~${Math.max(1,Math.round(d*1.35/G.VT[v.type].kmh*60))} min`}</span></span><span class="fms f${v.fms}">${fmsT(v.fms)}</span></label>`; const fit=v=>(G.ROLE_OF[v.type]||[]).some(r=>m.need[r]), good=REG.fill?free.filter(x=>fit(x.v)):free, rest=REG.fill?free.filter(x=>!fit(x.v)):[];
   body+=`<h3 class="sec">Verfügbar <span class="n">${good.length}</span></h3>${good.map(vrow).join('')||'<p class="empty">'+(rest.length?'Keine passende Einheit frei.':'Keine freien Einheiten.')+'</p>'}${rest.length?`<h3 class="sec">Hier nicht gebraucht <span class="n">${rest.length}</span></h3>${rest.slice(0,40).map(vrow).join('')}`:''}`;
   const q=G.neighborQuote(m.id); if(q&&q.units.length){ const cnt={}; q.units.forEach(u=>cnt[u.type]=(cnt[u.type]||0)+1);
    body+=`<div class="card soft" style="margin-top:14px"><h4>Nachbarleitstelle ${esc(q.from)} um Hilfe bitten</h4><p>${Object.entries(cnt).map(([t,n])=>n+'× '+esc(t)).join(', ')}</p><div class="ft">Eintreffen in etwa ${q.eta} Minuten · Kosten ${eur(q.cost)}</div><div style="margin-top:10px"><button class="btn ghost sm" data-act="nbHelp" ${s.cash<q.cost?'disabled':''}>${ic('swap',15)}Anfordern · ${eur(q.cost)}</button></div></div>`; } } }
 if(tab==='patienten') body+=m.patients.length?m.patients.map((p,i)=>`<div class="card"><h4>Patient ${i+1}: ${esc(p.diag)}</h4><p>Fachabteilung ${esc(p.dep)}${p.na?' · Notarzt erforderlich':''}</p><div class="ft">${{wait:'Wartet auf Versorgung',transport:'Wird transportiert',done:'Versorgt'}[p.state]}</div></div>`).join(''):'<p class="empty">Keine Patienten gemeldet.</p>';
 if(tab==='funk'){ const calls=new Set(m.sent.map(id=>G.veh(id)?.call)); const l=s.radio.filter(r=>calls.has(r.who)||r.txt.includes(m.addr)||r.txt.includes('Einsatz '+m.nr+' ')).slice().reverse(); body+=l.map(funkRow).join('')||'<p class="empty">Noch kein Funkverkehr.</p>'; }
 if(!m.done) body+=`<div class="foot"><button class="btn ghost" data-act="aao">AAO</button><button class="btn red" data-act="alarm" ${sel.size?'':'disabled'}>${ic('bell')}${sel.size?sel.size+' alarmieren':'Einheiten wählen'}</button></div>`;
 return body; };

function funkRow(r){ const s=S(); let acts='';
 if(r.req&&r.req.startsWith('hosp:')){ const v=G.veh(r.req.slice(5)); if(v&&v.patient){ const ok=G.hospOptions(v), any=ok.some(x=>x.free>0);
  acts=`<div class="t2" style="margin-top:6px">Patient braucht: <b>${esc(v.patient.dep)}</b>${v.patient.na?' · Notarzt':''}</div><div class="btns" style="margin-top:6px">${ok.slice(0,5).map(({h,d,fit,free})=>`<button class="btn ghost sm" data-act="hosp" data-v="${v.id}" data-h="${h.id}" ${!free&&any?'disabled':''} style="${fit&&free?'':'opacity:.7'}">${ic('hosp',15)}${esc(h.name)} · ${kmT(d)} · ${!fit?'ohne '+esc(v.patient.dep):free?free+' frei':'abgemeldet'}${h.own?' · eigene':''}</button>`).join('')}</div>${any?'':'<div class="ft" style="color:#b45309">Alle passenden Kliniken sind voll. Bring den Patienten in die nächste Notaufnahme.</div>'}`; } }
 if(r.req&&r.req.startsWith('cell:')){ const v=G.veh(r.req.slice(5)); if(v){ const pws=s.stations.filter(x=>(REG.jail||['pw','bepo']).includes(x.type)).map(x=>({x,d:G.km(v.ll,x.ll)})).sort((a,b)=>a.d-b.d);
  acts=`<div class="btns" style="margin-top:8px">${pws.map(({x,d})=>`<button class="btn ghost sm" data-act="cell" data-v="${v.id}" data-s="${x.id}">${ic('shield',15)}${esc(x.name)} · ${kmT(d)}${x.ext.includes(REG.cells||'Zellentrakt')?' · Zellen':''}</button>`).join('')||'<span class="t2">Keine Polizeiwache vorhanden</span>'}</div>`; } }
 if(r.req&&r.req.startsWith('nachf:')) acts=`<div class="btns" style="margin-top:8px"><button class="btn sm" data-act="nachf" data-r="${r.id}" data-m="${r.req.slice(6)}">Einsatz öffnen</button></div>`;
 return `<div class="row" style="align-items:start"><span class="fms f${r.f}">${fmsT(r.f)}</span><span><span class="t1" style="font-size:14px">${esc(r.who)}</span><br><span style="font-size:14px;color:#3f3f46">${esc(r.txt)}</span>${acts}</span><span class="t2">${r.t}</span></div>`; }
V.funk=()=>{ const s=S(); $('sTitle').textContent='Funk'; $('sSub').textContent='Statusmeldungen und Sprechwünsche'; const l=s.radio.slice().reverse(), req=l.filter(r=>r.req);
 return (req.length?`<h3 class="sec" style="margin-top:0">Sprechwünsche <span class="n">${req.length}</span></h3><div class="card soft" style="padding:0 12px">${req.map(funkRow).join('')}</div>`:'')+`<h3 class="sec">Verlauf</h3>${l.filter(r=>!r.req).slice(0,80).map(funkRow).join('')||'<p class="empty">Noch kein Funkverkehr.</p>'}`; };

V.wachen=()=>{ const s=S(); $('sTitle').textContent='Wachen'; $('sSub').textContent=s.stations.length+' Standorte'; $('sTools').innerHTML=`<button class="hb" data-act="build" aria-label="Neue Wache bauen">${ic('plus')}</button>`;
 const l=s.stations.filter(x=>filt==='alle'||STATION_TYPES[x.type].org===filt);
 return chips()+`<div class="grid">${l.map(x=>{const t=STATION_TYPES[x.type],vs=s.vehicles.filter(v=>v.st===x.id),ps=s.people.filter(p=>p.st===x.id);return`<button class="vt c-${t.org}" data-open="wache" data-id="${x.id}"><span class="hd"><span class="dot"></span><span class="t1">${esc(x.name)}</span></span><span class="t2">${t.name}</span><span class="lv">${Array.from({length:t.max},(_,i)=>`<i class="${i<x.lvl?'on':''}"></i>`).join('')}</span><span class="t2">Stufe ${x.lvl}/${t.max}${t.slots?` · ${vs.length}/${G.slotsOf(x)} Stellplätze`:''}${t.staff?` · ${ps.length}/${G.staffCap(x)} Personal`:''}</span></button>`}).join('')||'<p class="empty">Noch keine Wache gebaut.</p>'}</div>
 <h3 class="sec">Krankenhäuser</h3>${s.hospitals.map(h=>`<button class="row" data-open="klinik" data-id="${h.id}" style="--c:var(--red)"><span class="dot"></span><span><span class="t1">${esc(h.name)}</span><br><span class="t2">${h.dep.join(', ')}</span></span><span class="t2">${h.own?'Eigene':'Öffentlich'}</span></button>`).join('')}`; };
V.klinik=()=>{ const h=S().hospitals.find(x=>x.id===cur); if(!h) return null; if(h.own){ go('wache',h.id); return V.wache(); } $('sTitle').textContent=h.name; $('sSub').textContent=h.real?'Krankenhaus aus OpenStreetMap':'Öffentliches Krankenhaus';
 return `<div class="card"><h4>Aufnahmekapazität</h4>${h.dep.map(d=>{ const c=G.bedCap(h,d), f=G.bedFree(h,d); return `<div class="rate"><span>${esc(d)}</span><span class="t2">${f?f+' von '+c+' frei':'<b style="color:var(--red)">abgemeldet</b>'}</span><div class="prog"><i style="width:${c?(c-f)/c*100:100}%;background:${f?'#2563eb':'#d7192d'}"></i></div></div>`; }).join('')}<div class="ft">Belegte Plätze werden nach 4 bis 10 Spielstunden wieder frei.${h.real?' Name und Lage stammen aus OpenStreetMap, die Fachabteilungen sind geschätzt.':''}</div></div><p class="t2">Patienten ohne passende Fachabteilung bringen weniger Geld. In eine eigene Klinik gibt es 50 % mehr Vergütung.</p>`; };
V.wache=()=>{ const s=S(),x=G.st(cur); if(!x) return null; const t=STATION_TYPES[x.type]; $('sTitle').innerHTML=esc(x.name)+edit('renSt',x.id); $('sSub').textContent=t.name+(t.staff?' · '+s.people.filter(p=>p.st===x.id).length+' Personal':'');
 const T=[['info','Übersicht']]; if(t.slots) T.push(['veh','Fahrzeuge']); if(t.staff) T.push(['staff','Personal']); if(t.ext.length) T.push(['ext',x.type==='kh'?'Abteilungen':'Erweiterungen']);
 let b=tabs(T); const vs=s.vehicles.filter(v=>v.st===x.id), ps=s.people.filter(p=>p.st===x.id);
 if(tab==='info'){ b+=`<div class="card c-${t.org}"><h4>Ausbaustufe ${x.lvl} von ${t.max}</h4><div class="lv">${Array.from({length:t.max},(_,i)=>`<i class="${i<x.lvl?'on':''}"></i>`).join('')}</div>
  <div class="kv" style="margin-top:10px">${t.slots?`<span>Stellplätze</span><span>${vs.length} / ${G.slotsOf(x)}</span>`:''}${t.staff?`<span>Personal</span><span>${ps.length} / ${G.staffCap(x)}</span>`:''}${t.delay?`<span>Ausrückzeit Ehrenamt</span><span>~${Math.round(t.delay*.6*10/60*10)/10} min</span>`:''}<span>Bundesland</span><span>${esc(STATES[x.state]?.name||'')}</span><span>Laufende Kosten</span><span>${eur(t.price*.002*x.lvl)} / Tag</span></div></div>
  ${G.VOL.includes(x.type)?(()=>{ const a=G.ffAvail(x); return `<div class="card"><h4>Ehrenamtliche erreichbar: ${a.here} von ${a.total}</h4><div class="prog c-fw"><i style="width:${a.total?a.here/a.total*100:0}%"></i></div><div class="ft">${esc(a.text)}. Fahrzeuge rücken notfalls mit halber Besatzung aus.</div></div>`; })():''}
  ${t.sandbox?'<p class="t2">Super-Wache aus dem Sandkasten: alle Fahrzeuge und Erweiterungen des Bereichs, voll ausgebildetes Personal.</p>':''}
  <div class="btns">${x.lvl<t.max?`<button class="btn" data-act="up" data-id="${x.id}">${ic('up')}Ausbauen · ${mio(G.upCost(x))}</button>`:''}${t.slots?`<button class="btn ghost" data-act="buyAt" data-id="${x.id}">${ic('truck')}Fahrzeug kaufen</button>`:''}${t.staff?`<label class="btn ghost" style="gap:10px"><input type="checkbox" data-act="autohire" data-id="${x.id}" ${x.autoHire!==false?'checked':''}>Auto-Personal</label>`:''}<button class="btn ghost" data-act="sellSt" data-id="${x.id}">${ic('trash')}Verkaufen</button></div>`;
  if(['sfw','srd','spol'].includes(x.type)) b+=`<p class="t2" style="margin-top:12px">Mit dieser Schule dauern Lehrgänge für ${ORG[t.org]} halb so lang und kosten weniger.</p>`; }
 if(tab==='info'){ const here=s.vehicles.filter(v=>v.post===x.id); if(here.length) b+=`<h3 class="sec">Hierher verlegt <span class="n">${here.length}</span></h3>`+here.map(v=>`<button class="row c-${G.VT[v.type].org}" data-open="fahrzeug" data-id="${v.id}"><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.call)}</span><br><span class="t2">von ${esc(G.st(v.st)?.name||'')}</span></span><span class="fms f${v.fms}">${fmsT(v.fms)}</span></button>`).join(''); }
 if(tab==='veh') b+=vs.map(v=>`<button class="row c-${t.org}" data-open="fahrzeug" data-id="${v.id}"><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.name)}</span><br><span class="t2">${esc(v.call)}</span></span><span class="fms f${v.fms}">${fmsT(v.fms)}</span></button>`).join('')+`<div style="margin-top:12px"><button class="btn" data-act="buyAt" data-id="${x.id}" ${vs.length>=G.slotsOf(x)?'disabled':''}>${ic('plus')}Fahrzeug kaufen</button></div>`;
 if(tab==='staff') b+=ps.map(personRow).join('')||'<p class="empty">Kein Personal. Stelle über „Personal → Bewerber“ ein.</p>';
 if(tab==='ext') b+=`<div style="display:flex;flex-direction:column;gap:8px">${t.ext.map(([n,p])=>{const has=x.ext.includes(n);return`<div class="row"><span class="fms" style="background:${has?'#16a34a':'#d4d4d8'}">${has?ic('check',14):''}</span><span><span class="t1" style="font-size:14px">${esc(n)}</span><br><span class="t2">${has?'Vorhanden':'Schaltet neue Fahrzeuge und Einsätze frei'}</span></span>${has?'':`<button class="btn sm" data-act="ext" data-id="${x.id}" data-n="${esc(n)}">${p?mio(p):'Gratis'}</button>`}</div>`}).join('')}</div>`;
 return b; };

V.fuhrpark=()=>{ const s=S(); $('sTitle').textContent='Fuhrpark'; $('sSub').textContent=`${G.own().length} Fahrzeuge · ${VEHICLES.length} Typen`;
 let b=tabs([['mine','Meine Fahrzeuge'],['shop','Fahrzeug kaufen']]);
 if(tab==='mine'){ const l=G.own().filter(v=>(filt==='alle'||G.VT[v.type].org===filt)&&(!q||(v.name+' '+v.call+' '+v.type).toLowerCase().includes(q.toLowerCase()))).sort((a,b)=>a.st.localeCompare(b.st)||a.call.localeCompare(b.call));
  b+=`<input class="search" id="q" type="search" placeholder="Suchen: Name, Funkrufname, Typ" value="${esc(q)}">`+chips()+(l.map(v=>`<button class="row c-${G.VT[v.type].org}" data-open="fahrzeug" data-id="${v.id}"><span class="ub">${esc(v.type)}</span><span><span class="t1" style="font-size:14px">${esc(v.name)}</span><br><span class="t2">${esc(v.call)} · ${esc(G.st(v.st)?.name)}</span></span><span class="fms f${v.fms}">${fmsT(v.fms)}</span></button>`).join('')||'<p class="empty">Keine Fahrzeuge.</p>'); }
 if(tab==='shop'){ const l=VEHICLES.filter(v=>(filt==='alle'||v[2]===filt)&&(!q||(v[0]+' '+v[1]+' '+v[3]).toLowerCase().includes(q.toLowerCase())));
  b+=`<input class="search" id="q" type="search" placeholder="Suchen: HLF, Drehleiter, SEK …" value="${esc(q)}">`+chips()+`<div class="grid">${l.map(v=>{const lk=s.level<v[7];return`<button class="vt c-${v[2]}" data-act="buy" data-t="${esc(v[0])}" style="${lk?'opacity:.55':''}"><span class="hd"><span class="ub">${esc(v[0])}</span><span class="t2" style="margin-left:auto">${esc(v[3])}</span></span><span class="t2">${esc(v[1])}</span><span class="t2">Besatzung ${v[4]?v[4]+(v[5]>v[4]?'–'+v[5]:''):'keine (Abrollbehälter/Anhänger)'}${v[9]?' · '+esc(v[9]):''}</span>${lk?`<span class="lk">Ab Level ${v[7]}</span>`:v[8]?`<span class="lk">${esc(reqText(v[8]))}</span>`:''}<span class="pr">ab ${eur(v[6])}</span></button>`}).join('')}</div>`; }
 return b; };
function reqText(r){ const [k,v]=r.split(':'); return k==='ext'?'Erweiterung '+v:k==='st'?'Wache '+STATION_TYPES[v].name:'Benötigt '+v+' an der Wache'; }
V.kauf=()=>{ const s=S(),vt=G.VT[buyType]; if(!vt) return null; $('sTitle').textContent='Fahrzeug kaufen'; $('sSub').textContent=vt.name;
 const hosts=s.stations.filter(x=>G.hostOk(x,vt)); if(!buySt||!hosts.find(h=>h.id===buySt)) buySt=(hosts.find(h=>!G.reqMissing(h,buyType))||hosts[0])?.id; const stn=G.st(buySt);
 const err=stn?G.reqMissing(stn,buyType):'Keine passende Wache. Baue zuerst eine '+(GROUP_HOST[vt.group]?GROUP_HOST[vt.group].map(k=>STATION_TYPES[k].name).join(' oder '):'Wache für '+ORG[vt.org])+'.';
 const M_=MODULES[vt.org], total=vt.price+[...mods].reduce((a,k)=>a+M_[k][1],0);
 return `<button class="btn ghost sm" data-act="back" style="margin-bottom:12px">${ic('back',15)}Zurück</button>
 <div class="card c-${vt.org}" style="display:flex;gap:12px;align-items:center"><span class="ub" style="height:34px;font-size:14px">${esc(vt.short)}</span><span><b>${esc(vt.name)}</b><br><span class="t2">${esc(vt.group)} · Besatzung ${vt.crewMin||'keine'}${vt.crewMax>vt.crewMin?'–'+vt.crewMax:''}${vt.course?' · Pflicht: '+esc(vt.course):''} · ${REG.speed?REG.speed(vt.kmh):vt.kmh+' km/h'}</span></span></div>
 <label class="field"><span>Wache</span><select id="bSt">${hosts.map(h=>`<option value="${h.id}" ${h.id===buySt?'selected':''}>${esc(h.name)}</option>`).join('')||'<option>Keine passende Wache</option>'}</select></label>
 <label class="field"><span>Fahrzeugname</span><input id="bName" maxlength="30" value="${esc(vt.short)}"></label>
 <label class="field"><span>Funkrufname</span><input id="bCall" maxlength="40" value="${esc(stn?G.nextCall(stn,buyType):'')}"></label>
 ${vt.crewMin?`<div class="card soft"><h4 style="text-align:center;margin-bottom:10px">Erweiterungsslots</h4><div class="slots">${M_.map(([n,p],k)=>`<button class="slot" data-mod="${k}" aria-pressed="${mods.has(k)}">${esc(n)}<span class="p">${eur(p)}</span></button>`).join('')}</div></div>`:''}
 ${err?`<div class="card" style="background:#fffbeb;border-color:#fde68a"><p style="color:#92400e">${esc(err)}</p></div>`:''}
 <p style="text-align:center;font-weight:800;font-size:17px;margin:14px 0 0">Gesamtpreis: ${eur(total)}</p>
 <div class="foot"><button class="btn" data-act="doBuy" ${err||s.cash<total?'disabled':''}>${ic('truck')}${s.cash<total?'Nicht genug Geld':'Fahrzeug kaufen'}</button></div>`; };
V.fahrzeug=()=>{ const s=S(),v=G.veh(cur); if(!v) return null; const vt=G.VT[v.type],x=G.st(v.st); $('sTitle').innerHTML=esc(v.name)+edit('renV',v.id); $('sSub').textContent=vt.name;
 const crew=(v.crew||[]).map(G.person).filter(Boolean), iss=G.crewIssue(v), m=v.mission&&G.mission(v.mission);
 return `<div class="card c-${vt.org}"><div class="kv"><span>Funkrufname</span><span>${esc(v.call)} ${edit('renCall',v.id)}</span><span>Status</span><span><span class="fms f${v.fms}" style="vertical-align:-7px">${fmsT(v.fms)}</span> ${G.FMS_T[v.fms]}</span><span>Wache</span><span>${esc(x?.name)}</span>${v.post?`<span>Verlegt nach</span><span><b>${esc(G.st(v.post)?.name||'')}</b></span>`:''}${v.patrol?`<span>Streife</span><span><b>${esc(v.patrol.name)}</b></span>`:''}<span>Höchstgeschwindigkeit</span><span>${REG.speed?REG.speed(vt.kmh):vt.kmh+' km/h'}</span><span>Besatzung</span><span>${vt.crewMin||'keine'}${vt.course?' · '+esc(vt.course):''}</span>${v.mods.length?`<span>Ausstattung</span><span>${v.mods.map(esc).join(', ')}</span>`:''}${m?`<span>Einsatz</span><span>${esc(m.explored?m.name:'Unklare Lage')}</span>`:''}</div>
 ${iss&&G.isFree(v)?`<div class="ft" style="color:#b45309">${esc(iss)}</div>`:''}</div>
 ${crew.length?`<h3 class="sec">Besatzung</h3>${crew.map(personRow).join('')}`:''}
 <div class="btns" style="margin-top:12px">${m?`<button class="btn" data-open="einsatz" data-id="${m.id}">Zum Einsatz</button>`:''}${v.fms===2?`<button class="btn ghost" data-act="fms6" data-id="${v.id}">Außer Dienst (6)</button>`:''}${v.fms===6?`<button class="btn green" data-act="fms2" data-id="${v.id}">Wieder einsatzbereit</button>`:''}${G.PATROL_TYPES.includes(v.type)?(v.patrol?`<button class="btn ghost" data-act="endpatrol" data-id="${v.id}">${ic('x')}Streife beenden</button>`:G.isFree(v)?`<button class="btn ghost" data-act="patrol" data-id="${v.id}">${ic('radar')}Auf Streife</button>`:''):''}${v.fms===2&&!v.patrol?`<button class="btn ghost" data-act="post" data-id="${v.id}">${ic('pin')}Standort verlegen</button>`:''}${v.post&&(v.fms===2||v.fms===1)?`<button class="btn ghost" data-act="unpost" data-id="${v.id}">${ic('back')}Zur Heimatwache</button>`:''}${(v.fms===2||v.fms===6)&&!v.post?`<button class="btn ghost" data-act="moveV" data-id="${v.id}">${ic('swap')}Fest an andere Wache</button><button class="btn ghost" data-act="sellV" data-id="${v.id}">${ic('trash')}Verkaufen</button>`:''}</div>`; };

function personRow(p){ const r=G.rankInfo(p); return `<button class="row c-${p.org}" data-open="person" data-id="${p.id}" style="align-items:start"><span class="dot" style="margin-top:6px"></span><span><span class="t1" style="font-size:14px">${esc(p.name)}</span><br><span class="t2"><b style="color:#3f3f46">${esc(r.title)}</b> · ${esc(G.st(p.st)?.name||'Ohne Wache')}${p.busy?' · im Einsatz':''}${p.training?' · im Lehrgang '+esc(p.training.course):''}</span><div class="ext" style="margin-top:6px">${p.courses.map(c=>`<span class="on">${esc(c)}</span>`).join('')}</div></span><span class="t2">${ic('back',14).replace('M15 5l-7 7 7 7','M9 5l7 7-7 7')}</span></button>`; }
V.personal=()=>{ const s=S(); $('sTitle').textContent='Personal'; $('sSub').textContent=`${s.people.length} Einsatzkräfte · Gehälter ${eur(s.people.reduce((a,p)=>a+SALARY[p.org],0))} im Monat`;
 let b=tabs([['staff','Mitarbeiter'],['apply','Bewerber'],['train','Lehrgänge']]);
 if(tab==='staff'){ const l=s.people.filter(p=>(filt==='alle'||p.org===filt)&&(!q||(p.name+' '+p.courses.join(' ')+' '+(G.st(p.st)?.name||'')).toLowerCase().includes(q.toLowerCase())));
  b+=`<input class="search" id="q" type="search" placeholder="Suchen: Name, Lehrgang, Wache" value="${esc(q)}">`+chips()+(l.slice(0,150).map(personRow).join('')||'<p class="empty">Kein Personal.</p>')+(l.length>150?`<p class="t2">${l.length-150} weitere, bitte Suche nutzen.</p>`:''); }
 if(tab==='apply'){ const l=s.applicants.filter(a=>filt==='alle'||a.org===filt); b+=chips()+`<p class="t2" style="margin:0 0 8px">Einstellung kostet 1.500 €. Neue Bewerbungen kommen laufend nach.</p>`+(l.map(a=>{ const hosts=s.stations.filter(x=>STATION_TYPES[x.type].org===a.org&&STATION_TYPES[x.type].staff);
   return `<div class="row c-${a.org}" style="align-items:start"><span class="dot" style="margin-top:6px"></span><span><span class="t1" style="font-size:14px">${esc(a.name)}</span><br><span class="t2">${ORG[a.org]} · ${eur(SALARY[a.org])} im Monat · ${a.xp} Erfahrungspunkte</span><div class="ext" style="margin-top:6px">${a.courses.map(c=>`<span class="on">${esc(c)}</span>`).join('')}</div></span><span>${hosts.length?`<select data-hire="${a.id}" class="btn ghost sm" style="max-width:160px"><option value="">Einstellen …</option>${hosts.map(h=>`<option value="${h.id}">${esc(h.name)}</option>`).join('')}</select>`:'<span class="t2">Keine Wache</span>'}</span></div>`; }).join('')||'<p class="empty">Gerade keine Bewerbungen.</p>'); }
 if(tab==='train'){ const opts=[...new Set(s.people.flatMap(p=>G.courseFor(p)))]; const c=q&&COURSES.find(x=>x[0]===q)?q:opts[0]; const C=c&&G.COURSE[c];
  b+=opts.length?`<label class="field"><span>Lehrgang</span><select id="tc">${opts.map(o=>`<option ${o===c?'selected':''}>${esc(o)}</option>`).join('')}</select></label>
  <div class="card soft"><div class="kv"><span>Dauer</span><span>${C.min*(G.hasSchool(C.org)?1:2)} Spielminuten${G.hasSchool(C.org)?'':' (ohne Schule doppelt)'}</span><span>Kosten je Person</span><span>${eur(C.cost*(G.hasSchool(C.org)?1:1.5))}</span>${C.pre?`<span>Voraussetzung</span><span>${esc(C.pre)}</span>`:''}</div></div>
  <h3 class="sec">Teilnehmer wählen <span class="n">${selP.size} gewählt</span></h3>${s.people.filter(p=>G.courseFor(p).includes(c)).map(p=>`<label class="vsel c-${p.org}${p.busy||p.training?' dis':''}"><input type="checkbox" data-selp="${p.id}" ${selP.has(p.id)?'checked':''} ${p.busy||p.training?'disabled':''}><span class="dot"></span><span><span class="t1" style="font-size:14px">${esc(p.name)}</span><br><span class="t2">${esc(G.st(p.st)?.name||'')}${p.training?' · im Lehrgang':p.busy?' · im Einsatz':''}</span></span><span></span></label>`).join('')}
  <div class="foot"><button class="btn" data-act="train" data-c="${esc(c)}" ${selP.size?'':'disabled'}>${ic('school')}Lehrgang starten${selP.size?' · '+eur(C.cost*(G.hasSchool(C.org)?1:1.5)*selP.size):''}</button></div>`:'<p class="empty">Gerade kann niemand einen Lehrgang besuchen.</p>'; }
 return b; };
V.person=()=>{ const s=S(),p=G.person(cur); if(!p) return null; $('sTitle').innerHTML=esc(p.name)+edit('renP',p.id); $('sSub').textContent=ORG[p.org];
 const hosts=s.stations.filter(x=>(STATION_TYPES[x.type].org===p.org||(p.courses.includes('Pilot (Hubschrauber)')&&['lrs','phs'].includes(x.type)))&&STATION_TYPES[x.type].staff);
 return `<div class="card c-${p.org}"><div class="kv"><span>Wache</span><span>${esc(G.st(p.st)?.name||'Ohne Wache')}</span><span>Gehalt</span><span>${eur(SALARY[p.org])} im Monat</span><span>Status</span><span>${p.busy?'Im Einsatz':p.training?'Lehrgang '+esc(p.training.course)+' bis '+G.clockStr(p.training.until):'Verfügbar'}</span><span>Einsätze</span><span>${p.ops||0}</span></div></div>
 ${(()=>{ const r=G.rankInfo(p), n=r.next; const pr=n&&n.xp?Math.min(100,(p.xp||0)/n.xp*100):100;
  return `<div class="card"><div class="rk"><span class="badge">${ic('medal')}</span><span><span class="t2">${esc(r.kind)} · ${esc(STATES[r.state]?.name||'')}</span><br><b style="font-size:17px">${esc(r.title)}</b>${r.fn&&r.qual!==r.title?`<br><span class="t2">${esc(r.qual)}</span>`:''}</span></div>
  <div class="kv" style="margin-top:12px"><span>Erfahrung</span><span>${Math.round(p.xp||0)} Punkte</span>${n?`<span>Nächste Stufe</span><span>${esc(n.title)}</span>`:'<span>Laufbahn</span><span>Höchste Stufe erreicht</span>'}</div>
  ${n?`<div class="prog c-${p.org}" style="margin-top:10px"><i style="width:${pr}%"></i></div><div class="ft">${n.xp&&(p.xp||0)<n.xp?`Noch ${Math.ceil(n.xp-(p.xp||0))} Punkte aus Einsätzen. `:''}${n.course?`Für die Beförderung fehlt der Lehrgang „${esc(n.course)}“.`:''}${n.note?' '+esc(n.note)+'.':''}${!n.course&&n.xp&&(p.xp||0)>=n.xp?'Beförderung beim nächsten Einsatz.':''}</div>`:''}
  <div class="ft">Beförderungen passieren automatisch, sobald genug Erfahrung gesammelt ist. Die Dienstgrade richten sich nach Bundesland und Wache.</div></div>`; })()}
 <h3 class="sec">Ausbildung</h3><div class="ext">${p.courses.map(c=>`<span class="on">${esc(c)}</span>`).join('')}</div>
 ${G.courseFor(p).length&&!p.training?`<h3 class="sec">Lehrgang belegen</h3><div class="ext">${G.courseFor(p).map(c=>`<button class="off" data-act="train1" data-c="${esc(c)}" data-id="${p.id}">+ ${esc(c)}</button>`).join('')}</div>`:''}
 <label class="field" style="margin-top:16px"><span>Wache wechseln</span><select data-act="transfer" data-id="${p.id}">${hosts.map(h=>`<option value="${h.id}" ${h.id===p.st?'selected':''}>${esc(h.name)}</option>`).join('')}</select></label>
 <div class="btns"><button class="btn ghost" data-act="renP" data-id="${p.id}">${ic('edit')}Umbenennen</button>${REG.words?'':`<button class="btn ghost" data-act="femP" data-id="${p.id}">${p.f?'Männliche Form':'Weibliche Form'}</button>`}${s.mode==='sandbox'?`<button class="btn ghost" data-act="xpP" data-id="${p.id}">${ic('up')}+1.000 Erfahrung</button>`:''}<button class="btn ghost" data-act="fireP" data-id="${p.id}">${ic('trash')}Entlassen</button></div>`; };
/* Statistik mit Verlauf: Diagramme als SVG, Farben je Bereich (Reihenfolge Feuerwehr, Polizei, Rettungsdienst geprüft) */
const SEGS=REG.segs||[{n:'Feuerwehr',s:'FW',o:['fw'],c:'#d7192d'},{n:'Polizei',s:'POL',o:['pol'],c:'#2563eb'},{n:'Rettungsdienst',s:'RD',o:['rd'],c:'#e8590c'}];
const segv=(d,g)=>g.o.reduce((a,o)=>a+(d[o]||0),0), sumv=d=>SEGS.reduce((a,g)=>a+segv(d,g),0);
const nice=v=>{ if(v<=0) return 1; const p=Math.pow(10,Math.floor(Math.log10(v))), f=v/p; return (f<=1?1:f<=2?2:f<=5?5:10)*p; };
const topR=(x,y,w,h,r)=>{ r=Math.min(r,w/2,h); return h<=0?'':`M${x},${y+h}V${y+r}Q${x},${y} ${x+r},${y}H${x+w-r}Q${x+w},${y} ${x+w},${y+r}V${y+h}Z`; };
const bottomR=(x,y,w,h,r)=>{ r=Math.min(r,w/2,h); return h<=0?'':`M${x},${y}V${y+h-r}Q${x},${y+h} ${x+r},${y+h}H${x+w-r}Q${x+w},${y+h} ${x+w},${y+h-r}V${y}Z`; };
const tipAttr=t=>`data-tip="${esc(t)}"`;
function chartMissions(D){ const W=620,Hh=190,L=34,B=24,T=8, n=D.length, bw=(W-L)/n, max=nice(Math.max(1,...D.map(sumv))), y=v=>T+(Hh-T-B)*(1-v/max);
 let g=''; for(let i=0;i<=4;i++){ const v=max*i/4, yy=y(v); g+=`<line class="gl" x1="${L}" x2="${W}" y1="${yy}" y2="${yy}"/><text x="${L-6}" y="${yy+4}" text-anchor="end">${Math.round(v)}</text>`; }
 D.forEach((d,i)=>{ const x=L+i*bw+bw*.18, w=bw*.64; let acc=0; const segs=SEGS.filter(g=>segv(d,g)>0);
  segs.forEach((k,j)=>{ const val=segv(d,k), y0=y(acc+val), h=y(acc)-y0-(j?2:0); acc+=val; g+=j===segs.length-1?`<path d="${topR(x,y0,w,Math.max(0,h),4)}" fill="${k.c}"/>`:`<rect x="${x}" y="${y0}" width="${w}" height="${Math.max(0,h-2)}" fill="${k.c}"/>`; });
  if(i%Math.ceil(n/10)===0||i===n-1) g+=`<text x="${x+w/2}" y="${Hh-6}" text-anchor="middle">${d.lab}</text>`;
  g+=`<rect x="${L+i*bw}" y="${T}" width="${bw}" height="${Hh-T-B}" fill="transparent" ${tipAttr(`${d.lab}${d.cur?' (heute)':''}${SEGS.map(g=>`\n${g.n} ${segv(d,g)}`).join('')}${d.failed?'\nÜbernommen '+d.failed:''}`)}/>`; });
 return `<svg class="chart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Erledigte Einsätze pro Tag">${g}</svg>`; }
function chartSaldo(D){ const W=620,Hh=170,L=56,B=24,T=8,n=D.length,bw=(W-L)/n, vals=D.map(d=>d.earned-d.spent), m=nice(Math.max(1,...vals.map(Math.abs))), mid=T+(Hh-T-B)/2, sc=(Hh-T-B)/2/m;
 let g=`<line x1="${L}" x2="${W}" y1="${mid}" y2="${mid}" stroke="#a1a1aa"/>`; [m,-m].forEach(v=>g+=`<line class="gl" x1="${L}" x2="${W}" y1="${mid-v*sc}" y2="${mid-v*sc}"/><text x="${L-6}" y="${mid-v*sc+4}" text-anchor="end">${v>0?'+':'−'}${mio(Math.abs(v)).replace(' €','')}</text>`);
 D.forEach((d,i)=>{ const v=vals[i], x=L+i*bw+bw*.18, w=bw*.64, h=Math.abs(v)*sc; g+=v>=0?`<path d="${topR(x,mid-h,w,h,4)}" fill="#2563eb"/>`:`<path d="${bottomR(x,mid,w,h,4)}" fill="#d7192d"/>`;
  if(i%Math.ceil(n/10)===0||i===n-1) g+=`<text x="${x+w/2}" y="${Hh-6}" text-anchor="middle">${d.lab}</text>`;
  g+=`<rect x="${L+i*bw}" y="${T}" width="${bw}" height="${Hh-T-B}" fill="transparent" ${tipAttr(`${d.lab}\nEinnahmen ${eur(d.earned)}\nAusgaben ${eur(d.spent)}\nSaldo ${v>=0?'+':'−'}${eur(Math.abs(v))}`)}/>`; });
 return `<svg class="chart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Tagessaldo">${g}</svg>`; }
function chartCash(D){ const W=620,Hh=150,L=56,B=24,T=10,n=D.length, v=D.map(d=>d.cash), lo=Math.min(...v), hi=Math.max(...v), pad=(hi-lo)*.1||Math.max(1,hi*.05), a=lo-pad, b=hi+pad, x=i=>L+(n>1?i*(W-L-10)/(n-1):(W-L)/2), y=c=>T+(Hh-T-B)*(1-(c-a)/(b-a));
 let g=''; [a+(b-a)*.15,a+(b-a)*.85].forEach(c=>g+=`<line class="gl" x1="${L}" x2="${W}" y1="${y(c)}" y2="${y(c)}"/><text x="${L-6}" y="${y(c)+4}" text-anchor="end">${mio(c).replace(' €','')}</text>`);
 g+=`<polyline fill="none" stroke="#18181b" stroke-width="2" stroke-linejoin="round" points="${v.map((c,i)=>x(i)+','+y(c)).join(' ')}"/>`;
 D.forEach((d,i)=>{ if(i%Math.ceil(n/10)===0||i===n-1) g+=`<text x="${x(i)}" y="${Hh-6}" text-anchor="middle">${d.lab}</text>`; g+=`<rect x="${x(i)-(W-L)/n/2}" y="${T}" width="${(W-L)/n}" height="${Hh-T-B}" fill="transparent" ${tipAttr(d.lab+'\nKontostand '+eur(d.cash))}/>`; });
 g+=`<circle cx="${x(n-1)}" cy="${y(v[n-1])}" r="4" fill="#18181b" stroke="#fff" stroke-width="2"/>`;
 return `<svg class="chart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Kontostand am Tagesende">${g}</svg>`; }
let statRange=14;
V.stats=()=>{ const s=S(); $('sTitle').textContent='Statistik'; $('sSub').textContent=s.name+' · '+s.city.name; const d=s.stats.done;
 const D=[...s.hist,Object.assign({},s.today,{cash:s.cash,cur:true})].slice(-statRange);
 return `<div class="grid" style="margin-bottom:12px">${[['Einsätze erledigt',sumv(d)],['Ø Bewertung',s.stats.rated?(s.stats.stars/s.stats.rated).toFixed(1).replace('.',',')+' ★':'–'],['Übernommen (verfehlt)',s.stats.failed||0],['Großlagen',s.stats.big||0],['Beförderungen',s.stats.promotions||0],['Einnahmen',mio(s.stats.earned)],['Ausgaben',mio(s.stats.spent)],['Patienten transportiert',s.stats.patients],['Festnahmen übergeben',s.stats.prisoners]].map(([k,v])=>`<div class="card" style="margin:0"><span class="t2">${k}</span><div style="font-size:24px;font-weight:800">${v}</div></div>`).join('')}</div>
 <div class="chips">${[[7,'7 Tage'],[14,'14 Tage'],[30,'30 Tage'],[120,'Alles']].map(([k,n])=>`<button class="chip" data-range="${k}" aria-pressed="${statRange===k}">${n}</button>`).join('')}</div>
 <div class="card"><h4>Erledigte Einsätze pro Tag</h4><div class="legend">${SEGS.map(g=>`<span><i style="background:${g.c}"></i>${g.n}</span>`).join('')}</div>${chartMissions(D)}</div>
 <div class="card"><h4>Tagessaldo</h4><div class="legend"><span><i style="background:#2563eb"></i>Überschuss</span><span><i style="background:#d7192d"></i>Verlust</span></div>${chartSaldo(D)}</div>
 ${s.mode==='sandbox'?'':`<div class="card"><h4>Kontostand am Tagesende</h4>${chartCash(D)}</div>`}
 <div class="card"><h4>Verlauf als Tabelle</h4><div style="overflow-x:auto"><table class="tb"><thead><tr><th>Tag</th>${SEGS.map(g=>`<th>${g.s}</th>`).join('')}<th>Übern.</th><th>Ø ★</th><th>Einnahmen</th><th>Ausgaben</th><th>Kontostand</th></tr></thead><tbody>${D.slice().reverse().map(x=>`<tr><td>${x.lab}${x.cur?' (heute)':''}</td>${SEGS.map(g=>`<td>${segv(x,g)}</td>`).join('')}<td>${x.failed||0}</td><td>${x.rated?(x.stars/x.rated).toFixed(1).replace('.',','):'–'}</td><td>${eur(x.earned)}</td><td>${eur(x.spent)}</td><td>${s.mode==='sandbox'?'∞':mio(x.cash)}</td></tr>`).join('')}</tbody></table></div></div>
 <div class="card"><h4>Bestand</h4><div class="kv"><span>Wachen</span><span>${s.stations.length}</span><span>Fahrzeuge</span><span>${G.own().length}</span><span>Personal</span><span>${s.people.length}</span><span>Level</span><span>${s.level} (${Math.round(s.xp)} / ${G.xpNeed(s.level)} XP)</span></div></div>`; };

/* Gebietsabdeckung */
let covOrg=null;
V.abdeckung=()=>{ const s=S(); covOrg=covOrg||s.settings.cover||REG.cover[0]; s.settings.cover=covOrg; $('sTitle').textContent='Gebietsabdeckung'; $('sSub').textContent='Rot auf der Karte: dort ist gerade niemand schnell genug';
 const cv=G.coverage(covOrg), sug=G.coverSuggest(covOrg), all=REG.cover.map(o=>[o,G.coverage(o)]);
 return `<div class="chips">${REG.cover.map(k=>[k,ORG[k]]).map(([k,n])=>`<button class="chip" data-act="covOrg" data-v="${k}" aria-pressed="${covOrg===k}">${n}</button>`).join('')}</div>
 <div class="grid" style="margin-bottom:10px">${all.map(([o,c])=>`<div class="card c-${o}" style="margin:0"><span class="t2">${ORG[o]} in ${G.COVER_T[o]} min</span><div style="font-size:24px;font-weight:800">${c?Math.round(c.pct*100)+' %':'–'}</div><div class="prog"><i style="width:${c?c.pct*100:0}%"></i></div><div class="ft">${c?c.units+' freie Fahrzeuge':'Keine Wache'}</div></div>`).join('')}</div>
 ${sug?`<div class="card"><h4>Vorschlag</h4><p>${esc(sug.call)} (${esc(sug.type)}) von ${esc(sug.from)} nach <b>${esc(sug.to)}</b> verlegen. Das schließt etwa ${sug.pct} % der Fläche zusätzlich.</p><div style="margin-top:10px"><button class="btn sm" data-act="sug" data-v="${sug.vid}" data-s="${sug.sid}">${ic('pin',15)}Verlegen</button></div></div>`:cv&&cv.pct<1?'<div class="card"><h4>Kein Vorschlag</h4><p>Es gibt gerade kein freies Fahrzeug, das ohne neue Lücke verlegt werden kann. Mehr Fahrzeuge oder eine weitere Wache helfen.</p></div>':''}
 <p class="t2">Gezählt werden freie ${REG.orgs[covOrg].units} mit Besatzung, die mit Sonderrechten in ${G.COVER_T[covOrg]} Minuten ankommen. Verkehr und Wetter rechnen mit. Verlegte Fahrzeuge holst du im Fahrzeug über „Zur Heimatwache“ zurück.</p>`; };

/* Dienstgrad des Spielers */
V.rang=()=>{ const s=S(), r=G.playerRank(); $('sTitle').textContent='Dein Dienstgrad'; $('sSub').textContent=r.ls+' · '+r.stateName;
 return `<div class="card"><div class="rk"><span class="badge">${ic('medal')}</span><span><span class="t2">${esc(r.ls)}</span><br><b style="font-size:19px">${esc(r.fn)}</b><br><span class="t2">${esc(r.title)}</span></span></div>
 ${r.next&&s.mode!=='sandbox'?`<div class="kv" style="margin-top:12px"><span>Nächster Aufstieg</span><span>Level ${r.next.lvl}</span><span>Dann</span><span>${esc(r.next.fn)}, ${esc(r.next.title)}</span></div><div class="prog" style="margin-top:10px;--c:#facc15"><i style="width:${Math.min(100,s.xp/G.xpNeed(s.level)*100)}%"></i></div><div class="ft">Level ${s.level}: ${Math.round(s.xp)} von ${G.xpNeed(s.level)} Erfahrungspunkten</div>`:''}</div>
 <p class="t2">${REG.rankInfo?REG.rankInfo(r):`Disponenten in Leitstellen sind meist Beamte im feuerwehrtechnischen Dienst. Deine Funktion steigt mit dem Level, die Amtsbezeichnung folgt der Laufbahn der Berufsfeuerwehr in ${esc(r.stateName)}. Ziehst du in ein anderes Bundesland, ändern sich die Bezeichnungen.`}</p>
 <h3 class="sec">Aufstieg</h3><ul class="ladder">${r.all.map((x,i)=>`<li class="${i===r.idx?'on':i<r.idx?'past':''}"><span>Lv ${x.lvl}</span><span>${esc(x.fn)}<br><span class="t2">${esc(x.title)}</span></span></li>`).join('')}</ul>`; };

/* Kalender, Tageszeit und Wetter */
V.kalender=()=>{ const s=S(); $('sTitle').textContent='Kalender'; $('sSub').textContent=G.dateStr(undefined,true)+' · '+G.clockStr(s.clock)+UHR;
 const w=G.weather(), dl=G.daylight(), act=G.activeEvents(), up=G.upcoming(60).filter(e=>!act.some(a=>a.from===e.from&&a.id===e.id)); let fb=0; const list=up.filter(e=>e.id!=='fussball'||fb++<3);
 const hm=h=>{ const m=Math.round(h*60); return G.hm(Math.floor(m/60)%24,m%60); }, fmt=t=>{ const d=new Date(t); return {d:REG.dayLab?REG.dayLab(d):d.getDate()+'.'+(d.getMonth()+1)+'.',w:['So','Mo','Di','Mi','Do','Fr','Sa'][d.getDay()],h:G.hm(d.getHours(),d.getMinutes())}; };
 const fx=(REG.wxText||{glatt:'Viele Glätteunfälle, Anfahrt deutlich langsamer.',schnee:'Mehr Unfälle und Stürze, Anfahrt langsamer.',regen:'Mehr Verkehrsunfälle und Wasserschäden.',gewitter:'Blitzeinschläge, vollgelaufene Keller, umgestürzte Bäume.',sturm:'Umgestürzte Bäume, lose Dachteile. Hubschrauber fliegen langsamer.',nebel:'Auffahrunfälle, Anfahrt langsamer, Hubschrauber eingeschränkt.',hitze:'Wald- und Flächenbrände, Kreislaufprobleme, Badeunfälle.',klar:'Normale Einsatzlage.',wolken:'Normale Einsatzlage.'})[w.k];
 return `<div class="grid" style="margin-bottom:10px"><div class="card" style="margin:0"><span class="t2">Wetter</span><div style="display:flex;align-items:center;gap:8px;font-size:20px;font-weight:800">${ic(w.i,22)}${esc(w.n)} · ${tempT(w.temp)}</div><div class="ft">${fx}</div></div>
 <div class="card" style="margin:0"><span class="t2">Tageszeit</span><div style="display:flex;align-items:center;gap:8px;font-size:20px;font-weight:800">${ic(dl.night?'moon':'sun',22)}${dl.phase}</div><div class="ft">Sonnenaufgang ${hm(dl.rise)} · Sonnenuntergang ${hm(dl.set)}. Nachts mehr Polizeieinsätze, Ehrenamtliche brauchen länger.</div></div>
 <div class="card" style="margin:0"><span class="t2">Verkehr</span><div style="display:flex;align-items:center;gap:8px;font-size:20px;font-weight:800">${ic('truck',22)}${esc(G.traffic().n)}</div><div class="ft">${REG.rush||'Werktags 6:30–9 und 15:30–18:30 Uhr'} Berufsverkehr: Fahrten dauern bis zu 40 % länger, mit Sonderrechten etwa die Hälfte davon.</div></div></div>
 ${act.length?`<h3 class="sec">Gerade läuft</h3>${act.map(e=>{ const f=fmt(e.from); return `<div class="evrow now"><span class="dd">${f.d}<small>${f.w}</small></span><span><b>${esc(e.n)}</b>${e.forced?' <span class="kw">Sandkasten</span>':''}<br><span class="t2">${esc(e.desc)} · deutlich mehr Einsätze</span></span></div>`; }).join('')}`:''}
 <h3 class="sec">Die nächsten 60 Tage</h3>${list.map(e=>{ const f=fmt(e.from), t=fmt(e.to); return `<div class="evrow"><span class="dd">${f.d}<small>${f.w}</small></span><span><b>${esc(e.n)}</b><br><span class="t2">${e.hours?(REG.hm?G.hm(e.hours[0],0)+'–'+G.hm(e.hours[1],0):e.hours[0]+'–'+e.hours[1]+' Uhr')+' täglich bis '+t.d:f.h+UHR+' bis '+(t.d===f.d?'':t.w+' ')+t.h+UHR}${e.desc?' · '+esc(e.desc):''}</span></span></div>`; }).join('')||'<p class="empty">Keine Veranstaltungen in den nächsten 60 Tagen.</p>'}
 <p class="t2" style="margin-top:12px">${REG.calInfo?REG.calInfo(s.city.name):`Feste Termine: Silvester, Weihnachten, Weihnachtsmarkt, ${esc(STATES[s.state].name)}er Karnevalszeit, Tanz in den Mai, Halloween${['NI','SH','HH','HB','MV','NW','ST','BB','SN','TH'].includes(s.state)?', Osterfeuer':''}. Stadtfest, Stadtlauf und Heimspiele liegen jedes Jahr fest für ${esc(s.city.name)}.`}</p>`; };

V.sandbox=()=>{ const s=S(); if(s.mode!=='sandbox') return null; $('sTitle').textContent='Sandkasten'; $('sSub').textContent='Werkzeuge ohne Grenzen';
 const rate=s.settings.spawnRate??1; const B=(act,i,t,d)=>`<button class="row" data-act="${act}" style="--c:#18181b"><span class="tile" style="margin:0;width:36px;height:36px;background:var(--s2)">${ic(i,18)}</span><span><span class="t1" style="font-size:14px">${t}</span><br><span class="t2">${d}</span></span><span></span></button>`;
 return `<div class="card"><h4>Einsatz-Häufigkeit</h4><div class="seg" style="margin-top:8px;flex-wrap:wrap">${G.RATES.map(([v,n])=>`<button data-act="rate" data-v="${v}" aria-pressed="${rate===v}">${n}</button>`).join('')}</div><div class="ft">Bei „Chaos“ kommen Einsätze auch über die normale Obergrenze hinaus.</div></div>
 <div class="card"><h4>Spielgeschwindigkeit</h4><div class="seg" style="margin-top:8px">${[1,2,4,8].map(x=>`<button data-act="speed" data-v="${x}" aria-pressed="${s.settings.speed===x&&!G.paused}">${x}×</button>`).join('')}<button data-act="speed" data-v="0" aria-pressed="${G.paused}">Pause</button></div></div>
 <div class="card" style="padding:4px 14px">${B('sbPick','bolt','Einsatz auslösen','Einen der '+G.MISSIONS.length+' Einsätze gezielt starten')}${B('sbFinish','check','Alle Einsätze abschließen','Offene Einsätze sofort beenden und auszahlen')}${B('sbRecall','home','Alle Fahrzeuge zurück','Sofort Status 2 auf der Wache')}${B('sbStaff','users','Personal auffüllen','Alle Wachen voll besetzen')}${B('sbCourses','school','Alle Lehrgänge','Jeder Mitarbeiter bekommt alle Lehrgänge seiner Organisation')}${B('sbMax','up','Alle Wachen voll ausbauen','Höchste Stufe und alle Erweiterungen')}${B('sbSuper','star','Super-Wache bauen','Feuerwehr, Rettungsdienst oder Polizei mit allem, was der Bereich hat')}</div>
 <div class="card"><h4>Wetter</h4><div class="seg" style="margin-top:8px;flex-wrap:wrap">${Object.entries(G.WX).map(([k,w])=>`<button data-act="sbWx" data-v="${k}" aria-pressed="${s.weather.k===k}">${w.n}</button>`).join('')}</div></div>
 <div class="card"><h4>Uhrzeit springen</h4><div class="seg" style="margin-top:8px;flex-wrap:wrap">${(REG.hm?[6,12,18,22,2].map(h=>[h,REG.hm(h,0)]):[[6,'06 Uhr'],[12,'12 Uhr'],[18,'18 Uhr'],[22,'22 Uhr'],[2,'02 Uhr']]).map(([h,n])=>`<button data-act="sbTime" data-v="${h}">${n}</button>`).join('')}</div><div class="ft">Ändert nur Tageszeit und Datum, laufende Einsätze bleiben wie sie sind.</div></div>
 <div class="card"><h4>Veranstaltung starten</h4><div class="seg" style="margin-top:8px;flex-wrap:wrap">${G.EV_TYPES.map(k=>`<button data-act="sbEv" data-v="${k}">${(REG.evNames||{silvester:'Silvester',karneval:'Karneval',stadtfest:'Stadtfest',weihnachtsmarkt:'Weihnachtsmarkt',weihnachten:'Weihnachten',fussball:'Fußball',marathon:'Stadtlauf',halloween:'Halloween',osterfeuer:'Osterfeuer',maitanz:'Tanz in den Mai'})[k]}</button>`).join('')}</div><div class="ft">Läuft sechs Spielstunden lang.</div></div>
 <p class="t2">Geld, Level und Lehrgangszeiten spielen im Sandkasten keine Rolle. Bauen, Kaufen und Ausbauen ist kostenlos.</p>`; };
V.sbpick=()=>{ const s=S(); $('sTitle').textContent='Einsatz auslösen'; $('sSub').textContent='Tippe einen Einsatz an, er startet sofort';
 const l=G.MISSIONS.filter(m=>(filt==='alle'||m.org===filt)&&(!q||(m.name+' '+m.kw).toLowerCase().includes(q.toLowerCase())));
 return `<button class="btn ghost sm" data-act="sbBack" style="margin-bottom:12px">${ic('back',15)}Zurück</button><input class="search" id="q" type="search" placeholder="Suchen: Wohnungsbrand, VU, SEK …" value="${esc(q)}">`+chips()+`<p class="t2" style="margin:0 0 6px">${l.length} Einsätze</p>`+
  l.slice(0,120).map(m=>`<button class="row c-${m.org}" data-act="sbSpawn" data-t="${m.id}"><span class="dot"></span><span><span class="t1" style="font-size:14px">${esc(m.name)}</span><br><span class="t2"><span class="kw">${esc(m.kw)}</span>${m.big?'<b>Großlage</b> · ':''}${m.ev?'<b>Veranstaltung</b> · ':''}${Object.entries(m.need).map(([k,n])=>n+'× '+ROLES[k][0]).join(', ')}</span></span><span class="t2">${eur(m.reward)}</span></button>`).join('')+(l.length>120?`<p class="t2">${l.length-120} weitere, bitte Suche nutzen.</p>`:''); };

/* ---------- Bauen ---------- */
function buildDlg(){ const s=S(); dlg(`<h2>Neue Wache bauen</h2><p class="lead">Typ wählen, dann den Standort auf der Karte antippen. Kontostand ${mio(s.cash)}.</p>
 ${Object.entries(STATION_TYPES).filter(([,t])=>!t.sandbox||s.mode==='sandbox').sort((a,b)=>!!b[1].sandbox-!!a[1].sandbox).map(([k,t])=>{ const err=G.canBuild(k); return `<button class="row c-${t.org}" data-k="${k}" ${err?'style="opacity:.5"':''}><span class="dot"></span><span><span class="t1">${t.name}</span><br><span class="t2">${t.desc}${err?' · <b style="color:#b45309">'+err+'</b>':''}</span></span><span class="t1" style="font-size:14px;white-space:nowrap">${mio(t.price)}</span></button>`; }).join('')}
 <div style="margin-top:12px"><button class="btn ghost" id="bX" style="width:100%">Abbrechen</button></div>`);
 $('bX').onclick=closeDlg; $('dlgBox').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ const err=G.canBuild(b.dataset.k); if(err){ toast(err); return; } closeDlg(); placeStation(b.dataset.k); }); }

/* ---------- Aktionen ---------- */
$('sheet').addEventListener('click',async e=>{
 const f=e.target.closest('[data-f]'); if(f){ filt=f.dataset.f; render(true); return; }
 const so=e.target.closest('[data-sort]'); if(so){ S().settings.sort=so.dataset.sort; G.save(); render(true); return; }
 const rg=e.target.closest('[data-range]'); if(rg){ statRange=+rg.dataset.range; render(true); return; }
 const t=e.target.closest('[data-tab]'); if(t){ tab=t.dataset.tab; q=''; render(true); return; }
 const o=e.target.closest('[data-open]'); if(o&&!e.target.closest('[data-act]')){ open(o.dataset.open,o.dataset.id); return; }
 const md=e.target.closest('[data-mod]'); if(md){ const k=+md.dataset.mod; mods.has(k)?mods.delete(k):mods.add(k); keepForm(); render(true); restoreForm(); return; }
 const a=e.target.closest('[data-act]'); if(!a||a.tagName==='SELECT'||a.type==='checkbox') return; const act=a.dataset.act, id=a.dataset.id, s=S();
 const m=view==='einsatz'?G.mission(cur):null;
 if(act==='aao'&&m){ const r=G.aao(m); r.ids.forEach(i=>sel.add(i)); tab='einheiten'; render(true); if(r.missing.length) toast('Es fehlen: '+r.missing.map(([k,n])=>n+'× '+ROLES[k][0]).join(', ')); return; }
 if(act==='alarm'&&m&&sel.size){ const ids=[...sel]; sel.clear(); await G.alarm(m.id,ids); toast(ids.length+' Einheit'+(ids.length>1?'en':'')+' alarmiert'); render(true); M.sync(H); return; }
 if(act==='recall') { SFX.play('recall'); G.recall(id); render(true); return; }
 if(act==='hosp'){ try{ await G.toHospital(a.dataset.v,a.dataset.h); }catch(e){ toast(e.message); } render(true); badges(); return; }
 if(act==='tac'&&m){ tryDo(()=>G.setTactic(m.id,a.dataset.v)); render(true); return; }
 if(act==='post'){ const v=G.veh(id); if(!v) return; const tg=s.stations.filter(x=>x.id!==(v.post||v.st)&&!['kh','sfw','srd','spol'].includes(x.type)&&!G.isSuper(x));
  dlg(`<h2>Standort verlegen</h2><p class="lead">${esc(v.call)} fährt mit Besatzung zu einer anderen Wache und wird von dort alarmiert, bis du es zurückholst. So deckst du Lücken ab.</p>${tg.map(h=>`<button class="row" data-h="${h.id}"><span class="dot" style="--c:var(--${STATION_TYPES[h.type].org})"></span><span><span class="t1">${esc(h.name)}</span><br><span class="t2">${kmT(G.km(v.ll,h.ll))}</span></span><span></span></button>`).join('')}<div style="margin-top:12px"><button class="btn ghost" id="mX" style="width:100%">Abbrechen</button></div>`);
  $('mX').onclick=closeDlg; $('dlgBox').querySelectorAll('[data-h]').forEach(b=>b.onclick=async()=>{ closeDlg(); try{ await G.relocate(id,b.dataset.h); toast(v.call+' fährt nach '+G.st(b.dataset.h).name); }catch(e){ toast(e.message); } render(true); }); return; }
 if(act==='patrol'){ patrolDlg(id); return; }
 if(act==='endpatrol'){ await G.endPatrol(id); toast('Streife beendet'); render(true); return; }
 if(act==='unpost'){ try{ await G.unpost(id); toast('Rückverlegung zur Heimatwache'); }catch(e){ toast(e.message); } render(true); return; }
 if(act==='sug'){ try{ await G.relocate(a.dataset.v,a.dataset.s); toast('Verlegung läuft'); }catch(e){ toast(e.message); } render(true); return; }
 if(act==='covOrg'){ covOrg=a.dataset.v; S().settings.cover=covOrg; G.save(); render(true); M.sync(H); return; }
 if(act==='cell'){ await G.toCell(a.dataset.v,a.dataset.s); render(true); badges(); return; }
 if(act==='nachf'){ G.ackNachf(a.dataset.r); open('einsatz',a.dataset.m); badges(); return; }
  if(act==='nbHelp'&&m){ tryDo(()=>{ const q=G.neighborHelp(m.id); toast(`Nachbarleitstelle ${q.from} schickt ${q.units.length} Einheit${q.units.length>1?'en':''}`); }); render(true); hud(); M.sync(H); return; }
 if(act==='femP'){ const p=G.person(id); G.setFem(id,!p.f); render(true); return; }
 if(act==='xpP'){ G.sbXp(id,1000); render(true); return; }
 if(act==='sbWx'){ G.sbWeather(a.dataset.v); toast('Wetter: '+G.WX[a.dataset.v].n); hud(); render(true); return; }
 if(act==='sbTime'){ G.sbTime(+a.dataset.v); toast('Uhrzeit: '+G.clockStr(s.clock)+UHR); hud(); render(true); return; }
 if(act==='sbEv'){ G.forceEvent(a.dataset.v); toast('Veranstaltung läuft: '+(G.activeEvents().find(x=>x.id===a.dataset.v)||{n:a.dataset.v}).n); render(true); return; }
 if(act==='sbSuper'){ dlg(`<h2>Super-Wache bauen</h2><p class="lead">Danach den Standort auf der Karte antippen. Die Wache bekommt alle Fahrzeuge, alle Erweiterungen und voll ausgebildetes Personal ihres Bereichs.</p>${(REG.supers||['superfw','superrd','superpol']).map(k=>{const t=STATION_TYPES[k];return`<button class="row c-${t.org}" data-k="${k}"><span class="dot"></span><span><span class="t1">${t.name}</span><br><span class="t2">${VEHICLES.filter(v=>v[2]===t.org).length} Fahrzeuge · ${t.ext.length} Erweiterungen</span></span><span></span></button>`}).join('')}<div style="margin-top:12px"><button class="btn ghost" id="bX" style="width:100%">Abbrechen</button></div>`);
  $('bX').onclick=closeDlg; $('dlgBox').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ closeDlg(); placeStation(b.dataset.k); }); return; }
 if(act==='build'){ buildDlg(); return; }
 if(act==='rate'){ s.settings.spawnRate=+a.dataset.v; G.save(); render(true); toast('Einsatz-Häufigkeit geändert'); return; }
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
  dlg(`<h2>Fest an andere Wache</h2><p class="lead">${esc(v.name)} gehört danach dauerhaft zur neuen Wache. Den Funkrufnamen kannst du danach anpassen. Für eine vorübergehende Verlegung nimm „Standort verlegen“.</p>${hosts.map(h=>`<button class="row" data-h="${h.id}"><span class="dot" style="--c:var(--${G.VT[v.type].org})"></span><span><span class="t1">${esc(h.name)}</span><br><span class="t2">${esc(G.reqMissing(h,v.type)||'Platz frei')}</span></span><span></span></button>`).join('')}<div style="margin-top:12px"><button class="btn ghost" id="mX" style="width:100%">Abbrechen</button></div>`);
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
 if(t==='tick'){ const now=performance.now(); if(now-syncAt>250){ syncAt=now; M.sync(H); hud(); M.setAmbient(G.daylight().dark,S().weather.k); } if(['einsaetze','einsatz','funk','fahrzeug','wache','kalender','rang'].includes(view)&&now-lastR>1000) render(); if(view==='abdeckung'&&now-lastR>3000) render(); if(pk&&now-pkR>1000){ pkR=now; renderPeek(); } return; }
 if(t==='mission:new'){ newMissionSound(d); if(d.big) toast('Großlage: '+d.kw+' · '+d.addr); badges(); M.sync(H); return; }
 if(t==='mission:worse'){ SFX.play('worse',{gap:1500}); toast(`Einsatz ${d.m.nr}: Lage verschlimmert sich`); badges(); M.sync(H); return; }
 if(t==='mission:done'){ if(d.failed){ toast(`Einsatz ${d.m.nr} von der Nachbarleitstelle übernommen · ${eur(d.pay)}`); SFX.play('fail'); } else { toast(`Einsatz abgeschlossen · ${'★'.repeat(d.rating?d.rating.stars:0)} · +${eur(d.pay)}`); SFX.play(d.rating&&d.rating.stars>=5?'done5':'done',{gap:500}); SFX.play('cash',{delay:.45,gap:900}); } badges(); M.sync(H); return; }
 if(t==='alarm'){ if(d.n) departSound(d); return; }
 if(t==='levelup'){ setTimeout(()=>toast(`Level ${d} erreicht · neue Fahrzeuge und Einsätze freigeschaltet`),400); SFX.play('levelup'); return; }
 if(t==='promoted'){ if(d.player){ setTimeout(()=>toast(`Beförderung: Du bist jetzt ${d.r.fn}, ${d.r.title}`),1800); SFX.play('promo',{delay:1.6}); } else if(d.list&&d.list.length){ toast(d.list.length===1?`Beförderung: ${d.list[0].p.name} ist jetzt ${d.list[0].to}`:`${d.list.length} Beförderungen, siehe Funk`); } return; }
 if(t==='cash'){ if(/^Bau /.test(d.why)) SFX.play('build'); else if(/^Ausbau/.test(d.why)) SFX.play('upgrade'); else if(/^Kauf/.test(d.why)) SFX.play('buy'); else if(/^Verkauf/.test(d.why)) SFX.play('sell'); else if(/^Patiententransport/.test(d.why)) SFX.play('ekg',{gain:.7,gap:2500}); else if(/^Gefangene/.test(d.why)) SFX.play('cell',{gain:.7,gap:2500}); return; }
 if(t==='weather'){ toast('Wetter: '+G.WX[d.k].n); hud(); return; }
 if(t==='trained'){ SFX.play('trained',{gap:1500}); toast(`${d.p.name} hat den Lehrgang ${d.c} bestanden`); return; }
 if(t==='radio'){ if(d&&d.org!=='ls'&&d.org){ if(d.req) SFX.play('speak',{gap:2500}); else SFX.play('fms',{gap:1400,gain:.8}); } badges(); return; }
 if(t==='stations'){ poiLoad(); return; }
 if(t==='poi'){ M.sync(H); return; }
 if(t==='loaded'){ M.clear(); return; }
});

/* Tooltips für Diagramme */
const tip=$('tip'); const showTip=e=>{ const el=e.target.closest&&e.target.closest('[data-tip]'); if(!el){ tip.classList.remove('on'); return; } tip.textContent=el.dataset.tip; tip.classList.add('on'); const r=tip.getBoundingClientRect(); let x=e.clientX+14, y=e.clientY-r.height-10; if(x+r.width>innerWidth-8) x=e.clientX-r.width-14; if(y<8) y=e.clientY+16; tip.style.left=x+'px'; tip.style.top=y+'px'; };
$('sheet').addEventListener('pointermove',showTip); $('sheet').addEventListener('pointerdown',showTip); $('sheet').addEventListener('pointerleave',()=>tip.classList.remove('on')); $('sBody').addEventListener('scroll',()=>tip.classList.remove('on'));

document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('button,.row,.chip'); if(b&&!b.disabled) SFX.play('tap',{gap:60}); },true);
GL3D.onThunder=d=>SFX.play(d<1.1?'thunder':'thunder_far',{delay:.15+d*1.1,gap:300,rate:.9+Math.random()*.2,pan:Math.random()-.5});

/* ---------- Start ---------- */
M.init($('map'));
renderMenu();
G.loadMissions().then(()=>renderMenu());
M.onReady(()=>{ const l=lastSlot(); let ll=[9.4797,51.3127]; try{ const d=l&&JSON.parse(localStorage.getItem('leitstelle_slot_'+l.slot)); if(d) ll=d.stations[0]?.ll||d.city.ll; }catch(e){} M.startOrbit(ll); });
})();
