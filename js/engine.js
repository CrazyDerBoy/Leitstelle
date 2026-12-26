/* Leitstelle – Spiellogik: Spielstand, Zeit, Wetter, Kalender, Einsätze, Fahrzeuge, Personal, Dienstgrade, Routing */
const G = (() => {
 const SPEED = 5;                // 1 Sekunde echt = 5 Sekunden Spielzeit
 const MIN = 60000;              // eine Spielminute in Spiel-ms
 const HOUR = 60*MIN, DAYMS = 24*HOUR;
 const ORGS = Object.keys(REG.orgs), isLaw = o => REG.law.includes(o), NOVEH = REG.noVeh||['kh','sfw','srd','spol'], VOL = REG.vol||['ff'], ROLEN = REG.role||{pat:'FUSTW',amb:'RTW',als:'NEF',alsAlt:'RTH'};
 const zero = () => Object.fromEntries(ORGS.map(o=>[o,0])), cur = REG.cur||(n=>Math.round(n).toLocaleString('de-DE')+' €');
 const VT = {}; VEHICLES.forEach(v => VT[v[0]] = {short:v[0],name:v[1],org:v[2],group:v[3],crewMin:v[4],crewMax:v[5],price:v[6],lvl:v[7],req:v[8],course:v[9],kenner:v[10],kmh:v[11]});
 const ROLE_OF = {}; for (const [k,[,types]] of Object.entries(ROLES)) for (const t of types) (ROLE_OF[t] = ROLE_OF[t] || []).push(k);
 const COURSE = {}; COURSES.forEach(c => COURSE[c[0]] = {name:c[0],org:c[1],min:c[2],cost:c[3],pre:c[4]});
 const DEF_SET = {sound:true,speed:1,autoHosp:false,autoHire:true,buildings3d:true,siren:true,blue:true,sort:'neu',fem:false};
 const DEF_FILTER = {...Object.fromEntries(ORGS.map(o=>[o,true])),mis:true,stn:true,veh:true,hosp:true,open:false};
 let MISSIONS = [];
 let S = null, slot = 1, listeners = [], last = 0, routeCache = {}, geoQueue = [], geoBusy = false, online = false;
 const rnd = (a,b) => a + Math.random()*(b-a), ri = (a,b) => Math.floor(rnd(a,b+1)), pick = a => a[Math.floor(Math.random()*a.length)];
 const uid = p => p + (S.nextId++).toString(36);
 const emit = (t,d) => listeners.forEach(f => f(t,d));
 const km = (a,b) => {const dLa=(b[1]-a[1])*Math.PI/180,dLo=(b[0]-a[0])*Math.PI/180,x=Math.sin(dLa/2)**2+Math.cos(a[1]*Math.PI/180)*Math.cos(b[1]*Math.PI/180)*Math.sin(dLo/2)**2;return 12742*Math.asin(Math.sqrt(x))};
 const offset = (ll,dkm,ang) => [ll[0]+dkm*Math.cos(ang)/(111.32*Math.cos(ll[1]*Math.PI/180)), ll[1]+dkm*Math.sin(ang)/110.57];
 const pad = n => String(n).padStart(2,'0');
 const hash01 = s => { let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return ((h>>>0)%100000)/100000; };
 const hashInt = s => Math.floor(hash01(s)*100000);

 /* ---------- Datum und Uhrzeit ---------- */
 const today8 = () => { const d=new Date(); d.setHours(8,0,0,0); return d.getTime(); };
 const gdate = t => new Date((S?S.start:today8()) + (t??(S?S.clock:0)) + (S&&S.tOff||0));
 const hm = REG.hm||((h,m)=>pad(h)+':'+pad(m));
 const clockStr = t => { if(!S) { const m=Math.floor(t/MIN)+8*60; return hm(Math.floor(m/60)%24,m%60); } const d=gdate(t); return hm(d.getHours(),d.getMinutes()); };
 const day = t => Math.floor((t/MIN+8*60)/1440)+1;
 const WD = ['So','Mo','Di','Mi','Do','Fr','Sa'];
 const dateStr = (t,long) => { const d=gdate(t); if(REG.date) return REG.date(d,long); return (long?['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'][d.getDay()]+', ':WD[d.getDay()]+', ')+pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'+(long?d.getFullYear():''); };
 const hourF = () => { const d=gdate(); return d.getHours()+d.getMinutes()/60; };
 function sun(){ if(REG.sun) return REG.sun(gdate(),S.city.ll,S.state); const d=gdate(), y0=new Date(d.getFullYear(),0,1), doy=(d-y0)/DAYMS; const len=12+4.3*Math.cos(2*Math.PI*(doy-172)/365); const summer=d.getTimezoneOffset()<new Date(d.getFullYear(),0,1).getTimezoneOffset(); const noon=12.4+(summer?1:0); return {rise:noon-len/2,set:noon+len/2}; }
 function daylight(){ const h=hourF(), {rise,set}=sun(); let dark=0; if(h<12) dark=(rise+.25-h)/1.25; else dark=(h-(set-.25))/1.25; dark=Math.max(0,Math.min(1,dark)); return {dark,night:dark>.75,phase:dark>.75?'Nacht':dark>0?(h<12?'Morgendämmerung':'Abenddämmerung'):'Tag',rise,set}; }
 const isNight = () => daylight().night;
 const xpNeed = l => 400*l + 150*l*l;

 /* ---------- Wetter ---------- */
 const WX = REG.WX||{klar:{n:'Klar',i:'sun',v:1},wolken:{n:'Bewölkt',i:'cloud',v:1},regen:{n:'Regen',i:'rain',v:.92},gewitter:{n:'Gewitter',i:'bolt',v:.88},sturm:{n:'Sturm',i:'wind',v:.86},nebel:{n:'Nebel',i:'fog',v:.82},glatt:{n:'Glätte',i:'snow',v:.7},schnee:{n:'Schneefall',i:'snow',v:.76},hitze:{n:'Hitze',i:'sun',v:1}};
 const WX_SEASON = REG.wxSeason?m=>REG.wxSeason(m,S.state):m => m===12||m===1||m===2?{klar:3,wolken:3,regen:2,nebel:2,glatt:2,schnee:2,sturm:1}:m===11||m===3?{klar:3,wolken:3,regen:3,nebel:2,sturm:2,glatt:1}:m>=6&&m<=8?{klar:5,wolken:2,regen:1,gewitter:2,hitze:3,sturm:.5}:{klar:4,wolken:3,regen:3,nebel:1,sturm:1,gewitter:1};
 const WX_MISSION = REG.wxMission||{glatt:[/Verkehrsunfall|Glätte|Karambolage|Auffahr|Sturz|Fraktur|\bVU\b/i,3],schnee:[/Verkehrsunfall|Glätte|Sturz|Dach|\bVU\b/i,2.2],regen:[/Verkehrsunfall|Keller|Wasser|Unwetter|\bVU\b/i,1.8],gewitter:[/Blitz|Keller|Wasser|Baum|Unwetter|Brand/i,2.2],sturm:[/Baum|Dach|Sturm|Ast|Gerüst|Unwetter|Oberleitung/i,3.5],hitze:[/Wald|Flächen|Vegetation|Feld|Böschung|Kreislauf|Hitze|Kollaps|Badeunfall|Ertrink|VEG/i,3],nebel:[/Verkehrsunfall|Auffahr|\bVU\b/i,2]};
 const WX_BIG = REG.wxBig||[[/Glätte/,['glatt','schnee','nebel']],[/Sturm/,['sturm','gewitter']],[/Waldbrand/,['hitze']],[/Hochwasser/,['regen','gewitter']]];
 const TEMP = [2,3,7,12,16,19,21,21,17,12,7,3];
 function wxPick(){ const w=WX_SEASON(gdate().getMonth()+1); const tot=Object.values(w).reduce((a,b)=>a+b,0); let r=Math.random()*tot; for(const [k,v] of Object.entries(w)){ r-=v; if(r<=0) return k; } return 'klar'; }
 function setWeather(k,hours){ const prev=S.weather&&S.weather.k; S.weather={k,until:S.clock+(hours??rnd(3,9))*HOUR}; if(prev&&prev!==k){ radio('Leitstelle','ls',2,`Wetterlage: ${WX[k].n}.${WX[k].v<1?' Anfahrtszeiten verlängern sich.':''}`); emit('weather',S.weather); } }
 function weather(){ const k=S.weather.k, w=WX[k]; const d=gdate(); const base=(REG.temp?REG.temp(d.getMonth(),S.state):TEMP[d.getMonth()])+({hitze:12,glatt:-5,schnee:-4,nebel:-2,klar:1,regen:-1,gewitter:3}[k]||0)-(daylight().night?4:0); return {k,n:w.n,i:w.i,v:w.v,temp:Math.round(k==='glatt'||k==='schnee'?Math.min(base,0):base)}; }

 /* ---------- Kalender und Veranstaltungen ---------- */
 function easter(y){ const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1; return new Date(y,mo-1,da); }
 const EV_CACHE = {};
 function eventsYear(y){ const key=y+'|'+S.city.name+'|'+S.state; if(EV_CACHE[key]) return EV_CACHE[key]; if(REG.events) return EV_CACHE[key]=REG.events(y,{state:S.state,city:S.city.name,hs:hashInt(S.city.name),easter,HOUR}).sort((a,b)=>a.from-b.from);
  const st=S.state, city=S.city.name, E=[], hs=hashInt(city), D=(m,d,h=0,mi=0)=>new Date(y,m-1,d,h,mi).getTime(), e=easter(y), ed=(off,h)=>{ const d=new Date(e); d.setDate(d.getDate()+off); d.setHours(h,0,0,0); return d.getTime(); };
  E.push({id:'silvester',n:'Silvester',from:D(12,31,18),to:D(12,31,23,59)+5*HOUR,rate:2.2,share:.65,desc:'Feuerwerk: viele Brände, Verletzte und Einsätze für die Polizei'});
  E.push({id:'weihnachten',n:'Weihnachten',from:D(12,24,15),to:D(12,26,23,59),rate:1,share:.25,desc:'Christbaumbrände und Familienstreit'});
  E.push({id:'weihnachtsmarkt',n:'Weihnachtsmarkt '+city,from:D(11,25,0),to:D(12,23,23,59),hours:[15,22],rate:1.15,share:.2,desc:'Täglich von 15 bis 22 Uhr in der Innenstadt'});
  const strong=['NW','RP','SL','HE','BW','BY'].includes(st), kn={BY:'Fasching',BW:'Fastnacht',NW:'Karneval',RP:'Fastnacht',SL:'Fastnacht',HE:'Fastnacht'}[st]||'Fasching';
  E.push({id:'karneval',n:kn,from:ed(-52,10),to:ed(-47,3),rate:strong?1.6:1.1,share:strong?.4:.15,desc:'Weiberfastnacht bis Rosenmontag'+(strong?', '+STATES[st].name+' ist Hochburg':'')});
  if(['NI','SH','HH','HB','MV','NW','ST','BB','SN','TH'].includes(st)) E.push({id:'osterfeuer',n:'Osterfeuer',from:ed(-1,17),to:ed(0,2),rate:1.2,share:.35,desc:'Osterfeuer am Karsamstag'});
  E.push({id:'maitanz',n:'Tanz in den Mai',from:D(4,30,19),to:D(5,1,4),rate:1.3,share:.3,desc:'Feiern in der Nacht zum 1. Mai'});
  E.push({id:'halloween',n:'Halloween',from:D(10,31,16),to:D(10,31,23,59),rate:1.1,share:.2,desc:'Streiche und Sachbeschädigungen am Abend'});
  const sf=new Date(y,5,6+(hs%10)*7); while(sf.getDay()!==5) sf.setDate(sf.getDate()+1); sf.setHours(16,0,0,0);
  E.push({id:'stadtfest',n:'Stadtfest '+city,from:sf.getTime(),to:sf.getTime()+55*HOUR,rate:1.4,share:.35,desc:'Freitag bis Sonntag in der Innenstadt',center:true});
  const ma=new Date(y,8,1+(Math.floor(hs/10)%8)*7); while(ma.getDay()!==0) ma.setDate(ma.getDate()+1); ma.setHours(8,0,0,0);
  E.push({id:'marathon',n:'Stadtlauf '+city,from:ma.getTime(),to:ma.getTime()+6*HOUR,rate:1.2,share:.4,desc:'Straßen gesperrt, viele Läuferinnen und Läufer',center:true});
  for(let d=new Date(y,0,1);d.getFullYear()===y;d.setDate(d.getDate()+1)){ if(d.getDay()!==6) continue; const md=(d.getMonth()+1)*100+d.getDate(); if((md>520&&md<810)||md>1220||md<117) continue; const wk=Math.floor((d-new Date(y,0,1))/(7*DAYMS)); if((wk+hs)%2) continue;
   const f=new Date(d); f.setHours(14,0,0,0); E.push({id:'fussball',n:'Fußball-Heimspiel',from:f.getTime(),to:f.getTime()+4.5*HOUR,rate:1.15,share:.18,desc:'Anstoß 15:30 Uhr, An- und Abreise der Fans',center:true}); }
  E.forEach(x=>{ if(['weihnachtsmarkt','karneval'].includes(x.id)) x.center=true; });
  return EV_CACHE[key]=E.sort((a,b)=>a.from-b.from); }
 const EV_TYPES = REG.evTypes||['silvester','karneval','stadtfest','weihnachtsmarkt','weihnachten','fussball','marathon','halloween','osterfeuer','maitanz'];
 let evMemo={k:-1,v:[]};
 function activeEvents(){ if(!S) return []; const k=Math.floor((S.clock+(S.tOff||0))/MIN); if(evMemo.k===k&&evMemo.s===S) return evMemo.v; const t=gdate().getTime(), y=gdate().getFullYear(), h=gdate().getHours();
  const v=[...eventsYear(y-1),...eventsYear(y)].filter(e=>t>=e.from&&t<e.to&&(!e.hours||(h>=e.hours[0]&&h<e.hours[1])));
  if(S.forceEv&&S.forceEv.until>S.clock&&!v.some(e=>e.id===S.forceEv.id)){ const d=[...eventsYear(y),...eventsYear(y+1),...(REG.events?REG.events(y,{state:S.state,city:S.city.name,hs:hashInt(S.city.name),easter,HOUR,all:true}):[])].find(e=>e.id===S.forceEv.id); if(d) v.push(Object.assign({},d,{forced:true})); }
  evMemo={k,v,s:S}; return v; }
 function upcoming(days=60){ const t=gdate().getTime(), y=gdate().getFullYear(); return [...eventsYear(y),...eventsYear(y+1)].filter(e=>e.to>t&&e.from<t+days*DAYMS); }
 function forceEvent(id){ S.forceEv={id,until:S.clock+6*HOUR}; evMemo.k=-1; radio('Leitstelle','ls',2,'Veranstaltung gestartet: '+(activeEvents().find(e=>e.id===id)||{n:id}).n+'.'); save(); }

 /* ---------- Verkehr nach Uhrzeit ---------- */
 function traffic(){ const d=gdate(), h=d.getHours()+d.getMinutes()/60, wd=d.getDay(), work=wd>0&&wd<6; let f=1, n='Normaler Verkehr';
  if(work&&((h>=6.5&&h<9)||(h>=15.5&&h<18.5))){ f=.72; n='Berufsverkehr'; } else if(wd===6&&h>=10&&h<16){ f=.88; n='Einkaufsverkehr'; } else if(h>=22||h<5){ f=1.08; n='Freie Straßen'; }
  if(activeEvents().some(e=>e.center)){ f*=.9; if(n==='Normaler Verkehr') n='Veranstaltungsverkehr'; }
  return {f,n,sig:1-(1-Math.min(1,f))/2*(f<1?1:0)+(f>1?f-1:0)}; }

 /* ---------- Echte Orte aus OpenStreetMap ---------- */
 const POI_V=REG.poiV||2, POI_Q=REG.poiQ||[['wache_fw','nwr[amenity=fire_station]',60],['wache_pol','nwr[amenity=police]',40],['wache_rd','nwr[emergency=ambulance_station]',40],['bahnhof','nwr[railway=station]',30],['autobahn','way[highway=motorway]',60],['industrie','way[landuse=industrial]',40],['altenheim','nwr[amenity=nursing_home]',25],['altenheim','nwr[social_facility=nursing_home]',25],
  ['schule','nwr[amenity=school]',35],['kita','nwr[amenity=kindergarten]',30],['einkauf','nwr[shop=mall]',15],['supermarkt','nwr[shop=supermarket]',40],['nacht','nwr[amenity~"^(bar|pub|nightclub)$"]',40],
  ['wald','way[landuse=forest]',30],['feld','way[landuse=farmland]',30],['wasser','way[waterway=river]',30],['see','nwr[natural=water]',25],['tankstelle','nwr[amenity=fuel]',30],['bank','nwr[amenity=bank]',25],['juwelier','nwr[shop=jewelry]',15],
  ['flughafen','nwr[aeroway=aerodrome]',5],['stadion','nwr[leisure=stadium]',8],['krankenhaus','nwr[amenity=hospital]',25],['hotel','nwr[tourism=hotel]',20],['kirche','nwr[amenity=place_of_worship]',20],['bauernhof','nwr[landuse=farmyard]',25],['schwimmbad','nwr[leisure=water_park]',8],['schwimmbad','nwr[leisure=sports_centre][sport=swimming]',8],['sporthalle','nwr[leisure=sports_centre]',15],['disko','nwr[amenity=nightclub]',15]];
 const POI_NAME=REG.poiName||{wache_fw:'Feuerwache',wache_pol:'Polizeiwache',wache_rd:'Rettungswache',bahnhof:'Bahnhof',autobahn:'Autobahn',industrie:'Industriegebiet',altenheim:'Seniorenheim',schule:'Schule',kita:'Kindertagesstätte',einkauf:'Einkaufszentrum',supermarkt:'Supermarkt',nacht:'Gaststätte',wald:'Waldgebiet',feld:'Feld',wasser:'Fluss',see:'See',tankstelle:'Tankstelle',bank:'Bank',juwelier:'Juwelier',flughafen:'Flugplatz',stadion:'Stadion',krankenhaus:'Krankenhaus',hotel:'Hotel',kirche:'Kirche',bauernhof:'Hof',schwimmbad:'Schwimmbad',sporthalle:'Sporthalle',disko:'Diskothek'};
 const POI_MAP=REG.poiMap||[[/Autobahn|Karambolage|\bBAB\b/,['autobahn']],[/Bahnhof|Zug|Gleis|S-Bahn|Bahndamm|Bahnsteig/,['bahnhof']],[/Flugzeug|Flughafen|Notlandung/,['flughafen']],[/Stadion|Fußball|Fanblock|Fangruppen/,['stadion']],
  [/Krankenhaus|zwischen Kliniken/,['krankenhaus']],[/Altenheim|Pflegeheim|Senioren/,['altenheim']],[/Kindergarten|Kita/,['kita']],[/Schule/,['schule']],[/Einkaufszentrum|Kaufhaus/,['einkauf','supermarkt']],[/Supermarkt|Ladendiebstahl(?! in der Tankstelle)/,['supermarkt','einkauf']],
  [/Tankstelle/,['tankstelle']],[/Bank/,['bank']],[/Juwelier/,['juwelier']],[/Diskothek|Disko|Club/,['disko','nacht']],[/Kneipe|Gaststätte|Schlägerei|Randale/,['nacht']],[/Industrie|Fabrik|Chemie|Gefahrgut|Lagerhalle|Gewerbe/,['industrie']],
  [/Waldbrand|Wald/,['wald']],[/Flächenbrand|Feldbrand|Böschung|Vegetation|Feld/,['feld','wald']],[/Badesee|See\b|Eis eingebrochen/,['see','wasser']],[/Fluss|im Wasser|Boot|Schiff|Hochwasser|Ertrink/,['wasser','see']],[/Hotel/,['hotel']],[/Kirche/,['kirche']],[/Scheune|Bauernhof|Stall|Landwirtschaft/,['bauernhof','feld']],[/Schwimmbad|Freibad|Hallenbad/,['schwimmbad']],[/Sporthalle|Turnhalle/,['sporthalle']]];
 let poiBusy=false;
 function poiCats(tpl){ const r=POI_MAP.find(([re])=>re.test(tpl.name)); return r?r[1]:null; }
 function poiArea(){ const host=S.stations.filter(s=>HOSTS[stType(s).org].includes(s.type)); const r=Math.min(18,Math.max(12,...host.map(s=>km(s.ll,S.city.ll)+8))); return {ll:S.city.ll,r}; }
 async function loadPoi(force){ if(!online||poiBusy||!S) return false; const a=poiArea(); if(!force&&S.poi&&S.poi.v===POI_V&&S.poi.r>=a.r-1&&km(S.poi.ll,a.ll)<1) return true; poiBusy=true;
  const R=Math.round(a.r*1000), q='[out:json][timeout:40];'+POI_Q.map(([c,sel,n])=>`${sel}(around:${R},${a.ll[1]},${a.ll[0]});out center ${n};`).join('');
  try{ const ctl=new AbortController(); const tm=setTimeout(()=>ctl.abort(),45000); const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ctl.signal}); clearTimeout(tm);
   const j=await r.json(); const list=[];
   for(const e of j.elements||[]){ const t=e.tags||{}, ll=e.center?[e.center.lon,e.center.lat]:e.lon!=null?[e.lon,e.lat]:null; if(!ll) continue; const cat=poiCatOf(t); if(!cat) continue;
    list.push([cat,+ll[0].toFixed(5),+ll[1].toFixed(5),(t.name||t.ref||t.operator||'').slice(0,60),cat==='autobahn'?(t.ref||''):'']); }
   S.poi={v:POI_V,at:Date.now(),ll:a.ll,r:a.r,list}; realHospitals(); save(); emit('poi',S.poi); poiBusy=false; return true; }catch(e){ poiBusy=false; return false; } }
 function poiCatOf(t){ if(REG.poiCat) return REG.poiCat(t); if(t.amenity==='fire_station') return 'wache_fw'; if(t.amenity==='police') return 'wache_pol'; if(t.emergency==='ambulance_station') return 'wache_rd'; if(t.railway==='station') return 'bahnhof'; if(t.highway==='motorway') return 'autobahn'; if(t.landuse==='industrial') return 'industrie'; if(t.amenity==='nursing_home'||t.social_facility==='nursing_home') return 'altenheim';
  if(t.amenity==='school') return 'schule'; if(t.amenity==='kindergarten') return 'kita'; if(t.shop==='mall') return 'einkauf'; if(t.shop==='supermarket') return 'supermarkt'; if(t.amenity==='nightclub') return 'disko'; if(['bar','pub'].includes(t.amenity)) return 'nacht';
  if(t.landuse==='forest') return 'wald'; if(t.landuse==='farmland') return 'feld'; if(t.waterway==='river') return 'wasser'; if(t.natural==='water') return 'see'; if(t.amenity==='fuel') return 'tankstelle'; if(t.amenity==='bank') return 'bank'; if(t.shop==='jewelry') return 'juwelier';
  if(t.aeroway==='aerodrome') return 'flughafen'; if(t.leisure==='stadium') return 'stadion'; if(t.amenity==='hospital') return 'krankenhaus'; if(t.tourism==='hotel') return 'hotel'; if(t.amenity==='place_of_worship') return 'kirche'; if(t.landuse==='farmyard') return 'bauernhof';
  if(t.leisure==='water_park'||t.sport==='swimming') return 'schwimmbad'; if(t.leisure==='sports_centre') return 'sporthalle'; return null; }
 function poiFor(tpl,org){ if(!S.poi||!S.poi.list.length) return null; const cats=poiCats(tpl); if(!cats) return null; const base=S.stations.filter(s=>HOSTS[stType(s).org].includes(s.type));
  for(const c of cats){ const ok=S.poi.list.filter(p=>p[0]===c&&base.some(s=>km(s.ll,[p[1],p[2]])<12)); if(ok.length) return pick(ok); } return null; }
 function poiLabel(p){ const n=p[3]; if(REG.poiLabel) return REG.poiLabel(p,POI_NAME); if(p[0]==='autobahn') return n&&/^A ?\d/.test(n)?n.replace(/^A(\d)/,'A $1'):p[4]||'Autobahn'; if(!n) return POI_NAME[p[0]]; return /^(Bahnhof|Hbf)/.test(n)||n.includes(POI_NAME[p[0]])?n:n; }
 /* echte Wachen aus OpenStreetMap, nächste zuerst, bereits genutzte Standorte ausgenommen */
 function realStations(org,near,type){ if(!S.poi) return []; return S.poi.list.filter(p=>(REG.stnFit?REG.stnFit(p,org,type):p[0]==='wache_'+org)&&!S.stations.some(s=>km(s.ll,[p[1],p[2]])<.12)).map(p=>({name:p[3]||POI_NAME[p[0]],ll:[p[1],p[2]],d:km(near||S.city.ll,[p[1],p[2]])})).sort((a,b)=>a.d-b.d); }
 function realHospitals(){ if(!S.poi) return; const used=new Set(S.vehicles.map(v=>v.dest)); const gen=S.hospitals.filter(h=>!h.own&&!h.real&&!used.has(h.id)); if(S.realH||!gen.length) return;
  const cand=S.poi.list.filter(p=>p[0]==='krankenhaus'&&p[3]&&!(REG.noHosp||/Tagesklinik|Praxis|Ambulanz|Hospiz|Reha|Psychosomat/i).test(p[3])).map(p=>({p,d:km(S.city.ll,[p[1],p[2]])})).filter(x=>x.d<20).sort((a,b)=>a.d-b.d);
  const seen=new Set(), pickH=[]; for(const x of cand){ const k=x.p[3].toLowerCase(); if(seen.has(k)) continue; seen.add(k); pickH.push(x.p); if(pickH.length>=5) break; } if(pickH.length<2) return;
  const all=Object.keys(Object.fromEntries(STATION_TYPES.kh.ext)), base=['Innere Medizin','Chirurgie','Unfallchirurgie'];
  S.hospitals=S.hospitals.filter(h=>h.own||h.real||used.has(h.id));
  for(const p of pickH){ const n=p[3]; let dep=REG.hospDep?REG.hospDep(n,all,pick):/Universität|Uniklinik/i.test(n)?all.slice():/Kinder/i.test(n)?['Kinderklinik','Chirurgie','Innere Medizin']:/Psychiatr/i.test(n)?['Psychiatrie']:/Klinikum/i.test(n)?base.concat(['Kardiologie','Neurologie','Intensivstation','Geburtshilfe']):base.concat(pick([['Geburtshilfe'],['Kardiologie'],['Neurologie'],['Geriatrie']].filter(x=>all.includes(x[0])))||[]);
   dep=[...new Set(dep.filter(d=>all.includes(d)))]; const h={id:uid('h'),name:n,ll:[p[1],p[2]],dep,own:false,real:true}; initBeds(h); S.hospitals.push(h); }
  S.realH=true; radio('Leitstelle','ls',2,`Echte Krankenhäuser übernommen: ${pickH.map(p=>p[3]).join(', ')}.`); emit('stations'); }

 /* ---------- Krankenhausbetten ---------- */
 function initBeds(h){ h.beds={}; const big=(REG.bigHosp||/Universität|Uniklinik|Klinikum/i).test(h.name); for(const d of h.dep) h.beds[d]=h.own?0:(big?ri(6,10):ri(3,6)); h.occ=h.occ||[]; }
 function bedCap(h,d){ if(h.own){ const s=st(h.id); return s?4*s.lvl:4; } return (h.beds&&h.beds[d])||0; }
 function bedFree(h,d){ if(!h.dep.includes(d)) return 0; const used=(h.occ||[]).filter(o=>o.dep===d&&o.until>S.clock).length+S.vehicles.filter(v=>v.dest===h.id&&v.fms===7&&v.patient&&v.patient.dep===d).length; return Math.max(0,bedCap(h,d)-used); }
 function hospOptions(v){ const p=v.patient; return S.hospitals.map(h=>({h,d:km(v.ll,h.ll),fit:h.dep.includes(p.dep),free:bedFree(h,p.dep)})).sort((a,b)=>((b.fit&&b.free>0)-(a.fit&&a.free>0))||(b.fit-a.fit)||a.d-b.d); }

 /* ---------- Taktik vor Ort ---------- */
 const TAC=REG.tac||{
  fire:[{id:'innen',n:'Innenangriff',d:'Trupps unter Atemschutz gehen ins Gebäude.',dur:1,pay:1,req:'atem'},{id:'riegel',n:'Innenangriff mit Riegelstellung',d:'Zusätzlich hält die Drehleiter die Ausbreitung auf.',dur:.8,pay:1.1,req:'atem+dl'},{id:'aussen',n:'Außenangriff',d:'Löschen von außen, niemand geht ins Gebäude. Dauert länger, mehr Schaden.',dur:1.5,pay:.85}],
  th:[{id:'schonend',n:'Patientenorientierte Rettung',d:'Schonende Rettung, Standard.',dur:1,pay:1},{id:'gross',n:'Große Rettungsöffnung',d:'Dach abnehmen, viel Platz für den Rettungsdienst.',dur:1.3,pay:1.1,req:'rw'},{id:'sofort',n:'Sofortrettung',d:'So schnell wie möglich raus, nur bei Lebensgefahr.',dur:.7,pay:1,req:'na'}],
  rd:[{id:'std',n:'Standardversorgung',d:'Versorgung nach Leitlinie.',dur:1,pay:1,trans:1},{id:'stay',n:'Stay and play',d:'Gründliche Versorgung vor Ort, der Patient kommt stabiler in die Klinik.',dur:1.25,pay:1,trans:1.25},{id:'load',n:'Load and go',d:'Schnell einladen und los.',dur:.6,pay:1,trans:.85}],
  pol:[{id:'std',n:'Standard',d:'Lage klären, Personalien, Anzeige.',dur:1,pay:1},{id:'deesk',n:'Deeskalation',d:'Ruhig reden, kein Zwang. Dauert länger, wird besser vergütet.',dur:1.35,pay:1.12},{id:'zugriff',n:'Sofortiger Zugriff',d:'Schnell festnehmen, braucht einen Streifenwagen mehr als gefordert.',dur:.6,pay:1,req:'plus1'}]};
 function tacKind(m){ if(REG.tacKind) return REG.tacKind(m); if(m.org==='fw') return /^B/.test(m.kw)||/Brand|Feuer/.test(m.name)?'fire':/^(TH|VU)/.test(m.kw)||/Verkehrsunfall|eingeklemmt/.test(m.name)?'th':null; if(m.org==='rd') return m.patients.length?'rd':null; if(m.org==='pol') return 'pol'; return null; }
 function tacReq(m,req){ if(!req) return ''; const vs=m.sent.map(veh).filter(Boolean), crew=vs.flatMap(v=>(v.crew||[]).map(person)).filter(Boolean);
  if(REG.tacReq) return REG.tacReq(m,req,vs,crew,ROLES,VT); const atem=crew.filter(p=>p.courses.includes('Atemschutz')).length>=2||vs.some(v=>v.ext&&VT[v.type].org==='fw'), has=r=>vs.some(v=>ROLES[r]&&ROLES[r][1].includes(v.type));
  for(const q of req.split('+')){ if(q==='atem'&&!atem) return 'Mindestens 2 Atemschutzgeräteträger unter den alarmierten Kräften'; if(q==='dl'&&!has('DL')) return 'Drehleiter alarmieren'; if(q==='rw'&&!has('RW')&&!has('HLF')) return 'Rüstwagen oder HLF alarmieren';
   if(q==='na'&&!m.patients.some(p=>p.na)) return 'Nur wenn ein Notarztpatient eingeklemmt ist'; if(q==='plus1'&&(m.pris<1||vs.filter(v=>VT[v.type].org==='pol').length<(m.need.FUSTW||1)+1)) return m.pris<1?'Nur wenn es Tatverdächtige gibt':'Einen Streifenwagen mehr alarmieren'; } return ''; }
 function tactics(m){ const k=tacKind(m); if(!k) return null; const opts=TAC[k].map(o=>Object.assign({},o,{why:tacReq(m,o.req)})); const def=opts.find(o=>!o.why)||opts[opts.length-1]; let cur=opts.find(o=>o.id===m.tac&&!o.why)||def; return {kind:k,opts,cur,def}; }
 const tacFac = m => { const t=tactics(m); return t?t.cur:{dur:1,pay:1,trans:1}; };
 function setTactic(mid,id){ const m=mission(mid); if(!m||m.done) return; const t=tactics(m), o=t&&t.opts.find(x=>x.id===id); if(!o) return; if(o.why) throw new Error(o.why);
  const old=tacFac(m).dur; if(m.work){ const f=(S.clock-m.work)/(m.dur*old*MIN); m.tac=id; m.work=S.clock-f*m.dur*tacFac(m).dur*MIN; } else m.tac=id; radio('Einsatzleiter',m.org,4,`Einsatz ${m.nr}: Vorgehen „${o.n}“.`); emit('mission',m); save(); }

 /* ---------- Einsatzbewertung ---------- */
 function extras(m){ const vs=m.sent.map(veh).filter(Boolean); const left=Object.assign({},m.need), used=new Set(); const order=Object.keys(left).sort((a,b)=>ROLES[a][1].length-ROLES[b][1].length);
  for(const r of order) for(const v of vs){ if(left[r]<=0) break; if(used.has(v.id)) continue; if(ROLES[r][1].includes(v.type)){ used.add(v.id); left[r]--; } }
  return vs.filter(v=>!used.has(v.id)&&!vs.some(t=>used.has(t.id)&&VT[t.type].req==='veh:'+v.type)); }
 function rate(m){ const big=m.big?1.5:1, A=m.firstAlarm!=null?(m.firstAlarm-m.t0)/MIN:99, F=m.firstArrive!=null&&m.firstAlarm!=null?(m.firstArrive-m.firstAlarm)/MIN:99, x=extras(m).length;
  const parts=[['Alarmierung',A<=5*big?1:A<=10*big?.6:A<=18*big?.3:0,`nach ${Math.round(A)} min`],['Anfahrt',F<=8*big?1:F<=12*big?.7:F<=18*big?.4:.1,`erste Einheit nach ${Math.round(F)} min`],
   ['Kräfteeinsatz',x===0?1:x===1?.7:x===2?.4:0,x?`${x} Fahrzeug${x>1?'e':''} zu viel`:'genau passend'],['Lageentwicklung',m.wl===0?1:m.wl===1?.5:0,m.wl?`${m.wl}× verschlimmert`:'nicht verschlimmert'],['Eigene Kräfte',m.nbHelp?.5:1,m.nbHelp?'Nachbarhilfe genutzt':'nur eigene Einheiten']];
  const w=[.25,.25,.25,.15,.1], sc=parts.reduce((a,p,i)=>a+p[1]*w[i],0), stars=Math.max(1,Math.min(5,Math.round(sc*5)));
  return {stars,score:sc,parts,mult:{1:.8,2:.9,3:1,4:1.1,5:1.2}[stars]}; }

 /* ---------- Gebietsabdeckung ---------- */
 const COVER_T=REG.coverT||{fw:10,rd:12,pol:15}, COVER_ROLE=REG.coverRole||{fw:['LF','HLF'],rd:['RTW'],pol:['FUSTW']};
 const coverTypes = org => new Set(COVER_ROLE[org].flatMap(r=>ROLES[r][1]));
 let covMemo={k:''};
 function coverage(org){ const k=org+'|'+Math.floor(S.clock/(MIN/2))+'|'+S.vehicles.length+'|'+S.stations.length; if(covMemo.k===k) return covMemo.v;
  const host=S.stations.filter(s=>HOSTS[stType(s).org].includes(s.type)); if(!host.length) return covMemo={k,v:null},null;
  const types=coverTypes(org), tr=traffic().sig, wx=weather().v, units=S.vehicles.filter(v=>!v.ext&&types.has(v.type)&&isFree(v)&&!crewIssue(v)).map(v=>({v,ll:v.ll,kmh:VT[v.type].kmh*tr*wx}));
  const lo=[Math.min(...host.map(s=>s.ll[0])),Math.min(...host.map(s=>s.ll[1]))], hi=[Math.max(...host.map(s=>s.ll[0])),Math.max(...host.map(s=>s.ll[1]))], pad=7;
  const kx=111.32*Math.cos(S.city.ll[1]*Math.PI/180), w=(hi[0]-lo[0])*kx+2*pad, h=(hi[1]-lo[1])*110.57+2*pad, cell=Math.max(.8,Math.max(w,h)/42), dx=cell/kx, dy=cell/110.57, x0=lo[0]-pad/kx, y0=lo[1]-pad/110.57;
  const cells=[]; for(let y=y0;y<y0+h/110.57;y+=dy) for(let x=x0;x<x0+w/kx;x+=dx){ const c=[x+dx/2,y+dy/2]; if(!host.some(s=>km(s.ll,c)<=pad)) continue; let best=99, n=0; for(const u of units){ const t=km(u.ll,c)*1.35/u.kmh*60; if(t<best) best=t; if(t<=COVER_T[org]) n++; } cells.push({x,y,dx,dy,c,eta:best,n}); }
  const ok=cells.filter(c=>c.eta<=COVER_T[org]).length; const v={org,cells,pct:cells.length?ok/cells.length:1,limit:COVER_T[org],units:units.length,cellKm:cell}; covMemo={k,v}; return v; }
 function coverSuggest(org){ const cv=coverage(org); if(!cv) return null; const types=coverTypes(org), un=cv.cells.filter(c=>c.eta>cv.limit); if(!un.length) return null;
  const targets=S.stations.filter(s=>!NOVEH.includes(s.type)&&!isSuper(s)&&stType(s).org===org); let best=null;
  for(const v of S.vehicles.filter(v=>!v.ext&&types.has(v.type)&&v.fms===2&&!crewIssue(v)&&!v.post)){ const sp=VT[v.type].kmh*traffic().sig*weather().v;
   const loss=cv.cells.filter(c=>c.n===1&&km(v.ll,c.c)*1.35/sp*60<=cv.limit).length;
   for(const t of targets){ if(t.id===v.st||km(t.ll,v.ll)<1.5) continue; const gain=un.filter(c=>km(t.ll,c.c)*1.35/sp*60<=cv.limit).length; const sc=gain-loss; if(sc>0&&(!best||sc>best.sc)) best={v,t,sc,gain,loss}; } }
  return best&&{vid:best.v.id,call:best.v.call,type:best.v.type,from:st(best.v.st).name,to:best.t.name,sid:best.t.id,pct:Math.round(best.sc/cv.cells.length*100)}; }
 async function relocate(vid,sid){ const v=veh(vid), s=st(sid); if(!v||!s) return; if(v.patrol) throw new Error('Erst die Streife beenden'); if(v.fms!==2) throw new Error('Nur einsatzbereite Fahrzeuge auf der Wache'); if(v.post===sid||(!v.post&&v.st===sid)) throw new Error('Fahrzeug steht schon dort');
  if(!v.post){ const crew=crewFor(v); if(VT[v.type].crewMin&&!crew) throw new Error('Keine Besatzung frei'); (crew||[]).forEach(p=>p.busy=v.id); v.crew=(crew||[]).map(p=>p.id); }
  v.post=sid; v.fms=1; radio(v.call,VT[v.type].org,1,`Standortverlegung nach ${s.name}.`); await routeTo(v,s.ll,false,{fn:'post'}); emit('vehicles'); save(); }
 async function unpost(vid){ const v=veh(vid); if(!v||!v.post) return; if(v.fms!==2&&v.fms!==1) throw new Error('Erst nach dem Einsatz möglich'); v.post=null; v.fms=1; radio(v.call,VT[v.type].org,1,'Rückverlegung zur Heimatwache.'); await routeTo(v,st(v.st).ll,false,{fn:'home'}); emit('vehicles'); save(); }
 /* ---------- Streifenfahrten ---------- */
 const PATROL_TYPES=REG.patrol||['FuStW','ZivKfz','Krad','DHuFüKw','VU-Dienst'];
 function hotspots(){ const out=[], pol=S.stations.filter(s=>isLaw(stType(s).org)&&HOSTS[stType(s).org].includes(s.type)); if(!pol.length) return out;
  const near=ll=>Math.min(...pol.map(s=>km(s.ll,ll)));
  // Brennpunkte aus den letzten Polizeieinsätzen (1-km-Raster, mindestens 3 Einsätze)
  const cell={}; for(const h of S.polHist||[]){ const k=Math.round(h[0]*70)+':'+Math.round(h[1]*110); (cell[k]=cell[k]||[]).push(h); }
  Object.values(cell).filter(a=>a.length>=3).sort((a,b)=>b.length-a.length).slice(0,4).forEach(a=>{ const ll=[a.reduce((x,h)=>x+h[0],0)/a.length,a.reduce((x,h)=>x+h[1],0)/a.length]; out.push({name:'Brennpunkt '+(a[a.length-1][2]||''),ll,kind:'Brennpunkt',n:a.length}); });
  if(S.poi) for(const c of REG.hotPoi||['bahnhof','nacht','disko','einkauf','stadion']) S.poi.list.filter(p=>p[0]===c&&p[3]).slice(0,4).forEach(p=>out.push({name:poiLabel(p),ll:[p[1],p[2]],kind:POI_NAME[p[0]]}));
  pol.forEach(s=>out.push({name:'Revier um '+s.name,ll:s.ll,kind:'Revier'}));
  return out.filter(h=>near(h.ll)<10).map(h=>Object.assign(h,{d:near(h.ll)})).sort((a,b)=>(a.kind==='Brennpunkt'?-1:0)-(b.kind==='Brennpunkt'?-1:0)||a.d-b.d).slice(0,14); }
 async function patrol(vid,spot){ const v=veh(vid); if(!v||!PATROL_TYPES.includes(v.type)) throw new Error('Nur Streifenfahrzeuge'); if(!isFree(v)) throw new Error('Fahrzeug ist nicht frei');
  if(!(v.crew&&v.crew.length)){ const crew=crewFor(v); if(!crew) throw new Error('Keine Besatzung frei'); crew.forEach(p=>p.busy=v.id); v.crew=crew.map(p=>p.id); }
  const pts=[]; for(let i=0;i<6;i++) pts.push(offset(spot.ll,rnd(.4,1.2),i*Math.PI/3+rnd(-.3,.3)));
  v.patrol={name:spot.name,ll:spot.ll,pts,i:0}; v.fms=1; v.mission=null; radio(v.call,VT[v.type].org,1,`Auf Streife: ${spot.name}.`); await routeTo(v,pts[0],false,.65,{fn:'patrol'}); emit('vehicles'); save(); }
 async function endPatrol(vid){ const v=veh(vid); if(!v||!v.patrol) return; v.patrol=null; if(v.fms===1){ v.moving=false; v.path=null; goHome(v); } emit('vehicles'); save(); }
 const patrolling = () => S.vehicles.filter(v=>v.patrol);
 /* ---------- Absperrung bei Großlagen ---------- */
 const cordonR = REG.cordonR||(m => /Hochwasser|Chemie|Waldbrand|Gefahrstoff/.test(m.name)?600:/Amok|Flugzeug/.test(m.name)?500:350);
 const cordons = () => S.missions.filter(m=>m.big&&!m.done).map(m=>({id:m.id,ll:m.ll,r:cordonR(m)}));
 function insideKm(path){ const cs=cordons(); if(!cs.length||path.length<2) return 0; let inside=0;
  for(let i=1;i<path.length;i++){ const a=path[i-1],b=path[i],d=km(a,b),n=Math.max(1,Math.ceil(d/.05)); for(let k=0;k<n;k++){ const t=(k+.5)/n, p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; if(cs.some(c=>km(c.ll,p)*1000<=c.r)) inside+=d/n; } } return inside; }
 function restPath(v){ if(!v.moving||!v.path) return null; const p=v.path; if(p.length<2) return [v.ll,p[p.length-1]]; const c=cum(p), t=c[c.length-1]*progress(v); let i=1; while(i<p.length-1&&c[i]<t) i++; return [v.ll,...p.slice(i)]; }

 /* ---------- Spielstand ---------- */
 function fresh(o){
  return {v:3,name:o.name||'Leitstelle',city:{name:o.city,ll:o.ll},state:o.state||stateNear(o.ll),mode:o.mode||'normal',cash:o.mode==='sandbox'?1e12:o.mode==='real'?3000000:5000000,xp:0,level:o.mode==='sandbox'?99:1,clock:0,start:today8(),nextId:1,
   stations:[],vehicles:[],people:[],missions:[],radio:[],hospitals:[],applicants:[],lastSpawn:0,lastCost:0,weather:null,today:null,hist:[],
   stats:{done:zero(),earned:0,spent:0,patients:0,prisoners:0,failed:0,big:0,promotions:0},settings:Object.assign({},DEF_SET,{filter:Object.assign({},DEF_FILTER)})};
 }
 function save(){ if(!S) return; try{ S.savedAt=Date.now(); localStorage.setItem(REG.store+slot, JSON.stringify(S)); }catch(e){} }
 function slots(){ const r=[]; for(let i=1;i<=3;i++){ try{ const d=JSON.parse(localStorage.getItem(REG.store+i)||'null'); r.push(d?{slot:i,name:d.name,city:d.city.name,level:d.level,cash:d.cash,savedAt:d.savedAt,day:day(d.clock),mode:d.mode}:{slot:i}); }catch(e){ r.push({slot:i}); } } return r; }
 function load(i){ try{ const d=JSON.parse(localStorage.getItem(REG.store+i)); if(!d) return false; S=d; slot=i; migrate(); emit('loaded'); return true; }catch(e){ return false; } }
 function del(i){ try{ localStorage.removeItem(REG.store+i); }catch(e){} }
 function exportCode(){ return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
 function importCode(code,i){ const d=JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if(!d||!d.stations) throw new Error('Ungültiger Spielstand'); S=d; slot=i; migrate(); save(); emit('loaded'); }
 function migrate(){
  S.settings=Object.assign({},DEF_SET,S.settings||{}); S.settings.filter=Object.assign({},DEF_FILTER,S.settings.filter||{});
  S.radio=S.radio||[]; S.applicants=S.applicants||[]; S.hist=S.hist||[];
  S.stats=Object.assign({failed:0,big:0,promotions:0},S.stats); S.stats.done=Object.assign(zero(),S.stats.done); if(S.today) S.today=Object.assign(zero(),S.today);
  if(!S.start) S.start=today8()-Math.floor(S.clock/DAYMS)*DAYMS;
  if(!S.state||!STATES[S.state]) S.state=stateNear(S.city.ll);
  S.stations.forEach(s=>{ if(!s.state) s.state=km(s.ll,S.city.ll)<20?S.state:stateNear(s.ll); });
  S.people.forEach(p=>{ if(p.xp==null) p.xp=0; if(p.f==null) p.f=FIRST.indexOf(p.name.split(' ')[0])>=30; if(p.ops==null) p.ops=0; setRank(p); });
  S.applicants.forEach(p=>{ if(p.xp==null) p.xp=0; if(p.f==null) p.f=FIRST.indexOf(p.name.split(' ')[0])>=30; });
  S.missions.forEach(m=>{ if(m.esc&&!m.escDone){ m.esc=null; m.escDone=true; } if(m.arrived==null) m.arrived=!!m.explored; m.explored=true; if(m.wl==null) m.wl=0; if(m.idle===undefined) m.idle=m.sent.length?null:S.clock; delete m.call; });
  S.vehicles=S.vehicles.filter(v=>VT[v.type]);
  S.hospitals.forEach(h=>{ if(!h.beds&&!h.own) initBeds(h); h.occ=h.occ||[]; }); S.stats.stars=S.stats.stars||0; S.stats.rated=S.stats.rated||0;
  if(!S.weather) setWeather(wxPick());
  if((S.ver||0)<7){ S.ver=7; if(S.settings.spawnRate===.5) S.settings.spawnRate=.6; if(S.settings.spawnRate===2) S.settings.spawnRate=1.8;
   const w=S.missions.filter(m=>!m.done&&!m.sent.length).sort((a,b)=>b.t0-a.t0).slice(3); S.missions=S.missions.filter(m=>!w.includes(m)); S.missions.forEach(m=>{ if(m.idle!=null) m.idle=S.clock; }); }
  S.vehicles.forEach(v=>{ v.stuck=0; if(v.moving&&v.path&&v.path.length<3&&!isAir(v)){ v.raw=true; v.rawAt=0; } });
  rollDay(); S.prank=playerRank().idx;
 }

 function newGame(o,i){
  slot=i; S=fresh(o); setWeather(wxPick()); rollDay(); S.prank=playerRank().idx;
  const H=REG.startHosp?REG.startHosp(o.city,Object.keys(Object.fromEntries(STATION_TYPES.kh.ext))):[['Klinikum',['Innere Medizin','Chirurgie','Unfallchirurgie','Kardiologie','Neurologie','Intensivstation']],['Kreiskrankenhaus',['Innere Medizin','Chirurgie','Geburtshilfe','Kinderklinik','Psychiatrie']],['Universitätsklinikum',Object.keys(Object.fromEntries(STATION_TYPES.kh.ext))]];
  H.forEach(([n,dep],k)=>{ const h={id:uid('h'),name:REG.startHosp?n:n+' '+o.city,ll:offset(o.ll,k===2?6:rnd(1.5,3.5),rnd(0,6.28)),dep,own:false}; initBeds(h); S.hospitals.push(h); });
  emit('loaded'); save();
 }
 async function loadMissions(){ try{ const r=await fetch('data/missions.json'); MISSIONS=await r.json(); }catch(e){ MISSIONS=[]; console.warn('Einsätze nicht geladen',e); } return MISSIONS.length; }

 /* ---------- Hilfen ---------- */
 const st = id => S.stations.find(s=>s.id===id);
 const veh = id => S.vehicles.find(v=>v.id===id);
 const person = id => S.people.find(p=>p.id===id);
 const mission = id => S.missions.find(m=>m.id===id);
 const stType = s => STATION_TYPES[s.type];
 const own = () => S.vehicles.filter(v=>!v.ext);
 function money(n,why){ rollDay(); if(n<0) S.today.spent-=n; else S.today.earned+=n; if(S.mode==='sandbox'){ S.cash=1e12; if(n<0){ S.stats.spent-=n; emit('cash',{n,why}); return; } } S.cash+=n; if(n>0) S.stats.earned+=n; else S.stats.spent-=n; emit('cash',{n,why}); }
 function radio(who,org,f,txt,req){ const r={id:uid('r'),t:clockStr(S.clock),who,org,f,txt,req:req||null}; S.radio.push(r); if(S.radio.length>150) S.radio.splice(0,S.radio.length-150); emit('radio',r); return r; }
 function addXp(n){ if(S.mode==='sandbox') return; S.xp+=n; while(S.xp>=xpNeed(S.level)){ S.xp-=xpNeed(S.level); S.level++; emit('levelup',S.level); } checkPlayerRank(); }
 function dailyCost(){ if(S&&S.mode==='sandbox') return 0; const staff=S.people.reduce((a,p)=>a+SALARY[p.org]/30,0); const sts=S.stations.reduce((a,s)=>a+stType(s).price*.002*s.lvl,0); const vs=own().reduce((a,v)=>a+VT[v.type].price*.001,0); return Math.round(staff+sts+vs); }
 function rollDay(){ const d=day(S.clock); if(S.today&&S.today.d===d) return; if(S.today){ S.today.cash=S.cash; S.hist.push(S.today); if(S.hist.length>120) S.hist.shift(); }
  const g=gdate(); S.today={d,lab:REG.dayLab?REG.dayLab(g):pad(g.getDate())+'.'+pad(g.getMonth()+1)+'.',...zero(),failed:0,earned:0,spent:0,pat:0,pris:0,big:0,cash:S.cash}; }

 /* ---------- Dienstgrade ---------- */
 const steps = xp => { let k=0; for(let i=0;i<RANK_XP.length;i++) if(xp>=RANK_XP[i]) k=i; return k; };
 /* Erfahrung je Sprosse: die oberste Sprosse jeder Laufbahn braucht immer gleich viel Erfahrung, egal wie lang die Leiter ist */
 const xpFor = (j,n) => j<=0?0:Math.round(9000*Math.pow(j/n,1.6));
 const rungFor = (xp,n) => { let j=0; while(j<n&&xp>=xpFor(j+1,n)) j++; return j; };
 function stateOf(p){ const s=p.st&&st(p.st); return (s&&s.state)||S.state; }
 function ladderOf(p){ const s=p.st&&st(p.st), state=stateOf(p); if(REG.ladder) return REG.ladder(p,s,state);
  if(p.org==='fw') return s&&VOL.includes(s.type)?(FF[state]||FF._):bfLadder(state);
  if(p.org==='pol') return polLadder(state); return null; }
 function rankInfo(p){ const xp=p.xp||0, fx=t=>p.f?fem(t):t;
  if(p.org==='rd'&&!REG.ladder) return rdInfo(p,fx);
  const L=ladderOf(p); const start=(REG.probie||/nwärter/).test(L[0][0])&&p.courses.includes(BASE_COURSE[p.org])?1:0;
  const n=L.length-1-start; let i=start+rungFor(xp,n), blocked=null;
  for(let j=start+1;j<=i;j++){ if(L[j][1]&&!p.courses.includes(L[j][1])){ blocked=L[j][1]; i=j-1; break; } }
  let t=L[i][0]; if(p.org==='pol'&&p.courses.includes('Kriminalpolizei')&&/kommissar|rat$|direktor/i.test(t)) t=t.replace('Polizei','Kriminal');
  const nx=i+1<L.length?L[i+1]:null; const nxXp=nx?xpFor(i+1-start,n):null;
  let nt=nx&&nx[0]; if(nt&&p.org==='pol'&&p.courses.includes('Kriminalpolizei')&&/kommissar|rat$|direktor/i.test(nt)) nt=nt.replace('Polizei','Kriminal');
  return {title:fx(t),score:i,idx:i,max:L.length-1,next:nx?{title:fx(nt),xp:nxXp,course:nx[1]&&!p.courses.includes(nx[1])?nx[1]:null}:null,blocked,kind:REG.kind?REG.kind(p,st(p.st),stateOf(p)):p.org==='fw'?(st(p.st)&&st(p.st).type==='ff'?'Freiwillige Feuerwehr':'Berufsfeuerwehr'):(POLICE_TWO_TIER.includes(stateOf(p))?'Polizei (zweigeteilte Laufbahn)':'Polizei'),state:stateOf(p)}; }
 function rdInfo(p,fx){ const c=p.courses, k=steps(p.xp||0);
  let q=c.includes('Notarzt')?(c.includes('LNA')?'Leitender Notarzt':'Notarzt'):c.includes('Notfallsanitäter')?'Notfallsanitäter':'Rettungssanitäter';
  if(c.includes('Pilot (Hubschrauber)')&&!c.includes('Notfallsanitäter')&&!c.includes('Notarzt')) q='Pilot';
  let fn=null; const ns=c.includes('Notfallsanitäter')&&!c.includes('Notarzt');
  if(ns&&p.st){ const peers=S.people.filter(x=>x.st===p.st&&x.courses.includes('Notfallsanitäter')&&!x.courses.includes('Notarzt')).sort((a,b)=>(b.xp||0)-(a.xp||0)||(a.id<b.id?-1:1));
   const head=peers[0]&&steps(peers[0].xp||0)>=11?peers[0]:null, dep=peers.find(x=>x!==head&&steps(x.xp||0)>=8);
   if(p===head) fn='Rettungswachenleiter'; else if(p===dep) fn='Stellvertretender Rettungswachenleiter'; else if(k>=5) fn='Praxisanleiter'; }
  let next=null; if(q==='Rettungssanitäter') next={title:fx('Notfallsanitäter'),course:'Notfallsanitäter'}; else if(ns&&!fn) next={title:fx('Praxisanleiter'),xp:RANK_XP[5]}; else if(ns&&fn==='Praxisanleiter') next={title:fx('Stellvertretender Rettungswachenleiter'),xp:RANK_XP[8],note:'nur eine Person je Wache'}; else if(ns&&fn&&fn.startsWith('Stell')) next={title:fx('Rettungswachenleiter'),xp:RANK_XP[11],note:'nur eine Person je Wache'};
  return {title:fx(fn||q),score:RD_ORDER.indexOf(fn||q),qual:fx(q),fn:fn&&fx(fn),idx:k,max:11,next,blocked:null,kind:'Rettungsdienst (Funktionen statt Dienstgrade)',state:stateOf(p)}; }
 function checkPromo(p,list){ const r=rankInfo(p); if(p.rt&&r.title!==p.rt&&p.st&&p.rs!=null&&r.score>p.rs){ S.stats.promotions++; (list||[]).push({p,from:p.rt,to:r.title}); } p.rt=r.title; p.rs=r.score; }
 const setRank = p => { const r=rankInfo(p); p.rt=r.title; p.rs=r.score; };
 function playerRank(l){ l=l??S.level; let k=0; PLAYER_RANKS.forEach((r,i)=>{ if(l>=r[0]) k=i; });
  const pl=REG.playerTitles?REG.playerTitles(S.state):bfLadder(S.state).slice(1).map(x=>x[0]).concat(['Leitender Branddirektor']), f=S.settings&&S.settings.fem, fx=t=>f?fem(t):t;
  const R=i=>{ const r=PLAYER_RANKS[i]; return {lvl:r[0],fn:fx(r[1]),title:fx(pl[Math.min(r[2],pl.length-1)])}; };
  return Object.assign(R(k),{idx:k,ls:REG.center?REG.center(S.state,S.city.name):STATES[S.state].ls+' '+S.city.name,stateName:STATES[S.state].name,st:S.state,next:PLAYER_RANKS[k+1]?R(k+1):null,all:PLAYER_RANKS.map((_,i)=>R(i))}); }
 function checkPlayerRank(){ const r=playerRank(); if(S.prank!=null&&r.idx>S.prank){ radio('Leitstelle','ls',2,`Beförderung: Du bist jetzt ${r.fn}, ${r.title}.`); emit('promoted',{player:true,r}); } S.prank=r.idx; }
 function setState(code){ if(!STATES[code]) return; S.state=code; S.stations.forEach(s=>{ if(km(s.ll,S.city.ll)<20) s.state=code; }); S.people.forEach(p=>setRank(p)); S.prank=playerRank().idx; EV_CACHE.x=0; evMemo.k=-1; save(); emit('stations'); }

 /* ---------- Ehrenamt ---------- */
 function ffRate(){ const d=gdate(), h=d.getHours(), wd=d.getDay(), we=wd===0||wd===6; if(activeEvents().some(e=>e.id==='silvester')) return .55; if(!we&&h>=6&&h<17) return .42; if(h>=17&&h<22) return .85; if(h>=22||h<6) return .68; return .75; }
 function ffText(){ const d=gdate(), h=d.getHours(), we=d.getDay()===0||d.getDay()===6; if(!we&&h>=6&&h<17) return 'Werktag tagsüber, viele sind bei der Arbeit'; if(h>=22||h<6) return 'Nachts, die Kräfte müssen erst aufstehen'; if(h>=17&&h<22) return 'Feierabend, die meisten sind erreichbar'; return 'Wochenende'; }
 function ffAway(p){ const hi=Math.floor((S.clock+(S.tOff||0))/HOUR); return hash01(p.id+':'+hi)>ffRate(); }
 function ffAvail(s){ const ps=S.people.filter(p=>p.st===s.id); return {total:ps.length,here:ps.filter(p=>!ffAway(p)).length,rate:ffRate(),text:ffText()}; }

 /* ---------- Wachen ---------- */
 function canBuild(type){ const t=STATION_TYPES[type]; if(t.sandbox&&S.mode!=='sandbox') return 'Nur im Sandkasten'; if(t.lvl&&S.level<t.lvl) return 'Ab Level '+t.lvl; if(S.cash<t.price) return 'Nicht genug Geld'; return ''; }
 function build(type,ll,name){
  const t=STATION_TYPES[type]; const err=canBuild(type); if(err) throw new Error(err);
  money(-t.price,'Bau '+t.name);
  const n=S.stations.filter(s=>STATION_TYPES[s.type].org===t.org&&!NOVEH.includes(s.type)).length+1;
  const s={id:uid('s'),type,name:name||defaultStName(type,n),ll,lvl:1,ext:[],nr:n,autoHire:!t.sandbox,state:km(ll,S.city.ll)<20?S.state:stateNear(ll)};
  if(type==='kh'){ s.ext=REG.khBase||['Innere Medizin','Chirurgie']; S.hospitals.push({id:s.id,name:s.name,ll,dep:s.ext,own:true,occ:[]}); }
  if(!S.stations.length){ S.gapF=1; S.lastSpawn=S.clock-spawnGap()+1.2*MIN; }
  S.stations.push(s); addXp(50); geoState(s);
  if(t.sandbox) setupSuper(s);
  else if((REG.starterAll?S.stations.filter(x=>x.type===type).length===1:S.stations.filter(x=>HOSTS[STATION_TYPES[x.type].org].includes(x.type)).length===1)&&HOSTS[t.org].includes(type)){ for(let i=0;i<t.staff;i++) hireNew(s,true);
   const starter=(REG.starter?REG.starter(type,t.org):{fw:['LF 10','LF 10'],rd:['RTW','RTW'],pol:['FuStW','FuStW']}[t.org]); [...new Set(starter.map(x=>VT[x].course).filter(Boolean))].forEach(crs=>S.people.filter(p=>p.st===s.id).slice(0,4).forEach(p=>{ if(!p.courses.includes(crs)) p.courses.push(crs); })); starter.forEach(ty=>S.vehicles.push({id:uid('v'),type:ty,st:s.id,name:ty,call:nextCall(s,ty),fms:2,ll:s.ll.slice(),mods:[],crew:[],mission:null}));
   radio('Leitstelle','ls',2,`Willkommen in der ${playerRank().ls}. ${s.name} ist einsatzbereit.`); }
  S.people.filter(p=>p.st===s.id).forEach(p=>setRank(p));
  emit('stations'); save(); return s;
 }
 function setupSuper(s){ const t=stType(s), org=t.org; s.ext=t.ext.map(e=>e[0]); s.lvl=t.max;
  // je Fahrzeugtyp eins, vom Hauptfahrzeug jeder Rolle so viele, wie der größte Einsatz verlangt (höchstens 10)
  const types=VEHICLES.filter(v=>v[2]===org).map(v=>v[0]), cnt={}; types.forEach(t=>cnt[t]=1);
  for(const [r,[,ts]] of Object.entries(ROLES)){ const main=ts.find(t=>VT[t]&&VT[t].org===org&&!VT[t].req.startsWith('veh:'))||ts.find(t=>VT[t]&&VT[t].org===org); if(!main) continue;
   const mx=Math.min(r===ROLEN.amb?20:10,(REG.fill?2:0)+Math.max(0,...MISSIONS.map(m=>Math.max(m.need[r]||0,m.opt&&m.opt[r]||0)),r===ROLEN.amb?Math.max(0,...MISSIONS.map(m=>m.pat[1])):0,r===ROLEN.pat?4:0)); cnt[main]=Math.max(cnt[main],mx);
   if(VT[main].req.startsWith('veh:')){ const c=VT[main].req.slice(4); if(cnt[c]!=null) cnt[c]=Math.max(cnt[c],cnt[main]); } }
  for(const ty of types) for(let i=0;i<cnt[ty];i++) S.vehicles.push({id:uid('v'),type:ty,st:s.id,name:ty,call:nextCall(s,ty),fms:2,ll:s.ll.slice(),mods:[],crew:[],mission:null});
  const n=types.reduce((a,ty)=>a+VT[ty].crewMax*cnt[ty],0)+10, all=COURSES.filter(c=>(c[5]||[c[1]]).includes(org)&&!['Notarzt','LNA','Pilot (Hubschrauber)'].includes(c[0])).map(c=>c[0]);
  for(let i=0;i<n;i++){ const p=genPerson(org); p.st=s.id; p.courses=[...new Set([BASE_COURSE[org],...all])]; if(REG.cc==='de'){ if(org==='rd'&&i%4===0) p.courses.push('Notarzt','LNA'); if((org==='rd'||org==='pol')&&i%7===3) p.courses.push('Pilot (Hubschrauber)'); } p.xp=ri(RANK_XP[4],RANK_XP[13]); S.people.push(p); }
  radio('Leitstelle','ls',2,`${s.name} ist einsatzbereit: ${S.vehicles.filter(v=>v.st===s.id).length} Fahrzeuge aller ${types.length} Typen, ${n} Einsatzkräfte.`); }
 function defaultStName(type,n){ return REG.stName?REG.stName(type,n,S.city.name,S.state):{ff:'FF '+S.city.name+' '+n,bf:'Feuerwache '+n,flfw:'Flughafenfeuerwehr',rw:'Rettungswache '+n,lrs:'Luftrettungsstation',pw:'Polizeirevier '+n,bepo:'Bereitschaftspolizei',sek:'Spezialeinheiten',phs:'Polizeihubschrauberstaffel',wsp:'Wasserschutzpolizei',kh:'Klinikum '+S.city.name+' '+n,sfw:'Feuerwehrschule',srd:'Rettungsdienstschule',spol:'Polizeiakademie',superfw:'Super-Feuerwache',superrd:'Super-Rettungswache',superpol:'Super-Polizeiwache'}[type]; }
 const slotsOf = s => stType(s).slots*s.lvl + (stType(s).slots?1:0);
 const staffCap = s => stType(s).staff*s.lvl;
 const upCost = s => Math.round(stType(s).price*.35*s.lvl);
 function upgrade(id){ const s=st(id); if(!s) return; if(s.lvl>=stType(s).max) throw new Error('Maximale Stufe erreicht'); const c=upCost(s); if(S.cash<c) throw new Error('Nicht genug Geld'); money(-c,'Ausbau '+s.name); s.lvl++; addXp(40); emit('stations'); save(); }
 function buildExt(id,name){ const s=st(id); if(!s) return; const e=stType(s).ext.find(x=>x[0]===name); if(!e||s.ext.includes(name)) return; if(S.cash<e[1]) throw new Error('Nicht genug Geld'); money(-e[1],name); s.ext.push(name); if(s.type==='kh'){ const h=S.hospitals.find(h=>h.id===s.id); if(h) h.dep=s.ext; } addXp(30); emit('stations'); save(); }
 function renameStation(id,n){ const s=st(id); if(!s) return; s.name=n.trim()||s.name; const h=S.hospitals.find(h=>h.id===id); if(h) h.name=s.name; emit('stations'); save(); }
 function sellStation(id){ const s=st(id); if(!s) return; if(S.vehicles.some(v=>v.st===id&&v.fms!==2&&v.fms!==6)) throw new Error('Erst alle Fahrzeuge zurückholen'); if(S.people.some(p=>p.st===id&&p.busy)) throw new Error('Personal ist noch im Einsatz'); money(Math.round(stType(s).price*.4),'Verkauf '+s.name);
  S.vehicles=S.vehicles.filter(v=>v.st!==id); S.people=stType(s).sandbox?S.people.filter(p=>p.st!==id):S.people; S.people.forEach(p=>{if(p.st===id)p.st=null}); S.stations=S.stations.filter(x=>x.id!==id); S.hospitals=S.hospitals.filter(h=>h.id!==id); emit('stations'); save(); }

 /* ---------- Fahrzeuge ---------- */
 const isSuper = s => !!stType(s).sandbox;
 function hostOk(s,vt){ const t=stType(s); if(t.org!==vt.org) return false; if(isSuper(s)) return true; const g=GROUP_HOST[vt.group]; if(g) return g.includes(s.type); return HOSTS[vt.org].includes(s.type)&&!(REG.special||['lrs','phs','wsp']).includes(s.type); }
 function reqMissing(s,type){
  const vt=VT[type]; if(!s) return 'Keine passende Wache'; if(!hostOk(s,vt)) return 'Passt nicht auf diese Wache'; if(S.level<vt.lvl) return 'Ab Level '+vt.lvl;
  if(S.vehicles.filter(v=>v.st===s.id).length>=slotsOf(s)) return 'Keine freien Stellplätze';
  const [k,val]=vt.req.split(':'); if(k==='ext'&&!s.ext.includes(val)) return 'Erweiterung „'+val+'“ fehlt'; if(k==='st'&&s.type!==val&&!isSuper(s)) return 'Nur auf '+STATION_TYPES[val].name; if(k==='veh'&&!S.vehicles.some(v=>v.st===s.id&&v.type===val)) return val+' an der Wache nötig';
  return '';
 }
 function nextCall(s,type){ const vt=VT[type]; if(REG.call) return REG.call(s,type,vt,S.vehicles,S); const n=S.vehicles.filter(v=>v.st===s.id&&v.type===type).length+1; const city=S.city.name;
  if(vt.org==='fw') return vt.kenner?`Florian ${city} ${s.nr}/${vt.kenner}-${n}`:`Florian ${city} ${s.nr}/${type}`;
  if(vt.org==='rd') return vt.kenner?`Rotkreuz ${city} ${s.nr}/${vt.kenner}-${n}`:`Christoph ${city.slice(0,8)} ${n}`;
  return vt.kenner?`${city} ${10+s.nr}/${vt.kenner+n-1}`:`Edelweiß ${s.nr}${n}`; }
 function buyVehicle(stId,type,o){ const s=st(stId),vt=VT[type],mods=(o.mods||[]); const price=vt.price+mods.reduce((a,m)=>a+m[1],0); const err=reqMissing(s,type); if(err) throw new Error(err); if(S.cash<price) throw new Error('Nicht genug Geld');
  money(-price,'Kauf '+type); const v={id:uid('v'),type,st:stId,name:o.name||type,call:o.call||nextCall(s,type),fms:2,ll:s.ll.slice(),mods:mods.map(m=>m[0]),crew:[],mission:null}; S.vehicles.push(v); addXp(20); emit('vehicles'); save(); return v; }
 function renameVehicle(id,name,call){ const v=veh(id); if(!v) return; if(name!=null) v.name=name.trim()||v.name; if(call!=null) v.call=call.trim()||v.call; emit('vehicles'); save(); }
 function setFms6(id,on){ const v=veh(id); if(!v) return; if(on&&v.post) throw new Error('Erst zurückverlegen'); if(v.fms!==2&&v.fms!==6) throw new Error('Nur auf der Wache möglich'); v.fms=on?6:2; radio(v.call,VT[v.type].org,v.fms,on?'Außer Dienst gemeldet.':'Wieder einsatzbereit auf Wache.'); emit('vehicles'); save(); }
 function sellVehicle(id){ const v=veh(id); if(!v) return; if(v.post) throw new Error('Erst zurückverlegen'); if(v.fms!==2&&v.fms!==6) throw new Error('Nur auf der Wache möglich'); money(Math.round(VT[v.type].price*.4),'Verkauf '+v.type); S.vehicles=S.vehicles.filter(x=>x.id!==id); emit('vehicles'); save(); }
 function moveVehicle(id,stId){ const v=veh(id),s=st(stId); if(!v||!s) return; if(v.post) throw new Error('Erst zurückverlegen'); if(v.fms!==2&&v.fms!==6) throw new Error('Nur auf der Wache möglich'); const err=reqMissing(s,v.type); if(err&&err!=='Ab Level '+VT[v.type].lvl) throw new Error(err); v.st=stId; v.ll=s.ll.slice(); emit('vehicles'); save(); }
 const isFree = v => !v.ext&&(v.fms===1||v.fms===2);
 function crewFor(v){ const vt=VT[v.type]; if(!vt.crewMin) return []; const s=st(v.st), ff=s&&VOL.includes(s.type);
  const pool=S.people.filter(p=>p.st===v.st&&!p.busy&&!p.training&&!(ff&&ffAway(p))); const need=vt.course; const lead=need?pool.find(p=>p.courses.includes(need)):null; if(need&&!lead) return null;
  const min=ff?Math.max(1,Math.ceil(vt.crewMin/2)):vt.crewMin;
  const crew=lead?[lead]:[]; for(const p of pool){ if(crew.length>=vt.crewMin) break; if(!crew.includes(p)) crew.push(p); } return crew.length>=min?crew:null; }
 function crewIssue(v){ if(!isFree(v)) return v.ext?'Einheit der Nachbarleitstelle':FMS_T[v.fms]; const vt=VT[v.type]; const ff=st(v.st)&&VOL.includes(st(v.st).type);
  if(vt.req.startsWith('veh:')){ const c=S.vehicles.find(x=>x.st===v.st&&x.type===vt.req.slice(4)&&isFree(x)); if(!c) return vt.req.slice(4)+' nicht frei'; return crewFor(c)?'':'Keine Besatzung für '+c.type; }
  if(v.post||v.patrol) return (v.crew&&v.crew.length)||!vt.crewMin?'':'Keine Besatzung';
  if(!crewFor(v)) return vt.course?'Besatzung mit „'+vt.course+'“ fehlt'+(ff?' (Ehrenamt nicht erreichbar)':''):ff?'Zu wenig Ehrenamtliche erreichbar':'Zu wenig Personal'; return ''; }

 /* ---------- Personal ---------- */
 function genPerson(org){ const fn=pick(FIRST); const p={id:uid('p'),name:fn+' '+pick(LAST),f:FIRST.indexOf(fn)>=30,org,st:null,courses:[BASE_COURSE[org]],busy:null,training:null,since:S.clock,xp:Math.round(Math.random()**2.2*RANK_XP[9]),ops:0}; if(REG.genCourses){ REG.genCourses(p,RANK_XP); return p; }
  const extra={fw:[['Maschinist',.5],['Atemschutz',.45]],rd:[['Notfallsanitäter',.55]],pol:[['Zugführer Polizei',.05],['Kriminalpolizei',.12]]}[org]; extra.forEach(([c,pr])=>{ if(Math.random()<pr) p.courses.push(c); });
  if(org==='fw'){ if(p.xp>=RANK_XP[3]&&Math.random()<.65) p.courses.push('Truppführer'); if(p.courses.includes('Truppführer')&&p.xp>=RANK_XP[6]&&Math.random()<.55) p.courses.push('Gruppenführer'); if(p.courses.includes('Gruppenführer')&&p.xp>=RANK_XP[8]&&Math.random()<.4) p.courses.push('Zugführer'); }
  if(org==='pol'&&p.xp>=RANK_XP[6]&&!p.courses.includes('Zugführer Polizei')&&Math.random()<.2) p.courses.push('Zugführer Polizei');
  if(org==='rd'&&Math.random()<.08) p.courses.push('Notarzt'); return p; }
 function hireNew(s,silent){ const p=genPerson(stType(s).org); p.st=s.id; S.people.push(p); setRank(p); if(!silent) emit('people'); return p; }
 function refreshApplicants(){ S.applicants=[]; const own_=new Set(S.stations.map(s=>stType(s).org)); for(const org of ORGS.length>4&&own_.size?ORGS.filter(o=>own_.has(o)):ORGS.length>4?REG.first:ORGS) for(let i=0;i<4;i++) S.applicants.push(genPerson(org)); }
 function hire(appId,stId){ const a=S.applicants.find(x=>x.id===appId),s=st(stId); if(!a||!s) return; if(S.people.filter(p=>p.st===stId).length>=staffCap(s)) throw new Error('Wache ist voll besetzt'); if(stType(s).org!==a.org) throw new Error('Falsche Organisation');
  money(-1500,'Einstellung'); a.st=stId; a.since=S.clock; S.people.push(a); setRank(a); S.applicants=S.applicants.filter(x=>x!==a); emit('people'); save(); }
 function fire(pid){ const p=person(pid); if(!p) return; if(p.busy) throw new Error('Person ist gerade im Einsatz'); S.people=S.people.filter(x=>x!==p); emit('people'); save(); }
 function renamePerson(pid,n){ const p=person(pid); if(!p) return; p.name=n.trim()||p.name; const fn=p.name.split(' ')[0], i=FIRST.indexOf(fn); if(i>=0) p.f=i>=30; setRank(p); emit('people'); save(); }
 function setFem(pid,on){ const p=person(pid); if(!p) return; p.f=!!on; setRank(p); emit('people'); save(); }
 function transfer(pid,stId){ const p=person(pid),s=st(stId); if(!p||!s) return; if(p.busy) throw new Error('Person ist gerade im Einsatz'); if(stType(s).org!==p.org&&!(REG.cc==='de'&&p.courses.includes('Pilot (Hubschrauber)'))) throw new Error('Falsche Organisation'); if(S.people.filter(x=>x.st===stId).length>=staffCap(s)) throw new Error('Wache ist voll besetzt'); p.st=stId; setRank(p); emit('people'); save(); }
 function courseFor(p){ return COURSES.filter(c=>(REG.courseOk?REG.courseOk(c,p):c[1]===p.org||c[0]==='Pilot (Hubschrauber)'||(c[0]==='Notarzt'&&p.org==='rd'))&&c[2]>0&&!p.courses.includes(c[0])&&(!c[4]||p.courses.includes(c[4]))).map(c=>c[0]); }
 function hasSchool(org){ return S.stations.find(s=>s.type===(REG.school||{fw:'sfw',rd:'srd',pol:'spol'})[org]); }
 function train(pids,course){ const c=COURSE[course]; const sch=hasSchool(REG.school?(person(pids[0])||{}).org:c.org==='rd'||course==='Pilot (Hubschrauber)'?'rd':c.org); const mult=S.mode==='sandbox'?0:sch?1:2; const cost=c.cost*pids.length*(sch?1:1.5);
  if(S.cash<cost) throw new Error('Nicht genug Geld'); for(const id of pids){ const p=person(id); if(p.busy||p.training) throw new Error(p.name+' ist nicht verfügbar'); }
  money(-cost,'Lehrgang '+course); pids.forEach(id=>{person(id).training={course,until:S.clock+c.min*MIN*mult}}); emit('people'); save(); }

 /* ---------- Einsätze ---------- */
 const ownOrgs = () => new Set(S.stations.filter(s=>HOSTS[stType(s).org].includes(s.type)).map(s=>stType(s).org));
 function eligible(){ const orgs=ownOrgs(), types=new Set(own().map(v=>v.type));
  return MISSIONS.filter(m=>m.lvl<=S.level&&m.orgs.every(o=>orgs.has(o))&&Object.keys(m.need).every(r=>ROLES[r][1].some(t=>types.has(t)))&&(!m.st||m.st.includes(S.state))&&(!m.pat[1]||ROLES[ROLEN.amb][1].some(t=>types.has(t)))&&(!m.pris[1]||arrTypes(m).some(t=>types.has(t)))); }
 const arrRole = m => REG.arrRole?REG.arrRole(m):ROLEN.pat, arrTypes = m => REG.arrRole?ROLES[arrRole(m)][1]:['FuStW','ZivKfz'];
 const needArrest = m => { if(m.pris){ const r=arrRole(m); m.need[r]=Math.max(m.need[r]||0,Math.min(m.pris,4)); } };
 const RATES=[[0,'Aus'],[.35,'Sehr wenig'],[.6,'Wenig'],[1,'Normal'],[1.8,'Viel'],[4,'Chaos']], rateOf=()=>S.settings.spawnRate??1;
 /* Obergrenzen: insgesamt offene und noch nicht alarmierte Einsätze. Wer nicht hinterherkommt, bekommt keine neuen dazu. */
 const crewed = () => own().filter(v=>VT[v.type].crewMin>0).length;
 const maxOpen = () => { const r=rateOf(); return Math.max(1,Math.min(r>1?14:r<1?6:10,Math.round((1+crewed()/6)*(r>1?1.5:r<1?.7:1)))); };
 const maxWait = () => { const r=rateOf(); return r>1?4:r<.5?1:r<1?2:Math.min(3,1+Math.floor(crewed()/5)); };
 const spawnGap = () => { const r=rateOf(), ev=activeEvents(), evR=Math.min(1.5,ev.length?Math.max(...ev.map(e=>e.rate)):1), h=gdate().getHours(), dr=h>=1&&h<6?.6:h>=7&&h<22?1.05:.9; return Math.max(6,17-S.stations.length*.7)*MIN/((r||1)*evR*dr); };
 function weight(m){ const wk=S.weather.k; if(m.ev) return 0; if(REG.weight){ const r=REG.weight(m,wk,S,isNight()); if(r!=null) return r; }
  if(m.big){ const r=WX_BIG.find(([re])=>re.test(m.name)); if(r) return r[1].includes(wk)?.6:0; return .08; }
  let w=1; const wx=WX_MISSION[wk]; if(wx&&wx[0].test(m.name+' '+m.kw)) w*=wx[1];
  if(isNight()){ if(REG.night) w*=REG.night(m); else if(m.org==='pol') w*=/Ruhestörung|Schlägerei|Einbruch|Randale|Körperverletzung/.test(m.name)?2.2:1.3; if(/\bVU\b/.test(m.kw)) w*=.8; if(m.org==='fw'&&/^B /.test(m.kw)) w*=1.15; }
  else if(/\bVU\b/.test(m.kw)) w*=1.25;
  return w; }
 const RECENT=40; // zuletzt vergebene Einsätze: gleiche Lage soll nicht ständig wiederkommen
 function pickTpl(pool){ const rec=S.recent||(S.recent=[]), take=m=>{ rec.push(m.id); if(rec.length>RECENT) rec.splice(0,rec.length-RECENT); return m; };
  const act=activeEvents(); if(act.length&&Math.random()<Math.max(...act.map(e=>e.share))){ const ids=new Set(act.map(e=>e.id)), evR=new Set(rec.slice(-14)), ev=pool.filter(m=>ids.has(m.ev)&&!evR.has(m.id)); if(ev.length) return take(pick(ev)); }
  const last=new Set(rec.slice(-Math.min(RECENT,Math.floor(pool.length/2))));
  const ws=pool.map(m=>weight(m)*(last.has(m.id)?.06:1)), tot=ws.reduce((a,b)=>a+b,0); if(tot<=0) return null; let r=Math.random()*tot; for(let i=0;i<pool.length;i++){ r-=ws[i]; if(r<=0&&ws[i]>0) return take(pool[i]); } return take(pool[pool.length-1]); }
 function spawn(force,tid){
  const pool=tid?MISSIONS.filter(m=>m.id===tid):eligible(); if(!pool.length) return null; const open=S.missions.filter(m=>!m.done).length; if(!force&&(open>=maxOpen()||S.missions.filter(m=>!m.done&&!m.sent.length).length>=maxWait())) return null;
  const base=S.stations.filter(s=>HOSTS[stType(s).org].includes(s.type)); if(!base.length) return null;
  const tpl=tid?pool[0]:pickTpl(pool); if(!tpl) return null; const evd=tpl.ev&&[...activeEvents(),...upcoming(400)].find(e=>e.id===tpl.ev);
  const wst=tpl.w?base.filter(s=>(REG.waterSt||[]).includes(s.type)||isSuper(s)||own().some(v=>v.st===s.id&&isAir(v)&&!/Heli/.test(v.type))):[], from=wst.length?pick(wst):pick(base), poi=tpl.w?(()=>{ const l=S.poi?S.poi.list.filter(p=>['hafen','see','wasser','strand'].includes(p[0])&&km(from.ll,[p[1],p[2]])<4):[]; return l.length?pick(l):null; })():!(evd&&evd.center)||tpl.ev==='fussball'||tpl.ev==='football'?poiFor(tpl,tpl.org):null; // Einsätze auf dem Wasser bleiben in der Nähe der Bootswache
  const ll=poi?offset([poi[1],poi[2]],rnd(0,.03),rnd(0,6.28)):evd&&evd.center?offset(S.city.ll,rnd(.1,1.4),rnd(0,6.28)):tpl.w?offset(from.ll,rnd(.15,.6),rnd(0,6.28)):offset(from.ll,rnd(.6,VOL.includes(from.type)||stType(from).wide?stType(from).wide||5:3.5),rnd(0,6.28));
  const m={id:uid('m'),nr:++S.missionNr||(S.missionNr=1),tid:tpl.id,name:tpl.name,kw:tpl.kw,org:tpl.org,orgs:tpl.orgs,need:Object.assign({},tpl.need),reward:tpl.reward,dur:tpl.dur,
   ll,addr:poi?poiLabel(poi):REG.addr?REG.addr(pick(STREETS),ri(100,9800)):pick(STREETS)+' '+ri(1,120),place:poi?poiLabel(poi):null,pcat:poi?poi[0]:null,at:clockStr(S.clock),t0:S.clock,idle:S.clock,wl:0,explored:true,arrived:false,pr:tpl.pr||null,story:tpl.d||null,sent:[],work:null,done:false,patients:[],pris:ri(tpl.pris[0],tpl.pris[1]),prisLeft:0,esc:tpl.esc||null,escDone:false,fresh:true,big:!!tpl.big,ev:tpl.ev||null,evName:evd?evd.n:null,wx:S.weather.k};
  const np=ri(tpl.pat[0],tpl.pat[1]); const pool2=DIAG.filter(d=>((REG.diag||{fire:['Rauchgasvergiftung','Verbrennungen 2. Grades','Atemnot'],trauma:['Polytrauma','Oberschenkelfraktur','Schädel-Hirn-Trauma','Prellungen','Platzwunde','Wirbelsäulenverletzung'],water:['Beinahe-Ertrinken','Unterkühlung'],tox:['Rauchgasvergiftung','Atemnot']})[tpl.diag]||[tpl.diag]).includes(d[0]));
  for(let i=0;i<np;i++){ const d=pool2.length?pick(pool2):pick(DIAG); m.patients.push({id:uid('pa'),diag:d[0],dep:d[1],na:!!d[2]&&i===0,state:'wait',veh:null}); }
  // Keine Überraschungen: was ein Einsatz zusätzlich braucht, steht von Anfang an fest
  if(tpl.esc&&Math.random()<tpl.esc.chance){ let added=false; for(const[k,n] of Object.entries(tpl.esc.add)) if(n>0&&ROLES[k]&&ROLES[k][1].some(t=>VT[t]&&VT[t].lvl<=S.level)){ m.need[k]=(m.need[k]||0)+n; added=true; } if(added) m.extra=ESC_DESC[tpl.esc.text]||tpl.esc.text; }
  if(tpl.opt){ const have=new Set(own().map(v=>v.type)); for(const [k,n] of Object.entries(tpl.opt)) if(ROLES[k][1].some(t=>have.has(t))) m.need[k]=Math.max(m.need[k]||0,n); } // Partnerbehörden, sofern du sie betreibst
  m.esc=null; m.escDone=true;
  patientNeeds(m); needArrest(m);
  if(m.big){ S.stats.big++; rollDay(); S.today.big++; radio('Leitstelle','ls',5,`Großlage: ${m.kw} ${m.name}, ${m.addr}. Vollalarm prüfen!`); }
  if(isLaw(m.org)&&!tid&&!force&&patrolling().some(v=>km(v.patrol.ll,m.ll)<1.4)&&Math.random()<.35) return null; // Streife beugt vor
  if(isLaw(m.org)){ S.polHist=S.polHist||[]; S.polHist.push([+m.ll[0].toFixed(4),+m.ll[1].toFixed(4),m.district||m.addr.split(',')[0]]); if(S.polHist.length>150) S.polHist.shift(); }
  S.missions.push(m); emit('mission:new',m); geocode(m); save(); return m;
 }
 const ESC_DESC={'Ausbreitung des Feuers, weitere Kräfte nachgefordert':'Das Feuer breitet sich aus, es werden mehr Kräfte gebraucht','Brand greift auf Nachbargebäude über':'Der Brand droht auf Nachbargebäude überzugreifen','Patient kritisch, Rettungshubschrauber nachgefordert':'Patient in kritischem Zustand, Rettungshubschrauber nötig','Spurensicherung angefordert':'Spurensicherung nötig','Suche ausgeweitet, Bereitschaftspolizei angefordert':'Großräumige Suche, Bereitschaftspolizei nötig','Täter flüchtig, Hubschrauber angefordert':'Täter flüchtig, Polizeihubschrauber nötig','Täter verschanzt, SEK angefordert':'Täter hat sich verschanzt, SEK nötig'};
 function patientNeeds(m){ const np=m.patients.length; if(np){ m.need[ROLEN.amb]=Math.max(m.need[ROLEN.amb]||0,np); if(m.patients.some(p=>p.na)&&!m.need[ROLEN.als]&&!m.need[ROLEN.alsAlt]) m.need[ROLEN.als]=1; } }
 /* Verschlimmerung, wenn niemand kommt */
 const ESC_T = () => S.mode==='real'?[30,60,95]:[45,90,140];
 /* Die Zeit bis zur Verschlimmerung steht still, solange kein passendes Fahrzeug frei ist */
 const canHelp = m => S.vehicles.some(v=>isFree(v)&&v.fms!==6&&(ROLE_OF[v.type]||[]).some(r=>m.need[r]));
 function worsen(m){ m.wl++; let txt='';
  const lvlOk=r=>ROLES[r]&&ROLES[r][1].some(t=>VT[t]&&VT[t].lvl<=S.level), add=(r,n=1)=>{ if(lvlOk(r)) m.need[r]=(m.need[r]||0)+n; };
  if(REG.worsen) txt=REG.worsen(m,{add,pick,ri,uid,DIAG});
  else if(m.org==='fw'){ const main=['LF','HLF','TLF'].find(r=>m.need[r])||Object.keys(m.need)[0]; add(main); if(/^B /.test(m.kw)){ if(m.wl===2&&!m.need.DL) add('DL'); if(Math.random()<.6){ const d=DIAG.find(x=>x[0]==='Rauchgasvergiftung')||pick(DIAG); m.patients.push({id:uid('pa'),diag:d[0],dep:d[1],na:false,state:'wait',veh:null}); } txt='Das Feuer hat sich ausgebreitet'; } else txt='Die Lage hat sich verschärft'; }
  else if(m.org==='rd'){ if(m.patients.length){ m.patients[0].na=true; txt='Der Zustand des Patienten verschlechtert sich, Notarzt erforderlich'; } else { const d=pick(DIAG); m.patients.push({id:uid('pa'),diag:d[0],dep:d[1],na:!!d[2],state:'wait',veh:null}); txt='Weitere Person verletzt'; } if(m.wl===2&&m.patients.length>1) add('RTW'); }
  else { m.pris+=1; add('FUSTW'); txt='Die Lage eskaliert, weitere Beteiligte vor Ort'; }
  patientNeeds(m); needArrest(m);
  if(REG.kwUp) REG.kwUp(m); else m.kw=m.kw.replace(/(\D*)(\d)/,(a,p,d)=>p+Math.min(5,+d+1)); m.reward=Math.round(m.reward*1.25);
  radio('Leitstelle','ls',5,`Einsatz ${m.nr}: Lage verschlimmert sich. ${txt}. Bisher keine Einheit alarmiert.`); emit('mission:worse',{m,txt}); emit('mission',m); }
 function failMission(m){ m.done=true; m.failed=true; m.doneAt=S.clock; S.stats.failed++; rollDay(); S.today.failed++; const pen=Math.round(m.reward*.3);
  money(-pen,'Übernahme Nachbarleitstelle'); radio('Leitstelle','ls',6,`Einsatz ${m.nr} ${m.explored?m.name:m.kw}: von der Nachbarleitstelle übernommen, weil keine Einheit kam. Kostenerstattung ${cur(pen)}.`);
  m.sent.map(veh).forEach(v=>{ if(v&&v.mission===m.id&&(v.fms===3||v.fms===4)) goHome(v); }); emit('mission:done',{m,pay:-pen,failed:true}); emit('mission',m); }
 function urgency(m){ if(m.done) return -1; const k=m.pr||+(m.kw.match(/\d/)||[1])[0]; return (m.sent.length?0:100)+m.wl*30+k*10+(m.patients.some(p=>p.na)?15:0)+(m.big?60:0)+Math.min(20,(S.clock-m.t0)/MIN/2); }
 function distOf(m){ const o=S.stations.filter(s=>HOSTS[stType(s).org].includes(s.type)&&(!m.explored||m.orgs.includes(stType(s).org))); return o.length?Math.min(...o.map(s=>km(s.ll,m.ll))):99; }
 function sortMissions(list,mode){ const f={neu:(a,b)=>b.t0-a.t0,prio:(a,b)=>urgency(b)-urgency(a),dist:(a,b)=>distOf(a)-distOf(b),lohn:(a,b)=>b.reward-a.reward}[mode]||((a,b)=>b.t0-a.t0); return list.slice().sort((a,b)=>a.done-b.done||f(a,b)); }

 function haveRoles(m,arrived){ const c={}; for(const id of m.sent){ const v=veh(id); if(!v) continue; if(arrived&&v.fms!==4&&v.fms!==7&&!(v.fms===5&&v.mission===m.id)) continue; const roles=ROLE_OF[v.type]||[]; for(const r of roles) if(m.need[r]) c[r]=(c[r]||0)+1; } return c; }
 function fulfilled(m){ const vs=m.sent.map(veh).filter(v=>v&&(v.fms===4)); const left=Object.assign({},m.need); const used=new Set();
  const order=Object.keys(left).sort((a,b)=>ROLES[a][1].length-ROLES[b][1].length);
  for(const r of order){ for(const v of vs){ if(left[r]<=0) break; if(used.has(v.id)) continue; if(ROLES[r][1].includes(v.type)){ used.add(v.id); left[r]--; } } }
  return left; }
 function missingRoles(m){ const l=fulfilled(m); return Object.entries(l).filter(([,n])=>n>0); }
 function enRouteRoles(m){ const c={}; m.sent.map(veh).forEach(v=>{if(v&&v.fms===3)(ROLE_OF[v.type]||[]).forEach(r=>{if(m.need[r])c[r]=(c[r]||0)+1})}); return c; }
 function leftAfterSent(m){ const left=Object.assign({},m.need); const counted=new Set(); const order=Object.keys(left).sort((a,b)=>ROLES[a][1].length-ROLES[b][1].length);
  m.sent.map(veh).forEach(v=>{ if(!v) return; for(const r of order) if(left[r]>0&&ROLES[r][1].includes(v.type)&&!counted.has(v.id)){ left[r]--; counted.add(v.id); } }); return left; }
 function aao(m){ const left=leftAfterSent(m);
  const free=S.vehicles.filter(v=>isFree(v)&&!m.sent.includes(v.id)&&!crewIssue(v)).sort((a,b)=>km(a.ll,m.ll)/VT[a.type].kmh-km(b.ll,m.ll)/VT[b.type].kmh); const pick=[];
  for(const r of Object.keys(left).sort((a,b)=>ROLES[a][1].length-ROLES[b][1].length)){ for(const v of free){ if(left[r]<=0) break; if(pick.includes(v.id)) continue; if(ROLES[r][1].includes(v.type)){ pick.push(v.id); left[r]--; } } }
  return {ids:pick,missing:Object.entries(left).filter(([,n])=>n>0)}; }
 async function alarm(mid,ids){
  const m=mission(mid); if(!m||m.done) return 0; m.fresh=false; let n=0;
  for(const id of ids){ const v=veh(id); if(!v||!isFree(v)) continue; let carrier=null;
   const vt=VT[v.type]; if(vt.req.startsWith('veh:')){ carrier=S.vehicles.find(x=>x.st===v.st&&x.type===vt.req.slice(4)&&isFree(x)); if(!carrier) continue; }
   const wasHome=v.fms===2&&!v.post&&!v.patrol; if(v.fms===1){ v.moving=false; v.path=null; v.arriveFn=null; } const crewV=carrier||v; const crew=(crewV.post||crewV.patrol)&&crewV.crew&&crewV.crew.length?crewV.crew.map(person).filter(Boolean):crewFor(crewV); if(crewV.type&&VT[crewV.type].crewMin&&!crew) continue;
   (crew||[]).forEach(p=>p.busy=crewV.id); crewV.crew=(crew||[]).map(p=>p.id);
   for(const x of carrier?[carrier,v]:[v]){ x.mission=m.id; if(!m.sent.includes(x.id)) m.sent.push(x.id); x.fms=3; }
   const s=st(v.st); let delay=(wasHome&&s&&stType(s).delay)?stType(s).delay*6000:0;
   if(delay&&VOL.includes(s.type)){ const d=gdate(), h=d.getHours(), wd=d.getDay(); delay*=isNight()?1.35:(wd>0&&wd<6&&h>=6&&h<17)?1.2:1; }
   const short=crew&&VT[crewV.type].crewMin&&crew.length<VT[crewV.type].crewMin;
   radio(crewV.call,VT[crewV.type].org,3,`Einsatz übernommen: ${m.kw}${m.explored?' '+m.name:''}, ${m.addr}.${short?' Rücken mit '+crew.length+' Kräften aus.':''}`); n++;
   const go=async()=>{ for(const x of carrier?[carrier,v]:[v]){ await routeTo(x,m.ll,true,{fn:'mission'}); } };
   if(delay){ v.waitUntil=S.clock+delay; if(carrier) carrier.waitUntil=v.waitUntil; v.pendingGo=true; if(carrier) carrier.pendingGo=true; } else go();
  }
  if(m.sent.length) m.idle=null; if(n&&m.firstAlarm==null) m.firstAlarm=S.clock;
  emit('alarm',{m,n}); emit('mission',m); emit('vehicles'); save(); return n;
 }
 function recall(vid){ const v=veh(vid); if(!v||v.fms!==3) return; const m=mission(v.mission); if(m){ m.sent=m.sent.filter(x=>x!==vid); if(!m.sent.length&&!m.done) m.idle=S.clock; } v.pendingGo=false; goHome(v); emit('mission',m); }

 /* ---------- Nachbarleitstelle ---------- */
 function nbCity(){ const c=CITIES.filter(c=>c[0]!==S.city.name).map(c=>({c,d:km(S.city.ll,[c[1],c[2]])})).filter(x=>x.d>10).sort((a,b)=>a.d-b.d)[0]; return c?c.c:null; }
 function neighborQuote(mid){ const m=mission(mid); if(!m||m.done) return null; const left=leftAfterSent(m), units=[]; const nb=nbCity(); if(!nb) return null;
  for(const [r,n] of Object.entries(left)){ if(n<=0) continue; const cand=ROLES[r][1].filter(t=>VT[t]&&!VT[t].req.startsWith('veh:')), std=cand.filter(t=>VT[t].lvl<=5), norm=t=>t.replace(/[\s-]/g,'').toUpperCase(), same=ROLES[r][1].find(t=>VT[t]&&norm(t)===r), type=same||(std.length?std:cand).sort((a,b)=>VT[b].price-VT[a].price)[0]||ROLES[r][1][0]; if(!VT[type]) continue; for(let i=0;i<n;i++) units.push({r,type}); }
  const per=REG.nbCost||{fw:2500,rd:1800,pol:1500}; const cost=Math.round(units.reduce((a,u)=>a+per[VT[u.type].org],0)*(S.mode==='real'?1.25:1));
  const dk=16, eta=Math.round(dk*1.35/Math.max(40,Math.min(...units.map(u=>VT[u.type].kmh),80))*60/(weather().v));
  return {units,cost,eta,from:nb[0],ll:[nb[1],nb[2]]}; }
 function neighborHelp(mid){ const m=mission(mid), q=neighborQuote(mid); if(!q||!q.units.length) throw new Error('Es fehlen keine Einheiten'); if(S.cash<q.cost) throw new Error('Nicht genug Geld');
  money(-q.cost,'Nachbarleitstelle '+q.from); const ang=Math.atan2(q.ll[1]-m.ll[1],q.ll[0]-m.ll[0]); const cnt={};
  for(const u of q.units){ const vt=VT[u.type]; cnt[u.type]=(cnt[u.type]||0)+1; const home=offset(m.ll,rnd(14,18),ang+rnd(-.4,.4)); const k=cnt[u.type];
   const call=REG.nbCall?REG.nbCall(vt,q.from,k,u.type):vt.org==='fw'?`Florian ${q.from} 9/${vt.kenner||'xx'}-${k}`:vt.org==='rd'?(vt.kenner?`Rotkreuz ${q.from} 9/${vt.kenner}-${k}`:`Christoph ${q.from.slice(0,8)} 9`):(vt.kenner?`${q.from} 19/${vt.kenner+k-1}`:`Edelweiß 9${k}`);
   const v={id:uid('v'),type:u.type,st:null,ext:true,nb:q.from,home,name:u.type,call,fms:3,ll:home.slice(),mods:[],crew:[],mission:m.id}; S.vehicles.push(v); m.sent.push(v.id);
   routeTo(v,m.ll,true,{fn:'mission'}); }
  m.idle=null; m.fresh=false; m.nbHelp=(m.nbHelp||0)+q.units.length; if(m.firstAlarm==null) m.firstAlarm=S.clock;
  radio('Leitstelle '+q.from,'ls',2,`Nachbarleitstelle ${q.from}: Wir schicken ${q.units.length} Einheit${q.units.length>1?'en':''} zu Einsatz ${m.nr}. Eintreffen in etwa ${q.eta} Minuten.`);
  emit('alarm',{m,n:q.units.length}); emit('mission',m); emit('vehicles'); save(); return q; }

 function onArrive(v){
  if(v.arriveFn==='mission'){ const m=mission(v.mission); if(!m||m.done){ goHome(v); return; } v.fms=4; if(m.firstArrive==null) m.firstArrive=S.clock; radio(v.call,VT[v.type].org,4,`Am Einsatzort ${m.addr}.`);
   if(!m.arrived){ m.arrived=true; radio(v.call,VT[v.type].org,4,`Lage bestätigt: ${m.name}.${m.patients.length?' '+m.patients.length+' Patient'+(m.patients.length>1?'en':'')+'.':''}${m.pris?' '+m.pris+' Tatverdächtige.':''}`); }
   checkWork(m); emit('mission',m); }
  else if(v.arriveFn==='hosp'){ v.fms=8; const h=S.hospitals.find(x=>x.id===v.dest); radio(v.call,VT[v.type].org,8,`Am Transportziel ${h?h.name:''}.`); v.unloadAt=S.clock+5*MIN; }
  else if(v.arriveFn==='cell'){ v.fms=8; const s=st(v.dest); radio(v.call,VT[v.type].org,8,`Gefangene an ${s?s.name:''} übergeben.`); v.unloadAt=S.clock+4*MIN; }
  else if(v.arriveFn==='home'){ v.fms=2; v.ll=st(v.st)?st(v.st).ll.slice():v.ll; releaseCrew(v); v.mission=null; emit('vehicles'); }
  else if(v.arriveFn==='post'){ v.fms=2; const s=st(v.post); if(s) v.ll=s.ll.slice(); v.mission=null; radio(v.call,VT[v.type].org,2,`Einsatzbereit auf ${s?s.name:'Wache'} (verlegt).`); emit('vehicles'); }
  else if(v.arriveFn==='patrol'){ if(v.patrol&&v.fms===1){ v.patrol.i=(v.patrol.i+1)%v.patrol.pts.length; routeTo(v,v.patrol.pts[v.patrol.i],false,.65,{fn:'patrol'}); return; } }
  else if(v.arriveFn==='leave'){ S.vehicles=S.vehicles.filter(x=>x!==v); emit('vehicles'); return; }
  v.arriveFn=null; emit('vehicles');
 }
 function releaseCrew(v){ (v.crew||[]).forEach(id=>{const p=person(id); if(p&&p.busy===v.id) p.busy=null}); v.crew=[]; }
 function checkWork(m){ if(m.done) return; if(!missingRoles(m).length&&!m.work){ m.work=S.clock; radio('Einsatzleiter',m.org,4,`${m.name}: alle Kräfte vor Ort, Maßnahmen laufen.`); } }
 function finish(m){
  const tf=tacFac(m); m.tacUsed=tactics(m)?tactics(m).cur.n:null; m.rating=rate(m);
  m.done=true; m.doneAt=S.clock; const orgCount=new Set(m.sent.map(id=>VT[veh(id)?.type]?.org).filter(Boolean)).size; const bonus={1:0,2:.15,3:.3}[Math.min(3,orgCount)]||0; const pay=Math.round(m.reward*(1+bonus)*(S.mode==='real'?1.2:1)*m.rating.mult*(tf.pay||1));
  S.stats.stars=(S.stats.stars||0)+m.rating.stars; S.stats.rated=(S.stats.rated||0)+1; S.today.stars=(S.today.stars||0)+m.rating.stars; S.today.rated=(S.today.rated||0)+1;
  money(pay,m.name); addXp(Math.round(m.reward/8)); S.stats.done[m.org]++; rollDay(); S.today[m.org]++; radio('Leitstelle','ls',2,`Einsatz ${m.nr} ${m.name}: abgeschlossen, Bewertung ${m.rating.stars} von 5 Sternen. ${cur(pay)} gutgeschrieben${bonus?' (inkl. '+bonus*100+' % Organisationsbonus)':''}.`);
  // Erfahrung für die eingesetzten Kräfte
  const gain=Math.round(10+Math.min(40,m.reward/500)+m.wl*5), promos=[];
  for(const v of m.sent.map(veh)) if(v&&!v.ext) for(const pid of v.crew||[]){ const p=person(pid); if(!p) continue; p.xp=(p.xp||0)+gain; p.ops=(p.ops||0)+1; checkPromo(p,promos); }
  if(promos.length){ promos.forEach(x=>radio('Leitstelle','ls',2,`Beförderung: ${x.p.name} ist jetzt ${x.to}.`)); emit('promoted',{list:promos}); }
  const rtws=m.sent.map(veh).filter(v=>v&&!v.ext&&v.fms===4&&(REG.transport||['RTW','S-RTW','NAW','KTW','KTW Typ B','RTH','ITH','ITW','Baby-NAW']).includes(v.type));
  let pi=0; for(const v of rtws){ const p=m.patients[pi]; if(p){ p.state='transport'; p.veh=v.id; p.trans=tf.trans||1; v.patient=p; v.fms=S.settings.autoHosp?7:5; pi++; if(S.settings.autoHosp) toHospital(v.id,bestHospital(p,v).id); else radio(v.call,VT[v.type].org,5,`Sprechwunsch: Patient (${p.diag}) versorgt, erbitte Zielklinik.`,'hosp:'+v.id); } }
  m.patients.forEach(p=>{if(p.state==='wait')p.state='done'});
  let pr=m.pris; const pols=m.sent.map(veh).filter(v=>v&&!v.ext&&v.fms===4&&isLaw(VT[v.type].org)&&(!REG.arrCap||REG.arrCap(v.type)>0)).sort((a,b)=>REG.arrCap?REG.arrCap(b.type)-REG.arrCap(a.type):(b.type==='GefKw')-(a.type==='GefKw'));
  for(const v of pols){ if(pr<=0) break; const cap=REG.arrCap?REG.arrCap(v.type):v.type==='GefKw'?8:v.type.includes('GruKw')?4:1; const n=Math.min(cap,pr); v.prisoners=n; pr-=n; v.fms=5; radio(v.call,VT[v.type].org,5,`Sprechwunsch: ${n} Festgenommene${n>1?'':'r'} an Bord, erbitte Zuweisung.`,'cell:'+v.id); }
  m.sent.map(veh).forEach(v=>{ if(v&&(v.fms===4||v.fms===3)&&!v.patient&&!v.prisoners) goHome(v); });
  emit('mission:done',{m,pay,rating:m.rating}); emit('mission',m); save();
 }
 function bestHospital(p,v){ const o=hospOptions(v); return (o.find(x=>x.fit&&x.free>0)||o.find(x=>x.free>0)||o[0]).h; }
 async function toHospital(vid,hid){ const v=veh(vid),h=S.hospitals.find(x=>x.id===hid); if(!v||!h) return; if(v.patient&&bedFree(h,v.patient.dep)<=0&&hospOptions(v).some(x=>x.free>0)) throw new Error(h.name+' hat sich für '+(h.dep.includes(v.patient.dep)?v.patient.dep:'diesen Patienten')+' abgemeldet'); v.fms=7; v.dest=hid; S.radio.forEach(r=>{if(r.req==='hosp:'+vid)r.req=null}); radio(v.call,VT[v.type].org,7,`Patient aufgenommen, Transport nach ${h.name}.`); await routeTo(v,h.ll,!!(v.patient&&v.patient.na),{fn:'hosp'}); emit('vehicles'); emit('radio'); save(); }
 async function toCell(vid,sid){ const v=veh(vid),s=st(sid); if(!v||!s) return; v.fms=7; v.dest=sid; S.radio.forEach(r=>{if(r.req==='cell:'+vid)r.req=null}); radio(v.call,VT[v.type].org,7,`Transport der Festgenommenen zu ${s.name}.`); await routeTo(v,s.ll,false,{fn:'cell'}); emit('vehicles'); emit('radio'); save(); }
 async function goHome(v){ v.fms=1; v.patient=null; v.prisoners=0; v.pendingGo=false;
  if(v.ext){ radio(v.call,VT[v.type].org,1,`Einsatzbereit, Rückfahrt in den Bereich ${v.nb}.`); await routeTo(v,v.home,false,{fn:'leave'}); emit('vehicles'); return; }
  if(v.patrol){ const pts=v.patrol.pts; let k=0; pts.forEach((p,i)=>{ if(km(v.ll,p)<km(v.ll,pts[k])) k=i; }); v.patrol.i=k; radio(v.call,VT[v.type].org,1,`Einsatzbereit, Streife ${v.patrol.name} fortgesetzt.`); await routeTo(v,pts[k],false,.65,{fn:'patrol'}); emit('vehicles'); return; }
  if(v.post&&st(v.post)){ const p=st(v.post); radio(v.call,VT[v.type].org,1,`Einsatzbereit über Funk, Rückfahrt zum Standort ${p.name}.`); await routeTo(v,p.ll,false,{fn:'post'}); emit('vehicles'); return; }
  const s=st(v.st); radio(v.call,VT[v.type].org,1,'Einsatzbereit über Funk, Rückfahrt zur Wache.'); if(!s){ v.fms=2; releaseCrew(v); return; } await routeTo(v,s.ll,false,{fn:'home'}); emit('vehicles'); }
 function ackNachf(rid){ const r=S.radio.find(x=>x.id===rid); if(r) r.req=null; emit('radio'); }
 /* Sonderrechte: Blaulicht und Martinshorn */
 const sig = v => !(REG.noSig&&REG.noSig(VT[v.type]))&&(v.fms===3||(v.fms===7&&!!(v.patient&&v.patient.na)));

 /* ---------- Sandkasten-Werkzeuge ---------- */
 function sbFinishAll(){ S.missions.filter(m=>!m.done).forEach(m=>{ if(!m.sent.length){ m.done=true; m.doneAt=S.clock; } else finish(m); }); emit('mission'); save(); }
 function sbRecallAll(){ S.vehicles=S.vehicles.filter(v=>!v.ext); S.vehicles.forEach(v=>{ const s=st(v.st); v.post=null; v.patrol=null; v.moving=false; v.path=null; v.pendingGo=false; v.unloadAt=null; delete v.tail; routing.delete(v.id); v.patient=null; v.prisoners=0; v.arriveFn=null; v.mission=null; if(v.fms!==6) v.fms=2; if(s) v.ll=s.ll.slice(); releaseCrew(v); });
  S.missions.forEach(m=>{ if(!m.done){ m.sent=m.sent.filter(id=>veh(id)); m.sent=[]; m.work=null; m.idle=S.clock; } }); S.radio.forEach(r=>r.req=null); emit('vehicles'); save(); }
 function sbFillStaff(){ let n=0; for(const s of S.stations){ if(!stType(s).staff||isSuper(s)) continue; while(S.people.filter(p=>p.st===s.id).length<staffCap(s)){ hireNew(s,true); n++; } } emit('people'); save(); return n; }
 function sbAllCourses(){ const promos=[]; for(const p of S.people){ p.training=null; for(const c of COURSES) if((c[5]||[c[1]]).includes(p.org)&&!p.courses.includes(c[0])) p.courses.push(c[0]); checkPromo(p,promos); } if(promos.length) emit('promoted',{list:promos}); emit('people'); save(); }
 function sbMaxStations(){ for(const s of S.stations){ const t=stType(s); s.lvl=t.max; for(const [n] of t.ext) if(!s.ext.includes(n)) s.ext.push(n); if(s.type==='kh'){ const h=S.hospitals.find(h=>h.id===s.id); if(h) h.dep=s.ext; } } emit('stations'); save(); }
 function sbWeather(k){ setWeather(k,12); save(); }
 function sbTime(h){ const d=gdate(); let diff=(h-d.getHours())*HOUR-d.getMinutes()*MIN; if(diff<0) diff+=DAYMS; S.tOff=(S.tOff||0)+diff; evMemo.k=-1; emit('time'); save(); }
 function sbXp(pid,n){ const p=person(pid); if(!p) return; const promos=[]; p.xp=(p.xp||0)+n; checkPromo(p,promos); if(promos.length) emit('promoted',{list:promos}); save(); }

 /* ---------- Routing ---------- */
 const straight=(a,b)=>[a,b];
/* Zwei öffentliche Routendienste mit eigener Warteschlange. Gleiche Strecken werden nur einmal angefragt. */
 const RSRV=[{u:'https://routing.openstreetmap.de/routed-car/route/v1/driving/',at:0,bad:0},{u:'https://router.project-osrm.org/route/v1/driving/',at:0,bad:0}], rq=[], rp={}; let rTimer=null;
 function rPump(){ rTimer=null; const now=Date.now(); for(const s of RSRV.slice().sort((a,b)=>a.bad-b.bad)){ if(!rq.length) return; if(now<s.at) continue; const i=rq.findIndex(q=>!q.tried.includes(s)); if(i<0) continue; const q=rq.splice(i,1)[0]; s.at=now+1050; ask(s,q); } if(rq.length&&!rTimer) rTimer=setTimeout(rPump,120); }
 async function ask(s,q){ q.tried.push(s); try{ const ctl=new AbortController(), tm=setTimeout(()=>ctl.abort(),7000); const r=await fetch(`${s.u}${q.a[0]},${q.a[1]};${q.b[0]},${q.b[1]}?overview=full&geometries=geojson`,{signal:ctl.signal}); clearTimeout(tm); if(!r.ok) throw new Error('HTTP '+r.status); const j=await r.json(); if(!j.routes||!j.routes[0]) throw new Error('keine Route'); s.bad=Math.max(0,s.bad-1); q.res({path:j.routes[0].geometry.coordinates,km:j.routes[0].distance/1000}); }
  catch(e){ s.bad=Math.min(9,s.bad+2); if(/429/.test(e.message)) s.at=Date.now()+5000; if(q.tried.length<RSRV.length){ rq.unshift(q); if(!rTimer) rTimer=setTimeout(rPump,30); } else q.res(null); } }
 async function route(a,b,air){
  if(air) return {path:straight(a,b),km:km(a,b)};
  const key=a.map(x=>x.toFixed(4))+'|'+b.map(x=>x.toFixed(4));
  if(routeCache[key]) return routeCache[key];
  if(online){ if(!rp[key]) rp[key]=new Promise(res=>{ rq.push({a,b,res,tried:[]}); rPump(); }); const r=await rp[key]; delete rp[key]; if(r&&r.path.length>1){ const ks=Object.keys(routeCache); if(ks.length>400) ks.slice(0,150).forEach(k=>delete routeCache[k]); return routeCache[key]=r; } }
  return {path:straight(a,b),km:km(a,b)*1.35,raw:true};
 }
 const routing=new Map(); let rtok=0;
 const isAir = v => { const g=VT[v.type].group; return (REG.air||['Luftrettung','Luft','Wasserschutz']).includes(g)||v.type==='MZB'; };
 async function routeTo(v,to,sig,...o){ const fac=o.find(x=>typeof x==='number')||1, opt=o.find(x=>x&&typeof x==='object')||{}, vt=VT[v.type], air=isAir(v), tok=++rtok, S0=S; routing.set(v.id,tok); v.moving=false; v.path=null; v.arriveFn=null;
  const r=await route(v.ll.slice(),to,air); if(routing.get(v.id)!==tok||S!==S0) return false; routing.delete(v.id); if(!veh(v.id)) return false; startPath(v,r,sig,fac); if(opt.fn) v.arriveFn=opt.fn; return true; }
 function startPath(v,r,sig,fac){ const vt=VT[v.type]; if(REG.noSig&&REG.noSig(vt)) sig=false; const air=isAir(v); const wx=air?(S.weather.k==='sturm'||S.weather.k==='gewitter'||S.weather.k==='nebel'?.8:1):weather().v;
  const tr=air?1:(sig?traffic().sig:traffic().f);
  const kmh=vt.kmh*(sig?1:.8)*(S.mode==='real'?.85:1)*wx*tr;
  const sp=kmh*fac, ins=air?0:Math.min(r.km,insideKm(r.path)*(r.km/Math.max(.01,pathLen(r.path))));
  v.path=r.path; v.pathKm=r.km; v.t0=S.clock; v.dur=Math.max(MIN*.5,((r.km-ins)/sp+ins/(sp*.5))*60*MIN); v.slowKm=ins; v.moving=true; v.raw=!!r.raw&&online; v.sigF=[!!sig,fac]; v.rawAt=S.clock; delete v.tail; }
 /* Luftlinie nur als Notlösung: sobald ein Routendienst antwortet, geht es auf der Straße weiter */
 async function refine(v){ const p=v.path, to=p[p.length-1]; routing.set(v.id,-1); const r=await route(v.ll.slice(),to,false); if(routing.get(v.id)!==-1) return; routing.delete(v.id); if(!v.moving||v.path!==p) return; v.rawAt=S.clock; if(!r.raw) startPath(v,r,v.sigF?v.sigF[0]:false,v.sigF?v.sigF[1]:1); }
 /* Fahrzeuge, die ohne Route hängen geblieben sind (z. B. App während der Anfrage geschlossen), fahren weiter */
 function resume(v){ if(v.fms===3){ const m=mission(v.mission); if(!m||m.done) goHome(v); else routeTo(v,m.ll,true,{fn:'mission'}); }
  else if(v.fms===7){ const h=S.hospitals.find(x=>x.id===v.dest), s=st(v.dest); if(v.prisoners&&s) routeTo(v,s.ll,false,{fn:'cell'}); else if(v.patient&&h) routeTo(v,h.ll,!!v.patient.na,{fn:'hosp'}); else goHome(v); }
  else if(v.fms===1){ if(v.ext) routeTo(v,v.home,false,{fn:'leave'}); else if(v.patrol) routeTo(v,v.patrol.pts[v.patrol.i]||v.patrol.ll,false,.65,{fn:'patrol'}); else if(v.post&&st(v.post)) routeTo(v,st(v.post).ll,false,{fn:'post'}); else if(st(v.st)) routeTo(v,st(v.st).ll,false,{fn:'home'}); else { v.fms=2; releaseCrew(v); } } }
 /* Fahrtfortschritt 0…1 mit Anfahren und Abbremsen */
 function progress(v){ const f=Math.max(0,Math.min(1,(S.clock-v.t0)/v.dur)), a=Math.min(.3,.09/(v.pathKm||1)); return f<a?f*f/(2*a)/(1-a):f>1-a?1-(1-f)*(1-f)/(2*a)/(1-a):(f-a/2)/(1-a); }
 const cumC=new WeakMap(), cum=p=>{ let c=cumC.get(p); if(!c){ c=[0]; for(let i=1;i<p.length;i++) c.push(c[i-1]+km(p[i-1],p[i])); cumC.set(p,c); } return c; };
 function tailOf(p){ const c=cum(p), L=c[c.length-1], a=Math.max(0,L-.28), o=[posAlong(p,a/(L||1))]; for(let i=0;i<p.length;i++) if(c[i]>a) o.push(p[i]); return o.map(q=>[+q[0].toFixed(6),+q[1].toFixed(6)]); }
 const pathLen = p => { const c=cum(p); return c[c.length-1]; };
 function posAlong(path,f){ if(path.length<2) return path[0]; const c=cum(path), t=c[c.length-1]*f; let a=0,b=c.length-1; while(b-a>1){ const m=(a+b)>>1; if(c[m]<=t) a=m; else b=m; } const q=Math.max(0,Math.min(1,(t-c[a])/((c[b]-c[a])||1))), A=path[a], B=path[b]; return [A[0]+(B[0]-A[0])*q,A[1]+(B[1]-A[1])*q]; }

 /* ---------- Geokodierung (echte Adressen und Bundesland, nur online) ---------- */
 function geocode(m){ if(!online) return; geoQueue.push({k:'m',id:m.id}); pump(); }
 function geoState(s){ if(!online) return; geoQueue.push({k:'s',id:s.id}); pump(); }
 const stateFromAddr = a => a&&(STATE_BY_NAME[a.state]||(a['ISO3166-2-lvl4']&&a['ISO3166-2-lvl4'].replace(REG.iso+'-','')));
 async function pump(){ if(geoBusy||!geoQueue.length) return; geoBusy=true; const q=geoQueue.shift();
  try{ if(q.k==='m'){ const m=mission(q.id); if(m&&!m.sent.length){ const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${m.ll[1]}&lon=${m.ll[0]}`,{headers:{'Accept-Language':'de'}}); const j=await r.json();
     if(j&&j.address&&!m.sent.length){ const a=j.address; const road=a.road||a.pedestrian||a.footway||a.path; if(road){ const ad=REG.addr?(a.house_number?REG.addr(road,a.house_number):road):road+(a.house_number?' '+a.house_number:''); if(m.pcat==='autobahn'){ m.addr=m.place||road; } else if(m.place){ m.addr=m.place+', '+ad; } else { m.addr=ad; if(j.lat) m.ll=[+j.lon,+j.lat]; } m.district=a.suburb||a.city_district||a.village||a.town||''; emit('mission',m); } } } }
   else { const s=st(q.id); if(s){ const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=8&lat=${s.ll[1]}&lon=${s.ll[0]}`,{headers:{'Accept-Language':'de'}}); const j=await r.json(); const c=stateFromAddr(j&&j.address);
     if(c&&STATES[c]&&c!==s.state){ s.state=c; S.people.filter(p=>p.st===s.id).forEach(p=>setRank(p)); emit('stations'); save(); } } } }catch(e){}
  setTimeout(()=>{geoBusy=false;pump()},1100); }
 async function searchCity(q){ const local=CITIES.filter(c=>c[0].toLowerCase().includes(q.toLowerCase())).map(c=>({name:c[0],ll:[c[1],c[2]],sub:STATES[c[3]].name,state:c[3]}));
  try{ const ctl=new AbortController(); setTimeout(()=>ctl.abort(),3500); const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=${REG.iso.toLowerCase()}&addressdetails=1&limit=8&q=${encodeURIComponent(q)}`,{signal:ctl.signal,headers:{'Accept-Language':'de'}});
   const j=await r.json(); const web=j.filter(x=>['city','town','village','administrative','suburb','municipality','hamlet'].includes(x.type)||x.class==='place'||x.class==='boundary').map(x=>{ const ll=[+x.lon,+x.lat], c=stateFromAddr(x.address)||stateNear(ll); return {name:x.name,ll,sub:x.display_name.split(',').slice(1,3).join(',').trim(),state:STATES[c]?c:stateNear(ll)}; });
   return web.length?web:local; }catch(e){ return local; } }

 /* ---------- Zeit ---------- */
 function tick(now){
  if(!S||G.paused){ last=now; return; } const dtReal=Math.max(0,Math.min(1000,now-(last||now))); last=now; const dt=dtReal*SPEED*S.settings.speed; S.clock+=dt;
  rollDay(); if(S.clock>=S.weather.until) setWeather(wxPick());
  for(const v of S.vehicles.slice()){
   if(v.pendingGo&&S.clock>=v.waitUntil){ v.pendingGo=false; const m=mission(v.mission); if(m&&!m.done) routeTo(v,m.ll,true,{fn:'mission'}); else goHome(v); }
   if(!v.moving&&!v.pendingGo&&!v.unloadAt&&(v.fms===1||v.fms===3||v.fms===7)&&!routing.has(v.id)){ v.stuck=(v.stuck||0)+dtReal; if(v.stuck>2500){ v.stuck=0; resume(v); } } else if(v.stuck) v.stuck=0;
   if(v.raw&&v.moving&&!routing.has(v.id)&&S.clock-v.rawAt>40000) refine(v);
   if(v.moving&&v.path){ const f=(S.clock-v.t0)/v.dur; v.ll=posAlong(v.path,progress(v)); if(f>=1){ if(v.arriveFn==='mission'&&!v.raw&&!isAir(v)) v.tail=tailOf(v.path); v.raw=false; v.moving=false; v.path=null; onArrive(v); } }
   if(v.unloadAt&&S.clock>=v.unloadAt){ v.unloadAt=null; if(v.patient){ const h=S.hospitals.find(x=>x.id===v.dest); const bonus=h&&h.own?1.5:1, fit=h&&h.dep.includes(v.patient.dep); if(h){ h.occ=(h.occ||[]).filter(o=>o.until>S.clock); h.occ.push({dep:fit?v.patient.dep:h.dep[0],until:S.clock+rnd(4,10)*HOUR}); }
     money(Math.round((fit?450:250)*bonus*(v.patient.trans||1)),'Patiententransport'); S.stats.patients++; S.today.pat++; v.patient.state='done'; }
    if(v.prisoners){ const s=st(v.dest); const b=s&&s.ext.includes(REG.cells||'Zellentrakt')?1.5:1; money(Math.round(500*v.prisoners*b),'Gefangene'); S.stats.prisoners+=v.prisoners; S.today.pris+=v.prisoners; } goHome(v); }
  }
  const T=ESC_T();
  for(const m of S.missions){ if(m.done) continue;
   if(m.work&&S.clock>=m.work+m.dur*tacFac(m).dur*MIN){ finish(m); continue; } if(m.work&&missingRoles(m).length) m.work=null;
   if(!m.sent.length&&m.idle!=null){ if(!canHelp(m)) m.idle+=dt; const idle=(S.clock-m.idle)/MIN; if(m.wl<2&&idle>=T[m.wl]) worsen(m); else if(m.wl>=2&&idle>=T[2]&&S.mode!=='sandbox') failMission(m); } }
  S.missions=S.missions.filter(m=>!m.done||S.clock-m.doneAt<20*MIN||S.vehicles.some(v=>v.mission===m.id&&v.fms!==2));
  const promos=[]; for(const p of S.people) if(p.training&&S.clock>=p.training.until){ p.courses.push(p.training.course); emit('trained',{p,c:p.training.course}); p.training=null; checkPromo(p,promos); }
  if(promos.length){ promos.forEach(x=>radio('Leitstelle','ls',2,`Beförderung: ${x.p.name} ist jetzt ${x.to}.`)); emit('promoted',{list:promos}); }
  const rate=rateOf(); if(rate&&S.clock-S.lastSpawn>spawnGap()*(S.gapF||1)){ S.lastSpawn=S.clock; S.gapF=rnd(.7,1.35); spawn(rate>=4); }
  if(S.clock-S.lastCost>=60*MIN){ S.lastCost=S.clock; money(-Math.round(dailyCost()/24),'Laufende Kosten'); }
  if(S.settings.autoHire&&Math.random()<dtReal/6000){ const s=S.stations.find(s=>s.autoHire!==false&&!isSuper(s)&&stType(s).staff&&S.people.filter(p=>p.st===s.id).length<Math.min(staffCap(s),S.vehicles.filter(v=>v.st===s.id).reduce((a,v)=>a+VT[v.type].crewMax,0)+2)); if(s){ hireNew(s); money(-1500,'Einstellung'); } }
  if(!S.applicants.length||Math.random()<dtReal/120000) refreshApplicants();
  emit('tick');
 }
 setInterval(save,20000); addEventListener('beforeunload',save);

 const FMS_T=REG.fms||{1:'Einsatzbereit über Funk',2:'Einsatzbereit auf Wache',3:'Einsatz übernommen',4:'Am Einsatzort',5:'Sprechwunsch',6:'Nicht einsatzbereit',7:'Patient/Gefangene an Bord',8:'Am Transportziel'};
 return {get S(){return S},ORGS,isLaw,arrRole,cur,NOVEH,VOL,ESC_T,RATES,rateOf,maxOpen,maxWait,spawnGap,canHelp,progress,realStations,VT,ROLE_OF,COURSE,FMS_T,MIN,HOUR,WX,EV_TYPES,get MISSIONS(){return MISSIONS},set online(x){online=x},get online(){return online},paused:false,
  on:f=>listeners.push(f),emit,save,slots,load,del,exportCode,importCode,newGame,loadMissions,km,clockStr,hm,dateStr,day,gdate,daylight,isNight,weather,activeEvents,upcoming,xpNeed,dailyCost,own,
  st,veh,person,mission,stType,slotsOf,staffCap,upCost,canBuild,build,upgrade,buildExt,renameStation,sellStation,reqMissing,nextCall,buyVehicle,renameVehicle,setFms6,sellVehicle,moveVehicle,isFree,crewIssue,hostOk,isSuper,sig,
  hotspots,patrol,endPatrol,patrolling,cordons,PATROL_TYPES,
  rankInfo,playerRank,setState,ffAvail,ffRate,steps,traffic,loadPoi,poiCats,tactics,setTactic,rate,extras,coverage,coverSuggest,relocate,unpost,restPath,bedFree,bedCap,hospOptions,COVER_T,
  refreshApplicants,sbFinishAll,sbRecallAll,sbFillStaff,sbAllCourses,sbMaxStations,sbWeather,sbTime,sbXp,forceEvent,hire,fire,renamePerson,setFem,transfer,courseFor,hasSchool,train,spawn,missingRoles,enRouteRoles,fulfilled,aao,alarm,recall,neighborQuote,neighborHelp,urgency,distOf,sortMissions,toHospital,toCell,bestHospital,ackNachf,searchCity,tick,
  get slot(){return slot}};
})();
