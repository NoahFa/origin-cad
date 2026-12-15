/* Origin CAD – 3D-Modus: Körper frei im Raum zusammensetzen.
   Ein Körper ist ein Quader oder eine hochgezogene Kontur aus der Zeichnung. Er hat eine Grundfläche (lokal X/Y, 0…L / 0…B),
   eine Höhe H (lokal Z) und eine Lage im Raum: o = Ursprung, u/v = Richtung der lokalen X/Y-Achse (nur 90°-Schritte), Höhe läuft in u×v.
   Raum: X = Breite, Y = Tiefe (vorn = 0), Z = Höhe. Daten liegen in der Zeichnung unter S.raum. */
window.RAUM=(()=>{
const A=window.__cad.kp,$=id=>document.getElementById(id),S=()=>window.__cad.S;
/* Geladenes 3D-Modell prüfen */
const AXV=v=>Array.isArray(v)&&v.length===3&&v.every(x=>x===0||x===1||x===-1)&&Math.abs(v[0])+Math.abs(v[1])+Math.abs(v[2])===1;
function clean(o){if(!o||typeof o!=='object'||!Array.isArray(o.bodies))return null;const fin=(v,lo=-1e6,hi=1e6)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi,P2=p=>Array.isArray(p)&&p.length===2&&fin(p[0])&&fin(p[1]);
 const KND=['box','sph','cyl','cone','tor','plane','ext','mesh'],MATS=window.KORPUS?window.KORPUS.MATS:[['']],out=[];let id=1;
 let gpts=100000,gtri=MAXTRI_ALL,gcut=100000;/* gcut: Punkte aller Fräsungen zusammen *//* Punkte aller Formteile zusammen – mehr macht den 3D-Modus zäh */
 let round=0,holesCut=0;const ROUND=['sph','cyl','cone','tor'];
 for(const b of o.bodies.slice(0,5000)){if(!b||typeof b!=='object'||!KND.includes(b.kind))continue;if(ROUND.includes(b.kind)&&++round>MAXROUND)continue;if(![b.L,b.B,b.H].every(v=>fin(v,0,1e5)))continue;if(!(Array.isArray(b.o)&&b.o.length===3&&b.o.every(v=>fin(v))))continue;
  const u=AXV(b.u)?[...b.u]:[1,0,0],v=AXV(b.v)&&Math.abs(u[0]*b.v[0]+u[1]*b.v[1]+u[2]*b.v[2])<0.5?[...b.v]:(u[2]?[1,0,0]:[0,0,1]);
  const n={id:id++,name:typeof b.name==='string'&&b.name.trim()?b.name.slice(0,60):'Körper',kind:b.kind,L:b.L,B:b.B,H:b.H,o:[...b.o],u,v,mat:MATS.some(m=>m[0]===b.mat)?b.mat:''};
  if(b.kind==='box'&&b.rnd&&typeof b.rnd==='object'&&fin(b.rnd.r,0.1,1e4)&&typeof b.rnd.e==='string'&&/^[fblr]{1,4}$/.test(b.rnd.e))n.rnd={r:b.rnd.r,e:[...new Set(b.rnd.e)].join(''),...(b.rnd.u===1?{u:1}:{}),...(b.rnd.f===1?{f:1}:{})};if(b.kind==='box'&&fin(b.rv,0.1,1e4))n.rv=b.rv;if(Array.isArray(b.src2d)&&b.src2d.length===2&&b.src2d.every(x=>fin(x)))n.src2d=[...b.src2d];
  if(Array.isArray(b.cuts)&&(b.kind==='box'||b.kind==='ext')){let bud=gcut;const R2=r=>Array.isArray(r)&&r.length>2&&r.length<=bud&&r.every(P2)&&(bud-=r.length)>=0;n.cuts=b.cuts.slice(0,50).filter(c=>c&&fin(c.d,0.01,1e4)&&Array.isArray(c.polys)).map(c=>({d:c.d,g:c.g?1:0,polys:c.polys.slice(0,2000).filter(pg=>pg&&R2(pg.outer)&&Array.isArray(pg.holes)&&pg.holes.length<=2000&&pg.holes.every(R2)).map(pg=>({outer:pg.outer.map(p=>[...p]),holes:pg.holes.map(h=>h.map(p=>[...p]))}))})).filter(c=>c.polys.length);gcut=Math.max(0,bud);if(!n.cuts.length)delete n.cuts}if(fin(b.D2,0,1e5))n.D2=b.D2;if(b.rod)n.rod=1;if(Array.isArray(b.tint)&&b.tint.length===3&&b.tint.every(x=>fin(x,0,2)))n.tint=[...b.tint];
  if(b.kind==='mesh'){const m=b.mesh;if(!m||!Array.isArray(m.v)||m.v.length<9||m.v.length%9||m.v.length/9>Math.min(MAXTRI,gtri)||![m.L0,m.B0,m.H0].every(x=>fin(x,0,1e5))||!m.v.every(x=>fin(x,-1e5,1e5)))continue;gtri-=m.v.length/9;n.mesh={v:m.v.slice(),L0:m.L0,B0:m.B0,H0:m.H0}}
  if(b.kind==='ext'){const pl=b.poly;if(!pl||!Array.isArray(pl.outer)||pl.outer.length<3||pl.outer.length>Math.min(50000,gpts)||!pl.outer.every(P2))continue;let bud=Math.min(50000,gpts)-pl.outer.length;n.poly={outer:pl.outer.map(p=>[...p]),holes:(Array.isArray(pl.holes)?pl.holes:[]).slice(0,300).filter(h=>Array.isArray(h)&&h.length>2&&h.length<=bud&&h.every(P2)&&(bud-=h.length)>=0).map(h=>h.map(p=>[...p]))};holesCut+=(Array.isArray(pl.holes)?pl.holes.length:0)-n.poly.holes.length;gpts-=n.poly.outer.length+n.poly.holes.reduce((s,h)=>s+h.length,0)}
  out.push(n)}
 {const lost=o.bodies.length-out.length;if(lost>0||holesCut>0)setTimeout(()=>A.log(`3D-Modus: ${lost>0?lost+' Körper':''}${lost>0&&holesCut>0?' und ':''}${holesCut>0?holesCut+' Löcher':''} weggelassen (zu viele oder fehlerhaft).`,'e'),0)}
 return{bodies:out,nid:id}}
/* Obergrenzen, damit der 3D-Modus flüssig bleibt (gleich beim Anlegen und beim Laden) */
const MAXTRI=40000,MAXTRI_ALL=80000,MAXROUND=500,MAXHOLES=300,MAXPTS=50000,MAXALL=100000,extPts=b=>b.poly.outer.length+b.poly.holes.reduce((s,h)=>s+h.length,0);
const R=()=>{const s=S();if(!s.raum)s.raum={bodies:[],nid:1};return s.raum};
const num=v=>Math.round(v*100)/100,de=v=>String(num(v)).replace('.',',');
/* Zahl aus einem Feld – rechnen wie in der Befehlszeile (720-2*19), Komma als Dezimalzeichen */
const pnum=s=>{s=String(s).trim().replace(/,/g,'.');if(!s)return null;const v=A.ev?A.ev(s):parseFloat(s);return typeof v==='number'&&isFinite(v)?v:null};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let V=null,selId=null,showDims=true,bound=false;const meshCache=new Map();
const body=id=>R().bodies.find(b=>b.id===id);
const wOf=b=>cross(b.u,b.v);
/* umschließender Quader im Raum: [x0,y0,z0,x1,y1,z1] */
function box(b){const w=wOf(b),m=[1e12,1e12,1e12,-1e12,-1e12,-1e12];for(const x of[0,b.L])for(const y of[0,b.B])for(const z of[0,b.H])for(let i=0;i<3;i++){const val=b.o[i]+b.u[i]*x+b.v[i]*y+w[i]*z;m[i]=Math.min(m[i],val);m[i+3]=Math.max(m[i+3],val)}return m}
function boxAll(list){const m=[1e12,1e12,1e12,-1e12,-1e12,-1e12];for(const b of list){const q=box(b);for(let i=0;i<3;i++){m[i]=Math.min(m[i],q[i]);m[i+3]=Math.max(m[i+3],q[i+3])}}return list.length?m:[0,0,0,600,400,400]}
const moveBy=(b,d)=>{b.o=add(b.o,d).map(num)};
function newBody(o){const r=R(),b=Object.assign({id:r.nid++,name:'Körper',kind:'box',L:600,B:400,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0],mat:''},o);r.bodies.push(b);return b}
/* um eine Raumachse 90° drehen, Mitte bleibt stehen */
function rotate(b,ax){const c0=box(b),c=[(c0[0]+c0[3])/2,(c0[1]+c0[4])/2,(c0[2]+c0[5])/2],f=p=>ax===0?[p[0],-p[2],p[1]]:ax===1?[p[2],p[1],-p[0]]:[-p[1],p[0],p[2]];
 b.u=f(b.u);b.v=f(b.v);b.o=add(c,f(sub(b.o,c))).map(num);const n=box(b);/* auf den Boden und an die alte Ecke setzen */moveBy(b,[c0[0]-n[0],c0[1]-n[1],c0[2]-n[2]])}
/* ----- Modell für den Betrachter ----- */
/* Grundkörper: Maße stecken in L/B/H (Kugel L=B=H=Ø · Zylinder/Kegel L=B=Ø, H · Torus L=B=Außen-Ø, H=Rohr-Ø · Ebene H=0) */
const KINDS={box:'Quader',sph:'Kugel',cyl:'Zylinder',cone:'Kegel',tor:'Torus',plane:'Ebene',ext:'Formteil',mesh:'Freiform'};
const circle=(cx,cy,r,n=48)=>Array.from({length:n},(_,i)=>[cx+r*Math.cos(i*2*Math.PI/n),cy+r*Math.sin(i*2*Math.PI/n)]);
/* STL-Modell: Dreiecke liegen in eigenen Maßen (L0×B0×H0) und werden auf L×B×H gestreckt; Flächennormalen neu berechnet */
const stlCache=new Map();
function meshTris(b){const m=b.mesh,key=b.id+'|'+[b.L,b.B,b.H,m.v.length].join('|');if(stlCache.has(key))return stlCache.get(key);if(stlCache.size>50)stlCache.clear();
 const sx=m.L0?b.L/m.L0:1,sy=m.B0?b.B/m.B0:1,sz=m.H0?b.H/m.H0:1,v=m.v,T=new Array(v.length*2);let k=0;
 for(let i=0;i<v.length;i+=9){const a=[v[i]*sx,v[i+1]*sy,v[i+2]*sz],c=[v[i+3]*sx,v[i+4]*sy,v[i+5]*sz],d=[v[i+6]*sx,v[i+7]*sy,v[i+8]*sz],e1=sub(c,a),e2=sub(d,a);let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l);for(const p of[a,c,d]){T[k++]=p[0];T[k++]=p[1];T[k++]=p[2];T[k++]=n[0];T[k++]=n[1];T[k++]=n[2]}}
 stlCache.set(key,T);return T}
/* STL lesen (binär oder Text), Maße in mm */
function parseSTL(buf){const u8=new Uint8Array(buf),dv=new DataView(buf),out=[];
 if(buf.byteLength>=84){const n=dv.getUint32(80,true);if(84+50*n===buf.byteLength){if(n>MAXTRI)throw new Error(`Das Modell hat ${n} Dreiecke – höchstens ${MAXTRI} gehen in den 3D-Modus. Bitte vereinfacht (weniger fein) speichern.`);for(let i=0;i<n;i++){const o=84+50*i+12;for(let j=0;j<9;j++)out.push(dv.getFloat32(o+4*j,true))}return out}}
 const txt=new TextDecoder().decode(u8.subarray(0,Math.min(u8.length,64e6)));if(!/^\s*solid/i.test(txt)||!/facet/i.test(txt))throw new Error('Das ist keine lesbare STL-Datei.');
 const re=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi;let m;while((m=re.exec(txt))){out.push(+m[1],+m[2],+m[3]);if(out.length>MAXTRI*9)throw new Error(`Das Modell hat mehr als ${MAXTRI} Dreiecke – bitte vereinfacht speichern.`)}if(out.length<9||out.length%9)throw new Error('In der STL-Datei wurden keine Dreiecke gefunden.');return out}
async function addSTL(f){let v;try{v=parseSTL(await f.arrayBuffer())}catch(err){msg(err.message||'STL-Datei konnte nicht gelesen werden.');return}
 if(!v.every(Number.isFinite)){msg('Die STL-Datei enthält ungültige Zahlen.');return}
 const used=R().bodies.filter(b=>b.kind==='mesh').reduce((s,b)=>s+b.mesh.v.length/9,0);if(used+v.length/9>MAXTRI_ALL){msg(`Zu viele Dreiecke im 3D-Modus (zusammen höchstens ${MAXTRI_ALL}).`);return}
 const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(let i=0;i<v.length;i++){const a=i%3;if(v[i]<mn[a])mn[a]=v[i];if(v[i]>mx[a])mx[a]=v[i]}const L0=mx[0]-mn[0],B0=mx[1]-mn[1],H0=mx[2]-mn[2];
 if(!(Math.max(L0,B0,H0)>0)||Math.max(L0,B0,H0)>1e5){msg('Das Modell ist leer oder größer als 100 m.');return}
 const loc=v.map((x,i)=>num(x-mn[i%3])),name=(f.name||'STL').replace(/\.stl$/i,'').slice(0,60)||'STL';let b;
 A.commit(()=>{const alt=[...R().bodies];b=newBody({name,kind:'mesh',L:num(L0)||0.01,B:num(B0)||0.01,H:num(H0)||0.01,o:[0,0,0],mesh:{v:loc,L0:num(L0)||0.01,B0:num(B0)||0.01,H0:num(H0)||0.01}});if(alt.length){const m=boxAll(alt);moveBy(b,[m[3]+50,m[1],0])}selId=b.id});
 refresh();ensureVisible(b);msg(`STL eingefügt: ${name} – ${de(L0)} × ${de(B0)} × ${de(H0)} mm, ${v.length/9} Dreiecke. Maße unter „Objektinfo“ änderbar.`)}
