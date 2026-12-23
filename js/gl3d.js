/* Leitstelle – 3D-Welt: eigene WebGL2-Ebene in MapLibre. Zeichnet Häuser, Wachen, Fahrzeuge, Einsatzstellen,
   Feuer und Rauch mit Tiefenpuffer in der Karte, darüber Regen, Schnee und Blitze als echte Partikel im Raum. */
const GL3D = (() => {
 const MINZ=14.2, FULLZ=14.75;                       // ab hier werden die Modelle sichtbar bzw. sind voll ausgewachsen
 const CELL=260, KEEP=5200;
 let map=null, gl=null, ok=false, prog={}, U={}, tex=null, emptyVao=null, O=null, unit=1, lat0=51;
 const env={dark:0,wx:'klar',buildings:true,blue:true,fx:true,quality:1,reduced:typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches};
 let scene={stations:[],vehicles:[],places:[],fires:[],props:[]}, cells=new Map(), keys=new Set(), meshes=new Map(), vstate=new Map(), drawn=[], stKey='';
 let t0=performance.now(), lastT=0, frameAvg=33, flash=0, bolt=null, nextBolt=0, onThunder=null, errs=0; const stats={tris:0,calls:0,buildings:0,frames:0};
 const rad=Math.PI/180, CIRC=2*Math.PI*6371008.8;
 const mercX=l=>l/360+.5, mercY=l=>.5-Math.log(Math.tan(Math.PI/4+l*rad/2))/(2*Math.PI);
 const loc=ll=>[(mercX(ll[0])-O[0])/unit,(O[1]-mercY(ll[1]))/unit];
 function setOrigin(ll){ O=[mercX(ll[0]),mercY(ll[1])]; lat0=ll[1]; unit=1/(CIRC*Math.cos(ll[1]*rad)); clearBuildings(); vstate.clear(); stKey=''; scene={stations:[],vehicles:[],places:[],fires:[],props:[]}; }
 const mul=(a,b)=>{ const o=new Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++) o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; };

 /* ---------- Shader ---------- */
 const VS=`#version 300 es
 precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 c; layout(location=3) in vec2 uv;
 uniform mat4 M,W; uniform float shadow; uniform vec3 sun; out vec3 N; out vec4 C; out vec2 T; flat out float S; out vec3 Q;
 void main(){ vec4 q=W*vec4(p,1.); N=mat3(W)*n.xyz; C=c; T=uv; S=n.w; if(shadow>.5){ q.xy-=sun.xy/sun.z*max(q.z,0.); q.z=.05; } Q=q.xyz; gl_Position=M*q; }`;
 const FS=`#version 300 es
 precision highp float; in vec3 N; in vec4 C; in vec2 T; flat in float S; in vec3 Q; out vec4 o;
 uniform float shadow,night,time,fogR,lit,blue,wet,flash,own; uniform vec3 sun,fogC,sky,eye; uniform sampler2D txt; uniform float alpha;
 float h2(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); }
 void main(){ if(shadow>.5){ o=vec4(0.,0.,0.,alpha); return; }
  int m=int(C.a*255.+.5); vec3 n=normalize(N), b=C.rgb, vd=normalize(eye-Q); if(dot(n,vd)<0.) n=-n; float d=max(dot(n,sun),0.), hemi=.5+.5*n.z;
  vec3 day=vec3(.40,.42,.47)*(.55+.55*hemi)+vec3(1.,.95,.86)*d*.72*(1.-.55*wet); vec3 ng=vec3(.20,.24,.37)*(.5+.6*hemi)+vec3(.95,.62,.32)*.20*exp(-Q.z/7.)*(1.-.4*n.z)+own*(vec3(.44,.42,.40)+vec3(.30,.27,.22)*max(dot(n,normalize(vec3(-.3,-.8,.55))),0.));
  vec3 L=mix(day,ng,night)+flash*vec3(.7,.75,.9); vec3 e=vec3(0.); float spec=0.;
  if(m==5||m==13){ vec2 fw=fwidth(T)+1e-4, f=fract(T), id=floor(T); float lod=smoothstep(.22,.62,max(fw.x,fw.y)); vec2 a=m==13?vec2(.06,.05):vec2(.24,.30), z=m==13?vec2(.94,.95):vec2(.76,.82);
   float wx=smoothstep(a.x-fw.x,a.x+fw.x,f.x)*(1.-smoothstep(z.x-fw.x,z.x+fw.x,f.x)), wy=smoothstep(a.y-fw.y,a.y+fw.y,f.y)*(1.-smoothstep(z.y-fw.y,z.y+fw.y,f.y)), w=wx*wy;
   float fr=smoothstep(a.x-.05-fw.x,a.x-.05+fw.x,f.x)*(1.-smoothstep(z.x+.05-fw.x,z.x+.05+fw.x,f.x))*smoothstep(a.y-.06-fw.y,a.y-.06+fw.y,f.y)*(1.-smoothstep(z.y+.04-fw.y,z.y+.04+fw.y,f.y));
   float r=h2(id+S*3.7), on=step(1.-lit,r)*night; vec3 g=mix(vec3(.10,.13,.17),sky*.62,.25+.45*h2(id*1.7+S)); vec3 wc=mix(vec3(1.,.74,.38),vec3(.80,.88,1.),step(.86,h2(id+9.+S)));
   float bar=smoothstep(.02+fw.x,.02,abs(f.x-.5)); vec3 wall=mix(b,b*1.16+.02,(fr-w)*(1.-lod)); wall*=1.-.10*smoothstep(.04+fw.y,.0,f.y)*(1.-lod);
   vec3 sharp=mix(wall,mix(g,b*1.1,bar*.6),w), avg=mix(b,g,.27); b=mix(sharp,avg,lod); e=mix(wc*w*on*(.75+.35*h2(id+4.))*(1.-bar*.5),wc*.27*lit*night*.8,lod); spec=w*.35*(1.-lod); }
  else if(m==6){ vec2 g=vec2(T.x,T.y*3.); vec2 fw=fwidth(g)+1e-4; float lod=smoothstep(.2,.6,max(fw.x*2.,fw.y)); float row=fract(g.y), c2=fract(g.x*2.+.5*floor(g.y)); b*=mix(.80+.28*row+.10*sin(c2*6.283),1.,lod); b*=.94+.12*h2(floor(g)+S); }
  else if(m==11){ float fy=fract(T.y); b*=.86+.14*smoothstep(.02,.09,fy); if(T.y>3.&&T.y<4.&&fract(T.x)>.12&&fract(T.x)<.88&&fy>.18&&fy<.82){ b=mix(vec3(.12,.15,.19),sky*.6,.4); e=vec3(1.,.80,.50)*night*.8; } }
  else if(m==12){ b*=.92+.12*h2(floor(Q.xy*2.)); spec=wet*.25; }
  else if(m==9){ vec4 t=texture(txt,T); if(t.a<.38) discard; e=b*night*.35; }
  else if(m==2){ b=mix(b,sky*.8,.30+.35*n.z); spec=.6; }
  else if(m==8){ e=b*night*.28; }
  else if(m==3){ b=mix(b*.9,vec3(1.,.97,.86),night); e=vec3(1.,.92,.70)*night*.9; }
  else if(m==4){ e=vec3(.9,.08,.05)*(.25+.55*night); }
  else if(m==1||m==10||m==7){ float ph=fract(time*1.9+(m==10?.5:0.)); float fl=step(ph,.10)+step(.16,ph)*step(ph,.26); vec3 k=m==7?vec3(1.,.55,.05):vec3(.18,.42,1.); b=mix(k*.45,k,fl*blue); e=k*fl*blue*1.6+vec3(.55)*fl*blue; }
  float sp=pow(max(dot(reflect(-sun,n),vd),0.),24.)*spec*(1.-night)*.8; vec3 col=b*L+e+sp; float gm=wet*.12*max(n.z,0.); col=mix(col,col*.72+sky*.10,gm*3.);
  float fg=smoothstep(.55,1.,length(Q.xy)/fogR); o=vec4(mix(col,fogC,fg),1.); }`;
 const VP=`#version 300 es
 precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec4 q; layout(location=2) in vec4 c; uniform mat4 M; uniform vec2 asp; out vec2 T; out vec4 C; out float K;
 void main(){ vec4 g=M*vec4(p,1.); g.xy+=q.xy*q.z*asp; gl_Position=g; T=q.xy; C=c; K=q.w; }`;
 const FP=`#version 300 es
 precision highp float; in vec2 T; in vec4 C; in float K; out vec4 o; uniform float time; float h(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
 void main(){ float r=length(T); if(r>1.) discard; float a=smoothstep(1.,.0,r); if(K<.5){ o=vec4(C.rgb*C.a*a*a,0.); } else { float s=K*7.3; float nz=ns(T*2.2+s)*.6+ns(T*5.+s*1.7)*.4; a=smoothstep(.12,.75,a*(.55+.9*nz)); vec3 col=C.rgb*(.72+.42*(T.y*.5+.5))*(.8+.35*nz); if(K>50.){ o=vec4(col*a*C.a,a*C.a*.15); } else o=vec4(col*a*C.a,a*C.a); } }`;
 const VR=`#version 300 es
 precision highp float; uniform mat4 M; uniform vec2 off,wind,vp; uniform float S,H,time,kind,px; out float A; out vec2 T;
 float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
 void main(){ int i=gl_VertexID/6, k=gl_VertexID%6; vec2 q=vec2(k==1||k==2||k==4?1.:-1., k==2||k==4||k==5?1.:-1.); float a=h(float(i)+.5),b=h(float(i)*1.7+3.1),c=h(float(i)*2.3+7.7),d=h(float(i)*3.1+1.3); T=q;
  if(kind<.5){ float v=H*(1.5+.6*d), z=mod(c*H-time*v,H); vec2 w=wind*z; vec2 xy=mod(vec2(a,b)*S-off,S)-S*.5; float L=H*(.022+.020*d); vec3 lo=vec3(xy+w,z), hi=vec3(xy+w+wind*L,z+L); vec4 g0=M*vec4(lo,1.),g1=M*vec4(hi,1.); vec2 dir=normalize((g1.xy/g1.w-g0.xy/g0.w)*vp+1e-5); vec4 g=q.y<0.?g0:g1; g.xy+=vec2(-dir.y,dir.x)*q.x*px*(.55+.6*d)/vp*2.*g.w; gl_Position=g; A=(.16+.34*d)*smoothstep(.5,.34,max(abs(xy.x),abs(xy.y))/S)*(q.y<0.?1.:.15); if(g0.w<=0.||g1.w<=0.) gl_Position=vec4(2.,2.,2.,1.); }
  else if(kind<1.5){ float cy=time*(1.6+d)+c*9., n=floor(cy), g=fract(cy); vec2 r=vec2(h(float(i)*1.3+n*.37),h(float(i)*2.1+n*.73)); vec2 xy=mod(r*S-off,S)-S*.5; float sz=S*.0021*(.25+g); gl_Position=M*vec4(xy+q*sz,.12,1.); A=(1.-g)*.42*smoothstep(.5,.3,max(abs(xy.x),abs(xy.y))/S); }
  else { float v=H*(.10+.07*d), z=mod(c*H-time*v,H); vec2 sway=vec2(sin(time*.8+a*40.),cos(time*.7+b*40.))*S*.006; vec2 xy=mod(vec2(a,b)*S-off+sway+wind*time*S*.05,S)-S*.5; vec4 g=M*vec4(xy,z,1.); g.xy+=q*px*(1.1+1.9*d)/vp*2.*g.w; gl_Position=g; A=(.45+.5*d)*smoothstep(.5,.36,max(abs(xy.x),abs(xy.y))/S); if(g.w<=0.) gl_Position=vec4(2.,2.,2.,1.); } }`;
 const FR=`#version 300 es
 precision highp float; in float A; in vec2 T; uniform float kind; uniform vec3 col; out vec4 o; void main(){ float a=A; if(kind<.5) a*=1.-abs(T.x); else { float r=length(T); if(r>1.) discard; if(kind<1.5) a*=smoothstep(.35,.8,r)*smoothstep(1.,.85,r); else a*=smoothstep(1.,.35,r); } o=vec4(col*a,a); }`;
 const VQ=`#version 300 es
 void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`, FQ=`#version 300 es
 precision mediump float; uniform vec4 col; out vec4 o; void main(){ o=vec4(col.rgb*col.a,col.a); }`;
 function mk(v,f){ const p=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){ const h=gl.createShader(t); gl.shaderSource(h,s.trim()); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) throw new Error('Shader: '+gl.getShaderInfoLog(h)); gl.attachShader(p,h); } gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error('Link: '+gl.getProgramInfoLog(p)); const u={}; for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){ const a=gl.getActiveUniform(p,i); u[a.name]=gl.getUniformLocation(p,a.name); } return {p,u}; }
 function setup(m,g){ map=m; gl=g; if(!(typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext)){ ok=false; return; }
  prog.obj=mk(VS,FS); prog.part=mk(VP,FP); prog.rain=mk(VR,FR); prog.quad=mk(VQ,FQ); emptyVao=gl.createVertexArray(); meshes.clear(); cells.forEach(c=>{ c.gpu=null; c.dirty=true; });
  tex=gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,MODELS.textAtlas()); gl.generateMipmap(gl.TEXTURE_2D); { const ax=gl.getExtension('EXT_texture_filter_anisotropic'); if(ax) gl.texParameterf(gl.TEXTURE_2D,ax.TEXTURE_MAX_ANISOTROPY_EXT,8); } gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  part.vao=gl.createVertexArray(); part.vb=gl.createBuffer(); part.ib=gl.createBuffer(); gl.bindVertexArray(part.vao); gl.bindBuffer(gl.ARRAY_BUFFER,part.vb); gl.bufferData(gl.ARRAY_BUFFER,part.data.byteLength,gl.DYNAMIC_DRAW); for(const [l,s,f] of [[0,3,0],[1,4,12],[2,4,28]]){ gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,s,gl.FLOAT,false,44,f); } const ix=new Uint16Array(PMAX*6); for(let i=0;i<PMAX;i++) ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW); gl.bindVertexArray(null); ok=true; }
 function upload(m){ const vao=gl.createVertexArray(), vb=gl.createBuffer(), ib=gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,m.vb,gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,4,gl.BYTE,true,28,12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,28,16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3,2,gl.FLOAT,false,28,20); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.ib,gl.STATIC_DRAW); gl.bindVertexArray(null); return {vao,vb,ib,n:m.count}; }
 function freeGpu(g){ if(!g||!gl) return; gl.deleteVertexArray(g.vao); gl.deleteBuffer(g.vb); gl.deleteBuffer(g.ib); }
 const gpu=(k,f)=>{ let g=meshes.get(k); if(!g){ g=upload(f()); meshes.set(k,g); } return g; };

 /* ---------- Häuser aus den Kartenkacheln ---------- */
 function clearBuildings(){ cells.forEach(c=>freeGpu(c.gpu)); cells.clear(); keys.clear(); stats.buildings=0; }
 function addBuildings(feats){ if(!O) return 0; let n=0; for(const f of feats){ const g=f.geometry, p=f.properties||{}; if(!g||p.hide_3d===true||p.hide_3d==='true') continue; const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]; const h=+(p.render_height??p.h??0), base=+(p.render_min_height??0);
   for(const rings of polys){ const r0=rings[0]; if(!r0||r0.length<4) continue; let x=0,y=0; for(let i=0;i<r0.length-1;i++){ x+=r0[i][0]; y+=r0[i][1]; } x/=r0.length-1; y/=r0.length-1; const k=x.toFixed(5)+','+y.toFixed(5)+','+Math.round(h)+','+base; if(keys.has(k)) continue; keys.add(k);
    const c=loc([x,y]), cx=Math.floor(c[0]/CELL), cy=Math.floor(c[1]/CELL), ck=cx+':'+cy; let cell=cells.get(ck); if(!cell){ cell={x:(cx+.5)*CELL,y:(cy+.5)*CELL,items:[],dirty:true,gpu:null,hmax:10}; cells.set(ck,cell); }
    const L=rings.map(r=>r.slice(0,-1).map(q=>{ const l=loc(q); return [l[0]-cell.x,l[1]-cell.y]; })); let bl=0,ba=0,rr=0; const q=L[0]; for(let i=0;i<q.length;i++){ const a=q[i],b=q[(i+1)%q.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]); if(d>bl){ bl=d; ba=Math.atan2(b[1]-a[1],b[0]-a[0]); } rr=Math.max(rr,Math.hypot(a[0]+cell.x-c[0],a[1]+cell.y-c[1])); }
    cell.items.push({rings:L,h,base,k,x:c[0],y:c[1],r:rr,ang:ba,seed:Math.abs(Math.floor((c[0]*7.13+c[1]*13.77)*10))%99991+1}); cell.hmax=Math.max(cell.hmax,h||8); cell.dirty=true; n++; } } stats.buildings+=n; return n; }
 function buildCell(c){ const M=new MODELS.Mesh(); for(const b of c.items){ if(scene.stations.some(s=>s.r&&Math.hypot(s.x+s.ox-b.x,s.y+s.oy-b.y)<s.r*.82+Math.min(b.r,12)*.5)) continue; try{ MODELS.building(M,b.rings,b.h,b.base,b.seed); }catch(e){} } freeGpu(c.gpu); c.gpu=M.idx.length?upload(M.done()):null; c.dirty=false; }
 function evict(x,y){ for(const [k,c] of cells) if(Math.hypot(c.x-x,c.y-y)>KEEP){ freeGpu(c.gpu); c.items.forEach(b=>keys.delete(b.k)); stats.buildings-=c.items.length; cells.delete(k); } }
 function near(x,y,r=45){ let best=null,bd=r; const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL); for(let i=-1;i<2;i++) for(let j=-1;j<2;j++){ const c=cells.get((cx+i)+':'+(cy+j)); if(c) for(const b of c.items){ const d=Math.hypot(b.x-x,b.y-y); if(d<bd){ bd=d; best=b; } } } return best; }

 /* ---------- Szene ---------- */
 function setScene(s){ if(!O) return; scene.vehicles=s.vehicles||[]; scene.fires=s.fires||[];
  const k=JSON.stringify([(s.stations||[]).map(x=>[x.id,x.type,x.lvl,x.ll]),(s.places||[]).length,(s.places||[]).map(p=>p.kind+p.ll)]); if(k!==stKey){ stKey=k; const old=scene.stations; scene.stations=(s.stations||[]).map(x=>{ const m=MODELS.station(x.type,x.lvl), [px,py]=loc(x.ll), o=old.find(q=>q.id===x.id&&q.x===px&&q.y===py); return Object.assign({},x,{x:px,y:py,m,r:m.r,rot:o?o.rot:null,ox:0,oy:0}); }); scene.places=(s.places||[]).map(p=>{ const [x,y]=loc(p.ll); return Object.assign({},p,{x,y,m:p.type?MODELS.station(p.type,p.lvl||2):MODELS.place(p.kind),rot:0}); }); scene.places.filter(p=>p.type).forEach(p=>scene.stations.push(Object.assign(p,{r:p.m.r,rot:null,ox:0,oy:0,pub:true}))); scene.places=scene.places.filter(p=>!p.type); cells.forEach(c=>{ if([...scene.stations,...old].some(q=>Math.hypot(q.x-c.x,q.y-c.y)<CELL)) c.dirty=true; }); }
  scene.props=(s.props||[]).map(p=>{ const [x,y]=loc(p.ll); return Object.assign({},p,{x,y}); });
  const seen=new Set(scene.vehicles.map(v=>v.id)); for(const k of vstate.keys()) if(!seen.has(k)) vstate.delete(k); }
 function orient(s){ if(s.rot!=null) return; const b=near(s.x,s.y,60); if(b){ let a=-b.ang/rad; a=((a+45)%90+90)%90-45; s.rot=a; } else if(stats.buildings>0||performance.now()-t0>9000) s.rot=0; }
 const WM=(x,y,z,rot,s,zs=s)=>{ const c=Math.cos(rot*rad)*s,n=Math.sin(rot*rad)*s; return [c,-n,0,0, n,c,0,0, 0,0,zs,0, x,y,z,1]; };

 /* ---------- Partikel ---------- */
 const PMAX=1400, part={data:new Float32Array(PMAX*4*11),n:0};
 function P(x,y,z,size,r,g,b,a,kind){ if(part.n>=PMAX) return; const o=part.n*44, d=part.data; for(let i=0;i<4;i++){ const k=o+i*11; d[k]=x;d[k+1]=y;d[k+2]=z; d[k+3]=i===0||i===3?-1:1; d[k+4]=i<2?-1:1; d[k+5]=size; d[k+6]=kind; d[k+7]=r;d[k+8]=g;d[k+9]=b;d[k+10]=a; } part.n++; }
 const hs=n=>{ const x=Math.sin(n*127.1)*43758.5453; return x-Math.floor(x); };

 /* ---------- Bild zeichnen ---------- */
 function frame(m){ const z=map.getZoom(), c=map.getCenter(), now=performance.now(); const time=(now-t0)/1000; const dt=Math.min(200,now-lastT||33); lastT=now; frameAvg+=(dt-frameAvg)*.04; if(!O) setOrigin([c.lng,c.lat]);
  const C=loc([c.lng,c.lat]); if(Math.hypot(C[0],C[1])>60000){ stKey=''; setOrigin([c.lng,c.lat]); return null; }
  const M=mul(m,[unit,0,0,0, 0,-unit,0,0, 0,0,unit,0, O[0]+C[0]*unit,O[1]-C[1]*unit,0,1]); const mpp=78271.517*Math.cos(c.lat*rad)/Math.pow(2,z);
  return {M,z,C,mpp,time,dt}; }
 function sunDir(){ const a=(typeof G!=='undefined'&&G.S)?G.gdate().getHours()+G.gdate().getMinutes()/60:13; const k=Math.max(-1,Math.min(1,(a-12.5)/6)); const x=-k*.75, y=-.55, zz=.55+.35*(1-Math.abs(k)); const l=Math.hypot(x,y,zz); return [x/l,y/l,zz/l]; }
 function visible(M,x,y,r,h){ let L=0,R=0,T=0,B=0,Z=0; for(let i=0;i<8;i++){ const X=x+(i&1?r:-r),Y=y+(i&2?r:-r),ZZ=i&4?h:0; const w=M[3]*X+M[7]*Y+M[11]*ZZ+M[15], cx=M[0]*X+M[4]*Y+M[8]*ZZ+M[12], cy=M[1]*X+M[5]*Y+M[9]*ZZ+M[13]; if(cx<-w) L++; if(cx>w) R++; if(cy<-w) B++; if(cy>w) T++; if(w<=0) Z++; } return !(L===8||R===8||T===8||B===8||Z===8); }
 function render(g,mat){ const m=mat&&mat.length?mat:(mat&&mat.defaultProjectionData&&mat.defaultProjectionData.mainMatrix); if(!ok||!m) return; try{ draw(m); errs=0; }catch(e){ if(errs++<3) console.warn('3D',e); if(errs>20) ok=false; } }
 function draw(m){ const F=frame(m); if(!F) return; drawn=[]; stats.tris=0; stats.calls=0; stats.frames++; const {M,z,C,mpp,time,dt}=F; if(z<11.5) return; const grow=Math.max(0,Math.min(1,(z-MINZ)/(FULLZ-MINZ))), models=z>=MINZ; const night=env.dark, wet=['regen','gewitter','sturm'].includes(env.wx)?1:0, fog=env.wx==='nebel';
  const sun=sunDir(), R=Math.max(900,Math.min(2600,mpp*1500))*(frameAvg>70?.7:1), L=(a,b)=>a+(b-a)*night; const sky=[L(.62,.10),L(.70,.13),L(.80,.22)], fogC=fog?[L(.52,.16),L(.54,.18),L(.57,.23)]:[L(.150,.067),L(.153,.082),L(.169,.129)];
  const pr=prog.obj,u=pr.u; gl.useProgram(pr.p); gl.uniformMatrix4fv(u.M,false,new Float32Array(M)); gl.uniform1f(u.night,night); gl.uniform1f(u.time,time%1000); gl.uniform1f(u.fogR,fog?R*.7:R); gl.uniform1f(u.lit,.26); gl.uniform1f(u.blue,0); gl.uniform1f(u.wet,wet); gl.uniform1f(u.flash,flash); gl.uniform3fv(u.sun,sun); { const D=.5*(map.getCanvas().clientHeight||800)/Math.tan(.3217505544)*mpp, p=map.getPitch()*rad, b=map.getBearing()*rad; gl.uniform3f(u.eye,-Math.sin(b)*Math.sin(p)*D,-Math.cos(b)*Math.sin(p)*D,Math.cos(p)*D); } gl.uniform3fv(u.fogC,fogC); gl.uniform3fv(u.sky,sky); gl.uniform1f(u.alpha,.34*(1-night)*(wet?.45:1)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex); gl.uniform1i(u.txt,0);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.colorMask(true,true,true,true); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const list=[]; const put=(gp,W,blue=0,own=0)=>list.push({gp,W:new Float32Array(W),blue,own,sh:true}); part.n=0; const glows=[];
  if(models){
   /* Häuser */
   if(env.buildings){ let budget=performance.now()+(stats.frames<20?20:7); const near_=[...cells.values()].filter(c=>Math.hypot(c.x-C[0],c.y-C[1])<R+CELL).sort((a,b)=>Math.hypot(a.x-C[0],a.y-C[1])-Math.hypot(b.x-C[0],b.y-C[1])); for(const c of near_){ if(c.dirty&&performance.now()<budget) buildCell(c); if(c.gpu&&visible(M,c.x-C[0],c.y-C[1],CELL*.75,c.hmax+5)) put(c.gpu,WM(c.x-C[0],c.y-C[1],0,0,1,Math.max(.02,grow))); } if(stats.frames%600===0) evict(C[0],C[1]); }
   /* Wachen, Kliniken, besondere Orte */
   const ss=Math.max(1,Math.min(1.35,mpp*.95)); const parked=new Map(); for(const v of scene.vehicles) if(v.home){ if(!parked.has(v.home)) parked.set(v.home,[]); parked.get(v.home).push(v); }
   for(const s of scene.stations){ orient(s); const x=s.x-C[0],y=s.y-C[1]; if(Math.hypot(x,y)>R||!visible(M,x,y,s.r*1.6,45)) continue; const rot=s.rot||0; put(gpu('s'+s.type+(s.lvl||2),()=>s.m.body),WM(x,y,.02,rot,ss,ss*Math.max(.05,grow)),0,1); drawn.push({k:s.pub?'h':'s',id:s.id,x:s.x,y:s.y,z:8*ss,r:s.r});
    const ps=parked.get(s.id)||[]; const a=rot*rad,co=Math.cos(a)*ss,si=Math.sin(a)*ss; const seen=new Set(); let k=0; if(!s.pub) for(const v of ps){ if(k>=s.m.slots.length) break; const vm=MODELS.vehicle(v.type); const sl=s.m.slots[k]; if(!!vm.air!==!!sl[3]){ if(!vm.air&&sl[3]) k++; if(k>=s.m.slots.length) break; if(!!vm.air!==!!s.m.slots[k][3]) continue; } const q=s.m.slots[k++]; veh(v,vm,x+q[0]*co+q[1]*si,y-q[0]*si+q[1]*co,rot+q[2],ss,0,false,true); } }
   for(const p of scene.places){ const x=p.x-C[0],y=p.y-C[1]; if(Math.hypot(x,y)>R||!visible(M,x,y,30,45)) continue; if(p.rot===0&&!p.o){ const b=near(p.x,p.y,40); if(b){ p.rot=-b.ang/rad+90; p.o=1; } } put(gpu('p'+p.kind,()=>p.m.body),WM(x,y,0,p.rot,1,Math.max(.05,grow))); }
   const vs=Math.max(1,Math.min(4.2,24*mpp/7.5));
   for(const p of scene.props){ const x=p.x-C[0],y=p.y-C[1]; if(Math.hypot(x,y)>R) continue; const k=Math.max(1,Math.min(2.6,vs*.8)); put(gpu('p'+p.kind,()=>MODELS.place(p.kind).body),WM(x+(p.dx||0)*k,y+(p.dy||0)*k,.03,p.rot||0,k),0,1); }
   /* Fahrzeuge unterwegs und an der Einsatzstelle */
   const conv=new Map(); for(const v of scene.vehicles){ if(v.home) continue; const vm=MODELS.vehicle(v.type); let [tx,ty]=loc(v.ref?v.ref.ll:v.ll), trot=v.rot||0, tz=0; const s=vs*(vm.air?.85:1);
     if(v.scene!=null){ const ring=Math.floor(v.scene/7), k=v.scene%7, a=(k/7+ring*.07)*2*Math.PI, rr=(13+ring*9)*Math.max(1,s*.8); tx+=Math.sin(a)*rr; ty+=Math.cos(a)*rr; trot=a/rad+90; }
     else if(v.moving){ const key=v.grp||''; const n=conv.get(key)||0; conv.set(key,n+1); const h=trot*rad, side=vm.air?0:1.9*Math.min(s,2.2), lag=n*11*s; tx+=Math.cos(h)*side-Math.sin(h)*lag; ty+=-Math.sin(h)*side-Math.cos(h)*lag; }
     if(vm.air&&v.moving) tz=55;
     let q=vstate.get(v.id); if(!q||Math.hypot(q.x-tx,q.y-ty)>500){ q={x:tx,y:ty,z:tz,rot:trot,arm:0,yaw:0}; vstate.set(v.id,q); } const e=1-Math.exp(-dt/160), er=1-Math.exp(-dt/220); q.x+=(tx-q.x)*e; q.y+=(ty-q.y)*e; q.z+=(tz-q.z)*(1-Math.exp(-dt/900)); let dr=((trot-q.rot+540)%360)-180; q.rot+=dr*er; const up=v.scene!=null&&v.work?1:0; q.arm+=(up-q.arm)*(1-Math.exp(-dt/1400));
     const x=q.x-C[0],y=q.y-C[1]; if(Math.hypot(x,y)>R*1.1||!visible(M,x,y,12*s,20+q.z)) continue; veh(v,vm,x,y,q.rot,s,q.z,v.sig&&env.blue,false,q); drawn.push({k:'v',id:v.id,x:q.x,y:q.y,z:q.z+1.5*s,r:6*s}); }
   function veh(v,vm,x,y,rot,s,zz,sig,park,q){ const k='v'+v.type; put(gpu(k,()=>vm.body),WM(x,y,.05+zz,rot,s),sig?1:0,1); const sub=(at,W2,key,f)=>put(gpu(k+key,f),mul(WM(x,y,.05+zz,rot,s),W2),sig?1:0,1); if(vm.arm){ const A=(q?q.arm:0), ti=A*52*rad, ya=A*65*rad, c=Math.cos(ti),n=Math.sin(ti),cy=Math.cos(ya),sy=Math.sin(ya); sub(0,mul([cy,-sy,0,0, sy,cy,0,0, 0,0,1,0, vm.armAt[0],vm.armAt[1],vm.armAt[2],1],[1,0,0,0, 0,c,n,0, 0,-n,c,0, 0,0,0,1]),'a',()=>vm.arm); }
     if(vm.rotor){ const sp=park?.4:time*17; const c=Math.cos(sp),n=Math.sin(sp); sub(0,[c,n,0,0,-n,c,0,0,0,0,1,0,vm.rotorAt[0],vm.rotorAt[1],vm.rotorAt[2],1],'r',()=>vm.rotor); }
     if(sig){ const ph=(time*1.9)%1, a=ph<.1||(ph>.16&&ph<.26), p2=(ph+.5)%1, b=p2<.1||(p2>.16&&p2<.26), h=rot*rad, w=.7*s; if(a||b){ const sg=a?-1:1; glows.push([x+Math.cos(h)*w*sg,y-Math.sin(h)*w*sg,(vm.air?2:3)*s+zz,Math.max(5*s,9*mpp),.16,.38,1,.95],[x+Math.cos(h)*w*sg,y-Math.sin(h)*w*sg,.4+zz*.0,9*s,.08,.2,.7,.30+.35*night]); } }
     if(night>.4&&!park&&(v.moving)){ const h=rot*rad; glows.push([x+Math.sin(h)*8*s,y+Math.cos(h)*8*s,.3,7*s,1,.86,.55,.28*night]); } }
   /* Schatten, dann Körper */
   const bind=(o)=>{ gl.bindVertexArray(o.gp.vao); gl.uniformMatrix4fv(u.W,false,o.W); }; if(night<.75&&frameAvg<85){ gl.uniform1f(u.shadow,1); gl.depthFunc(gl.LESS); for(const o of list){ if(!o.sh) continue; bind(o); gl.drawElements(gl.TRIANGLES,o.gp.n,gl.UNSIGNED_INT,0); stats.calls++; } gl.depthFunc(gl.LEQUAL); }
   gl.uniform1f(u.shadow,0); for(const o of list){ bind(o); gl.uniform1f(u.blue,o.blue); gl.uniform1f(u.own,o.own*.8); gl.drawElements(gl.TRIANGLES,o.gp.n,gl.UNSIGNED_INT,0); stats.calls++; stats.tris+=o.gp.n/3; } }
  /* Feuer und Rauch */
  const Hf=Math.max(1.5,Math.min(14,mpp*2.1)); if(env.fx&&z>=12.8) for(const f of scene.fires){ const [fx,fy]=loc(f.ll), x=fx-C[0],y=fy-C[1]; if(Math.hypot(x,y)>mpp*2600) continue; const b=models?near(fx,fy,28):null, h0=b?Math.min(18,(b.h||7)*.75):1.2, pw=f.power, sz=(.7+.28*f.lv)*Hf*(models?1:.62), sd=hs(fx*.01+fy*.013)*97; const nS=models?10+f.lv*3:7, nF=models?8+f.lv*3:3; const wd=env.wx==='sturm'?2.4:1;
    for(let i=0;i<nS;i++){ const a=(time/(5.5)+i/nS+hs(i+sd))%1, sp=hs(i*3.1+sd)-.5, q=hs(i*5.7+sd)-.5; const g=(.27+.2*(1-pw))*(1-.35*night); P(x+(sp*4+a*17*wd)*sz*.55,y+(q*4+a*7)*sz*.55,h0+(1+a*30)*sz*.62,(2.0+a*8.5)*sz*.62,g,g,g*1.03,Math.min(1,a*7)*Math.pow(1-a,1.1)*.9*(.25+.75*pw),1+hs(i+sd)*40); }
    if(pw>.12) for(let i=0;i<nF;i++){ const a=(time*(1.15+.5*hs(i+sd))+i/nF)%1, sp=hs(i*2.3+sd)-.5,q=hs(i*4.1+sd)-.5; P(x+sp*5.5*sz*.6*(1-a*.6),y+q*5.5*sz*.6*(1-a*.6),h0+(a*6.5)*sz*.55,(1.9-1.35*a)*sz*.95*(.5+.5*pw),1,.62-.42*a,.12*(1-a),(1-a)*.95,51+hs(i*7+sd)*40); }
    glows.push([x,y,h0+1.5*sz,9*sz*(.9+.1*Math.sin(time*13+sd)),1,.42,.08,(.22+.4*night)*pw]); }
  for(const g of glows) P(g[0],g[1],g[2],g[3],g[4],g[5],g[6],g[7],0);
  if(part.n){ const pp=prog.part; gl.useProgram(pp.p); gl.uniformMatrix4fv(pp.u.M,false,new Float32Array(M)); gl.uniform1f(pp.u.time,time%1000); /* Bildschirm-Ausrichtung: Meter → Clip bei Tiefe w */ const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight, f=1/Math.tan((map.getVerticalFieldOfView?map.getVerticalFieldOfView()*rad:.6435011087932844)/2), camD=.5*h/Math.tan(.6435011087932844/2); const k=2/h/(mpp/(map.getPixelRatio?map.getPixelRatio():(w/map.getCanvas().clientWidth||1)))*wAt(M,camD); gl.uniform2f(pp.u.asp,k*h/w,k); gl.depthMask(false); gl.bindVertexArray(part.vao); gl.bindBuffer(gl.ARRAY_BUFFER,part.vb); gl.bufferSubData(gl.ARRAY_BUFFER,0,part.data.subarray(0,part.n*44)); gl.drawElements(gl.TRIANGLES,part.n*6,gl.UNSIGNED_SHORT,0); gl.depthMask(true); stats.calls++; }
  gl.bindVertexArray(null); last={M,C,mpp,z}; }
 const wAt=M=>M[15];                                  // w in der Bildmitte: dort gilt genau mpp Meter je Pixel
 let last=null;

 /* ---------- Wetter ---------- */
 function renderWx(g,mat){ const m=mat&&mat.length?mat:(mat&&mat.defaultProjectionData&&mat.defaultProjectionData.mainMatrix); if(!ok||!m) return; try{ const wx=env.wx, rain=['regen','gewitter','sturm'].includes(wx), snow=wx==='schnee'; if(!rain&&!snow&&flash<.01) return; const F=frame(m); if(!F) return; const {M,C,mpp,time}=F; const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight, css=map.getCanvas().clientHeight||800, dpr=h/css; const S=mpp*css*2.0,H=S*.55;
   gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.colorMask(true,true,true,true); gl.bindVertexArray(emptyVao);
   if((rain||snow)&&!env.reduced){ const p=prog.rain,u=p.u; gl.useProgram(p.p); gl.uniformMatrix4fv(u.M,false,new Float32Array(M)); gl.uniform2f(u.off,((C[0]%S)+S)%S,((C[1]%S)+S)%S); gl.uniform2f(u.vp,w,h); gl.uniform1f(u.S,S); gl.uniform1f(u.H,H); gl.uniform1f(u.time,time%600); gl.uniform1f(u.px,.85*dpr); const nt=env.dark;
     if(rain){ const st=wx==='sturm'?1:wx==='gewitter'?.6:.25; gl.uniform2f(u.wind,.55*st,.2*st); gl.uniform1f(u.kind,1); gl.uniform3f(u.col,.62+.0*nt,.70,.82); gl.drawArrays(gl.TRIANGLES,0,6*Math.round(620*(1+st))); gl.uniform1f(u.kind,0); gl.uniform3f(u.col,.70,.78,.90); gl.drawArrays(gl.TRIANGLES,0,6*Math.round(2300*(1+st*.9))); }
     else { gl.uniform2f(u.wind,.3,.1); gl.uniform1f(u.kind,2); gl.uniform3f(u.col,.95,.97,1); gl.drawArrays(gl.TRIANGLES,0,6*1500); } }
   if(flash>.01&&!env.reduced){ const q=prog.quad; if(bolt&&flash>.25){ const pp=prog.part; part.n=0; const [bx,by]=bolt.o; let x=bx-C[0],y=by-C[1]; for(let i=0;i<bolt.p.length-1;i++){ const a=bolt.p[i],b=bolt.p[i+1]; for(let k=0;k<7;k++){ const t=k/7; P(x+(a[0]+(b[0]-a[0])*t)*H,y+(a[1]+(b[1]-a[1])*t)*H,(a[2]+(b[2]-a[2])*t)*H,H*.013,.75,.82,1,Math.min(1,flash*1.4),0); } } gl.useProgram(pp.p); gl.uniformMatrix4fv(pp.u.M,false,new Float32Array(M)); const k=2/h/(mpp/dpr)*wAt(M); gl.uniform2f(pp.u.asp,k*h/w,k); gl.bindVertexArray(part.vao); gl.bindBuffer(gl.ARRAY_BUFFER,part.vb); gl.bufferSubData(gl.ARRAY_BUFFER,0,part.data.subarray(0,part.n*44)); gl.drawElements(gl.TRIANGLES,part.n*6,gl.UNSIGNED_SHORT,0); gl.bindVertexArray(emptyVao); }
     gl.useProgram(q.p); gl.uniform4f(q.u.col,.80,.86,1,flash*.20); gl.drawArrays(gl.TRIANGLES,0,3); }
   gl.bindVertexArray(null); gl.depthMask(true); }catch(e){ if(errs++<3) console.warn('Wetter',e); } }
 function strike(){ if(!last) return; const a=Math.random()*6.28, d=last.mpp*(120+Math.random()*320); const p=[[0,0,0]]; let x=0,y=0; for(let i=1;i<=9;i++){ x+=(Math.random()-.5)*.10; y+=(Math.random()-.5)*.06; p.push([x,y,i/9]); } bolt={o:[last.C[0]+Math.cos(a)*d,last.C[1]+Math.sin(a)*d],p}; flash=1; if(onThunder) onThunder(d/last.mpp/440); }
 function tick(now,dt){ if(env.wx==='gewitter'&&!env.reduced){ if(!nextBolt) nextBolt=now+2500+Math.random()*5000; if(now>nextBolt){ strike(); nextBolt=now+(Math.random()<.3?350:5000+Math.random()*11000); } } else nextBolt=0; flash*=Math.exp(-dt/130); if(flash<.01) flash=0; }

 /* ---------- Antippen ---------- */
 function pick(pt){ if(!last||last.z<MINZ||!drawn.length) return null; const cv=map.getCanvas(), w=cv.clientWidth,h=cv.clientHeight,M=last.M; let best=null,bs=1e9; for(const d of drawn){ const x=d.x-last.C[0],y=d.y-last.C[1],z=d.z; const W=M[3]*x+M[7]*y+M[11]*z+M[15]; if(W<=0) continue; const sx=((M[0]*x+M[4]*y+M[8]*z+M[12])/W*.5+.5)*w, sy=(.5-(M[1]*x+M[5]*y+M[9]*z+M[13])/W*.5)*h; const dist=Math.hypot(sx-pt.x,sy-pt.y), lim=Math.max(20,Math.min(48,d.r/last.mpp)); if(dist>lim) continue; const sc=dist+(d.k==='v'?0:14); if(sc<bs){ bs=sc; best=d; } } return best; }
 const layers={ world:{id:'w3d',type:'custom',renderingMode:'3d',onAdd(m,g){ try{ setup(m,g); }catch(e){ ok=false; console.warn('3D nicht verfügbar',e); } },render,onRemove(){ ok=false; }}, wx:{id:'wx3d',type:'custom',renderingMode:'2d',onAdd(){},render:renderWx} };
 /* nach Verlust des Grafikkontexts (App war im Hintergrund) alles neu hochladen */
 function restore(m){ try{ if(gl) setup(m,gl); }catch(e){ ok=false; } }
 return {layers,env,stats,restore,setScene,setOrigin,addBuildings,clearBuildings,pick,tick,strike,MINZ,get ok(){return ok},get near(){return near},get origin(){return O},get last(){return last},get drawn(){return drawn},set onThunder(f){onThunder=f},get flash(){return flash},get frameAvg(){return frameAvg},active:()=>ok&&map&&map.getZoom()>=12.8};
})();
