'use strict';
const one = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const nav = one('#nav');
const menu = one('#menu');
const modal = one('dialog');
const panel = one('#panel');
const repo = 'darkmage1000/Aftermath-Extraction-Builds';
const latest = 'https://github.com/'+repo+'/releases/latest';
let download = latest;
let version = one('[data-version]').textContent;

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('active', open);
}
menu.onclick=()=>setMenu(!nav.classList.contains('active'));
document.addEventListener('click',e=>{if(!menu.contains(e.target)) setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('active')){setMenu(false);menu.focus()}
});
const sections = all('nav a[href^="#"]').map(link=>[link,one(link.hash)]);
function highlight(){
  let selected=sections[0][0];
  for (const [link,section] of sections) if(section.getBoundingClientRect().top<innerHeight*.34)selected=link;
  for(const [link] of sections){
    if(link===selected) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',highlight,{passive:true});
highlight();

const scenes=['invasion','skywatch','bellwater','hollow','works'];
let current=0;
one('#segments').innerHTML=scenes.map((_,i)=>i?'<i></i>':'<i class="active"></i>').join('');
function changeScene(delta){
  current=(current+delta+scenes.length)%scenes.length;
  const image=one('.scene img');
  image.src='assets/'+scenes[current]+'.webp';
  image.style.objectPosition=current?'center':'';
  one('.scene').classList.toggle('capture',!!current);
  one('#slide-title').textContent='0'+(current+1);
  all('#segments i').forEach((s,i)=>s.classList.toggle('active',i===current));
}
one('#left').onclick=()=>changeScene(-1);
one('#right').onclick=()=>changeScene(1);

function openPanel(content,title,compact=false){
  panel.innerHTML=content;
  modal.classList.toggle('compact',compact);
  modal.setAttribute('aria-label',title);
  modal.showModal();
  modal.scrollTop=0;
}
one('.x').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  if(e.target===modal)modal.close();
});
modal.addEventListener('close',()=>{
  const video=panel.querySelector('video');
  if(video){video.pause();video.removeAttribute('src');video.load()}
  panel.replaceChildren();
});
const maps=[
  {name:'Hollow Basin',setting:'Surface',images:[['hollow','Hollow Basin streets'],['city','Impact Site skyline'],['gym','North High basketball court'],['ward','Orchid Ward reception']],description:'Search the clinics, garages and shops on the edge of the city. A drawer left open tells you someone got there first. Check inside anyway. They may have left something behind.',film:'renewal'},
  {name:'Cinder Works',setting:'Interior',images:[['works','Furnace hall'],['office','Ground-floor office'],['repair','Repair bay'],['breakroom','Mezzanine breakroom'],['storage','Upper storage room']],description:'Search the offices and repair bays on the factory floor, then head up to the breakrooms and storage rooms. Watch the rafters for Dartsilks and Bellwings.',film:'cinder'},
  {name:'Bellwater Docks',setting:'Waterfront',images:[['bellwater','Dry Dock 6'],['ferry','West Ferry'],['surge','Storm Surge'],['shipbreaker','The Shipbreaker']],description:'Raise the salvage shutter in Standard or Storm Surge. For a bigger fight, bring a squad to the Shipbreaker operation and target its plated legs. The winch job requires a regular or storm raid.',film:'field-kit'},
  {name:'Rimefall Range',setting:'Highlands',images:[['skywatch','Skywatch'],['ridge','The Saddle'],['dynamo','West Dynamo'],['redcut','Red Cut'],['ridgefight','Spirejaw near Red Cut']],description:'You have 25 minutes before the swarm. Cross the trails between 29 roaming packs, restore power at West Dynamo, restart the crushers at Red Cut or align the dish at Skywatch. Four lifts serve the outer ridges.',film:'rimefall'}
];
all('[data-map]').forEach(button=>button.onclick=()=>{
  const map=maps[button.dataset.map];
  openPanel('<div class="cycle"><img alt=""><button aria-label="Previous screenshot">'+icon('next')+'</button><button aria-label="Next screenshot">'+icon('next')+'</button></div><div class="info"><div class="label" aria-live="polite"></div><h2>'+map.name+'</h2><p>'+map.description+'</p><div class="map-actions"><a class="link" href="maps.html?map='+['basin','works','docks','ridge'][button.dataset.map]+'">Interactive map '+icon('arrow')+'</a><a class="link" href="'+map.film+'.html">Watch gameplay '+icon('arrow')+'</a><a class="link" href="fieldwork.html?map='+button.dataset.map+'">View five quests '+icon('arrow')+'</a></div></div>',map.name);
  let i=0;
  const show=delta=>{
    i=(i+delta+map.images.length)%map.images.length;
    const [id,where]=map.images[i];
    one('.cycle img').src='assets/'+id+'.webp';
    one('.cycle img').alt=where;
    one('.info .label').textContent='0'+(i+1)+' / 0'+map.images.length+'   ·   '+where;
  };
  show(0);
  all('.cycle button').forEach((b,n)=>b.onclick=()=>show(n?1:-1));
});
const giants=[
  ['Drumback','Slam and ranged shot',one('.portrait p').textContent],
  ['Spirejaw','Ranged volley','Watch the pods above its shoulders. Break them to cut down the number of projectiles it can fire in a volley.'],
  ['Veilray','Diving rush','Move sideways when it lines up a dive. Hit the broad fins to weaken the next pass, or aim for the soft tissue underneath.'],
  ['Shipbreaker','Bellwater raid boss','Choose Shipbreaker at the docks. Shipbreaker wakes when a scout has a clear view within 176 m or lands a direct hit. The south winch is optional. Break a leg plate and focus fire on the exposed joint to sever it for loot.']
];
all('[data-beast]').forEach(button=>button.onclick=()=>{
  const [name,attack,tip]=giants[button.dataset.beast];
  all('[data-beast]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  one('.portrait img').src='assets/'+name.toLowerCase()+'.webp';
  one('.portrait img').alt=name;
  one('.portrait h3').textContent=attack;
  one('.portrait p').textContent=tip;
});
const movies={rimefall:"Rimefall Range",'field-kit':'Field Kit',workshop:'The Workshop',giants:'Giants of Hollow Basin',renewal:'Search as You Go',cinder:'Cinder Works'};
for(const link of all('[data-film]'))link.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey)return;
  e.preventDefault();
  const id=link.dataset.film;
  openPanel('<video src="'+id+'.mp4" playsinline controls poster="'+id+'.jpg" aria-label="'+movies[id]+'"></video><div class="info"><h3>'+movies[id]+'</h3><a href="'+link.getAttribute('href')+'" class="link">Open in trailer gallery '+icon('arrow')+'</a></div>',movies[id]);
  one('video').play().catch(()=>{});
};

