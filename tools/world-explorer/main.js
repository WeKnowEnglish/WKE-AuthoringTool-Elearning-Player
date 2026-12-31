import {geoOrthographic,geoPath,geoGraticule10,geoContains,geoDistance} from 'd3-geo';
import {openVietnam,vietnamQAState} from './vietnam.js';
import {openCountry} from './country-guide.js';
import {flagHTML} from './culture.js';
import world from './countries.json';
import rawProfiles from './profiles.json';
const features=world.features;
const profiles=new Map(rawProfiles.map(([id,name,region,capital,pop,heritage1,heritage2,code])=>[id,{id,name,region,capital,pop,heritage:[heritage1,heritage2],code}]));
const names=new Map(features.map(f=>[f.id,f.properties.name]));
const findFeature=id=>features.find(f=>f.id===id);
const clean=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const conts=[
 {id:'North America',point:[-102,45],text:'From Arctic regions to tropical coastlines. Compare Canada, the United States and Mexico.'},
 {id:'South America',point:[-60,-15],text:'Explore the Andes, Amazon basin and Pacific and Atlantic coasts.'},
 {id:'Europe',point:[15,52],text:'Explore countries, islands, rivers and mountains across Europe.'},
 {id:'Africa',point:[19,2],text:'Explore deserts, forests, mountains, lakes and coasts. Egypt’s Sinai Peninsula lies in Asia.'},
 {id:'Asia',point:[94,43],text:'Explore the world’s large landmass and its many island countries.'},
 {id:'Oceania',point:[146,-25],text:'Explore Australia, New Zealand and the many islands and island groups of the Pacific.'},
 {id:'Antarctica',point:[0,-82],text:'A continent near the South Pole, not a country. It has no permanent resident population; research stations host temporary visitors.'}
];
const oceans=[
 {id:'Pacific Ocean',point:[-151,4],alt:[163,1],text:'The Pacific lies between Asia and Oceania on one side and the Americas on the other.'},
 {id:'Atlantic Ocean',point:[-35,9],text:'The Atlantic separates the Americas from Europe and Africa.'},
 {id:'Indian Ocean',point:[79,-21],text:'The Indian lies mainly between Africa, Asia and Australia.'},
 {id:'Arctic Ocean',point:[-10,83],text:'The Arctic surrounds the North Pole, bordered by North America, Europe and Asia.'},
 {id:'Southern Ocean',point:[-10,-65],alt:[150,-65],text:'The Southern surrounds Antarctica; NOAA describes it as the fifth ocean.'}
];
const regionColors={'North America':'#88b4a8','South America':'#a5c197','Europe':'#cbb79b','Africa':'#dfbe8d','Asia':'#b7b6ce','Oceania':'#a5c4a7','Antarctica':'#f9fbfc','Seven seas (open ocean)':'#d9e1dc'};
const byId=id=>profiles.get(id);
const titleFor=f=>profiles.get(f.id)?.name||f.properties.name;
const labelPoint=f=>f.id==='NZL'?[171.9,-43.3]:f.properties.label;
const globe=document.getElementById('world'),ctx=globe.getContext('2d'),stage=document.getElementById('stage'),profile=document.getElementById('profile'),list=document.getElementById('list'),search=document.getElementById('search'),tooltip=document.getElementById('tooltip'),legend=document.getElementById('legend');
const directoryToggle=document.getElementById('directory-toggle'), directoryCount=document.getElementById('directory-count'),directoryNote=document.getElementById('directory-note'),coordinates=document.getElementById('coordinates'),magnification=document.getElementById('magnification');
const zoomIn=document.getElementById('zoom-in'),zoomOut=document.getElementById('zoom-out');
const directory=document.getElementById('directory'), directoryBody=document.getElementById('directory-body'), showDirectory=document.getElementById('show-directory');
function setDirectory(open){directoryBody.hidden=!open;showDirectory.setAttribute('aria-expanded',String(open));search.setAttribute('aria-expanded',String(open));}
const announce=t=>document.getElementById('announce').textContent=t;
const sphere={type:'Sphere'},graticule=geoGraticule10();
let width=1,height=1,pixelRatio=1,baseRadius=1,radius=1,cx=0,cy=0,view=[24,12],zoom=1,mode='countries',selected=null,hovered=null,listAll=false,frame=0,hitLabels=[],drag=null;
const projection=geoOrthographic().clipAngle(90).precision(.43);
const path=geoPath(projection,ctx);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),normalize=x=>((x+180)%360+360)%360-180;
let drawCount=0;
const setView=(lon,lat)=>{view=[normalize(lon),clamp(lat,-88,88)];requestDraw()};
function currentLabel(point){return geoDistance(view,point)<Math.PI*.48}
function requestDraw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
function resize(){
 const r=stage.getBoundingClientRect();if(r.width<1||r.height<1)return;width=r.width;height=r.height;
 pixelRatio=Math.min(2,window.devicePixelRatio||1);
 globe.width=Math.round(width*pixelRatio);globe.height=Math.round(height*pixelRatio);
 const mobile=width<=800;cx=width*.5;cy=height*(mobile?.565:.49);baseRadius=mobile?Math.min(width*.443,height*.36):Math.min(width*.39,height*.445);requestDraw();
}
function fillFeature(f,fill,stroke='#86a39e',strokeWidth=.5){ctx.beginPath();path(f);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=strokeWidth;ctx.strokeStyle=stroke;ctx.stroke()}}
function addLabel(text,point,kind,id,priority=false,pointDot=false){
 if(!currentLabel(point))return;
 const [sx,sy]=projection(point);
 if(sx<20||sy<11||sx>width-20||sy>height-12)return;
 const short=text==='United States'?'USA':text;
 const fontSize=kind==='country'?(priority?13:11):width<430?10:13;
 ctx.font=(kind==='country'?'700 ':'800 ')+fontSize+'px Nunito, Arial, sans-serif';
 let x=sx, y=sy-(pointDot?9:0);const tw=ctx.measureText(short).width,w=tw+10,h=fontSize+7;
 x=clamp(x, w/2+7, width-w/2-7);y=clamp(y,h/2+5,height-h/2-5);
 const box={x:x-w/2,y:y-h/2,w,h,kind,id};
 const collision=hitLabels.some(b=>!b.dot&&b.x<box.x+box.w+2&&b.x+b.w+2>box.x&&b.y<box.y+box.h+2&&b.y+b.h+2>box.y);
 if(pointDot){
   ctx.beginPath();ctx.arc(sx,sy,priority?4:2.6,0,2*Math.PI);ctx.fillStyle=priority?'#b3752c':'#34655e';ctx.fill();ctx.strokeStyle='#fffdfa';ctx.lineWidth=1;ctx.stroke();
   hitLabels.push({x:sx-7,y:sy-7,w:14,h:14,kind,id,dot:true});
 }
 if(collision&&!priority)return;
 ctx.fillStyle=kind==='ocean'?'rgba(231,244,247,.93)':kind==='continent'?'rgba(251,250,243,.93)':priority?'#fff5df':'rgba(247,250,246,.94)';
 ctx.beginPath();ctx.roundRect(box.x,box.y,box.w,box.h,4);ctx.fill();
 ctx.strokeStyle=priority?'#c59147':kind==='ocean'?'#8db6c0':'rgba(98,132,118,.30)';ctx.lineWidth=.7;ctx.stroke();
 ctx.fillStyle=kind==='ocean'?'#2b6380':'#234a50';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(short,x,y+.4);hitLabels.push(box);
}
function draw(){
 drawCount++; if(!ctx)return;
 ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);ctx.clearRect(0,0,width,height);
 radius=baseRadius*zoom;projection.translate([cx,cy]).scale(radius).rotate([-view[0],-view[1],0]);
 // Globe itself is a true spherical projection, with orthographic horizon clipping.
 // A thin atmospheric rim and a soft shadow add depth without changing the map.
 ctx.save();ctx.beginPath();path(sphere);ctx.shadowColor='rgba(31,80,100,.23)';ctx.shadowBlur=32;ctx.shadowOffsetY=14;ctx.fillStyle='#8cb4c3';ctx.fill();ctx.restore();
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,radius+2,0,Math.PI*2);ctx.lineWidth=4;ctx.strokeStyle='rgba(205,229,232,.64)';ctx.stroke();ctx.restore();
 const gradient=ctx.createRadialGradient(cx-radius*.28,cy-radius*.34,radius*.08,cx+radius*.1,cy+radius*.1,radius*1.16);
 gradient.addColorStop(0,'#c3e0e3');gradient.addColorStop(.57,'#8cbbc9');gradient.addColorStop(1,'#6798b0');
 fillFeature(sphere,gradient,null);
 ctx.beginPath();path(graticule);ctx.strokeStyle='rgba(235,251,250,.38)';ctx.lineWidth=.62;ctx.stroke();
 for(const f of features){
   let fill=f.properties.region==='Antarctica'?'#f9fbfc':mode==='continents'?(regionColors[f.properties.region]||'#d3dfcd'):mode==='countries'&&profiles.has(f.id)?'#87ada0':'#d6e0cf';
   if(mode==='continents'&&selected?.kind==='continent'&&f.properties.region===selected.id)fill='#e7bc78';
   if(selected?.kind==='country'&&selected.id===f.id&&mode==='countries')fill='#ebbe79';
   if(hovered?.id===f.id&&selected?.id!==f.id&&mode==='countries')fill=profiles.has(f.id)?'#91c2b2':'#e4e9d9';
   fillFeature(f,fill,mode==='oceans'?'#a8c0ae':'#8ca9a0',mode==='continents'?.28:.53);
 }
 if(mode==='countries'&&selected?.kind==='country'){
   const f=findFeature(selected.id);if(f)fillFeature(f,'#ebbe79','#865a2e',1.55);
 }
 ctx.save();ctx.beginPath();path(sphere);ctx.clip();const shade=ctx.createRadialGradient(cx-radius*.25,cy-radius*.31,radius*.13,cx,cy,radius);shade.addColorStop(0,'rgba(255,255,250,.09)');shade.addColorStop(.65,'rgba(255,255,250,0)');shade.addColorStop(1,'rgba(40,78,97,.19)');ctx.fillStyle=shade;ctx.fillRect(cx-radius,cy-radius,radius*2,radius*2);ctx.restore();
 ctx.beginPath();path(sphere);ctx.lineWidth=1.25;ctx.strokeStyle='#81aebc';ctx.stroke();
 hitLabels=[];
 if(mode==='countries'){
   let active=selected?.kind==='country'&&findFeature(selected.id);
   if(active)addLabel(titleFor(active),labelPoint(active),'country',active.id,true,true);
   for(const p of profiles.values()){const f=findFeature(p.id);if(f&&(!active||active.id!==p.id))addLabel(p.name,labelPoint(f),'country',p.id,false,true)}
   if(zoom<=1.4)addLabel('Antarctica',[0,-82],'continent','Antarctica');
 }else if(mode==='continents'){
   const sorted=[...conts].sort((a,b)=>(b.id===selected?.id)-(a.id===selected?.id));
   for(const c of sorted)addLabel(c.id,c.point,'continent',c.id,c.id===selected?.id);
 }else{
   const sorted=[...oceans].sort((a,b)=>(b.id===selected?.id)-(a.id===selected?.id));
   for(const o of sorted){let pt=o.alt&&geoDistance(view,o.alt)<geoDistance(view,o.point)?o.alt:o.point;addLabel(o.id,pt,'ocean',o.id,o.id===selected?.id)}
 }
 const lon=view[0],lat=view[1];coordinates.textContent=Math.round(Math.abs(lon))+'° '+(lon<0?'W':'E')+' · '+Math.round(Math.abs(lat))+'° '+(lat<0?'S':'N');magnification.textContent=zoom.toFixed(zoom===1?0:1)+'×';
 zoomIn.disabled=zoom>=2.6;zoomOut.disabled=zoom<=.75;
}
function setZoom(val){zoom=clamp(val,.75,2.6);requestDraw()}
function setMode(next,{keepSelection=false}={}){
 if(!['countries','continents','oceans'].includes(next))return;
 if(mode!==next&&!keepSelection){selected=null;hovered=null}
 mode=next;listAll=false;search.value='';
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 if(mode==='countries'){
   legend.innerHTML='<span class="legend-item"><span class="swatch ready"></span> Explore now</span><span class="legend-item"><span class="swatch mapped"></span> More coming</span><span class="legend-item"><span class="swatch selected"></span> Selected</span><span class="hint">Drag to spin · tap to select</span>';
 }else if(mode==='continents'){legend.innerHTML='<span class="legend-item"><span class="swatch ready"></span> Continental regions</span><span class="legend-item"><span class="swatch selected"></span> Selected region</span><span class="hint">Tap a region</span>'}
 else{legend.innerHTML='<span class="legend-item"><span class="swatch" style="background:#90c0ce"></span> Connected global ocean</span><span class="hint">Tap an ocean name</span>'}
 renderProfile();renderList();requestDraw();
}
function profileHTML(){
 if(!selected){const desc=mode==='continents'?'Tap a region to discover places.':mode==='oceans'?'Tap one of the five named oceans.':'20 countries • 7 continental regions • 5 oceans';return '<span class="eyebrow">Explore the atlas</span><h2>Where to next?</h2><p>'+desc+'</p>';}
 if(selected.kind==='continent'){
  const c=conts.find(x=>x.id===selected.id);if(!c)return '';
  const ps=[...profiles.values()].filter(p=>p.region===c.id||(c.id==='Africa'&&p.id==='EGY'));
  return '<span class="eyebrow">Continent &amp; region</span><h2>'+clean(c.id)+'</h2><p>'+clean(c.text)+'</p>'+(ps.length?'<button class="primary" data-region-directory>Explore '+ps.length+' countries</button>':'');
 }
 if(selected.kind==='ocean'){
  const o=oceans.find(x=>x.id===selected.id);if(!o)return '';
  return '<span class="eyebrow">Ocean region</span><h2>'+clean(o.id)+'</h2><p>'+clean(o.text)+'</p><div class="source-links"><a href="https://oceanservice.noaa.gov/facts/howmanyoceans.html" target="_blank" rel="noopener noreferrer">NOAA: Five oceans</a></div>';
 }
 const f=findFeature(selected.id),p=profiles.get(selected.id);if(!f)return '';
 if(!p)return '<span class="eyebrow">Atlas entry · profile coming</span><h2>'+clean(titleFor(f))+'</h2><span class="region">'+clean(f.properties.region)+'</span><p>This place is on the map. Its learning profile is still in development.</p>';
 const flag=flagHTML(p.code,p.name,'profile');
 const extra=p.id==='ZAF'?'<div class="note">Administrative · legislative · judicial <a href="https://www.gov.za/about-sa/south-africa-glance" target="_blank" rel="noopener noreferrer">source</a></div>':p.id==='EGY'?'<div class="note">Sinai Peninsula lies in Asia.</div>':'';
 return '<div class="profile-head"><span class="eyebrow">Country profile</span><span class="profile-status">'+'8 chapters'+'</span></div><div class="title-row"><h2>'+clean(p.name)+'</h2>'+flag+'</div><span class="region">'+clean(p.region)+'</span><div class="stat-grid"><div><span class="fact-label">'+(p.id==='ZAF'?'Capitals':'Capital')+'</span><span class="fact-value '+(p.id==='ZAF'?'long':'')+'">'+clean(p.capital)+'</span></div><div><span class="fact-label">People · 2025 est.</span><span class="fact-value">'+clean(p.pop)+' million</span></div></div>'+extra+ '<button class="primary" id="explore-country">Explore '+clean(p.name)+' <span aria-hidden="true">→</span></button>' +'<div class="source-links"><a href="https://data.un.org/legacy/en/iso/'+p.code+'.html" target="_blank" rel="noopener noreferrer">UNData</a><a href="https://whc.unesco.org/en/statesparties/'+p.code+'" target="_blank" rel="noopener noreferrer">UNESCO</a></div>';
}
function renderProfile(){profile.innerHTML=profileHTML();profile.classList.toggle('empty-card',!selected);profile.querySelector('#explore-country')?.addEventListener('click',()=>{const p=profiles.get(selected.id);if(p.id==='VNM')openVietnam();else openCountry(p.code)});profile.querySelector('[data-region-directory]')?.addEventListener('click',()=>{setDirectory(true);search.focus({preventScroll:true})});}
function makeRow(kind,id,name,subtitle,pending=false){
 const b=document.createElement('button');b.type='button';b.dataset.kind=kind;b.dataset.id=id;b.className=pending?'pending':'';
 b.setAttribute('aria-current',String(selected?.kind===kind&&selected.id===id));
 const n=document.createElement('span');n.className='place-name';const p=profiles.get(id);if(kind==='country'&&p)n.insertAdjacentHTML('beforeend',flagHTML(p.code,p.name,'small'));n.append(document.createTextNode(name));b.append(n);
 const s=document.createElement('small');s.textContent=subtitle;b.append(s);
 b.addEventListener('click',()=>select(kind,id,{center:true,fromList:true}));return b;
}
function fold(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
const aliases={'USA':'USA US United States America','GBR':'UK Great Britain United Kingdom','VNM':'Viet Nam Vietnam','ZAF':'RSA South Africa','KOR':'South Korea Republic of Korea','CHN':'China','CZE':'Czechia Czech Republic'};
function renderList(){
 list.replaceChildren();
 const q=fold(search.value.trim());const matched=s=>fold(s).includes(q);let records=[];
 directoryToggle.hidden=Boolean(q)||mode!=='countries';
 if(q){records=[
 ...features.filter(f=>f.id!=='ATA'&&matched(titleFor(f)+' '+f.properties.name+' '+f.id+' '+(aliases[f.id]||''))).map(f=>({kind:'country',id:f.id,name:titleFor(f),subtitle:profiles.has(f.id)?'Explore now':'Coming soon',pending:!profiles.has(f.id)})),
 ...conts.filter(c=>matched(c.id)).map(c=>({kind:'continent',id:c.id,name:c.id,subtitle:'Region'})),
 ...oceans.filter(o=>matched(o.id)).map(o=>({kind:'ocean',id:o.id,name:o.id,subtitle:'Ocean'}))];
 }else if(mode==='continents'){
   records=conts.map(c=>({kind:'continent',id:c.id,name:c.id,subtitle:'Region'}));
   if(selected?.kind==='continent'){
     const found=[...profiles.values()].filter(p=>p.region===selected.id||(p.id==='EGY'&&selected.id==='Africa'));
     records.push(...found.map(p=>({kind:'country',id:p.id,name:p.name,subtitle:'Explore now'})));
   }
 }else if(mode==='oceans'){records=oceans.map(o=>({kind:'ocean',id:o.id,name:o.id,subtitle:'Ocean'}))}
 else{records=features.filter(f=>f.id!=='ATA'&&(listAll||profiles.has(f.id))).map(f=>({kind:'country',id:f.id,name:titleFor(f),subtitle:profiles.has(f.id)?'Explore now':'Coming soon',pending:!profiles.has(f.id)}))}
 if(mode==='countries'||q)records.sort((a,b)=>a.name.localeCompare(b.name));
 directoryCount.textContent=q?records.length+' match'+(records.length===1?'':'es'):mode==='continents'?'7 regions':mode==='oceans'?'5 named oceans':listAll?records.length+' mapped entries':'20 countries';
 directoryToggle.textContent=listAll?'Pilot countries':'Show all mapped';directoryToggle.setAttribute('aria-pressed',String(listAll));
 directoryNote.textContent=mode==='countries'?'Choose a country or search the atlas.':mode==='continents'?'Select a region to see its pilot countries.':'Select a named ocean region.';
 if(!records.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='No matching places. Try another name.';list.append(empty);}
 for(const record of records)list.append(makeRow(record.kind,record.id,record.name,record.subtitle,record.pending));
}
function select(kind,id,{center=false,fromList=false}={}){
 if(kind==='country'&&id==='ATA'){kind='continent';id='Antarctica'}
 const f=kind==='country'?findFeature(id):null,point=kind==='country'?f&&labelPoint(f):(kind==='continent'?conts:oceans).find(x=>x.id===id)?.point;
 if(!point)return;
 let next=kind==='country'?'countries':kind==='continent'?'continents':'oceans';
 if(mode!==next)setMode(next);
 selected={kind,id};
 if(center){view=[normalize(point[0]),clamp(point[1],-88,88)];zoom=1;}
 if(fromList){search.value='';listAll=kind==='country'&&!profiles.has(id);}
 hoverReset();renderProfile();renderList();requestDraw();
 announce('Selected '+(f?titleFor(f):id)+'. Explorer card updated.');
 // On mobile keep the full globe and card in layout; explicit list still retains keyboard focus.
 if(fromList){setDirectory(false);const action=profile.querySelector('#explore-country');if(action)action.focus({preventScroll:true});else search.blur();}
}
function mapPoint(event){const rect=globe.getBoundingClientRect();return[event.clientX-rect.left,event.clientY-rect.top]}
function getHit(x,y){
 if(Math.hypot(x-cx,y-cy)>radius+.4)return null;
 // Overlay labels are explicit selectable marks, including islands at this low map scale.
 const hit=hitLabels.slice().reverse().find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
 if(hit)return{kind:hit.kind,id:hit.id};
 const ll=projection.invert([x,y]);if(!ll||!Number.isFinite(ll[0]))return null;
 const f=features.find(f=>geoContains(f,ll));
 if(mode==='oceans')return null;
 if(mode==='continents')return f&&conts.some(c=>c.id===f.properties.region)?{kind:'continent',id:f.properties.region}:null;
 if(f?.id==='ATA')return {kind:'continent',id:'Antarctica'};
 return f?{kind:'country',id:f.id}:null;
}
function hoverReset(){hovered=null;tooltip.hidden=true}
globe.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'&&e.button!==0)return;
 const [x,y]=mapPoint(e);
 setDirectory(false);drag={id:e.pointerId,x,y,origin:[...view],zoom,moved:false};globe.setPointerCapture(e.pointerId);globe.classList.add('dragging');hoverReset();
});
globe.addEventListener('pointermove',e=>{
 const [x,y]=mapPoint(e);
 if(drag&&e.pointerId===drag.id){
   const dx=x-drag.x,dy=y-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;
   if(drag.moved){
     const sensitivity=285/Math.max(250,baseRadius*2*drag.zoom);
     view=[normalize(drag.origin[0]-dx*sensitivity),clamp(drag.origin[1]+dy*sensitivity,-88,88)];requestDraw()
   }return;
 }
 if(e.pointerType!=='mouse')return;
 const hit=getHit(x,y);
 const old=hovered?.id;hovered=hit;
 tooltip.hidden=!hit;if(hit){const f=hit.kind==='country'&&findFeature(hit.id);tooltip.textContent=f?titleFor(f):hit.id;}
 if(old!==hit?.id)requestDraw()
});
globe.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const [x,y]=mapPoint(e);const moved=drag.moved;drag=null;
 globe.classList.remove('dragging');if(globe.hasPointerCapture(e.pointerId))globe.releasePointerCapture(e.pointerId);
 if(!moved){const hit=getHit(x,y);if(hit)select(hit.kind,hit.id);}
 requestDraw()
});
globe.addEventListener('pointercancel',()=>{drag=null;globe.classList.remove('dragging');hoverReset();requestDraw()});
globe.addEventListener('pointerleave',()=>{if(!drag){hoverReset();requestDraw()}});
globe.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0014))},{passive:false});
globe.addEventListener('keydown',e=>{
 const step=12/zoom,keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','Home'];if(!keys.includes(e.key))return;e.preventDefault();
 if(e.key==='ArrowLeft')setView(view[0]-step,view[1]);if(e.key==='ArrowRight')setView(view[0]+step,view[1]);if(e.key==='ArrowUp')setView(view[0],view[1]+step);if(e.key==='ArrowDown')setView(view[0],view[1]-step);if('+= '.trim().includes(e.key))setZoom(zoom*1.2);if('-_'.includes(e.key))setZoom(zoom/1.2);if(e.key==='Home')resetView()
});
function resetView(){view=[24,12];zoom=1;selected=null;hoverReset();renderProfile();renderList();requestDraw()}
zoomIn.addEventListener('click',()=>setZoom(zoom*1.2));zoomOut.addEventListener('click',()=>setZoom(zoom/1.2));document.getElementById('reset').addEventListener('click',resetView);
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
search.addEventListener('focus',()=>setDirectory(true));search.addEventListener('input',()=>{setDirectory(true);renderList()});search.addEventListener('keydown',e=>{if(e.key==='Escape'){search.value='';renderList();setDirectory(false);search.blur()}if(e.key==='Enter'){list.querySelector('button')?.click();e.preventDefault()}if(e.key==='ArrowDown'){list.querySelector('button')?.focus();e.preventDefault()}});
 showDirectory.addEventListener('click',()=>setDirectory(directoryBody.hidden));document.addEventListener('pointerdown',e=>{if(!directory.contains(e.target))setDirectory(false)});directory.addEventListener('keydown',e=>{if(e.key==='Escape'){setDirectory(false);showDirectory.focus()}});
