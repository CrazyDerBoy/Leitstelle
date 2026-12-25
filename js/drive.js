/* Leitstelle – Fahrverhalten auf der Karte. Alles in Metern (x = Ost, y = Nord).
   Fahrzeuge folgen exakt der Route auf der rechten Spur, Kolonnen fahren hintereinander auf derselben Strecke,
   an der Einsatzstelle wird in Reihe am rechten Fahrbahnrand geparkt. */
const DRIVE = (() => {
 const st=new Map(), reg=new Map(); let ord=0; const GAP=3.2;
 const clear=()=>{ st.clear(); reg.clear(); };
 function line(P){ const p=[P[0]]; for(let i=1;i<P.length;i++) if(Math.hypot(P[i][0]-p[p.length-1][0],P[i][1]-p[p.length-1][1])>.4) p.push(P[i]); const s=[0]; for(let i=1;i<p.length;i++) s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])); return {p,s,len:s[s.length-1]}; }
 function at(L,d){ const {p,s}=L; if(p.length<2) return [p[0][0],p[0][1]]; let a=0,b=s.length-1; if(d<=0) b=1; else if(d>=L.len) a=b-1; else { while(b-a>1){ const m=(a+b)>>1; if(s[m]<=d) a=m; else b=m; } } b=a+1; const t=(d-s[a])/((s[b]-s[a])||1); return [p[a][0]+(p[b][0]-p[a][0])*t,p[a][1]+(p[b][1]-p[a][1])*t]; }
 /* Lage eines Fahrzeugs der Länge l: Vorder- und Hinterachse liegen auf der Strecke, daraus ergibt sich die Richtung */
 function pose(L,d,l,off){ const h=l*.34, a=at(L,d+h), b=at(L,d-h); let dx=a[0]-b[0],dy=a[1]-b[1]; const n=Math.hypot(dx,dy)||1; dx/=n; dy/=n; return {x:(a[0]+b[0])/2+dy*off,y:(a[1]+b[1])/2-dx*off,rot:(Math.atan2(dx,dy)*180/Math.PI+360)%360}; }
 function nearS(L,x,y,max=1e9){ let best=null; for(let i=1;i<L.p.length&&L.s[i-1]<=max;i++){ const [ax,ay]=L.p[i-1],[bx,by]=L.p[i],vx=bx-ax,vy=by-ay,q=vx*vx+vy*vy||1,t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/q)),d=Math.hypot(ax+vx*t-x,ay+vy*t-y); if(!best||d<best.d) best={d,s:L.s[i-1]+Math.sqrt(q)*t}; } return best; }
 const tail=(L,n)=>{ const a=Math.max(0,L.len-n), P=[at(L,a)]; for(let i=0;i<L.p.length;i++) if(L.s[i]>a) P.push(L.p[i]); return line(P); };

 /* ---------- Stellplätze am Einsatzort: je Anfahrtsrichtung eine Reihe ---------- */
 function leave(id){ for(const [k,r] of reg){ for(const l of r) l.q=l.q.filter(x=>x!==id); } }
 function slot(mid,v,T,len,sc){ let r=reg.get(mid); if(!r) reg.set(mid,r=[]); let l=r.find(l=>l.q.includes(v.id)); if(!l){ const p=at(T,T.len-Math.min(28,T.len*.6)); l=r.find(l=>{ const n=nearS(l.T,p[0],p[1]), e=T.p[T.p.length-1], m=l.T.p[l.T.p.length-1]; return n&&n.d<11&&Math.hypot(e[0]-m[0],e[1]-m[1])<30; }); if(!l){ l={T,q:[],first:r.length===0}; r.push(l); } if(T.len>l.T.len+5&&l.q.length===0) l.T=T; l.q.push(v.id); l.L=l.L||{}; }
  l.L[v.id]=len; let d=l.T.len-(l.first?8:11)*sc; for(const id of l.q){ const n=(l.L[id]||7)*sc; if(id===v.id){ d-=n/2; break; } d-=n+GAP*sc; } return {l,d}; }

 /* list: [{id,ref,rot,air,len,scene,mid,moving,path,f,tail,from}] – Koordinaten schon in Metern */
 function step(list,sc,dt,free){ const out=new Map(), groups=new Map(), live=new Set(list.map(v=>v.id));
  for(const id of st.keys()) if(!live.has(id)){ st.delete(id); leave(id); }
  for(const [k,r] of reg) if(!r.some(l=>l.q.length)) reg.delete(k);
  for(const v of list){ const v0=v; let q=st.get(v.id); if(!q) st.set(v.id,q={o:++ord,x:null,arm:0,yaw:0,z:0}); const s=v.air?sc*.9:sc, len=v.len;
   if(v.moving&&v.path&&v.path.length>1){ if(q.ref!==v.key){ const L0=line(v.path); q.ref=v.key; q.o=++ord; q.L=L0; q.on=false; q.gk=[...L0.p[0],...L0.p[L0.p.length-1]].map(n=>Math.round(n/18)).join();
      if(q.park&&!v.air){ /* Abfahrt vom Stellplatz: erst losrollen, wenn die Route dort vorbeikommt, sonst die Reihe entlang bis zur Route */ const n=nearS(L0,q.park.x,q.park.y,320); if(n&&n.d<14) q.L=n.s>1?line([at(L0,n.s),...L0.p.filter((_,i)=>L0.s[i]>n.s)]):L0; else if(q.park.T){ const m=nearS(q.park.T,q.park.x,q.park.y); q.L=line([...tailFrom(q.park.T,m.s),...L0.p]); } }
      q.park=null; leave(v.id); q.b=Math.round((v.t0||0)/60000); q.r0=q.L.len; }
    q.d=v.f*q.L.len; const key=v.air?'air'+v.id:q.gk; let g=groups.get(key); if(!g) groups.set(key,g=[]); g.push({v,q,s,len}); }
   else if(v.scene){ const T=v.tail&&v.tail.length>1?line(v.tail):q.L&&q.L.len>8?tail(q.L,260):null; let tx,ty,rot=v.rot||0;
    if(v.air){ if(!q.land||q.landM!==v.mid){ q.land=landing(v.x,v.y,free); q.landM=v.mid; } tx=q.land[0]; ty=q.land[1]; }
    else if(T){ const {l,d}=slot(v.mid,v,T,len,s); const p=pose(l.T,Math.max(len*.4,d),len*s,2.7*Math.min(1.5,s)); tx=p.x; ty=p.y; rot=p.rot; q.park={x:tx,y:ty,T:l.T}; if(d<len*.4){ const k=(len*.4-d), a=p.rot*Math.PI/180; tx-=Math.sin(a)*k; ty-=Math.cos(a)*k; q.park.x=tx; q.park.y=ty; }
      /* das letzte Stück auf der Straße entlangrollen, nicht quer über Eck */
      const n=q.x!=null&&nearS(l.T,q.x,q.y); if(n&&n.d<9*s&&Math.abs(n.s-d)>1.2){ const goal=Math.max(len*.4,d), v=Math.sign(goal-n.s)*Math.min(Math.abs(goal-n.s),Math.max(.012*dt*s,Math.abs(goal-n.s)*(1-Math.exp(-dt/500)))), z=pose(l.T,n.s+v,len*s,2.4*Math.min(1.5,s)); q.x=z.x; q.y=z.y; q.hide=false; turn(q,z.rot,dt,160); q.z=0; q.ref=null; out.set(v0.id,q); continue; } }
    else { const r=reg.get(v.mid)||reg.set(v.mid,[{T:line([[v.x,v.y-120],[v.x,v.y]]),q:[],first:true}]).get(v.mid); const {l,d}=slot(v.mid,v,r[0].T,len,s); const p=pose(l.T,d,len*s,2.7); tx=p.x; ty=p.y; rot=p.rot; q.park={x:tx,y:ty,T:l.T}; }
    q.ref=null; glide(q,tx,ty,rot,0,dt,s); }
   else { q.ref=null; const T=v.from; glide(q,T?T[0]:v.x,T?T[1]:v.y,T?T[2]:(v.rot||0),0,dt,s); }
   out.set(v.id,q); }
  for(const g of groups.values()){ g.sort((a,b)=>a.q.b-b.q.b||a.q.r0-b.q.r0||a.q.o-b.q.o); let prev=null; for(const {v,q,s,len} of g){ /* verglichen wird der Weg bis zum gemeinsamen Ziel */ let r=q.L.len-q.d; if(prev!=null) r=Math.max(r,prev+len*s/2); prev=r+len*s/2+(GAP+1.5)*s; const d=q.L.len-r; q.hide=d<-2; const p=pose(q.L,Math.max(0,d),len*s,v.air?0:1.75*Math.min(1.5,s)); if(q.x==null||Math.hypot(q.x-p.x,q.y-p.y)>160){ q.x=p.x; q.y=p.y; q.rot=p.rot; } const near=Math.hypot(q.x-p.x,q.y-p.y); if((q.on||near<5*s)&&!v.air){ q.on=true; q.x=p.x; q.y=p.y; } else { const k=1-Math.exp(-dt/170); q.x+=(p.x-q.x)*k; q.y+=(p.y-q.y)*k; } turn(q,p.rot,dt,110); q.z+=((v.air?Math.min(60,Math.min(d,q.L.len-d)*.35):0)-q.z)*(1-Math.exp(-dt/700)); } }
  return out; }
 const tailFrom=(L,s)=>[at(L,s),...L.p.filter((_,i)=>L.s[i]>s)];
 function turn(q,rot,dt,ms){ if(q.rot==null){ q.rot=rot; return; } const dr=((rot-q.rot+540)%360)-180; q.rot+=dr*(1-Math.exp(-dt/ms)); }
 function glide(q,x,y,rot,z,dt,s){ q.hide=false; if(q.x==null||Math.hypot(q.x-x,q.y-y)>400){ q.x=x; q.y=y; q.rot=rot; q.z=z; return; } const D=Math.hypot(x-q.x,y-q.y); if(D>.05){ const v=Math.min(D,Math.max(D*(1-Math.exp(-dt/420)),Math.min(D,.004*dt*s))); q.x+=(x-q.x)/D*v; q.y+=(y-q.y)/D*v; } turn(q,rot,dt,260); q.z+=(z-q.z)*(1-Math.exp(-dt/900)); }
 function landing(x,y,free){ for(const r of [30,42,55,70]) for(let i=0;i<10;i++){ const a=i/10*6.283+.4, p=[x+Math.cos(a)*r,y+Math.sin(a)*r]; if(!free||free(p[0],p[1],11)) return p; } return [x+34,y+20]; }
 /* Straßenpunkt der Einsatzstelle (für Unfallwagen, Bäume, Absperrkegel) */
 const road=mid=>{ const r=reg.get(mid); if(!r||!r[0]) return null; const T=r[0].T; return pose(T,T.len,6,0); };
 return {step,clear,road,_:{line,at,pose,nearS,slot,reg,st}};
})();
