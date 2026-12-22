'use strict';
const rarities=['Common','Uncommon','Rare','Relic','Unique','Orange'];
const types={
  'All items':[],Weapons:['GUN'],Ammo:['AMMO'],Attachments:['ATTACHMENT'],
  Gear:['BACKPACK','SHIELD'],Supplies:['MEDICAL','REPAIR','BOOST','TRAP','GRENADE'],
  Materials:['CRAFTING'],'Monster drops':['MONSTER PART','HUNT TROPHY'],
  Valuables:['VALUABLE'],Keys:['ROOM KEY'],'Quest items':['QUEST ITEM','BLUEPRINT']
};
const colors=['#cbcfcf','#81da98','#76bdff','#ca9bff','#ff6866','#ff9b38'];
const category=i=>i.id===150?'Escape key':i.category==='REPAIR'?'Shield charge':i.category;
const sheets={guns:[1,15,2],mods:[3,5,1.25],tech:[3,1,2],stash:[5,5,1]};
function art(i){
  const box=el('div',null,'art');box.setAttribute('aria-hidden','true');
  if(i.sprite){
    const [sheet,index]=i.sprite.split('/');
    const [cols,rows,ratio]=sheets[sheet]||sheets.stash;
    const glyph=el('div',null,'glyph');
    Object.assign(glyph.style,{aspectRatio:String(ratio),height:ratio===2?'auto':'87%',width:ratio===2?'86%':'auto',
      backgroundImage:'url(assets/guide-'+sheet+'.webp)',backgroundSize:cols*100+'% '+rows*100+'%',
      backgroundPosition:(index%cols)/Math.max(1,cols-1)*100+'% '+(Math.floor(index/cols)%rows)/Math.max(1,rows-1)*100+'%'});
    box.append(glyph);
  }else{
    const key=i.category==='ROOM KEY';
    const badge=el('div',key?(i.id===150?'H':i.name.slice(0,2)):null,key?'keycard':'symbol');
    if(!key){
      const path=i.id===143||i.id===144?'M4 16h39v10H27l-5 10h-7l1-10H4z M43 19h13v5H43M14 16v-5h14v5 M8 16v10':
        i.id===145?'M9 36V16l5-7 5 7v20z M25 36V16l5-7 5 7v20z M41 36V16l5-7 5 7v20z M9 29h42':
        i.category==='VALUABLE'?'M6 18 17 7h26l11 11-24 23z M6 18h48 M17 7l13 34L43 7 M22 18l8-11 8 11':
        i.category==='CRAFTING'||i.category==='QUEST ITEM'?'M16 9h28v28H16z M23 16h14v14H23z M8 15h8m-8 8h8m-8 8h8m28-16h8m-8 8h8m-8 8h8M22 3v6m8-6v6m8-6v6M22 37v6m8-6v6m8-6v6':
        'M30 5 16 17l5 15 9 9 9-9 5-15z M16 17 6 9l5 19 10 4m23-15 10-8-5 19-10 4M30 5v36m-14-24 14 8 14-8';
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 60 46');
      const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',path);
      svg.append(line);badge.append(svg);
    }
    box.append(badge);
  }
  return box;
}
let items,recipes,byId,group='All items';
const builtWith=id=>recipes.filter(r=>r.parts.some(p=>p[0]===id));
const repairWith=id=>items.filter(i=>i.repair?.some(p=>p[0]===id));
const uses={make:i=>recipes.some(r=>r.output===i.id),part:i=>builtWith(i.id).length,
  recycle:i=>i.salvage.length,quest:i=>i.quests.length,fix:i=>repairWith(i.id).length};
