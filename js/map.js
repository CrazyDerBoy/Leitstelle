/* Leitstelle – Karte: MapLibre mit OpenFreeMap (echt) oder generierter Stadt (offline-Vorschau) */
const M = (() => {
 let map=null, fallback=false, markers={}, center=[10.45,51.16], orbit=null, ready=false, readyFns=[];
 const P = UI_ICONS;
 const ic=(n,s=18)=>`<svg class="i" viewBox="0 0 24 24" style="width:${s}px;height:${s}px">${P[n]}</svg>`;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const DROP='<svg class="drop" viewBox="0 0 38 48"><path d="M19 47C19 47 2 30 2 18a17 17 0 0 1 34 0c0 12-17 29-17 29z"/></svg>';
 const ORG_ICON={fw:'flame',rd:'cross',pol:'shield'};
 const ST_ICON={ff:'home',bf:'home',flfw:'plane',rw:'cross',lrs:'heli',pw:'shield',bepo:'users',sek:'target',phs:'heli',wsp:'anchor',kh:'hosp',sfw:'school',srd:'school',spol:'school',superfw:'star',superrd:'star',superpol:'star'};
 let amb=null, wxl=null, ambKey='', seen=new Set();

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
  return {version:8,sources:{r:{type:'geojson',data:{type:'FeatureCollection',features:L}},b:{type:'geojson',data:{type:'FeatureCollection',features:B}},w:{type:'geojson',data:{type:'FeatureCollection',features:[river]}}},
   light:{anchor:'viewport',color:'#ffffff',intensity:.45,position:[1.15,200,35]},layers:[
   {id:'bg',type:'background',paint:{'background-color':'#232326'}},
   {id:'w',type:'line',source:'w',paint:{'line-color':'#1a2533','line-width':['interpolate',['exponential',2],['zoom'],8,2,17,160]}},
   {id:'s',type:'line',source:'r',filter:['==',['get','k'],'s'],paint:{'line-color':'#2f2f33','line-width':['interpolate',['exponential',2],['zoom'],10,.4,17,22]}},
   {id:'m',type:'line',source:'r',filter:['==',['get','k'],'m'],paint:{'line-color':'#3d3d42','line-width':['interpolate',['exponential',2],['zoom'],10,.9,17,34]}},
   {id:'h',type:'line',source:'r',filter:['==',['get','k'],'h'],paint:{'line-color':'#4b4b52','line-width':['interpolate',['exponential',2],['zoom'],8,1.2,17,46]}},
   {id:'route',type:'line',source:'r',filter:['==',['get','k'],'none'],paint:{'line-color':'#fff'}},
   {id:'b',type:'fill-extrusion',source:'b',paint:{'fill-extrusion-color':['interpolate',['linear'],['get','h'],4,'#3a3a3f',40,'#55555b',90,'#6b6b72'],'fill-extrusion-height':['get','h'],'fill-extrusion-opacity':1}}]};
 }
 function useFallback(){ if(fallback||!map) return; fallback=true; G.online=false; map.setStyle(fakeStyle(center)); document.body.classList.add('offline-map'); }
 function add3d(){ if(fallback) return; const s=map.getStyle(); if(!s||!s.sources.openmaptiles||map.getLayer('b3d')) return; G.online=true;
  const label=s.layers.find(l=>l.type==='symbol')?.id;
  map.addLayer({id:'b3d',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:13.5,paint:{'fill-extrusion-color':'#48484e','fill-extrusion-height':['coalesce',['get','render_height'],10],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.95}},label);
  apply3d(); }
 /* Routenlinien und Abdeckungsraster als GeoJSON-Ebenen */
 const EMPTY={type:'FeatureCollection',features:[]}; let coverOrg=null, lastCov='', lastRoute=0;
 function addOverlays(){ if(!map.addSource||!map.getSource||map.getSource('cov')) return;
  map.addSource('cov',{type:'geojson',data:EMPTY}); map.addSource('routes',{type:'geojson',data:EMPTY});
  map.addLayer({id:'cov',type:'fill',source:'cov',paint:{'fill-color':['case',['get','ok'],'#22c55e','#ef4444'],'fill-opacity':['case',['get','ok'],.10,.32],'fill-outline-color':'rgba(0,0,0,0)'}});
  map.addLayer({id:'routes',type:'line',source:'routes',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':3,'line-opacity':.85,'line-dasharray':[1,0]},filter:['==',['get','s'],1]});
  map.addLayer({id:'routes-n',type:'line',source:'routes',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':2.5,'line-opacity':.6,'line-dasharray':[1.5,1.5]},filter:['==',['get','s'],0]}); lastCov=''; }
 const OC={fw:'#ef4444',rd:'#f97316',pol:'#3b82f6'};
 function syncOverlays(){ if(!map||!map.getSource||!G.S) return; const cs=map.getSource('cov'), rs=map.getSource('routes'); if(!cs||!rs) return; const S=G.S, F=S.settings.filter||{};
  const now=performance.now(); if(now-lastRoute>400){ lastRoute=now; const feats=[]; if(F.route!==false&&F.veh!==false) for(const v of S.vehicles){ const org=G.VT[v.type].org; if(F[org]===false) continue; const p=G.restPath(v); if(!p||p.length<2) continue; feats.push({type:'Feature',properties:{c:OC[org],s:G.sig(v)?1:0},geometry:{type:'LineString',coordinates:p}}); } rs.setData({type:'FeatureCollection',features:feats}); }
  const cv=coverOrg&&G.coverage(coverOrg), key=cv?coverOrg+cv.cells.map(c=>c.eta<=cv.limit?1:0).join(''):'';
  if(key!==lastCov){ lastCov=key; cs.setData(cv?{type:'FeatureCollection',features:cv.cells.map(c=>({type:'Feature',properties:{ok:c.eta<=cv.limit},geometry:{type:'Polygon',coordinates:[[[c.x,c.y],[c.x+c.dx,c.y],[c.x+c.dx,c.y+c.dy],[c.x,c.y+c.dy],[c.x,c.y]]]}}))}:EMPTY); } }
 function setCover(org){ if(org!==coverOrg){ coverOrg=org; lastCov='x'; syncOverlays(); } }
 function apply3d(){ if(!map||!map.getLayer) return; const on=!G.S||G.S.settings.buildings3d; for(const id of ['b3d','b']) if(map.getLayer(id)) map.setLayoutProperty(id,'visibility',on?'visible':'none'); }
 function init(el){
  if(!window.maplibregl){ el.innerHTML='<p class="maperr">Kartenbibliothek konnte nicht geladen werden.</p>'; ready=true; readyFns.forEach(f=>f()); return; }
  map=new maplibregl.Map({container:el,style:'https://tiles.openfreemap.org/styles/dark',center,zoom:5.6,pitch:0,bearing:0,maxPitch:70,attributionControl:{compact:true}});
  map.on('error',()=>{ if(!map.isStyleLoaded()) useFallback(); });
  map.on('style.load',()=>{ add3d(); addOverlays(); if(!ready){ ready=true; readyFns.forEach(f=>f()); } });
  setTimeout(()=>{ if(!map.isStyleLoaded()) useFallback(); },4500);
  const cc=map.getCanvasContainer(); amb=document.createElement('div'); amb.className='amb'; wxl=document.createElement('div'); wxl.className='wxl'; cc.appendChild(amb); cc.appendChild(wxl);
  map.on('click',e=>{ if(clickFn){ const f=clickFn; clickFn=null; document.body.classList.remove('placing'); f([e.lngLat.lng,e.lngLat.lat]); } });
 }
 let clickFn=null;
 function pickPoint(fn){ clickFn=fn; document.body.classList.add('placing'); }
 function cancelPick(){ clickFn=null; document.body.classList.remove('placing'); }
 function onReady(f){ ready?f():readyFns.push(f); }
 function flyTo(ll,z=14.8,o={}){ center=ll; if(!map) return; if(fallback&&o.rebuild) map.setStyle(fakeStyle(ll)); map.flyTo(Object.assign({center:ll,zoom:z,pitch:58,bearing:-18,duration:1600,essential:true},o)); }
 function ease(ll,o){ if(map) map.easeTo(Object.assign({center:ll,duration:900},o)); }
 function startOrbit(ll){ stopOrbit(); if(!map) return; center=ll||center; if(fallback) map.setStyle(fakeStyle(center)); map.jumpTo({center,zoom:15,pitch:62,bearing:0}); let b=0; orbit=setInterval(()=>{ b=(b+.08)%360; map.setBearing(b); },40); }
 function stopOrbit(){ if(orbit){ clearInterval(orbit); orbit=null; } }
 function setCenter(ll){ center=ll; if(fallback&&map) map.setStyle(fakeStyle(ll)); }

 /* ---------- Marker ---------- */
 function mk(id,ll,html,fn,anchor='center'){ if(!map) return; let m=markers[id]; if(m){ m.setLngLat(ll); if(m._html!==html){ m.getElement().innerHTML=html; m._html=html; } return m; }
  const el=document.createElement('div'); el.className='mkw'; el.innerHTML=html; if(fn) el.addEventListener('click',e=>{ e.stopPropagation(); fn(); }); m=new maplibregl.Marker({element:el,anchor}).setLngLat(ll).addTo(map); m._html=html; markers[id]=m; return m; }
 function rm(id){ if(markers[id]){ markers[id].remove(); delete markers[id]; } }
 function setAmbient(dark,wx){ const k=dark.toFixed(2)+wx; if(!amb||k===ambKey) return; ambKey=k; amb.style.opacity=(dark*.62).toFixed(3); wxl.className='wxl wx-'+wx; }
 function sync(h){
  if(!map||!G.S) return; const S=G.S, keep=new Set(), F=S.settings.filter||{}, on=o=>F[o]!==false;
  if(F.stn!==false) for(const s of S.stations){ const t=STATION_TYPES[s.type], org=t.org; if(!on(org)) continue; const id='s'+s.id; keep.add(id);
   const badge=t.max>1?`<span class="lvb${s.lvl>=t.max?' max':''}">${s.lvl}</span>`:'';
   mk(id,s.ll,`<div class="stn c-${org}${s.type==='kh'?' hosp':''}${t.sandbox?' sup':''}" title="${esc(s.name)} · Stufe ${s.lvl}/${t.max}">${ic(ST_ICON[s.type]||'home',16)}${badge}</div>`,()=>h.station(s.id)); }
  if(F.hosp!==false) for(const x of S.hospitals.filter(x=>!x.own)){ const id='h'+x.id; keep.add(id); mk(id,x.ll,`<div class="stn hosp pub" title="${esc(x.name)}">${ic('hosp',16)}</div>`,()=>h.hospital(x.id)); }
  if(F.mis!==false) for(const m of S.missions){ if(F.open&&m.done) continue; if(m.explored&&!on(m.org)) continue; const id='m'+m.id; keep.add(id); const cls=(m.explored?'c-'+m.org:'unk')+(m.fresh?' new':'')+(m.done?' done':'')+(m.work?' work':'')+(m.big?' big':'')+(m.wl&&!m.done?' worse':'')+(m.failed?' failed':'');
   const fire=!m.done&&m.org==='fw'&&(/^B/.test(m.kw)||/Brand|Feuer/.test(m.name)), lv=Math.min(5,+(m.kw.match(/\d/)||[1])[0]||1), fxOn=F.fx!==false;
   const el=mk(id,m.ll,`<div class="pin ${cls} lv${lv}" title="${esc(m.explored?m.name:'Unklare Lage')}">${DROP}<span class="g">${ic(m.explored?ORG_ICON[m.org]:'warn',17)}</span>${m.wl&&!m.done?`<span class="wl">${'!'.repeat(m.wl)}</span>`:''}${fire&&fxOn?`<span class="smk s${lv}"><i></i><i></i><i></i><i></i></span><span class="flm s${lv}"></span>`:''}</div>`,()=>h.mission(m.id),'bottom');
   if(el&&fire){ const pr=m.work?Math.min(1,(S.clock-m.work)/(m.dur*G.MIN*((G.tactics(m)||{cur:{dur:1}}).cur.dur))):0; el.getElement().style.setProperty('--sm',(1-pr*.85).toFixed(2)); }
   if(el&&!seen.has(m.id)){ seen.add(m.id); if(!m.done&&G.S.clock-m.t0<3*G.MIN){ const w=el.getElement(); w.classList.add('pop'); setTimeout(()=>w.classList.remove('pop'),900); } } }
  const blue=S.settings.blue!==false;
  if(F.veh!==false) for(const v of S.vehicles){ if(v.fms===2||v.fms===6) continue; const org=G.VT[v.type].org; if(!on(org)) continue; const id='v'+v.id; keep.add(id);
   mk(id,v.ll,`<div class="unit c-${org} f${v.fms}b${blue&&G.sig(v)?' sig':''}${v.ext?' nb':''}" title="${esc(v.call)}">${esc(v.name.length>12?v.type:v.name)}</div>`,()=>h.vehicle(v.id)); }
  for(const id of Object.keys(markers)) if(!keep.has(id)) rm(id);
  syncOverlays();
 }
 function clear(){ for(const id of Object.keys(markers)) rm(id); seen=new Set(); ambKey=''; }
 return {init,onReady,setAmbient,setCover,flyTo,ease,startOrbit,stopOrbit,setCenter,sync,clear,pickPoint,cancelPick,apply3d,get map(){return map},get fallback(){return fallback}};
})();