/* ----- Boolesche Operationen: jeden Körper als geschlossene Dreiecksfläche in Weltkoordinaten ----- */
function worldTris(b){const w=wOf(b),W=p=>[b.o[0]+b.u[0]*p[0]+b.v[0]*p[1]+w[0]*p[2],b.o[1]+b.u[1]*p[0]+b.v[1]*p[1]+w[1]*p[2],b.o[2]+b.u[2]*p[0]+b.v[2]*p[1]+w[2]*p[2]],out=[];
 const fix=(a,c,d,n)=>{const g=cross(sub(c,a),sub(d,a));return dot(g,n)<0?[a,d,c]:[a,c,d]};
 if(b.cuts&&b.cuts.length&&(b.kind==='box'||b.kind==='ext')){const w2=wOf(b),W2=p=>[b.o[0]+b.u[0]*p[0]+b.v[0]*p[1]+w2[0]*p[2],b.o[1]+b.u[1]*p[0]+b.v[1]*p[1]+w2[1]*p[2],b.o[2]+b.u[2]*p[0]+b.v[2]*p[1]+w2[2]*p[2]];return sectionTris(b).map(t=>t.map(W2))}
 if(b.kind==='mesh'){const T=meshTris(b);for(let i=0;i<T.length;i+=18)out.push([W([T[i],T[i+1],T[i+2]]),W([T[i+6],T[i+7],T[i+8]]),W([T[i+12],T[i+13],T[i+14]])]);return out}
 if(b.kind==='sph'||b.kind==='cone'||b.kind==='tor'||roundish(b)){const T=b.kind==='box'?roundBoxTris(b):trisOf(b);for(let i=0;i<T.length;i+=18){const P=[0,6,12].map(k=>[T[i+k],T[i+k+1],T[i+k+2]]),n=[T[i+3]+T[i+9]+T[i+15],T[i+4]+T[i+10]+T[i+16],T[i+5]+T[i+11]+T[i+17]];out.push(fix(...P,n).map(W))}return out}
 if(!(b.H>0.01))throw new Error('Eine flache Fläche hat kein Volumen – erst mit Drücken/Ziehen (P) hochziehen.');
 const poly=b.kind==='ext'?b.poly:b.kind==='cyl'?{outer:circle(b.L/2,b.B/2,b.L/2),holes:[]}:{outer:[[0,0],[b.L,0],[b.L,b.B],[0,b.B]],holes:[]},H=b.H;
 const ar=r=>{let s=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];s+=p[0]*q[1]-q[0]*p[1]}return s/2},ori=(r,ccw)=>(ar(r)>0)===ccw?r:[...r].reverse();
 const rings=[ori(poly.outer,true),...poly.holes.map(h=>ori(h,false))],flat=[],hi=[];let k=0;for(let i=0;i<rings.length;i++){if(i)hi.push(k);for(const p of rings[i]){flat.push(p[0],p[1]);k++}}
 const pts=rings.flat(),idx=window.earcut(flat,hi,2);
 for(let i=0;i<idx.length;i+=3){const a=pts[idx[i]],c=pts[idx[i+1]],d=pts[idx[i+2]];out.push(fix([a[0],a[1],H],[c[0],c[1],H],[d[0],d[1],H],[0,0,1]).map(W));out.push(fix([a[0],a[1],0],[c[0],c[1],0],[d[0],d[1],0],[0,0,-1]).map(W))}
 for(const r of rings)for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],n=[q[1]-p[1],-(q[0]-p[0]),0];const a=[p[0],p[1],0],c=[q[0],q[1],0],d=[q[0],q[1],H],e=[p[0],p[1],H];out.push(fix(a,c,d,n).map(W),fix(a,d,e,n).map(W))}
 return out}
/* Freiform-Körper (STL, Boolesche Operation) in seine getrennten Teile zerlegen: Dreiecke mit gemeinsamen Ecken gehören zusammen */
function meshFromWorld(tris,base){const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(const t of tris)for(const p of t)for(let i=0;i<3;i++){if(p[i]<mn[i])mn[i]=p[i];if(p[i]>mx[i])mx[i]=p[i]}
 const L0=num(mx[0]-mn[0])||0.01,B0=num(mx[1]-mn[1])||0.01,H0=num(mx[2]-mn[2])||0.01,v=[];for(const t of tris)for(const p of t)for(let i=0;i<3;i++)v.push(num(p[i]-mn[i]));
 return newBody({...base,kind:'mesh',L:L0,B:B0,H:H0,o:mn.map(num),u:[1,0,0],v:[0,1,0],mesh:{v,L0,B0,H0}})}
function splitSel(){const b=body(selId);if(!b||b.kind!=='mesh'){status('Zerlegen geht bei Freiform-Körpern (STL oder Ergebnis einer Booleschen Operation).');return}
 const T=worldTris(b),par=T.map((_,i)=>i),f=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x},seen=new Map();
 T.forEach((t,i)=>{for(const p of t){const k=p.map(x=>Math.round(x*100)).join(',');if(seen.has(k)){const a=f(i),c=f(seen.get(k));if(a!==c)par[a]=c}else seen.set(k,i)}});
 const g=new Map();T.forEach((t,i)=>{const r=f(i);if(!g.has(r))g.set(r,[]);g.get(r).push(t)});
 if(g.size<2){status('Dieser Körper besteht nur aus einem zusammenhängenden Teil – zum Aufteilen „Abziehen …“ oder „Schnittmenge …“ verwenden.');return}
 if(g.size>500){status(`Das wären ${g.size} Teile – zu viele (höchstens 500).`);return}
 const groups=[...g.values()].sort((a,c)=>c.length-a.length);let first=null;
 A.commit(()=>{const r=R();r.bodies=r.bodies.filter(x=>x!==b);groups.forEach((tr,i)=>{const n=meshFromWorld(tr,{name:`${b.name} – Teil ${i+1}`.slice(0,60),mat:b.mat||''});if(!first)first=n})});
 selId=first.id;refresh();status(`In ${groups.length} Einzelteile zerlegt – jedes ist jetzt ein eigener Körper (Gliederung rechts). Rückgängig mit Strg+Z.`)}
const inP=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],q=r[j];if((a[1]>p[1])!==(q[1]>p[1])&&p[0]<(q[0]-a[0])*(p[1]-a[1])/(q[1]-a[1])+a[0])c=!c}return c};
/* Tiefe der Tasche (ab Oberkante) an einer Stelle des Körpers, in seinen eigenen Maßen */
const floorAt=(b,p)=>(b.cuts||[]).filter(c=>!c.g&&c.polys.some(pg=>inP(p,pg.outer)&&!pg.holes.some(h=>inP(p,h)))).reduce((s,c)=>Math.max(s,c.d),0);
const cutP={mode:'tasche',d:6,w:1,open:false};
/* Fräsungen kennen nur die rundum gerundete Oberkante */
const rndCutOk=q=>!q||!q.u&&!q.f&&q.e.length===4;
const isFlat=b=>Math.abs(b.u[0]-1)<1e-9&&Math.abs(b.v[1]-1)<1e-9;
/* ----- Aus der Zeichnung in den gewählten Körper fräsen: Tasche oder Gravur, von oben ----- */
/* 3D → 2D: flach liegendes Teil (Quader/Formteil) als Zeichnung – Außenkontur ganz durch (Stärke + 0,5), Löcher innen durch, Fräsungen als Taschen mit ihrer Tiefe */
function toDrawing2D(){const b=body(selId);if(!b||!['box','ext'].includes(b.kind)||!isFlat(b)){status('Erst einen flach liegenden Quader oder ein Formteil wählen.');return}
 const H=b.H,cd=num(H+0.5),ly='Aus 3D',es=[],P=pts=>pts.map(q=>[num(q[0]),num(q[1])]),bp=basePoly(b),bb=A.bbox(S().ents.filter(e=>e.t!=='xline')),dx=bb?bb[2]+100:0,dy=bb?bb[1]:0,mv=pts=>P(pts).map(q=>[num(q[0]+dx),num(q[1]+dy)]);
 const outer=bp.outer,holes=bp.holes||[];
 es.push({t:'pline',ly,pts:mv(outer),closed:true,ct:'outside',cd,th:H});for(const h of holes)es.push({t:'pline',ly,pts:mv(h),closed:true,ct:'inside',cd});
 for(const c of b.cuts||[])for(const pg of c.polys){es.push({t:'pline',ly,pts:mv(pg.outer),closed:true,ct:c.d>=H-1e-6?'inside':'pocket',cd:c.d>=H-1e-6?cd:num(c.d)});for(const h of pg.holes||[])es.push({t:'pline',ly,pts:mv(h),closed:true,ct:'guide'})}
 es.push({t:'text',ly,p:[num(dx+Math.min(40,b.L*0.1)),num(dy+b.B+12)],s:`${b.name} ${de(b.L)} x ${de(b.B)} x ${de(H)}${b.rnd?(b.rnd.f?'  Fase ':'  Kante R')+de(b.rnd.r):''}`,h:Math.max(6,Math.min(16,b.L/30)),a:0,ct:'guide'});
 let n=0;A.commit(()=>{n=A.addEnts(es,ly).length});status(`${n} Linien als Ebene „${ly}“ in die Zeichnung gelegt (rechts neben dem Bestehenden). Inseln in Taschen sind als Hilfslinie markiert.`)}
function cutFromDrawing(){const b=body(selId);if(!b){status('Erst den Körper wählen, in den gefräst wird.');return}if(!isFlat(b)){msg('Der Körper ist gedreht – bitte erst flach hinlegen (oben ist oben).');return}if(!rndCutOk(b.rnd)){msg('Mit Fase, unterer Rundung oder nur einzelnen runden Kanten kann ich noch nicht fräsen – erst die Fräsungen, dann die Kanten.');return}
 const mode=$('rc_mode').value,depth=pnum($('rc_d').value),w=pnum($('rc_w').value)||1;Object.assign(cutP,{mode,d:depth>0?depth:cutP.d,w,open:true});if(!(depth>0)){msg('Bitte eine Frästiefe über 0 eintragen.');return}if(mode==='gravur'&&!(w>0)){msg('Bitte eine Linienbreite eintragen.');return}
 const d=A.cutShapes(mode,w,b.L,b.B);if(d.err){msg(d.err);return}const ref=d.ref||b.src2d;if(!ref){msg('Bitte im Zeichenprogramm den Umriss des Teils mit wählen (gleiche Maße wie der Körper) – daran wird ausgerichtet.');return}
 if(b.kind==='box'||b.kind==='ext'){const dd=Math.min(depth,b.H),polys=d.polys.map(pg=>({outer:pg.outer.map(q=>[num(q[0]-ref[0]),num(q[1]-ref[1])]),holes:pg.holes.map(h=>h.map(q=>[num(q[0]-ref[0]),num(q[1]-ref[1])]))}));
  /* Gravur zählt ab der Fläche, auf der sie liegt (z. B. Boden einer Tasche) */
  if(!b.src2d)b.src2d=[num(ref[0]),num(ref[1])];/* Bezug merken: Hochziehen setzt Teile dann an die richtige Stelle */
  const groups=new Map();for(const pg of polys){const f=mode==='gravur'?floorAt(b,pg.outer[0]):0;if(!groups.has(f))groups.set(f,[]);groups.get(f).push(pg)}
  A.commit(()=>{b.cuts=[...(b.cuts||[]),...[...groups].map(([f,ps])=>({d:Math.min(b.H,num(f+dd)),g:mode==='gravur'?1:0,polys:ps}))]});refresh();msg(`${mode==='gravur'?'Gravur':'Tasche'} ${de(dd)} mm tief gefräst (${polys.length} Form${polys.length===1?'':'en'})${d.skipped?` – ${d.skipped} offene Linie(n) übersprungen (für Linien „Gravur“ wählen)`:''}. Rückgängig mit Strg+Z; „Fräsungen entfernen“ macht das Teil wieder glatt.`);return}
 const m=box(b),top=m[5],tris=[];let n=0;
 for(const pg of d.polys){let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const q of pg.outer){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
  const rel=r=>r.map(q=>[q[0]-x0,q[1]-y0]),cut={kind:'ext',L:x1-x0,B:y1-y0,H:depth+1,o:[b.o[0]+x0-ref[0],b.o[1]+y0-ref[1],top-depth],u:[1,0,0],v:[0,1,0],poly:{outer:rel(pg.outer),holes:pg.holes.map(rel)}};
  for(const t of worldTris(cut))tris.push(t);n++}
 if(!tris.length){msg('Nichts zum Fräsen gefunden.');return}
 let res;try{const ta=worldTris(b);if(ta.length+tris.length>40000)throw new Error('Das ist zu fein zum Fräsen (zusammen höchstens 40 000 Dreiecke) – z. B. weniger Linien wählen.');res=window.CSG.run(ta,tris,'subtract',3e7)}
 catch(err){msg(err.message==='zu groß'?'Die Rechnung wird zu groß – bitte weniger oder einfachere Formen wählen.':err.message||'Das ging nicht.');return}
 if(!res.length||res.length>MAXTRI){msg(res.length?`Das Ergebnis hat ${res.length} Dreiecke – zu viele.`:'Vom Körper bleibt nichts übrig.');return}
 const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(const t of res)for(const p of t)for(let i=0;i<3;i++){if(p[i]<mn[i])mn[i]=p[i];if(p[i]>mx[i])mx[i]=p[i]}
 const L0=num(mx[0]-mn[0])||0.01,B0=num(mx[1]-mn[1])||0.01,H0=num(mx[2]-mn[2])||0.01,v=[];for(const t of res)for(const p of t)for(let i=0;i<3;i++)v.push(num(p[i]-mn[i]));
 let nb;A.commit(()=>{const r=R();r.bodies=r.bodies.filter(x=>x!==b);nb=newBody({src2d:[num(ref[0]+mn[0]-b.o[0]),num(ref[1]+mn[1]-b.o[1])],name:b.name,kind:'mesh',mat:b.mat||'',L:L0,B:B0,H:H0,o:mn.map(num),u:[1,0,0],v:[0,1,0],mesh:{v,L0,B0,H0}});selId=nb.id});
 refresh();msg(`${mode==='gravur'?'Gravur':'Tasche'} ${de(depth)} mm tief gefräst (${n} Form${n===1?'':'en'})${d.skipped?` – ${d.skipped} offene Linie(n) übersprungen (für Linien „Gravur“ wählen)`:''}. Rückgängig mit Strg+Z.`)}
const BOOLN={union:'Vereinigen',subtract:'Abziehen',intersect:'Schnittmenge'};
function startBool(mode){if(selId==null){status('Erst einen Körper wählen.');return}cancelOp();setTool('sel');op={t:'bool',mode,a:selId};status(mode==='subtract'?'Körper anklicken, der vom gewählten abgezogen wird · Esc = abbrechen':`Zweiten Körper anklicken (${BOOLN[mode]}) · Esc = abbrechen`);drawOver()}
function doBool(bId,over){const o=op;op=null;const A0=body(o.a),B0=body(bId);if(!A0||!B0||A0===B0){status('Bitte einen anderen Körper anklicken.');return}
 let res;try{const ta=worldTris(A0),tb=worldTris(over||B0);/* over: Form von B0, die noch nicht übernommen ist (Einsenken – ein Rückgängig-Schritt) */if(ta.length+tb.length>30000)throw new Error('Die Körper sind zu fein für Boolesche Operationen (zusammen höchstens 30 000 Dreiecke).');res=window.CSG.run(ta,tb,o.mode,1.5e7)}
 catch(err){status(err.message==='zu groß'?'Die Rechnung wird zu groß – bitte einfachere Körper verwenden.':err.message||'Das ging nicht.');return}
 if(!res.length){status(o.mode==='intersect'?'Die Körper überschneiden sich nicht – keine Schnittmenge.':'Vom Körper bleibt nichts übrig.');return}
 if(res.length>MAXTRI){status(`Das Ergebnis hat ${res.length} Dreiecke – zu viele (höchstens ${MAXTRI}).`);return}
 const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(const t of res)for(const p of t)for(let i=0;i<3;i++){if(p[i]<mn[i])mn[i]=p[i];if(p[i]>mx[i])mx[i]=p[i]}
 const L0=num(mx[0]-mn[0])||0.01,B0d=num(mx[1]-mn[1])||0.01,H0=num(mx[2]-mn[2])||0.01,v=[];for(const t of res)for(const p of t)for(let i=0;i<3;i++)v.push(num(p[i]-mn[i]));
 let nb;A.commit(()=>{const r=R();r.bodies=r.bodies.filter(x=>x!==A0&&x!==B0);nb=newBody({...(A0.src2d&&isFlat(A0)?{src2d:[num(A0.src2d[0]+mn[0]-A0.o[0]),num(A0.src2d[1]+mn[1]-A0.o[1])]}:{}),name:A0.name,kind:'mesh',mat:A0.mat||'',L:L0,B:B0d,H:H0,o:mn.map(num),u:[1,0,0],v:[0,1,0],mesh:{v,L0,B0:B0d,H0}});selId=nb.id});
 refresh();status(`${BOOLN[o.mode]}: fertig (${res.length} Dreiecke). Rückgängig mit Strg+Z.`)}
