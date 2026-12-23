'use strict';
(()=>{
const $=id=>document.getElementById(id);
const keys=['basin','works','docks','ridge'],buttons=[...document.querySelectorAll('.maps button')];
const modes=[['Standard','Migration'],['Standard','Infestation'],['Standard','Storm Surge','Shipbreaker'],['Daylight']];
const legend={
 lift:['Lifts','#5ce9c7','M5 19h14V8M7 10l5-6 5 6M12 5v11'],
 hatch:['Hatch','#ffbc58','M5 4v16M19 4v16M5 12h14'],
 puzzle:['Puzzles','#c3a1ff','M12 3 3 12l9 9 9-9zM12 8v5m0 3v.1'],
 locked:['Key rooms','#f4d675','M5 10h14v10H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v2'],
 loot:['Loot','#89ccff','M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10'],
 monster:['Monsters','#ff826e','M3 5l4 3 5-4 5 4 4-3-1 10-8 6-8-6zM7 11l3 2m7-2-3 2'],
 winch:['Winch','#ffb988','M4 5l3 15 5-8 5 8 3-15']
};
const view=$('view'),canvas=view.querySelector('canvas'),ctx=canvas.getContext('2d'),pins=$('pins');
const selectors=['op','floor','district','loot','monster','query'];
const images={},datasets={},limit=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
let data,slug,seq=0,mapID=0,enabled=new Set(),visible=[],points=[],target=null,zoom=1,cx=0,cz=0,W,H,scale,req=0;
const params=new URLSearchParams(location.search);
function make(tag,cls,txt){
 const el=document.createElement(tag);if(cls)el.className=cls;if(txt!=null)el.textContent=txt;return el;
}
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+legend[k][2]+'"/></svg>'}
function tint(el,k){el.style.setProperty('--ink-color',legend[k][1])}
function options(id,values,selected=''){
 const s=$(id);s.replaceChildren(...values.map(([n,v])=>new Option(n,v)));
 s.value=selected;if(s.selectedIndex<0)s.selectedIndex=0;
}
const district=p=>data.zones[p.zone];
const locationText=p=>[district(p).name,p.room,data.levels[p.f]].filter(Boolean).join(' · ');
const special=p=>p.info==='random';
const name=p=>p.k==='loot'&&p.code?p.label+' · '+p.code:p.label;
const ops=()=>points.filter(p=>p.mask&(1<<Number($('op').value)));
function layers(){
 const list=ops();
 $('layers').replaceChildren();
 for(const k of Object.keys(legend)){
  const count=list.filter(p=>p.k===k).length;
  if(k==='winch'&&!count)continue;
  const btn=make('button');tint(btn,k);btn.dataset.kind=k;
  btn.innerHTML=icon(k)+legend[k][0]+'<small>'+count+'</small>';
  btn.disabled=!count;
  if(!count)btn.title='No '+legend[k][0].toLowerCase()+' on this map';
  btn.onclick=()=>{
   if(enabled.has(k))enabled.delete(k);else enabled.add(k);
   if(k==='loot'||k==='monster')$(k).value='';
   refresh();
  };
  $('layers').append(btn);
 }
 for(const k of ['monster','loot']){
  const set=new Set(list.filter(p=>p.k===k).map(p=>p.label));
  options(k,[[k==='monster'?'All monsters':'All containers',''],...[...set].sort().map(n=>[n,n])],$(k).value);
 }
}
function choose(select){
 if($(select).value){
  enabled=new Set([select]);$(select==='monster'?'loot':'monster').value='';
 }else enabled=new Set(Object.keys(legend));
 refresh(true);
}
function reset(){
 enabled=new Set(Object.keys(legend));
 for(const id of selectors.slice(1))$(id).value='';
 refresh(true);
}
function drawer(show){
 $('sidebar').classList.toggle('open',show);
 $('filter').setAttribute('aria-expanded',show);$('filter').textContent=show?'Done':'Filters';
}
$('filter').onclick=()=>drawer(!$('sidebar').classList.contains('open'));
$('reset').onclick=reset;
$('op').onchange=()=>{layers();reset()};
$('floor').onchange=()=>refresh(true);
$('district').onchange=()=>refresh(true);
$('monster').onchange=()=>choose('monster');
$('loot').onchange=()=>choose('loot');
$('query').oninput=()=>refresh(true);
function refresh(fitView=false){
 closeCard();
 const words=$('query').value.trim().toLowerCase().split(/\s+/),area=$('district').value,f=$('floor').value;
 visible=ops().filter(p=>enabled.has(p.k)&&
  (!area||p.zone===+area)&&(!f||p.f===+f)&&
  (!(p.k==='loot'||p.k==='monster')||!$(p.k).value||$(p.k).value===p.label||
    (special(p)&&['Parts case','Weapon case','Security vault'].includes($('loot').value)))&&
  words.every(w=>p.text.includes(w)));
 for(const btn of $('layers').children)btn.setAttribute('aria-pressed',!btn.disabled&&enabled.has(btn.dataset.kind));
 $('total').textContent=visible.length+' location'+(visible.length===1?'':'s');
 $('help').textContent=visible.length?'Numbers group nearby pins':'No results · Reset filters';
 $('viewall').disabled=!visible.length;
 const list=$('results');list.replaceChildren();list.scrollTop=0;
 if(!visible.length){
  list.append(make('p','','Try another floor, a different raid variant or reset the filters.'));
  if(mapID===2 && $('op').value!=='2'){
   const b=make('button','','Show Shipbreaker raid boss →');
   b.onclick=()=>{$('op').value='2';layers();reset();$('monster').value='Shipbreaker';choose('monster');focus(visible[0])};
   list.append(b);
  }
 }
 let index=0;
 function more(){
  const next=Math.min(index+45,visible.length);
  for(;index<next;index++)list.append(result(visible[index]));
  if(index<visible.length){
   const btn=make('button','more','Show more locations ↓');
   btn.onclick=()=>{btn.remove();more()};list.append(btn);
  }
 }
 more();if(fitView)fit(visible);sync();paint();
}
function result(p){
 const b=make('button');tint(b,p.k);b.innerHTML=icon(p.k);
 const text=make('span','',name(p));text.append(make('small','',locationText(p)));
 b.append(text);b.onclick=()=>focus(p);return b;
}
const notes={
 lift:'Call the lift and step inside. Send it down or wait 30 seconds. After the raid timer expires, each lift has one final trip.',
 hatch:'Use an escape hatch key for instant extraction. Once opened, the hatch allows four players through within 30 seconds.',
 manual:'Optional trigger. The same scout can use the winch twice within nine seconds to wake Shipbreaker from cover.',
 winch:'Raise the shutter here to reach the salvage cage south of Dry Dock 6.',
 P1:'Carry two power cells to the door, one at a time. Their hiding places change each raid.',
 P2:'Read the sequence at the door first, then activate the three nearby controls in order. Their positions change each raid.',
 P3:'Light all three relays. Each switch flips its own lamp and its neighbors. Look for controls near the vault.',
 monster:'Possible spawn area. Monsters patrol and investigate sounds, so check nearby cover.',
 wall:'Check nearby walls and overhead surfaces for an ambush.',
 giant:'Giant territory. Look for the armored creature near this location. It can move away during the raid.',
 pack:'Roaming pack route. This marker shows the center of the patrol area. The pack moves along the trail.',
 boss:'Shipbreaker operation only. A clear view within 176 m or a direct hit wakes Shipbreaker. Stay behind solid cover to avoid starting the fight. The south winch also works.',
 random:'Possible weapon case, parts case or security vault. Each district rolls four of eight sites per raid. Two get weapon cases, one gets a parts case and one gets a vault.',
 purser:'Inside the purser’s room during Storm Surge. The gate opens after the first surge, five minutes into the raid.',
 shutter:'Inside the salvage cage. Operate the winch south of Dry Dock 6 to raise the shutter.'
};
function info(p){
 if(p.k==='locked')return 'Bring the '+p.label.replace(/ room$/,' key')+' to open this room. Search inside for a weapon case and supplies.';
 if(p.k==='puzzle')return notes[p.code];
 if(p.k==='loot'&&p.code){
  const r=points.find(r=>r.code===p.code&&['locked','puzzle'].includes(r.k));
  return 'Inside '+(r?r.label:p.code)+'. '+(r?.k==='locked'?'Bring its matching key.':'Solve the puzzle at the door first.');
 }
 if(p.label==='Parts case')return 'Look for a hex nut on the case. Find scrap, wire or resin, sometimes with cloth.';
 if(p.label==='Dock resupply')return 'Shipbreaker supply cabinet with 90 medium, 45 heavy and one explosive round.';
 return notes[p.info]||notes[p.k]||(p.label==='Weapon case'?'Contains a weapon. Model and tier vary each raid.':'Search this container for loot. Contents vary by raid.');
}
function closeCard(){target=null;$('pop').hidden=true;$('detail').replaceChildren()}
function focus(p){
 closeCard();drawer(false);target=p;
 const detail=$('detail');tint($('pop'),p.k);
 detail.append(make('b','',locationText(p)),make('h3','',name(p)),make('p','',info(p)));
 if(p.item>=0){
  const a=make('a','',p.k==='hatch'?'Escape hatch key ↗':'View required key ↗');a.href='wiki.html#item-'+p.item;detail.append(a);
 }
 $('pop').hidden=false;detail.scrollTop=0;
 zoom=Math.max(zoom,Math.min(18,data.half/48));cx=p.x;cz=p.z;
 position();cz-=(Math.min(105,H*.16))/scale;position();sync();paint();
}
function groupCard(members){
 if(members.length===1)return focus(members[0]);
 closeCard();const d=$('detail');
 $('pop').style.removeProperty('--ink-color');
 d.append(make('b','',members.length+' nearby locations'));
 const b=make('button','', 'Zoom to group +');
 b.onclick=()=>{closeCard();fit(members,Math.min(zoom*2,80));sync()};d.append(b);
 for(const p of members)d.append(result(p));
 $('pop').hidden=false;d.scrollTop=0;sync();
}
$('close').onclick=()=>{closeCard();sync();paint()};
function sync(){
 if(!data)return;
 const u=new URL(location.href);u.search='';u.searchParams.set('map',slug);
 for(const id of selectors)if($(id).value&&!(id==='op'&&$('op').value==='0'))u.searchParams.set(id,$(id).value);
 if(enabled.size!==Object.keys(legend).length)u.searchParams.set('layers',[...enabled].join(','));
 if(target)u.searchParams.set('pin',target.id);
 else if(zoom>1)u.searchParams.set('view',[cx.toFixed(2),cz.toFixed(2),zoom.toFixed(3)].join(','));
 history.replaceState(null,'',u);
}
$('share').onclick=async()=>{
 sync();const url=location.href;
 try{
  if(navigator.share){await navigator.share({title:document.title,url});return}
  await navigator.clipboard.writeText(url);
  $('toast').textContent='Map link copied';$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,2300);
 }catch(e){if(e.name!=='AbortError')prompt('Copy map link',url)}
};
async function load(id,initial=false){
 const job=++seq;drawer(false);closeCard();
 const i=keys.indexOf(id);
 if(i<0)return;
 $('help').textContent='Loading map…';
 try{
  if(!datasets[id]){
   const r=await fetch('atlas/'+id+'.json?v=220');if(!r.ok)throw Error('Map unavailable');datasets[id]=await r.json();
  }
  if(seq!==job)return;
  data=datasets[id];slug=id;mapID=i;
  for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.id===id);
  $('quests').href='fieldwork.html?map='+i;
  const val=k=>initial?params.get(k)||'':'';
  options('op',modes[i].map((m,n)=>[m,n]),val('op'));$('op').hidden=modes[i].length<2;
  options('district',[['All districts',''],...data.zones.map((z,n)=>[z.name,n])],val('district'));
  options('floor',[['All floors',''],...data.levels.map((s,n)=>[s,n])],val('floor'));
  $('query').value=val('query');
  enabled=initial&&params.has('layers')?new Set(val('layers').split(',').filter(k=>Object.hasOwn(legend,k))):new Set(Object.keys(legend));
  points=data.points.map(([k,label,x,z,f,zone,code,info,item,room,mask],idx)=>{
   const p={k,label,x,z,f,zone,code,info,item,room,mask,id:idx};
   const hint=({lift:'extract exit elevator',hatch:'extract key',puzzle:'puzzle door vault',locked:'key locked door',monster:'monster',loot:'loot'})[k];
   p.text=[label,locationText(p),hint,code,info,special(p)?'parts case weapon case security vault':''].join(' ').toLowerCase();
   return p;
  });
  points.sort((a,b)=>priority(a)-priority(b)||a.zone-b.zone||a.f-b.f||a.label.localeCompare(b.label));
  layers();
  for(const k of ['loot','monster'])$(k).value=val(k);
  resize();refresh(true);
  const pin=visible.find(p=>String(p.id)===val('pin'));if(pin)focus(pin);
  else if(val('view')){
   const values=val('view').split(',').map(Number);
   if(values.length===3&&values.every(Number.isFinite)){
    [cx,cz,zoom]=values;position();paint();
   }
  }
 }catch(e){$('help').textContent='Could not open map. Refresh to retry.';console.error(e)}
}
function priority(p){return ({lift:0,hatch:1,locked:2,puzzle:3,winch:4,loot:7})[p.k]??(p.info==='boss'?0:p.info==='giant'?4:6)}
function atX(x){return W/2+(x-cx)*scale}
function atY(z){return H/2+(cz-z)*scale}
function position(){
 zoom=limit(zoom,1,96);
 scale=Math.min(W-36,H-84)*zoom/(data.half*2);
 cx=limit(cx,-data.half,data.half);cz=limit(cz,-data.half,data.half);
}
function resize(){
 W=view.clientWidth;H=view.clientHeight;
 const d=Math.min(devicePixelRatio||1,2);
 canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);
 if(data){position();paint()}
}
function resetView(){cx=cz=0;zoom=1;position();paint()}
function fit(list,minZoom=1){
 if(!data||!list.length||list===visible&&!selectors.slice(1).some(id=>$(id).value)&&enabled.size===Object.keys(legend).length)return resetView();
 let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
 for(const p of list){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)}
 cx=(minX+maxX)/2;cz=(minZ+maxZ)/2;
 zoom=limit(1.61*data.half/Math.max(maxX-minX,maxZ-minZ,32),minZoom,Math.max(minZoom,35));position();paint();
}
function paint(){if(!req)req=requestAnimationFrame(draw)}
function sheet(key,x,z,size){
 const u=atX(x-size/2),v=atY(z+size/2),w=size*scale;
 if(u>W||v>H||u+w<0||v+w<0)return;
 if(!images[key]){
  const img=images[key]=new Image();img.onload=paint;img.src='atlas/'+key+'.webp';
 }
 const img=images[key];if(!img.naturalWidth)return;
 // Crop in world space before projecting so a 90× zoom never creates a giant backing surface.
 const l=Math.max(0,u),t=Math.max(0,v),r=Math.min(W,u+w),b=Math.min(H,v+w);
 if(l>=r||t>=b)return;
 const ratio=img.naturalWidth/w;
 ctx.drawImage(img,(l-u)*ratio,(t-v)*ratio,(r-l)*ratio,(b-t)*ratio,l,t,r-l,b-t);
}
const colors={base:'#3d626e',stairs:'#d3a652',Wall:'#afc4bd',Furniture:'#657e87',Door:'#ece9ce',Window:'#77cffa'};
function ground(){
 const floor=$('floor').value;
 const n=floor===''?(mapID===2?1:0):Number(floor);
 ctx.clearRect(0,0,W,H);
 if(mapID===0){
  sheet('basin',0,0,960);
  if(zoom>2)for(const [i,z] of data.zones.entries())sheet('block'+i,z.x,z.z,204);
 }else sheet(slug+(mapID===3?'':n),0,0,data.half*2);
 if(data.plans.length){
  for(const [level,x,z,w,d,k] of data.plans){
   if(mapID===3?(level!==n&&!(level===0&&k==='base')&&k!=='stairs'):level!==n)continue;
   const a=atX(x-w/2),b=atY(z+d/2);
   if(a>W||b>H||a+w*scale<0||b+d*scale<0)continue;
   ctx.fillStyle=colors[k]||'#8da298';
   ctx.fillRect(a,b,Math.max(1,w*scale),Math.max(1,d*scale));
  }
 }
 ctx.fillStyle='#06141c33';ctx.fillRect(0,0,W,H);
 const metres=[1,2,5,10,20,50,100,200,500].filter(n=>n*scale<=Math.min(85,W*.19)).pop()||1;
 $('scale').textContent=metres+' m';$('scale').style.width=Math.max(35,metres*scale)+'px';
}
function draw(){
 req=0;if(!data||W<1||H<1)return;
 ground();
 const groups=[],space=W<600?41:39;
 for(const p of (target?[target,...visible.filter(m=>m!==target)]:visible)){
  const x=atX(p.x),y=atY(p.z);
  if(x<0||y<0||x>W||y>H)continue;
  let g,dist=space*space;
  for(const c of groups){
   const dd=(x-c.x)**2+(y-c.y)**2;
   if(dd<dist){g=c;dist=dd}
  }
  // Keep exits and doors individually selectable on dense overview maps.
  if(g && (priority(g.p)<4 || g.p===target)){
   const other=groups.find(c=>priority(c.p)>=4 && c.p!==target && (c.x-x)**2+(c.y-y)**2<space**2*1.6);
   if(other && priority(p)>=4){other.members.push(p);continue}
   let placed=false;
   for(const radius of [space,space*1.55,space*2]){
    for(let j=0;j<12;j++){
     const u=x+radius*Math.sin(Math.PI*j/6),v=y-radius*Math.cos(Math.PI*j/6);
     if(u<17||u>W-17||v<56||v>H-34||groups.some(c=>(c.x-u)**2+(c.y-v)**2<(space-1)**2))continue;
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=legend[p.k][1]+'ac';ctx.lineWidth=1;ctx.stroke();
     groups.push({x:u,y:v,p,members:[p]});placed=true;break;
    }
    if(placed)break;
   }
   if(placed)continue;
  }
  if(g)g.members.push(p);else groups.push({x,y,p,members:[p]});
 }
 const frag=document.createDocumentFragment();
 for(const g of groups){
  const {x,y,p,members}=g;
  const pin=make('button','dot'+(p.code&&p.k!=='loot'?' door':'')+(target===p?' focus':''));
  tint(pin,p.k);pin.style.left=x+'px';pin.style.top=y+'px';
  if(p.code&&p.k!=='loot')pin.textContent=p.code;
  else pin.innerHTML=icon(p.k);
  pin.dataset.kind=p.k;
  if(members.length>1)pin.append(make('i',members.some(m=>m.k!==p.k)?'mixed':'',members.length));
  pin.title=name(p)+' · '+district(p).name+(members.length>1?' · '+members.length+' locations':'');
  pin.setAttribute('aria-label',pin.title);
  pin.onclick=e=>{if(!moved||e.detail===0)groupCard(members)};
  frag.append(pin);
 }
 pins.replaceChildren(frag);
 // Float district names into gaps between pins. The colored notch is the danger rating.
 const labels=[];
 ctx.font='bold '+(W<540?11:13)+'px Arial';ctx.textBaseline='middle';ctx.textAlign='center';
 for(const zone of data.zones){
  const x=atX(zone.x),y=atY(zone.z),str=zone.name.toUpperCase();
  if(x<0||x>W||y<0||y>H)continue;
  const width=ctx.measureText(str).width+17;
  for(const [dx,off] of [[0,-32],[0,-54],[0,27],[0,50],[0,0],[0,-80],[0,76],[-50,-48],[50,-48],[-57,40],[57,40]]){
   const u=limit(x+dx,width/2+3,W-width/2-3),v=y+off;
   if(v<57||v>H-40||groups.some(g=>Math.abs(g.x-u)<width/2+17&&Math.abs(g.y-v)<29)||
       labels.some(g=>Math.abs(g.u-u)<(g.width+width)/2+5&&Math.abs(g.v-v)<24))continue;
   ctx.fillStyle='#081116ec';ctx.fillRect(u-width/2,v-11,width,22);
   ctx.fillStyle=['','#7ddbbe','#cfbf76','#ef9865','#ed6b5f'][zone.danger];ctx.fillRect(u-width/2,v-11,3,22);
   ctx.fillStyle='#f6f5eb';ctx.fillText(str,u+1,v+1);labels.push({u,v,width});break;
  }
 }
}
function zoomAt(amount,x=W/2,y=H/2){
 const ox=cx+(x-W/2)/scale,oz=cz-(y-H/2)/scale;
 zoom*=amount;position();cx=ox-(x-W/2)/scale;cz=oz+(y-H/2)/scale;
 if(zoom<=1)cx=cz=0;position();paint();
}
let moved=false,pinch=null;
const touches=new Map();
function middle(){
 const [a,b]=[...touches.values()];
 return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:1};
}
function coord(e){const r=view.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
view.onpointerdown=e=>{
 if(!data||e.button!==0)return;
 if(!touches.size)moved=false;
 touches.set(e.pointerId,coord(e));pinch=middle();
 if(touches.size>1)moved=true;
};
view.onpointermove=e=>{
 if(!touches.has(e.pointerId))return;
 touches.set(e.pointerId,coord(e));
 const t=middle(),dx=t.x-pinch.x,dy=t.y-pinch.y;
 if(!moved&&Math.hypot(dx,dy)<5)return;
 if(!view.hasPointerCapture(e.pointerId))view.setPointerCapture(e.pointerId);
 moved=true;view.classList.add('dragging');
 if(touches.size>1)zoomAt(t.d/pinch.d,pinch.x,pinch.y);
 cx-=dx/scale;cz+=dy/scale;pinch=t;position();paint();
};
function stop(e){
 if(!touches.delete(e.pointerId))return;
 if(touches.size)pinch=middle();else view.classList.remove('dragging');
}
window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop);
view.onwheel=e=>{e.preventDefault();if(!data)return;const c=coord(e);zoomAt(Math.exp(-limit(e.deltaY,-130,130)*.0036),c.x,c.y)};
view.onclick=e=>{if(!moved&&!e.target.closest('button'))$('close').click()};
view.ondblclick=e=>{if(data&&!e.target.closest('button')){const c=coord(e);zoomAt(2,c.x,c.y)}};
view.onkeydown=e=>{
 if(!data)return;
 if(e.key==='+'||e.key==='=')zoomAt(1.6);
 else if(e.key==='-')zoomAt(1/1.6);
 else if(e.key.startsWith('Arrow')){
  e.preventDefault();const d=65/scale;
  cx+=e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0;
  cz+=e.key==='ArrowUp'?d:e.key==='ArrowDown'?-d:0;position();paint()
 }
};
$('viewall').onclick=()=>{drawer(false);closeCard();fit(visible);sync()};
[...$('zoom').children].forEach((b,i)=>b.onclick=()=>{if(!data)return;if(i===2){closeCard();resetView();sync()}else zoomAt(i===0?1.65:1/1.65)});
for(const b of buttons)b.onclick=()=>load(b.dataset.id);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){drawer(false);$('close').click()}});
new ResizeObserver(resize).observe(view);
load(keys.includes(params.get('map'))?params.get('map'):'basin',true);
})();
