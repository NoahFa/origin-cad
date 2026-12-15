// Prüft das Zeichenprogramm im echten Browser: Start, Fräsen, Verbinden, Formen kombinieren, Bohrbilder, Text, SVG/DXF, Vorlagen.
// Aufruf: node tests/check.cjs   (optional: Ordner für Fotos als 1. Angabe)
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const ROOT=path.join(__dirname,'..'),SHOTS=process.argv[2]||null;
const MIME={'.woff2':'font/woff2','.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';const p=path.join(ROOT,f);if(!p.startsWith(ROOT)||!fs.existsSync(p)){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});r.end(fs.readFileSync(p))});
let fails=0;const ok=(c,t,extra='')=>{console.log((c?'  ok   ':'  FEHLER ')+t+(c?'':' '+extra));if(!c)fails++};
const near=(a,b,t=0.05)=>Math.abs(a-b)<=t;
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://localhost:${srv.address().port}/`;
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
 const open=async(vp)=>{const ctx=await b.newContext({viewport:vp,serviceWorkers:'block',acceptDownloads:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load resource/.test(m.text()))errs.push(m.text())});
  await p.addInitScript(()=>{delete window.showSaveFilePicker});await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.__cad);return p};
 const p=await open({width:1440,height:900});
 const C=(...a)=>p.evaluate(a=>{for(const t of a){__cad.inp.value=t;__cad.onEnter()}},a);
 const ents=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__cad.S.ents)));
 const fresh=async()=>{await p.evaluate(()=>{document.getElementById('newB').click()})};
 const areaOf=id=>p.evaluate(id=>__cad.areaOf(id),id);
 const shot=async n=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.evaluate(()=>__cad.zoomAll());await p.screenshot({path:path.join(SHOTS,n+'.png')})}};

 console.log('Start');
 let E=await ents();ok(E.length===7,'Beispielzeichnung geladen');
 let cuts=await p.evaluate(()=>__cad.S.ents.filter(e=>e.t!=='dim').map(e=>__cad.cutOf(e).t));
 ok(cuts.join()==='outside,inside,inside,inside','Automatik: Front = Außen, Topfbohrungen und Langloch = Innen',cuts.join());
 await p.evaluate(()=>__cad.act('cam'));await shot('01-fraesvorschau-beispiel');

 console.log('Fräserbahn');
 await fresh();await C('R','0,0','200,100','R','50,30','@60,40','K','150,50','2','K','30,80','10');
 let r=await p.evaluate(()=>__cad.S.ents.map(e=>{const m=__cad.camOf(e),c=__cad.cutOf(e);return{t:c.t,left:m.left.length,fail:m.fail,center:m.center.length}}));
 ok(r[0].t==='outside'&&r[0].left===0&&r[0].center===1,'Außenkontur: Bahn außen herum, kein Rest');
 ok(r[1].t==='inside'&&r[1].left===4,'Innenausschnitt eckig mit Fräser Ø6: 4 Ecken bleiben stehen',JSON.stringify(r[1]));
 ok(r[2].fail,'Loch Ø4 mit Fräser Ø6: passt nicht');
 ok(!r[3].fail&&r[3].left===0,'Loch Ø20 mit Fräser Ø6: passt');
 // Fräser-Ø am Objekt ändern
 await p.evaluate(()=>{const e=__cad.S.ents[2];__cad.sel.clear();__cad.sel.add(e.id);__cad.updProps();const el=document.getElementById('c_tool');el.value='3';el.dispatchEvent(new Event('change'))});
 r=await p.evaluate(()=>{const e=__cad.S.ents[2];return{tool:e.tool,fail:__cad.camOf(e).fail}});ok(r.tool===3&&!r.fail,'Fräser Ø3 am Loch eingetragen: passt jetzt');
 await p.evaluate(()=>{const el=document.getElementById('c_t');el.value='pocket';el.dispatchEvent(new Event('change'));const d=document.getElementById('c_d');d.value='12,5';d.dispatchEvent(new Event('change'))});
 r=await p.evaluate(()=>__cad.cutOf(__cad.S.ents[2]));ok(r.t==='pocket'&&r.d===12.5,'Frästyp Tasche und Tiefe 12,5 gespeichert');
 await p.evaluate(()=>{const el=document.getElementById('d_tool');el.value='8';el.dispatchEvent(new Event('change'))});
 r=await p.evaluate(()=>[__cad.cutOf(__cad.S.ents[0]).tool,__cad.cutOf(__cad.S.ents[2]).tool]);ok(r[0]===8&&r[1]===3,'Fräser-Standard 8 gilt für alles ohne eigene Angabe');
 await p.keyboard.press('Control+z');r=await p.evaluate(()=>__cad.S.def.tool);ok(r===6,'Rückgängig stellt den Standard wieder her');
 await shot('02-fraeserbahn-ecken');

 console.log('Verbinden');
 await fresh();await C('L','0,0','100,0','100,60','','B','100,60','50,90','0,60','L','0,60','0,0','');
 await p.evaluate(()=>{__cad.act('alle')});await C('VB');E=await ents();
 ok(E.length===1&&E[0].t==='pline'&&E[0].closed&&E[0].bl&&E[0].bl.filter(v=>Math.abs(v)>1e-6).length===1,'3 Linien + 1 Bogen werden eine geschlossene Kontur mit Bogen',JSON.stringify(E).slice(0,200));
 let A=await areaOf(E[0].id);const seg=(()=>{const R=(50*50+30*30)/(2*30),th=2*Math.asin(50/R);return R*R/2*(th-Math.sin(th))})();
 ok(near(A,6000+seg,1),'Fläche stimmt (Rechteck + Bogenstück)',A+' / '+(6000+seg));
 ok((await p.evaluate(()=>__cad.cutOf(__cad.S.ents[0]).t))==='outside','verbundene Kontur wird automatisch Außen');
 await C('VS','5');await p.evaluate(()=>{const e=__cad.S.ents[0];__cad.adv({e,p:[50,0]});__cad.adv({p:[50,20]})});await C('');
 E=await ents();ok(E.length===2&&near(await areaOf(E[1].id),(await p.evaluate(()=>__cad.areaOf(__cad.S.ents[0].id,-5))),1),'Versatz nach innen bei Kontur mit Bogen');
 await fresh();await C('L','0,0','50,0','','L','80,0','120,0','');await p.evaluate(()=>__cad.act('alle'));await C('VB');E=await ents();ok(E.length===2&&E.every(e=>e.t==='line'),'Linien mit Lücke bleiben getrennt');

 console.log('Formen kombinieren');
 const two=async()=>{await fresh();await C('R','0,0','100,100','K','100,50','30')};
 await two();await p.evaluate(()=>__cad.act('alle'));await C('VE');E=await ents();
 ok(E.length===1&&near(await areaOf(E[0].id),10000+Math.PI*900/2,2),'Vereinigen: Rechteck + halber Kreis');
 await two();await p.evaluate(()=>{__cad.sel.add(__cad.S.ents[0].id)});await C('AB');await p.evaluate(()=>{__cad.sel.add(__cad.S.ents[1].id)});await C('');E=await ents();
 ok(E.length===1&&near(await areaOf(E[0].id),10000-Math.PI*900/2,2),'Abziehen: Rechteck minus halber Kreis');
 await two();await p.evaluate(()=>__cad.act('alle'));await C('SM');E=await ents();
 ok(E.length===1&&near(await areaOf(E[0].id),Math.PI*900/2,2),'Schnittmenge: halber Kreis');
 await fresh();await C('R','0,0','100,100','K','50,50','20');await p.evaluate(()=>{__cad.sel.add(__cad.S.ents[0].id)});await C('AB');await p.evaluate(()=>{__cad.sel.add(__cad.S.ents[1].id)});await C('');E=await ents();
 cuts=await p.evaluate(()=>__cad.S.ents.map(e=>__cad.cutOf(e).t));ok(E.length===2&&cuts.join()==='outside,inside','Abziehen in der Mitte ergibt Außenkontur + Innenausschnitt',cuts.join());
 await p.keyboard.press('Control+z');E=await ents();ok(E.length===2&&E[1].t==='circle','Rückgängig holt den Kreis zurück');
 await shot('03-formen');

 console.log('Bohrbilder');
 await fresh();await C('R','0,0','400,600','BB','L','5','5','32','13');await p.evaluate(()=>{__cad.adv({p:[0,0]})});await C('@37,64','90');E=await ents();
 let H=E.filter(e=>e.t==='circle');ok(H.length===5&&near(H[0].c[0],37)&&near(H[0].c[1],64)&&near(H[4].c[1],64+4*32)&&H.every(h=>h.r===2.5&&h.ct==='pocket'&&h.cd===13),'32er-Lochreihe: 5 × Ø5, 37 von der Kante, nach oben');
 ok(H.every(h=>h.tool===3)&&!(await p.evaluate(()=>__cad.camOf(__cad.S.ents[1]).fail)),'Löcher bekommen einen passenden Fräser (Ø3)');
 await C('BB','T','35','13','O');await p.evaluate(()=>{__cad.adv({p:[400,0]})});await C('@-21.5,100','@-21.5,500','');E=await ents();
 H=E.filter(e=>e.t==='circle'&&e.r===17.5);ok(H.length===2&&near(H[0].c[0],378.5)&&near(H[1].c[1],500)&&H[0].cd===13&&H[0].tool===undefined,'Topfband Ø35: 2 Stück, 21,5 von der Kante');
 await C('BB','D','8','3','32','12','','200,300','0');E=await ents();H=E.filter(e=>e.r===4);ok(H.length===3&&near(H[2].c[0],264)&&H[0].cd===12,'Dübelbild: 3 × Ø8 im Abstand 32');
 await C('BB','K','6','5','10','200,450','40');E=await ents();H=E.slice(-6);ok(H.every(h=>near(Math.hypot(h.c[0]-200,h.c[1]-450),40))&&near(H[0].c[1],490),'Lochkreis: 6 Löcher auf Radius 40');
 await shot('04-bohrbilder');

 console.log('Text');
 await C('TX','Küche Tür 1 – Ø35','20','40,560');E=await ents();const T=E[E.length-1];
 ok(T.t==='text'&&T.s==='Küche Tür 1 – Ø35'&&T.h===20&&T.ct==='online'&&T.cd===1,'Text als Gravur angelegt (Umlaute, Ø)');
 r=await p.evaluate(id=>{const e=__cad.S.ents.find(x=>x.id===id),b=__cad.bbox([e]);return{b,band:__cad.camOf(e).band.length}},T.id);
 ok(near(r.b[3]-560,20*914/662,6)&&r.b[2]-r.b[0]>150&&r.band>5,'Schrifthöhe und Breite stimmen, Fräsbahn vorhanden',JSON.stringify(r));
 await p.evaluate(id=>{__cad.sel.clear();__cad.sel.add(id);__cad.updProps();const el=document.querySelector('#props input[data-i="0"]');el.value='Neu';el.dispatchEvent(new Event('change'))},T.id);
 ok((await ents()).pop().s==='Neu','Text rechts in den Eigenschaften änderbar');
 await p.evaluate(()=>__cad.sel.clear());await shot('05-text');

 console.log('Speichern und Laden');
 const json=await p.evaluate(()=>JSON.stringify({app:'OriginCAD',v:2,...__cad.S}));
 await p.setInputFiles('#file',{name:'Test.json',mimeType:'application/json',buffer:Buffer.from(json)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Test.json'));
 const canon=a=>JSON.stringify(a,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);ok(canon(await ents())===canon(JSON.parse(json).ents),'Datei mit Fräs-Angaben kommt unverändert zurück');
 const old=JSON.stringify({ents:[{id:1,t:'line',ly:'0',a:[0,0],b:[10,0]}],layers:[{n:'0',c:'#c9ced6',v:true}],cur:'0',nid:2});
 await p.setInputFiles('#file',{name:'Alt.json',mimeType:'application/json',buffer:Buffer.from(old)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Alt.json'));
 r=await p.evaluate(()=>__cad.cutOf(__cad.S.ents[0]));ok(r.t==='online'&&r.tool===6&&r.d===6,'Alte Zeichnung aus Etappe 1 lässt sich öffnen');

 console.log('Abrunden, Bögen, Skalieren');
 await fresh();await C('R','0,0','200,100','AR','10');await p.evaluate(()=>{const e=__cad.S.ents[0];__cad.adv({e,p:[100,0]});__cad.adv({e,p:[200,50]})});E=await ents();
 ok(E.length===1&&E[0].t==='pline'&&E[0].closed&&E[0].bl&&near(await areaOf(E[0].id),20000-(100-Math.PI*25),0.5),'Abrunden am Rechteck: bleibt eine geschlossene Kontur',JSON.stringify(E).slice(0,300));
 await two();await p.evaluate(()=>__cad.act('alle'));await C('VE');E=await ents();
 ok(E[0].pts.length<=10&&E[0].bl&&E[0].bl.some(v=>Math.abs(v)>0.1),'Vereinigen: Rundung ist wieder ein echter Bogen ('+E[0].pts.length+' Punkte)');
 await fresh();await C('K','0,0','30','K','200,0','30');await p.evaluate(()=>__cad.act('alle'));await C('VE');E=await ents();ok(E.length===2&&E.every(e=>e.t==='circle'&&near(e.r,30,0.01)),'Getrennte Kreise bleiben Kreise');
 await fresh();await C('R','0,0','100,50','K','50,25','10');await p.evaluate(()=>__cad.act('alle'));await C('SK','0,0','2');E=await ents();
 ok(near(E[0].pts[2][0],200)&&near(E[0].pts[2][1],100)&&near(E[1].r,20)&&near(E[1].c[0],100),'Skalieren × 2');

 console.log('Topfband mit Dübellöchern');
 await fresh();await C('BB','T','35','13','B','L','','21.5,100','');E=await ents();
 ok(E.length===3&&E[1].r===4&&near(E[1].c[0],31)&&near(Math.abs(E[1].c[1]-E[2].c[1]),45)&&E[1].cd===11,'Blum 45/9,5: Topf + 2 Dübellöcher Ø8',JSON.stringify(E.map(e=>e.c)));

 console.log('SVG für die Origin');
 await fresh();await C('R','0,0','400,600','K','21.5,100','17.5','LL','360,250','360,350','20','L','50,50','150,50','','TX','AB','20','50,500','BM','0,0','400,0','200,-40');
 await p.evaluate(()=>{const S=__cad.S;S.ents[1].ct='pocket';S.ents[1].cd=13;S.ents[2].tool=8;S.ents[0].cd=19;__cad.act('alle');__cad.sel.clear()});
 let svg=await p.evaluate(()=>__cad.buildSVG(__cad.exportList(false)));
 ok(/xmlns:shaper="http:\/\/www\.shapertools\.com\/namespaces\/shaper"/.test(svg)&&/width="400mm" height="600mm" viewBox="0 0 400 600"/.test(svg),'Kopf: Shaper-Namensraum, Größe in mm',svg.slice(0,400));
 const paths=[...svg.matchAll(/<path [^>]*>/g)].map(m=>m[0]);const typ=t=>paths.filter(x=>x.includes(`shaper:cutType="${t}"`));
 ok(paths.length===5&&typ('outside').length===1&&typ('pocket').length===1&&typ('inside').length===1&&typ('online').length===2,'5 Pfade (Bemaßung fehlt): 1 Außen, 1 Tasche, 1 Innen, 2 Auf Linie',paths.map(x=>/cutType="(\w+)"/.exec(x)[1]).join());
 ok(typ('outside')[0].includes('shaper:cutDepth="19mm"')&&typ('outside')[0].includes('fill="#000000"')&&typ('pocket')[0].includes('shaper:cutDepth="13mm"')&&typ('pocket')[0].includes('fill="#7F7F7F"')&&typ('inside')[0].includes('shaper:toolDia="8mm"')&&typ('inside')[0].includes('fill="#FFFFFF"'),'Tiefe, Fräser-Ø und Farben je Frästyp');
 ok(typ('outside')[0].includes('d="M0 600L400 600L400 0L0 0Z"'),'Rechteck: Y-Achse gedreht',typ('outside')[0]);
 ok(/A17\.5 17\.5 0 0 0 /.test(typ('pocket')[0])&&/A10 10 0 0 0 /.test(typ('inside')[0]),'Kreis und Langloch als echte Bögen');
 // im Browser nachmessen: stimmt die gezeichnete Form?
 r=await p.evaluate(svg=>{const d=document.createElement('div');d.innerHTML=svg.replace(/<\?xml[^>]*>/,'');document.body.appendChild(d);const ps=[...d.querySelectorAll('path')].map(q=>{const b=q.getBBox();return[b.x,b.y,b.width,b.height,q.getTotalLength()]});d.remove();return ps},svg);
 ok(near(r[1][0],4)&&near(r[1][1],600-117.5)&&near(r[1][2],35)&&near(r[1][4],Math.PI*35,0.2)&&near(r[2][4],200+Math.PI*20,0.2),'Browser misst: Topf Ø35 an der richtigen Stelle, Umfänge stimmen',JSON.stringify(r));
 // wieder einlesen
 r=await p.evaluate(svg=>{const x=__cad.importSVG(svg);return x.ents},svg);
 const back=r.map(e=>e.t+':'+(e.ct||'')).join();
 ok(r.length>=5&&r[0].t==='pline'&&r[0].ct==='outside'&&r[0].cd===19&&r.some(e=>e.t==='circle'&&near(e.r,17.5,0.001)&&near(e.c[0],21.5,0.001)&&near(e.c[1],100,0.001)&&e.ct==='pocket')&&r.some(e=>e.t==='pline'&&e.bl&&e.ct==='inside'&&e.tool===8),'Eigene SVG wieder einlesen: Formen, Lage und Fräs-Angaben stimmen',back);
 // fremde SVG: Kreis aus Kurven (wie aus Illustrator/Inkscape), Verschiebung, Zoll
 const k=0.5522847498,foreign=`<svg xmlns="http://www.w3.org/2000/svg" width="4in" height="2in" viewBox="0 0 400 200"><g transform="translate(100,100)"><path d="M50,0 C50,${50*k} ${50*k},50 0,50 C${-50*k},50 -50,${50*k} -50,0 C-50,${-50*k} ${-50*k},-50 0,-50 C${50*k},-50 50,${-50*k} 50,0 Z"/><rect x="100" y="-50" width="150" height="100" rx="20"/></g><text x="5" y="5">x</text></svg>`;
 r=await p.evaluate(s=>__cad.importSVG(s),foreign);
 ok(r.ents[0].t==='circle'&&near(r.ents[0].r,12.7,0.01)&&near(r.ents[0].c[0],25.4,0.01)&&r.ents[1].t==='pline'&&r.ents[1].closed&&r.ents[1].bl.filter(v=>Math.abs(v)>0.1).length===4&&/übersprungen/.test(r.note),'Fremde SVG in Zoll: Kurven-Kreis wird Kreis Ø25,4, abgerundetes Rechteck mit 4 Bögen',JSON.stringify(r).slice(0,300));
 await p.setInputFiles('#file',{name:'Fremd.svg',mimeType:'image/svg+xml',buffer:Buffer.from(foreign)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Fremd.svg'));
 E=await ents();ok(E.length===2&&E.every(e=>e.id&&e.ly==='Kontur'),'SVG über Datei › Öffnen geladen');

 console.log('DXF');
 await fresh();await C('R','0,0','400,600','K','21.5,100','17.5','LL','360,250','360,350','20','B','0,600','200,650','400,600','L','0,0','50,80','');
 const before=await p.evaluate(()=>__cad.S.ents.map(e=>__cad.bbox([e]).map(v=>+v.toFixed(3)).join()));
 const dxf=await p.evaluate(()=>__cad.buildDXF(__cad.S.ents));
 r=await p.evaluate(s=>{const x=__cad.importDXF(s);return{t:x.ents.map(e=>e.t).join(),bb:x.ents.map(e=>__cad.bbox([e]).map(v=>+v.toFixed(3)).join()),ly:x.ents[0].ly}},dxf);
 ok(r.t==='pline,circle,pline,arc,line'&&JSON.stringify(r.bb)===JSON.stringify(before)&&r.ly==='Kontur','DXF schreiben und wieder lesen: gleiche Formen an gleicher Stelle',r.t+' '+JSON.stringify(r.bb)+' / '+JSON.stringify(before));
 const dxf2=['0','SECTION','2','HEADER','9','$INSUNITS','70','1','0','ENDSEC','0','SECTION','2','BLOCKS','0','BLOCK','2','LOCH','10','0','20','0','0','CIRCLE','8','BOHR','10','0','20','0','40','0.5','0','ENDBLK','0','ENDSEC',
  '0','SECTION','2','ENTITIES','0','LWPOLYLINE','8','TEIL','90','4','70','1','10','0','20','0','42','0','10','10','20','0','42','1','10','10','20','4','10','0','20','4','0','INSERT','2','LOCH','8','BOHR','10','2','20','2','0','INSERT','2','LOCH','10','8','20','2','41','2','42','2',
  '0','SPLINE','8','TEIL','71','3','72','8','73','4','40','0','40','0','40','0','40','0','40','1','40','1','40','1','40','1','10','0','20','0','10','0','20','4','10','4','20','4','10','4','20','0','0','HATCH','8','X','0','ENDSEC','0','EOF'].join('\r\n');
 r=await p.evaluate(s=>__cad.importDXF(s),dxf2);
 ok(r.ents.length===4&&r.ents[0].t==='pline'&&near(r.ents[0].pts[1][0],254)&&r.ents[0].bl&&r.ents[1].t==='circle'&&near(r.ents[1].r,12.7)&&near(r.ents[1].c[0],50.8)&&near(r.ents[2].r,25.4)&&r.ents[1].ly==='BOHR'&&/HATCH/.test(r.note)&&near(r.ents[3].pts[r.ents[3].pts.length-1][0],101.6),'Fremde DXF in Zoll: Polylinie mit Bogen, Blöcke, Kurve; Schraffur wird gemeldet',JSON.stringify(r).slice(0,400));
 await p.setInputFiles('#file',{name:'Fremd.dxf',mimeType:'application/dxf',buffer:Buffer.from(dxf2)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Fremd.dxf'));
 r=await p.evaluate(()=>__cad.S.layers.map(l=>l.n).join());ok(/TEIL/.test(r)&&/BOHR/.test(r),'DXF über Datei › Öffnen: Ebenen angelegt',r);
 await p.setInputFiles('#file',{name:'Quatsch.dxf',mimeType:'application/dxf',buffer:Buffer.from('das ist\nkeine\ndxf')});await p.waitForTimeout(200);
 ok((await p.evaluate(()=>document.getElementById('hist').lastChild.className))==='e'&&(await ents()).length===4,'Kaputte Datei: verständliche Meldung, Zeichnung bleibt');

 console.log('Vorlagen');
 await fresh();await C('R','0,0','400,600','VO');await p.click('[data-tpl="b0"]');await C('21.5,100','21.5,500','');E=await ents();
 ok(E.length===7&&E[1].r===17.5&&E[1].ct==='pocket'&&near(E[5].c[0],31)&&near(E[5].c[1],522.5),'Mitgelieferte Vorlage zweimal eingefügt');
 await p.evaluate(()=>{__cad.sel.clear();for(const e of __cad.S.ents.slice(1,4))__cad.sel.add(e.id);__cad.act('tplSave')});await p.fill('#tplName','Mein Topf');await p.click('#tplSaveF button[type=submit]');
 await fresh();await C('VO');await p.click('[data-tpl="u0"]');await C('100,100','');E=await ents();
 ok(E.length===3&&near(E[0].c[0],100+17.5)&&near(E[0].c[1],100+22.5-4+ -0.5,25)&&E[0].cd===13,'Eigene Vorlage gespeichert und eingefügt (unten links am Einfügepunkt)',JSON.stringify(E.map(e=>e.c)));
 await C('VO');await p.click('[data-tpldel="0"]');ok((await p.evaluate(()=>__cad.userTpls().length))===0,'Eigene Vorlage gelöscht');await p.keyboard.press('Escape');
 // Export-Fenster
 await fresh();await C('R','0,0','100,100','R','20,20','@30,30','L','200,0','250,0','');await p.evaluate(()=>{__cad.S.ents[2].ct='outside'});await C('EX');
 r=await p.evaluate(()=>({t:document.getElementById('expT').textContent,w:document.getElementById('expW').textContent,open:document.getElementById('dExp').classList.contains('open')}));
 ok(r.open&&/Außen1/.test(r.t)&&/Innen1/.test(r.t)&&/250 × 100/.test(r.t)&&/Material stehen/.test(r.w),'Export-Fenster: Übersicht und Warnung (Ecken)',JSON.stringify(r));
 const dl=p.waitForEvent('download');await p.click('#expB');const D=await dl;ok(D.suggestedFilename()==='Zeichnung.svg','SVG wird als Datei gespeichert: '+D.suggestedFilename());

 console.log('Winkelfang');
 await fresh();await p.evaluate(()=>__cad.zoomAll());await C('L','0,0');
 const sp=w=>p.evaluate(w=>__cad.w2s(w),w);
 await p.evaluate(s=>__cad.setMouse(s),await sp([200,4]));r=await p.evaluate(()=>__cad.curP);ok(near(r[1],0,1e-6)&&near(r[0],200,0.01),'fast waagrecht rastet auf 0° ein',JSON.stringify(r));
 await p.evaluate(s=>__cad.setMouse(s),await sp([3,150]));r=await p.evaluate(()=>__cad.curP);ok(near(r[0],0,1e-6),'fast senkrecht rastet auf 90° ein');
 await p.evaluate(s=>__cad.setMouse(s),await sp([150,146]));r=await p.evaluate(()=>__cad.curP);ok(near(r[0],r[1],1e-6),'fast diagonal rastet auf 45° ein');
 await p.evaluate(s=>__cad.setMouse(s),await sp([200,60]));r=await p.evaluate(()=>__cad.curP);ok(near(r[1],60,0.01),'schräg dazwischen bleibt frei');
 await p.evaluate(s=>__cad.setMouse(s),await sp([200,-5]));await C('250','');E=await ents();ok(E.length===1&&near(E[0].b[0],250,1e-6)&&near(E[0].b[1],0,1e-6),'Länge 250 tippen: Linie genau waagrecht');
 await p.evaluate(()=>__cad.act('polar'));await C('L','0,0');await p.evaluate(s=>__cad.setMouse(s),await sp([200,4]));r=await p.evaluate(()=>__cad.curP);ok(near(r[1],4,0.01),'Winkelfang aus: nichts rastet');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.act('polar'));

 console.log('Rückgängig-Knopf');
 await fresh();await C('R','0,0','100,50','K','50,25','10');await p.click('#bUndo');E=await ents();ok(E.length===1,'Knopf „Rückgängig“ nimmt den Kreis zurück');
 await p.click('#bRedo');E=await ents();ok(E.length===2&&(await p.evaluate(()=>document.getElementById('bRedo').disabled)),'Knopf „Wiederholen“ holt ihn wieder, danach grau');

 console.log('Strg-Tasten');
 await fresh();await p.locator('#cv').click({position:{x:400,y:300}});await p.keyboard.press('Control+r');ok((await p.evaluate(()=>__cad.REQ&&__cad.REQ.prompt))==='Erste Ecke','Strg+R startet Rechteck');
 await C('0,0','100,50');await p.keyboard.press('Control+k');await C('50,25','10');E=await ents();ok(E.length===2&&E[1].t==='circle','Strg+K startet Kreis');
 await p.keyboard.press('Control+l');ok((await p.evaluate(()=>__cad.REQ.prompt))==='Startpunkt','Strg+L startet Linie (auch mitten in einem Befehl)');await p.keyboard.press('Escape');
 await p.evaluate(()=>__cad.inp.focus());await p.keyboard.type('12,5');await p.keyboard.press('Control+c');ok((await p.evaluate(()=>!__cad.REQ&&__cad.inp.value==='12,5')),'Strg+C mit Text in der Befehlszeile kopiert normal');await p.evaluate(()=>__cad.inp.value='');
 r=await p.evaluate(()=>document.querySelector('#mZ').textContent);ok(/LinieStrg\+L/.test(r)&&/RechteckStrg\+R/.test(r),'Menü zeigt die Strg-Tasten');

 console.log('Befehl bleibt aktiv');
 await fresh();await C('L','0,0','100,0','');r=await p.evaluate(()=>__cad.REQ&&__cad.REQ.prompt);ok(r==='Startpunkt','Nach Linie + Enter: gleich neuer Startpunkt',r);
 await C('0,50','100,50','');E=await ents();ok(E.length===2,'Zweite Linie ohne neuen Befehl gezeichnet');
 await C('');ok(!(await p.evaluate(()=>__cad.REQ)),'Enter ohne Punkt beendet den Befehl');
 await C('R','0,0','10,10','20,20','30,30');E=await ents();ok(E.length===4&&E[3].t==='pline','Rechteck: zweites Rechteck direkt hinterher');
 await p.keyboard.press('Escape');ok(!(await p.evaluate(()=>__cad.REQ)),'Esc beendet den Befehl');

 console.log('Auswahlmodus');
 await fresh();await C('L','0,0','100,0','');await p.evaluate(()=>__cad.zoomAll());await p.keyboard.press('Shift+A');
 ok(!(await p.evaluate(()=>__cad.REQ))&&(await p.evaluate(()=>__cad.inp.value))==='','Shift+A beendet den Befehl, nichts landet in der Befehlszeile');
 ok(await p.evaluate(()=>document.getElementById('bSel').classList.contains('on')),'Pfeil links ist hervorgehoben');
 const pt=await p.evaluate(()=>__cad.w2s([50,0]));const box=await p.locator('#cv').boundingBox();await p.mouse.click(box.x+pt[0],box.y+pt[1]);
 ok((await p.evaluate(()=>__cad.sel.size))===1,'Danach Linie anklicken wählt sie aus');
 await C('TX');await p.keyboard.press('Shift+A');ok((await p.evaluate(()=>__cad.inp.value))==='A','Beim Text-Tippen bleibt Shift+A ein großes A');await p.keyboard.press('Escape');

 console.log('Hilfslinien');
 await fresh();await p.locator('#cv').click({position:{x:5,y:5}});await p.keyboard.press('Shift+H');ok((await p.evaluate(()=>__cad.S.cur))==='Hilfslinien'&&(await p.evaluate(()=>document.getElementById('t_guide').classList.contains('on'))),'Shift+H: zeichnen auf Hilfslinien, Knopf leuchtet');
 await C('L','0,0','100,0','');await p.keyboard.press('Escape');await p.keyboard.press('Shift+H');E=await ents();
 ok(E[0].ly==='Hilfslinien'&&(await p.evaluate(()=>__cad.cutOf(__cad.S.ents[0]).t))==='guide'&&(await p.evaluate(()=>__cad.S.cur))==='Kontur','Linie ist Hilfslinie, nochmal Shift+H = zurück zur Kontur');
 await fresh();await C('HL','W','0,50','','HL','S','30,0','','HL','0,0','45','');E=await ents();
 ok(E.length===3&&E.every(e=>e.t==='xline'&&e.ly==='Hilfslinien')&&near(E[2].d[0],Math.SQRT1_2),'Drei unendliche Hilfslinien: waagrecht, senkrecht, 45°');
 await C('L');const sp2=await p.evaluate(()=>__cad.w2s([30.3,50.4]));await p.evaluate(s=>__cad.setMouse(s),sp2);r=await p.evaluate(()=>__cad.curP);ok(near(r[0],30,1e-6)&&near(r[1],50,1e-6),'Fang auf dem Schnittpunkt zweier Hilfslinien',JSON.stringify(r));
 await p.keyboard.press('Escape');await C('R','0,0','100,100');await p.keyboard.press('Escape');
 svg=await p.evaluate(()=>__cad.buildSVG(__cad.exportList(false)));ok(!/guide/.test(svg)&&/width="100mm"/.test(svg),'Unendliche Hilfslinien nicht in der SVG, Größe stimmt');
 r=await p.evaluate(()=>__cad.importDXF(__cad.buildDXF(__cad.S.ents)).ents.map(e=>e.t).join());ok(r==='xline,xline,xline,pline','DXF behält die Hilfslinien',r);
 await C('VS','10');await p.evaluate(()=>{const e=__cad.S.ents[0];__cad.adv({e,p:[0,50]});__cad.adv({p:[0,80]})});await C('');E=await ents();ok(E.length===5&&near(E[4].p[1],60),'Versatz geht auch mit Hilfslinien');

 console.log('3D-Ansicht');
 await fresh();await C('R','0,0','400,600','K','21.5,100','17.5','R','150,200','@100,150','L','50,500','350,500','');await p.keyboard.press('Escape');
 await p.evaluate(()=>{const S=__cad.S;S.ents[0].cd=19;S.ents[1].ct='pocket';S.ents[1].cd=13;S.ents[2].cd=19;S.ents[3].cd=2;__cad.act('alle');__cad.sel.clear()});
 r=await p.evaluate(()=>{const m=__cad.build3D(19);return{n:m.sections.length,z:m.sections.map(s=>s.z1),vol:m.vol,notes:m.notes.length,info:m.info}});
 const volSoll=400*600*19-Math.PI*17.5*17.5*13-100*150*19-(300*6+Math.PI*9)*2;
 ok(r.n===3&&r.z.join()==='2,13,19'&&Math.abs(r.vol-volSoll)<30&&r.notes===0,'Platte 19 mm: Tasche 13 tief, Ausschnitt durch, Nut 2 tief – Volumen stimmt',JSON.stringify(r)+' soll '+volSoll);
 await p.keyboard.press('F4');r=await p.evaluate(()=>({open:CAD3D.isOpen(),st:CAD3D.stats,info:document.getElementById('v3info').textContent}));
 ok(r.open&&r.st&&r.st.tris>200&&/400 × 600 × 19 mm/.test(r.info),'F4 öffnet die 3D-Ansicht ('+(r.st&&r.st.tris)+' Dreiecke)',JSON.stringify(r));
 await p.waitForTimeout(300);if(SHOTS)await p.screenshot({path:path.join(SHOTS,'07-3d.png')});
 r=await p.evaluate(()=>{const c=document.getElementById('v3cv'),g=c.getContext('webgl'),px=new Uint8Array(4);g.readPixels(c.width>>1,c.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return[...px]});
 await p.fill('#v3thick','10');await p.keyboard.press('Enter');r=await p.evaluate(()=>({t:__cad.S.def.thick,info:document.getElementById('v3info').textContent,w:document.getElementById('v3warn').textContent}));
 ok(r.t===10&&/× 10 mm/.test(r.info)&&/tiefer als die Platte/.test(r.w),'Plattenstärke 10 eingetragen: Ansicht neu, Hinweis auf zu tiefe Fräsungen',JSON.stringify(r));
 await p.click('[data-v3="bottom"]');await p.click('[data-v3="close"]');ok(!(await p.evaluate(()=>CAD3D.isOpen())),'Schließen geht');

 console.log('Korpusplaner');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.waitForTimeout(250);
 r=await p.evaluate(()=>[...document.querySelectorAll('#kpform details')].map(d=>d.dataset.sec+(d.open?'+':'-')).join(' '));ok(r==='cab+ sond- in+ mat- verb- besch- sock- ap-','Planer: Korpus und Innenaufteilung offen, Technik-Abschnitte eingeklappt',r);
 await p.click('#kpform details[data-sec="sock"] summary');ok(await p.isVisible('#kr_sockel'),'Abschnitt „Sockel“ klappt auf');await p.evaluate(()=>KORPUS.openAll());
 r=await p.evaluate(()=>KORPUS.list().map(x=>({n:x.n,name:x.p.name,W:x.p.W,H:x.p.H,T:x.p.T,holes:x.p.holes.length,gr:x.p.grooves.length})));
 const part=n=>r.find(x=>x.name===n);
 ok(r.length===8&&part('Seite links').W===560&&part('Seite links').H===720&&part('Boden').W===562&&part('Rückwand').W===580&&part('Rückwand').H===700&&part('Einlegeboden').W===560&&part('Einlegeboden').H===522,'Standard-Korpus 600×720×560: 8 Teile mit richtigen Maßen',JSON.stringify(r));
 ok(part('Tür links').W===295.5&&part('Tür links').H===714,'Türen mit 3 mm Fuge rundum: 295,5 × 714');
 ok(part('Seite links').holes===20&&part('Seite links').gr===1&&part('Tür links').holes===6&&part('Boden').gr===1&&part('Boden').holes===4,'Seite: 6 Dübel + 4 Verbinder-Bolzen + 6 Bodenträger + 4 Montageplatte + Nut · Tür: 2 Töpfe mit Dübellöchern');
 r=await p.evaluate(()=>{const s=KORPUS.parts().find(x=>x.name==='Seite links'),t=KORPUS.parts().find(x=>x.name==='Tür links');return{dub:s.holes.filter(h=>h.d===8).map(h=>h.x+'/'+h.y),topf:t.holes.filter(h=>h.d===35).map(h=>h.x+'/'+h.y),mp:s.holes.filter(h=>h.d===5&&h.x===37&&h.y>80&&h.y<125).length,gx:s.grooves[0].x,bt:s.holes.filter(h=>h.d===4).map(h=>h.x+'/'+h.y+'/'+h.depth)}});
 ok(r.bt.length===6&&r.bt.includes('37/348/10')&&r.bt.includes('495/380/10')&&r.bt.includes('37/316/10'),'Bodenträger Häfele Jimmy: Ø4, 10 tief, 37 von vorn/hinten, Lochmitte 2 unter dem Boden, ±32',JSON.stringify(r.bt));
 ok(r.dub.includes('101/9.5')&&r.dub.includes('431/710.5')&&r.dub.includes('261/9.5')&&r.topf.join()==='274/100,274/614'&&r.mp===2&&r.gx===532,'Dübel zwischen den Verbindern, Topf 21,5 von der Kante und 100 von oben/unten, Nut 20 von hinten',JSON.stringify(r));
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),g=n=>ps.find(x=>x.name===n);return{bolz:g('Seite links').holes.filter(h=>h.d===5&&(h.y===9.5||h.y===710.5)).map(h=>h.x+'/'+h.y+'/'+h.depth).join(' '),bo:g('Boden').holes.map(h=>h.d+':'+h.x+'/'+h.y+'/'+h.depth).join(' '),de:g('Deckel').holes.map(h=>h.x+'/'+h.y).join(' ')}});
 ok(r.bolz==='37/9.5/13 37/710.5/13 495/9.5/13 495/710.5/13'&&r.bo==='20:9.5/37/14 20:552.5/37/14 20:9.5/495/14 20:552.5/495/14'&&r.de==='9.5/523 552.5/523 9.5/65 552.5/65','Würth SV 20 E: Gehäuse Ø20, 14 tief, 9,5 von der Kante in Boden und Deckel · Bolzen Ø5 in der Seite, 37 von vorn und hinten',JSON.stringify(r));
 await p.uncheck('#kr_sv');r=await p.evaluate(()=>{const s=KORPUS.parts().find(x=>x.name==='Seite links');return s.holes.filter(h=>h.d===8).map(h=>h.x).slice(0,3).join()+' '+s.holes.length});ok(r==='32,256,480 16','Ohne Systemverbinder: Dübel wieder 32 vom Rand',r);await p.check('#kr_sv');
 await p.fill('#kc_nm','1');await p.keyboard.press('Enter');await p.fill('#kc_nf','1');await p.keyboard.press('Enter');
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),mw=ps.find(x=>x.name==='Mittelwand');return{n:ps.length,mw:[mw.W,mw.H],back:mw.holes.filter(h=>h.back).length,main:mw.holes.filter(h=>!h.back).length,fb:ps.filter(x=>x.name==='Fester Boden').map(x=>x.W),bo:ps.find(x=>x.name==='Boden').holes.length}});
 ok(r.mw.join()==='532,682'&&r.fb.join()==='271.5,271.5'&&r.back>0&&r.back===r.main&&r.bo===7,'1 Mittelwand + je 1 fester Boden: Maße, Bohrungen beidseitig, Dübel im Boden',JSON.stringify(r));
 // Boden mit der Maus ziehen
 r=await p.evaluate(()=>{const k=KORPUS.state,v=KORPUS.view,s=k.cabs[0].fb[0],f=19;return{x:v.ox+(f+100)*v.s,y:v.oy-(s.y+9)*v.s,y0:s.y,sc:v.s}});
 const cb=await p.locator('#kpcv').boundingBox();await p.mouse.move(cb.x+r.x,cb.y+r.y);await p.mouse.down();await p.mouse.move(cb.x+r.x,cb.y+r.y-50*r.sc,{steps:4});await p.mouse.up();
 let y1=await p.evaluate(()=>KORPUS.state.cabs[0].fb[0].y);ok(Math.abs(y1-(r.y0+50))<=2,'Festen Boden mit der Maus 50 mm nach oben gezogen',r.y0+' → '+y1);
 await p.keyboard.press('Control+z');ok((await p.evaluate(()=>KORPUS.state.cabs[0].fb[0].y))===r.y0,'Strg+Z im Planer nimmt das Verschieben zurück');
 await p.click('[data-kpm="eb"]');await p.mouse.click(cb.x+r.x,cb.y+r.y+120*r.sc);r=await p.evaluate(()=>KORPUS.state.cabs[0].eb.length);ok(r===3,'„+ Einlegeboden“ und Klick ins Fach setzt einen Boden');
 await p.keyboard.press('Delete');ok((await p.evaluate(()=>KORPUS.state.cabs[0].eb.length))===2,'Entf löscht den gewählten Boden');
 r=await p.evaluate(()=>{const v=KORPUS.view;return{x:v.ox+150*v.s,y:v.oy-640*v.s}});await p.click('[data-kpm="ks"]');await p.mouse.click(cb.x+r.x,cb.y+r.y);
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),st=ps.find(x=>x.rod),sl=ps.find(x=>x.name==='Seite links'),mw=ps.find(x=>x.name==='Mittelwand');return{ks:KORPUS.state.cabs[0].ks.map(s=>s.y),st:st&&[st.name,st.W,st.T],mark:sl.holes.filter(h=>h.mark).map(h=>h.x+'/'+h.y),mwm:mw.holes.filter(h=>h.mark).length,ents:KORPUS.partEnts(sl,1).filter(e=>e.ly==='Kontur'&&e.t==='circle'&&e.r===12.5).length,sec:KORPUS.model3().parts.length}});
 ok(r.ks.length===1&&Math.abs(r.ks[0]-640)<=2&&r.st.join()==='Kleiderstange Ø25,267.5,25'&&r.mark.length===1&&r.mark[0].startsWith('266/')&&r.mwm===1&&r.ents===0,'„+ Kleiderstange“: Stange im Fach, Lagermitte an Seite und Mittelwand nur angezeichnet',JSON.stringify(r));
 await p.fill('#kp_pos','600');await p.keyboard.press('Enter');ok((await p.evaluate(()=>KORPUS.state.cabs[0].ks[0].y))===600,'Höhe der Stange eintippen');
 await p.click('#kc_add');await p.selectOption('#kc_front','s');await p.fill('#kc_b','450');await p.keyboard.press('Enter');await p.check('#kr_sockel');
 r=await p.evaluate(()=>{const ps=KORPUS.parts();return{cabs:KORPUS.state.cabs.length,fr:ps.filter(x=>x.name==='Schubkastenfront').map(x=>x.W+'x'+x.H),box:ps.filter(x=>x.box).length,so:ps.filter(x=>x.name.startsWith('Sockel')).map(x=>x.W),z:ps.find(x=>x.name==='Seite links').o[2]}});
 ok(r.cabs===2&&r.fr.length===3&&r.fr[0]==='444x236'&&r.box===15&&r.so[0]===1050&&r.z===100,'Zweiter Korpus mit 3 Schubkästen, Sockel 100 unter der ganzen Zeile',JSON.stringify(r));
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),g=n=>ps.filter(x=>x.name===n)[0];const s=g('Schubkasten Seite'),v=g('Schubkasten Vorderstück'),h=g('Schubkasten Hinterstück'),b=g('Schubkasten Boden');return{s:[s.W,s.H,s.T,s.grooves[0].y,s.o[2]],v:[v.W,v.H],h:[h.W,h.H,h.holes.length],b:[b.W,b.H,b.o[2]]}});
 ok(r.s.join()==='490,191,16,13,133'&&r.v.join()==='370,191'&&r.h.join()==='370,170,2'&&r.b.join()==='381,479.5,146','Blum TANDEM: lichte Weite 412 → innen 370, Nennlänge 500 → 490 lang, Boden 13 zurück, 14 Luft unten',JSON.stringify(r));
 await p.selectOption('#kr_matK','W1000');await p.selectOption('#kr_matF','H1180');
 r=await p.evaluate(()=>{const m=KORPUS.model3(),ps=KORPUS.parts(),i=n=>ps.findIndex(x=>x.name===n);return{k:m.parts[i('Seite links')].color.join(),f:m.parts[i('Tür links')].color.join(),rw:m.parts[i('Rückwand')].color,csv:KORPUS.csv(';').split('\n')[1],cut:KORPUS.csv(',',true).split('\n')[1]}});
 ok(r.k==='0.95,0.95,0.94'&&r.f==='0.71,0.55,0.37'&&r.rw===null&&/EGGER W1000 Premiumweiß/.test(r.csv)&&/,W1000 19mm,Seite links,/.test(r.cut),'Material: Korpus EGGER W1000, Fronten H1180 – in 3D und in der Stückliste',JSON.stringify(r));
 await p.waitForTimeout(400);r=await p.evaluate(()=>{const m=KORPUS.model3();return{parts:m.parts.length,size:m.size,sec:m.parts[0].sections.length}});ok(r.parts>30&&r.sec>=2,'3D-Modell: '+r.parts+' Platten, Seite mit Bohrungen in Schichten');
 if(SHOTS)await p.screenshot({path:path.join(SHOTS,'08-korpusplaner.png')});
 r=await p.evaluate(()=>{const n=KORPUS.nest(),g=n.groups.find(x=>x.kind==='Platte'),all=n.groups.flatMap(x=>x.sheets.flatMap(s=>s.parts)),tot=KORPUS.list().filter(x=>!x.p.rod).reduce((s,x)=>s+x.n,0);
  let overlap=0,outside=0;for(const x of n.groups)for(const s of x.sheets){for(const a of s.parts){if(a.x+a.w>n.plL-2*n.rand+1e-6||a.y+a.h>n.plB-2*n.rand+1e-6)outside++;for(const b of s.parts)if(a!==b&&a.x<b.x+b.w-1e-6&&b.x<a.x+a.w-1e-6&&a.y<b.y+b.h-1e-6&&b.y<a.y+a.h-1e-6)overlap++}}
  return{groups:n.groups.map(x=>x.kind+' '+x.T+':'+x.sheets.length).join(' | '),placed:all.length,tot,overlap,outside,mis:n.misfit.length,waste:g.waste}});
 ok(r.placed===r.tot&&r.overlap===0&&r.outside===0&&r.mis===0&&r.waste>0&&r.waste<1,'Zuschnittplan: alle '+r.tot+' Teile auf Platten, nichts überlappt ('+r.groups+')',JSON.stringify(r));
 await p.click('[data-kp="nest"]');ok((await p.evaluate(()=>document.querySelectorAll('#kpnBody svg').length))>=3&&(await p.evaluate(()=>document.getElementById('kn_plL').value))==='2800','Fenster Zuschnittplan zeigt die Platten');
 await p.fill('#kn_plB','1000');await p.keyboard.press('Enter');await p.fill('#kn_plL','1000');await p.keyboard.press('Enter');r=await p.evaluate(()=>({pl:KORPUS.state.plL,w:document.querySelector('#kpnBody .warn')?document.querySelector('#kpnBody .warn').textContent:''}));ok(r.pl===1000&&/Sockelblende/.test(r.w),'Platte nur 1000 × 1000: Sockelblende passt nicht – wird gemeldet',JSON.stringify(r));
 await p.fill('#kn_plL','2800');await p.keyboard.press('Enter');await p.fill('#kn_plB','2070');await p.keyboard.press('Enter');await p.keyboard.press('Escape');
 // gemischte Front, Griffe, Kantenband, Hängeschrank
 await p.evaluate(()=>{const k=KORPUS.state;k.cabs[0].mw=[];k.cabs[0].nm=0;KORPUS.select(0)});await p.selectOption('#kc_front','m2');await p.selectOption('#kr_griff','b');
 r=await p.evaluate(()=>{const ps=KORPUS.parts().filter(x=>x.ci===0),g=n=>ps.filter(x=>x.name===n);const d=g('Tür links')[0],f=g('Schubkastenfront')[0],s=g('Schubkasten Seite')[0];return{d:[d.W,d.H],f:[f.W,f.H,f.o[2]],sH:s.H,gr:ps.filter(x=>x.name.startsWith('Griff')).length,dh:d.holes.filter(h=>h.d===5).map(h=>h.x+'/'+h.y+'/'+h.depth),fh:f.holes.map(h=>h.x+'/'+h.y),cur:KORPUS.state.cabs[0].front}});
 ok(r.cur==='m2'&&r.d.join()==='295.5,571'&&r.f.join()==='594,140,677'&&r.gr===3&&r.dh.join()==='50/363/19,50/491/19'&&r.fh.join()==='233/70,361/70','Schubkasten oben + 2 Türen: Tür 571 hoch, Front 140, Bügelgriffe mit Lochabstand 128',JSON.stringify(r));
 await p.fill('#kr_kb','2');await p.keyboard.press('Enter');
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),g=n=>ps.find(x=>x.name===n);return{s:[g('Seite links').cW,g('Seite links').cH,g('Seite links').kbTxt],b:[g('Boden').cW,g('Boden').cH],t:[g('Tür links').cW,g('Tür links').cH,g('Tür links').kbTxt],rw:[g('Rückwand').cW,g('Rückwand').W],cut:KORPUS.csv(',',true).split('\n')[1]}});
 ok(r.s.join()==='558,720,vorn'&&r.b.join()==='562,558'&&r.t.join()==='291.5,567,rundum'&&r.rw[0]===r.rw[1]&&/^720,558,1,/.test(r.cut),'Kantenband 2 mm: Seite 558 breit zuschneiden, Tür rundum 4 kleiner, Rückwand unverändert',JSON.stringify(r));
 await p.fill('#kr_kb','0');await p.keyboard.press('Enter');await p.selectOption('#kr_griff','n');await p.selectOption('#kc_front','2');
 await p.selectOption('#kc_typ','2');r=await p.evaluate(()=>{const k=KORPUS.state,ps=KORPUS.parts();return{c:[k.cabs[0].h,k.cabs[0].d,k.cabs[0].zo],z:ps.find(x=>x.ci===0&&x.name==='Seite links').o[2],so:ps.filter(x=>x.name==='Sockelblende vorn').map(x=>x.W+'@'+x.o[0])}});
 ok(r.c.join()==='720,320,1400'&&r.z===1400&&r.so.join()==='450@600','Schranktyp Hängeschrank: 1400 über Boden, Sockel nur noch unter dem anderen Korpus',JSON.stringify(r));
 await p.selectOption('#kc_typ','0');
 await p.click('[data-kp="list"]');r=await p.evaluate(()=>({rows:document.querySelectorAll('#kplT tr').length,sum:document.getElementById('kplsum').textContent}));ok(r.rows>10&&/m²/.test(r.sum),'Stückliste mit '+(r.rows-1)+' Zeilen und Flächen');
 const dl2=p.waitForEvent('download');await p.click('[data-kpsvg="0"]');const D2=await dl2,svgK=fs.readFileSync(await D2.path(),'utf8');
 ok(/Seite-links-560x720\.svg/.test(D2.suggestedFilename())&&/shaper:cutType="outside" shaper:cutDepth="19.5mm"/.test(svgK)&&(svgK.match(/cutType="pocket"/g)||[]).length>10&&/shaper:cutDepth="12mm"/.test(svgK)&&/shaper:cutDepth="10mm"/.test(svgK),'SVG je Teil: Seite mit Außenkontur 19,5 (Stärke + 0,5), Dübeln 12 tief, Nut 10 tief',D2.suggestedFilename());
 r=await p.evaluate(()=>KORPUS.csv(',',true).split('\n').slice(0,2));ok(r[0]==='Length,Width,Qty,Material,Label,Enabled'&&/^720,560,1,W1000 19mm,Seite links,true$/.test(r[1]),'Liste für CutList Optimizer',r.join(' | '));
 await p.click('[data-kpl="draw"]');r=await p.evaluate(()=>({open:KORPUS.isOpen(),n:__cad.S.ents.length,sel:__cad.sel.size,ly:__cad.S.layers.map(l=>l.n).join(),kp:!!__cad.S.korpus}));
 ok(!r.open&&r.n>80&&r.sel===0&&/Rückseite/.test(r.ly),'„In die Zeichnung“: '+r.n+' Objekte gezeichnet, nichts vorgewählt',JSON.stringify(r));
 const jsK=await p.evaluate(()=>JSON.stringify({app:'OriginCAD',v:3,...__cad.S}));await fresh();await p.setInputFiles('#file',{name:'Schrank.json',mimeType:'application/json',buffer:Buffer.from(jsK)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Schrank.json'));
 ok((await p.evaluate(()=>__cad.S.korpus&&__cad.S.korpus.cabs.length))===2,'Planung wird mit der Zeichnung gespeichert und wieder geladen');

 console.log('Anlegen an Kante');
 await fresh();await C('PL','0,0','300,0','100,300','S');await C('LL','150,100','220,140','30');await p.keyboard.press('Escape');
 await C('AN');await p.evaluate(()=>{const S=__cad.S,sl=S.ents[1];__cad.adv({e:sl,p:[200,145]});__cad.adv({e:S.ents[0],p:[200,150]})});await C('');
 r=await p.evaluate(()=>{const S=__cad.S,sl=S.ents[1],k=S.ents[0],a=[300,0],b=[100,300],u=[(b[0]-a[0])/Math.hypot(200,300),(b[1]-a[1])/Math.hypot(200,300)],n=[-u[1],u[0]],d=q=>(q[0]-a[0])*n[0]+(q[1]-a[1])*n[1],ax=[sl.b[0]-sl.a[0],sl.b[1]-sl.a[1]];
  return{par:Math.abs(ax[0]*n[0]+ax[1]*n[1])/Math.hypot(...ax),da:d(sl.a),db:d(sl.b),r:sl.r,in:d([100,50])}});
 ok(r.par<1e-6&&Math.abs(Math.abs(r.da)-15)<1e-6&&Math.abs(r.da-r.db)<1e-6&&Math.sign(r.da)===Math.sign(r.in),'Langloch an die schräge Kante angelegt: parallel, Außenkante liegt genau auf der Linie, bleibt innen',JSON.stringify(r));
 await p.keyboard.press('Control+z');await C('AN');await p.evaluate(()=>{const S=__cad.S;__cad.adv({e:S.ents[1],p:[200,145]});__cad.adv({e:S.ents[0],p:[200,150]})});await C('5');
 r=await p.evaluate(()=>{const sl=__cad.S.ents[1],a=[300,0],L=Math.hypot(200,300),n=[-300/L,-200/L];return Math.abs((sl.a[0]-a[0])*n[0]+(sl.a[1]-a[1])*n[1])});ok(Math.abs(r-20)<1e-6,'Mit Abstand 5: Außenkante 5 mm von der Linie entfernt',String(r));
 await C('AN');await p.evaluate(()=>{const S=__cad.S;__cad.adv({e:S.ents[1],p:[185,120]})});ok((await p.evaluate(()=>__cad.REQ&&__cad.REQ.k))==='pick'||/Bogen/.test(await p.evaluate(()=>document.getElementById('hist').lastChild.textContent)),'Klick auf einen Bogen wird abgefangen');await p.keyboard.press('Escape');

 console.log('Bemaßung und Drucken');
 await fresh();await C('R','0,0','300,200','K','150,100','40','BK','0,0','100,0','50,-40','200,0','300,0','');await p.keyboard.press('Escape');E=await ents();
 let Dm=E.filter(e=>e.t==='dim');ok(Dm.length===3&&Dm.every(d=>d.m==='h'&&d.p[1]===-40)&&Dm[1].a[0]===100&&Dm[1].b[0]===200&&Dm[2].b[0]===300,'Kettenmaß: drei Maße auf einer Linie (100 · 100 · 100)',JSON.stringify(Dm).slice(0,200));
 await C('BR');await p.evaluate(()=>{const e=__cad.S.ents[1];__cad.adv({e,p:[190,100]});__cad.adv({p:[230,140]})});await p.keyboard.press('Escape');E=await ents();Dm=E[E.length-1];
 ok(Dm.t==='dim'&&Dm.m==='dia'&&Dm.r===40&&Dm.c.join()==='150,100','Durchmessermaß am Kreis');
 await C('BR');await p.evaluate(()=>{const e=__cad.S.ents[1];__cad.adv({e,p:[190,100]})});await C('R');await p.evaluate(()=>__cad.adv({p:[150,170]}));await p.keyboard.press('Escape');E=await ents();ok(E[E.length-1].m==='rad','Mit R wird daraus ein Radiusmaß');
 await p.evaluate(()=>{__cad.act('alle')});await C('V','0,0','1000,0');E=await ents();ok(E[E.length-2].c.join()==='1150,100'&&E[2].a[0]===1000,'Maße wandern beim Verschieben mit');await p.evaluate(()=>__cad.sel.clear());
 r=await p.evaluate(()=>{const x=__cad.buildPrintSVG();return{t:(x.svg.match(/<text/g)||[]).length,o:(x.svg.match(/class="ob"/g)||[]).length,dia:/>Ø80</.test(x.svg),rad:/>R40</.test(x.svg),m:/>100</.test(x.svg),w:x.w0}});
 ok(r.t===5&&r.o===2&&r.dia&&r.rad&&r.m,'Druckansicht: 2 Konturen, 5 Maßzahlen (100, Ø80, R40)',JSON.stringify(r));
 r=await p.evaluate(()=>__cad.importDXF(__cad.buildDXF(__cad.S.ents)).ents.filter(e=>e.t==='text').map(e=>e.s).join());ok(/Ø80/.test(r)&&/R40/.test(r),'DXF enthält Ø80 und R40',r);
 const jsD=await p.evaluate(()=>JSON.stringify({app:'OriginCAD',v:3,...__cad.S}));await p.setInputFiles('#file',{name:'Masse.json',mimeType:'application/json',buffer:Buffer.from(jsD)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Masse.json'));
 ok((await ents()).filter(e=>e.t==='dim'&&e.c).length===2,'Radius-/Durchmessermaße werden gespeichert und geladen');

 console.log('Aufgeräumte Oberfläche');
 await fresh();await p.evaluate(()=>{if(__cad.tg.cam)__cad.act('cam')});r=await p.evaluate(()=>({keys:!!document.querySelector('.keys'),leg:document.getElementById('legend').hidden,acts:getComputedStyle(document.querySelector('.acts')).display,mob:getComputedStyle(document.getElementById('t_cam')).display,cols:getComputedStyle(document.getElementById('tools')).gridTemplateColumns.split(' ').length,scroll:document.getElementById('tools').scrollHeight-document.getElementById('tools').clientHeight}));
 ok(!r.keys&&r.leg&&r.acts==='flex'&&r.mob==='none'&&r.cols===2&&r.scroll<=0,'Zeichenprogramm: Werkzeuge zweispaltig, Spickzettel weg, Legende aus, Vorschau/3D/Export oben rechts',JSON.stringify(r));
 await p.click('#a_cam');ok(!(await p.evaluate(()=>document.getElementById('legend').hidden))&&(await p.evaluate(()=>document.getElementById('a_cam').classList.contains('on'))),'Fräsvorschau oben einschalten: Knopf leuchtet, Farblegende erscheint');await p.click('#a_cam');
 await p.click('.acts [data-a="exportSvg"]');ok(await p.evaluate(()=>document.getElementById('dExp').classList.contains('open')),'„SVG für Origin“ oben öffnet den Export');await p.keyboard.press('Escape');

 console.log('3D-Modus');
 await fresh();await C('R','0,0','400,300','K','200,150','50');await p.keyboard.press('Escape');await p.click('.mbtn[data-a="raum"]');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>RAUM.isOpen()&&RAUM.state.bodies.length===0&&!document.getElementById('rmempty').hidden&&RAUM.tool==='sel'),'3D-Modus öffnet leer, Werkzeug „Auswählen“, Hinweis zum Anfangen');
 const rb=await p.locator('#rm3d').boundingBox(),P=w=>p.evaluate(w=>RAUM.viewer.project(w),w),clickW=async w=>{const s=await P(w);await p.mouse.move(rb.x+s[0],rb.y+s[1]);await p.mouse.click(rb.x+s[0],rb.y+s[1])};
 // Werkzeugleiste und Tasten wie SketchUp
 r=await p.evaluate(()=>[...document.querySelectorAll('#rmtools [data-tool]')].map(b=>b.dataset.tool).join());ok(r==='sel,erase,paint,rect,circ,push,move,rot,tape,orbit,pan,zall','Werkzeugleiste: Auswählen, Radiergummi, Farbeimer, Rechteck, Kreis, Drücken/Ziehen, Verschieben, Drehen, Maßband, Ansicht',r);
 for(const[k,t]of[['r','rect'],['c','circ'],['p','push'],['m','move'],['q','rot'],['t','tape'],['e','erase'],['b','paint'],[' ','sel']]){await p.keyboard.press(k===' '?'Space':k);if((await p.evaluate(()=>RAUM.tool))!==t){ok(false,'Taste '+k+' → '+t);break}}
 ok(await p.evaluate(()=>document.querySelector('#rmtools [data-tool="sel"]').classList.contains('on')),'Tasten R C P M Q T E B Leertaste wechseln das Werkzeug');
 // Rechteck auf den Boden, Maße eintippen
 await p.keyboard.press('r');await clickW([0,0,0]);ok(await p.evaluate(()=>RAUM.op&&RAUM.op.t==='rect'&&/Gegenüberliegende/.test(document.getElementById('rmstat').textContent)),'Rechteck: erste Ecke gesetzt, unten steht der nächste Schritt');
 const s0=await P([0,0,0]);await p.mouse.move(rb.x+s0[0]+60,rb.y+s0[1]-30,{steps:3});r=await p.evaluate(()=>document.getElementById('rmvcb').value);ok(/^\d+;\d+$/.test(r),'Beim Aufziehen zeigt das Feld „Maße“ Länge;Breite',r);
 await p.keyboard.type('800;300');ok((await p.evaluate(()=>[document.activeElement.id,document.getElementById('rmvcb').value].join()))==='rmvcb,800;300','Lostippen landet im Feld „Maße“ (überschreibt den angezeigten Wert)');
 await p.keyboard.press('Enter');r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];return{n:RAUM.state.bodies.length,k:b.kind,d:[b.L,b.B,b.H],o:b.o,foc:document.activeElement.id}});
 ok(r.n===1&&r.k==='plane'&&r.d.join()==='800,300,0'&&r.o.join()==='0,0,0'&&r.foc!=='rmvcb','Rechteck 800 × 300 auf dem Boden gezeichnet',JSON.stringify(r));
 await p.evaluate(()=>RAUM.viewer.fit());
 // Drücken/Ziehen mit Maß
 await p.keyboard.press('p');await clickW([400,150,0]);await p.keyboard.type('19');await p.keyboard.press('Enter');
 r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];return{k:b.kind,H:b.H,box:RAUM.box(b)}});ok(r.k==='box'&&r.H===19&&r.box.join()==='0,0,0,800,300,19','Drücken/Ziehen: Fläche angeklickt, 19 eingetippt → Platte 800 × 300 × 19',JSON.stringify(r));
 await p.keyboard.type('25');await p.keyboard.press('Enter');ok((await p.evaluate(()=>RAUM.state.bodies[0].H))===25,'Gleich danach 25 eintippen ändert den letzten Zug (wie SketchUp)');
 await p.keyboard.press('Control+z');ok((await p.evaluate(()=>RAUM.state.bodies[0].H))===19,'Strg+Z nimmt das zurück');
 // Ziehen mit der Maus: Seitenfläche
 await p.evaluate(()=>RAUM.viewer.view('iso'));await p.evaluate(()=>RAUM.viewer.fit());
 r=await p.evaluate(()=>{const V=RAUM.viewer,c=[0,150,10],a=V.project(c),b=V.project([-120,150,10]);return{a,b}});
 await p.mouse.move(rb.x+r.a[0],rb.y+r.a[1]);await p.mouse.down();await p.mouse.move(rb.x+(r.a[0]+r.b[0])/2,rb.y+(r.a[1]+r.b[1])/2,{steps:3});await p.mouse.move(rb.x+r.b[0],rb.y+r.b[1],{steps:3});await p.mouse.up();
 r=await p.evaluate(()=>RAUM.box(RAUM.state.bodies[0]));ok(Math.abs(r[0]+120)<=8&&r[3]===800,'Linke Fläche mit gedrückter Maus 120 nach außen gezogen, rechte Seite bleibt',r.join());await p.keyboard.press('Control+z');
 // Kreis auf die Platte und hochziehen
 await p.keyboard.press('c');await clickW([400,150,19]);await p.keyboard.type('40');await p.keyboard.press('Enter');
 r=await p.evaluate(()=>{const b=RAUM.state.bodies[1];return b&&{k:b.kind,L:b.L,H:b.H,o:b.o}});ok(r&&r.k==='cyl'&&r.L===80&&r.H===0&&r.o.join()==='360,110,19','Kreis Radius 40 auf die Platte gezeichnet (liegt auf der Oberseite)',JSON.stringify(r));
 await p.keyboard.press('p');await clickW([400,150,19]);await p.keyboard.type('100');await p.keyboard.press('Enter');
 r=await p.evaluate(()=>{const b=RAUM.state.bodies[1];return{n:b.name,H:b.H,box:RAUM.box(b)}});ok(r.n==='Zylinder'&&r.H===100&&r.box[2]===19&&r.box[5]===119,'Kreisfläche 100 hochgezogen → Zylinder steht auf der Platte',JSON.stringify(r));
 // Verschieben mit Pfeiltaste (Richtung sperren) und Abstand
 await p.keyboard.press('m');await clickW([400,150,119]);await p.keyboard.press('ArrowRight');const sm=await P([400,150,119]);await p.mouse.move(rb.x+sm[0]+60,rb.y+sm[1]+5,{steps:4});
 await p.keyboard.type('150');await p.keyboard.press('Enter');r=await p.evaluate(()=>RAUM.box(RAUM.state.bodies[1]));ok(r[0]===510&&r[1]===110&&r[2]===19,'Verschieben: Pfeil → sperrt auf die rote Achse, 150 eingetippt → genau 150 nach rechts',r.join());
 // Drehen
 await p.keyboard.press('q');await p.keyboard.press('ArrowRight');await clickW([400,150,10]);r=await p.evaluate(()=>RAUM.box(RAUM.state.bodies[0]));ok(r.join()==='0,0,0,800,19,300','Drehen 90° um die rote Achse: Platte steht hochkant, Ecke bleibt',r.join());
 await p.keyboard.press('Control+z');
 // Maßband
 await p.keyboard.press('t');await clickW([0,0,0]);await clickW([800,0,0]);r=await p.evaluate(()=>({v:document.getElementById('rmvcb').value,t:RAUM.tapeRes}));ok(r.v==='800'&&r.t,'Maßband: von Ecke zu Ecke gemessen = 800',JSON.stringify(r));
 // Farbeimer und Radiergummi
 await p.keyboard.press('Escape');await p.click('#rmside details[data-sec="mat"] summary');await p.click('[data-mat="H3303"]');await p.keyboard.press('b');await clickW([400,150,10]);
 ok((await p.evaluate(()=>RAUM.state.bodies[0].mat))==='H3303','Farbeimer: Material rechts gewählt, Körper angeklickt → H3303');
 await p.keyboard.press('e');await clickW([550,150,60]);ok((await p.evaluate(()=>RAUM.state.bodies.length))===1,'Radiergummi löscht den angeklickten Körper');await p.keyboard.press('Control+z');
 await p.keyboard.press('Escape');ok((await p.evaluate(()=>RAUM.tool))==='sel','Esc zurück zum Auswählen');
 // Auswählen + ziehen, Objektinfo
 await p.click('#rmside [data-prim="box"]');await p.fill('#rs_L','400');await p.keyboard.press('Enter');await p.fill('#rs_H','25');await p.keyboard.press('Enter');
 r=await p.evaluate(()=>{const b=RAUM.state.bodies[2];return{d:[b.L,b.B,b.H],x:RAUM.box(b)[0]}});ok(r.d.join()==='400,400,25'&&r.x===850,'Einfügen › Quader, Maße in der Objektinfo geändert, steht neben dem Vorhandenen',JSON.stringify(r));
 r=await p.evaluate(()=>{const b=RAUM.state.bodies[2],m=RAUM.box(b),V=RAUM.viewer;return{a:V.project([(m[0]+m[3])/2,(m[1]+m[4])/2,m[5]]),b:V.project([(m[0]+m[3])/2-45,(m[1]+m[4])/2,m[5]])}});
 await p.mouse.move(rb.x+r.a[0],rb.y+r.a[1]);await p.mouse.down();await p.mouse.move(rb.x+(r.a[0]+r.b[0])/2,rb.y+(r.a[1]+r.b[1])/2,{steps:3});await p.mouse.move(rb.x+r.b[0],rb.y+r.b[1],{steps:3});await p.mouse.up();
 r=await p.evaluate(()=>RAUM.box(RAUM.state.bodies[2]));ok(r[0]===800,'Auswählen: Körper 45 nach links gezogen, rastet bündig an der Platte ein (X = 800)',r.join());
 await p.keyboard.press('Control+d');r=await p.evaluate(()=>({n:RAUM.state.bodies.length,l:RAUM.list().map(x=>x.n+'x'+x.d.join('/')).join(' ')}));ok(r.n===4&&/2x400\/400\/25/.test(r.l),'Strg+D kopiert, Stückliste fasst gleiche Körper zusammen',JSON.stringify(r));
 await p.keyboard.press('Delete');ok((await p.evaluate(()=>RAUM.state.bodies.length))===3,'Entf löscht den gewählten Körper');
 // Kontur hochziehen und Schrank holen
 await p.fill('#rn_X','25');await p.click('#rn_ext');r=await p.evaluate(()=>{const b=RAUM.state.bodies[3];return{k:b.kind,d:[b.L,b.B,b.H],holes:b.poly.holes.length}});ok(r.k==='ext'&&r.d.join()==='400,300,25'&&r.holes===1,'Kontur aus der Zeichnung hochgezogen (Rechteck mit Loch)',JSON.stringify(r));
 await p.click('#rn_kp');ok((await p.evaluate(()=>RAUM.state.bodies.length))===4+8,'Schrank aus dem Korpusplaner geholt (8 Körper)');
 await p.click('[data-rm="list"]');ok((await p.evaluate(()=>document.querySelectorAll('#rmlBody tr').length))>8,'Fenster Stückliste und Zuschnitt');await p.keyboard.press('Escape');
 const dl3=p.waitForEvent('download');await p.click('[data-rm="pic"]');const D3=await dl3;ok(/-3D\.png$/.test(D3.suggestedFilename())&&fs.statSync(await D3.path()).size>5000,'Bild speichern: '+D3.suggestedFilename());
 if(SHOTS)await p.screenshot({path:path.join(SHOTS,'09-3d-modus.png')});
 // Grundkörper
 const n0=await p.evaluate(()=>RAUM.state.bodies.length);for(const k of['sph','cyl','cone','tor','plane'])await p.click(`#rmside [data-prim="${k}"]`);
 r=await p.evaluate(n0=>RAUM.state.bodies.slice(n0).map(b=>b.kind+':'+RAUM.box(b).slice(3).map((v,i)=>v-RAUM.box(b)[i]).join('/')).join(' '),n0);
 ok(r==='sph:200/200/200 cyl:200/200/300 cone:200/200/300 tor:300/300/60 plane:1000/1000/0','Grundkörper: Kugel, Zylinder, Kegel, Torus, Ebene',r);
 r=await p.evaluate(()=>{const s={kind:'sph',L:200,B:200,H:200,o:[0,0,0],u:[1,0,0],v:[0,1,0]};RAUM.resize(s,{i:0,sign:1},50);const c={kind:'cyl',L:200,B:200,H:300,o:[0,0,0],u:[1,0,0],v:[0,1,0]};RAUM.resize(c,{i:2,sign:1},100);const e={kind:'ext',L:100,B:100,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0]};
  const f={kind:'plane',name:'Fläche',L:100,B:100,H:0,o:[0,0,0],u:[1,0,0],v:[0,1,0]};RAUM.resize(f,{i:2,sign:1},-30);return{s:[s.L,s.H,RAUM.box(s)[0]],c:[c.L,c.H],e:RAUM.resize(e,{i:0,sign:1},10),f:[f.kind,f.H,f.o[2]]}});
 ok(r.s.join()==='300,300,-50'&&r.c.join()==='200,400'&&/Formteil/.test(r.e)&&r.f.join()==='box,30,-30','Ziehen: Kugel um die Mitte · Zylinder Höhe · Formteil nur Höhe · flache Fläche auch nach unten',JSON.stringify(r));
 const jsR=await p.evaluate(()=>JSON.stringify({app:'OriginCAD',v:3,...__cad.S}));const nR=await p.evaluate(()=>RAUM.state.bodies.length);await p.click('[data-rm="close"]');await fresh();await p.setInputFiles('#file',{name:'Raum.json',mimeType:'application/json',buffer:Buffer.from(jsR)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Raum.json'));
 ok((await p.evaluate(()=>__cad.S.raum&&__cad.S.raum.bodies.length))===nR,'3D-Modell wird mit der Zeichnung gespeichert und geladen');

 console.log('Korrekturen aus der Prüfung');
 await fresh();await C('L','0,0','100,0','','B','100,0','50,-50','0,0');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.act('alle'));await C('VB');
 r=await p.evaluate(()=>{const e=__cad.S.ents[0];return{n:__cad.S.ents.length,t:e.t,pts:e.pts.length,cl:e.closed,svg:/A50 50/.test(__cad.buildSVG(__cad.exportList(false))),ct:__cad.cutOf(e).t}});
 ok(r.n===1&&r.t==='pline'&&r.pts===3&&r.cl&&r.svg&&r.ct==='outside','Linie + Halbkreis verbinden: geschlossene Kontur, Bogen bleibt im SVG',JSON.stringify(r));
 r=await p.evaluate(()=>{const x=__cad.importSVG('<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="100mm" viewBox="0 0 100 100"><path d="M0,50 L100,50 A50,50 0 0 0 0,50 Z"/></svg>');return x.ents.map(e=>e.t+':'+(e.closed?'zu':'offen')+':'+(e.pts?e.pts.length:0)).join()});
 ok(r==='pline:zu:3','SVG mit Linie + Bogen: geschlossen, Bogen bleibt',r);
 await fresh();await C('R','0,0','@200,100');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.act('alle'));await C('D','0,0','30');
 r=await p.evaluate(()=>{const e=__cad.S.ents[0];return{rect:!!e.rect,kind:document.querySelector('#props input[readonly]')?document.querySelector('#props input[readonly]').value:''}});ok(!r.rect,'Gedrehtes Rechteck ist danach kein achsparalleles Rechteck mehr',JSON.stringify(r));
 await p.evaluate(()=>{__cad.S.ents[0].ct='pocket';__cad.S.ents[0].cd=12});await p.evaluate(()=>__cad.act('alle'));await C('ZL');r=await p.evaluate(()=>__cad.S.ents.map(e=>e.ct+'/'+e.cd).join());ok(r==='pocket/12,pocket/12,pocket/12,pocket/12','Zerlegen behält Frästyp und Tiefe',r);
 await fresh();await C('K','0,0','12,5');await p.keyboard.press('Escape');r=await p.evaluate(()=>__cad.S.ents[0].r);ok(r===12.5,'Kreis: „12,5“ ist der Radius 12,5 (Kommazahl)',String(r));
 await C('L','10;5','@20;0','');await p.keyboard.press('Escape');r=await p.evaluate(()=>{const e=__cad.S.ents[1];return e.a.concat(e.b).join()});ok(r==='10,5,30,5','Punkte mit Strichpunkt: 10;5 und @20;0',r);
 // Korpusplaner
 await p.click('.mbtn[data-a="korpus"]');await p.fill('#kc_b','1000');await p.keyboard.press('Enter');await p.fill('#kc_nm','1');await p.keyboard.press('Enter');await p.fill('#kc_nf','1');await p.keyboard.press('Enter');await p.fill('#kc_ne','1');await p.keyboard.press('Enter');
 const clashes=()=>p.evaluate(()=>{let n=0;for(const q of KORPUS.parts())for(const a of q.holes)for(const b of q.holes)if(a!==b&&!a.mark&&!b.mark&&Math.hypot(a.x-b.x,a.y-b.y)<(a.d+b.d)/2+0.5&&(a.back!==b.back?a.depth+b.depth>=q.T-0.5:true))n++;return n});
 ok((await clashes())===0,'Mittelwand mit festen Böden und Einlegeböden beidseits: keine Bohrungen treffen sich');
 await p.selectOption('#kr_lr','voll');ok((await clashes())===0,'Lochreihe durchgehend: keine Überschneidung mit Montageplatten oder Gegenseite');await p.selectOption('#kr_lr','boden');
 await p.fill('#kc_nm','0');await p.keyboard.press('Enter');await p.selectOption('#kc_front','m2');await p.fill('#kc_sfh','300');await p.keyboard.press('Enter');await p.fill('#kc_ne','3');await p.keyboard.press('Enter');await p.click('#kc_spread');
 r=await p.evaluate(()=>KORPUS.state.cabs[0].eb.map(s=>s.y).sort((a,b)=>a-b));ok(r.length===3&&r[1]-r[0]>=19&&r[2]-r[1]>=19&&r[2]<=720-300-6-40-19,'Verteilen bei Schubkasten oben: Böden liegen getrennt unter dem Schubkasten',r.join());
 await p.click('[data-kp="close"]');
 // 3D: Zahl nach Verschieben ändert keinen alten Zug
 await p.click('.mbtn[data-a="raum"]');const rb2=await p.locator('#rm3d').boundingBox(),P2=w=>p.evaluate(w=>RAUM.viewer.project(w),w),clk=async w=>{const s=await P2(w);await p.mouse.move(rb2.x+s[0],rb2.y+s[1]);await p.mouse.click(rb2.x+s[0],rb2.y+s[1])};
 await p.keyboard.press('r');await clk([0,0,0]);await p.keyboard.type('600,400');await p.keyboard.press('Enter');r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];return[b.L,b.B]});ok(r.join()==='600,400','3D-Rechteck „600,400“ wird 600 × 400',r.join());
 await p.evaluate(()=>RAUM.viewer.fit());await p.keyboard.press('p');await clk([300,200,0]);await p.keyboard.type('19');await p.keyboard.press('Enter');
 await p.keyboard.press('m');await clk([300,200,19]);await p.keyboard.press('ArrowRight');const s2=await P2([300,200,19]);await p.mouse.move(rb2.x+s2[0]+50,rb2.y+s2[1],{steps:3});await p.keyboard.type('150');await p.keyboard.press('Enter');
 await p.keyboard.press('p');await p.keyboard.type('25');await p.keyboard.press('Enter');r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];return{x:RAUM.box(b)[0],H:b.H}});ok(r.x===150&&r.H===19,'Nach dem Verschieben setzt eine getippte Zahl keinen alten Zug zurück',JSON.stringify(r));
 await p.click('[data-rm="close"]');await fresh();

 console.log('Bedienung und Darstellung (Prüfung)');
 await fresh();await C('BB');r=await p.evaluate(()=>[...document.querySelectorAll('#optbar [data-opt]')].map(b=>b.textContent).join());ok(r==='Lochreihe,Topfband,Dübelbild,Lochkreis (K)','Bohrbild: Wahlmöglichkeiten als Knöpfe neben Enter',r);
 await p.click('#optbar [data-opt="T"]');ok((await p.evaluate(()=>__cad.REQ&&__cad.REQ.prompt)).startsWith('Topf-Ø'),'Knopf „Topfband“ angetippt → weiter mit Topf-Ø');
 await C('','');await C('L');r=await p.evaluate(()=>({req:__cad.REQ&&__cad.REQ.prompt,last:document.getElementById('hist').lastChild.textContent}));ok(/Dübellöcher|Beschlag/.test(r.req)&&/passt hier nicht/.test(r.last),'Mitten im Befehl startet ein getipptes „L“ nicht die Linie, sondern gibt einen Hinweis',JSON.stringify(r));await p.keyboard.press('Escape');
 await C('R','0,0','100,50');await p.keyboard.press('Escape');await p.evaluate(()=>{__cad.act('alle')});await p.evaluate(()=>{document.getElementById('inp').blur()});await p.keyboard.press('Backspace');ok((await p.evaluate(()=>__cad.S.ents.length))===0,'Rücktaste löscht das Gewählte');await p.keyboard.press('Control+z');
 await p.click('.mbtn[data-a="korpus"]');await p.keyboard.press('Escape');await p.keyboard.press('Escape');ok(await p.evaluate(()=>KORPUS.isOpen()),'Esc schließt den Korpusplaner nicht aus Versehen');await p.click('[data-kp="close"]');
 await p.evaluate(()=>__cad.act('neu'));r=await p.evaluate(()=>document.getElementById('newInfo').textContent);ok(/1 Objekt in der Zeichnung/.test(r)&&/Korpus im Korpusplaner/.test(r)&&/Vorher speichern/.test(r),'„Neu“ nennt alles, was ersetzt wird',r);await p.keyboard.press('Escape');
 await p.evaluate(()=>{__cad.sel.clear();__cad.sel.add(__cad.S.ents[0].id)});await C('R','200,0','@100,50');await p.keyboard.press('Escape');await p.evaluate(()=>{__cad.sel.clear();__cad.sel.add(__cad.S.ents[0].id)});await p.evaluate(()=>__cad.act('exportSvg'));
 r=await p.evaluate(()=>({sel:document.getElementById('expSel').checked,t:document.getElementById('expT').textContent,w:document.getElementById('expW').textContent}));ok(!r.sel&&/Tiefe mm/.test(r.t)&&/nur 6 mm tief/.test(r.w),'SVG-Export: „nur Gewählte“ ist aus, Tiefe und Fräser stehen in der Tabelle, Warnung bei zu flacher Außenkontur',JSON.stringify(r));
 await p.check('#expSel');ok(/nur 1 von 2 Objekten/.test(await p.evaluate(()=>document.getElementById('expT').textContent)),'Mit Haken: „nur 1 von 2 Objekten“');await p.keyboard.press('Escape');
 for(const[w,h]of[[768,1024],[1024,768]]){const q=await b.newPage({viewport:{width:w,height:h}});await q.goto(url);await q.waitForFunction(()=>window.__cad);
  r=await q.evaluate(()=>{const ov=sel=>{const els=[...document.querySelectorAll(sel)].filter(e=>e.offsetParent&&e.getBoundingClientRect().width>0),rs=els.map(e=>e.getBoundingClientRect());let n=0;for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i],c=rs[j];if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)n++}return n};return{menu:ov('.menu>*'),stat:ov('.stat>*'),sw:document.documentElement.scrollWidth-innerWidth}});
  ok(r.menu===0&&r.stat===0&&r.sw<=0,`${w} px: Menü- und Statusleiste ohne Überlappung`,JSON.stringify(r));await q.close()}
 {const q=await b.newPage({viewport:{width:390,height:844}});await q.goto(url);await q.waitForFunction(()=>window.__cad);await q.evaluate(()=>{__cad.inp.value='BB';__cad.onEnter()});r=await q.evaluate(()=>document.getElementById('inp').getBoundingClientRect().width);ok(r>=100,'Handy: Eingabefeld bleibt bei langer Rückfrage benutzbar ('+Math.round(r)+' px)');
  await q.setViewportSize({width:844,height:390});await q.waitForTimeout(200);const t1=Date.now();await q.evaluate(()=>{__cad.zoomAll();return 1});ok(Date.now()-t1<2000,'Handy quer (844 × 390): kein Einfrieren');await q.close()}
 await fresh();

 console.log('Nachprüfung (v28)');
 // Korpus: mehrere Mittelwände, Bodenträger gegen Bolzen, Schubkasten-Front mit Mittelwand
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.fill('#kc_b','1500');await p.keyboard.press('Enter');await p.fill('#kc_nm','2');await p.keyboard.press('Enter');await p.fill('#kc_nf','1');await p.keyboard.press('Enter');
 ok((await clashes())===0,'2 Mittelwände mit je einem festen Boden: keine durchgehenden Bohrungen');
 await p.fill('#kc_nm','3');await p.keyboard.press('Enter');await p.fill('#kc_nf','1');await p.keyboard.press('Enter');ok((await clashes())===0,'3 Mittelwände: keine durchgehenden Bohrungen');
 await p.selectOption('#kr_lr','voll');ok((await clashes())===0,'3 Mittelwände + Lochreihe durchgehend: nichts trifft sich');
 await p.evaluate(()=>{const c=KORPUS.state.cabs[0];c.b=1000;c.nm=1;c.mw=[490];c.fb=[{x:200,y:330}];c.eb=[];KORPUS.refresh()});ok((await clashes())===0,'Fester Boden nur links der Mittelwand, Lochreihe durchgehend: Bodenträger weichen den Bolzen aus');
 await p.fill('#kr_btD','5');await p.keyboard.press('Enter');await p.fill('#kr_btT','13');await p.keyboard.press('Enter');ok((await clashes())===0,'Bodenträger Ø5/13 (wie Montageplatten): keine Überschneidung');
 await p.fill('#kr_btD','4');await p.keyboard.press('Enter');await p.fill('#kr_btT','10');await p.keyboard.press('Enter');await p.selectOption('#kr_lr','boden');
 await p.fill('#kc_nm','1');await p.keyboard.press('Enter');await p.fill('#kc_nf','1');await p.keyboard.press('Enter');await p.fill('#kc_ne','2');await p.keyboard.press('Enter');await p.selectOption('#kc_front','m2');
 r=await p.evaluate(()=>{const c=KORPUS.state.cabs[0];return{fb:c.fb.length,eb:c.eb.length,nm:c.nm,f:document.getElementById('kc_nm').value}});ok(r.fb===1&&r.eb===2&&r.nm===0&&r.f==='0','Schubkasten oben + Türen bei Mittelwand: Böden nicht doppelt, Mittelwände auf 0',JSON.stringify(r));
 await p.selectOption('#kc_typ','1');r=await p.evaluate(()=>document.getElementById('kc_typ').value);ok(r==='1','Schranktyp bleibt nach der Wahl sichtbar',r);
 r=await p.evaluate(()=>KORPUS.clean({t:-100000,fuge:1e5,plL:5,cabs:[{b:600,h:720,d:560,nm:99}]}));ok(r.t===5&&r.fuge===20&&r.plL===500&&r.cabs[0].nm===0,'Geladene Korpuswerte werden auf die Formularbereiche begrenzt',JSON.stringify({t:r.t,f:r.fuge,p:r.plL,nm:r.cabs[0].nm}));
 await p.click('[data-kp="close"]');await fresh();
 // Zeichnen: Stutzen, Kommas, Rücktaste, Hilfe
 await C('L','0;0','100;0','');await p.keyboard.press('Escape');await p.evaluate(()=>{const e=__cad.S.ents[0];e.ct='inside';e.cd=7});await C('L','50;-20','50;20','');await p.keyboard.press('Escape');
 await C('ST');await p.evaluate(()=>{__cad.adv({e:__cad.S.ents[0],p:[80,0]})});await p.keyboard.press('Escape');r=await p.evaluate(()=>__cad.S.ents.filter(e=>e.t==='line'&&e.a[1]===0&&e.b[1]===0).map(e=>e.ct+'/'+e.cd).join());ok(r==='inside/7','Stutzen behält Frästyp und Tiefe',r);
 await fresh();await C('K','0;0','50');await C('L','-80;0','80;0','');await p.keyboard.press('Escape');await C('ST');await p.evaluate(()=>{__cad.adv({e:__cad.S.ents[0],p:[0,50]})});await p.keyboard.press('Escape');r=await p.evaluate(()=>__cad.S.ents.map(e=>e.t).join());ok(r==='arc,line'||r==='line,arc','Kreis stutzen mit Schnittpunkt genau auf „3 Uhr“',r);
 await fresh();await C('L','0;0','@12,5<0','');await p.keyboard.press('Escape');r=await p.evaluate(()=>{const e=__cad.S.ents[0];return e?Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]):0});ok(Math.abs(r-12.5)<1e-9,'„@12,5<0“ wird verstanden (Länge 12,5)',String(r));
 await C('L','0;0','12,5');r=await p.evaluate(()=>document.getElementById('hist').textContent);ok(/Meintest du 12,5 mm Länge/.test(r),'„12,5“ als nächster Punkt: sichtbarer Hinweis');await p.keyboard.press('Escape');
 await C('L','0;0','abc');r=await p.evaluate(()=>document.getElementById('hist').lastChild.textContent);ok(/Möglich: .*Länge/.test(r),'Unverständliche Eingabe sagt, was erwartet wird',r);await p.keyboard.press('Escape');
 await fresh();await C('R','0;0','@100;50');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.act('alle'));await p.focus('#inp');await p.keyboard.type('L');await p.keyboard.press('Backspace');await p.keyboard.press('Backspace');ok((await p.evaluate(()=>__cad.S.ents.length))===1,'Rücktaste nach dem Korrigieren in der Befehlszeile löscht nichts');
 await p.evaluate(()=>{__cad.kp.help('k');document.getElementById('dHelp').classList.remove('open')});await p.keyboard.press('F1');r=await p.evaluate(()=>{const b=document.querySelector('.htabs button.on');return b&&b.dataset.htab});await p.keyboard.press('Escape');ok(r==='z','F1 im Zeichenprogramm zeigt den Reiter „Zeichnen“',String(r));
 // Bemaßung Radius: beide Knöpfe; Spiegeln: Vorgabe markiert
 await fresh();await C('K','0;0','20');await C('BR');await p.evaluate(()=>__cad.adv({e:__cad.S.ents[0],p:[20,0]}));r=await p.evaluate(()=>[...document.querySelectorAll('#optbar [data-opt]')].map(b=>b.textContent).join());ok(r==='Radius,Durchmesser','Radius-/Durchmesser-Bemaßung: zwei verständliche Knöpfe',r);await p.keyboard.press('Escape');
 await p.evaluate(()=>{__cad.sel.clear();__cad.sel.add(__cad.S.ents[0].id)});await C('SP','0;-50','0;50');r=await p.evaluate(()=>{const d=document.querySelector('#optbar .def');return d&&d.dataset.opt});ok(r==='N','Vorgabe bei den Optionsknöpfen ist markiert',String(r));await p.keyboard.press('Escape');
 // Anlegen bei 90°: bleibt auf seiner Seite, „Andere Seite“
 await fresh();await C('R','0;0','300;200','R','320;50','360;150');await p.keyboard.press('Escape');
 await C('AN');await p.evaluate(()=>{const S=__cad.S;__cad.adv({e:S.ents[1],p:[340,50]});__cad.adv({e:S.ents[0],p:[300,100]})});await C('0');
 const bx=()=>p.evaluate(()=>{const e=__cad.S.ents[1],xs=e.pts.map(q=>q[0]);return[Math.min(...xs),Math.max(...xs)]});r=await bx();ok(Math.abs(r[0]-300)<1e-6&&r[1]>r[0],'Anlegen bei 90°: Teil bleibt rechts neben der Platte',r.join());
 await C('A');r=await bx();ok(Math.abs(r[1]-300)<1e-6&&r[0]<r[1],'„Andere Seite“ legt es auf die andere Seite der Kante',r.join());
 // SVG-Fenster: Plattenstärke und Außenkonturen durchfräsen
 await fresh();await C('R','0;0','300;200','R','500;0','600;100');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.act('exportSvg'));await p.fill('#expThick','19');await p.keyboard.press('Enter');
 r=await p.evaluate(()=>({fix:getComputedStyle(document.getElementById('expFix')).display,t:document.getElementById('expThick').value}));ok(r.fix!=='none'&&r.t==='19','SVG-Fenster: Plattenstärke und Knopf zum Durchfräsen',JSON.stringify(r));
 await p.click('#expFix');r=await p.evaluate(()=>({cd:__cad.S.ents.map(e=>__cad.cutOf(e).d).join(),w:document.getElementById('expW').textContent}));ok(r.cd==='19.5,19.5'&&!/nur 6 mm tief/.test(r.w),'Außenkonturen auf 19,5 mm gesetzt, Warnung weg',JSON.stringify(r));
 await p.fill('#expThick','25');await p.keyboard.press('Enter');r=await p.evaluate(()=>__cad.S.def.thick);ok(r===25,'Plattenstärke im SVG-Fenster geändert',String(r));await p.keyboard.press('Escape');
 await p.evaluate(()=>__cad.act('neu'));r=await p.evaluate(()=>document.getElementById('newInfo').textContent);ok(/^Gelöscht wird/.test(r),'„Neu“ sagt „Gelöscht wird“',r);await p.keyboard.press('Escape');
 // Öffnen: nichts Lesbares ersetzt die Zeichnung nicht; Ziehen auf das Fenster lädt dazu, wenn der Planer etwas enthält
 const n28=await p.evaluate(()=>__cad.S.ents.length);
 await p.setInputFiles('#file',{name:'Lageplan.dxf',mimeType:'application/dxf',buffer:Buffer.from('0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n6\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nLINE\n8\n0\n10\n1500\n20\n0\n11\n1600\n21\n0\n0\nENDSEC\n0\nEOF\n')});await p.waitForTimeout(300);
 r=await p.evaluate(()=>({n:__cad.S.ents.length,m:document.getElementById('hist').lastChild.textContent}));ok(r.n===n28&&/bleibt unverändert/.test(r.m),'DXF weit außerhalb: Zeichnung bleibt, verständliche Meldung',JSON.stringify(r));
 await fresh();await p.evaluate(()=>{__cad.kp.commit(()=>{KORPUS.state.cabs[0].b=1234})});
 await p.evaluate(()=>{const dt=new DataTransfer();dt.items.add(new File([JSON.stringify({ents:[{id:1,t:'line',ly:'0',a:[0,0],b:[10,0]}]})],'x.json',{type:'application/json'}));window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))});await p.waitForTimeout(300);
 r=await p.evaluate(()=>({b:__cad.S.korpus&&__cad.S.korpus.cabs[0].b,n:__cad.S.ents.length}));ok(r.b===1234&&r.n===1,'Datei aufs Fenster gezogen: Korpusplaner bleibt, Datei wird dazugeladen',JSON.stringify(r));
 // Sicherheit: große/präparierte Dateien
 await fresh();let t1=Date.now();r=await p.evaluate(async()=>{const ents=[];for(let i=0;i<130000;i++)ents.push({id:i+1,t:'line',ly:'0',a:[i%500,i/500|0],b:[i%500+0.5,i/500|0]});const L=[];for(let i=0;i<3000;i++)L.push({n:'E'+i,c:'#ffffff',v:true});
  await __cad.loadFile(new File([JSON.stringify({ents,layers:L})],'gross.json'),'open');return{n:__cad.S.ents.length,ly:__cad.S.layers.length,nid:__cad.S.nid}});
 ok(r.n===130000&&r.ly<=1000&&r.nid===130001,'130 000 Objekte und 3000 Ebenen: lässt sich öffnen, Ebenen begrenzt ('+(Date.now()-t1)+' ms)',JSON.stringify(r));await fresh();
 {let d='0\nSECTION\n2\nBLOCKS\n0\nBLOCK\n2\nB0\n10\n0\n20\n0\n0\nENDBLK\n';for(let k=1;k<=5;k++){d+=`0\nBLOCK\n2\nB${k}\n10\n0\n20\n0\n`;for(let j=0;j<100;j++)d+=`0\nINSERT\n8\n0\n2\nB${k-1}\n10\n0\n20\n0\n`;d+='0\nENDBLK\n'}
  d+='0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nINSERT\n8\n0\n2\nB5\n10\n0\n20\n0\n0\nLINE\n8\n0\n10\n0\n20\n0\n11\n10\n21\n0\n0\nSPLINE\n8\n0\n71\n1500\n10\n0\n20\n0\n10\n1\n20\n1\n0\nENDSEC\n0\nEOF\n';
  t1=Date.now();await p.setInputFiles('#file',{name:'Bombe.dxf',mimeType:'application/dxf',buffer:Buffer.from(d)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Bombe.dxf'),null,{timeout:20000});
  ok(Date.now()-t1<4000&&(await p.evaluate(()=>__cad.S.ents.length))===1,'DXF mit leeren Block-Schachteln und riesiger Kurve: kein Hängen ('+(Date.now()-t1)+' ms)')}
 await p.evaluate(()=>{localStorage.setItem('origincad.tpl','[{"n":"x","ents":null},{"n":"<b>ok</b>","ents":[{"t":"circle","ly":"0","c":[0,0],"r":5}]}]')});await p.evaluate(()=>__cad.act('tpl'));r=await p.evaluate(()=>({open:document.getElementById('dTpl').classList.contains('open'),own:document.querySelectorAll('[data-tpldel]').length}));ok(r.open&&r.own===1,'Kaputter Vorlagen-Eintrag sperrt den Vorlagen-Dialog nicht',JSON.stringify(r));
 await p.evaluate(()=>{document.getElementById('dTpl').classList.remove('open');localStorage.removeItem('origincad.tpl')});
 r=await p.evaluate(async()=>{await __cad.loadFile(new File([JSON.stringify({ents:[{id:1,t:'pline',ly:'0',pts:[[0,0],[100,0],[120,80],[20,80]],closed:true,rect:true},{id:2,t:'pline',ly:'0',pts:[[0,0],[100,0]],bl:[1,1],closed:true}]})],'alt.json'),'open');return __cad.S.ents.map(e=>(e.rect?'R':'-')+e.pts.length).join()});ok(r==='-4,-4','Alte Dateien: schiefes „Rechteck“ und 2-Punkt-Kontur werden beim Laden repariert',r);
 {const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});const q=await ctx.newPage();const qe=[];q.on('pageerror',e=>qe.push(String(e)));
  await q.addInitScript(()=>{try{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('origincad.ui','{"tg":{"foo":true,"grid":"ja","__proto__":{"x":1}},"gstep":-1,"pstep":7}')}}catch(e){}});await q.goto(url);await q.waitForFunction(()=>window.__cad,null,{timeout:10000});
  r=await q.evaluate(()=>({g:document.getElementById('gstep').value,grid:__cad.tg.grid,foo:'foo' in __cad.tg}));ok(qe.length===0&&r.g==='10'&&r.grid===true&&!r.foo,'Präparierte Einstellungen im Browserspeicher: App startet trotzdem',JSON.stringify(r)+qe.join());
  await q.fill('#gstep','1e-9');await q.keyboard.press('Enter');await q.waitForTimeout(200);r=await q.evaluate(()=>document.getElementById('gstep').value);ok(r==='10','Rasterweite 1e-9 wird abgelehnt',r);await ctx.close()}
 // 3D: Maßfeld, Rechteck 600,40, letzter Zug nur direkt danach
 await fresh();await p.click('.mbtn[data-a="raum"]');{const rb=await p.locator('#rm3d').boundingBox(),P3=w=>p.evaluate(w=>RAUM.viewer.project(w),w),clk=async w=>{const s=await P3(w);await p.mouse.move(rb.x+s[0],rb.y+s[1]);await p.mouse.click(rb.x+s[0],rb.y+s[1])};
  await p.keyboard.press('r');await clk([0,0,0]);await p.keyboard.type('600,40');await p.keyboard.press('Enter');r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];return[b.L,b.B]});ok(r.join()==='600,40','3D-Rechteck „600,40“ wird 600 × 40',r.join());
  await p.evaluate(()=>RAUM.viewer.fit());await p.keyboard.press('p');await clk([300,20,0]);await p.keyboard.type('19');await p.keyboard.press('Enter');await p.keyboard.type('25');await p.keyboard.press('Enter');await p.keyboard.type('30');await p.keyboard.press('Enter');
  r=await p.evaluate(()=>RAUM.state.bodies[0].H);ok(r===30,'Letzten Zug zweimal hintereinander korrigiert (19 → 25 → 30)',String(r));
  await p.keyboard.press('t');await p.keyboard.press('p');await p.keyboard.type('55');await p.keyboard.press('Enter');r=await p.evaluate(()=>RAUM.state.bodies[0].H);ok(r===30,'Nach Werkzeugwechsel ändert eine Zahl den alten Zug nicht mehr',String(r));
  await p.evaluate(()=>{document.getElementById('rmvcb').value='720'});await p.click('#rmvcb');r=await p.evaluate(()=>{const e=document.getElementById('rmvcb');return[e.selectionStart,e.selectionEnd]});ok(r[0]===0&&r[1]===3,'Antippen des Maßfelds markiert die Zahl (Tippen ersetzt sie)',r.join());
  await p.keyboard.press('Escape');await p.click('[data-rm="close"]')}
 // Darstellung: SVG-Knopf am iPad Pro quer, Menüs am iPad hochkant
 for(const[w,h,sel,txt]of[[1194,834,'.acts [data-a="exportSvg"]','SVG-Knopf ganz sichtbar'],[1280,800,'.acts [data-a="exportSvg"]','SVG-Knopf ganz sichtbar'],[768,1024,'.dd.wide','Menüs „Zeichnen“ und „Ändern“ sichtbar']]){const q=await b.newPage({viewport:{width:w,height:h}});await q.goto(url);await q.waitForFunction(()=>window.__cad);
  r=await q.evaluate(s=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return e.offsetParent!==null&&r.width>0&&r.right<=innerWidth+0.5}),sel);ok(r.length>0&&r.every(Boolean),`${w} × ${h}: ${txt}`,JSON.stringify(r));await q.close()}
 await fresh();

 console.log('Nachprüfung (v29)');
 // SVG-Fenster: Planer-Teile mit eigener Stärke, Topf außerhalb
 await fresh();await p.evaluate(()=>{__cad.S.def.thick=19;__cad.kp.commit(()=>__cad.kp.addEnts([{t:'pline',ly:'Kontur',pts:[[0,0],[400,0],[400,300],[0,300]],closed:true,rect:true,ct:'outside',cd:8,th:8},{t:'pline',ly:'Kontur',pts:[[500,0],[900,0],[900,300],[500,300]],closed:true,rect:true,ct:'outside',cd:6,th:8},{t:'pline',ly:'Kontur',pts:[[0,400],[300,400],[300,700],[0,700]],closed:true,rect:true,ct:'outside'}]))});
 await p.evaluate(()=>__cad.act('exportSvg'));r=await p.evaluate(()=>document.getElementById('expFix').textContent);ok(/^2 Außenkonturen/.test(r),'Rückwand 8 mm mit Tiefe 8 gilt als durchgefräst, nur die zu flachen werden angeboten',r);
 await p.click('#expFix');r=await p.evaluate(()=>__cad.S.ents.map(e=>__cad.cutOf(e).d).join());ok(r==='8,8.5,19.5','Knopf setzt je Teil Stärke + 0,5 mm (8-mm-Teil → 8,5, nicht 19,5)',r);await p.keyboard.press('Escape');
 await fresh();await C('R','0;0','560;720');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.kp.commit(()=>__cad.kp.addEnts([{t:'circle',ly:'Kontur',c:[581.5,100],r:17.5,ct:'pocket',cd:13}])));await p.evaluate(()=>__cad.act('exportSvg'));
 r=await p.evaluate(()=>document.getElementById('expW').textContent);ok(/ragen über die Außenkontur/.test(r),'Warnung: Bohrung ragt über die Außenkontur',r);await p.keyboard.press('Escape');
 await fresh();await C('BB','T','35','13','B','R','0;0');r=await p.evaluate(()=>__cad.REQ.prompt);ok(/@-21,5;100/.test(r),'Topfband mit Türkante rechts: Beispiel zeigt nach innen (@-21,5;100)',r);await p.keyboard.press('Escape');
 // Eingaben
 await fresh();await C('R','0;0','@12,5,30');r=await p.evaluate(()=>({n:__cad.S.ents.length,m:document.getElementById('hist').lastChild.textContent}));ok(r.n===0&&/zu viele Zahlen/.test(r.m),'„@12,5,30“ wird gemeldet statt still 12 × 5 zu zeichnen',JSON.stringify(r));await p.keyboard.press('Escape');
 await C('K','0;0','2*12,5');await p.keyboard.press('Escape');r=await p.evaluate(()=>__cad.S.ents[0]&&__cad.S.ents[0].r);ok(r===25,'Kreisradius „2*12,5“ = 25',String(r));
 await C('L','0;0');await p.keyboard.press('Escape');r=await p.evaluate(()=>[...document.getElementById('hist').children].slice(-1)[0].textContent);ok(r==='Befehl beendet.','Esc mitten im Befehl: „Befehl beendet.“',r);
 await fresh();await C('R','0;0','@100;50','R','300;0','@100;200');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.act('alle'));await C('AN');await p.evaluate(()=>{const S=__cad.S;__cad.adv({e:S.ents[0],p:[100,25]});__cad.adv({e:S.ents[1],p:[300,100]})});await C('0');
 r=await p.evaluate(()=>{const x=e=>e.pts.map(q=>q[0]);return{a:[Math.min(...x(__cad.S.ents[0])),Math.max(...x(__cad.S.ents[0]))],b:Math.min(...x(__cad.S.ents[1]))}});ok(r.a[1]===300&&r.b===300,'Anlegen mit allem gewählt: Zielteil bleibt stehen',JSON.stringify(r));
 r=await p.evaluate(()=>[...document.querySelectorAll('#optbar [data-opt]')].map(b=>b.textContent).join());ok(r==='Andere Seite','Knopf heißt „Andere Seite“',r);await p.keyboard.press('Escape');
 // Beispiel beim Start: „Neu“ ohne Rückfrage; Dateien mit vielen Ebenen
 {const q=await b.newPage({viewport:{width:1200,height:800}});await q.goto(url);await q.waitForFunction(()=>window.__cad);await q.evaluate(()=>__cad.act('neu'));r=await q.evaluate(()=>({dlg:document.getElementById('dNew').classList.contains('open'),n:__cad.S.ents.length}));ok(!r.dlg&&r.n===0,'Unverändertes Beispiel: „Neu“ ohne Rückfrage',JSON.stringify(r));await q.close()}
 {let d='0\nSECTION\n2\nENTITIES\n';for(let i=0;i<1500;i++)d+=`0\nLINE\n8\nL${i}\n10\n${i}\n20\n0\n11\n${i}\n21\n10\n`;d+='0\nENDSEC\n0\nEOF\n';const t2=Date.now();await p.setInputFiles('#file',{name:'Ebenen.dxf',mimeType:'application/dxf',buffer:Buffer.from(d)});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Ebenen.dxf'));
  r=await p.evaluate(()=>({ly:__cad.S.layers.length,n:__cad.S.ents.length,m:document.getElementById('hist').textContent}));ok(r.ly<=1000&&r.n===1500&&/Mehr als 1000 Ebenen/.test(r.m),'DXF mit 1500 Ebenen: höchstens 1000 Ebenen, Hinweis ('+(Date.now()-t2)+' ms)',JSON.stringify({ly:r.ly,n:r.n}))}
 await fresh();r=await p.evaluate(async()=>{const ents=[];for(let i=0;i<60000;i++)ents.push({id:i+1,t:'line',ly:'0',a:[i,0],b:[i,10]});await __cad.loadFile(new File([JSON.stringify({ents})],'riesig.json'),'open');return document.getElementById('hist').textContent});ok(/zu groß für den Speicher im Browser/.test(r)&&await p.evaluate(()=>localStorage.getItem('origincad.v1')===null&&!!localStorage.getItem('origincad.big')),'Sehr große Zeichnung: Hinweis, alter Stand wird nicht als „letzte Zeichnung“ gezeigt');await fresh();
 // Korpusplaner
 await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const k=KORPUS.state,c=k.cabs[0];Object.assign(c,{b:600,h:720,d:560,front:'2',mw:[],nm:0,fb:[],eb:[{x:300,y:560},{x:300,y:640}]});KORPUS.refresh()});await p.selectOption('#kc_front','ml');
 r=await p.evaluate(()=>KORPUS.state.cabs[0].eb.length);ok(r===1,'Schubkasten oben ohne Mittelwand: Böden nicht doppelt',String(r));
 await p.evaluate(()=>{const c=KORPUS.state.cabs[0];Object.assign(c,{front:'l',fb:[{x:300,y:592}],eb:[]});KORPUS.state.sv=true;KORPUS.state.topf=true;KORPUS.refresh()});ok((await clashes())===0,'Fester Boden auf Höhe eines Topfbands: Topfband weicht aus, nichts trifft sich');
 await p.evaluate(()=>{const c=KORPUS.state.cabs[0];Object.assign(c,{h:200,fb:[],eb:[]});KORPUS.refresh()});r=await p.evaluate(()=>{const d=KORPUS.parts().find(q=>q.name.startsWith('Tür'));const cups=d.holes.filter(h=>h.d===35);return{ys:cups.map(h=>h.y),H:d.H}});ok(r.ys.length===2&&r.ys[1]-r.ys[0]>=40&&r.ys.every(y=>y-17.5>=0&&y+17.5<=r.H),'Niedrige Tür (200): Töpfe liegen getrennt und in der Tür',JSON.stringify(r));
 await p.evaluate(()=>{const c=KORPUS.state.cabs[0];Object.assign(c,{h:720,front:'2',eb:[{x:300,y:300},{x:300,y:364}]});KORPUS.state.lr='boden';KORPUS.refresh()});r=await p.evaluate(()=>KORPUS.parts().find(q=>q.name==='Seite links').holes.filter(h=>h.pin).map(h=>h.x+'/'+h.y));ok(!r.some(s=>s.startsWith('53/')),'Zwei Einlegeböden 64 mm auseinander: gleiches Loch nur einmal, kein Extraloch',r.join(' '));
 await p.fill('#kc_b','800-80');await p.keyboard.press('Enter');r=await p.evaluate(()=>KORPUS.state.cabs[0].b);ok(r===720,'Planer-Felder rechnen: „800-80“ = 720',String(r));
 await p.click('[data-kp="close"]');await fresh();
 // 3D-Modus
 await p.click('.mbtn[data-a="raum"]');{const rb=await p.locator('#rm3d').boundingBox(),P3=w=>p.evaluate(w=>RAUM.viewer.project(w),w),clk=async w=>{const s=await P3(w);await p.mouse.move(rb.x+s[0],rb.y+s[1]);await p.mouse.click(rb.x+s[0],rb.y+s[1])};
  r=await p.evaluate(()=>{const s=RAUM.viewer.project([500,0,0]),o=RAUM.viewer.project([0,0,0]),c=document.getElementById('rmov'),d=window.devicePixelRatio||1,q=[(s[0]*2+o[0])/3,(s[1]*2+o[1])/3],px=c.getContext('2d').getImageData(Math.round(q[0]*d),Math.round(q[1]*d),1,1).data;return[...px]});ok(r[0]>180&&r[2]<120,'Leerer 3D-Raum: X-Achse ist von Anfang an rot',r.join());
  await p.keyboard.press('r');await clk([0,0,0]);await p.keyboard.type('600 400');await p.keyboard.press('Enter');r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];return b?[b.L,b.B].join():''});ok(r==='600,400','3D-Rechteck „600 400“ (mit Leerzeichen) wird 600 × 400',r);
  await p.keyboard.press('r');await clk([0,800,0]);await p.keyboard.type('6000000;300');await p.keyboard.press('Enter');r=await p.evaluate(()=>({n:RAUM.state.bodies.length,s:document.getElementById('rmstat').textContent}));ok(r.n===1&&/höchstens 100 m/.test(r.s),'3D: zu großes Maß wird abgelehnt',JSON.stringify(r));await p.keyboard.press('Escape');
  await p.keyboard.press('p');await clk([300,200,0]);await p.keyboard.type('19');await p.keyboard.press('Enter');await p.keyboard.type('0,5');await p.keyboard.press('Enter');r=await p.evaluate(()=>({H:RAUM.state.bodies[0].H,s:document.getElementById('rmstat').textContent}));ok(r.H===19&&/mindestens 1 mm/.test(r.s),'Letzten Zug auf 0,5 korrigieren: wird abgelehnt statt flach',JSON.stringify(r));
  await p.keyboard.press('Escape');await p.click('[data-rm="close"]')}
 // Darstellung
 {const q=await b.newPage({viewport:{width:932,height:430}});await q.goto(url);await q.waitForFunction(()=>window.__cad);await q.evaluate(()=>__cad.act('korpus'));await q.waitForTimeout(150);r=await q.evaluate(()=>document.querySelector('#kp .kpbar').getBoundingClientRect().height);ok(r<60,'Handy quer 932: Kopfzeile des Planers einzeilig ('+Math.round(r)+' px)');
  r=await q.evaluate(()=>{const a=document.querySelector('.kpmid').getBoundingClientRect(),c=document.querySelector('.kp3').getBoundingClientRect();return[Math.round(a.height),Math.round(c.height)]});ok(r[0]>250&&r[1]>250,'Handy quer: Vorderansicht und 3D nebeneinander, groß genug',r.join());await q.close()}
 {const q=await b.newPage({viewport:{width:1440,height:900}});await q.goto(url);await q.waitForFunction(()=>window.__cad);r=await q.evaluate(()=>{const e=document.getElementById('fname');return{t:e.textContent,ti:e.title,w:e.scrollWidth<=e.clientWidth+1}});ok(r.w&&/Maße in mm/.test(r.ti),'Dateiname passt, „Maße in mm“ im Tooltip',JSON.stringify(r));await q.close()}
 await fresh();

 console.log('Nachprüfung (v30)');
 // Korpusplaner → Zeichnung → SVG: keine Fehlalarme, zweites Mal ersetzt
 await fresh();await p.evaluate(()=>{__cad.S.korpus=undefined});await p.click('.mbtn[data-a="korpus"]');await p.click('[data-kp="draw"]');
 const nK=await p.evaluate(()=>__cad.S.ents.length);await p.evaluate(()=>__cad.act('exportSvg'));r=await p.evaluate(()=>document.getElementById('expW').textContent);ok(!/ragen über/.test(r)&&!/in Ecken Material/.test(r),'Planer-Teile im SVG-Fenster: keine Fehlwarnung (Verbindergehäuse, Nuten)',r);await p.keyboard.press('Escape');
 await p.click('.mbtn[data-a="korpus"]');await p.click('[data-kp="draw"]');r=await p.evaluate(()=>({n:__cad.S.ents.length,m:document.getElementById('hist').lastChild.textContent}));ok(r.n===nK&&/ersetzt/.test(r.m),'Zweites „In die Zeichnung“ ersetzt die Teile vom letzten Mal',JSON.stringify({n:r.n,nK}));
 // Laufzeit der Prüfung im SVG-Fenster
 await fresh();t1=Date.now();await p.evaluate(()=>{const es=[];for(let i=0;i<200;i++){const x=(i%20)*250,y=Math.floor(i/20)*250;es.push({t:'circle',ly:'Kontur',c:[x,y],r:100,ct:'outside'});for(let j=0;j<5;j++)es.push({t:'circle',ly:'Kontur',c:[x-60+j*30,y],r:5,ct:'pocket',cd:5})}__cad.kp.commit(()=>__cad.kp.addEnts(es))});await p.evaluate(()=>__cad.act('exportSvg'));ok(Date.now()-t1<4000,'SVG-Fenster mit 200 runden Teilen und 1000 Löchern öffnet zügig ('+(Date.now()-t1)+' ms)');await p.keyboard.press('Escape');
 // Plattenstärke bleibt beim Abrunden erhalten
 await fresh();await p.evaluate(()=>{__cad.S.def.thick=19;__cad.kp.commit(()=>__cad.kp.addEnts([{t:'pline',ly:'Kontur',pts:[[0,0],[400,0],[400,300],[0,300]],closed:true,rect:true,ct:'outside',cd:8,th:8}]))});
 await C('AR','5');await p.evaluate(()=>{const e=__cad.S.ents[0];__cad.adv({e,p:[200,0]});__cad.adv({e:__cad.S.ents[0],p:[400,150]})});await p.keyboard.press('Escape');r=await p.evaluate(()=>__cad.S.ents.map(e=>e.t+':'+e.th+':'+(e.bl?1:0)).join());ok(/:8:1/.test(r),'Abrunden behält die Plattenstärke des Teils',r);
 // Eingaben
 await fresh();await C('K','0;0','12,5-2');await p.keyboard.press('Escape');r=await p.evaluate(()=>__cad.S.ents[0]&&__cad.S.ents[0].r);ok(r===10.5,'Kreisradius „12,5-2“ = 10,5',String(r));
 await fresh();await C('L','0;0','2000000');await p.keyboard.press('Escape');r=await p.evaluate(()=>({n:__cad.S.ents.length,m:document.getElementById('hist').textContent}));ok(r.n===0&&/über 1 km/.test(r.m),'Linie über 1 km wird zurückgenommen, mit Meldung',String(r.n));
 // SVG-Fenster: Bohrungen eines angetippten Teils mitnehmen
 await fresh();await C('R','0;0','300;200');await C('K','50;50','10','K','250;150','10');await p.keyboard.press('Escape');await p.evaluate(()=>{__cad.sel.clear();__cad.sel.add(__cad.S.ents[0].id)});await p.evaluate(()=>__cad.act('exportSvg'));await p.check('#expSel');
 r=await p.evaluate(()=>getComputedStyle(document.getElementById('expAdd')).display!=='none'&&document.getElementById('expAdd').textContent);ok(/^2 Objekte/.test(r||''),'Nur Umriss gewählt: Knopf „2 Objekte … mitnehmen“',String(r));
 await p.click('#expAdd');r=await p.evaluate(()=>document.getElementById('expT').textContent);ok(/nur 3 von 3/.test(r)||!/nur/.test(r),'Nach dem Knopf sind die Bohrungen dabei',r.slice(-40));await p.keyboard.press('Escape');
 // Ziehen aufs unveränderte Beispiel öffnet
 {const q=await b.newPage({viewport:{width:1200,height:800}});await q.goto(url);await q.waitForFunction(()=>window.__cad);await q.evaluate(()=>{const dt=new DataTransfer();dt.items.add(new File(['<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="50mm" viewBox="0 0 100 50"><rect x="0" y="0" width="100" height="50"/></svg>'],'teil.svg',{type:'image/svg+xml'}));window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))});await q.waitForTimeout(300);
  r=await q.evaluate(()=>__cad.S.ents.length);ok(r===1,'Datei aufs unveränderte Beispiel gezogen: wird geöffnet statt dazugeladen',String(r));await q.close()}
 // Korpusplaner: Topfbänder untereinander, Griffe, Bolzenversatz
 await fresh();await p.click('.mbtn[data-a="korpus"]');
 for(const[front,h,b2,y]of[['l',300,500,90],['ml',420,500,185],['l',230,500,143.5]]){await p.evaluate(([front,h,b2,y])=>{const k=KORPUS.state,c=k.cabs[0];Object.assign(c,{front,h,b:b2,d:560,mw:[],nm:0,fb:[{x:b2/2,y}],eb:[],ks:[]});k.topf=true;k.sv=true;KORPUS.refresh()},[front,h,b2,y]);ok((await clashes())===0,`Topfbänder weichen festem Boden aus, ohne einander zu treffen (${front}, H ${h}, Boden ${y})`)}
 await p.evaluate(()=>{const k=KORPUS.state,c=k.cabs[0];Object.assign(c,{front:'s',h:720,b:300,sn:3,fb:[],eb:[]});k.griff='b';k.grA=320;KORPUS.refresh()});r=await p.evaluate(()=>KORPUS.parts().filter(q=>q.isFront&&!q.rod).every(q=>q.holes.every(h=>h.x>=0&&h.x<=q.W&&h.y>=0&&h.y<=q.H)));ok(r,'Griff breiter als die Front: keine Löcher außerhalb');
 await p.evaluate(()=>{const k=KORPUS.state;k.griff='n';k.grA=128;KORPUS.refresh()});r=await p.evaluate(()=>KORPUS.clean({t:19,svO:-10,cabs:[{b:600,h:720,d:560}]}).svO);ok(r===-6.5,'Bolzenversatz bleibt in der Platte (±(Stärke/2 − 3))',String(r));
 await p.evaluate(()=>{const k=KORPUS.state;k.svO=0;Object.assign(k.cabs[0],{front:'2',b:600});KORPUS.refresh()});
 await p.fill('#kc_b','9000');await p.keyboard.press('Enter');r=await p.evaluate(()=>({b:KORPUS.state.cabs[0].b,m:document.getElementById('kpmsg').textContent}));ok(r.b===3000&&/bis 3000/.test(r.m),'Planer: zu großer Wert wird begrenzt und gemeldet',JSON.stringify(r));
 await p.fill('#kc_b','600');await p.keyboard.press('Enter');await p.click('[data-kp="close"]');await fresh();
 // 3D: rechnen im Maßfeld, Formteil-Grenzen
 await p.click('.mbtn[data-a="raum"]');{const rb=await p.locator('#rm3d').boundingBox(),P3=w=>p.evaluate(w=>RAUM.viewer.project(w),w),clk=async w=>{const s=await P3(w);await p.mouse.move(rb.x+s[0],rb.y+s[1]);await p.mouse.click(rb.x+s[0],rb.y+s[1])};
  await p.keyboard.press('r');await clk([0,0,0]);await p.keyboard.type('600;400');await p.keyboard.press('Enter');await p.evaluate(()=>RAUM.viewer.fit());await p.keyboard.press('p');await clk([300,200,0]);await p.keyboard.type('720-2*19');await p.keyboard.press('Enter');
  r=await p.evaluate(()=>RAUM.state.bodies[0].H);ok(r===682,'3D-Maßfeld rechnet: „720-2*19“ = 682',String(r));await p.keyboard.press('Escape');await p.click('[data-rm="close"]')}
 r=await p.evaluate(()=>{const holes=[];for(let i=0;i<1000;i++)holes.push([[i,0],[i+0.5,0],[i+0.5,0.5]]);const o=RAUM.clean({bodies:[{kind:'ext',L:1000,B:100,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0],poly:{outer:[[0,0],[1000,0],[1000,100],[0,100]],holes}}]});return o.bodies[0].poly.holes.length});ok(r<=300,'3D-Formteil: höchstens 300 Löcher werden übernommen',String(r));
 // Darstellung
 {const q=await b.newPage({viewport:{width:768,height:1024}});await q.goto(url);await q.waitForFunction(()=>window.__cad);r=await q.evaluate(()=>{const t=document.getElementById('tools').getBoundingClientRect();return[...document.querySelectorAll('#tools .tb')].filter(x=>x.getBoundingClientRect().bottom>t.bottom+1).length});ok(r===0,'iPad hochkant: alle Werkzeuge links sichtbar',String(r));await q.close()}
 {const q=await b.newPage({viewport:{width:844,height:390}});await q.goto(url);await q.waitForFunction(()=>window.__cad);await q.evaluate(()=>__cad.act('raum'));await q.waitForTimeout(200);r=await q.evaluate(()=>Math.round(document.querySelector('.rmmain').getBoundingClientRect().height));ok(r>=250,'Handy quer: 3D-Bildfläche groß genug ('+r+' px)');await q.close()}
 {const q=await b.newPage({viewport:{width:390,height:844}});await q.goto(url);await q.waitForFunction(()=>window.__cad);r=await q.evaluate(()=>{const u=document.querySelector('.ur').getBoundingClientRect().left;return['.mbtn[data-a="raum"]','.dd.help>button'].map(s=>document.querySelector(s).getBoundingClientRect().right<=u+1)});ok(r.every(Boolean),'Handy: „3D“ und „Hilfe“ in der Menüleiste sichtbar',r.join());await q.close()}
 await fresh();

 console.log('Nachprüfung (v31)');
 // Abrunden fast paralleler Linien wird abgelehnt und sperrt nichts
 await fresh();await C('L','0;0','100;0','','L','0;10','100;10,0005','');await p.keyboard.press('Escape');await C('AR','0');await p.evaluate(()=>{const S=__cad.S;__cad.adv({e:S.ents[0],p:[50,0]});__cad.adv({e:S.ents[1],p:[50,10]})});await p.keyboard.press('Escape');
 r=await p.evaluate(()=>({x:Math.min(...__cad.S.ents.flatMap(e=>[e.a[0],e.b[0]])),m:document.getElementById('hist').textContent}));ok(r.x>=-1e-6&&/zu weit weg/.test(r.m),'Abrunden fast paralleler Linien: abgelehnt statt 2 km Verlängerung',String(r.x));
 await C('R','200;0','@50;50');await p.keyboard.press('Escape');ok((await p.evaluate(()=>__cad.S.ents.length))===3,'Danach geht Zeichnen normal weiter');
 // altes ungültiges Objekt sperrt keine neuen Änderungen
 await p.evaluate(()=>{__cad.S.ents.push({id:999,t:'line',ly:'0',a:[0,0],b:[5e6,0]})});await C('K','0;0','10');await p.keyboard.press('Escape');r=await p.evaluate(()=>__cad.S.ents.filter(e=>e.t==='circle').length);ok(r===1,'Ein altes ungültiges Objekt sperrt neue Änderungen nicht',String(r));
 // Formen kombinieren behält Plattenstärke
 await fresh();await p.evaluate(()=>__cad.kp.commit(()=>__cad.kp.addEnts([{t:'pline',ly:'Kontur',pts:[[0,0],[400,0],[400,300],[0,300]],closed:true,rect:true,ct:'outside',cd:8,th:8}])));await C('R','350;250','450;350');await p.keyboard.press('Escape');
 await p.evaluate(()=>{__cad.sel.clear();__cad.sel.add(__cad.S.ents[0].id)});await C('AB');await p.evaluate(()=>{__cad.sel.clear();__cad.sel.add(__cad.S.ents[1].id)});await C('');await p.keyboard.press('Escape');r=await p.evaluate(()=>__cad.S.ents.map(e=>e.th).join());ok(/8/.test(r),'Abziehen behält die Plattenstärke 8',r);
 // Topf knapp über der Kante wird gemeldet, Planer-Verbinder nicht
 await fresh();await C('R','0;0','560;720');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.kp.commit(()=>__cad.kp.addEnts([{t:'circle',ly:'Kontur',c:[548,100],r:17.5,ct:'pocket',cd:13}])));await p.evaluate(()=>__cad.act('exportSvg'));r=await p.evaluate(()=>document.getElementById('expW').textContent);ok(/ragen über/.test(r),'Topf 5,5 mm über der Türkante wird gemeldet',r);await p.keyboard.press('Escape');
 // Kopien von Planer-Teilen bleiben, Rückfrage bei veränderten Teilen, Beispiel wird ersetzt
 {const q=await b.newPage({viewport:{width:1300,height:850}});await q.goto(url);await q.waitForFunction(()=>window.__cad);await q.click('.mbtn[data-a="korpus"]');await q.click('[data-kp="draw"]');
  r=await q.evaluate(()=>__cad.S.ents.some(e=>e.t==='slot'));ok(!r,'„In die Zeichnung“ ersetzt das unveränderte Beispiel');
  const n1=await q.evaluate(()=>__cad.S.ents.length);await q.evaluate(()=>{const e=__cad.S.ents.find(x=>x.src==='kp'&&x.t==='pline');__cad.sel.clear();__cad.sel.add(e.id);__cad.inp.value='KO';__cad.onEnter();__cad.inp.value='0;0';__cad.onEnter();__cad.inp.value='0;-2000';__cad.onEnter()});await q.keyboard.press('Escape');
  r=await q.evaluate(()=>{const c=__cad.S.ents[__cad.S.ents.length-1];return{src:c.src||'',n:__cad.S.ents.length}});ok(!r.src&&r.n===n1+1,'Kopie eines Planer-Teils ist kein Planer-Teil mehr',JSON.stringify(r));
  await q.evaluate(()=>{__cad.kp.commit(()=>{const e=__cad.S.ents.find(x=>x.src==='kp'&&x.t==='pline');e.pts=e.pts.map(p=>[p[0]+5,p[1]])})});
  await q.click('.mbtn[data-a="korpus"]');await q.click('[data-kp="draw"]');r=await q.evaluate(()=>document.getElementById('dKpRep').classList.contains('open'));ok(r,'Zweites „In die Zeichnung“ nach Verschieben eines Planer-Teils: Rückfrage');
  await q.click('#kpRepOk');r=await q.evaluate(()=>__cad.S.ents.length);ok(r===n1+1,'„Ersetzen“ lässt die eigene Kopie liegen',String(r));
  await q.click('.mbtn[data-a="korpus"]');await q.click('[data-kp="draw"]');r=await q.evaluate(()=>({dlg:document.getElementById('dKpRep').classList.contains('open'),n:__cad.S.ents.length}));ok(!r.dlg&&r.n===n1+1,'Unverändert: ersetzt ohne Rückfrage',JSON.stringify(r));await q.close()}
 // Strg+R im Planer und 3D lädt nicht neu
 {const q=await b.newPage({viewport:{width:1300,height:850}});await q.goto(url);await q.waitForFunction(()=>window.__cad);await q.evaluate(()=>{window.__mark=1});await q.click('.mbtn[data-a="korpus"]');await q.keyboard.press('Control+r');await q.waitForTimeout(300);
  r=await q.evaluate(()=>window.__mark===1&&KORPUS.isOpen());ok(r,'Strg+R im Korpusplaner lädt die Seite nicht neu');await q.click('[data-kp="close"]');await q.click('.mbtn[data-a="raum"]');await q.keyboard.press('Control+r');await q.waitForTimeout(300);
  r=await q.evaluate(()=>window.__mark===1&&RAUM.isOpen()&&RAUM.tool);ok(r==='rect','Strg+R im 3D-Modus = Rechteck, kein Neuladen',String(r));await q.close()}
 // Planer: Meldungen
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const k=KORPUS.state,c=k.cabs[0];Object.assign(c,{front:'2',b:1000,h:720,mw:[490],nm:1,fb:[],eb:[]});KORPUS.refresh()});await p.selectOption('#kc_front','m2');r=await p.evaluate(()=>document.getElementById('kpmsg').textContent);ok(/Mittelwände/.test(r),'Wechsel auf Schubkasten-Front meldet entfernte Mittelwände',r);
 r=await p.evaluate(()=>{const k=KORPUS.state,c=k.cabs[0];Object.assign(c,{front:'s',sn:8,h:400,b:600,mw:[],nm:0});return(KORPUS.parts().warn||[]).join()});ok(/zu niedrig/.test(r),'Zu niedriges Schubkastenfach wird gemeldet',r);
 await p.evaluate(()=>{const c=KORPUS.state.cabs[0];Object.assign(c,{front:'2',sn:3,h:720});KORPUS.refresh()});await p.click('[data-kp="close"]');await fresh();
 // 3D: Strichpunkt-Zahlen, Objektinfo
 await p.click('.mbtn[data-a="raum"]');{const rb=await p.locator('#rm3d').boundingBox(),P3=w=>p.evaluate(w=>RAUM.viewer.project(w),w),clk=async w=>{const s=await P3(w);await p.mouse.move(rb.x+s[0],rb.y+s[1]);await p.mouse.click(rb.x+s[0],rb.y+s[1])};
  await p.keyboard.press('r');await clk([0,0,0]);await p.keyboard.type('600;400;10');await p.keyboard.press('Enter');r=await p.evaluate(()=>({n:RAUM.state.bodies.length,s:document.getElementById('rmstat').textContent}));ok(r.n===0&&/zu viele Zahlen/.test(r.s),'3D: „600;400;10“ wird gemeldet',JSON.stringify(r));await p.keyboard.press('Escape');await p.keyboard.press('Escape');
  await p.click('#rmside [data-prim="box"]');await p.fill('#rs_L','abc');await p.keyboard.press('Enter');r=await p.evaluate(()=>document.getElementById('rmstat').textContent);ok(/geht nicht/.test(r),'Objektinfo: „abc“ wird gemeldet',r);
  await p.fill('#rs_x','2000000');await p.keyboard.press('Enter');r=await p.evaluate(()=>RAUM.box(RAUM.state.bodies[0])[0]);ok(Math.abs(r)<1e6,'Objektinfo: Lage über 1 km abgelehnt',String(r));await p.click('[data-rm="close"]')}
 r=await p.evaluate(()=>{const bodies=[];for(let i=0;i<700;i++)bodies.push({kind:'tor',L:100,B:100,H:20,o:[i*120,0,0],u:[1,0,0],v:[0,1,0]});return RAUM.clean({bodies}).bodies.length});ok(r===500,'3D: höchstens 500 runde Körper',String(r));
 // Darstellung
 {const q=await b.newPage({viewport:{width:430,height:932}});await q.goto(url);await q.waitForFunction(()=>window.__cad);r=await q.evaluate(()=>({cv:document.getElementById('cv').clientHeight,help:document.querySelector('.dd.help>button').getBoundingClientRect().right<=document.querySelector('.ur').getBoundingClientRect().left+1}));ok(r.cv>400&&r.help,'Großes iPhone hochkant: Zeichenfläche groß, „Hilfe“ sichtbar',JSON.stringify(r));await q.close()}
 {const q=await b.newPage({viewport:{width:390,height:844}});await q.goto(url);await q.waitForFunction(()=>window.__cad);await q.evaluate(()=>__cad.act('korpus'));await q.waitForTimeout(200);r=await q.evaluate(()=>KORPUS.view.s);ok(r>0.1,'Handy hochkant: Vorderansicht im Planer groß genug (Maßstab '+r.toFixed(3)+')');await q.close()}
 await fresh();

 console.log('STL-Import (v32)');
 {const tri=[[0,0,0,100,0,0,100,50,0],[0,0,0,100,50,0,0,50,0],[0,0,0,0,50,0,0,0,30],[100,0,0,100,50,30,100,50,0]],buf=Buffer.alloc(84+50*tri.length);buf.writeUInt32LE(tri.length,80);tri.forEach((t,i)=>t.forEach((v,j)=>buf.writeFloatLE(v+10,84+50*i+12+4*j)));
  await fresh();await p.setInputFiles('#file',{name:'Teil.stl',mimeType:'model/stl',buffer:buf});await p.waitForTimeout(500);
  r=await p.evaluate(()=>({open:RAUM.isOpen(),b:RAUM.state.bodies.map(b=>[b.kind,b.L,b.B,b.H,b.o.join('/')].join())}));ok(r.open&&r.b[0]==='mesh,100,50,30,0/0/0','Binäre STL über Datei › Öffnen: 3D-Modus mit Modell 100 × 50 × 30',JSON.stringify(r));
  const asc='solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 20 0 0\nvertex 0 20 5\nendloop\nendfacet\nendsolid t\n';await p.setInputFiles('#rmstl',{name:'Dreieck.stl',mimeType:'model/stl',buffer:Buffer.from(asc)});await p.waitForTimeout(300);
  r=await p.evaluate(()=>RAUM.state.bodies.map(b=>[b.kind,b.L,b.B,b.H].join()));ok(r[1]==='mesh,20,20,5','Text-STL über „STL-Datei einfügen“',r.join(' | '));
  await p.fill('#rs_L','200');await p.keyboard.press('Enter');r=await p.evaluate(()=>{const b=RAUM.state.bodies[1];return[b.L,RAUM.viewer.stats.tris]});ok(r[0]===200&&r[1]>0,'STL-Modell lässt sich über die Objektinfo strecken',r.join());
  r=await p.evaluate(()=>RAUM.clean({bodies:[{kind:'mesh',L:1,B:1,H:1,o:[0,0,0],u:[1,0,0],v:[0,1,0],mesh:{v:[0,0,'x',1,0,0,0,1,0],L0:1,B0:1,H0:1}}]}).bodies.length);ok(r===0,'Präpariertes STL-Modell in einer Datei wird verworfen');
  await p.click('[data-rm="close"]');await fresh()}

 console.log('Boolesche Operationen (v33)');
 await fresh();await p.click('.mbtn[data-a="raum"]');
 r=await p.evaluate(()=>{const S=RAUM.state;RAUM.addPrim('box');RAUM.addPrim('cyl');const a=S.bodies[0],c=S.bodies[1];a.o=[0,0,0];c.o=[200,100,-50];c.L=c.B=150;c.H=200;RAUM.refresh();RAUM.select(a.id);RAUM.startBool('subtract');RAUM.doBool(c.id);const m=S.bodies[0];
  /* Volumen des Ergebnisses: Platte minus Zylinderstück */let V=0;const T=RAUM.worldTris(m);for(const[t0,t1,t2]of T)V+=(t0[0]*(t1[1]*t2[2]-t1[2]*t2[1])-t0[1]*(t1[0]*t2[2]-t1[2]*t2[0])+t0[2]*(t1[0]*t2[1]-t1[1]*t2[0]))/6;return{n:S.bodies.length,kind:m.kind,V:Math.round(V)}});
 const Vsoll=600*400*19-Math.PI*75*75*19*Math.sin(2*Math.PI/48)*48/(2*Math.PI);ok(r.n===1&&r.kind==='mesh'&&Math.abs(r.V-Vsoll)/Vsoll<0.002,'Zylinder von Platte abziehen: Loch, Volumen stimmt',JSON.stringify(r)+' soll '+Math.round(Vsoll));
 r=await p.evaluate(()=>{const S=RAUM.state;S.bodies.length=0;RAUM.addPrim('box');RAUM.addPrim('box');const a=S.bodies[0],c=S.bodies[1];a.o=[0,0,0];c.o=[300,0,0];RAUM.refresh();RAUM.select(a.id);RAUM.startBool('union');RAUM.doBool(c.id);const m=S.bodies[0];return[S.bodies.length,m.L,m.B,m.H].join()});ok(r==='1,900,400,19','Zwei Quader vereinigen: 900 × 400 × 19',r);
 r=await p.evaluate(()=>{const S=RAUM.state;RAUM.addPrim('box');const c=S.bodies[1];c.o=[5000,0,0];RAUM.refresh();RAUM.select(S.bodies[0].id);RAUM.startBool('intersect');RAUM.doBool(c.id);return[S.bodies.length,document.getElementById('rmstat').textContent]});ok(r[0]===2&&/überschneiden sich nicht/.test(r[1]),'Schnittmenge ohne Überschneidung: Meldung, nichts gelöscht',r.join(' | '));
 await p.keyboard.press('Control+z');await p.click('[data-rm="close"]');await fresh();

 console.log('In Einzelteile zerlegen (v34)');
 {const cube=(x,y,z,s)=>{const P=(a,b,c)=>[x+a*s,y+b*s,z+c*s],q=[[P(0,0,0),P(0,1,0),P(1,1,0),P(1,0,0)],[P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1)],[P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1)],[P(0,1,0),P(0,1,1),P(1,1,1),P(1,1,0)],[P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0)],[P(1,0,0),P(1,1,0),P(1,1,1),P(1,0,1)]];return q.flatMap(f=>[[f[0],f[1],f[2]],[f[0],f[2],f[3]]])};
  const tri=[...cube(0,0,0,100),...cube(300,0,0,50)],buf=Buffer.alloc(84+50*tri.length);buf.writeUInt32LE(tri.length,80);tri.forEach((t,i)=>t.flat().forEach((v,j)=>buf.writeFloatLE(v,84+50*i+12+4*j)));
  await fresh();await p.setInputFiles('#file',{name:'Zwei.stl',mimeType:'model/stl',buffer:buf});await p.waitForTimeout(500);await p.click('#rs_split');
  r=await p.evaluate(()=>RAUM.state.bodies.map(b=>[b.L,b.B,b.H,b.o[0]].join('/')).join(' | '));ok(r==='100/100/100/0 | 50/50/50/300','STL mit zwei getrennten Würfeln: in 2 Körper zerlegt, Lage bleibt',r);
  await p.click('[data-rm="close"]');await fresh()}

 console.log('ZIP und mehrere Dateien (v35)');
 {const zlib=require('zlib'),svg=(w,h)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#c00"/></svg>`);
  const ent=[['A_Teil.svg',svg(100,50),0],['ordner/B_Teil.svg',svg(30,30),8],['__MACOSX/._A_Teil.svg',Buffer.from('x'),0],['liesmich.txt',Buffer.from('hallo'),0]];const loc=[],cen=[];let off=0;
  for(const[n,d,m]of ent){const nb=Buffer.from(n),c=m?zlib.deflateRawSync(d):d,h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(m,8);h.writeUInt32LE(c.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(nb.length,26);loc.push(h,nb,c);
   const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(0x800,8);ch.writeUInt16LE(m,10);ch.writeUInt32LE(c.length,20);ch.writeUInt32LE(d.length,24);ch.writeUInt16LE(nb.length,28);ch.writeUInt32LE(off,42);cen.push(ch,nb);off+=30+nb.length+c.length}
  const cd=Buffer.concat(cen),eo=Buffer.alloc(22);eo.writeUInt32LE(0x06054b50,0);eo.writeUInt16LE(ent.length,8);eo.writeUInt16LE(ent.length,10);eo.writeUInt32LE(cd.length,12);eo.writeUInt32LE(off,16);const zip=Buffer.concat([...loc,cd,eo]);
  await fresh();await p.setInputFiles('#file',{name:'Paket.zip',mimeType:'application/zip',buffer:zip});await p.waitForTimeout(500);
  r=await p.evaluate(()=>({ly:__cad.S.layers.map(l=>l.n).filter(n=>/Teil/.test(n)).join(),b:['A_Teil','B_Teil'].map(n=>{const e=__cad.S.ents.filter(x=>x.ly===n);const bb=__cad.bbox(e);return bb?[Math.round(bb[2]-bb[0]),Math.round(bb[3]-bb[1]),Math.round(bb[0])].join('/'):'-'})}));
  ok(r.ly==='A_Teil,B_Teil'&&r.b[0]==='100/50/0'&&r.b[1]==='30/30/180','ZIP (gespeichert und gepackt) öffnen: jede SVG auf eigener Ebene, nebeneinander, Fremdes übersprungen',JSON.stringify(r));
  await p.setInputFiles('#file',[{name:'C.svg',mimeType:'image/svg+xml',buffer:svg(40,20)},{name:'D.svg',mimeType:'image/svg+xml',buffer:svg(60,20)}]);await p.waitForTimeout(500);
  r=await p.evaluate(()=>__cad.S.layers.map(l=>l.n).filter(n=>/^[CD]$/.test(n)).join());ok(r==='C,D','Mehrere SVG-Dateien auf einmal öffnen',r);await fresh()}

 console.log('Kanten abrunden (v36)');
 await fresh();await p.click('.mbtn[data-a="raum"]');await p.click('#rmside [data-prim="box"]');await p.fill('#rs_H','100');await p.keyboard.press('Enter');await p.fill('#rs_rr','20');await p.keyboard.press('Enter');
 r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];let V=0;for(const[t0,t1,t2]of RAUM.worldTris(b))V+=(t0[0]*(t1[1]*t2[2]-t1[2]*t2[1])-t0[1]*(t1[0]*t2[2]-t1[2]*t2[0])+t0[2]*(t1[0]*t2[1]-t1[1]*t2[0]))/6;return{e:b.rnd&&b.rnd.e,r:b.rnd&&b.rnd.r,V}});
 {const k=(1-Math.PI/4)*400,soll=24e6-k*2000+4*400*20*(1-2/3*1)*0;ok(r.e==='fblr'&&r.r===20&&Math.abs(r.V-(24e6-k*2000))/24e6<0.0005,'Quader 600×400×100: obere Kanten R 20 abgerundet (Volumen stimmt)',JSON.stringify(r))}
 await p.click('[data-edge="b"]');r=await p.evaluate(()=>RAUM.state.bodies[0].rnd.e);ok(r==='flr','Kante „hinten“ abwählen',r);
 await p.fill('#rs_rr','500');await p.keyboard.press('Enter');r=await p.evaluate(()=>document.getElementById('rmstat').textContent);ok(/begrenzt/.test(r),'Zu großer Radius wird gemeldet',r);
 await p.fill('#rs_rr','0');await p.keyboard.press('Enter');r=await p.evaluate(()=>!!RAUM.state.bodies[0].rnd);ok(!r,'Radius 0 = wieder eckig');
 r=await p.evaluate(()=>RAUM.clean({bodies:[{kind:'box',L:100,B:100,H:50,o:[0,0,0],u:[1,0,0],v:[0,1,0],rnd:{r:10,e:'x<y'}}]}).bodies[0].rnd);ok(r===undefined,'Unsinnige Rundung in einer Datei wird verworfen');
 await p.click('[data-rm="close"]');await fresh();

 console.log('Speichern unter (v37)');
 await fresh();await C('R','0;0','@100;50');await p.keyboard.press('Escape');await p.evaluate(()=>__cad.act('speichernUnter'));r=await p.evaluate(()=>document.getElementById('dSaveAs').classList.contains('open'));ok(r,'„Speichern unter …“ öffnet das Fenster mit dem Dateinamen (Browser ohne Ordnerauswahl)');
 await p.fill('#saName','Mein Teil');{const dl=p.waitForEvent('download');await p.click('#saB');const D=await dl;r=D.suggestedFilename();ok(r==='Mein Teil.json'&&(await p.evaluate(()=>document.getElementById('fname').textContent))==='Mein Teil.json','Datei heißt wie eingegeben: '+r)}
 {const dl=p.waitForEvent('download');await p.keyboard.press('Control+s');const D=await dl;ok(D.suggestedFilename()==='Mein Teil.json','Strg+S speichert danach unter demselben Namen')}
 await fresh();

 console.log('Tablett: Ecken-Radius, Fräsen aus der Zeichnung (v38)');
 {const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="560mm" height="340mm" viewBox="0 0 560 340"><rect x="0" y="0" width="560" height="340" rx="60" fill="none" stroke="#c00"/><rect x="70" y="40" width="420" height="260" rx="20" fill="none" stroke="#00c"/><rect x="90" y="60" width="200" height="200" fill="none" stroke="#00c"/><path d="M 350 150 L 450 150 M 400 120 L 400 180" fill="none" stroke="#000"/></svg>`;
  await fresh();await p.setInputFiles('#file',{name:'Tablett.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});await p.waitForTimeout(400);
  const ids=await p.evaluate(()=>{const e=__cad.S.ents,bb=x=>__cad.bbox([x]);const f=(w)=>e.find(x=>Math.abs(bb(x)[2]-bb(x)[0]-w)<1);return{o:f(560).id,s:f(420).id,g:f(200).id,l:e.filter(x=>x.t==='line'||(x.t==='pline'&&!x.closed)).map(x=>x.id)}});
  await p.click('.mbtn[data-a="raum"]');await p.click('#rmside [data-prim="box"]');for(const[id,v]of[['rs_L','560'],['rs_B','340'],['rs_H','28'],['rs_rv','60'],['rs_rr','5']]){await p.fill('#'+id,v);await p.keyboard.press('Enter')}
  r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];return[b.rv,b.rnd&&b.rnd.r,RAUM.viewer.stats.tris>100].join()});ok(r==='60,5,true','Quader mit Ecken R60 und Kante oben R5',r);
  const cut=async(sel2,mode,d)=>{await p.evaluate(([sel2,mode,d])=>{__cad.sel.clear();sel2.forEach(i=>__cad.sel.add(i));document.querySelector('.rmcut').open=true;document.getElementById('rc_mode').value=mode;document.getElementById('rc_d').value=d},[sel2,mode,d]);const t0=Date.now();await p.click('#rc_go');return Date.now()-t0};
  let ms=await cut([ids.o,ids.s],'tasche',6);ms+=await cut([ids.o,ids.g],'tasche',8);ms+=await cut([ids.o,...ids.l],'gravur',1);
  r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];return{k:b.kind,cuts:b.cuts.map(c=>c.d+(c.g?'g':'')).join(),src:b.src2d.join()}});ok(r.k==='box'&&r.cuts==='6,8,7g'&&ms<5000,'Tasche 6, Aussparung 8 und Gravur 1 mm (ab Taschenboden = 7) – Teil bleibt Quader ('+ms+' ms)',JSON.stringify(r));
  r=await p.evaluate(()=>{const b=RAUM.state.bodies[0];let V=0;for(const[t0,t1,t2]of RAUM.worldTris(b))V+=(t0[0]*(t1[1]*t2[2]-t1[2]*t2[1])-t0[1]*(t1[0]*t2[2]-t1[2]*t2[0])+t0[2]*(t1[0]*t2[1]-t1[1]*t2[0]))/6;return Math.round(V)});
  {const plate=(560*340-(4-Math.PI)*3600)*28,pocket=(420*260-(4-Math.PI)*400)*6,geflecht=200*200*2;ok(Math.abs(r-(plate-pocket-geflecht))/plate<0.01,'Volumen des gefrästen Tabletts stimmt ungefähr',r+' soll ~'+Math.round(plate-pocket-geflecht))}
  await p.evaluate(g=>{__cad.sel.clear();__cad.sel.add(g)},ids.g);await p.fill('#rn_X','2');await p.click('#rn_ext');r=await p.evaluate(()=>{const b=RAUM.state.bodies[1];return b?[b.o.join('/'),b.L,b.B,b.H].join(' '):''});ok(r==='90/80/20 200 200 2','Hochziehen bei gewähltem Tablett: Einlage liegt genau auf dem Boden der Aussparung',r);
  r=await p.evaluate(()=>RAUM.list().find(x=>x.b.cuts)&&RAUM.state.bodies[0].mat!==undefined);ok(r,'Tablett steht in der Stückliste');
  await p.evaluate(()=>{RAUM.select(RAUM.state.bodies[0].id)});await p.click('#rc_clear');r=await p.evaluate(()=>!!RAUM.state.bodies[0].cuts);ok(!r,'„Fräsungen entfernen“');
  r=await p.evaluate(()=>window.KORPUS.MATS.some(m=>m[0]==='GEFLECHT')&&window.KORPUS.matName('EICHE'));ok(r==='Eiche massiv','Materialien Eiche massiv, Wiener Geflecht, Makramee-Garn',String(r));
  await p.click('[data-rm="close"]');await fresh()}

 console.log('Klappe nach oben (v39)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const k=KORPUS.state,c=k.cabs[0];Object.assign(c,{b:800,h:400,d:350,zo:1450,front:'k',mw:[],nm:0,fb:[],eb:[{x:400,y:180}],ks:[]});k.topf=true;KORPUS.refresh()});
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),f=ps.find(q=>/^Klappe/.test(q.name)),de=ps.find(q=>q.name==='Deckel'),sl=ps.find(q=>q.name==='Seite links');const cups=f.holes.filter(h=>h.d===35);
  return{W:f.W,H:f.H,cups:cups.map(h=>Math.round(h.x)+'/'+h.y).join(' '),dw:f.holes.filter(h=>h.d===8).length,deck:de.holes.filter(h=>h.d===5&&Math.abs(h.y-(350-37))<1e-6).length,marks:sl.holes.filter(h=>!h.mark&&h.d===5&&h.x===37).map(h=>400-19-h.y).filter(v=>v>0&&v<200).sort((a,b)=>a-b).join('/'),scr:f.holes.filter(h=>h.mark&&h.d===4).map(h=>h.x+'/'+(394-h.y)).join(' '),doors:ps.filter(q=>/^Tür/.test(q.name)).length}});
 ok(r.W===794&&r.H===394&&r.cups==='100/372.5 694/372.5'&&r.dw===4&&r.deck===4&&r.marks==='23/87/119'&&r.scr==='42.5/49 42.5/113 751.5/49 751.5/113'&&r.doors===0,'Klappe 794 × 394 nach Hettich-Bohrbild: Töpfe oben, Seiten 37 mm / 23-87-119 unter dem Deckel, Schraubpunkte A+26,5 / B+33 / B+97',JSON.stringify(r));
 ok((await clashes())===0,'Klappe: keine Bohrungen treffen sich');
 r=await p.evaluate(()=>{const c=KORPUS.state.cabs[0];c.b=1300;KORPUS.refresh();return(KORPUS.parts().warn||[]).join()});ok(/Lift 90/.test(r),'Zu breite Klappe: Warnung für den Hettich Lift 90°',r);
 r=await p.evaluate(()=>{const o=[...document.querySelectorAll('#kc_typ option')].find(x=>/Klappe/.test(x.textContent));return!!o});ok(r,'Schranktyp „Oberschrank mit Klappe“ wählbar');
 await p.click('[data-kp="close"]');await fresh();

 console.log('Eine Tür je Fach (v41)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.fill('#kc_b','1200');await p.keyboard.press('Enter');await p.fill('#kc_nm','2');await p.keyboard.press('Enter');await p.selectOption('#kc_front','f');
 r=await p.evaluate(()=>{const c=KORPUS.state.cabs[0],k=KORPUS.state,fr=KORPUS.fronts(c,k),ps=KORPUS.parts(),mw=ps.filter(q=>q.name==='Mittelwand');return{n:fr.length,s:fr.map(f=>f.side+Math.round(f.w)).join(' '),sum:Math.round(fr.reduce((a,f)=>a+f.w,0)+4*k.fuge),plates:mw.map(w=>w.holes.filter(h=>h.d===5&&h.x===37).length).join('/')}});
 ok(r.n===3&&/^l\d+ r\d+ r\d+$/.test(r.s)&&r.sum===1200&&/^0\/\d+$/.test(r.plates)&&r.plates!=='0/0','2 Mittelwände: 3 Türen, mittlere Tür an der Mittelwand angeschlagen',JSON.stringify(r));
 ok((await clashes())===0,'3 Türen: keine Bohrungen treffen sich');await p.selectOption('#kr_lr','voll');ok((await clashes())===0,'3 Türen + Lochreihe durchgehend: nichts trifft sich');await p.selectOption('#kr_lr','boden');
 await p.click('[data-kp="close"]');await fresh();

 console.log('Spiegeln im 3D-Modus (v42)');
 await fresh();await p.click('.mbtn[data-a="raum"]');
 const vol=()=>p.evaluate(()=>RAUM.state.bodies.map(b=>{let V=0;for(const[t0,t1,t2]of RAUM.worldTris(b))V+=(t0[0]*(t1[1]*t2[2]-t1[2]*t2[1])-t0[1]*(t1[0]*t2[2]-t1[2]*t2[0])+t0[2]*(t1[0]*t2[1]-t1[1]*t2[0]))/6;return Math.round(V)}));
 r=await p.evaluate(()=>{RAUM.addPrim('box');const b=RAUM.state.bodies[0];Object.assign(b,{L:300,B:200,H:50,o:[0,0,0],rnd:{r:10,e:'f'}});RAUM.select(b.id);RAUM.setMirCopy(true);RAUM.mirrorSel(1);const n=RAUM.state.bodies[1];return{n:RAUM.state.bodies.length,kind:n.kind,e:n.rnd.e,o:n.o.join('/')}});
 ok(r.n===2&&r.kind==='box'&&r.e==='b'&&r.o==='0/250/0','Quader mit Rundung vorn grün gespiegelt: Kopie daneben, Rundung jetzt hinten',JSON.stringify(r));
 r=await p.evaluate(()=>{const S=RAUM.state;S.bodies.length=0;RAUM.addPrim('cone');const c=S.bodies[0];Object.assign(c,{L:200,B:200,H:300,D2:50,o:[0,0,0]});RAUM.select(c.id);RAUM.setMirCopy(false);RAUM.mirrorSel(2);const m=S.bodies[0];const T=RAUM.worldTris(m);let zTop=0,zBot=0;for(const t of T)for(const p of t){if(p[2]>299)zTop=Math.max(zTop,Math.hypot(p[0]-100,p[1]-100));if(p[2]<1)zBot=Math.max(zBot,Math.hypot(p[0]-100,p[1]-100))}return{n:S.bodies.length,kind:m.kind,top:Math.round(zTop),bot:Math.round(zBot)}});
 ok(r.n===1&&r.kind==='mesh'&&r.top===100&&r.bot===25,'Kegel blau gespiegelt (an Ort und Stelle): Spitze jetzt unten',JSON.stringify(r));
 r=await vol();ok(r[0]>0,'Gespiegelter Körper zeigt nach außen (Volumen positiv)',r.join());
 r=await p.evaluate(()=>{const S=RAUM.state;S.bodies.length=0;RAUM.addPrim('box');const b=S.bodies[0];b.kind='ext';Object.assign(b,{L:100,B:50,H:20,o:[0,0,0],poly:{outer:[[0,0],[100,0],[0,50]],holes:[]}});RAUM.select(b.id);RAUM.setMirCopy(false);RAUM.mirrorSel(0);return S.bodies[0].poly.outer.map(p=>p.join(',')).join(' ')});
 ok(r.includes('100,0')&&r.includes('100,50')&&r.includes('0,0'),'Formteil rot gespiegelt: Dreieck zeigt zur anderen Seite',r);
 await p.click('[data-rm="close"]');await fresh();

 console.log('Drucken ohne Pop-up (v43)');
 await fresh();await p.evaluate(()=>{window.__printed=0;window.print=()=>{window.__printed++}});await C('R','0;0','@200;100');await p.keyboard.press('Escape');
 await p.evaluate(()=>__cad.act('drucken'));await p.click('#prOk');await p.waitForTimeout(200);r=await p.evaluate(()=>({n:window.__printed,svg:!!document.querySelector('#printArea svg'),page:/@page/.test(document.getElementById('printStyle').textContent)}));ok(r.n===1&&r.svg&&r.page,'Zeichnung drucken: ohne Pop-up, Inhalt in der Seite',JSON.stringify(r));
 await p.click('.mbtn[data-a="korpus"]');await p.click('[data-kp="nest"]');await p.click('[data-kpn="print"]');await p.waitForTimeout(200);
 r=await p.evaluate(()=>({n:window.__printed,h:document.querySelector('#printArea h2').textContent,sheets:document.querySelectorAll('#printArea .kpsheet svg').length,css:/#printArea \.kpsheet/.test(document.getElementById('printStyle').textContent)}));ok(r.n===2&&/Zuschnittplan/.test(r.h)&&r.sheets>0&&r.css,'Zuschnittplan drucken: Platten im Druckbereich',JSON.stringify(r));
 await p.keyboard.press('Escape');await p.click('[data-kp="list"]');await p.click('[data-kpl="print"]');await p.waitForTimeout(200);r=await p.evaluate(()=>({n:window.__printed,t:!!document.querySelector('#printArea table')}));ok(r.n===3&&r.t,'Stückliste drucken',JSON.stringify(r));
 await p.keyboard.press('Escape');await p.click('[data-kp="close"]');await fresh();

 console.log('Beschlag-Liste (v44)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const k=KORPUS.state,c=k.cabs[0];Object.assign(c,{b:1200,h:720,d:560,zo:0,front:'f',mw:[400,800],nm:2,fb:[],eb:[{x:200,y:360},{x:600,y:360}],ks:[]});k.topf=true;KORPUS.refresh()});
 r=await p.evaluate(()=>{const h=Object.fromEntries([...KORPUS.parts().hw].map(([n,o])=>[n,o.n]));return h});
 {const g=re=>Object.entries(r).filter(([n])=>re.test(n)).reduce((s,[,v])=>s+v,0);
  ok(g(/^Topfband.*Eck/)===4&&g(/^Topfband.*Mittel/)===2&&g(/^Montageplatte/)===6&&g(/^Bodenträger/)===8&&g(/^Holzdübel/)>0,'Beschläge: 3 Türen = 6 Bänder (4 Eck, 2 an Mittelwand), 6 Platten, 8 Bodenträger, Dübel gezählt',JSON.stringify(r))}
 await p.evaluate(()=>{const c=KORPUS.state.cabs[0];Object.assign(c,{b:600,front:'s',mw:[],nm:0,eb:[]});KORPUS.state.griff='b';KORPUS.refresh()});
 r=await p.evaluate(()=>{const h=[...KORPUS.parts().hw].map(([n,o])=>n+'='+o.n);return h.join('|')});
 ok(/TANDEM 560H, \d+ mm \(Paar\)=\d/.test(r)&&/Bügelgriff/.test(r),'Beschläge: Schubkästen zählen Blum TANDEM-Paare und Griffe',r);
 await p.evaluate(()=>KORPUS.open&&0);r=await p.evaluate(()=>{document.querySelector('[data-kp="list"]')&&document.querySelector('[data-kp="list"]').click();return document.querySelectorAll('#kplH tr').length});
 ok(r>2,'Beschlag-Tabelle in der Stückliste',String(r));
 r=await p.evaluate(()=>[...document.querySelectorAll('#kplM tr')].slice(1).map(t=>t.cells[0].textContent+'/'+t.cells[1].textContent));ok(r.length>=2&&r.some(x=>/19 mm/.test(x)),'Material-Tabelle: Fläche je Dekor und Stärke',r.join(' '));
 r=await p.evaluate(()=>KORPUS.csv(';'));ok(/Beschlag;Stück;Hinweis/.test(r)&&/TANDEM/.test(r),'Beschläge auch in der CSV');
 await p.click('#dKpl [data-close]');await p.click('[data-kp="close"]');await fresh();

 console.log('Hängeschrank über Unterschrank, Bandseiten (v46)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const k=KORPUS.state;k.sockel=true;k.cabs[0].b=600;k.cabs.push(JSON.parse(JSON.stringify(k.cabs[0])));KORPUS.select(1);KORPUS.refresh()});
 await p.click('#kc_over');
 r=await p.evaluate(()=>{const k=KORPUS.state,ps=KORPUS.parts(),hs=k.cabs[2],sl=ps.filter(q=>q.name==='Seite links'&&q.ci===2)[0];return{n:k.cabs.length,ox:hs.ox,zo:hs.zo,d:hs.d,x:sl.o[0],z:sl.o[2],warn:(ps.warn||[]).join(),sock:ps.filter(q=>q.name==='Sockelblende vorn').map(q=>q.W).join()}});
 ok(r.n===3&&r.ox===600&&r.x===600&&r.zo===1400&&r.z===1400&&r.d===320&&!r.warn&&r.sock==='1200','„+ Hängeschrank darüber“: sitzt bei 600 von links, 1400 über Boden, Sockel nur unter den Unterschränken',JSON.stringify(r));
 r=await p.evaluate(()=>{const k=KORPUS.state;k.cabs[2].zo=500;KORPUS.refresh();return(KORPUS.parts().warn||[]).join()});ok(/überschneiden/.test(r),'Warnung, wenn sich Korpusse überschneiden',r);
 r=await p.evaluate(()=>{const k=KORPUS.state;k.cabs[2].zo=1400;KORPUS.select(2);return document.getElementById('kc_lage').value+'/'+document.getElementById('kc_ox').value});ok(r==='frei/600','Lage „frei“ mit Abstand von links im Formular',r);
 await p.selectOption('#kc_lage','reihe');r=await p.evaluate(()=>[KORPUS.state.cabs[2].ox,KORPUS.parts().filter(q=>q.name==='Seite links'&&q.ci===2)[0].o[0]].join());ok(r===',1200','Zurück in die Reihe: steht rechts daneben',r);
 r=await p.evaluate(()=>{const s=JSON.stringify({korpus:KORPUS.state});const c=KORPUS.clean(JSON.parse(s).korpus);return c.cabs.length});ok(r===3,'Speichern/Laden mit Lage');
 await p.evaluate(()=>{const k=KORPUS.state;k.cabs.splice(1);Object.assign(k.cabs[0],{b:1200,front:'f',mw:[400,800],nm:2});k.topf=true;KORPUS.select(0);KORPUS.refresh()});
 await p.selectOption('#kc_fs1','l');
 r=await p.evaluate(()=>{const ps=KORPUS.parts();return KORPUS.state.cabs[0].fs+' '+ps.filter(q=>/^Tür/.test(q.name)).map(q=>q.name.slice(4)).join(',')+' '+[...ps.hw].filter(([n])=>/Topfband/.test(n)).map(([n,o])=>o.n).join('/')});
 ok(/^lll links,links,rechts/.test(r)||/^llr links,links,rechts/.test(r),'Bandseite der mittleren Tür wählbar',r);
 ok((await clashes())===0,'Mittlere Tür mit Band links: keine Bohrungen treffen sich');
 await p.click('[data-kp="close"]');await fresh();

 console.log('Push-to-open (v47)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const k=KORPUS.state;k.topf=true;k.griff='p';k.cabs.push(Object.assign(JSON.parse(JSON.stringify(k.cabs[0])),{front:'s',mw:[],nm:0,eb:[]}));KORPUS.refresh()});
 r=await p.evaluate(()=>{const ps=KORPUS.parts();return{g:ps.filter(q=>/^Griff/.test(q.name)).length,h:[...ps.hw].map(([n,o])=>n+'='+o.n).join('|'),bad:ps.filter(q=>q.isFront).some(q=>q.holes.some(h=>h.d===5))}});
 ok(r.g===0&&!r.bad&&/TIP-ON für Türen.*=2/.test(r.h)&&/ohne Federung=4/.test(r.h)&&/TANDEM 560H TIP-ON/.test(r.h)&&/Synchronisation=3/.test(r.h),'Push-to-open: keine Griffe/Griff-Löcher, TIP-ON je Tür, Bänder ohne Feder, TANDEM TIP-ON + Synchronisation',JSON.stringify(r));
 r=await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(KORPUS.state));return KORPUS.clean(s).griff});ok(r==='p','Push-to-open bleibt beim Speichern/Laden');
 await p.click('[data-kp="close"]');await fresh();

 console.log('Arbeitsplatte und Sockel-Ausklinkung (v48)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const k=KORPUS.state;k.sockel=true;k.cabs[0].b=600;k.cabs.push(JSON.parse(JSON.stringify(k.cabs[0])),Object.assign(JSON.parse(JSON.stringify(k.cabs[0])),{h:2000}));KORPUS.refresh();KORPUS.openAll()});
 await p.check('#kr_ap');await p.evaluate(()=>KORPUS.select(1));await p.selectOption('#kc_aus','s');
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),a=ps.filter(q=>q.name==='Arbeitsplatte');return{n:a.length,W:a[0].W,D:a[0].D||a[0].H,T:a[0].T,z:a[0].o[2],outs:JSON.stringify(a[0].outs),ents:KORPUS.partEnts(a[0],1).filter(e=>e.ct==='inside').length,nest:KORPUS.nest().groups.some(g=>/Arbeitsplatte/.test(g.kind)),warn:(ps.warn||[]).join()}});
 ok(r.n===1&&r.W===1200&&r.T===38&&r.z===100+720+38&&r.D===601&&r.ents===1&&!r.nest&&r.outs==='[{"x":620,"y":60.5,"w":560,"h":480,"name":"Spüle"}]','Arbeitsplatte 1200 × 601 × 38 (20 vor den Fronten) über zwei Unterschränken (nicht über dem Hochschrank), Spülen-Ausschnitt mittig über Korpus 2, nicht im Zuschnittplan',JSON.stringify(r));
 r=await p.evaluate(()=>{const a=KORPUS.parts().find(q=>q.name==='Arbeitsplatte'),o=a.outs[0];return[o.y,a.H-o.y-o.h].map(v=>Math.round(v)).join('/')});ok(r==='61/61','Ausschnitt mittig in der Tiefe',r);
 await p.fill('#kc_saw','200');await p.press('#kc_saw','Enter');
 r=await p.evaluate(()=>{const s=KORPUS.parts().find(q=>q.name==='Sockelblende vorn');return JSON.stringify(s.poly)});ok(r==='[[0,0],[800,0],[800,60],[1000,60],[1000,0],[1800,0],[1800,100],[0,100]]','Ausklinkung 200 × 60 unten in der Sockelblende unter Korpus 2',r);
 r=await p.evaluate(()=>{const c=KORPUS.clean(JSON.parse(JSON.stringify(KORPUS.state)));return[c.ap,c.cabs[1].aus&&c.cabs[1].aus.typ,c.cabs[1].sa&&c.cabs[1].sa.w].join()});ok(r==='true,s,200','Arbeitsplatte, Ausschnitt und Ausklinkung bleiben beim Speichern',r);
 r=await p.evaluate(()=>KORPUS.model3().parts.length>0);ok(r,'3D mit Arbeitsplatte');
 await p.click('[data-kp="close"]');await fresh();

 console.log('Eckschrank mit Blende (v49)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const c=KORPUS.state.cabs[0];c.b=1000;KORPUS.state.topf=true;KORPUS.refresh();KORPUS.openAll()});
 await p.selectOption('#kc_front','bl');
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),b=ps.find(q=>/^Eckblende/.test(q.name)),d=ps.filter(q=>/^Tür/.test(q.name));return{bw:KORPUS.state.cabs[0].bw,b:b&&b.W,d:d.map(q=>q.name+' '+q.W).join(),cups:d[0].holes.filter(h=>h.d===35).map(h=>h.x).join()}});
 ok(r.bw===550&&r.b===545.5&&r.d==='Tür rechts 445.5'&&r.cups==='21.5,21.5','Eckschrank 1000: Blende 545,5 fest, Tür 445,5 mit Band außen rechts',JSON.stringify(r));
 ok((await clashes())===0,'Eckschrank: keine Bohrungen treffen sich');
 await p.fill('#kc_bw','600');await p.press('#kc_bw','Enter');r=await p.evaluate(()=>KORPUS.parts().find(q=>/^Eckblende/.test(q.name)).W);ok(r===595.5,'Blendenbreite änderbar',String(r));
 await p.click('[data-kp="close"]');await fresh();

 console.log('Dachschräge (v50)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const c=KORPUS.state.cabs[0];Object.assign(c,{b:800,h:1200,d:600,mw:[400],nm:1,eb:[{x:200,y:600},{x:200,y:1000}],fb:[]});KORPUS.state.lr='voll';KORPUS.refresh();KORPUS.openAll()});
 await p.fill('#kc_hh','800');await p.press('#kc_hh','Enter');
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),g=n=>ps.find(q=>q.name===n),sl=g('Seite links'),de=g('Deckel (schräg)'),eb=ps.filter(q=>q.name==='Einlegeboden').map(q=>q.H),rw=g('Rückwand'),mw=g('Mittelwand');
  const top=y=>1200-400*y/600;return{hh:KORPUS.state.cabs[0].hh,poly:JSON.stringify(sl.poly),deL:de&&de.H,eb:eb.join(),rw:rw.H,mwp:JSON.stringify(mw.poly),bad:sl.holes.filter(h=>h.y>top(h.x)-5).length,warn:(ps.warn||[]).join(' ')}});
 ok(r.hh===800&&r.poly==='[[0,0],[600,0],[600,800],[0,1200]]'&&Math.abs(r.deL-721.1)<0.1&&r.bad===0&&/nur/.test(r.warn),'Dachschräge 1200 vorn / 800 hinten: Seiten schräg, Deckel 721,1 lang, keine Bohrung über der Schräge, oberer Einlegeboden gekürzt',JSON.stringify(r));
 ok((await clashes())===0,'Dachschräge: keine Bohrungen treffen sich');
 r=await p.evaluate(()=>{const c=KORPUS.clean(JSON.parse(JSON.stringify(KORPUS.state)));return c.cabs[0].hh});ok(r===800,'Schräge bleibt beim Speichern');
 await p.fill('#kc_hh','1200');await p.press('#kc_hh','Enter');r=await p.evaluate(()=>[KORPUS.state.cabs[0].hh,!!KORPUS.parts().find(q=>q.name==='Deckel')].join());ok(r===',true','Höhe hinten = Höhe: wieder gerade',r);
 await p.click('[data-kp="close"]');await fresh();

 console.log('Plankopf und Maßstab (v51)');
 await fresh();await p.evaluate(()=>{__cad.S.ents.push({id:9001,t:'pline',ly:'Kontur',pts:[[0,0],[600,0],[600,400],[0,400]],closed:true});__cad.S.nid=9002});
 await p.evaluate(()=>__cad.act('drucken'));await p.fill('#prK','Küche Muster');await p.fill('#prM','Multiplex 18');await p.selectOption('#prSc','5');
 r=await p.evaluate(()=>document.getElementById('prHint').textContent);ok(/1:5/.test(r),'Druck-Dialog nennt den größten passenden Maßstab',r);
 await p.click('#prOk');await p.waitForTimeout(200);
 r=await p.evaluate(()=>({k:document.querySelector('#printArea .pk').textContent,w:document.querySelector('#printArea svg').getAttribute('style'),kopf:__cad.S.kopf}));
 ok(/Küche Muster/.test(r.k)&&/Multiplex 18/.test(r.k)&&/1:5/.test(r.k)&&/width:\d+(\.\d+)?mm/.test(r.w)&&r.kopf&&r.kopf.k==='Küche Muster','Plankopf mit Kunde, Material, Maßstab 1:5 – Zeichnung in echter Größe (mm)',JSON.stringify(r));
 await p.evaluate(()=>__cad.act('drucken'));await p.selectOption('#prSc','1');await p.click('#prOk');await p.waitForTimeout(200);
 r=await p.evaluate(()=>document.querySelector('#printArea .pk').textContent);ok(/1:5/.test(r)&&!/1:1\b/.test(r),'Zu großer Maßstab 1:1 → passender 1:5',r);
 r=await p.evaluate(()=>{const s=JSON.stringify(__cad.S);return!!s&&JSON.parse(s).kopf.m});ok(r==='Multiplex 18','Plankopf wird mit der Zeichnung gespeichert');
 await fresh();

 console.log('Platten für die Origin (v52)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.click('[data-kp="nest"]');await p.selectOption('#kn_O','o');
 r=await p.evaluate(()=>{const n=KORPUS.nest(),g=n.groups[0],sh=g.sheets[0],es=KORPUS.sheetEnts(n,sh),outs=es.filter(e=>e.ct==='outside'),bb=outs.map(e=>{const xs=e.pts.map(q=>q[0]),ys=e.pts.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]});
  let minGap=1e9;for(let i=0;i<bb.length;i++)for(let j=i+1;j<bb.length;j++){const a=bb[i],b=bb[j],dx=Math.max(b[0]-a[2],a[0]-b[2]),dy=Math.max(b[1]-a[3],a[1]-b[3]);minGap=Math.min(minGap,Math.max(dx,dy))}
  const inside=bb.every(b=>b[0]>=0&&b[1]>=0&&b[2]<=n.plL&&b[3]<=n.plB),holes=es.filter(e=>e.t==='circle'&&e.ct==='pocket').length,btn=document.querySelectorAll('[data-kpnsvg]').length,svg=window.__cad.buildSVG(es);return{n:outs.length,minGap,inside,holes,btn,svg:svg.length>500,origin:n.origin}});
 ok(r.origin&&r.n>=5&&r.inside&&r.minGap>=9.99&&r.holes>10&&r.btn>=1&&r.svg,'Aufteilung für die Origin: alle Teile mit Bohrungen auf der Platte, Abstand ≥ Fräser + 4, SVG je Platte',JSON.stringify(r));
 r=await p.evaluate(()=>{const n=KORPUS.nest(),sh=n.groups[0].sheets[0];const q=sh.parts.find(q=>Math.abs(q.w-q.ref.W)>1e-6);if(!q)return'kein gedrehtes';const es=KORPUS.sheetEnts(n,{parts:[q]}).filter(e=>e.t==='circle');return es.every(e=>e.c[0]>=n.rand+q.x-1e-6&&e.c[0]<=n.rand+q.x+q.w+1e-6)?'ok':'außerhalb'});ok(r==='ok'||r==='kein gedrehtes','Gedrehte Teile: Bohrungen bleiben im Teil',r);
 await p.selectOption('#kn_O','s');r=await p.evaluate(()=>[KORPUS.nest().origin,document.querySelectorAll('[data-kpnsvg]').length].join());ok(r==='false,0','Säge-Aufteilung ohne Origin-Knöpfe',r);
 await p.keyboard.press('Escape');await p.click('[data-kp="close"]');await fresh();

 console.log('Prüfbericht-Fehler (v53)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const c=KORPUS.state.cabs[0];Object.assign(c,{b:800,h:1200,d:600,hh:800,mw:[400],nm:1,eb:[],fb:[]});KORPUS.refresh()});
 r=await p.evaluate(()=>{const ps=KORPUS.parts(),de=ps.find(q=>/^Deckel/.test(q.name)),mw=ps.find(q=>q.name==='Mittelwand'),rw=ps.find(q=>q.name==='Rückwand');
  const W=(p,x,y,z)=>{const n=[p.u[1]*p.v[2]-p.u[2]*p.v[1],p.u[2]*p.v[0]-p.u[0]*p.v[2],p.u[0]*p.v[1]-p.u[1]*p.v[0]];return[0,1,2].map(i=>p.o[i]+p.u[i]*x+p.v[i]*y+n[i]*z)};
  const hy=de.holes.filter(h=>h.d===8).map(h=>W(de,h.x,h.y,de.T)[1]).sort((a,b)=>a-b),my=mw.holes.length?null:null,ty=mw.ticks.filter(q=>q.e==='t').map(q=>W(mw,q.x,q.y,0)[1]).sort((a,b)=>a-b);
  const g=de.grooves[0],gy=[W(de,0,g.y,de.T)[1],W(de,0,g.y+g.h,de.T)[1]].sort((a,b)=>a-b),ry=[rw.o[1]-rw.T,rw.o[1]];
  return{hy:hy.map(v=>Math.round(v)).join(),ty:ty.map(v=>Math.round(v)).join(),gy:gy.map(v=>Math.round(v*10)/10).join(),ry:ry.join()}});
 ok(r.hy===r.ty&&r.gy===r.ry,'Schräger Deckel: Dübel treffen die Mittelwand, Nut trifft die Rückwand (von unten gemessen)',JSON.stringify(r));
 r=await p.evaluate(()=>{const c=KORPUS.state.cabs[0];Object.assign(c,{b:900,h:720,d:560,mw:[450],front:'f',fs:'rl'});delete c.hh;KORPUS.refresh();return 0});ok((await clashes())===0,'Zwei Türen mit Band an derselben Mittelwand: Montageplatten versetzt, nichts trifft sich');
 r=await p.evaluate(()=>{const k=KORPUS.state;k.ap=true;k.sockel=true;k.cabs=[k.cabs[0]];Object.assign(k.cabs[0],{b:600,front:'2',mw:[],nm:0,fs:undefined});delete k.cabs[0].fs;k.cabs.push(JSON.parse(JSON.stringify(k.cabs[0])),JSON.parse(JSON.stringify(k.cabs[0])));KORPUS.select(0);return 0});
 await p.click('#kc_over');r=await p.evaluate(()=>{const ps=KORPUS.parts();return[KORPUS.state.cabs.length,KORPUS.state.cabs[3].ox,ps.filter(q=>q.name==='Arbeitsplatte').map(q=>q.W).join('+'),[...ps.hw].some(([n])=>/Arbeitsplatte/.test(n))].join()});
 ok(r==='4,0,1800,false','Hängeschrank kommt ans Ende der Liste, Arbeitsplatte bleibt 1800 am Stück, nicht bei den Beschlägen',r);
 r=await p.evaluate(()=>{const k=KORPUS.state;k.cabs[3].zo=0;KORPUS.refresh();return KORPUS.parts().find(q=>q.name==='Seite links'&&q.ci===3).o[2]});ok(r===0,'Frei gesetzter stehender Korpus steht auf dem Boden (kein Sockel)',String(r));
 r=await p.evaluate(()=>document.getElementById('kpwarn').hidden?'':document.getElementById('kpwarn').textContent);ok(/überschneiden/.test(r),'Warnungen bleiben im Formular sichtbar',r);
 await p.click('[data-kp="close"]');await fresh();

 console.log('Einsenken im 3D-Modus (v54)');
 await fresh();await p.click('.mbtn[data-a="raum"]');
 r=await p.evaluate(()=>{const st=RAUM.state;st.bodies=[{id:1,name:'Quader',kind:'box',L:600,B:400,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0],mat:''},{id:2,name:'Kreisfläche',kind:'cyl',L:35,B:35,H:0,o:[100,100,19],u:[1,0,0],v:[0,1,0],mat:''}];RAUM.refresh&&RAUM.refresh();
  RAUM._push(2,{i:2,sign:1},-13);const b=st.bodies;return{n:b.length,cuts:b[0].cuts&&b[0].cuts.length,d:b[0].cuts&&b[0].cuts[0].d,kind:b[0].kind}});
 ok(r.n===1&&r.cuts===1&&r.d===13&&r.kind==='box','Kreis auf dem Quader 13 mm hineindrücken = Tasche Ø35 (Quader bleibt änderbar)',JSON.stringify(r));
 r=await p.evaluate(()=>{const st=RAUM.state;st.bodies.push({id:3,name:'Fläche',kind:'plane',L:50,B:19,H:0,o:[0,0,0],u:[1,0,0],v:[0,0,1],mat:''});RAUM._push(3,{i:1,sign:-1},-30);return{n:st.bodies.length,kind:st.bodies[0].kind}});
 ok(r.n===1&&r.kind==='mesh','Rechteck an der Vorderkante hineindrücken = abgezogen (Boolesch)',JSON.stringify(r));
 r=await p.evaluate(()=>{const st=RAUM.state;st.bodies=[{id:1,name:'Quader',kind:'box',L:600,B:400,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0],mat:''},{id:2,name:'Fläche',kind:'plane',L:100,B:100,H:0,o:[700,0,0],u:[1,0,0],v:[0,1,0],mat:''}];RAUM._push(2,{i:2,sign:1},20);return st.bodies.length});
 ok(r===2,'Fläche neben dem Körper hochziehen bleibt ein eigener Körper',String(r));
 await p.click('[data-rm="close"]');await fresh();

 console.log('Fase und Rundung unten (v55)');
 await fresh();await p.click('.mbtn[data-a="raum"]');
 r=await p.evaluate(()=>{const st=RAUM.state;st.bodies=[{id:1,name:'Quader',kind:'box',L:400,B:300,H:40,o:[0,0,0],u:[1,0,0],v:[0,1,0],mat:''}];RAUM.select(1);return 1});
 await p.fill('#rs_rr','5');await p.check('#rs_rf');await p.check('#rs_ru');
 r=await p.evaluate(()=>{const b=RAUM.state.bodies[0],t=RAUM.worldTris(b),zs=[];for(const q of t)for(const v of q)zs.push(Math.round(v[2]*100)/100);const xs=t.flat().filter(v=>Math.abs(v[2])<1e-6).map(v=>v[0]);return{rnd:JSON.stringify(b.rnd),zs:[...new Set(zs)].sort((a,b)=>a-b).join(),minx0:Math.min(...xs)}});
 ok((({r,e,u,f})=>r===5&&e==='fblr'&&u===1&&f===1)(JSON.parse(r.rnd))&&r.zs==='0,5,35,40'&&r.minx0===5,'Fase 5 mm oben und unten rundum',JSON.stringify(r));
 r=await p.evaluate(()=>{const c=RAUM.clean(JSON.parse(JSON.stringify(RAUM.state)));return JSON.stringify(c.bodies[0].rnd)});ok(r==='{"r":5,"e":"fblr","u":1,"f":1}','Fase bleibt beim Speichern',r);
 await p.uncheck('#rs_rf');r=await p.evaluate(()=>{const t=RAUM.worldTris(RAUM.state.bodies[0]);return new Set(t.flat().map(v=>Math.round(v[2]*100))).size});ok(r>10,'Rundung oben und unten',String(r));
 await p.click('[data-rm="close"]');await fresh();

 console.log('Explosionsansicht (v56)');
 await fresh();await p.click('.mbtn[data-a="korpus"]');
 r=await p.evaluate(()=>JSON.stringify(KORPUS.model3().parts.map(q=>q.o)));await p.check('#kpexp');
 r=[r,await p.evaluate(()=>JSON.stringify(KORPUS.model3().parts.map(q=>q.o)))];ok(r[0]!==r[1]&&(await p.evaluate(()=>KORPUS.parts().length===KORPUS.model3().parts.length)),'„Auseinander“ zieht die Teile in 3D auseinander');
 await p.uncheck('#kpexp');await p.click('[data-kp="close"]');await fresh();

 console.log('3D-Teil in die Zeichnung (v58)');
 await fresh();await p.click('.mbtn[data-a="raum"]');
 await p.evaluate(()=>{const st=RAUM.state;st.bodies=[{id:1,name:'Brett',kind:'box',L:400,B:300,H:18,o:[0,0,0],u:[1,0,0],v:[0,1,0],mat:'',cuts:[{d:8,g:0,polys:[{outer:[[50,50],[150,50],[150,150],[50,150]],holes:[]}]},{d:18,g:0,polys:[{outer:[[200,50],[250,50],[250,100],[200,100]],holes:[]}]}]}];RAUM.select(1)});
 const m0=await p.evaluate(()=>__cad.S.ents.length);await p.click('#rs_2d');
 r=await p.evaluate(m0=>__cad.S.ents.slice(m0).map(e=>e.t+':'+(e.ct||'')+':'+(e.cd||'')).join(' '),m0);
 ok(r==='pline:outside:18.5 pline:pocket:8 pline:inside:18.5 text:guide:','Brett mit Tasche 8 und Durchbruch in die Zeichnung: Außenkontur 18,5, Tasche 8, Durchbruch innen',r);
 await p.click('[data-rm="close"]');await fresh();

 console.log('Achs-Knöpfe im 3D-Modus (v59)');
 await fresh();await p.click('.mbtn[data-a="raum"]');await p.evaluate(()=>RAUM.setTool('rot'));
 r=await p.evaluate(()=>!document.getElementById('rmax').hidden);ok(r,'Beim Drehen erscheinen die Knöpfe X/Y/Z');
 await p.click('#rmax [data-ax="0"]');r=await p.evaluate(()=>document.getElementById('rmstat').textContent+'|'+document.querySelector('#rmax .on').dataset.ax);ok(/X|rot/i.test(r)&&/\|0$/.test(r),'Achse X per Knopf gewählt',r);
 await p.evaluate(()=>RAUM.setTool('sel'));r=await p.evaluate(()=>document.getElementById('rmax').hidden);ok(r,'Beim Auswählen keine Achs-Knöpfe');
 await p.click('[data-rm="close"]');await fresh();

 console.log('Prüfbericht-Fehler (v61)');
 r=await p.evaluate(async()=>{/* ZIP mit drei Einträgen, die alle auf dieselben Daten zeigen und Größe 0 angeben */const te=new TextEncoder(),data=te.encode('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>'),parts=[],cd=[];
  const loc=new Uint8Array(30+5+data.length),dv=new DataView(loc.buffer);dv.setUint32(0,0x04034b50,true);dv.setUint16(26,5,true);loc.set(te.encode('a.svg'),30);loc.set(data,35);
  for(let i=0;i<3;i++){const n=te.encode('f'+i+'.svg'),c=new Uint8Array(46+n.length),d=new DataView(c.buffer);d.setUint32(0,0x02014b50,true);d.setUint32(20,data.length,true);d.setUint32(24,0,true);d.setUint16(28,n.length,true);d.setUint32(42,0,true);c.set(n,46);cd.push(c)}
  const cdl=cd.reduce((s,c)=>s+c.length,0),e=new Uint8Array(22),ed=new DataView(e.buffer);ed.setUint32(0,0x06054b50,true);ed.setUint16(10,3,true);ed.setUint32(12,cdl,true);ed.setUint32(16,loc.length,true);
  const all=new Uint8Array(loc.length+cdl+22);let o=0;for(const q of[loc,...cd,e]){all.set(q,o);o+=q.length}const out=await __cad.unzip(all.buffer);return out.length});
 ok(r===1,'ZIP: mehrere Einträge auf dieselben Daten werden nur einmal gelesen',String(r));
 await fresh();await p.click('.mbtn[data-a="raum"]');
 r=await p.evaluate(()=>{const st=RAUM.state;st.bodies=[{id:1,name:'Brett',kind:'box',L:600,B:400,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0],mat:''},{id:2,name:'Kreisfläche',kind:'cyl',L:35,B:35,H:0,o:[100,100,19],u:[1,0,0],v:[0,1,0],mat:''}];RAUM._push(2,{i:2,sign:1},-25);const b=st.bodies;return{n:b.length,d:b[0].cuts&&b[0].cuts[0].d}});
 ok(r.n===1&&r.d===19,'Zu tief hineingedrückt (−25 bei 19 mm) = Loch durch',JSON.stringify(r));
 r=await p.evaluate(()=>{const st=RAUM.state;st.bodies=[{id:1,name:'Brett',kind:'box',L:600,B:400,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0],mat:''},{id:3,name:'Fläche',kind:'plane',L:50,B:19,H:0,o:[0,0,0],u:[1,0,0],v:[0,0,1],mat:''}];RAUM.refresh&&RAUM.refresh();RAUM._push(3,{i:1,sign:-1},-30);return st.bodies.map(b=>b.kind).join()});
 await p.keyboard.press('Control+z');const r2=await p.evaluate(()=>RAUM.state.bodies.map(b=>b.kind).join());
 ok(r==='mesh'&&r2==='box,plane','Einsenken an der Seite: ein Strg+Z holt Brett und Fläche zurück',r+' / '+r2);
 r=await p.evaluate(()=>{const st=RAUM.state;st.bodies=[{id:1,name:'Brett',kind:'box',L:600,B:400,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0],mat:'',cuts:[{d:5,g:0,polys:[{outer:[[10,10],[50,10],[50,50],[10,50]],holes:[]}]}]}];RAUM.select(1);return 1});
 await p.check('#rs_rf');r=await p.evaluate(()=>JSON.stringify(RAUM.state.bodies[0].rnd||null));ok(r==='null','Fase bei einem gefrästen Körper wird abgelehnt',r);
 await p.click('[data-rm="close"]');await fresh();
 await p.click('.mbtn[data-a="korpus"]');await p.evaluate(()=>{const k=KORPUS.state;k.sockel=true;k.cabs[0].b=600;k.cabs[0].sa={w:600,h:50};k.cabs.push(Object.assign(JSON.parse(JSON.stringify(k.cabs[0])),{sa:{w:600,h:50}}));KORPUS.refresh()});
 r=await p.evaluate(()=>JSON.stringify(KORPUS.parts().find(q=>q.name==='Sockelblende vorn').poly));ok(r==='[[0,0],[20,0],[20,50],[1180,50],[1180,0],[1200,0],[1200,100],[0,100]]','Ausklinkungen über die ganze Breite: eine Ausklinkung, außen bleibt ein Steg',r);
 await p.evaluate(()=>{const k=KORPUS.state;k.cabs=[k.cabs[0]];delete k.cabs[0].sa;KORPUS.refresh();KORPUS.openAll()});await p.selectOption('#kc_typ',String(5));await p.click('#kc_add');
 r=await p.evaluate(()=>KORPUS.state.cabs.map(c=>c.front+':'+c.b).join());ok(r==='bl:1000,2:600','„+ Korpus“ neben dem Eckschrank: normaler Korpus mit 2 Türen',r);
 await p.evaluate(()=>KORPUS.select(0));await p.selectOption('#kc_typ','0');r=await p.evaluate(()=>KORPUS.state.cabs[0].front+':'+KORPUS.state.cabs[0].b);ok(r==='2:600','Eckschrank → Unterschrank: Blende und Eckbreite weg',r);
 await p.evaluate(()=>KORPUS.openAll());await p.fill('#kc_hh','600');await p.press('#kc_hh','Enter');await p.fill('#kc_hh','');await p.press('#kc_hh','Enter');r=await p.evaluate(()=>KORPUS.state.cabs[0].hh);ok(r===undefined,'Feld „Höhe hinten“ leeren = keine Schräge',String(r));
 await p.click('[data-kp="close"]');await fresh();
 r=await p.evaluate(()=>{__cad.kp.addEnts([{t:'line',a:[0,0],b:[100,0]}]);__cad.run('PR');return document.getElementById('dPrint').classList.contains('open')});ok(r,'PR öffnet den Druckdialog');
 await p.click('#dPrint [data-close]');await fresh();

 console.log('Sicherheit');
 r=await p.evaluate(async()=>{await document.fonts.ready;return{sans:document.fonts.check('500 14px "IBM Plex Sans"'),mono:document.fonts.check('14px "IBM Plex Mono"'),csp:!!document.querySelector('meta[http-equiv="Content-Security-Policy"]'),ext:[...document.querySelectorAll('link[href^="http"],script[src^="http"]')].length}});
 ok(r.sans&&r.mono&&r.csp&&r.ext===0,'Schrift aus dem Projekt geladen, nichts von fremden Servern, Sicherheitsregel gesetzt',JSON.stringify(r));
 await p.evaluate(()=>{window.__hack=0});
 const evil={app:'OriginCAD',v:3,ents:[{id:1,t:'circle',ly:'0',c:[0,0],r:10,ct:'constructor'},{id:2,t:'circle',ly:'0',c:[5,5],r:1e300},{id:3,t:'line',ly:'<img src=x onerror="window.__hack=1">',a:[0,0],b:[10,0]}],
  layers:[{n:'0',c:'#000"><img src=x onerror="window.__hack=2">',v:true}],cur:'0',nid:4,
  korpus:{t:19,cabs:[{b:600,h:720,d:560,front:'s',sn:'<img src=x onerror="window.__hack=3">',mw:[],fb:[],eb:[],ks:[]}],matK:'<img src=x onerror="window.__hack=4">',na:'<img src=x onerror="window.__hack=5">'},
  raum:{bodies:[{id:'"><img src=x onerror="window.__hack=6">',name:'<b>x</b>',kind:'box',L:100,B:100,H:19,o:[0,0,0],u:[1,0,0],v:[0,1,0]},{id:7,kind:'sph',L:1e300,B:1,H:1,o:[0,0,0],u:[1,0,0],v:[0,1,0]}],nid:8}};
 await p.setInputFiles('#file',{name:'Boese.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(evil))});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Boese.json'));
 await p.click('.mbtn[data-a="korpus"]');await p.waitForTimeout(150);await p.click('[data-kp="close"]');await p.click('.mbtn[data-a="raum"]');await p.waitForTimeout(150);await p.click('[data-rm="close"]');await p.waitForTimeout(200);
 r=await p.evaluate(()=>({hack:window.__hack,ents:__cad.S.ents.map(e=>e.t+(e.ct||'')).join(),col:__cad.S.layers[0].c,sn:__cad.S.korpus.cabs[0].sn,matK:__cad.S.korpus.matK,bodies:__cad.S.raum.bodies.map(b=>b.id+':'+b.kind).join()}));
 ok(r.hack===0&&r.ents==='circle,line'&&r.col==='#c9ced6'&&r.sn===3&&r.matK===''&&r.bodies==='1:box','Präparierte Zeichnung: kein fremder Code, unsinnige Werte und riesige Radien verworfen',JSON.stringify(r));
 const big=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0 C 1e300 0 1e300 1e300 0 1e300 Z"/><ellipse cx="0" cy="0" rx="1e12" ry="5"/><rect x="0" y="0" width="50" height="20"/></svg>');
 const t0=Date.now();await p.setInputFiles('#file',{name:'Riesig.svg',mimeType:'image/svg+xml',buffer:big});await p.waitForFunction(()=>document.getElementById('fname').textContent.startsWith('Riesig.svg'),null,{timeout:15000});
 ok(Date.now()-t0<5000&&(await p.evaluate(()=>__cad.S.ents.length))>=1,'SVG mit riesigen Zahlen: kein Absturz, kein Hängen ('+(Date.now()-t0)+' ms)');
 await fresh();

 console.log('Darstellung');
 for(const[n,vp]of[['tablet',{width:1024,height:768}],['handy',{width:390,height:844}]]){const q=await open(vp);await q.evaluate(()=>__cad.act('cam'));
  const o=await q.evaluate(()=>({sw:document.documentElement.scrollWidth,w:innerWidth,cv:document.getElementById('cv').clientHeight}));ok(o.sw<=o.w&&o.cv>150,`${n}: nichts läuft seitlich über, Zeichenfläche sichtbar`,JSON.stringify(o));
  if(SHOTS)await q.screenshot({path:path.join(SHOTS,'06-'+n+'.png')});await q.close()}
 ok(errs.length===0,'keine Skriptfehler',errs.join(' | '));
 await b.close();srv.close();console.log(fails?`\n${fails} FEHLER`:'\nAlles in Ordnung.');process.exit(fails?1:0)})();