function card(i){
  const a=link('', '#item-'+i.id,'card');
  a.style.setProperty('--tier',colors[i.tier]);
  a.append(el('small',rarities[i.tier]+' / '+category(i)),art(i),el('strong',i.name),
    el('p',i.gun?byId.get(i.gun.ammo).name+' · '+i.gun.mag+(i.gun.mag===1?' round':' rounds'):i.quests[0]?.task||i.detail));
  return a;
}
function render(){
  const query=$('#query').value.toLowerCase().trim().split(/\s+/),tier=$('#tier').value,use=$('#use').value;
  const filtered=items.filter(i=>{
    if(group!=='All items'&&!types[group].includes(i.category))return false;
    if(tier!==''&&+tier!==i.tier||use&&!uses[use](i))return false;
    return query.every(word=>i.search.includes(word));
  });
  $('#count').textContent=filtered.length+' of '+items.length+' items';
  $('#cards').replaceChildren(...filtered.map(card));
  if(!filtered.length)$('#cards').append(el('p','No items found. Try another search or reset the filters.','empty'));
}
function select(name){
  group=name;
  groups(Object.keys(types),group,select);
  render();
}
function inspect(){
  if(!items)return;
  const i=byId.get(Number(location.hash.match(/^#item-(\d+)$/)?.[1]));
  const d=$('#detail');
  if(!i){d.closest('dialog').close();return}
  d.replaceChildren(closeButton());d.style.setProperty('--tier',colors[i.tier]);
  const top=el('div',null,'topItem'),info=el('div');
  info.append(el('div',rarities[i.tier]+' / '+category(i),'label'),heading(i.name),el('p',i.detail));
  top.append(art(i),info);d.append(top);
  const stats=el('dl');
  function fact(name,value){const f=el('div');f.append(el('dt',name),el('dd',value));stats.append(f)}
  fact('Grid',i.width+' × '+i.height);fact('Max stack',i.stack);
  if(i.sell)fact(i.bundle===1?'Base sale':'Sale / '+i.bundle,i.sell+' cr');
  if(i.pockets)['Heals','Grenades','Safe'].forEach((s,n)=>fact(s,i.pockets[n]));
  const g=i.gun;
  if(g){
    fact('Damage',g.pellets>1?g.pellets+' × '+g.damage:g.damage);fact('Magazine',g.mag);
    fact([2,78].includes(i.id)?'Per round':'Reload',g.reload+' s');
  }
  d.append(stats);
  function section(title,...nodes){
    if(!nodes.length)return;
    const box=el('div',null,'block');box.append(el('h3',title),...nodes);d.append(box);
  }
  const related=(id,suffix='')=>link(byId.get(id).name+suffix,'#item-'+id,'chip');
  const parts=list=>list.map(([id,n])=>related(id,' ×'+n));
  const explain=t=>el('p',t);
  if(i.id===150)section('Escape hatch',explain('Use one key at H to extract instantly. Three others can follow within 30 seconds, before lockdown. Look in drawers, file cabinets, lockers, toolboxes and footlockers.'));
  else if(i.category==='ROOM KEY')section('Locked room',explain('Opens the matching secure room listed above. Keys can drop on other maps, so bring this one to the right raid.'));
  if(i.source)section('Where to look',explain(i.source));
  if(i.category==='VALUABLE')section('Trade',explain('Extract and sell in the shelter for credits.'));
  if(i.category==='REPAIR')section('Use',explain('Restores shield charge during a raid. Repair damaged gear in the shelter.'));
  if(i.quests.length)section('Keep for a quest',...i.quests.map(q=>explain(q.who+' / '+q.title+' — '+q.task)));
  if(i.rewards.length)section('Quest rewards',...i.rewards.map(explain));
  if(g){
    section(g.mode,related(g.ammo));
    section('Compatible attachments',...g.mods.map(([id,n])=>related(id,n?' +'+n:'')));
    section('Weapon upgrades',...g.upgrades.map((s,n)=>explain(['II','III','IV'][n]+'  /  '+s+' · '+[115,130,145][n]+' durability')));
  }
  if(i.category==='AMMO')section('Used by',...items.filter(w=>w.gun?.ammo===i.id).map(w=>related(w.id)));
  if(i.category==='ATTACHMENT')section('Fits',...items.flatMap(w=>(w.gun?.mods||[]).filter(m=>m[0]===i.id).map(m=>related(w.id,m[1]?' +'+m[1]+' rounds':''))));
  if(i.category==='BLUEPRINT')section('Unlocks',related(i.id-82+67));
  const r=recipes.find(r=>r.output===i.id);
  if(r){
    if(i.unlock)section('Blueprint',explain(i.unlock));
    section('Craft ×'+r.amount+'  /  '+r.station+' Lv '+r.level+'  /  '+r.cost+' cr',...parts(r.parts));
  }
  section('Ingredient in',...builtWith(i.id).map(r=>{
    const n=r.parts.find(p=>p[0]===i.id)[1];
    return r.output<0?el('span',r.name+' ×'+n,'chip'):related(r.output,' ×'+n);
  }));
  if(i.repair)section('Full repair at zero durability'+(g?' · Rank I':''),...parts(i.repair),explain('Use stash components for a full repair or pay '+(g?'Kade':'Mara')+' for a partial repair up to 75%.'));
  section('Repair material for',...repairWith(i.id).map(w=>related(w.id)));
  section('Dismantle in shelter',...parts(i.salvage));
  if(i.field)section('Dismantle in raid · costs '+i.field[0],related(i.field[1],' ×'+i.field[2]));
  section('Recovered from in shelter',...items.filter(w=>w.salvage.some(p=>p[0]===i.id)).map(w=>related(w.id)));
  d.append(link('Discuss on the forum →','forum.html','link'));
  showDetail();
}
async function start(){
  const data=await (await fetch('items.json?v=218')).json();
  recipes=data.recipes;items=data.items;byId=new Map(items.map(i=>[i.id,i]));
  for(const i of items)i.search=[i.name,category(i),i.source,i.detail,rarities[i.tier],i.unlock,
    i.gun?byId.get(i.gun.ammo).name:'',...i.quests.map(q=>q.title+' '+q.who+' '+q.task),...i.rewards].join(' ').toLowerCase();
  $('#version').textContent='Playtest v'+data.version;
  rarities.forEach((name,n)=>$('#tier').add(new Option(name,n)));
  for(const node of document.querySelectorAll('.tools input,.tools select'))node.oninput=render;
  $('#reset').onclick=()=>{$('#query').value=$('#tier').value=$('#use').value='';select('All items')};
  window.addEventListener('hashchange',inspect);
  select(group);inspect();
}
start().catch(()=>{$('#count').textContent='Could not load the item guide. Refresh to retry.'});