directoryToggle.addEventListener('click',()=>{listAll=!listAll;renderList()});
if(typeof ResizeObserver==='function'){new ResizeObserver(resize).observe(stage)}else window.addEventListener('resize',resize);
renderProfile();renderList();resize();document.fonts?.ready.then(requestDraw);window.addEventListener('world-explorer-return',()=>{resize();requestDraw();profile.querySelector('#explore-country')?.focus({preventScroll:true})});
 const about=document.getElementById('about-dialog');document.getElementById('map-about').addEventListener('click',()=>about.showModal());document.getElementById('close-about').addEventListener('click',()=>about.close());
// QA smoke inspection is read-only and does not add network or production dependencies.
if(window.parent!==window)document.body.classList.add("embedded");
const requestedCountry=new URLSearchParams(location.search).get('country');if(requestedCountry&&profiles.has(requestedCountry)){select('country',requestedCountry,{center:true});const p=profiles.get(requestedCountry);if(p.id==='VNM')openVietnam();else openCountry(p.code)}
window.__worldExplorer={state:()=>({features:features.length,pilots:profiles.size,view:[...view],zoom,mode,selected:selected&&{...selected},drawCount,hitLabels:hitLabels.map(x=>({...x})),width,height}),project:(lon,lat)=>projection([lon,lat]),pointFor:id=>{const f=findFeature(id);return f?labelPoint(f):null},vietnam:vietnamQAState,hasMapPoint:(id,lon,lat)=>{const f=findFeature(id);return Boolean(f&&geoContains(f,[lon,lat]))}};
