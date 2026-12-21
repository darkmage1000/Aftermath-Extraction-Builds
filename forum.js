'use strict';
const repo='darkmage1000/Aftermath-Extraction-Builds';
const base='https://github.com/'+repo+'/issues';
const api='https://api.github.com/repos/'+repo+'/issues';
const boards=['All topics','Bugs & glitches','Feedback','Questions','General'];
const names=['','Bug','Feedback','Question','General'];
const topics=new Map();
let group=boards[0],page=1,more=true,busy=false,error=false,threadSerial=0;
const form=$('form');
const composer=$('#composer');
const board=$('#board');
boards.slice(1).forEach((name,n)=>board.add(new Option(name,n+1)));
function hint(){
  $('#body').placeholder=[
    '', 'Where did this happen? Include your version, map, solo or co-op, the steps to repeat it and what you expected.',
    'What would you change or keep? Tell us how it affected your raid.',
    'What are you trying to do? What have you tried so far?',
    'Start a conversation with other scouts.'
  ][board.value];
}
board.onchange=hint;
function compose(){
  if(!$('#subject').value && !$('#body').value)board.value=Math.max(1,boards.indexOf(group));
  hint();composer.showModal();$('#subject').focus();
}
$('#new').onclick=compose;
$('#composer .close').onclick=()=>composer.close();
for(const input of [$('#subject'),$('#body')])input.oninput=()=>input.setCustomValidity('');
form.onsubmit=e=>{
  e.preventDefault();
  for(const input of [$('#subject'),$('#body')]){
    if(!input.value.trim()){input.setCustomValidity('Please enter some text.');input.reportValidity();return}
  }
  const params=new URLSearchParams({title:'['+names[board.value]+'] '+$('#subject').value.trim(),body:$('#body').value.trim()});
  window.open(base+'/new?'+params,'_blank','noopener,noreferrer');
};
async function read(path){
  const r=await fetch(api+path,{credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Forum unavailable');
  return r.json();
}
function topic(issue){
  const match=issue.title.match(/^\[(Bug|Feedback|Question|General)\]\s*/i);
  const n=match?names.findIndex(s=>s.toLowerCase()===match[1].toLowerCase()):
    issue.labels.some(l=>l.name==='bug')?1:issue.labels.some(l=>l.name==='enhancement')?2:4;
  return {...issue,board:boards[n],subject:issue.title.slice(match?.[0].length||0)||issue.title};
}
function stamp(post){
  return '@'+(post.user?.login||'deleted')+' · '+new Date(post.updated_at).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
}
function row(t){
  const a=link('','#topic-'+t.number,'topic');
  a.append(el('small',t.board+' / '+t.state),el('strong',t.subject),el('p',stamp(t)+' · '+t.comments+(t.comments===1?' reply':' replies')));
  return a;
}
function select(name){
  group=name;
  groups(boards,group,select);
  render();
}
function render(){
  const q=$('#query').value.trim().toLowerCase(),state=$('#state').value;
  const results=[...topics.values()].filter(t=>(group===boards[0]||group===t.board)&&(!state||state===t.state)&&
    [t.title,t.body,t.user?.login].join(' ').toLowerCase().includes(q));
  $('#count').textContent=busy?'Loading topics…':results.length+(results.length===1?' topic':' topics')+(more&&!error?' · Recent activity':'');
  const list=$('#topics');
  list.replaceChildren(...results.map(row));
  if(error||!results.length&&!busy){
    const box=el('div',null,'empty');
    box.append(el('h3',error?'Forum feed unavailable':q||state||topics.size?'No matching topics':'Start the first topic'));
    box.append(el('p',error?'You can still read and post directly on GitHub.':q||state||topics.size?'Try another board or clear your filters.':'Share a discovery, report a glitch or suggest a change.'));
    box.append(error?link('View forum on GitHub ↗',base,'link'):action('+ New topic',compose,'link'));
    list.append(box);
  }
  $('#more').hidden=busy||!more||error;
  $('#refresh').disabled=busy;
}
async function load(reset=false){
  if(busy)return;
  busy=true;error=false;render();
  try{
    const data=await read('?state=all&sort=updated&direction=desc&per_page=100&page='+(reset?1:page));
    if(reset){topics.clear();page=1}
    for(const issue of data)if(!issue.pull_request)topics.set(issue.number,topic(issue));
    page++;
    more=data.length===100;
  }catch{error=true}
  finally{busy=false;render()}
}
async function thread(){
  const id=Number(location.hash.match(/^#topic-(\d{1,10})$/)?.[1]);
  const serial=++threadSerial;
  if(!id){$('#thread').close();return}
  const d=$('#detail');
  d.replaceChildren(closeButton(),heading('Loading topic…'));showDetail();
  try{
    const t=topics.get(id)||topic(await read('/'+id));
    if(serial!==threadSerial)return;
    if(t.pull_request)throw Error('Not a topic');
    d.replaceChildren(closeButton(),el('div',t.board+' / '+t.state,'label'),heading(t.subject),
      el('small',stamp(t)),el('p',t.body||'No description.','messageBody'),
      link(t.locked?'View on GitHub ↗':'Reply on GitHub ↗',base+'/'+id+'#issuecomment-new','cta'));
    if(!t.comments)return;
    d.append(el('h3',t.comments+(t.comments===1?' reply':' replies')));
    const comments=await read('/'+id+'/comments?per_page=100');
    if(serial!==threadSerial)return;
    for(const c of comments)d.append(el('small',stamp(c)),el('p',c.body,'messageBody'));
    if(t.comments>comments.length)d.append(link('All replies on GitHub ↗',base+'/'+id,'link'));
  }catch{
    if(serial!==threadSerial)return;
    if(!d.querySelector('.messageBody'))d.replaceChildren(closeButton(),heading('Topic unavailable'));
    d.append(link('Read on GitHub ↗',base+'/'+id,'link'));
  }
}
$('#refresh').onclick=()=>load(true);
$('#more').onclick=()=>load();
$('#query').oninput=$('#state').onchange=render;
window.addEventListener('hashchange',thread);
groups(boards,group,select);
load().then(thread);