function syncRelease(){
  all('[data-version]').forEach(el=>el.textContent=version);
  all('[data-download]').forEach(el=>{
    el.href=download;
    if(download!==latest)el.setAttribute('download','');
    el.innerHTML=icon('win')+(download===latest?'Open PC downloads':'Download for PC');
  });
}
all('[data-install]').forEach(button=>button.onclick=e=>{
  e.preventDefault();
  openPanel('<div class="info"><div class="label">Windows x64 · <b data-version></b></div><h2>Free playtest</h2><ol><li>Download the Windows x64 ZIP on your PC.</li><li>Extract the whole folder and run <strong>Aftermath-Extraction.exe</strong>.</li><li>Accept updates on the title screen so everyone in your squad has the same version.</li></ol><a class="cta" data-download href="'+latest+'">Open PC downloads</a><a class="link" href="'+latest+'">Patch notes '+icon('arrow')+'</a></div>','Download the Windows playtest',true);
  syncRelease();
});
// Keep the current playtest reachable even when GitHub's API is unavailable.
syncRelease();
fetch('https://api.github.com/repos/'+repo+'/releases/latest',{credentials:'omit'})
 .then(response=>response.ok?response.json():null)
 .then(release=>{
   if(!release || !/^v\d+\.\d+\.\d+$/.test(release.tag_name))return;
   const tag=release.tag_name;
   const filename='Aftermath-Extraction-'+tag+'-Windows-x64.zip';
   const file=release.assets.find(a=>a.name===filename);
   if(file && file.browser_download_url==='https://github.com/'+repo+'/releases/download/'+tag+'/'+filename){
     download=file.browser_download_url;
     version=tag;
     syncRelease();
   }
 }).catch(()=>{});

// Preserve ordinary links to the full captures for visitors without JavaScript.
const phoneShot=one('#mobile-shot');
const phoneImage=one('#mobile-shot img');
const phoneViews=all('.mobile-picker a');
const phoneAlt=phoneImage.alt;
function selectPhoneView(view){
  phoneViews.forEach(link=>{
    if(link===view)link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
  });
  phoneShot.href=one('.mobile-gallery figcaption a').href=phoneImage.src=view.href;
  phoneShot.setAttribute('aria-label','Open '+view.textContent.toLowerCase()+' screenshot at full size in a new tab');
  phoneImage.alt=view.dataset.alt||phoneAlt;
  one('.mobile-gallery figcaption span').textContent=view.dataset.caption;
}
phoneViews.forEach(view=>view.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  selectPhoneView(view);
}));

function androidHelp(){
  if(location.hash==='#android-help')one('#android-help').open=true;
}
androidHelp();
window.addEventListener('hashchange',androidHelp);
// Use the same channel as the APK. The static download works without JavaScript.
fetch('android.json',{cache:'no-cache',credentials:'omit'}).then(r=>{
  if(r.ok)return r.json();
}).then(a=>{
  if(!a || a.format!==1 || a.package!=='com.darkmage1000.aftermathextraction' ||
     !Number.isSafeInteger(a.code) || a.code<2 || !Number.isSafeInteger(a.size) || a.size<=0)return;
  one('[data-apk]').href='https://github.com/'+repo+'/releases/download/android-'+a.code+'/Aftermath-Extraction.apk';
  one('[data-apk-code]').textContent=a.code;
  one('[data-apk-size]').textContent=Math.ceil(a.size/1000000)+' MB';
}).catch(()=>{});