/* Quader mit abgerundeten oberen Kanten (b.rnd={r,e}: e = Kanten f vorn, b hinten, l links, r rechts) und/oder runden Ecken (b.rv = Radius der senkrechten Kanten, z. B. Tablett R60).
   Jede Höhe auf dem Bogen ist ein nach innen versetztes (Rund-)Rechteck – dazwischen Vierecke, oben und unten ein Deckel. */
const rvR=b=>Math.max(0,Math.min(b.rv||0,b.L/2,b.B/2));
function rndR(b){if(!b.rnd)return 0;const e=b.rnd.e,lim=Math.min(b.rnd.u?b.H/2:b.H,e.includes('l')&&e.includes('r')?b.L/2:b.L,e.includes('f')&&e.includes('b')?b.B/2:b.B);return Math.max(0,Math.min(b.rnd.r,lim))}
function roundBoxTris(b){const e=b.rnd?b.rnd.e:'',r=rndR(b),rv=rvR(b),L=b.L,B=b.B,H=b.H,N=r>0?16:0,M=rv>0?12:0,T=[],c=[L/2,B/2,H/2];
 const ring=(d,z)=>{const dl=e.includes('l')?d:0,dr=e.includes('r')?d:0,df=e.includes('f')?d:0,db=e.includes('b')?d:0,cr=Math.max(0,rv-Math.max(dl,dr,df,db)),x0=dl,x1=L-dr,y0=df,y1=B-db,o=[];
  for(const[cx,cy,a0]of[[x0+cr,y0+cr,Math.PI],[x1-cr,y0+cr,1.5*Math.PI],[x1-cr,y1-cr,0],[x0+cr,y1-cr,Math.PI/2]])for(let k=0;k<=M;k++){const a=a0+(M?k/M:0)*Math.PI/2;o.push([cx+cr*Math.cos(a),cy+cr*Math.sin(a),z])}return o};
 const tri=(a,p,q,ref)=>{let n=cross(sub(p,a),sub(q,a));const l=Math.hypot(...n);if(l<1e-12)return;n=mul(n,1/l);if(dot(n,ref)<0){[p,q]=[q,p];n=mul(n,-1)}for(const v of[a,p,q])T.push(v[0],v[1],v[2],n[0],n[1],n[2])};
 /* b.rnd.u: unten genauso; b.rnd.f: Fase (gerade) statt Rundung */const NN=r>0&&b.rnd.f?1:N,rings=[];if(NN&&b.rnd.u)for(let i=0;i<=NN;i++){const t=i/NN*Math.PI/2;rings.push(b.rnd.f?ring(r*(1-i/NN),r*i/NN):ring(r*(1-Math.sin(t)),r-r*Math.cos(t)))}else rings.push(ring(0,0));
 if(NN)for(let i=0;i<=NN;i++){const t=i/NN*Math.PI/2;rings.push(b.rnd.f?ring(r*i/NN,H-r+r*i/NN):ring(r*(1-Math.cos(t)),H-r+r*Math.sin(t)))}else rings.push(ring(0,H));
 for(let k=1;k<rings.length;k++){const A0=rings[k-1],A1=rings[k],n=A0.length;for(let j=0;j<n;j++){const j2=(j+1)%n,m=[(A0[j][0]+A0[j2][0]+A1[j][0]+A1[j2][0])/4,(A0[j][1]+A0[j2][1]+A1[j][1]+A1[j2][1])/4,(A0[j][2]+A1[j][2])/2],ref=sub(m,c);tri(A0[j],A0[j2],A1[j2],ref);tri(A0[j],A1[j2],A1[j],ref)}}
 for(const[R0,nz]of[[rings[rings.length-1],1],[rings[0],-1]]){let x=0,y=0;for(const q of R0){x+=q[0];y+=q[1]}const m=[x/R0.length,y/R0.length,R0[0][2]];for(let j=0;j<R0.length;j++)tri(m,R0[j],R0[(j+1)%R0.length],[0,0,nz])}
 return T}
const roundish=b=>b.kind==='box'&&(b.rnd||b.rv>0);
/* Körper mit Fräsungen von oben (b.cuts=[{d,g,polys}]): in Schichten zerlegen wie die 3D-Vorschau der Platte – schnell und genau.
   Grundform: Quader (mit Ecken-Radius) oder Formteil; runde Oberkante (alle vier Kanten) als feine Stufen. */
const secCache=new Map();
function basePoly(b){if(b.kind==='ext')return b.poly;const rv=rvR(b),o=[],M=rv>0?12:0;for(const[cx,cy,a0]of[[rv,rv,Math.PI],[b.L-rv,rv,1.5*Math.PI],[b.L-rv,b.B-rv,0],[rv,b.B-rv,Math.PI/2]])for(let k=0;k<=M;k++){const a=a0+(M?k/M:0)*Math.PI/2,p=[cx+rv*Math.cos(a),cy+rv*Math.sin(a)];if(!o.length||Math.hypot(p[0]-o[o.length-1][0],p[1]-o[o.length-1][1])>1e-6)o.push(p)}return{outer:o,holes:[]}}
function cutSections(b){const key=b.id+'|'+JSON.stringify([b.L,b.B,b.H,b.rv||0,b.rnd||0,b.cuts.length,b.cuts.map(c=>c.d+':'+c.polys.length)]);if(secCache.has(key))return secCache.get(key);if(secCache.size>40)secCache.clear();
 const T=b.H,bp=basePoly(b),r=b.kind==='box'&&b.rnd&&b.rnd.e.length===4?rndR(b):0,N=r>0?10:0,br=new Set([0,T]);
 for(const c of b.cuts)br.add(Math.min(c.d,T));for(let i=1;i<N;i++)br.add(r-r*Math.sin(i/N*Math.PI/2));const lv=[...br].filter(z=>z>=0&&z<=T).sort((x,y)=>x-y),out=[];
 const rings=pg=>[pg.outer,...pg.holes];
 for(let i=0;i+1<lv.length;i++){const z0=lv[i],z1=lv[i+1];if(z1-z0<1e-6)continue;const m=(z0+z1)/2;let base=[bp];
  if(r>0&&m<r){const s=(r-m)/r,ins=r*(1-Math.sqrt(Math.max(0,1-s*s)));if(ins>1e-3)base=A.clEx('ctUnion',A.clOffset(rings(bp),-ins),[])}
  const act=b.cuts.filter(c=>c.d>m).flatMap(c=>c.polys.flatMap(rings));const polys=act.length?A.clEx('ctDifference',base.flatMap(rings),act):base;if(polys.length)out.push({z0,z1,polys})}
 secCache.set(key,out);return out}
/* geschlossene Dreiecksfläche aus den Schichten (für Boolesche Operationen) */
function sectionTris(b){const out=[],secs=cutSections(b),T=b.H;
 const ar=r=>{let s=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];s+=p[0]*q[1]-q[0]*p[1]}return s/2},ori=(r,ccw)=>(ar(r)>0)===ccw?r:[...r].reverse();
 const fix=(a,c,d,n)=>dot(cross(sub(c,a),sub(d,a)),n)<0?[a,d,c]:[a,c,d];
 for(const s of secs){const za=T-s.z0,zb=T-s.z1;for(const pg of s.polys){const rs=[ori(pg.outer,true),...pg.holes.map(h=>ori(h,false))],flat=[],hi=[];let k=0;for(let i=0;i<rs.length;i++){if(i)hi.push(k);for(const p of rs[i]){flat.push(p[0],p[1]);k++}}
  const pts=rs.flat(),idx=window.earcut(flat,hi,2);for(let i=0;i<idx.length;i+=3){const[a,c,d]=[pts[idx[i]],pts[idx[i+1]],pts[idx[i+2]]];out.push(fix([a[0],a[1],za],[c[0],c[1],za],[d[0],d[1],za],[0,0,1]),fix([a[0],a[1],zb],[c[0],c[1],zb],[d[0],d[1],zb],[0,0,-1]))}
  for(const rr of rs)for(let i=0;i<rr.length;i++){const p=rr[i],q=rr[(i+1)%rr.length],n=[q[1]-p[1],-(q[0]-p[0]),0];out.push(fix([p[0],p[1],zb],[q[0],q[1],zb],[q[0],q[1],za],n),fix([p[0],p[1],zb],[q[0],q[1],za],[p[0],p[1],za],n))}}}
 return out}

function trisOf(b){const key=[b.kind,b.L,b.B,b.H,b.D2||0].join('|');if(meshCache.has(key))return meshCache.get(key);if(meshCache.size>300)meshCache.clear();const T=[],v=(p,n)=>T.push(p[0],p[1],p[2],n[0],n[1],n[2]),quad=(a,b2,c,d)=>{v(...a);v(...b2);v(...c);v(...a);v(...c);v(...d)},cx=b.L/2,cy=b.B/2,TAU=Math.PI*2;
 if(b.kind==='sph'){const r=b.L/2,nu=32,nv=16,pt=(i,j)=>{const t=i/nu*TAU,ph=-Math.PI/2+j/nv*Math.PI,n=[Math.cos(ph)*Math.cos(t),Math.cos(ph)*Math.sin(t),Math.sin(ph)];return[[cx+r*n[0],cy+r*n[1],r+r*n[2]],n]};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1))}
 else if(b.kind==='cone'){const r1=b.L/2,r2=Math.min(b.D2||0,b.L)/2,H=b.H,n=48,sl=Math.atan2(r1-r2,H),nz=Math.sin(sl),nr=Math.cos(sl),pt=(i,top)=>{const t=i/n*TAU,r=top?r2:r1;return[[cx+r*Math.cos(t),cy+r*Math.sin(t),top?H:0],[nr*Math.cos(t),nr*Math.sin(t),nz]]};
  for(let i=0;i<n;i++){quad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1));const a=pt(i,0)[0],c=pt(i+1,0)[0];v([cx,cy,0],[0,0,-1]);v(c,[0,0,-1]);v(a,[0,0,-1]);if(r2>0){const e=pt(i,1)[0],f=pt(i+1,1)[0];v([cx,cy,H],[0,0,1]);v(e,[0,0,1]);v(f,[0,0,1])}}}
 else if(b.kind==='tor'){const r=b.H/2,Rm=Math.max(b.L/2-r,r),nu=40,nv=18,pt=(i,j)=>{const t=i/nu*TAU,ph=j/nv*TAU,n=[Math.cos(ph)*Math.cos(t),Math.cos(ph)*Math.sin(t),Math.sin(ph)];return[[cx+(Rm+r*Math.cos(ph))*Math.cos(t),cy+(Rm+r*Math.cos(ph))*Math.sin(t),r+r*Math.sin(ph)],n]};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1))}
 const out=new Float32Array(T);meshCache.set(key,out);return out}
function model(){const r=R(),parts=r.bodies.map(b=>{const m=window.KORPUS.mat(b.mat||''),base={o:b.o,u:b.u,v:b.v,color:b.mat?m[2]:null,tint:b.id===selId?[1.08,0.94,0.9]:b.tint||[1,1,1]};
  if(b.kind==='sph'||b.kind==='cone'||b.kind==='tor')return{...base,T:b.H,sections:[],tris:trisOf(b)};
  if(b.cuts&&b.cuts.length&&(b.kind==='box'||b.kind==='ext'))return{...base,T:b.H,sections:cutSections(b)};
  if(roundish(b))return{...base,T:b.H,sections:[],tris:roundBoxTris(b)};
  if(b.kind==='mesh')return{...base,T:b.H,sections:[],tris:meshTris(b)};
  const poly=b.kind==='ext'?b.poly:b.kind==='cyl'?{outer:circle(b.L/2,b.B/2,b.L/2),holes:[]}:{outer:[[0,0],[b.L,0],[b.L,b.B],[0,b.B]],holes:[]},T=Math.max(b.H,0.3);
  return{...base,T,sections:[{z0:0,z1:T,polys:[poly]}]}}),bb=boxAll(r.bodies);
 const size=Math.max(bb[3]-bb[0],bb[4]-bb[1],bb[5]-bb[2],100),st=[10,50,100,250,500,1000].find(v=>(size*1.6)/v<=40)||1000,g=[],x0=Math.floor((bb[0]-size*0.3)/st)*st,x1=Math.ceil((bb[3]+size*0.3)/st)*st,y0=Math.floor((bb[1]-size*0.3)/st)*st,y1=Math.ceil((bb[4]+size*0.3)/st)*st;
 for(let x=x0;x<=x1;x+=st)g.push(x,y0,-0.4,x,y1,-0.4);for(let y=y0;y<=y1;y+=st)g.push(x0,y,-0.4,x1,y,-0.4);
 return{parts,grid:r.bodies.length?g:null,box:bb,size,T:0}}
