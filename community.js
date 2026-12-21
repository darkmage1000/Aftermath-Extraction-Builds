'use strict';
const $ = s=>document.querySelector(s);
const menu=$('#menu');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  $('#nav').classList.toggle('active',open);
}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function link(text,url,cls){
  const a=el('a',text,cls);a.href=url;return a;
}
function action(text,fn,cls){
  const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;
}
function closeButton(){
  const b=action('×',()=>$('#detail').closest('dialog').close(),'close');
  b.setAttribute('aria-label','Close');return b;
}
for(const d of document.querySelectorAll('dialog')){
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
  d.addEventListener('close',()=>{if(d.contains($('#detail')) && location.hash)history.replaceState(null,'',location.pathname+location.search)});
}
function groups(names,current,select){
  const items=names.map(name=>{
    const b=action(name,()=>select(name));
    b.setAttribute('aria-pressed',String(name===current));return b;
  });
  const list=$('#groups');
  list.replaceChildren(...items);
  const active=items[names.indexOf(current)];
  if(active && list.scrollWidth>list.clientWidth){
    list.scrollLeft+=active.getBoundingClientRect().left-list.getBoundingClientRect().left-(list.clientWidth-active.offsetWidth)/2;
  }
}
function heading(title){
  const h=el('h2',title);h.id='name';return h;
}
function showDetail(){
  const d=$('#detail').closest('dialog');
  if(!d.open)d.showModal();
  d.scrollTop=0;
  $('#detail .close').focus({preventScroll:true});
}
