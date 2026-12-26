/* Leitstelle – Karte: MapLibre mit OpenFreeMap (echt) oder generierter Stadt (offline-Vorschau).
   Alles, was viel wird (Fahrzeuge, Einsätze, Wachen), liegt als GeoJSON-Ebene auf der Grafikkarte.
   Ab Zoom 14 übernimmt gl3d.js mit echten 3D-Modellen; weiter draußen bleiben nur Pins und fahrende Einheiten. */
const M = (() => {
 let map=null, fallback=false, center=[10.45,51.16], orbit=null, ready=false, readyFns=[], clickFn=null, handlers=null, follow=null;
 const P = UI_ICONS;
 const ic=(n,s=18)=>`<svg class="i" viewBox="0 0 24 24" style="width:${s}px;height:${s}px">${P[n]}</svg>`;
 const DROP_D='M19 47C19 47 2 30 2 18a17 17 0 0 1 34 0c0 12-17 29-17 29z';
 const DROP=`<svg class="drop" viewBox="0 0 38 48"><path d="${DROP_D}"/></svg>`;
 const OMAP=k=>Object.fromEntries(Object.entries(REG.orgs).map(([o,v])=>[o,v[k]]));
 const ORG_ICON=OMAP('i');
 const ST_ICON=REG.stIcon||{ff:'home',bf:'home',flfw:'plane',rw:'cross',lrs:'heli',pw:'shield',bepo:'users',sek:'target',phs:'heli',wsp:'anchor',kh:'hosp',sfw:'school',srd:'school',spol:'school',superfw:'star',superrd:'star',superpol:'star'};
 const OC=OMAP('c');
 const EMPTY={type:'FeatureCollection',features:[]};
 let amb=null, wxl=null, ambKey='', seen=new Set(), lastCov='', lastRoute=0, coverOrg=null, palKey='', bear={};

 /* ---------- Fahrzeug-Silhouetten (Draufsicht, Spitze nach Norden) ---------- */
 const SHAPE_OF=REG.shape||{KdoW:'car','KdoW-LNA':'car','KdoW-OrgL':'car',NEF:'car',FuStW:'car',ZivKfz:'car','MEK-ZivKfz':'car',KDD:'car','VU-Dienst':'car',
  MTW:'van','ELW 1':'van','ELW 1 (SEG)':'van',KTW:'van','KTW Typ B':'van','MTF-SEG':'van',leBefKw:'van',GruKw:'van','BFE-GruKw':'van',FüKw:'van','SEK-ZF':'van','SEK-MTF':'van',DHuFüKw:'van',KTU:'van',
  RTW:'amb','S-RTW':'amb',NAW:'amb','Baby-NAW':'amb',ITW:'amb','DLK 23/12':'ladder',TMB:'ladder',WLF:'cont','WaWe 10':'cont',Krad:'moto',RTH:'heli',ITH:'heli',Polizeihubschrauber:'heli',MZB:'boat','WSP-Boot':'boat',FLF:'big'};
 const shapeOf = t => SHAPE_OF[t]||(t.startsWith('AB-')?'cont':'truck');
 const VC=REG.vc||{fw:{b:'#d7192d',s:'#ffffff',o:'#2b0508'},rd:{b:'#f8fafc',s:'#f97316',o:'#18181b'},pol:{b:'#2563eb',s:'#e5e7eb',o:'#0b1a3a'}};
 const LB='#60a5fa';
 function vehSvg(shape,org,shadow){ const c=shadow?{b:'#000',s:'#000',o:'#000'}:VC[org]; const win=shadow?'#000':'#0f172a', lb=shadow?'#000':LB; let w,h,b;
  const cab=(x,y,ww,hh)=>`<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="2.5" fill="${c.b}" stroke="${c.o}" stroke-width=".9"/><rect x="${x+1.3}" y="${y+1.2}" width="${ww-2.6}" height="2.6" rx=".8" fill="${win}" opacity=".85"/><rect x="${x+2}" y="${y+hh-3.2}" width="${ww-4}" height="1.8" rx=".7" fill="${lb}"/>`;
  switch(shape){
   case 'car': w=12;h=24; b=`<rect x="1" y="1" width="10" height="22" rx="3.6" fill="${c.b}" stroke="${c.o}" stroke-width=".9"/><rect x="2.2" y="5" width="7.6" height="3.4" rx="1" fill="${win}" opacity=".85"/><rect x="2.6" y="16.6" width="6.8" height="2.8" rx="1" fill="${win}" opacity=".7"/><rect x="3" y="10.3" width="6" height="2" rx=".8" fill="${lb}"/>${org==='pol'&&!shadow?'<rect x="1.4" y="12.8" width="9.2" height="1.3" fill="#e5e7eb"/>':''}`; break;
   case 'van': w=14;h=28; b=`<rect x="1" y="1" width="12" height="26" rx="3" fill="${c.b}" stroke="${c.o}" stroke-width=".9"/><rect x="2.2" y="3.6" width="9.6" height="3.4" rx="1" fill="${win}" opacity=".85"/><rect x="3" y="8.6" width="8" height="2" rx=".8" fill="${lb}"/>${shadow?'':`<rect x="1.4" y="14" width="11.2" height="2" fill="${c.s}"/>`}`; break;
   case 'amb': w=14;h=30; b=`${cab(2,1,10,8)}<rect x="1" y="8" width="12" height="21" rx="1.6" fill="${c.b}" stroke="${c.o}" stroke-width=".9"/>${shadow?'':`<rect x="1.4" y="12" width="11.2" height="2.2" fill="${c.s}"/><rect x="1.4" y="24" width="11.2" height="2.2" fill="#d7192d"/><rect x="6" y="15.6" width="2" height="6" fill="#d7192d"/><rect x="4" y="17.6" width="6" height="2" fill="#d7192d"/>`}`; break;
   case 'truck': w=16;h=38; b=`${cab(1.5,1,13,10)}<rect x="1" y="11.5" width="14" height="25.5" rx="1.6" fill="${c.b}" stroke="${c.o}" stroke-width=".9"/>${shadow?'':`<rect x="2.6" y="14" width="10.8" height="20" rx="1" fill="none" stroke="${c.s}" stroke-width=".8" opacity=".7"/><rect x="4" y="17" width="8" height="1.4" fill="${c.s}" opacity=".8"/><rect x="4" y="29" width="8" height="1.4" fill="${c.s}" opacity=".8"/>`}`; break;
   case 'big': w=18;h=42; b=`${cab(1.5,1,15,11)}<rect x="1" y="12.5" width="16" height="28.5" rx="2" fill="${c.b}" stroke="${c.o}" stroke-width=".9"/>${shadow?'':`<circle cx="9" cy="22" r="3" fill="${c.s}" opacity=".8"/><rect x="3" y="30" width="12" height="1.6" fill="${c.s}"/>`}`; break;
   case 'ladder': w=16;h=46; b=`${cab(1.5,1,13,10)}<rect x="1" y="11.5" width="14" height="33.5" rx="1.6" fill="${c.b}" stroke="${c.o}" stroke-width=".9"/>${shadow?'':`<rect x="5" y="4" width="6" height="40" rx=".5" fill="none" stroke="#d4d4d8" stroke-width="1"/>${Array.from({length:12},(_,i)=>`<rect x="5" y="${6+i*3.2}" width="6" height=".7" fill="#d4d4d8"/>`).join('')}`}`; break;
   case 'cont': w=16;h=40; b=`${cab(1.5,1,13,10)}<rect x="1" y="11.5" width="14" height="27.5" rx="1" fill="${shadow?'#000':'#71717a'}" stroke="${c.o}" stroke-width=".9"/>${shadow?'':`${Array.from({length:6},(_,i)=>`<rect x="2" y="${14+i*4}" width="12" height=".8" fill="#3f3f46"/>`).join('')}<rect x="1" y="11.5" width="14" height="3" fill="${c.b}"/>`}`; break;
   case 'moto': w=8;h=18; b=`<rect x="2.5" y="1" width="3" height="16" rx="1.5" fill="${c.b}" stroke="${c.o}" stroke-width=".8"/><circle cx="4" cy="9" r="2.6" fill="${shadow?'#000':'#f8fafc'}" stroke="${c.o}" stroke-width=".7"/><rect x="2.8" y="3" width="2.4" height="1.2" fill="${lb}"/>`; break;
   case 'heli': w=36;h=40; b=`${shadow?'':'<circle cx="18" cy="15" r="16" fill="#ffffff" opacity=".10"/><circle cx="18" cy="15" r="16" fill="none" stroke="#ffffff" stroke-width=".6" opacity=".5"/>'}<rect x="17" y="22" width="2" height="15" rx="1" fill="${c.b}" stroke="${c.o}" stroke-width=".6"/><rect x="13.5" y="36" width="9" height="2" rx="1" fill="${c.b}"/><ellipse cx="18" cy="15" rx="5.2" ry="9" fill="${org==='rd'&&!shadow?'#facc15':c.b}" stroke="${c.o}" stroke-width=".9"/><ellipse cx="18" cy="10" rx="3.6" ry="3" fill="${win}" opacity=".85"/>${shadow?'':'<path d="M3 4L33 26M33 4L3 26" stroke="#e4e4e7" stroke-width="1.1" opacity=".75"/>'}`; break;
   case 'boat': w=14;h=30; b=`<path d="M7 1C11 6 13 12 13 18V28H1V18C1 12 3 6 7 1Z" fill="${c.b}" stroke="${c.o}" stroke-width=".9"/><rect x="3.5" y="14" width="7" height="7" rx="1" fill="${shadow?'#000':'#e5e7eb'}"/><rect x="4.5" y="15" width="5" height="2" fill="${win}"/>`; break;
  }
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${b}</svg>`};
 }
 const glyph=(name,x,y,s,col='#fff',sw=2.4)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${P[name]||''}</g>`;
 function pinSvg(org,work,wl){ const col=OC[org]||'#71717a';
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" width="88" height="104" viewBox="-3 -4 44 52"><path d="${DROP_D}" transform="translate(0 2)" fill="#000" opacity=".35"/><path d="${DROP_D}" fill="${col}" stroke="#fff" stroke-width="1.6"/>${glyph(org==='unk'?'warn':ORG_ICON[org],10.5,8.5,.71)}${work?'<circle cx="31" cy="6" r="5" fill="#facc15" stroke="#fff" stroke-width="1.6"/>':''}${wl?`<rect x="-2" y="-3" width="${wl>1?17:12}" height="12" rx="6" fill="#facc15" stroke="#18181b" stroke-width="1.4"/><text x="${wl>1?6.5:4}" y="6.8" font-family="Arial,sans-serif" font-weight="900" font-size="9" text-anchor="middle" fill="#000">${'!'.repeat(wl)}</text>`:''}</svg>`}; }
 function stnSvg(org,icon,lvl,max,sup,kind){ const bg=kind==='hosp'||kind==='kh'?'#dc2626':sup?'#27272a':'#18181b', st=kind==='hosp'?'#ffffff':sup?'#facc15':OC[org];
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="-2 -2 42 42"><rect x="1" y="3" width="34" height="34" rx="9" fill="#000" opacity=".35"/><rect x="1" y="1" width="34" height="34" rx="9" fill="${bg}" stroke="${st}" stroke-width="${sup?3:2.4}"/>${glyph(icon,8,8,.83)}${max>1?`<circle cx="33" cy="33" r="7.5" fill="${lvl>=max?'#facc15':'#ffffff'}" stroke="#18181b" stroke-width="1.6"/><text x="33" y="36.6" font-family="Arial,sans-serif" font-weight="800" font-size="10" text-anchor="middle" fill="#18181b">${lvl}</text>`:''}</svg>`}; }
 function winSvg(){ let r=''; let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
  for(let y=0;y<8;y++) for(let x=0;x<8;x++){ const lit=rnd()<.38; r+=`<rect x="${x*8+2}" y="${y*8+2}" width="4" height="4.5" fill="${lit?(rnd()<.8?'#ffcf70':'#cfe3ff'):'#1d1d23'}"/>`; }
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a2a31"/>${r}</svg>`}; }
 const IMG={}, pend=new Set();
 function draw(id){ const a=id.split('|');
  if(a[0]==='v') return vehSvg(a[1],a[2],false); if(a[0]==='vs') return vehSvg(a[1],a[2],true);
  if(a[0]==='p') return pinSvg(a[1],a[2]==='1',+a[3]); if(a[0]==='s') return stnSvg(a[1],a[2],+a[3],+a[4],a[5]==='1',a[6]); if(a[0]==='win') return winSvg(); return null; }
 function addImg(id){ if(map&&map.addImage&&IMG[id]&&!(map.hasImage&&map.hasImage(id))){ try{ map.addImage(id,IMG[id],{pixelRatio:id==='win'?1:2}); }catch(e){} } }
 function ensure(id){ if(IMG[id]){ addImg(id); return; } if(pend.has(id)) return; const d=draw(id); if(!d) return; pend.add(id);
  const im=new Image(); im.onload=()=>{ IMG[id]=im; pend.delete(id); addImg(id); if(id==='win') palKey=''; }; im.onerror=()=>pend.delete(id); im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(d.svg); }

 /* ---------- Kartenstil: dunkel wie RescueOperator, mit Tag und Nacht ---------- */
 const PAL={day:{bg:'#26272b',water:'#1b2633',green:'#222a25',land:'#2a2b30',road1:'#6c6c74',road2:'#56565d',road3:'#45454b',road4:'#36363b',path:'#2f2f34',rail:'#3d3d44',casing:'#18181b',label:'#9a9aa3',place:'#c4c4cc',halo:'#151517',build:'#4a4a51',build2:'#5d5d65'},
  night:{bg:'#141a29',water:'#0d2038',green:'#15231f',land:'#181f30',road1:'#6a6c80',road2:'#54566a',road3:'#424557',road4:'#343748',path:'#272a39',rail:'#2a2b35',casing:'#0a0b10',label:'#7d8091',place:'#a7abbd',halo:'#07080c',build:'#24273a',build2:'#2e3248'}};
 const mix=(a,b,t)=>{ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); const x=p(a),y=p(b); return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
 let styled=[];
 const OWN_LAYERS=['amb3d','b3d','own3d','glow','cov','routes','routes-n','cord','cord-l'];
 function classify(){ styled=[]; const st=map.getStyle&&map.getStyle(); if(!st||!st.layers) return; for(const l of st.layers){ const id=l.id, sl=l['source-layer']||'', t=l.type; let k=null;
   if(OWN_LAYERS.includes(id)||['mis','veh','stn','own','cov','routes','cord'].includes(l.source)) continue;
   if(t==='background') k='bg'; else if(sl==='water'||id==='w') k=t==='line'?'waterL':'water'; else if(sl==='waterway') k='waterL';
   else if(['landcover','park'].includes(sl)) k='green'; else if(sl==='landuse') k='land';
   else if(sl==='building'&&t==='fill') k='build2d';
   else if((sl==='transportation'||['s','m','h'].includes(id))&&t==='line'){ k=/casing|outline/.test(id)?'casing':/rail/.test(id)?'rail':/path|track|foot|pedestrian|cycle|bridleway|steps/.test(id)?'path':/motorway|trunk|^h$/.test(id)?'road1':/primary|secondary|^m$/.test(id)?'road2':/tertiary/.test(id)?'road3':'road4'; }
   else if(t==='symbol'&&/poi|housenumber|aerialway|mountain/.test(sl+' '+id)) k='hide';
   else if(t==='symbol'&&sl==='transportation_name') k='rlabel'; else if(t==='symbol') k='plabel';
   if(k==='plabel'&&/other|suburb|quarter|neighbo|hamlet|isolated/.test(id)&&map.setLayerZoomRange) try{ map.setLayerZoomRange(id,13.4,24); }catch(e){}
   if(k) styled.push([id,k,t]); } }
 function palette(dark){ if(!map||!map.setPaintProperty) return; const q=Math.round(dark*10)/10, key=q+'|'+fallback+'|'+(G.S?G.S.settings.buildings3d:1); if(key===palKey) return; palKey=key; const C={}; for(const k in PAL.day) C[k]=mix(PAL.day[k],PAL.night[k],q);
  for(const [id,k,t] of styled){ try{ if(!map.getLayer(id)) continue;
   if(k==='hide'){ map.setLayoutProperty(id,'visibility','none'); continue; }
   if(t==='background') map.setPaintProperty(id,'background-color',C.bg);
   else if(k==='water') map.setPaintProperty(id,'fill-color',C.water); else if(k==='waterL') map.setPaintProperty(id,'line-color',C.water);
   else if(k==='green') map.setPaintProperty(id,'fill-color',C.green); else if(k==='land') map.setPaintProperty(id,'fill-color',C.land);
   else if(k==='build2d') map.setLayoutProperty(id,'visibility',G.S&&G.S.settings.buildings3d?'none':'visible');
   else if(t==='line') map.setPaintProperty(id,'line-color',C[k]);
   else if(k==='rlabel'){ map.setPaintProperty(id,'text-color',C.label); map.setPaintProperty(id,'text-halo-color',C.halo); }
   else if(k==='plabel'){ map.setPaintProperty(id,'text-color',C.place); map.setPaintProperty(id,'text-halo-color',C.halo); } }catch(e){} }
  try{ const night=q>=.6&&!!IMG.win; if(q>=.6) ensure('win');
   for(const id of ['b3d','b']) if(map.getLayer(id)){ map.setPaintProperty(id,'fill-extrusion-color',id==='b'?['interpolate',['linear'],['get','h'],4,C.build,90,C.build2]:['interpolate',['linear'],['coalesce',['get','render_height'],10],4,C.build,60,C.build2]); map.setPaintProperty(id,'fill-extrusion-pattern',night?'win':undefined); }
   if(map.getLayer('glow')) map.setPaintProperty('glow','line-opacity',Math.max(0,q-.2)*.55); }catch(e){} }

 function fakeStyle(c){
  let seed=Math.round(c[0]*1000+c[1]*100)%2147483646+1; const r=(a,b)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)};
  const L=[],B=[],line=(co,k)=>({type:'Feature',properties:{k},geometry:{type:'LineString',coordinates:co}}); const dx=.0068,dy=.0042;
  for(let i=-30;i<=30;i++){ const y=c[1]+i*dy; L.push(line([[c[0]-.25,y+r(-.001,.001)],[c[0],y+r(-.001,.001)],[c[0]+.25,y+r(-.001,.001)]],i%4?'s':'m')); }
  for(let i=-36;i<=36;i++){ const x=c[0]+i*dx; L.push(line([[x+r(-.002,.002),c[1]-.13],[x+r(-.002,.002),c[1]],[x+r(-.002,.002),c[1]+.13]],i%5?'s':'m')); }
  const ring=[]; for(let a=0;a<=360;a+=8){ const t=a*Math.PI/180; ring.push([c[0]+Math.cos(t)*.075,c[1]+Math.sin(t)*.047]); } L.push(line(ring,'h'));
  L.push(line([[c[0]-.3,c[1]-.09],[c[0]-.05,c[1]-.06],[c[0]+.3,c[1]-.11]],'h'));
  for(let i=-16;i<16;i++) for(let j=-22;j<22;j++){ const x0=c[0]+j*dx,y0=c[1]+i*dy,d=Math.hypot(j/22,i/16); if(d>1.1||r(0,1)<.15) continue; const n=d<.35?3:2;
   for(let a=0;a<n;a++) for(let b=0;b<n;b++){ if(r(0,1)<.22) continue; const w=dx/n,h=dy/n,x=x0+a*w+w*.12,y=y0+b*h+h*.12,ww=w*.76,hh=h*.76,ht=d<.22?r(18,75):d<.55?r(9,26):r(4,11);
    B.push({type:'Feature',properties:{h:ht},geometry:{type:'Polygon',coordinates:[[[x,y],[x+ww,y],[x+ww,y+hh],[x,y+hh],[x,y]]]}}); } }
  const river={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[[c[0]+.07,c[1]-.15],[c[0]+.04,c[1]-.05],[c[0]+.03,c[1]],[c[0]+.035,c[1]+.04],[c[0]+.05,c[1]+.09],[c[0]+.03,c[1]+.16]]}};
  return {version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',sources:{r:{type:'geojson',data:{type:'FeatureCollection',features:L}},b:{type:'geojson',data:{type:'FeatureCollection',features:B}},w:{type:'geojson',data:{type:'FeatureCollection',features:[river]}}},
   light:{anchor:'viewport',color:'#ffffff',intensity:.45,position:[1.15,200,35]},layers:[
   {id:'bg',type:'background',paint:{'background-color':'#26272b'}},
   {id:'w',type:'line',source:'w',paint:{'line-color':'#1b2633','line-width':['interpolate',['exponential',2],['zoom'],8,2,17,160]}},
   {id:'s',type:'line',source:'r',filter:['==',['get','k'],'s'],paint:{'line-color':'#36363b','line-width':['interpolate',['exponential',2],['zoom'],10,.4,17,22]}},
   {id:'m',type:'line',source:'r',filter:['==',['get','k'],'m'],paint:{'line-color':'#56565d','line-width':['interpolate',['exponential',2],['zoom'],10,.9,17,34]}},
   {id:'h',type:'line',source:'r',filter:['==',['get','k'],'h'],paint:{'line-color':'#6c6c74','line-width':['interpolate',['exponential',2],['zoom'],8,1.2,17,46]}},
   {id:'glow',type:'line',source:'r',filter:['in',['get','k'],['literal',['m','h']]],paint:{'line-color':'#ffb35c','line-blur':8,'line-width':['interpolate',['exponential',2],['zoom'],10,2,17,40],'line-opacity':0}},
   {id:'b',type:'fill-extrusion',source:'b',paint:{'fill-extrusion-color':['interpolate',['linear'],['get','h'],4,'#4a4a51',90,'#5d5d65'],'fill-extrusion-height':['get','h'],'fill-extrusion-opacity':1,'fill-extrusion-vertical-gradient':true}}]};
 }
 function useFallback(){ if(fallback||!map) return; fallback=true; G.online=false; palKey=''; map.setStyle(fakeStyle(center)); document.body.classList.add('offline-map'); }
 function add3d(){ if(fallback) return; const s=map.getStyle(); if(!s||!s.sources||!s.sources.openmaptiles||map.getLayer('b3d')) return; G.online=true;
  const label=s.layers.find(l=>l.type==='symbol')?.id;
  map.addLayer({id:'b3d',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:13.5,paint:{'fill-extrusion-color':'#4a4a51','fill-extrusion-height':['coalesce',['get','render_height'],10],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.96,'fill-extrusion-vertical-gradient':true}},label);
  // Straßenlaternen: warmer Schein auf größeren Straßen, nur nachts sichtbar
  map.addLayer({id:'glow',type:'line',source:'openmaptiles','source-layer':'transportation',filter:['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary']]],paint:{'line-color':'#ffb35c','line-blur':['interpolate',['linear'],['zoom'],12,3,17,14],'line-width':['interpolate',['exponential',1.6],['zoom'],10,1.5,17,26],'line-opacity':0}},'b3d');
  apply3d(); }

 /* ---------- Ebenen für Spielobjekte ---------- */
 const SRC=['cov','routes','cord','own','stn','veh','mis'];
 function addOverlays(){ if(!map.addSource||!map.getSource||map.getSource('mis')) return; srcKey={};
  for(const id of SRC) map.addSource(id,id==='own'?{type:'geojson',data:EMPTY,attribution:'3D-Gebäude © GeoBasis-DE / <a href="https://www.bkg.bund.de" target="_blank">BKG</a> CC BY 4.0'}:id==='mis'?{type:'geojson',data:EMPTY,cluster:true,clusterMaxZoom:12,clusterRadius:46}:{type:'geojson',data:EMPTY});
  const A={'icon-allow-overlap':true,'icon-ignore-placement':true}, one=['!',['has','point_count']];
  map.addLayer({id:'cov',type:'fill',source:'cov',paint:{'fill-color':['case',['get','ok'],'#22c55e','#ef4444'],'fill-opacity':['case',['get','ok'],.10,.32],'fill-outline-color':'rgba(0,0,0,0)'}});
  map.addLayer({id:'cord',type:'fill',source:'cord',paint:{'fill-color':'#ef4444','fill-opacity':.07}});
  map.addLayer({id:'cord-l',type:'line',source:'cord',paint:{'line-color':'#fca5a5','line-width':2,'line-dasharray':[2,1.4]}});
  map.addLayer({id:'routes',type:'line',source:'routes',minzoom:12,filter:['==',['get','s'],1],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':['interpolate',['linear'],['zoom'],12,1.5,16,4],'line-opacity':.7}});
  map.addLayer({id:'routes-n',type:'line',source:'routes',minzoom:14,filter:['==',['get','s'],0],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':2,'line-opacity':.4,'line-dasharray':[1.5,1.5]}});
  /* 3D-Welt: Häuser, Wachen, Fahrzeuge. Danach kommende Ebenen liegen immer obenauf. */
  if(GL3D.ok===false) try{ map.addLayer(GL3D.layers.world); }catch(e){}
  const gl=GL3D.ok, far=gl?{maxzoom:GL3D.MINZ+.15}:{}, farV=gl?{maxzoom:GL3D.VEHZ+.08}:{};
  if(gl) for(const id of ['b3d','b']) if(map.getLayer(id)&&map.setLayerZoomRange) map.setLayerZoomRange(id,13.4,GL3D.MINZ+.2);
  map.addLayer({id:'own3d',type:'fill-extrusion',source:'own',paint:{'fill-extrusion-color':['get','c'],'fill-extrusion-height':['get','h'],'fill-extrusion-base':0,'fill-extrusion-opacity':.95}});
  map.addLayer(Object.assign({id:'stn',type:'symbol',source:'stn',minzoom:11,layout:{'icon-image':['get','img'],'icon-size':['interpolate',['linear'],['zoom'],11,.42,14,.66],'icon-allow-overlap':false,'icon-padding':1,'symbol-sort-key':['get','pr']},paint:{'icon-opacity':['get','op']}},far));
  map.addLayer({id:'stn-l',type:'symbol',source:'stn',minzoom:GL3D.MINZ+.4,layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':12,'text-offset':[0,1.4],'text-anchor':'top','text-optional':true,'text-max-width':9},paint:{'text-color':'#ffffff','text-halo-color':'#09090b','text-halo-width':1.6}});
  map.addLayer(Object.assign({id:'veh-sig',type:'circle',source:'veh',minzoom:12,filter:['==',['get','sig'],1],paint:{'circle-radius':['interpolate',['linear'],['zoom'],12,5,16,13],'circle-color':'#3b82f6','circle-blur':.9,'circle-opacity':.8}},farV));
  map.addLayer(Object.assign({id:'veh',type:'symbol',source:'veh',minzoom:12,layout:Object.assign({'icon-image':['get','img'],'icon-rotate':['get','rot'],'icon-rotation-alignment':'map','icon-size':['interpolate',['linear'],['zoom'],12,.42,14,.62,17,1.2]},A),paint:{'icon-opacity':['get','op']}},farV));
  map.addLayer({id:'mis-ring',type:'circle',source:'mis',filter:['all',one,['==',['get','ring'],1]],paint:{'circle-radius':14,'circle-color':['get','c'],'circle-opacity':.35,'circle-translate':[0,-22],'circle-pitch-alignment':'viewport'}});
  map.addLayer({id:'mis',type:'symbol',source:'mis',filter:one,layout:Object.assign({'icon-image':['get','img'],'icon-anchor':'bottom','icon-size':['interpolate',['linear'],['zoom'],11,['*',.52,['get','sz']],14,['*',.74,['get','sz']],17,['*',.9,['get','sz']]]},A)});
  map.addLayer({id:'mcl',type:'circle',source:'mis',filter:['has','point_count'],paint:{'circle-color':'#d7192d','circle-stroke-color':'#ffffff','circle-stroke-width':2,'circle-radius':['step',['get','point_count'],14,5,17,12,21]}});
  map.addLayer({id:'mcl-n',type:'symbol',source:'mis',filter:['has','point_count'],layout:{'text-field':['to-string',['get','point_count']],'text-font':['Noto Sans Bold'],'text-size':13,'text-allow-overlap':true},paint:{'text-color':'#ffffff'}});
  if(gl) try{ map.addLayer(GL3D.layers.wx); }catch(e){}
  lastCov=''; classify(); palKey=''; bDirty=true; }
 let srcKey={}, bDirty=true, bAt=0; const put=(id,feats)=>{ const k=JSON.stringify(feats); if(srcKey[id]===k) return; srcKey[id]=k; map.getSource(id).setData({type:'FeatureCollection',features:feats}); };
 /* Hausgrundrisse aus den geladenen Kacheln an die 3D-Welt geben */
 function loadHouses(now){ if(!bDirty||now-bAt<800||!GL3D.ok||!GL3D.origin||!map.querySourceFeatures||map.getZoom()<GL3D.MINZ-.1) return; bAt=now; bDirty=false; try{ const f=fallback?map.querySourceFeatures('b'):map.querySourceFeatures('openmaptiles',{sourceLayer:'building'}); const w=fallback?map.querySourceFeatures('r'):map.querySourceFeatures('openmaptiles',{sourceLayer:'transportation',filter:['==',['geometry-type'],'LineString']}); GL3D.addRoads(w||[]); GL3D.addBuildings(f||[]); }catch(e){} }
 /* amtliche 3D-Gebäude rund um die Kartenmitte nachladen */
 let lodAt=0; function loadLod(now){ if(now-lodAt<1200||!GL3D.ok||!GL3D.origin||fallback) return; lodAt=now; const c=map.getCenter(); LOD2.update([c.lng,c.lat],map.getZoom()>=14.6&&!!(G.S?G.S.settings.buildings3d:GL3D.env.buildings)); }
 const isWater=ll=>{ try{ if(!map||fallback||!map.queryRenderedFeatures) return false; const p=map.project(ll); return map.queryRenderedFeatures(p).some(f=>f.sourceLayer==='water')&&!map.queryRenderedFeatures(p).some(f=>f.sourceLayer==='transportation'); }catch(e){ return false; } };
 /* Wasser im Umkreis von etwa 200 m? Für Bootswachen, damit Boote nicht über Land fahren */
 const nearWater=ll=>{ if(!map||fallback||!map.queryRenderedFeatures) return true; const kx=111320*Math.cos(ll[1]*Math.PI/180); for(const r of [0,60,130,200]) for(let i=0;i<(r?12:1);i++){ const a=i*.5236; if(isWater([ll[0]+Math.cos(a)*r/kx,ll[1]+Math.sin(a)*r/110570])) return true; } return false; };
 const HIT=['mis','mcl','veh','stn'];
 function pickAt(pt){ if(!map.queryRenderedFeatures||!map.getLayer) return null; const pad=18, layers=HIT.filter(l=>map.getLayer(l)); if(!layers.length) return null;
  const f=map.queryRenderedFeatures([[pt.x-pad,pt.y-pad-14],[pt.x+pad,pt.y+pad]],{layers})||[]; if(!f.length) return null;
  f.sort((a,b)=>HIT.indexOf(a.layer.id)-HIT.indexOf(b.layer.id)); return f[0]; }
 function onClick(e){ if(clickFn){ const f=clickFn; clickFn=null; document.body.classList.remove('placing'); f([e.lngLat.lng,e.lngLat.lat]); return; }
  let f=pickAt(e.point); if(!handlers) return; if(!f||f.layer.id!=='mis'){ const d=e.point&&GL3D.pick(e.point); if(d){ (d.k==='v'?handlers.vehicle:d.k==='h'?handlers.hospital:handlers.station)(d.id); return; } } if(!f){ handlers.empty&&handlers.empty(); return; } select(f.layer.id,f.properties||{},f.geometry); }
 function select(layer,p,geom){ if(layer==='mcl'){ const src=map.getSource('mis'); const go=z=>map.easeTo({center:geom.coordinates,zoom:z+.3}); const r=src.getClusterExpansionZoom(p.cluster_id); if(r&&r.then) r.then(go).catch(()=>{}); return; }
  if(layer==='mis') handlers.mission(p.id); else if(layer==='veh') handlers.vehicle(p.id); else if(layer==='stn') (p.kind==='h'?handlers.hospital:handlers.station)(p.id); }

 /* ---------- Blaulicht, Ringe und Kamera folgen ---------- */
 let animOn=false, lastAnim=0; function anim(t){ requestAnimationFrame(anim); if(!map||!map.getLayer||t-lastAnim<33) return; const dtA=Math.min(200,t-lastAnim); lastAnim=t;
  if(GL3D.ok){ GL3D.tick(t,dtA); loadHouses(t); loadLod(t); const w=REG.wxAs&&REG.wxAs[GL3D.env.wx]||GL3D.env.wx; if(GL3D.active()||GL3D.flash>0||w==='regen'||w==='schnee'||w==='sturm'||w==='gewitter') map.triggerRepaint&&map.triggerRepaint(); }
  try{ if(map.getLayer('veh-sig')){ const ph=Math.floor(t/220)%4; map.setPaintProperty('veh-sig','circle-opacity',ph===0||ph===2?.85:.12); }
   if(map.getLayer('mis-ring')){ const k=(t%1600)/1600; map.setPaintProperty('mis-ring','circle-radius',12+k*20); map.setPaintProperty('mis-ring','circle-opacity',.45*(1-k)); } }catch(e){}
  if(follow&&G.S){ const v=G.veh(follow); if(v&&!(v.fms===2&&!v.moving)) map.jumpTo({center:GL3D.vehLL(v.id)||v.ll}); else setFollow(null); } }

 function init(el){
  if(!window.maplibregl){ el.innerHTML='<p class="maperr">Kartenbibliothek konnte nicht geladen werden.</p>'; ready=true; readyFns.forEach(f=>f()); return; }
  map=new maplibregl.Map({container:el,style:'https://tiles.openfreemap.org/styles/dark',center,zoom:5.6,pitch:0,bearing:0,maxPitch:70,attributionControl:{compact:true},antialias:(window.devicePixelRatio||1)<2,pixelRatio:Math.min(window.devicePixelRatio||1,2.25)});
  map.on('error',()=>{ if(!ready) useFallback(); });
  map.on('webglcontextrestored',()=>{ GL3D.restore(map); bDirty=true; });
  map.on('style.load',()=>{ add3d(); addOverlays(); classify(); palKey=''; for(const id in IMG) addImg(id); palette(G.S?G.daylight().dark:0); if(!ready){ ready=true; readyFns.forEach(f=>f()); } if(handlers) sync(handlers); });
  GL3D.onSite=()=>{ if(handlers) sync(handlers); };
  map.on('sourcedata',e=>{ if(e.tile||e.sourceId==='b') bDirty=true; }); map.on('moveend',()=>{ bDirty=true; });
  map.on('styleimagemissing',e=>ensure(e.id));
  setTimeout(()=>{ if(!ready) useFallback(); },7000);
  const cc=map.getCanvasContainer(); amb=document.createElement('div'); amb.className='amb'; wxl=document.createElement('div'); wxl.className='wxl'; cc.appendChild(amb); cc.appendChild(wxl);
  map.on('click',onClick);
  map.on('mousemove',e=>{ if(!map.getCanvas) return; const f=!clickFn&&pickAt(e.point); map.getCanvas().style.cursor=clickFn?'crosshair':f?'pointer':''; });
  map.on('dragstart',()=>setFollow(null));
  map.on('rotate',()=>{ const c=document.getElementById('cmpN'); if(c&&map.getBearing) c.style.transform=`rotate(${-map.getBearing()}deg)`; });
  if(!animOn){ animOn=true; requestAnimationFrame(anim); }
 }
 function pickPoint(fn){ clickFn=fn; document.body.classList.add('placing'); }
 function cancelPick(){ clickFn=null; document.body.classList.remove('placing'); }
 function onReady(f){ ready?f():readyFns.push(f); }
 function flyTo(ll,z=14.8,o={}){ center=ll; if(!map) return; if(fallback&&o.rebuild) map.setStyle(fakeStyle(ll)); map.flyTo(Object.assign({center:ll,zoom:z,pitch:58,bearing:-18,duration:1600,essential:true},o)); }
 function ease(ll,o){ if(map) map.easeTo(Object.assign({center:ll,duration:900},o)); }
 function startOrbit(ll){ stopOrbit(); if(!map) return; center=ll||center; if(fallback) map.setStyle(fakeStyle(center)); map.jumpTo({center,zoom:16,pitch:62,bearing:0}); let b=0; orbit=setInterval(()=>{ b=(b+.08)%360; map.setBearing(b); },40); }
 function stopOrbit(){ if(orbit){ clearInterval(orbit); orbit=null; } }
 function setCenter(ll){ center=ll; if(fallback&&map) map.setStyle(fakeStyle(ll)); }
 function setFollow(vid){ follow=vid||null; document.body.classList.toggle('following',!!follow); if(follow&&map){ const v=G.veh(follow); if(v) map.easeTo({center:v.ll,zoom:Math.max(map.getZoom?map.getZoom():15,17),duration:700}); } }
 function north(){ if(map) map.easeTo({bearing:0,pitch:45,duration:600}); }
 function fitStations(){ if(!map||!G.S) return; const pts=G.S.stations.map(s=>s.ll); if(!pts.length) return; if(pts.length===1){ map.easeTo({center:pts[0],zoom:16,duration:900}); return; }
  const lo=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1]))], hi=[Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))]; if(map.fitBounds) map.fitBounds([lo,hi],{padding:{top:110,bottom:130,left:60,right:90},pitch:40,bearing:0,duration:900,maxZoom:15}); }

 /* ---------- Aufploppen neuer Einsätze ---------- */
 function pop(m){ const el=document.createElement('div'); el.className='fxw pop'; el.innerHTML=`<div class="pin c-${m.org}">${DROP}<span class="g">${ic(ORG_ICON[m.org],17)}</span></div>`;
  const mk=new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat(m.ll).addTo(map); setTimeout(()=>mk.remove(),800); }

 const bearing=(a,b)=>{ const y=(b[0]-a[0])*Math.cos(a[1]*Math.PI/180), x=b[1]-a[1]; return (Math.atan2(y,x)*180/Math.PI+360)%360; };
 function circle(ll,r){ const c=[], kx=111.32*Math.cos(ll[1]*Math.PI/180); for(let a=0;a<=64;a++){ const t=a/64*2*Math.PI; c.push([ll[0]+Math.cos(t)*r/1000/kx,ll[1]+Math.sin(t)*r/1000/110.57]); } return [c]; }
 function box(ll,wm,hm){ const kx=111.32*Math.cos(ll[1]*Math.PI/180), dx=wm/2000/kx, dy=hm/2000/110.57; return [[[ll[0]-dx,ll[1]-dy],[ll[0]+dx,ll[1]-dy],[ll[0]+dx,ll[1]+dy],[ll[0]-dx,ll[1]+dy],[ll[0]-dx,ll[1]-dy]]]; }
 const FOOT={bf:[46,32],ff:[30,22],rw:[26,18],pw:[34,24],bepo:[50,34],sek:[34,24],kh:[60,44],flfw:[50,36],lrs:[30,30],phs:[30,30],wsp:[30,20],sfw:[44,30],srd:[40,28],spol:[44,30],superfw:[60,44],superrd:[50,36],superpol:[60,44]};
 function setAmbient(dark,wx){ wx=REG.wxAs&&REG.wxAs[wx]||wx; const k=dark.toFixed(2)+wx; if(!amb||k===ambKey) return; ambKey=k; amb.style.opacity=(dark*.08).toFixed(3); wxl.className='wxl wx-'+wx; GL3D.env.dark=dark; GL3D.env.wx=wx; palette(dark); }

 const PROP=REG.prop||[[/Verkehrsunfall|Karambolage|Auffahr|eingeklemmt|Busunfall/,'vu'],[/Baum|Sturm/,'baum'],[/Zugentgleisung|Zugunf|Zugunglück/,'zug']];
 function sync(h){
  handlers=h; if(!map||!G.S||!map.getSource||!map.getSource('mis')) return; const S=G.S, F=S.settings.filter||{}, on=o=>F[o]!==false; if(!GL3D.origin) GL3D.setOrigin(S.city.ll);
  const W={stations:[],vehicles:[],places:[],fires:[],props:[]};
  // Wachen und Kliniken
  const stn=[], own=[];
  if(F.stn!==false) for(const s of S.stations){ const t=STATION_TYPES[s.type], org=t.org; if(!on(org)) continue; const img=`s|${org}|${ST_ICON[s.type]||'home'}|${s.lvl}|${t.max}|${t.sandbox?1:0}|${s.type==='kh'?'kh':''}`; ensure(img);
   stn.push({type:'Feature',properties:{id:s.id,kind:'s',img,op:1,name:s.name,pr:/^(sfw|srd|spol)$/.test(s.type)?5:t.sandbox?0:1},geometry:{type:'Point',coordinates:GL3D.ok&&GL3D.siteLL(s.id)||s.ll}}); W.stations.push({id:s.id,type:s.type,lvl:s.lvl,ll:s.ll});
   if(!GL3D.ok){ const f=FOOT[s.type]||[30,22]; own.push({type:'Feature',properties:{c:mix(OC[org],'#18181b',.35),h:8+4*s.lvl},geometry:{type:'Polygon',coordinates:box(s.ll,f[0]*(1+.15*(s.lvl-1)),f[1])}}); } }
  if(F.hosp!==false) for(const x of S.hospitals.filter(x=>!x.own)){ const img='s|rd|hosp|1|1|0|hosp'; ensure(img); stn.push({type:'Feature',properties:{id:x.id,kind:'h',img,op:.92,name:x.name,pr:3},geometry:{type:'Point',coordinates:GL3D.ok&&GL3D.siteLL(x.id)||x.ll}}); W.places.push({kind:'kh',type:'kh',lvl:2,id:x.id,ll:x.ll}); }
  if(S.poi) for(const p of S.poi.list) if(p[0]==='kirche'||p[0]==='tankstelle') W.places.push({kind:p[0],ll:[p[1],p[2]]});
  put('stn',stn); if(!GL3D.ok) put('own',S.settings.buildings3d?own:[]);
  // Einsätze: Erledigtes verschwindet sofort von der Karte
  const mis=[];
  if(F.mis!==false) for(const m of S.missions){ if(m.done||m.failed||!on(m.org)) continue; const wl=Math.min(2,m.wl||0), img=`p|${m.org}|${m.work?1:0}|${wl}`; ensure(img);
   const lv=Math.min(5,+(m.kw.match(/\d/)||[1])[0]||1), sz=(m.big?1.25:1)*(1+.06*(lv-2));
   mis.push({type:'Feature',properties:{id:m.id,img,sz:+sz.toFixed(2),ring:m.fresh||m.big?1:0,c:OC[m.org]||'#71717a'},geometry:{type:'Point',coordinates:m.ll}});
   const fire=REG.isFire?REG.isFire(m):m.org==='fw'&&(/^B/.test(m.kw)||/Brand|Feuer/.test(m.name)&&!/Rauchmelder|Fehlalarm/.test(m.name));
   if(fire){ const pr=m.work?Math.min(1,(S.clock-m.work)/(m.dur*G.MIN*((G.tactics(m)||{cur:{dur:1}}).cur.dur))):0; W.fires.push({id:m.id,ll:m.ll,lv,power:1-pr*.88}); }
   const pp=PROP.find(([re])=>re.test(m.name)); if(pp) W.props.push({kind:pp[1],ll:m.ll,mid:m.id}); else if(REG.law.includes(m.org)&&m.arrived) W.props.push({kind:'pol',ll:m.ll,mid:m.id}); if(m.big) W.props.push({kind:'zelt',ll:m.ll,mid:m.id});
   if(!seen.has(m.id)){ seen.add(m.id); if(S.clock-m.t0<3*G.MIN&&window.maplibregl) pop(m); } }
  put('mis',mis);
  // Fahrzeuge: unterwegs, an der Einsatzstelle (stehen dort im Ring) und geparkt vor der Wache
  const veh=[], blue=S.settings.blue!==false, nth={}, conv=new Set();
  if(F.veh!==false) for(const v of S.vehicles){ const vt=G.VT[v.type], org=vt.org; if(!on(org)) continue; const home=(v.fms===2||v.fms===6)&&!v.moving; if(home){ if(v.fms===2) W.vehicles.push({id:v.id,type:v.type,home:v.post||v.st,ll:v.ll}); continue; }
   const p=G.restPath(v); if(p&&p.length>1){ let k=1; while(k<p.length-1&&G.km(p[0],p[k])<.006) k++; if(G.km(p[0],p[k])>.003) bear[v.id]=bearing(p[0],p[k]); }
   const m=v.mission&&G.mission(v.mission), at=v.fms===4||(v.fms===5&&!v.moving)?(nth[v.mission]=(nth[v.mission]??-1)+1):null, sig=blue&&G.sig(v);
   W.vehicles.push({id:v.id,type:v.type,ref:v,ll:v.ll,rot:bear[v.id]||0,moving:!!v.moving,sig:sig||(blue&&at!=null&&at<3),scene:at,mid:v.mission,work:!!(m&&m.work),grp:(v.mission||'')+'|'+(v.st||v.nb||'')});
   if(at!=null) continue; /* Kolonne: weit draußen reicht ein Symbol für alle an derselben Stelle */ const ck=org+Math.round(v.ll[0]*9000)+','+Math.round(v.ll[1]*14000); if(conv.has(ck)) continue; conv.add(ck); const sh=shapeOf(v.type), img=`v|${sh}|${org}`; ensure(img); veh.push({type:'Feature',properties:{id:v.id,img,rot:Math.round(bear[v.id]||0),sig:sig?1:0,op:v.ext?.75:1},geometry:{type:'Point',coordinates:v.ll}}); }
  map.getSource('veh').setData({type:'FeatureCollection',features:veh});
  put('cord',F.mis===false?[]:G.cordons().map(c=>({type:'Feature',properties:{id:c.id},geometry:{type:'Polygon',coordinates:circle(c.ll,c.r)}})));
  GL3D.env.buildings=!!S.settings.buildings3d; GL3D.env.fx=F.fx!==false; GL3D.env.blue=blue; GL3D.setScene(W); api.world=W;
  syncOverlays();
 }
 function syncOverlays(){ if(!map||!map.getSource||!G.S) return; const cs=map.getSource('cov'), rs=map.getSource('routes'); if(!cs||!rs) return; const S=G.S, F=S.settings.filter||{};
  const now=performance.now(); if(now-lastRoute>400){ lastRoute=now; const feats=[]; if(F.route!==false&&F.veh!==false) for(const v of S.vehicles){ const org=G.VT[v.type].org; if(F[org]===false||v.patrol&&v.fms===1) continue; const p=G.restPath(v); if(!p||p.length<2) continue; feats.push({type:'Feature',properties:{c:OC[org],s:G.sig(v)?1:0},geometry:{type:'LineString',coordinates:p}}); } rs.setData({type:'FeatureCollection',features:feats}); }
  const cv=coverOrg&&G.coverage(coverOrg), key=cv?coverOrg+cv.cells.map(c=>c.eta<=cv.limit?1:0).join(''):'';
  if(key!==lastCov){ lastCov=key; cs.setData(cv?{type:'FeatureCollection',features:cv.cells.map(c=>({type:'Feature',properties:{ok:c.eta<=cv.limit},geometry:{type:'Polygon',coordinates:[[[c.x,c.y],[c.x+c.dx,c.y],[c.x+c.dx,c.y+c.dy],[c.x,c.y+c.dy],[c.x,c.y]]]}}))}:EMPTY); } }
 function setCover(org){ if(org!==coverOrg){ coverOrg=org; lastCov='x'; syncOverlays(); } }
 function apply3d(){ if(!map||!map.getLayer) return; const on=!G.S||G.S.settings.buildings3d; for(const id of ['b3d','b','own3d']) if(map.getLayer(id)) map.setLayoutProperty(id,'visibility',on?'visible':'none'); palKey=''; if(G.S){ GL3D.env.buildings=!!G.S.settings.buildings3d; palette(G.daylight().dark); } }
 function clear(){ srcKey={}; if(G.S) GL3D.setOrigin(G.S.city.ll); bDirty=true; seen=new Set(); ambKey=''; bear={}; setFollow(null); if(map&&map.getSource) for(const id of SRC){ const s=map.getSource(id); if(s) s.setData(EMPTY); } }
 const api={isWater,nearWater,init,onReady,setAmbient,setCover,setFollow,north,fitStations,flyTo,ease,startOrbit,stopOrbit,setCenter,sync,clear,pickPoint,cancelPick,apply3d,shapeOf,draw,select,
  get following(){return follow},get map(){return map},get fallback(){return fallback}};
 return api;
})();