function show(keep){if(!V)return;V.setModel(model(),keep!==false);drawOver()}
/* ===== Bedienung nach dem Vorbild von SketchUp: Werkzeuge links, Maße-Feld unten rechts, Fächer rechts ===== */
const TOOLS={
 sel:{n:'Auswählen',k:' ',kl:'Leertaste',i:'M5 3l14 8-6.5 1.5L16 20l-2.5 1-3.5-7.5L5 18z',st:'Körper anklicken = wählen · ziehen = verschieben · leere Fläche ziehen = Ansicht drehen'},
 erase:{n:'Radiergummi',k:'e',kl:'E',i:'M4 16l8-8 6 6-6 6H8zM12 20h8M8 12l6 6',st:'Körper anklicken = löschen'},
 paint:{n:'Farbeimer',k:'b',kl:'B',i:'M5 11l6-6 7 7-6 6zM18 14c1.5 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .5-2 2-4zM8 8L4 4',st:'Material rechts wählen, dann Körper anklicken = Material übertragen'},
 rect:{n:'Rechteck',k:'r',kl:'R',i:'M4 6h16v12H4z',st:'Erste Ecke auf den Boden oder eine Fläche setzen',vl:'Abmessungen'},
 circ:{n:'Kreis',k:'c',kl:'C',i:'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0M12 12h8',st:'Mittelpunkt auf den Boden oder eine Fläche setzen',vl:'Radius'},
 push:{n:'Drücken/Ziehen',k:'p',kl:'P',i:'M5 14h14v6H5zM12 3v9M8 7l4-4 4 4',st:'Fläche anklicken, die gezogen werden soll',vl:'Abstand'},
 move:{n:'Verschieben',k:'m',kl:'M',i:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',st:'Körper anklicken, der verschoben werden soll',vl:'Abstand'},
 rot:{n:'Drehen 90°',k:'q',kl:'Q',i:'M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5',st:'Körper anklicken = um 90° drehen'},
 tape:{n:'Maßband',k:'t',kl:'T',i:'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3',st:'Ersten Punkt anklicken',vl:'Länge'},
 orbit:{n:'Ansicht drehen',k:'o',kl:'O',i:'M12 5c5 0 9 3 9 7s-4 7-9 7-9-3-9-7M3 12l-1-3M3 12l3-1M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',st:'Ziehen = Ansicht drehen'},
 pan:{n:'Ansicht verschieben',k:'h',kl:'H',i:'M8 13V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L4 14.5a1.5 1.5 0 0 1 2.3-1.9L8 15',st:'Ziehen = Ansicht verschieben'},
 zall:{n:'Alles zeigen',k:'Z',kl:'Shift+Z',i:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 9h6v6H9z',now:1}};
const GRP=[['sel','erase','paint'],['rect','circ'],['push','move','rot'],['tape'],['orbit','pan','zall']];
let tool='sel',op=null,hover=null,infer=null,lastPush=null,tapeRes=null,rotAx=2,lock=null,curMat='',traySec={info:true,mat:false,ins:true,out:true};
const AXC=['#e5482d','#3fb950','#4a90ff'],AXN=['rote Achse (X)','grüne Achse (Y)','blaue Achse (Z)'];
/* Achsen ausrichten: Flächennormale → Zeichenrichtungen u/v, so dass u×v = Normale */
const UV={'2,1':[[1,0,0],[0,1,0]],'2,-1':[[1,0,0],[0,-1,0]],'0,1':[[0,1,0],[0,0,1]],'0,-1':[[0,-1,0],[0,0,1]],'1,1':[[-1,0,0],[0,0,1]],'1,-1':[[1,0,0],[0,0,1]]};
const nrm3=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
/* ----- Punkt finden (Fangen): Ecken, Flächen, Boden ----- */
function corners(){const o=[[0,0,0]];for(const b of R().bodies){const m=box(b);for(const x of[0,3])for(const y of[1,4])for(const z of[2,5])o.push([m[x],m[y],m[z]])}return o}
function pickPoint(x,y,plane){const ry=V.ray(x,y),r=14;let base=null;
 if(plane){const p=planeHit(ry,plane.p,plane.n);if(!p)return null;base={p,n:plane.n,face:plane.face,kind:'plane'}}
 else{const h=hitBody(x,y);if(h){const n=[0,0,0];n[h.face.i]=h.face.sign;base={p:h.p,n,face:{i:h.face.i,sign:h.face.sign},kind:'face',b:h.b}}else{const p=planeHit(ry,[0,0,0],[0,0,1]);if(!p)return null;base={p,n:[0,0,1],face:{i:2,sign:1},kind:'ground'}}}
 /* Ecke in der Nähe? (auf der Ebene liegend, falls eine vorgegeben ist) */
 let best=null,bd=r;for(const c of corners()){if(plane&&Math.abs(dot(sub(c,plane.p),plane.n))>0.6)continue;const s=V.project(c);if(!s)continue;const d=Math.hypot(s[0]-x,s[1]-y);if(d<bd){bd=d;best=c}}
 if(best)return{...base,p:best.map(num),kind:'end'};
 return{...base,p:base.p.map(v=>Math.round(v))}}
/* ----- Zeichnen über dem 3D-Bild ----- */
/* project() kann ein ausstehendes Bild zeichnen und damit drawOver erneut aufrufen – das darf die laufende Zeichnung nicht stören (sonst falsche Achsenfarben) */
let overBusy=false;function drawOver(){if(overBusy)return;overBusy=true;try{drawOver0()}finally{overBusy=false}}
function drawOver0(){const c=$('rmov'),cv=$('rm3d');if(!c||!V)return;const dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);const r=R();
 const seg=(a,b2)=>{const p=V.project(a),q=V.project(b2);if(!p||!q)return null;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();return[(p[0]+q[0])/2,(p[1]+q[1])/2]};
 const used=[],label=(m,t,col)=>{if(!m)return;g.font='600 12.5px "IBM Plex Sans",system-ui,sans-serif';const tw=g.measureText(t).width,rr=[m[0]-tw/2-4,m[1]-9,tw+8,18];/* Maßzahlen nicht übereinander */if(used.some(u=>rr[0]<u[0]+u[2]&&u[0]<rr[0]+rr[2]&&rr[1]<u[1]+u[3]&&u[1]<rr[1]+rr[3]))return;used.push(rr);g.fillStyle='rgba(22,25,29,.85)';g.fillRect(m[0]-tw/2-4,m[1]-9,tw+8,18);g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.fillText(t,m[0],m[1])};
 const poly=(pts,fill,stroke,dash)=>{const q=pts.map(p=>V.project(p));if(!q.every(Boolean))return;g.beginPath();q.forEach((s,k)=>k?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1]));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.setLineDash(dash||[]);g.stroke();g.setLineDash([])}};
 const faceQuad=(b,f)=>{const m=box(b),i=f.i,cc=f.sign>0?m[i+3]:m[i],a1=(i+1)%3,a2=(i+2)%3,P=(s,t)=>{const q=[0,0,0];q[i]=cc;q[a1]=s?m[a1+3]:m[a1];q[a2]=t?m[a2+3]:m[a2];return q};return[P(0,0),P(1,0),P(1,1),P(0,1)]};
 const all=boxAll(r.bodies),sz=Math.max(all[3]-all[0],all[4]-all[1],all[5]-all[2],600);
 /* Achsen rot/grün/blau durch den Nullpunkt */
 g.lineWidth=1.4;for(let i=0;i<3;i++){const e=[0,0,0];e[i]=sz*1.4;g.strokeStyle=AXC[i];g.setLineDash([]);seg([0,0,0],e);e[i]=-sz*1.4;g.setLineDash([3,5]);seg([0,0,0],e)}g.setLineDash([]);
 /* gewählter Körper: blauer Rahmen */
 const b=body(selId);if(b){const m=box(b),P=(i,j,k)=>[m[i?3:0],m[j?4:1],m[k?5:2]];g.strokeStyle='#4a90ff';g.lineWidth=1.6;g.setLineDash([5,4]);
  for(const[a,c2]of[[[0,0,0],[1,0,0]],[[0,1,0],[1,1,0]],[[0,0,1],[1,0,1]],[[0,1,1],[1,1,1]],[[0,0,0],[0,1,0]],[[1,0,0],[1,1,0]],[[0,0,1],[0,1,1]],[[1,0,1],[1,1,1]],[[0,0,0],[0,0,1]],[[1,0,0],[1,0,1]],[[0,1,0],[0,1,1]],[[1,1,0],[1,1,1]]])seg(P(...a),P(...c2));g.setLineDash([])}
 /* Fläche unter der Maus (Drücken/Ziehen) bzw. Körper unter der Maus */
 if(op&&op.t==='push'&&body(op.id))poly(faceQuad(body(op.id),op.face),'rgba(74,144,255,.30)','#4a90ff');
 else if(hover&&hover.face&&body(hover.id))poly(faceQuad(body(hover.id),hover.face),'rgba(74,144,255,.22)','#4a90ff',[4,3]);
 else if(hover&&body(hover.id)){const m=box(body(hover.id)),P=(i,j,k)=>[m[i?3:0],m[j?4:1],m[k?5:2]];g.strokeStyle=hover.col||'#ffb020';g.lineWidth=2;for(const[a,c2]of[[[0,0,0],[1,0,0]],[[0,1,0],[1,1,0]],[[0,0,1],[1,0,1]],[[0,1,1],[1,1,1]],[[0,0,0],[0,1,0]],[[1,0,0],[1,1,0]],[[0,0,1],[0,1,1]],[[1,0,1],[1,1,1]],[[0,0,0],[0,0,1]],[[1,0,0],[1,0,1]],[[0,1,0],[0,1,1]],[[1,1,0],[1,1,1]]])seg(P(...a),P(...c2))}
 /* Vorschau Rechteck / Kreis */
 if(op&&op.t==='rect'&&op.p1){const q=rectOf(op.p0,op.p1,op.n);if(q.L>0||q.B>0){const C=[[0,0],[q.L,0],[q.L,q.B],[0,q.B]].map(([a,c2])=>add(add(q.o,mul(q.u,a)),mul(q.v,c2)));poly(C,'rgba(229,72,45,.22)','#e5482d');label(seg(C[0],C[1])&&V.project(add(C[0],mul(q.u,q.L/2))),de(q.L),'#ffb020');label(V.project(add(C[1],mul(q.v,q.B/2))),de(q.B),'#ffb020')}}
 if(op&&op.t==='circ'&&op.r>0){const[u,v]=UV[op.face.i+','+op.face.sign],P=[];for(let k=0;k<48;k++){const t=k/48*Math.PI*2;P.push(add(add(op.c,mul(u,op.r*Math.cos(t))),mul(v,op.r*Math.sin(t))))}poly(P,'rgba(229,72,45,.22)','#e5482d');g.strokeStyle='#ffb020';g.lineWidth=1.4;label(seg(op.c,op.p1),'R '+de(op.r),'#ffb020')}
 /* Maßband */
 const tl=op&&op.t==='tape'&&op.p1?[op.p0,op.p1]:tapeRes;if(tl){g.strokeStyle='#ffd27a';g.lineWidth=1.6;g.setLineDash([6,4]);const m=seg(tl[0],tl[1]);g.setLineDash([]);label(m,de(Math.hypot(...sub(tl[1],tl[0]))),'#ffd27a')}
 /* Verschieben: Achsführung */
 if(op&&op.t==='move'&&op.dir){const ai=op.lock!=null?op.lock:op.dir.findIndex(v=>Math.abs(v)>0.999);if(ai>=0){g.strokeStyle=AXC[ai];g.lineWidth=1.2;g.setLineDash([6,4]);const e=[...op.p0];e[ai]+=sz*3;const s0=[...op.p0];s0[ai]-=sz*3;seg(s0,e);g.setLineDash([])}}
 /* Fang-Anzeige */
 if(infer){const s=V.project(infer.p);if(s){g.lineWidth=2;if(infer.kind==='end'){g.fillStyle='#3fb950';g.beginPath();g.arc(s[0],s[1],5.5,0,Math.PI*2);g.fill();g.strokeStyle='#fff';g.stroke()}else{g.strokeStyle=infer.kind==='face'?'#4a90ff':'#9aa3ad';g.strokeRect(s[0]-4.5,s[1]-4.5,9,9)}
  const t={end:'Endpunkt',face:'Auf Fläche',ground:'Auf dem Boden',plane:'',axis:''}[infer.kind]||infer.txt||'';if(t){g.font='12px "IBM Plex Sans",sans-serif';g.fillStyle='rgba(22,25,29,.85)';const tw=g.measureText(t).width;g.fillRect(s[0]+12,s[1]+10,tw+8,17);g.fillStyle='#e4e7eb';g.textAlign='left';g.textBaseline='middle';g.fillText(t,s[0]+16,s[1]+18.5)}}}
 /* Maße */
 if(showDims&&r.bodies.length){const dimBox=(m,col,off)=>{g.strokeStyle=col;g.lineWidth=1.2;const[x0,y0,z0,x1,y1,z1]=m;
   const mx=seg([x0,y0-off,z0],[x1,y0-off,z0]);seg([x0,y0,z0],[x0,y0-off-8,z0]);seg([x1,y0,z0],[x1,y0-off-8,z0]);
   const my=seg([x1+off,y0,z0],[x1+off,y1,z0]);seg([x1,y0,z0],[x1+off+8,y0,z0]);seg([x1,y1,z0],[x1+off+8,y1,z0]);
   const flat=z1-z0<0.01;let mz=null;if(!flat){mz=seg([x0-off,y0,z0],[x0-off,y0,z1]);seg([x0,y0,z0],[x0-off-8,y0,z0]);seg([x0,y0,z1],[x0-off-8,y0,z1])}
   /* Zahlen erst nach allen Linien, damit keine Linie sie durchstreicht */pend.push(()=>{label(mx,de(x1-x0),col);label(my,de(y1-y0),col);if(mz)label(mz,de(z1-z0),col)})};const pend=[];
  dimBox(all,'#5ad1e8',sz*0.07);if(b&&r.bodies.length>1)dimBox(box(b),'#ffb020',sz*0.025);pend.forEach(f=>f())}}
