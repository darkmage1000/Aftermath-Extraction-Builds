'use strict';
const mapChoice=document.querySelector('#area'), trader=document.querySelector('#trader'), term=document.querySelector('#query');
const zones=[...document.querySelectorAll('.zone')];
function applyJobs(){
 let total=0;
 const words=term.value.trim().toLowerCase().split(/\s+/);
 for(const z of zones){
  let n=0;
  for(const job of z.querySelectorAll('article')){
   const text=(z.querySelector('h2').textContent+' '+job.textContent).toLowerCase();
   job.hidden=!!((mapChoice.value && z.dataset.index!==mapChoice.value) ||
     (trader.value && trader.value!==job.dataset.trader) || !words.every(w=>text.includes(w)));
   if(!job.hidden)n++;
  }
  z.hidden=!n;total+=n;
 }
 document.querySelector('#total').textContent=total+(total===1?' quest':' quests');
 document.querySelector('#empty').hidden=total!==0;
 const url=new URL(location.href);
 for(const [key,input] of [['map',mapChoice],['trader',trader],['q',term]]){
  if(input.value)url.searchParams.set(key,input.value);else url.searchParams.delete(key);
 }
 document.querySelector('#jobAtlas').href='maps.html'+(mapChoice.value?'?map='+['basin','works','docks','ridge'][mapChoice.value]:'');
 history.replaceState(null,'',url);
}
const params=new URLSearchParams(location.search);
for(const [name,node] of [['map',mapChoice],['trader',trader],['q',term]]){
 node.value=params.get(name)||'';
 if(!node.value)node.value='';
 node.addEventListener('input',applyJobs);
}
document.querySelector('#reset').onclick=()=>{term.value=mapChoice.value=trader.value='';applyJobs();term.focus()};
applyJobs();
