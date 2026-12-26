/* Leitstelle – Ton: alle Geräusche werden im Gerät berechnet (keine Dateien, keine fremden Aufnahmen).
   Jedes Geräusch ist eine Funktion, die Samples liefert; SFX.play spielt es über einen Kanal (Alarm, Sirene, Umgebung, Oberfläche). */
const SFX = (() => {
 const SR=32000, TAU=2*Math.PI;
 let sd=1; const rnd=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; }, nz=()=>rnd()*2-1;
 const buf=s=>new Float32Array(Math.round(s*SR));
 const add=(o,b,at=0,g=1)=>{ const k=Math.round(at*SR); for(let i=0;i<b.length&&k+i<o.length;i++) if(k+i>=0) o[k+i]+=b[i]*g; return o; };
 /* Biquad-Filter */
 function bq(b,type,f,q=.7,f2){ let x1=0,x2=0,y1=0,y2=0,c; const co=fr=>{ const w=TAU*Math.min(fr,SR*.45)/SR,s=Math.sin(w),k=Math.cos(w),a=s/(2*q),a0=1+a; return type==='lp'?[(1-k)/2/a0,(1-k)/a0,(1-k)/2/a0,-2*k/a0,(1-a)/a0]:type==='hp'?[(1+k)/2/a0,-(1+k)/a0,(1+k)/2/a0,-2*k/a0,(1-a)/a0]:[a/a0,0,-a/a0,-2*k/a0,(1-a)/a0]; }; c=co(f);
  for(let i=0;i<b.length;i++){ if(f2&&i%64===0) c=co(f*Math.pow(f2/f,i/b.length)); const x=b[i],y=c[0]*x+c[1]*x1+c[2]*x2-c[3]*y1-c[4]*y2; x2=x1;x1=x;y2=y1;y1=y; b[i]=y; } return b; }
 const noise=s=>{ const b=buf(s); for(let i=0;i<b.length;i++) b[i]=nz(); return b; };
 const brown=s=>{ const b=buf(s); let y=0; for(let i=0;i<b.length;i++){ y=(y+nz()*.06)*.996; b[i]=y; } return b; };
 const env=(b,a,d,r=0)=>{ const A=a*SR,n=b.length; for(let i=0;i<n;i++){ let g=i<A?i/A:Math.exp(-(i-A)/(d*SR)); const t=n-i; if(t<Math.max(64,r*SR)) g*=t/Math.max(64,r*SR); b[i]*=g; } return b; };
 const hold=(b,a,r)=>{ const n=b.length,A=a*SR,R=r*SR; for(let i=0;i<n;i++) b[i]*=Math.min(1,i/A,(n-i)/R); return b; };
 /* Ton mit Obertönen; f fest oder Funktion der Zeit */
 const osc=(s,f,H=[1])=>{ const b=buf(s); let p=0; for(let i=0;i<b.length;i++){ const fr=typeof f==='function'?f(i/SR):f; p+=fr/SR; let y=0; for(let k=0;k<H.length;k++) if(H[k]&&fr*(k+1)<SR*.46) y+=H[k]*Math.sin(TAU*p*(k+1)); b[i]=y; } return b; };
 const bell=(f,s,d,P=[[1,1,1],[2.0,.55,.7],[2.76,.32,.45],[5.4,.16,.22],[8.9,.07,.12]])=>{ const o=buf(s); for(const [m,g,t] of P) if(f*m<SR*.45) add(o,env(osc(s,f*m),.002,d*t),0,g); return o; };
 const sat=(b,g)=>{ for(let i=0;i<b.length;i++) b[i]=Math.tanh(b[i]*g); return b; };
 /* nahtlose Schleife: Ende in den Anfang überblenden */
 const loop=(b,x=.4)=>{ const n=Math.round(x*SR),m=b.length-n,o=b.slice(0,m); for(let i=0;i<n;i++){ const t=i/n; o[i]=b[i]*Math.sqrt(t)+b[m+i]*Math.sqrt(1-t); } return o; };
 const mix=(s,...L)=>{ const o=buf(s); for(const [b,at,g] of L) add(o,b,at,g); return o; };
 /* Martinshorn: zwei Töne im Verhältnis 3:4, kräftige Obertöne wie eine Fanfare. Frequenz auf ganze Schwingungen gerundet, damit die Schleife nicht knackt */
 const horn=(lo,br,len=.74)=>{ const o=buf(len*2); [lo,lo*4/3].forEach((f,k)=>{ f=Math.round(f*len)/len; const H=[]; for(let i=1;i<=18;i++){ const F=f*i; H.push(Math.pow(i,-.55)*(1+1.8*Math.exp(-(((F-1500)/900)**2)))*(i>1?br:1)); } const b=osc(len,f,H); hold(b,.012,.012); add(o,b,k*len); }); return sat(bq(o,'hp',260),.55); };
 /* FMS-Kurztelegramm: 1200/1800 Hz, 1200 Baud */
 const fsk=s=>{ const o=buf(s); let p=0,f=1800; const n=SR/1200; for(let i=0;i<o.length;i++){ if(i%Math.round(n)===0) f=i<SR*.05?1800:(rnd()<.5?1200:1800); p+=f/SR; o[i]=Math.sin(TAU*p); } return hold(o,.004,.004); };
 const squelch=(s=.13)=>env(bq(bq(noise(s),'hp',900),'lp',3200),.002,s*.5);
 const radio=b=>sat(bq(bq(b,'hp',420),'lp',2900),1.6);
 const chirp=(f0,f1,s)=>hold(osc(s,t=>f0*Math.pow(f1/f0,t/s),[1,.12]),.004,.01);

 const DEF={
  /* --- Alarmierung --- */
  alarm_fw:()=>mix(2.7,[bell(330,2.6,.85),0,.9],[bell(415,2.2,.8),.42,.8],[bell(494,1.9,.85),.84,.9],[bell(165,2.4,.7),0,.4]),
  alarm_ff:()=>{ const Z=[1270,1530,1060,1670,1400], o=buf(2.4); Z.forEach((f,i)=>add(o,hold(osc(.07,f),.003,.003),.02+i*.07,.55)); for(let i=0;i<7;i++) add(o,hold(osc(.11,i%2?2480:2050,[1,.2,.3]),.004,.01),.5+i*.13,.7); for(let i=0;i<4;i++) add(o,hold(osc(.09,2480,[1,.2,.3]),.004,.01),1.6+i*.17,.7); return radio(o); },
  alarm_rd:()=>{ const o=buf(1.5); for(let r=0;r<3;r++) for(let i=0;i<4;i++) add(o,hold(osc(.055,i%2?1760:1319,[1,0,.33,0,.12]),.003,.012),r*.42+i*.062,.7); add(o,bell(1319,.6,.18),.0,.25); return o; },
  alarm_pol:()=>mix(1.5,[squelch(.1),0,.5],[hold(osc(.26,880,[1,.4,.15]),.006,.03),.12,.7],[hold(osc(.4,622,[1,.4,.15]),.006,.12),.4,.75],[squelch(.16),.86,.5]),
  alarm_big:()=>{ const s=5.4,o=buf(s); [262,330,392].forEach((f,i)=>add(o,bell(f,2.6,.9),i*.3,.7)); const w=osc(4.4,t=>{ const c=(t%2.2)/2.2; return 210+230*Math.sin(Math.PI*Math.min(1,c*1.05))**.8; },[1,.55,.4,.25,.16,.1]); hold(w,.5,.9); add(o,bq(w,'lp',1800),.9,.75); return o; },
  alarm_event:()=>mix(1.8,[bell(523,1.6,.5),0,.7],[bell(659,1.5,.5),.16,.7],[bell(784,1.4,.6),.32,.7]),
  worse:()=>mix(1.6,[hold(osc(.32,466,[1,.5,.33,.2]),.01,.05),0,.6],[hold(osc(.32,440,[1,.5,.33,.2]),.01,.05),.36,.6],[hold(osc(.62,311,[1,.5,.33,.2]),.01,.3),.72,.75]),
  dispatch:()=>mix(.62,[env(bq(noise(.04),'bp',2400,1.2),.001,.012),0,1.2],[hold(osc(.07,1175,[1,.15]),.004,.02),.07,.6],[hold(osc(.12,1568,[1,.15]),.004,.05),.16,.6],[squelch(.14),.36,.35]),
  recall:()=>mix(.5,[hold(osc(.09,1175,[1,.15]),.004,.02),0,.6],[hold(osc(.16,784,[1,.15]),.004,.06),.1,.6]),
  /* --- Funk --- */
  fms:()=>mix(.5,[squelch(.07),0,.5],[radio(fsk(.24)),.07,.6],[squelch(.12),.32,.5]),
  speak:()=>mix(1.0,[squelch(.08),0,.5],[hold(osc(.13,1060),.004,.01),.1,.7],[hold(osc(.13,1400),.004,.01),.26,.7],[hold(osc(.13,1060),.004,.01),.42,.7],[squelch(.2),.62,.45]),
  /* --- Sondersignal (Schleifen) --- */
  horn_fw:()=>horn(435,.92), horn_rd:()=>horn(410,.8), horn_pol:()=>horn(465,1.0,.68),
  /* --- Fahrzeuge --- */
  engine:()=>{ const s=2.4,b=buf(s); const f=30; for(let i=0;i<b.length;i++){ const t=i/SR, c=(t*f)%1; b[i]=Math.exp(-c*7)*(.8+.4*Math.sin(TAU*t*f/6))*nz()*.7+Math.sin(TAU*t*f*2)*.5+Math.sin(TAU*t*f*3+.6)*.3; } return loop(sat(bq(b,'lp',620),1.4),.3); },
  depart:()=>{ const s=3.4,b=buf(s); let p=0; for(let i=0;i<b.length;i++){ const t=i/SR, g=t<.7?0:(t-.7)%.95/.95, f=26+(t<.7?t*18:12+g*34)+t*3; p+=f/SR; const c=p%1; b[i]=(Math.exp(-c*6)*nz()*.8+Math.sin(TAU*p*2)*.6+Math.sin(TAU*p*3)*.35+Math.sin(TAU*p*4)*.2)*(.6+.4*g); } bq(b,'lp',900); const o=hold(sat(b,1.5),.12,1.3); return add(o,env(bq(noise(.4),'hp',1600),.01,.09),.05,.35); },
  brake:()=>mix(1.1,[env(bq(noise(.8),'hp',1500),.02,.16),0,.7],[env(bq(noise(.4),'bp',2600,2),.01,.06),.45,.6],[env(bq(brown(.5),'lp',200),.01,.12),.0,1.1]),
  door:()=>mix(.5,[env(bq(brown(.4),'lp',420),.001,.05),0,1.6],[env(bq(noise(.1),'bp',1900,1.5),.001,.015),.0,.5],[env(bq(brown(.3),'lp',300),.001,.05),.2,1.2]),
  heli:()=>{ const s=2,b=buf(s),n=bq(noise(s),'lp',900),r=22; for(let i=0;i<b.length;i++){ const t=i/SR,c=(t*r)%1, e=Math.exp(-c*5.5)+.25; b[i]=n[i]*e*1.2+Math.sin(TAU*t*r*2)*Math.exp(-c*3)*.9+Math.sin(TAU*t*1850)*.035+Math.sin(TAU*t*2775)*.02; } return loop(b,.25); },
  boat:()=>loop(bq(mix(3,[brown(3),0,1.6],[osc(3,48,[1,.7,.4,.3]),0,.25]),'lp',500),.4),
  /* --- Einsatzstelle (Schleifen) --- */
  fire:()=>{ const s=6,b=bq(brown(s),'lp',700); for(let i=0;i<b.length;i++) b[i]*=1.1+.35*Math.sin(i/SR*2.1)+.2*Math.sin(i/SR*5.3); for(let k=0;k<150;k++){ const c=env(bq(noise(.03+rnd()*.03),'bp',900+rnd()*3600,1.1),.0006,.003+rnd()*.007); add(b,c,rnd()*(s-.1),.3+rnd()*1.1); } return loop(b,.6); },
  pump:()=>loop(bq(mix(3,[osc(3,t=>74+Math.sin(t*3)*.8,[1,.6,.5,.35,.3,.2]),0,.35],[bq(noise(3),'bp',1100,.8),0,.35]),'lp',2200),.4),
  saw:()=>{ const s=1.9,b=osc(s,t=>150+90*Math.sin(Math.min(1,t/.4)*1.57)+8*Math.sin(t*60),[1,.8,.7,.6,.5,.45,.4,.3]); const n=bq(noise(s),'bp',3400,1); for(let i=0;i<b.length;i++) b[i]=b[i]*.4+n[i]*.6; return hold(sat(b,1.2),.12,.35); },
  metal:()=>mix(1.3,[bell(410,1.2,.3,[[1,1,1],[1.58,.8,.8],[2.31,.6,.6],[3.7,.45,.35],[5.9,.3,.2]]),0,.8],[env(bq(brown(.3),'lp',350),.001,.06),0,1.4]),
  ekg:()=>mix(1.5,[hold(osc(.09,960),.005,.02),0,.5],[hold(osc(.09,960),.005,.02),.7,.5]),
  /* --- Wetter und Umgebung --- */
  rain:()=>{ const s=6,b=bq(bq(noise(s),'hp',700),'lp',7500); for(let i=0;i<b.length;i++) b[i]*=.42; const l=bq(brown(s),'lp',500); add(b,l,0,.5); for(let k=0;k<420;k++) add(b,env(bq(noise(.012),'bp',1800+rnd()*4500,2.5),.0004,.0025),rnd()*(s-.05),.25+rnd()*.6); return loop(b,.8); },
  storm:()=>{ const s=9,n=noise(s),o=buf(s); const a=bq(n.slice(),'bp',420,1.1), c=bq(n.slice(),'bp',900,2.2); for(let i=0;i<o.length;i++){ const t=i/SR, g=.55+.3*Math.sin(TAU*t/9)+.25*Math.sin(TAU*t/3+1)+.12*Math.sin(TAU*t/1.5); o[i]=a[i]*g+c[i]*g*g*.6; } return loop(o,1.2); },
  thunder:()=>{ const s=6.5,o=buf(s); add(o,env(bq(noise(.5),'hp',500),.001,.07),0,.8); for(let k=0;k<9;k++){ const b=env(bq(brown(2.6),'lp',90+rnd()*160),.03+rnd()*.1,.35+rnd()*.7); add(o,b,.03+k*.33*rnd()*1.7,1.6-.12*k); } return sat(env(o,.001,2.4,1),1.2); },
  thunder_far:()=>{ const s=6,o=buf(s); for(let k=0;k<8;k++) add(o,env(bq(brown(2.6),'lp',70+rnd()*70),.2+rnd()*.3,.6+rnd()*.6),k*.4*rnd()*1.6,1.3); return hold(o,.2,1.5); },
  city:()=>{ const s=12,b=bq(brown(s),'lp',380); for(let k=0;k<5;k++){ const d=2.6+rnd()*2,p=bq(noise(d),'bp',500+rnd()*500,.7); for(let i=0;i<p.length;i++){ const t=i/p.length*2-1; p[i]*=Math.exp(-t*t*7); } add(b,p,rnd()*(s-d),.22+rnd()*.2); } return loop(b,1.5); },
  night:()=>{ const s=6,o=bq(brown(s),'lp',260); for(let i=0;i<o.length;i++) o[i]*=.5; for(let k=0;k<3;k++){ const f=4100+k*330,r=2.1+k*.37; for(let i=0;i<o.length;i++){ const t=i/SR,c=(t*r+k*.3)%1; if(c<.42){ const q=(t*31)%1; o[i]+=Math.sin(TAU*f*t)*Math.exp(-q*3)*Math.sin(Math.PI*c/.42)*.045; } } } return loop(o,.6); },
  bird1:()=>{ const o=buf(1.6); let t=0; while(t<1.3){ const f=2600+rnd()*1900,d=.05+rnd()*.09; add(o,hold(osc(d,x=>f+900*Math.sin(x*55+rnd()*.01),[1,.08]),.008,.02),t,.35+rnd()*.4); t+=d+.02+rnd()*.12; } return o; },
  bird2:()=>{ const o=buf(1.5); for(let i=0;i<4;i++) add(o,chirp(3900-(i%2)*900,2900+(i%2)*700,.13),i*.27,.5); return o; },
  owl:()=>mix(2.2,[hold(osc(.35,t=>400-30*t,[1,.1]),.05,.1),0,.6],[hold(osc(.14,390,[1,.1]),.03,.05),.75,.5],[hold(osc(.75,t=>410+14*Math.sin(t*38)-40*t,[1,.1]),.05,.3),.95,.6]),
  bells:()=>{ const o=buf(5); for(let i=0;i<4;i++) add(o,bell(i%2?392:311,3.2,1.1,[[.5,.5,1.2],[1,1,1],[1.19,.6,.8],[1.5,.4,.6],[2,.5,.5],[2.7,.2,.3]]),i*.85,.6); return o; },
  firework:()=>{ const o=buf(2.6); add(o,chirp(700,2600,.7),0,.18); add(o,env(bq(brown(1),'lp',300),.001,.22),.8,2.2); for(let k=0;k<60;k++) add(o,env(bq(noise(.02),'bp',2500+rnd()*4000,1.4),.0005,.004),.95+rnd()*1.1,.35*rnd()); return o; },
  /* --- Spielgeschehen --- */
  done:()=>mix(1.3,[bell(659,1.1,.3),0,.6],[bell(880,1.1,.38),.11,.65]),
  done5:()=>mix(2.0,[bell(659,1.2,.32),0,.55],[bell(880,1.2,.34),.1,.55],[bell(1109,1.2,.36),.2,.55],[bell(1319,1.5,.5),.3,.65],[bell(2637,1,.25),.42,.18]),
  fail:()=>mix(1.6,[hold(osc(.3,330,[1,.6,.4,.3,.2]),.01,.05),0,.5],[hold(osc(.3,294,[1,.6,.4,.3,.2]),.01,.05),.32,.5],[hold(osc(.8,220,[1,.6,.4,.3,.2]),.01,.5),.64,.6]),
  cash:()=>mix(.9,[bell(2093,.6,.16),0,.45],[bell(2637,.7,.2),.07,.5],[env(bq(noise(.12),'hp',4500),.001,.03),0,.35],[env(bq(brown(.2),'lp',500),.001,.03),0,.7]),
  build:()=>{ const o=buf(2.2); [0,.24,.48].forEach(t=>{ add(o,bell(980,.25,.05,[[1,1,1],[1.7,.6,.6],[2.9,.4,.4]]),t,.6); add(o,env(bq(noise(.05),'bp',1500,1),.001,.012),t,1); }); const d=osc(.9,t=>170+80*Math.min(1,t*4),[1,.7,.5,.5,.4,.3]); add(o,hold(bq(d,'bp',900,.7),.08,.2),.8,.75); add(o,bell(784,.7,.25),1.72,.4); return o; },
  upgrade:()=>mix(1.7,[bell(523,.8,.2),0,.5],[bell(659,.8,.2),.1,.5],[bell(784,.8,.22),.2,.5],[bell(1047,1.3,.42),.3,.65],[env(bq(noise(.05),'bp',1500,1),.001,.012),0,.7]),
  buy:()=>{ const o=buf(2.4); for(let i=0;i<6;i++) add(o,env(bq(brown(.13),'lp',500),.01,.04),i*.11,.9); const e=buf(1.6); let p=0; for(let i=0;i<e.length;i++){ const t=i/SR; p+=(24+40*Math.exp(-((t-.25)**2)/.03))/SR; e[i]=(Math.sin(TAU*p*2)*.6+Math.sin(TAU*p*3)*.4+Math.exp(-(p%1)*6)*nz()*.7); } add(o,hold(bq(e,'lp',700),.05,.6),.68,.8); add(o,bell(2637,.5,.15),0,.2); return o; },
  sell:()=>mix(.8,[env(bq(brown(.3),'lp',400),.001,.05),0,1.2],[bell(1568,.6,.14),.08,.4],[bell(1175,.6,.16),.18,.4]),
  levelup:()=>{ const o=buf(2.4); [523,659,784,1047].forEach((f,i)=>add(o,hold(osc(i<3?.16:.9,f,[1,.55,.4,.28,.18,.1]),.012,i<3?.04:.55),i*.14,.4)); add(o,bell(2093,1.4,.5),.42,.2); return o; },
  promo:()=>{ const o=buf(2.6),B=(f,d)=>hold(osc(d,f,[1,.8,.65,.5,.35,.22,.14]),.02,d*.35); [[392,.18,0],[392,.12,.2],[523,.3,.34],[659,.22,.66],[784,1.1,.9]].forEach(([f,d,t])=>{ add(o,B(f,d),t,.32); add(o,B(f*.75,d),t,.16); }); return bq(o,'lp',5200); },
  trained:()=>mix(1.0,[bell(784,.8,.2),0,.5],[bell(988,.9,.28),.12,.55]),
  cell:()=>mix(1.5,[bell(240,1.3,.32,[[1,1,1],[1.47,.8,.8],[2.09,.7,.6],[3.4,.4,.4],[6.1,.25,.2]]),.25,.8],[env(bq(noise(.25),'bp',700,1),.1,.05),0,.6],[env(bq(brown(.4),'lp',260),.001,.08),.25,1.6]),
  /* --- Oberfläche --- */
  tap:()=>mix(.09,[env(bq(noise(.03),'bp',2100,1.4),.0005,.006),0,.9],[env(osc(.06,520),.001,.012),0,.5]),
  open:()=>env(bq(noise(.2),'bp',700,1.2,2600),.04,.06), close:()=>env(bq(noise(.17),'bp',2400,1.2,650),.02,.05),
  error:()=>mix(.4,[hold(osc(.11,196,[1,.5,.4,.3]),.005,.02),0,.6],[hold(osc(.16,175,[1,.5,.4,.3]),.005,.05),.14,.6]),
  toggle:()=>mix(.12,[env(osc(.05,880),.001,.014),0,.6],[env(osc(.06,1175),.001,.016),.04,.6])
 };
 if(REG.sfx) Object.assign(DEF,REG.sfx({buf,add,bq,noise,brown,env,hold,osc,bell,sat,loop,mix,squelch,SR,TAU}));
 /* Lautheit (RMS der lautesten 300 ms) je Geräusch, damit nichts herausknallt */
 const LOUD={alarm_big:.24,thunder:.26,thunder_far:.12,tap:.05,open:.045,close:.04,toggle:.05,fms:.07,speak:.12,rain:.10,storm:.11,city:.05,night:.035,fire:.13,engine:.11,heli:.16,bird1:.04,bird2:.035,owl:.05,horn_fw:.17,horn_rd:.15,horn_pol:.16,dispatch:.09,recall:.07,cash:.08,done:.12,done5:.14,pump:.07,ekg:.05,bells:.09,error:.08};
 const raw={}; function render(n){ if(raw[n]) return raw[n]; sd=1+[...n].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)&0x7ffffff||1; const b=DEF[n](); let dc=0; for(const x of b) dc+=x; dc/=b.length; let best=0; const w=Math.min(b.length,Math.round(.3*SR)); let e=0,pk=0; for(let i=0;i<b.length;i++){ b[i]-=dc; const x=b[i]; e+=x*x; if(i>=w) e-=b[i-w]*b[i-w]; if(i>=w-1) best=Math.max(best,e/w); pk=Math.max(pk,Math.abs(x)); } let g=(LOUD[n]||.12)/(Math.sqrt(best)||1); g=Math.min(g,.95/(pk||1)); for(let i=0;i<b.length;i++) b[i]*=g; return raw[n]=b; }

 /* ---------- Wiedergabe ---------- */
 let ac=null, out=null, ch={}, rev=null, loops={}, bufs={}, last={}, log=[];
 const VOL={alarm:.9,siren:.55,env:.6,ui:.5};
 const CH={alarm_fw:'alarm',alarm_ff:'alarm',alarm_rd:'alarm',alarm_pol:'alarm',alarm_big:'alarm',alarm_event:'alarm',worse:'alarm',speak:'alarm',fms:'ui',horn_fw:'siren',horn_rd:'siren',horn_pol:'siren'};
 const ENV=['engine','depart','brake','door','heli','boat','fire','pump','saw','metal','ekg','rain','storm','thunder','thunder_far','city','night','bird1','bird2','owl','bells','firework']; const chan=n=>CH[n]||(/^alarm_/.test(n)?'alarm':/^horn_/.test(n)?'siren':0)||(ENV.includes(n)?'env':'ui');
 const set=()=>typeof G!=='undefined'&&G.S?G.S.settings:null; const vol=c=>{ const s=set(); return (s&&s.vol&&s.vol[c]!=null?s.vol[c]:VOL[c]); };
 const on=c=>{ const s=set(); return !s||(s.sound!==false&&(c!=='siren'||s.siren!==false)); };
 function ctx(){ if(!ac){ const A=window.AudioContext||window.webkitAudioContext; if(!A) return null; ac=new A(); out=ac.createDynamicsCompressor(); out.threshold.value=-14; out.ratio.value=5; out.connect(ac.destination); rev=ac.createConvolver(); const n=Math.round(ac.sampleRate*1.5), r=ac.createBuffer(2,n,ac.sampleRate); for(let c=0;c<2;c++){ const d=r.getChannelData(c); let y=0; for(let i=0;i<n;i++){ y+=((Math.random()*2-1)*Math.pow(1-i/n,3.2)-y)*.45; d[i]=y*.5; } } rev.buffer=r; const rg=ac.createGain(); rg.gain.value=.5; rev.connect(rg).connect(out); for(const c in VOL){ ch[c]=ac.createGain(); ch[c].connect(out); } volumes(); } if(ac.state==='suspended'&&!document.hidden) ac.resume(); return ac; }
 function volumes(){ if(ac) for(const c in VOL) ch[c].gain.value=on(c)?vol(c)*1.5:0; }
 function buffer(n){ if(!bufs[n]){ const d=render(n), b=ac.createBuffer(1,d.length,SR); b.getChannelData(0).set(d); bufs[n]=b; } return bufs[n]; }
 const WET={alarm_fw:.35,alarm_big:.4,horn_fw:.35,horn_rd:.35,horn_pol:.35,thunder:.3,bells:.5,owl:.5,promo:.25,levelup:.2,cell:.35,metal:.3,firework:.3};
 /* o: gain, pan (−1…1), rate, gap (Mindestabstand in ms), delay (s) */
 function play(n,o={}){ const c=chan(n); if(!DEF[n]||!on(c)||(typeof document!=='undefined'&&document.hidden)) return false; const t=performance.now(); if(t-(last[n]||-1e9)<(o.gap??120)) return false; last[n]=t; log.push(n); if(log.length>80) log.shift(); try{ if(!ctx()) return false; const s=ac.createBufferSource(); s.buffer=buffer(n); if(o.rate) s.playbackRate.value=o.rate; const g=ac.createGain(); g.gain.value=o.gain??1; let e=s.connect(g); if(o.pan&&ac.createStereoPanner){ const p=ac.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,o.pan)); e=e.connect(p); } e.connect(ch[c]); if(WET[n]){ const w=ac.createGain(); w.gain.value=WET[n]*(on(c)?vol(c):0); e.connect(w).connect(rev); } s.start(ac.currentTime+(o.delay||0)); if(o.dur){ g.gain.setValueAtTime(o.gain??1,ac.currentTime+o.dur-.25); g.gain.linearRampToValueAtTime(0,ac.currentTime+o.dur); s.loop=true; s.stop(ac.currentTime+o.dur+.05); } return true; }catch(e){ return false; } }
 /* Schleife weich ein- und ausblenden; key erlaubt mehrere gleichzeitige Martinshörner */
 function level(key,n,gain,pan=0,rate=1){ const c=chan(n); if(!on(c)) gain=0; let l=loops[key]; if(gain<.004){ if(l){ l.g.gain.setTargetAtTime(0,ac.currentTime,.25); const s=l.s; setTimeout(()=>{ try{ s.stop(); }catch(e){} },1300); delete loops[key]; } return; } if(!ac||ac.state!=='running') return; if(!l){ const s=ac.createBufferSource(); s.buffer=buffer(n); s.loop=true; const g=ac.createGain(); g.gain.value=0; const p=ac.createStereoPanner?ac.createStereoPanner():null; let e=s.connect(g); if(p) e=e.connect(p); e.connect(ch[c]); if(WET[n]){ const w=ac.createGain(); w.gain.value=WET[n]*.6; e.connect(w).connect(rev); } s.start(0,Math.random()*(n.startsWith('horn')?0:s.buffer.duration)); l=loops[key]={s,g,p,n}; log.push('loop:'+n); } l.g.gain.setTargetAtTime(gain,ac.currentTime,.35); if(l.p) l.p.pan.setTargetAtTime(Math.max(-1,Math.min(1,pan)),ac.currentTime,.3); l.s.playbackRate.setTargetAtTime(rate,ac.currentTime,.4); }
 function stopLoops(){ for(const k of Object.keys(loops)) level(k,loops[k].n,0); }

 /* ---------- Klangkulisse aus dem, was auf der Karte zu sehen ist ---------- */
 let nextBird=0, prev=new Map(), nextFx=0;
 function scene(){ const S=typeof G!=='undefined'&&G.S; if(!S||!ac||ac.state!=='running'||!document.body.classList.contains('ingame')||G.paused){ if(ac&&Object.keys(loops).length) stopLoops(); return; } const map=M.map; if(!map||!map.getZoom) return; const z=map.getZoom(), c=map.getCenter(), W=map.getCanvas?map.getCanvas().clientWidth||400:400; const near=Math.max(0,Math.min(1,(z-12.6)/3.2)), mpp=78271.5*Math.cos(c.lat*Math.PI/180)/Math.pow(2,z), br=(map.getBearing?map.getBearing():0)*Math.PI/180, kx=111320*Math.cos(c.lat*Math.PI/180);
  const at=ll=>{ const dx=(ll[0]-c.lng)*kx, dy=(ll[1]-c.lat)*110570, sx=(dx*Math.cos(br)-dy*Math.sin(br))/mpp, d=Math.hypot(dx,dy)/mpp; return {d,g:Math.pow(Math.max(0,1-d/(W*1.5)),1.6),p:sx/(W*.7)}; }; const w=M.world||{vehicles:[],fires:[]};
  /* höchstens zwei Martinshörner gleichzeitig, sonst wird es Brei */
  const sir=w.vehicles.filter(v=>v.moving&&v.ref&&G.sig(v.ref)&&G.VT[v.type].org&&!/Hubschrauber|TH$/i.test(v.type)).map(v=>Object.assign(at(v.ref.ll),{v})).filter(x=>x.g>.02).sort((a,b)=>b.g-a.g); const use={}; for(const x of sir){ const o=G.VT[x.v.type].org; if(!use[o]&&Object.keys(use).length<2) use[o]=x; } for(const o of Object.keys(REG.orgs)) level('horn_'+o,REG.horn?REG.horn(o):'horn_'+o,use[o]?use[o].g*near*(.35+.65*near)*.8:0,use[o]?use[o].p:0,use[o]?1+.015*Math.sin(performance.now()/2300):1);
  const mv=w.vehicles.filter(v=>v.moving&&v.ref).map(v=>Object.assign(at(v.ref.ll),{v})); const he=mv.filter(x=>/hubschrauber|TH$/i.test(x.v.type)).sort((a,b)=>b.g-a.g)[0], en=mv.filter(x=>x!==he).sort((a,b)=>b.g-a.g)[0]; level('heli','heli',he?he.g*near:0,he?he.p:0); level('engine','engine',en&&z>15.2?en.g*Math.min(1,(z-15.2)/1.6)*.7:0,en?en.p:0,1.1+.12*Math.sin(performance.now()/1700));
  const fi=(w.fires||[]).map(f=>Object.assign(at(f.ll),{f})).sort((a,b)=>b.g*b.f.power-a.g*a.f.power)[0]; level('fire','fire',fi&&z>13.6?fi.g*(.3+.7*fi.f.power)*near:0,fi?fi.p:0); level('pump','pump',fi&&z>15&&fi.f.power<.99?fi.g*near*.7:0,fi?fi.p:0);
  const wx=REG.wxAs&&REG.wxAs[S.weather.k]||S.weather.k, dk=G.daylight(), h=G.gdate().getHours(), mo=G.gdate().getMonth(); level('rain','rain',({regen:.7,gewitter:1,sturm:.8}[wx]||0)*(.45+.55*near)); level('storm','storm',{sturm:1,gewitter:.4,schnee:.25}[wx]||0); level('city','city',near*(dk.night?.35:1)*G.traffic().f<.01?0:near*(dk.night?.35:h>=6&&h<20?1:.6)); level('night','night',dk.night&&mo>3&&mo<9&&!/regen|gewitter|sturm/.test(wx)?near:0);
  const t=performance.now(); if(t>nextBird){ nextBird=t+5000+Math.random()*13000; if(near>.35&&!/regen|gewitter|sturm|schnee/.test(wx)){ const p=Math.random()*1.6-.8; if(dk.night){ if(Math.random()<.35) play('owl',{pan:p,gain:near*.7}); } else if(h<19) play(Math.random()<.6?'bird1':'bird2',{pan:p,gain:near*(mo>1&&mo<9?1:.4),rate:.9+Math.random()*.25}); } if(!dk.night&&S.poi&&G.gdate().getMinutes()<6&&w.places&&w.places.some(q=>q.kind==='kirche'&&at(q.ll).g>.3)) play('bells',{gain:near*.7,gap:240000}); if(G.activeEvents().some(e=>e.id==='silvester')&&dk.night) for(let i=0;i<3;i++) play('firework',{gap:0,delay:i*.7+Math.random(),pan:Math.random()*2-1,gain:.4+.4*Math.random(),rate:.85+Math.random()*.3}); }
  /* Ankunft, Arbeiten an der Einsatzstelle */
  const cur=new Map(); for(const v of w.vehicles) if(v.ref) cur.set(v.id,v.scene!=null?4:1); for(const v of w.vehicles) if(v.scene!=null&&prev.get(v.id)===1){ const a=at(v.ref.ll); if(a.g*near>.05){ play(/hubschrauber|TH$/i.test(v.type)?'door':'brake',{gain:a.g*near,pan:a.p,gap:700}); play('door',{gain:a.g*near*.8,pan:a.p,delay:1,gap:900}); } } prev=cur;
  if(t>nextFx){ nextFx=t+3500+Math.random()*6000; const m=S.missions.filter(m=>m.work&&!m.done).map(m=>Object.assign(at(m.ll),{m})).filter(x=>x.g*near>.15).sort((a,b)=>b.g-a.g)[0]; if(m){ const k=REG.fx?REG.fx(m.m):m.m.org==='rd'?'ekg':m.m.org==='fw'&&/^(TH|VU)/.test(m.m.kw)?(Math.random()<.5?'saw':'metal'):m.m.org==='pol'?'fms':null; if(k) play(k,{gain:m.g*near*.7,pan:m.p}); } } }
 if(typeof document!=='undefined'){ document.addEventListener('visibilitychange',()=>{ if(!ac) return; document.hidden?ac.suspend():ac.resume(); }); addEventListener('pointerdown',()=>{ try{ ctx(); }catch(e){} },{passive:true}); setInterval(()=>{ try{ scene(); }catch(e){} },350); }
 return {play,level,render,volumes,names:()=>Object.keys(DEF),SR,VOL,vol,chan,log,get loops(){return Object.keys(loops)},get ctx(){return ac}};
})();