/* Rechteck aus zwei Punkten auf einer Ebene */
function rectOf(p0,p1,n){const fi=n.findIndex(v=>Math.abs(v)>0.5),[u,v]=UV[fi+','+Math.sign(n[fi])],d=sub(p1,p0),a=dot(d,u),c=dot(d,v);return{o:add(add(p0,mul(u,Math.min(a,0))),mul(v,Math.min(c,0))).map(num),u,v,L:num(Math.abs(a)),B:num(Math.abs(c)),sa:Math.sign(a)||1,sb:Math.sign(c)||1}}
/* ----- Werkzeuge ----- */
function setTool(t){if(TOOLS[t]&&TOOLS[t].now){if(t==='zall'&&V)V.fit();return}cancelOp();if(t!==tool)lastPush=null;tool=t;tapeRes=null;$('rmvcb').value='';document.querySelectorAll('#rmtools [data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===t));
 $('rm3d').style.cursor=t==='orbit'||t==='sel'?'default':t==='pan'?'grab':'crosshair';status();drawOver()}
function cancelOp(){if(op&&op.orig){const b=body(op.id);if(b){for(const k of Object.keys(b))delete b[k];Object.assign(b,JSON.parse(op.orig))}show()}op=null;lock=null;infer=null;status();drawOver()}
function status(txt){const T=TOOLS[tool];let s=txt||T.st;if(!txt){if(op&&op.t==='rect')s='Gegenüberliegende Ecke setzen – oder Maße eintippen, z. B. 600;400 und Enter';else if(op&&op.t==='circ')s='Radius ziehen – oder eintippen und Enter';else if(op&&op.t==='push')s=matchMedia('(pointer:coarse)').matches?'Mit dem Finger ziehen – oder Abstand ins Feld „Maße“ tippen (Minus = hinein, z. B. −13 für eine Tasche)':'Maus bewegen und klicken – oder Abstand eintippen und Enter (gilt in Zugrichtung; Minus = hinein)';else if(op&&op.t==='move'&&matchMedia('(pointer:coarse)').matches)s='Ziel antippen oder ziehen · Richtung mit X/Y/Z sperren · Abstand eintippen';else if(op&&op.t==='move')s='Ziel anklicken · Richtung sperren mit X/Y/Z oder Pfeiltasten (→ X rot · ← Y grün · ↑ Z blau) · Strg = Kopie · Abstand eintippen und Enter';else if(op&&op.t==='tape')s='Zweiten Punkt anklicken';else if(tool==='rot')s=`Körper anklicken = 90° um die ${AXN[rotAx]} drehen · Achse mit X/Y/Z wählen${matchMedia('(pointer:coarse)').matches?'':' (oder → ← ↑)'}`;else if(tool==='push'&&lastPush)s+=' · oder jetzt einen neuen Abstand eintippen, um den letzten Zug zu ändern'}
 $('rmstat').textContent=s;{/* Achs-Knöpfe (für iPad ohne Pfeiltasten): beim Verschieben Richtung sperren, beim Drehen die Achse wählen */const ax=$('rmax');if(ax){const on=(op&&op.t==='move')||tool==='rot',cur=tool==='rot'?rotAx:op&&op.lock;ax.hidden=!on;ax.querySelectorAll('[data-ax]').forEach(bt=>bt.classList.toggle('on',on&&cur===+bt.dataset.ax))}}$('rmvcbl').textContent=(op&&op.t==='move'&&op.copy?'Kopie: ':'')+(T.vl||'Maße');$('rmvcb').disabled=!T.vl&&tool!=='sel'}
function setVcb(t){const el=$('rmvcb');if(document.activeElement!==el)el.value=t}
function hooksDown(e){const[x,y]=pos(e);
 if(tool==='orbit')return false;if(tool==='pan')return'pan';
 if(op&&op.t==='bool'){const h=hitBody(x,y);if(h)doBool(h.b.id);else status('Bitte einen Körper anklicken · Esc = abbrechen');return true}
 if(op&&op.t==='push'){commitPush();return true}
 if(op&&op.t==='move'){if(e&&e.pointerType==='touch'&&!op.drag){/* iPad: ein neuer Finger zieht weiter (z. B. nach Tippen auf X/Y/Z), statt sofort abzuschließen */const b=body(op.id),ry=V.ray(x,y),n=op.lock===2?[ry.f[0],ry.f[1],0]:[0,0,1],p=b&&planeHit(ry,op.p0,Math.hypot(...n)<1e-6?[0,1,0]:n);if(p){op.p0=p;op.o0=[...b.o];op.down=true;op.moved=false;op.sx=x;op.sy=y;return true}}commitMove(e);return true}
 if(tool==='sel'){const h=hitBody(x,y);if(!h){if(selId!=null){selId=null;refresh(true)}return false}if(selId!==h.b.id){selId=h.b.id;refresh(true)}
  op={t:'move',drag:true,id:h.b.id,p0:h.p,o0:[...h.b.o],orig:JSON.stringify(h.b),moved:false,sx:x,sy:y};return true}
 if(tool==='erase'){const h=hitBody(x,y);if(h){A.commit(()=>{const r=R();r.bodies=r.bodies.filter(q=>q!==h.b)});hover=null;refresh()}return true}
 if(tool==='paint'){const h=hitBody(x,y);if(h){A.commit(()=>{h.b.mat=curMat});selId=h.b.id;refresh(true)}return true}
 if(tool==='rot'){const h=hitBody(x,y);if(h){A.commit(()=>rotate(h.b,rotAx));selId=h.b.id;refresh(true)}return true}
 if(tool==='push'){const h=hitBody(x,y);if(!h)return true;const b=h.b,n=[0,0,0];n[h.face.i]=h.face.sign;selId=b.id;
  op={t:'push',id:b.id,face:h.face,n,p0:h.p,t0:lineT(V.ray(x,y),h.p,n),orig:JSON.stringify(b),d:0,sx:x,sy:y,down:true};setVcb('0');refresh(true);status();return true}
 if(tool==='move'){const h=hitBody(x,y);if(!h)return true;selId=h.b.id;op={t:'move',id:h.b.id,p0:h.p,o0:[...h.b.o],orig:JSON.stringify(h.b),copy:e.ctrlKey||e.metaKey,sx:x,sy:y,down:true};refresh(true);status();return true}
 if(tool==='rect'||tool==='circ'){const pk=pickPoint(x,y,op&&op.plane);if(!pk)return true;
  if(!op){const plane={p:pk.p,n:pk.n,face:pk.face};op=tool==='rect'?{t:'rect',p0:pk.p,n:pk.n,plane,face:pk.face}:{t:'circ',c:pk.p,n:pk.n,plane,face:pk.face,r:0};status();setVcb('');return true}
  if(op.t==='rect'){op.p1=pk.p;finishRect();return true}
  if(op.t==='circ'){op.r=num(Math.hypot(...sub(pk.p,op.c)));finishCirc();return true}}
 if(tool==='tape'){const pk=pickPoint(x,y);if(!pk)return true;if(!op){op={t:'tape',p0:pk.p};tapeRes=null;status()}else{tapeRes=[op.p0,pk.p];setVcb(de(Math.hypot(...sub(pk.p,op.p0))));op=null;status('Gemessen. Nächsten Punkt anklicken für eine neue Messung.')}drawOver();return true}
 return true}
function hooksMove(e){const[x,y]=pos(e),ry=V.ray(x,y);
 if(op&&op.t==='move'){if(!op.moved&&Math.hypot(x-op.sx,y-op.sy)<4)return;op.moved=true;doMove(ry,e.shiftKey);return}
 if(op&&op.t==='push'){if(op.down&&Math.hypot(x-op.sx,y-op.sy)>=4)op.dragged=true;const t=lineT(ry,op.p0,op.n);if(t==null)return;pushTo(Math.round(t-op.t0));return}
 if(op&&(op.t==='rect'||op.t==='circ'||op.t==='tape')){infer=pickPoint(x,y,op.t==='tape'?null:op.plane);if(!infer)return;
  if(op.t==='rect'){op.p1=infer.p;const q=rectOf(op.p0,op.p1,op.n);setVcb(de(q.L)+';'+de(q.B))}else if(op.t==='circ'){op.p1=infer.p;op.r=num(Math.hypot(...sub(infer.p,op.c)));setVcb(de(op.r))}else{op.p1=infer.p;setVcb(de(Math.hypot(...sub(infer.p,op.p0))))}drawOver();return}
 /* nur schweben */
 if(['rect','circ','tape'].includes(tool)){infer=pickPoint(x,y);drawOver();return}
 if(tool==='push'){const h=hitBody(x,y);hover=h?{id:h.b.id,face:h.face}:null;drawOver();return}
 if(['erase','paint','rot','move','sel'].includes(tool)){const h=hitBody(x,y);hover=h?{id:h.b.id,col:tool==='erase'?'#e5482d':'#ffb020'}:null;$('rm3d').style.cursor=tool==='sel'?(h?'move':'default'):'crosshair';drawOver()}}
function hooksUp(e){if(op&&op.t==='move'&&op.drag){const o=op;if(o.moved)commitMove(e);else{op=null;show()}return}
 if(op&&op.t==='push'&&op.down){op.down=false;if(op.dragged)commitPush();return}
 if(op&&op.t==='move'&&op.down){op.down=false;if(op.moved)commitMove(e)}}
/* Verschieben */
function doMove(ry,vertical){const b=body(op.id);if(!b)return;let d;
 if(op.lock===2||vertical){const n=[ry.f[0],ry.f[1],0],p=planeHit(ry,op.p0,Math.hypot(n[0],n[1])<1e-6?[0,1,0]:n);if(!p)return;d=[0,0,p[2]-op.p0[2]]}
 else{const p=planeHit(ry,op.p0,[0,0,1]);if(!p)return;d=[p[0]-op.p0[0],p[1]-op.p0[1],0];if(op.lock!=null){const k=op.lock;d=d.map((v,i)=>i===k?v:0)}}
 b.o=add(op.o0,d).map(v=>Math.round(v));if(op.lock==null)moveBy(b,snap(b,vertical?[2]:[0,1]));const dd=sub(b.o,op.o0),l=Math.hypot(...dd);op.dir=l>0.5?nrm3(dd):op.dir;setVcb(de(l));show();fillSel()}
function commitMove(e){const o=op;op=null;lock=null;const b=body(o.id);if(!b)return;const neu=JSON.stringify(b);for(const k of Object.keys(b))delete b[k];Object.assign(b,JSON.parse(o.orig));
 if(neu!==o.orig){if(o.copy){let n;A.commit(()=>{n=newBody({...JSON.parse(neu),id:undefined});n.id=R().nid-1});selId=n.id}else A.commit(()=>{for(const k of Object.keys(b))delete b[k];Object.assign(b,JSON.parse(neu))})}
 refresh(true);status()}
/* Drücken/Ziehen */
function pushTo(d){const b=body(op.id);if(!b)return;for(const k of Object.keys(b))delete b[k];Object.assign(b,JSON.parse(op.orig));const err=resize(b,op.face,d);if(err){status(err);return}op.d=d;setVcb(de(d));show();fillSel()}
/* Einsenken wie in SketchUp: eine Fläche, die auf einem Körper gezeichnet und in ihn hineingedrückt wurde, wird zur Tasche bzw. zum Loch.
   Gerader Quader/Formteil und Druck von oben: als Frästiefe (bleibt änderbar); sonst Boolesch abziehen. */
function sinkHost(nb,orig){if(!(orig.H<=1e-9)||!['plane','cyl'].includes(orig.kind))return null;const m=box(nb),ob=box(orig),e=0.05,ax=[0,1,2].find(i=>ob[i+3]-ob[i]<1e-6);if(ax==null)return null;
 return R().bodies.find(h=>{if(h.id===nb.id||h.kind==='plane'||h.H<=1e-9)return false;const q=box(h);for(let i=0;i<3;i++)if(i!==ax&&(m[i]<q[i]-e||m[i+3]>q[i+3]+e))return false;/* quer zur Druckrichtung ganz im Körper */
  /* in Druckrichtung: auf einer Außenfläche begonnen und hinein gedrückt – darf hinten überstehen (Loch durch, ohne die Tiefe genau zu treffen) */
  return Math.abs(ob[ax+3]-q[ax+3])<e&&Math.abs(m[ax+3]-q[ax+3])<e&&m[ax]<q[ax+3]-e||Math.abs(ob[ax]-q[ax])<e&&Math.abs(m[ax]-q[ax])<e&&m[ax+3]>q[ax]+e})||null}
function commitPush(){const o=op;op=null;const b=body(o.id);if(!b)return;const neu=JSON.stringify(b);for(const k of Object.keys(b))delete b[k];Object.assign(b,JSON.parse(o.orig));
 {const nb=JSON.parse(neu),orig=JSON.parse(o.orig),h=neu!==o.orig?sinkHost(nb,orig):null;if(h){const m=box(nb),q=box(h),depth=num(m[5]-m[2]);
  if((h.kind==='box'||h.kind==='ext')&&isFlat(h)&&!h.rnd&&isFlat(nb)&&Math.abs(m[5]-q[5])<0.05&&Math.abs(box(orig)[5]-q[5])<0.05){/* von oben: Frästiefe am Körper */
   const x0=nb.o[0]-h.o[0],y0=nb.o[1]-h.o[1],outer=nb.kind==='cyl'?circle(x0+nb.L/2,y0+nb.B/2,nb.L/2,64).map(p=>p.map(num)):[[x0,y0],[x0+nb.L,y0],[x0+nb.L,y0+nb.B],[x0,y0+nb.B]].map(p=>p.map(num));
   A.commit(()=>{h.cuts=[...(h.cuts||[]),{d:Math.min(h.H,depth),g:0,polys:[{outer,holes:[]}]}];const r=R();r.bodies=r.bodies.filter(x=>x.id!==b.id)});selId=h.id;lastPush=null;hover=null;refresh();status(`${depth>=h.H-0.01?'Loch durch':'Tasche '+de(depth)+' mm tief'} in „${h.name}“ – Rückgängig mit Strg+Z, „Fräsungen entfernen“ macht ihn wieder glatt.`);return}
  /* andere Fläche oder gedrehter Körper: abziehen */
  hover=null;op={t:'bool',a:h.id,mode:'subtract'};doBool(b.id,nb);return}}
 if(neu!==o.orig){A.commit(()=>{for(const k of Object.keys(b))delete b[k];Object.assign(b,JSON.parse(neu))});lastPush={id:o.id,face:o.face,orig:o.orig,neu,chg:A.chg}}hover=null;refresh(true);status()}
/* Rechteck / Kreis fertigstellen */
function finishRect(){const q=rectOf(op.p0,op.p1,op.n);if(q.L<1||q.B<1){status('Das Rechteck ist zu klein – gegenüberliegende Ecke weiter weg setzen.');return}const f=op.face;op=null;infer=null;let b;A.commit(()=>{b=newBody({name:'Fläche',kind:'plane',L:q.L,B:q.B,H:0,o:q.o,u:q.u,v:q.v})});selId=b.id;refresh();status('Rechteck gezeichnet. Mit Drücken/Ziehen (P) hochziehen.')}
function finishCirc(){if(!(op.r>=1)){status('Der Kreis ist zu klein.');return}const[u,v]=UV[op.face.i+','+op.face.sign],r=op.r,o=sub(sub(op.c,mul(u,r)),mul(v,r)).map(num);op=null;infer=null;let b;A.commit(()=>{b=newBody({name:'Kreisfläche',kind:'cyl',L:num(2*r),B:num(2*r),H:0,o,u,v})});selId=b.id;refresh();status('Kreis gezeichnet. Mit Drücken/Ziehen (P) hochziehen.')}
/* Eingabe im Feld „Maße“ */
/* Rechteck braucht zwei Maße: ein einzelnes Komma trennt dann Breite und Tiefe (600,40 = 600 × 40); Kommazahlen mit Strichpunkt: 600,5;400 */
function vcbEnter(){const raw=$('rmvcb').value.trim();if(!raw)return;const list=op&&op.t==='rect'&&!/[;x×\s]/.test(raw)&&(raw.match(/,/g)||[]).length===1?raw.split(','):raw.split(/[;x×\s]+/),nums=list.map(pnum);if(nums.length>(op&&op.t==='rect'?2:1)){status(`„${raw}“: zu viele Zahlen – ${op&&op.t==='rect'?'Breite;Tiefe, z. B. 600;400':'hier nur ein Maß'}.`);return}if(!nums.length||nums.some(v=>v==null)){status(`„${raw}“ nicht verstanden – Zahl oder Rechnung wie 720-2*19, zwei Maße mit Strichpunkt: 600;400`);return}if(nums.some(q=>Math.abs(q)>1e5)){status('Zu groß – höchstens 100 m (100000 mm).');return}const v=nums[0];
 if(op&&op.t==='rect'){const q=op.p1?rectOf(op.p0,op.p1,op.n):{sa:1,sb:1},[u,vv]=UV[op.face.i+','+op.face.sign],L=Math.abs(v),B=Math.abs(nums[1]!=null?nums[1]:v);op.p1=add(add(op.p0,mul(u,L*q.sa)),mul(vv,B*q.sb));finishRect();return}
 if(op&&op.t==='circ'){op.r=Math.abs(v);finishCirc();return}
 if(op&&op.t==='push'){/* wie SketchUp: getippte Zahl gilt in die Richtung, in die gerade gezogen wird */pushTo(op.d<0&&v>0?-v:v);commitPush();return}
 if(op&&op.t==='move'){const b=body(op.id),dir=op.lock!=null?(()=>{const a=[0,0,0];a[op.lock]=op.dir?Math.sign(op.dir[op.lock])||1:1;return a})():op.dir||[1,0,0];b.o=add(op.o0,mul(dir,v)).map(num);commitMove();return}
 /* letzten Zug korrigieren – nur solange seitdem nichts anderes geändert wurde */
 if(!op&&tool==='push'&&lastPush&&lastPush.chg===A.chg&&body(lastPush.id)&&JSON.stringify(body(lastPush.id))===lastPush.neu){{const tb=JSON.parse(lastPush.orig);resize(tb,lastPush.face,v);if(JSON.stringify(tb)===lastPush.orig){status('So lässt sich der Zug nicht ändern – mindestens 1 mm.');return}}const b=body(lastPush.id);A.commit(()=>{for(const k of Object.keys(b))delete b[k];Object.assign(b,JSON.parse(lastPush.orig));resize(b,lastPush.face,v)});lastPush.neu=JSON.stringify(b);lastPush.chg=A.chg;refresh(true);setVcb(de(v));status(`Letzten Zug auf ${de(v)} mm geändert.`);return}
 if(!op&&tool==='sel'&&selId!=null){status('Zum Ändern der Maße rechts unter „Objektinfo“ eintragen.');return}
 status('Erst einen Punkt setzen bzw. eine Fläche anklicken, dann das Maß eintippen.')}
function hitBody(px,py){const ry=V.ray(px,py);let best=null,bt=Infinity,bf=null;for(const b of R().bodies){const m=box(b);let t0=-Infinity,t1=Infinity,ok=true,face=null;
  for(let i=0;i<3;i++){const lo=m[i]-(m[i+3]-m[i]<0.5?0.5:0),hi=m[i+3]+(m[i+3]-m[i]<0.5?0.5:0);if(Math.abs(ry.d[i])<1e-9){if(ry.o[i]<lo||ry.o[i]>hi){ok=false;break}}else{let a=(lo-ry.o[i])/ry.d[i],c=(hi-ry.o[i])/ry.d[i],sg=-1;if(a>c){[a,c]=[c,a];sg=1}if(a>t0){t0=a;face={i,sign:sg}}t1=Math.min(t1,c)}}
  if(ok&&t0<=t1&&t1>0&&t0<bt){bt=t0;best=b;bf=face}}return best?{b:best,face:bf,p:add(ry.o,mul(ry.d,Math.max(bt,0))),ry}:null}
/* Fläche ziehen: Körper in Richtung einer Raumachse größer/kleiner machen. face = {i: Achse, sign: +1 obere/rechte/hintere, −1 untere/linke/vordere Fläche}, d = nach außen (mm) */
function axisOf(b,i){const w=wOf(b);for(const[k,a]of[['L',b.u],['B',b.v],['H',w]])if(Math.abs(a[i])>0.5)return{k,a,s:Math.sign(a[i])}}
function resize(b,face,d){const ax=axisOf(b,face.i),grow=(k,a,dd,minEnd)=>{const nv=Math.max(k==='H'&&b.kind==='plane'?0:1,num(b[k]+dd)),real=nv-b[k];b[k]=nv;if(minEnd)b.o=sub(b.o,mul(a,real)).map(num);return real};
 const minEnd=(ax.s>0&&face.sign<0)||(ax.s<0&&face.sign>0);
 /* flache Fläche (Rechteck, Kreis, Ebene): in beide Richtungen zu einem Körper ziehen */
 if(ax.k==='H'&&b.H<=1e-9&&['plane','cyl'].includes(b.kind)){if(Math.abs(d)<1)return;const w=wOf(b),out=face.sign*ax.s>0;/* zieht man in Richtung der Normalen? */
  const dd=out?d:-d;if(dd>0){b.H=num(dd)}else{b.H=num(-dd);b.o=add(b.o,mul(w,dd)).map(num)}if(b.kind==='plane'){b.kind='box';if(b.name==='Ebene'||b.name==='Fläche')b.name='Quader'}else if(b.name==='Kreisfläche')b.name='Zylinder';return}
 if(b.kind==='box'||b.kind==='plane'){grow(ax.k,ax.a,d,minEnd);return}
 if(ax.k==='H'&&(b.kind==='ext'||b.kind==='cyl'||b.kind==='cone')){grow('H',ax.a,d,minEnd);return}
 if(b.kind==='ext')return'Bei einem Formteil lässt sich nur die Höhe ziehen – die Form änderst du in der Zeichnung.';
 if(b.kind==='mesh')return'Bei einem STL-Modell bitte die Maße rechts unter „Objektinfo“ ändern.';
 /* runde Körper: Durchmesser ändern, Mitte bleibt */
 const w=wOf(b);if(b.kind==='tor'&&ax.k==='H'){const r=grow('H',w,2*d,false);b.o=sub(b.o,mul(w,r/2)).map(num);if(b.H>b.L/2)b.H=num(b.L/2);return}
 const nd=Math.max(2,num(b.L+2*d)),real=nd-b.L;b.L=b.B=nd;b.o=sub(sub(b.o,mul(b.u,real/2)),mul(b.v,real/2)).map(num);if(b.kind==='sph'){b.H=nd;b.o=sub(b.o,mul(w,real/2)).map(num)}if(b.kind==='tor')b.H=Math.min(b.H,num(nd/2));if(b.kind==='cone')b.D2=Math.min(b.D2||0,nd)}
const sizeAlong=(b,i)=>{const m=box(b);return num(m[i+3]-m[i])};
const isRound=(b,i)=>b.kind==='sph'||(['cyl','cone'].includes(b.kind)&&axisOf(b,i).k!=='H')||b.kind==='tor';
const planeHit=(ry,p0,n)=>{const dn=dot(ry.d,n);if(Math.abs(dn)<1e-6)return null;const t=dot(sub(p0,ry.o),n)/dn;return t>0?add(ry.o,mul(ry.d,t)):null};
/* Einrasten: Flächen an Flächen anderer Körper (bündig oder anstoßend) und an den Boden */
/* Einrast-Abstand: etwa 10 Bildpunkte, egal wie weit gezoomt ist */
const tolPx=px=>px*2*V.cam.dist*Math.tan(0.3)/Math.max(200,$('rm3d').clientHeight);
/* nur Körper in der Nähe zählen: in den beiden anderen Richtungen überlappend oder höchstens gap entfernt */
const near=(m,q,i,gap)=>[0,1,2].every(j=>j===i||(q[j]<=m[j+3]+gap&&q[j+3]>=m[j]-gap));
function snap(b,axes){const m=box(b),tol=tolPx(10),d=[0,0,0];for(const i of axes){let best=null;const cand=[];for(const o of R().bodies){if(o===b)continue;const q=box(o);if(near(m,q,i,tolPx(40)))cand.push(q[i],q[i+3])}if(i===2)cand.push(0);
  for(const c of cand)for(const mine of[m[i],m[i+3]]){const dd=c-mine;if(Math.abs(dd)<tol&&(best===null||Math.abs(dd)<Math.abs(best)))best=dd}if(best!==null)d[i]=best}return d}
function pos(e){const r=$('rm3d').getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
/* nächster Punkt einer Geraden (p0 + n·t) zum Sehstrahl */
function lineT(ry,p0,n){const b=dot(ry.d,n),den=1-b*b;if(den<1e-6)return null;const w0=sub(p0,ry.o);return(b*dot(ry.d,w0)-dot(n,w0))/den}
/* ----- Körper anlegen ----- */
function place(b){/* neben das Vorhandene stellen */const others=R().bodies.filter(x=>x!==b);if(others.length){const m=boxAll(others),q=box(b);moveBy(b,[m[3]+50-q[0],m[1]-q[1],-q[2]])}}
const PRIM={box:{name:'Quader',L:600,B:400,H:19},sph:{name:'Kugel',L:200,B:200,H:200},cyl:{name:'Zylinder',L:200,B:200,H:300},cone:{name:'Kegel',L:200,B:200,H:300,D2:0},tor:{name:'Torus',L:300,B:300,H:60},plane:{name:'Ebene',L:1000,B:1000,H:0}};
function addFromDrawing(){const tgtId=selId;let placedOn=null;const c=A.contours(),H=val('rn_X')||19;if(!c.list.length){msg('In der Zeichnung ist keine geschlossene Kontur. Erst im Zeichenprogramm eine zeichnen (z. B. Rechteck oder Kreis).');return}
 let used=R().bodies.filter(b=>b.kind==='ext').reduce((s,b)=>s+extPts(b),0),skip=0,cutH=0;const list=[];
 for(const q of c.list){if(q.outer.length>MAXPTS){skip++;continue}let hs=q.holes.slice(0,MAXHOLES),n=q.outer.length;cutH+=q.holes.length-hs.length;hs=hs.filter(h=>(n+h.length<=MAXPTS)?(n+=h.length,true):(cutH++,false));if(used+n>MAXALL){skip++;continue}used+=n;list.push({...q,holes:hs})}
 if(!list.length){msg('Die Konturen sind zu fein oder zu viele für den 3D-Modus (höchstens 300 Löcher und 50 000 Punkte je Teil).');return}
 if(skip||cutH)msg(`Für den 3D-Modus vereinfacht: ${skip?skip+' Kontur(en) zu groß und weggelassen':''}${skip&&cutH?', ':''}${cutH?cutH+' Löcher weggelassen (höchstens 300 je Teil)':''}.`);
 c.list=list;A.commit(()=>{let last=null;for(const q of c.list){last=newBody({src2d:[num(q.at[0]),num(q.at[1])],name:'Formteil',kind:'ext',L:q.w,B:q.h,H,poly:{outer:q.outer,holes:q.holes},o:[num(q.at[0]),num(q.at[1]),0]})}
  /* ist ein Teil mit Bezug zur Zeichnung gewählt (z. B. das gefräste Tablett), kommen die neuen Teile genau an ihre Stelle darauf – in eine Tasche auf deren Boden */
  const neu=R().bodies.slice(-c.list.length),alt=R().bodies.slice(0,-c.list.length),tg=alt.find(x=>x.id===tgtId);
  if(tg&&tg.src2d&&isFlat(tg)){const top=box(tg)[5];c.list.forEach((q,k)=>{const lx=q.at[0]-tg.src2d[0],ly=q.at[1]-tg.src2d[1];neu[k].o=[num(tg.o[0]+lx),num(tg.o[1]+ly),num(top-floorAt(tg,[lx+q.w/2,ly+q.h/2]))]});placedOn=tg}
  else if(alt.length){const m=boxAll(alt),q=boxAll(neu);for(const b of neu)moveBy(b,[m[3]+50-q[0],m[1]-q[1],0])}selId=last.id});
 msg(`${c.list.length} Kontur${c.list.length>1?'en':''} ${c.bySel?'(die gewählten) ':''}hochgezogen${placedOn?` und an ihre Stelle auf „${placedOn.name}“ gesetzt`:''}.`);refresh()}
function addFromKorpus(){const K=window.KORPUS,ps=K.parts();if(!ps.length)return;A.commit(()=>{const alt=[...R().bodies],neu=[];for(const p of ps)neu.push(newBody({name:p.name,L:p.W,B:p.H,H:p.T,o:[...p.o],u:[...p.u],v:[...p.v],mat:p.matId||'',...(p.rod?{tint:[0.8,0.83,0.87],rod:1}:{})}));
  if(alt.length){const m=boxAll(alt),q=boxAll(neu);for(const b of neu)moveBy(b,[m[3]+50-q[0],m[1]-q[1],0])}selId=null});msg(`Schrank übernommen: ${ps.length} Körper. Er ist jetzt vom Korpusplaner gelöst – Bohrungen bleiben im Planer.`);refresh();V&&V.fit()}
const val=id=>{const el=$(id);if(!el)return null;const v=pnum(el.value);return v!=null&&v>0?v:null};
function msg(t){$('rmmsg').textContent=t;clearTimeout(msg.t);msg.t=setTimeout(()=>$('rmmsg').textContent='',7000)}
const dims3=b=>[b.L,b.B,b.H].slice().sort((x,y)=>y-x),dimTxt=b=>b.kind==='sph'?'Ø '+de(b.L):b.kind==='cyl'&&b.H<0.01?'Ø '+de(b.L)+' (Fläche)':b.kind==='cyl'||b.kind==='cone'?'Ø '+de(b.L)+' × '+de(b.H):b.kind==='tor'?'Ø '+de(b.L)+' · Rohr Ø '+de(b.H):b.kind==='plane'?de(b.L)+' × '+de(b.B):dims3(b).map(de).join(' × ');
/* ----- Werkzeugleiste und Fächer (rechts) ----- */
function buildTools(){$('rmtools').innerHTML=GRP.map(gr=>gr.map(k=>{const T=TOOLS[k];return`<button class="rmtb ${k===tool?'on':''}" data-tool="${k}" title="${T.n} (${T.kl})" aria-label="${T.n}"><svg viewBox="0 0 24 24"><path d="${T.i}"/></svg></button>`}).join('')).join('<span class="rmtsep"></span>')}
const ICO={box:'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',sph:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12c0 2 4 3.5 9 3.5s9-1.5 9-3.5',cyl:'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6',cone:'M12 3L5 18c0 1.7 3.1 3 7 3s7-1.3 7-3z',tor:'M12 6c5 0 9 2.7 9 6s-4 6-9 6-9-2.7-9-6 4-6 9-6zM12 10.5c1.9 0 3.5.7 3.5 1.5s-1.6 1.5-3.5 1.5-3.5-.7-3.5-1.5 1.6-1.5 3.5-1.5',plane:'M3 16l6-8h12l-6 8z'};
function side(){const r=R(),inp=(id,lab,v)=>`<div class="pr"><label for="${id}">${lab}</label><input id="${id}" type="text" inputmode="decimal" value="${de(v)}"></div>`,MATS=window.KORPUS.MATS;
 const keep={};for(const id of['rn_X']){const el=$(id);if(el)keep[id]=el.value}
 const sec=(id,title,body)=>`<details class="kpsec rmsec" data-sec="${id}" ${traySec[id]?'open':''}><summary><b>${title}</b><span></span></summary><div class="kpsecb">${body}</div></details>`;
 $('rmside').innerHTML=sec('info','Objektinfo','<div id="rmsel"></div>')
  +sec('mat','Materialien',`<div class="rmsw">${MATS.map(q=>`<button data-mat="${q[0]}" class="${curMat===q[0]?'on':''}" title="${q[0]?q[0]+' '+q[1]:q[1]}" style="background:rgb(${q[2].map(v=>Math.round(v*255)).join(',')})"></button>`).join('')}</div><p class="muted kpnote" id="rmmatn">${A.esc(curMat?curMat+' '+window.KORPUS.mat(curMat)[1]:'Holz neutral')} – anklicken überträgt aufs Gewählte, mit dem Farbeimer (B) auf weitere Körper.</p>`)
  +sec('ins','Einfügen',`<div class="rmprim">${Object.keys(PRIM).map(k=>`<button data-prim="${k}" title="${PRIM[k].name} einfügen"><svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg>${PRIM[k].name}</button>`).join('')}</div>
   <div class="rmsep"></div>${inp('rn_X','Höhe beim Hochziehen',19)}<button class="btn" id="rn_ext" style="width:100%">Kontur aus der Zeichnung hochziehen</button><button class="btn" id="rn_stl" style="width:100%;margin-top:6px">STL-Datei einfügen …</button><p class="muted kpnote">Nimmt die im Zeichenprogramm gewählten geschlossenen Konturen, sonst alle. Löcher bleiben erhalten.</p>
   <button class="btn" id="rn_kp" style="width:100%">Schrank aus dem Korpusplaner holen</button>`)
  +sec('out',`Gliederung (${r.bodies.length})`,r.bodies.length?`<div class="rmlist">${r.bodies.map(b=>`<button class="rmit ${b.id===selId?'on':''}" data-rmid="${b.id}"><b>${A.esc(b.name)}</b><span>${dimTxt(b)}</span></button>`).join('')}</div>`:'<p class="muted">Noch keine Körper.</p>');
 $('rmside').querySelectorAll('details.rmsec').forEach(d=>d.addEventListener('toggle',()=>{traySec[d.dataset.sec]=d.open}));
 for(const id in keep)if($(id))$(id).value=keep[id];
 $('rmside').querySelectorAll('[data-prim]').forEach(bt=>bt.onclick=()=>addPrim(bt.dataset.prim));$('rn_ext').onclick=addFromDrawing;$('rn_stl').onclick=()=>$('rmstl').click();$('rn_kp').onclick=addFromKorpus;
 $('rmside').querySelectorAll('[data-mat]').forEach(bt=>bt.onclick=()=>{curMat=bt.dataset.mat;const b=body(selId);if(b)A.commit(()=>{b.mat=curMat});refresh()});
 $('rmside').querySelectorAll('[data-rmid]').forEach(bt=>bt.onclick=()=>{selId=+bt.dataset.rmid;refresh(true)});fillSel()}
const roundFull=k=>['sph','cyl','cone','tor'].includes(k)&&R().bodies.filter(b=>['sph','cyl','cone','tor'].includes(b.kind)).length>=MAXROUND;
function addPrim(kind){if(!PRIM[kind])return;if(roundFull(kind)){msg('Höchstens 500 runde Körper (Kugel, Zylinder, Kegel, Torus).');return}let b;A.commit(()=>{b=newBody({kind,...PRIM[kind]});place(b);selId=b.id});refresh();ensureVisible(b)}
function ensureVisible(b){if(!V||!b)return;const m=box(b),cv=$('rm3d'),ok=[[m[0],m[1],m[2]],[m[3],m[4],m[5]]].every(q=>{const p=V.project(q);return p&&p[0]>20&&p[1]>40&&p[0]<cv.clientWidth-20&&p[1]<cv.clientHeight-20});if(R().bodies.length===1||!ok){V.fit();drawOver()}}
const addBox=()=>addPrim('box');
function fillSel(){const el=$('rmsel'),b=body(selId);if(!el)return;if(!b){el.innerHTML='<p class="muted">Nichts gewählt. Körper anklicken (Auswählen, Leertaste).</p>';return}if(el.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'&&op)return;
 const m=box(b),inp=(id,lab,v,ro)=>`<div class="pr"><label for="${id}">${lab}</label><input id="${id}" type="text" inputmode="decimal" value="${typeof v==='number'?de(v):A.esc(v)}" ${ro?'readonly':''}></div>`,MATS=window.KORPUS.MATS;
 el.innerHTML=`<div class="pr"><label for="rs_name">Name</label><input id="rs_name" type="text" value="${A.esc(b.name)}" style="text-align:left"></div>
  ${{box:()=>inp('rs_L','Länge',b.L)+inp('rs_B','Breite',b.B)+inp('rs_H','Höhe / Stärke',b.H)+inp('rs_rv','Ecken abrunden, Radius (senkrechte Kanten)',b.rv||0)+inp('rs_rr',(b.rnd&&b.rnd.f?'Fase':'Kanten abrunden')+', Maß (0 = eckig)',b.rnd?b.rnd.r:0)+`<div class="rmedges" role="group" aria-label="Welche Kanten">${[['f','vorn'],['b','hinten'],['l','links'],['r','rechts']].map(([k,t])=>`<label><input type="checkbox" data-edge="${k}" ${!b.rnd||b.rnd.e.includes(k)?'checked':''}> ${t}</label>`).join('')}</div><div class="rmedges" role="group" aria-label="Art"><label><input type="checkbox" id="rs_ru" ${b.rnd&&b.rnd.u?'checked':''}> auch unten</label><label><input type="checkbox" id="rs_rf" ${b.rnd&&b.rnd.f?'checked':''}> Fase statt Rundung</label></div>`,plane:()=>inp('rs_L','Länge',b.L)+inp('rs_B','Breite',b.B),sph:()=>inp('rs_D','Durchmesser',b.L),cyl:()=>inp('rs_D','Durchmesser',b.L)+inp('rs_H','Höhe',b.H),cone:()=>inp('rs_D','Durchmesser unten',b.L)+inp('rs_D2','Durchmesser oben',b.D2||0)+inp('rs_H','Höhe',b.H),tor:()=>inp('rs_D','Außendurchmesser',b.L)+inp('rs_H','Rohrdurchmesser',b.H),ext:()=>inp('rs_LB','Grundfläche',de(b.L)+' × '+de(b.B),true)+inp('rs_H','Höhe',b.H),mesh:()=>inp('rs_L','Länge',b.L)+inp('rs_B','Breite',b.B)+inp('rs_H','Höhe',b.H)+'<p class="muted kpnote">Freiform-Körper (STL oder Boolesche Operation) – Länge, Breite und Höhe strecken ihn.</p><button class="btn" id="rs_split" style="width:100%;margin-bottom:6px">In Einzelteile zerlegen</button>'}[b.kind]()}
  <div class="rm3"><label>Lage (linke vordere untere Ecke)</label><input id="rs_x" type="text" inputmode="decimal" value="${de(m[0])}" aria-label="X"><input id="rs_y" type="text" inputmode="decimal" value="${de(m[1])}" aria-label="Y"><input id="rs_z" type="text" inputmode="decimal" value="${de(m[2])}" aria-label="Z"><span style="color:light-dark(#c2381f,#ff7a5c)">X</span><span style="color:light-dark(#1a7f37,#3fb950)">Y</span><span style="color:light-dark(#1f5fd1,#6aa6ff)">Z</span></div>
  <div class="pr"><label for="rs_mat">Material</label><select id="rs_mat">${MATS.map(q=>`<option value="${q[0]}" ${(b.mat||'')===q[0]?'selected':''}>${q[0]?q[0]+' '+q[1]:q[1]}</option>`).join('')}</select></div>
  ${['box','ext'].includes(b.kind)&&isFlat(b)?'<button class="btn" id="rs_2d" style="width:100%;margin:4px 0 8px" title="Umriss und Fräsungen als Zeichnung für die Origin">In die Zeichnung (für die Origin)</button>':''}
  <details class="rmcut" ${cutP.open?'open':''}><summary>Aus der Zeichnung fräsen (Tasche, Gravur)</summary><p class="muted kpnote">Im Zeichenprogramm den Umriss des Teils und die Formen wählen – sie werden an derselben Stelle von oben in diesen Körper gefräst.</p><div class="pr"><label for="rc_mode">Art</label><select id="rc_mode"><option value="tasche" ${cutP.mode==='tasche'?'selected':''}>Tasche / Aussparung (Fläche ausfräsen)</option><option value="gravur" ${cutP.mode==='gravur'?'selected':''}>Gravur (Linien als Nut)</option></select></div>${inp('rc_d','Tiefe mm',cutP.d)}${inp('rc_w','Linienbreite mm (Gravur)',cutP.w)}<button class="btn" id="rc_go" style="width:100%">Jetzt fräsen</button>${b.cuts&&b.cuts.length?`<button class="btn" id="rc_clear" style="width:100%;margin-top:6px">Fräsungen entfernen (${b.cuts.length})</button>`:''}</details>
  <div class="rmrow" title="Boolesche Operationen: gewählten Körper mit einem zweiten verrechnen"><button class="btn" data-bool="union">Vereinigen …</button><button class="btn" data-bool="subtract">Abziehen …</button><button class="btn" data-bool="intersect">Schnittmenge …</button></div>
  <div class="rmmir"><span>Spiegeln</span><button class="btn" data-mir="0" title="an der roten Achse (links ↔ rechts)"><b style="color:light-dark(#c2381f,#ff7a5c)">↔</b> rot</button><button class="btn" data-mir="1" title="an der grünen Achse (vorn ↔ hinten)"><b style="color:light-dark(#1a7f37,#3fb950)">↔</b> grün</button><button class="btn" data-mir="2" title="an der blauen Achse (oben ↔ unten)"><b style="color:light-dark(#1f5fd1,#6aa6ff)">↕</b> blau</button><label><input type="checkbox" id="rs_mircopy" ${mirCopy?'checked':''}> als Kopie daneben</label></div>
  <div class="rmrow"><button class="btn" id="rs_floor">Auf den Boden</button><button class="btn" id="rs_copy" title="Strg+D">Kopieren</button><button class="btn" id="rs_del" title="Entf">Löschen</button></div>`;
 const on=(id,fn)=>{const x=$(id);if(!x)return;x.addEventListener('keydown',e=>{if(e.key==='Enter')x.blur()});x.addEventListener('change',()=>{fn(x);refresh(true)})},nv=x=>pnum(x.value);
 on('rs_name',x=>{const t=x.value.trim();if(t)A.commit(()=>{b.name=t.slice(0,60)})});
 const bad=x=>status(`„${x.value}“ geht nicht – bitte eine Zahl über 0 (Rechnen geht, z. B. 800-2*19).`);
 for(const[id,f]of[['rs_L','L'],['rs_B','B'],['rs_H','H']])on(id,x=>{const v=nv(x);if(!(v>0)){bad(x);return}if(v>10000)status('Höchstens 10 m – auf 10000 gesetzt.');A.commit(()=>{const c0=box(b);b[f]=num(Math.min(v,10000));if(b.kind==='plane'&&f==='H')b.kind='box';const n=box(b);moveBy(b,[c0[0]-n[0],c0[1]-n[1],c0[2]-n[2]])})});
 ['rs_x','rs_y','rs_z'].forEach((id,i)=>on(id,x=>{const v=nv(x);if(v==null||Math.abs(v)>1e6){status(v==null?`„${x.value}“ ist keine Zahl.`:'Höchstens 1 km vom Nullpunkt.');return}A.commit(()=>{const d=[0,0,0];d[i]=v-box(b)[i];moveBy(b,d)})}));
 on('rs_D',x=>{const v=nv(x);if(!(v>0)){bad(x);return}A.commit(()=>{const c0=box(b);b.L=b.B=num(Math.min(v,10000));if(b.kind==='sph')b.H=b.L;if(b.kind==='tor')b.H=Math.min(b.H,num(b.L/2));if(b.kind==='cone')b.D2=Math.min(b.D2||0,b.L);const n=box(b);moveBy(b,[c0[0]-n[0],c0[1]-n[1],c0[2]-n[2]])})});
 on('rs_D2',x=>{const v=nv(x);if(v!=null&&v>=0)A.commit(()=>{b.D2=num(Math.min(v,b.L))})});
 on('rs_mat',x=>A.commit(()=>{b.mat=x.value}));
 {const sp=$('rs_split');if(sp)sp.onclick=splitSel;const t2=$('rs_2d');if(t2)t2.onclick=toDrawing2D;const cg=$('rc_go');if(cg)cg.onclick=cutFromDrawing;{const dt=$('rmside').querySelector('.rmcut');if(dt)dt.addEventListener('toggle',()=>{cutP.open=dt.open})}const cc=$('rc_clear');if(cc)cc.onclick=()=>{A.commit(()=>{delete b.cuts});refresh(true);status('Fräsungen entfernt.')}}
 on('rs_rv',x=>{const v=nv(x);if(v==null||v<0){status(`„${x.value}“ ist kein Radius.`);return}A.commit(()=>{if(v>0)b.rv=num(Math.min(v,1e4));else delete b.rv});if(v>0&&rvR(b)<v-1e-6)status(`Radius auf ${de(rvR(b))} begrenzt (halbe Länge bzw. Breite).`)});
 /* Kanten abrunden */const cutRndMsg='Der Körper hat Fräsungen – dazu geht nur „rundum oben abrunden“. Fase, „auch unten“ oder einzelne Kanten erst nach „Fräsungen entfernen“.';const edges=()=>[...$('rmside').querySelectorAll('[data-edge]')].filter(x=>x.checked).map(x=>x.dataset.edge).join('');
 on('rs_rr',x=>{const v=nv(x);if(v==null||v<0){status(`„${x.value}“ ist kein Radius.`);return}const e=edges();if(v>0&&!e){status('Erst mindestens eine Kante anhaken.');return}const q=v>0?{r:num(Math.min(v,1e4)),e,...($('rs_ru').checked?{u:1}:{}),...($('rs_rf').checked?{f:1}:{})}:null;if(b.cuts&&b.cuts.length&&!rndCutOk(q)){msg(cutRndMsg);refresh(true);return}A.commit(()=>{if(q)b.rnd=q;else delete b.rnd});if(v>0&&rndR(b)<v-1e-6)status(`Radius auf ${de(rndR(b))} begrenzt (Höhe bzw. halbe Breite).`)});
 for(const[id,f]of[['rs_ru','u'],['rs_rf','f']]){const c=$(id);if(c)c.onchange=()=>{if(!b.rnd){if(!(nv($('rs_rr'))>0))status('Erst ein Maß eintragen.');return}const q={...b.rnd};if(c.checked)q[f]=1;else delete q[f];if(b.cuts&&b.cuts.length&&!rndCutOk(q)){msg(cutRndMsg);refresh(true);return}A.commit(()=>{b.rnd=q});refresh()}}
 $('rmside').querySelectorAll('[data-edge]').forEach(c=>c.onchange=()=>{if(!b.rnd)return;const e=edges();if(e&&b.cuts&&b.cuts.length&&!rndCutOk({...b.rnd,e})){msg(cutRndMsg);refresh(true);return}A.commit(()=>{if(e)b.rnd={...b.rnd,e};else delete b.rnd});refresh(true)});
 $('rmside').querySelectorAll('[data-mir]').forEach(bt=>bt.onclick=()=>mirrorSel(+bt.dataset.mir));{const mc=$('rs_mircopy');if(mc)mc.onchange=()=>{mirCopy=mc.checked}}
 $('rmside').querySelectorAll('[data-bool]').forEach(bt=>bt.onclick=()=>startBool(bt.dataset.bool));
 $('rs_floor').onclick=()=>{A.commit(()=>moveBy(b,[0,0,-box(b)[2]]));refresh(true)};$('rs_copy').onclick=copySel;$('rs_del').onclick=removeSel}
/* Spiegeln an der roten (0), grünen (1) oder blauen (2) Achse durch die Mitte des Körpers – als Kopie daneben oder an Ort und Stelle.
   Einfache Körper bleiben bearbeitbar (Maße, Rundungen, Fräsungen werden mitgespiegelt), sonst wird ein Freiform-Körper daraus. */
let mirCopy=true;
function mirrorBody(b,ax){const k=Math.abs(b.u[ax])>0.5?'L':Math.abs(b.v[ax])>0.5?'B':'H',fx=k==='L',fy=k==='B';
 const mp=p=>[fx?b.L-p[0]:p[0],fy?b.B-p[1]:p[1]],mpoly=pg=>({outer:pg.outer.map(mp).reverse(),holes:pg.holes.map(h=>h.map(mp).reverse())});
 if(b.kind==='mesh'){const m=b.mesh,j=k==='L'?0:k==='B'?1:2,S0=[m.L0,m.B0,m.H0][j],v=m.v.slice();for(let i=j;i<v.length;i+=3)v[i]=num(S0-v[i]);/* Umlaufsinn umdrehen, sonst zeigen die Flächen nach innen */for(let t=0;t<v.length;t+=9)for(let q=0;q<3;q++){const a=v[t+3+q];v[t+3+q]=v[t+6+q];v[t+6+q]=a}b.mesh={...m,v};return b}
 if(k==='H'){if((b.kind==='cone'&&(b.D2||0)!==b.L)||(b.cuts&&b.cuts.length)||(b.kind==='box'&&b.rnd))return null;return b}/* oben/unten gleich */
 if(b.kind==='ext'){b.poly=mpoly(b.poly)}
 if(b.cuts)b.cuts=b.cuts.map(c=>({...c,polys:c.polys.map(mpoly)}));
 if(b.rnd)b.rnd={...b.rnd,e:[...b.rnd.e].map(c=>fx?{l:'r',r:'l'}[c]||c:{f:'b',b:'f'}[c]||c).join('')};
 if(b.src2d)delete b.src2d;return b}
function mirrorSel(ax){const b=body(selId);if(!b)return;if(mirCopy&&roundFull(b.kind)){msg('Höchstens 500 runde Körper (Kugel, Zylinder, Kegel, Torus).');return}let n;
 A.commit(()=>{const src=JSON.parse(JSON.stringify(b));let res=mirrorBody(src,ax);const m=box(b),c=(m[ax]+m[ax+3])/2;
  if(!res){/* nicht als einfacher Körper darstellbar: als Freiform gespiegelt */const tris=worldTris(b).map(t=>t.map(p=>{const q=[...p];q[ax]=2*c-q[ax];return q})).map(t=>[t[0],t[2],t[1]]);
   if(!mirCopy){const r=R();r.bodies=r.bodies.filter(x=>x!==b)}n=meshFromWorld(tris,{name:b.name,mat:b.mat||''})}
  else if(mirCopy){res.id=undefined;n=newBody(res);n.id=R().nid-1}
  else{for(const key of Object.keys(b))delete b[key];Object.assign(b,res);n=b}
  if(mirCopy){const d=[0,0,0];d[ax]=m[ax+3]-m[ax]+50;moveBy(n,d)}selId=n.id});
 refresh();ensureVisible(n);status(`${mirCopy?'Gespiegelte Kopie daneben gelegt':'Gespiegelt'} (${['rote','grüne','blaue'][ax]} Achse). Rückgängig mit Strg+Z.`)}
function copySel(){const b=body(selId);if(!b)return;if(roundFull(b.kind)){msg('Höchstens 500 runde Körper (Kugel, Zylinder, Kegel, Torus).');return}let n;A.commit(()=>{n=newBody(JSON.parse(JSON.stringify({...b,id:undefined})));n.id=R().nid-1;const m2=box(b);moveBy(n,[m2[3]-m2[0]+50,0,0]);selId=n.id});refresh();ensureVisible(n)}
function removeSel(){const b=body(selId);if(!b)return;cancelOp();A.commit(()=>{const r=R();r.bodies=r.bodies.filter(x=>x!==b)});selId=null;refresh()}
function refresh(light){const r=R();if(selId!=null&&!body(selId))selId=null;if(light){document.querySelectorAll('#rmside [data-rmid]').forEach(bt=>bt.classList.toggle('on',+bt.dataset.rmid===selId));fillSel()}else side();show();
 $('rmempty').hidden=r.bodies.length>0;const m=boxAll(r.bodies);$('rminfo').textContent=r.bodies.length?`${r.bodies.length} Körper · gesamt ${de(m[3]-m[0])} × ${de(m[4]-m[1])} × ${de(m[5]-m[2])} mm`:'leer'}
/* ----- Stückliste, Zuschnitt, Bild ----- */
function list(){const m=new Map();for(const b of R().bodies){const d=dims3(b),key=[b.name,b.kind,d.join('x'),b.D2||0,b.mat||'',b.rod?1:0,b.rnd?b.rnd.r+b.rnd.e:'',b.rv||0,b.cuts?b.id:''].join('|');if(!m.has(key))m.set(key,{b,d,n:0});m.get(key).n++}return[...m.values()]}
function listHTML(print){const rows=list(),K=window.KORPUS;return'<table><tr><th>Nr.</th><th>Körper</th><th>Länge</th><th>Breite</th><th>Stärke</th><th>Material</th><th>Stück</th><th>Hinweis</th></tr>'+rows.map((r,i)=>`<tr><td>${i+1}</td><td>${A.esc(r.b.name)}</td><td>${de(r.d[0])}</td><td>${de(r.d[1])}</td><td>${de(r.d[2])}</td><td>${r.b.rod?'–':A.esc(K.matName(r.b.mat||''))}</td><td>${r.n}</td><td>${r.b.kind==='ext'?'Formteil – Maß ist das umschließende Rechteck':r.b.rod?'Stange/Griff':r.b.kind==='box'&&(r.b.rnd||r.b.rv||r.b.cuts)?[r.b.rv?`Ecken R ${de(r.b.rv)}`:'',r.b.rnd?`Kanten oben R ${de(r.b.rnd.r)}`:'',r.b.cuts?r.b.cuts.map(c=>`${c.g?'Gravur':'Tasche'} ${de(c.d)} tief`).join(', '):''].filter(Boolean).join(' · '):['box'].includes(r.b.kind)?'':KINDS[r.b.kind]+' '+dimTxt(r.b)}</td></tr>`).join('')+'</table>'}
function nest(){const pieces=[];list().forEach((r,i)=>{if(r.b.rod||r.d[2]>60||!['box','ext'].includes(r.b.kind))return;for(let n=0;n<r.n;n++)pieces.push({nr:i+1,name:r.b.name,w:r.d[0],h:r.d[1],matId:r.b.mat||'',T:r.d[2],kind:'Platte'})});return window.KORPUS.nestOf(pieces)}
function openList(){$('rmlBody').innerHTML=listHTML()+`<h4 style="margin:18px 0 4px">Zuschnittplan</h4><p class="muted">Körper bis 60 mm Stärke, verteilt wie im Korpusplaner (Plattenmaß und Sägeblatt stellst du dort unter „Zuschnittplan“ ein). Formteile zählen mit ihrem umschließenden Rechteck.</p>`+window.KORPUS.nestHTMLOf(nest());$('dRml').classList.add('open')}
function picture(){const cv=$('rm3d'),ov=$('rmov'),url=V.shot(),c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;return new Promise(res=>{const im=new Image();im.onload=()=>{const g=c.getContext('2d');g.drawImage(im,0,0);if(ov.width)g.drawImage(ov,0,0,c.width,c.height);res(c)};im.src=url})}
async function savePic(){const c=await picture();c.toBlob(async bl=>{const n=await A.saveBlob(A.baseName()+'-3D.png',bl,'image/png','Bild');if(n)msg('Bild gespeichert: '+n)},'image/png')}
async function printAll(){const c=await picture(),printPage=A.printPage;
 printPage(A.baseName()+" 3D",`@page{size:A4 landscape;margin:10mm}body{font:11pt Arial,sans-serif;margin:0}img{max-width:100%;max-height:150mm;display:block;margin:0 auto 10px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 7px;text-align:left;font-size:10pt}h4{margin:14px 0 4px}.kpsheet{page-break-inside:avoid;margin-bottom:10px}.muted{color:#555;font-size:9.5pt}.kpsheet svg{max-height:120mm}`,`<h2 style="margin:0">${A.esc(A.kopfP())}</h2>${A.kopfLine()}<img src="${c.toDataURL('image/png')}">${listHTML()}`)}
/* ----- Fenster ----- */
const isOpen=()=>$('rm').classList.contains('open');
const hooks={down:hooksDown,move:hooksMove,up:hooksUp,draw:()=>drawOver()};
function open(){A.cancel();R();if(window.KORPUS&&window.KORPUS.isOpen())window.KORPUS.close();$('rm').classList.add('open');
 if(!bound){bound=true;V=window.CAD3D.create($('rm3d'),hooks);buildTools();
  $('rm').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;const a=b.dataset.rm;if(a==='close')close();else if(a==='list')openList();else if(a==='pic')savePic();else if(a==='print')printAll();else if(a==='undo'){cancelOp();A.undo();refresh()}else if(a==='fit')V.fit();else V.view(a)});
  $('rmtools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(b)setTool(b.dataset.tool)});
  $('rm3d').addEventListener('pointermove',e=>{if(e.buttons)return;hooksMove(e)});$('rm3d').addEventListener('pointerleave',()=>{hover=null;if(!op)infer=null;drawOver()});
  /* Antippen des Maßfelds markiert den Inhalt – Tippen ersetzt dann die Zahl, statt sie zu verlängern (iPad) */
  {const el=$('rmvcb');let tap=false;el.addEventListener('pointerdown',()=>{tap=document.activeElement!==el});el.addEventListener('click',()=>{if(tap){tap=false;try{el.setSelectionRange(0,el.value.length)}catch(e){}}})}
  $('rmstl').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)addSTL(f)});
  $('rmax').addEventListener('click',e=>{const bt=e.target.closest('[data-ax]');if(!bt)return;const k=+bt.dataset.ax;if(tool==='rot'){rotAx=k;status();return}if(op&&op.t==='move'){op.lock=op.lock===k?null:k;status(op.lock!=null?'Richtung gesperrt auf '+AXN[op.lock]+' – nochmal tippen hebt die Sperre auf':'');drawOver()}});
  $('rmvcb').addEventListener('keydown',e=>{e.stopPropagation();if((/^[a-wyzA-WYZ]$/.test(e.key)||(e.key===' '&&!$('rmvcb').value.trim()))&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('rmvcb').blur();key(e);return}if(e.key==='Enter'){e.preventDefault();vcbEnter();$('rmvcb').blur()}else if(e.key==='Escape'){$('rmvcb').blur();key({key:'Escape',preventDefault(){},target:document.body})}});
  $('rmempty').addEventListener('click',e=>{const b=e.target.closest('[data-prim],[data-tool]');if(!b)return;if(b.dataset.prim)addPrim(b.dataset.prim);else setTool(b.dataset.tool)});
  $('rmdims').addEventListener('change',e=>{showDims=e.target.checked;drawOver()});
  $('dRml').addEventListener('click',e=>{if(e.target.closest('[data-rml="print"]'))printAll()});
  new ResizeObserver(()=>drawOver()).observe($('rm3d'))}
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();selId=null;op=null;lastPush=null;tapeRes=null;side();setTool('sel');V.setModel(model(),false);refresh(true);if(!V.ok)msg('Dieser Browser kann leider kein 3D anzeigen.')}
function close(){cancelOp();$('rm').classList.remove('open');$('dRml').classList.remove('open')}
function key(e){const t=e.target,inField=t&&t.closest&&t.closest('#rm,#dRml')&&(t.tagName==='INPUT'||t.tagName==='SELECT'||t.tagName==='TEXTAREA');
 if(document.querySelector('#dHelp.open')){if(e.key==='Escape')$('dHelp').classList.remove('open');return}
 if(e.key==='F1'){e.preventDefault();A.help('r');return}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();e.shiftKey?A.saveAs():A.save();return}
 if(e.key==='Escape'){e.preventDefault();if($('dRml').classList.contains('open'))$('dRml').classList.remove('open');else if(op){cancelOp()}else if(tapeRes){tapeRes=null;status();drawOver()}else if(tool!=='sel')setTool('sel');else if(selId!=null){selId=null;refresh(true)}return}
 if(inField)return;
 if(e.ctrlKey||e.metaKey){const k=e.key.toLowerCase();if(/^[a-z]$/.test(k)&&!'zysd'.includes(k)&&!e.altKey){e.preventDefault();if(k==='r'||k==='k'){setTool(k==='r'?'rect':'circ');return}status(k==='o'||k==='n'||k==='p'?'Öffnen, Neu und Drucken gehen im Zeichenprogramm – „Zurück“ oben rechts. Im 3D-Modus: „Drucken“ oben.':'Dieses Strg-Kürzel gibt es im 3D-Modus nicht – F1 zeigt die Tasten.');return}if(k==='z'){e.preventDefault();cancelOp();e.shiftKey?A.redo():A.undo();refresh()}else if(k==='y'){e.preventDefault();A.redo();refresh()}else if(k==='d'&&selId!=null){e.preventDefault();copySel()}
  else if((e.key==='Control'||e.key==='Meta')&&!e.repeat){if(op&&op.t==='move'){op.copy=!op.copy;status()}}return}
 /* Zahlen gehen direkt ins Feld „Maße“ (wie in SketchUp) */
 if(/^[0-9.,;+\-(]$/.test(e.key)&&(op||TOOLS[tool].vl||(tool==='push'&&lastPush))){e.preventDefault();const el=$('rmvcb');el.value=document.activeElement===el?el.value+e.key:e.key;el.focus();el.setSelectionRange(el.value.length,el.value.length);return}
 if(e.key==='Enter'&&$('rmvcb').value){e.preventDefault();vcbEnter();return}
 if(op&&op.t==='move'&&['ArrowRight','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();const k={ArrowRight:0,ArrowLeft:1,ArrowUp:2}[e.key];op.lock=op.lock===k?null:k;status(op.lock!=null?'Richtung gesperrt auf '+AXN[op.lock]+' – nochmal dieselbe Pfeiltaste hebt die Sperre auf':'');drawOver();return}
 if(tool==='rot'&&['ArrowRight','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();rotAx={ArrowRight:0,ArrowLeft:1,ArrowUp:2}[e.key];status();return}
 if(!e.altKey){const k=e.key===' '?' ':e.key;const hit=Object.keys(TOOLS).find(n=>TOOLS[n].k===k||(TOOLS[n].k===k.toLowerCase()&&k.length===1&&!e.shiftKey&&TOOLS[n].k!=='Z'));if(hit&&!(hit==='zall'&&!e.shiftKey)){e.preventDefault();if(hit==='zall')V.fit();else setTool(hit);return}}
 if(!e.altKey&&(e.key==='k'||e.key==='v')){e.preventDefault();setTool(e.key==='k'?'circ':'move');status(e.key==='k'?'Kreis – im 3D-Modus auch mit C (wie in SketchUp).':'Verschieben – im 3D-Modus auch mit M (wie in SketchUp).');return}
 if(!e.altKey&&/^[lafsz]$/.test(e.key)){status({l:'Eine Linie gibt es hier nicht – Rechteck (R) oder Kreis (C) zeichnen, freie Formen im Zeichenprogramm und dann „Kontur hochziehen“.',a:'Bogen gibt es hier nicht – Kreis (C) oder Kontur aus dem Zeichenprogramm hochziehen.',f:'Versatz gibt es hier nicht – Maße unter „Objektinfo“ ändern.',s:'Skalieren gibt es hier nicht – Maße unter „Objektinfo“ oder mit Drücken/Ziehen (P) ändern.',z:'Zoomen mit dem Mausrad, alles zeigen mit Shift+Z.'}[e.key]);return}
 const b=body(selId);if(!b)return;
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSel();return}
 const st=e.shiftKey?10:1,mv={ArrowLeft:[-st,0,0],ArrowRight:[st,0,0],ArrowUp:[0,st,0],ArrowDown:[0,-st,0],PageUp:[0,0,st],PageDown:[0,0,-st]}[e.key];if(mv&&tool==='sel'){e.preventDefault();A.commit(()=>moveBy(b,mv));refresh(true)}}
return{_push:(id,face,d)=>{const b=body(id);if(!b)return;op={t:'push',id,face,orig:JSON.stringify(b),d:0};pushTo(d);commitPush()},mirrorSel,setMirCopy:v=>{mirCopy=!!v},cutFromDrawing,splitSel,startBool,doBool,worldTris,addSTL,clean,addPrim,setTool,resize,vcbEnter,get tool(){return tool},get op(){return op},get tapeRes(){return tapeRes},pickPoint,open,close,isOpen,key,refresh,list,nest,box,get state(){return R()},get sel(){return selId},select:id=>{selId=id;refresh(true)},addBox,addFromDrawing,addFromKorpus,rotate:(id,ax)=>{A.commit(()=>rotate(body(id),ax));refresh(true)},get viewer(){return V},hooks}})();
/* wiederhergestelltes 3D-Modell aus dem Browserspeicher prüfen */
{const s=window.__cad.S;if(s.raum)s.raum=window.RAUM.clean(s.raum)||undefined}
