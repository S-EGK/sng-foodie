'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const demo=!/(^|[.])(web[.]app|firebaseapp[.]com)$/.test(location.hostname);
let state={},uid='local',person='You',chosen='',rows=[],pool=[],store;
const visit=id=>state['visit_'+id]?.date||'';
const mine=id=>state['review_'+id+'_'+uid]||{};
const reviews=id=>Object.values(state).filter(v=>v.kind==='review'&&v.id===id);
function average(id){
 const values=reviews(id).map(x=>x.rating).filter(Number.isInteger);
 return values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
}
function sample(list,n,avoid){
 const copy=list.filter(x=>list.length<=n||x.id!==avoid),result=[];
 while(copy.length&&result.length<n)result.push(copy.splice(Math.floor(Math.random()*copy.length),1)[0]);
 return result;
}
function localDate(){const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const services={both:'Dine-in & takeout',only:'Takeout only',pickup:'Takeout · seating unknown',dine:'Dine-in · takeout unknown',inside:'Dine-in only',unknown:'Service unconfirmed'};
const diets={meat:'Meat (red meat or poultry)',red:'Red meat',poultry:'Poultry',free:'No red meat',sea:'Seafood dishes',pesc:'Pescatarian',veg:'Vegetarian',vegan:'Vegan'};
function menuTags(r){
 const tags=new Set(Array.isArray(r.tags)?r.tags.filter(t=>Object.hasOwn(diets,t)):[]);
 if(tags.has('vegan'))tags.add('veg');
 if(tags.has('veg')||tags.has('sea'))tags.add('pesc');
 if(tags.has('pesc')||tags.has('poultry'))tags.add('free');
 if(tags.has('poultry')||tags.has('red'))tags.add('meat');
 return tags;
}
function matchesMenu(r,service,diet){
 const s=r.service||'unknown';
 return (!service||(service==='dine'?['both','dine','inside'].includes(s):service==='pickup'?['both','pickup','only'].includes(s):s===service))&&(!diet||menuTags(r).has(diet));
}
function menuSummary(r){
 const tags=menuTags(r),labels=['red','poultry','sea','veg','vegan'].filter(t=>tags.has(t));
 if(tags.has('free')&&!labels.some(t=>t!=='red'))labels.push('free');
 return '<div class="badges"><strong>'+esc(services[r.service]||services.unknown)+'</strong>'+labels.map(t=>'<span>'+diets[t]+'</span>').join('')+(!labels.length?'<span>Menu unconfirmed</span>':'')+'</div>';
}
$('diet').innerHTML='<option value="">All menu options</option>'+Object.entries(diets).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
$('serviceType').innerHTML=['unknown','both','only','inside','pickup','dine'].map(k=>'<option value="'+k+'">'+services[k]+'</option>').join('');
$('tags').innerHTML=['red','poultry','sea','veg','vegan','free'].map(k=>'<label><input type="checkbox" name="'+k+'">'+diets[k]+'</label>').join('');
function card(r){
 const {id,name,address,cuisine,meal}=r,x=mine(id),date=visit(id),score=average(id);
 return `<article data-id="${esc(id)}"><b>${esc(id)} &nbsp; / &nbsp; ${esc(cuisine)}</b>
 <h3>${esc(name)}</h3><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name+' '+address)}">${esc(address)} ↗</a>
 ${menuSummary(r)}${meal&&!$("diet").value?'<p>Menu example · '+esc(meal)+'</p>':''}<section><label><input type="checkbox" data-field="visit" ${date?'checked':''}>Visited</label>
 <button data-act="star" aria-pressed="${!!x.star}">${x.star?'★ Saved':'☆ Favorite'}</button></section>
 ${date?'<label>Group visit<input type="date" data-field="date" max="'+localDate()+'" value="'+esc(date)+'"></label>':''}
 <section><label>My rating<select data-field="rating"><option value="">Unrated</option>${[0,1,2,3,4,5].map(i=>`<option value="${i}" ${x.rating===i?'selected':''}>${i} / 5</option>`).join('')}</select></label>
 <span>${score===null?'No ratings':'Group ★ '+score.toFixed(1)}</span></section>
 <details><summary>Reviews (${reviews(id).filter(v=>v.note).length})</summary>
 ${reviews(id).filter(v=>v.note).map(v=>'<p><b>'+esc(v.author)+'</b> · '+esc(v.note)+'</p>').join('')}
 <button data-act="note">Write or edit my review</button></details></article>`;
}
function render(){
 rows=[...seed,...Object.values(state).filter(v=>v.kind==='place')].sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
 const types=[...new Set(rows.map(r=>r.cuisine))],prev=$('cuisine').value;
 $('cuisine').innerHTML='<option value="">All cuisines</option>'+types.map(t=>'<option>'+esc(t)+'</option>').join('');
 $('types').innerHTML=types.map(t=>'<option>'+esc(t)+'</option>').join('');
 if(types.includes(prev))$('cuisine').value=prev;
 const q=$('search').value.trim().toLowerCase(),mode=$('filter').value;
 const matches=rows.filter(r=>matchesMenu(r,$('service').value,$('diet').value)&&(!prev||r.cuisine===prev)&&(!$('skip').checked||!r.id.startsWith('9.'))&&[r.name,r.address,r.id,r.meal,r.cuisine].join(' ').toLowerCase().includes(q));
 pool=matches.filter(r=>!visit(r.id));
 const visible=matches.filter(r=>!mode||(mode==='new'?!visit(r.id):mode==='done'?visit(r.id):mode==='star'?mine(r.id).star:average(r.id)!==null));
 if(mode==='top')visible.sort((a,b)=>average(b.id)-average(a.id));
 const count=rows.filter(r=>visit(r.id)).length;
 $('progress').textContent=count+' of '+rows.length+' visited together · '+(rows.length-count)+' left';
 $('meter').max=rows.length;$('meter').value=count;
 $('draw').disabled=!pool.length;$('vote').disabled=pool.length<2;
 const pick=pool.find(r=>r.id===chosen);
 $('draw').textContent=pool.length?(pick?'Reroll':'Surprise me')+' · '+pool.length:'No unvisited matches';
 $('chosen').innerHTML=pick?card(pick):'';
 $('total').textContent=visible.length+' places';
 $('cards').innerHTML=visible.map(card).join('')||'<p>No matches. Try clearing a filter.</p>';
 const poll=state.poll,options=(poll?.ids||[]).map(id=>rows.find(r=>r.id===id)).filter(r=>r&&!visit(r.id));
 $('poll').innerHTML=options.length?'<article><h3>Tonight’s vote</h3>'+options.map(r=>{
 const votes=Object.values(state).filter(v=>v.kind==='ballot'&&v.round===poll.round&&v.id===r.id);
 return '<button data-choice="'+esc(r.id)+'">'+(votes.some(v=>v.uid===uid)?'✓ ':'')+esc(r.name)+' · '+votes.length+'</button>';
 }).join('')+'</article>':'';
}
function fail(e){$('notice').textContent='Could not complete that action. '+e.message;render();alert($('notice').textContent)}
async function write(key,value){
 if(cloud)return cloud(key,value);
 if(demo){const next={...state,[key]:value};localStorage.setItem('sngFoodieV1',JSON.stringify(next));state=next;render()}
 else await store(key,value);
}
function review(id,patch){
 return write('review_'+id+'_'+uid,{rating:null,note:'',star:false,...mine(id),...patch,kind:'review',id,uid,author:person});
}
$('draw').onclick=()=>{chosen=sample(pool,1,chosen)[0]?.id;render()};
$('vote').onclick=()=>{
 if(state.poll&&!confirm('Replace the current group vote?'))return;
 write('poll',{kind:'poll',round:crypto.randomUUID(),ids:sample(pool,3).map(r=>r.id)}).catch(fail);
};
for(const key of ['search','cuisine','filter','skip','service','diet'])$(key).oninput=()=>{chosen='';render()};
document.addEventListener('change',e=>{
 const t=e.target,id=t.closest('article')?.dataset.id,f=t.dataset.field;
 if(!id||!f)return;
 if(f==='rating')return review(id,{rating:t.value===''?null:Number(t.value)}).catch(fail);
 if(f==='date'&&(!t.value||!t.validity.valid))return render();
 if(f==='visit'&&!t.checked&&!confirm('Return this place to the group’s random draw?'))return render();
 write('visit_'+id,{kind:'visit',id,date:f==='date'?t.value:t.checked?localDate():''}).catch(fail);
});
document.addEventListener('click',e=>{
 const t=e.target,id=t.closest('article')?.dataset.id;
 if(t.dataset.choice)return write('ballot_'+uid,{kind:'ballot',uid,id:t.dataset.choice,round:state.poll.round}).catch(fail);
 if(t.dataset.act==='star')review(id,{star:!mine(id).star}).catch(fail);
 if(t.dataset.act==='note'){
 const note=prompt('Review for the group (up to 500 characters)',mine(id).note||'');
 if(note!==null)review(id,{note:note.trim().slice(0,500)}).catch(fail);
 }
});
$('add').onclick=()=>$('editor').showModal();
$('cancel').onclick=()=>$('editor').close();
const norm=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
function newPlace(input){
 const {name,address,meal='',service='unknown'}=input;
 const tags=['red','poultry','sea','veg','vegan','free'].filter(k=>input[k]);
 if(![name,address,input.cuisine].every(s=>s.trim()))throw Error('Complete all fields.');
 if(rows.some(r=>norm(r.name)===norm(name)&&norm(r.address)===norm(address)))throw Error('Already listed at this address.');
 const match=rows.find(r=>input.fast?r.id.startsWith('9.'):norm(r.cuisine)===norm(input.cuisine));
 const cuisine=match?.cuisine||input.cuisine;
 const group=match?parseInt(match.id):Math.max(26,...rows.map(r=>parseInt(r.id)))+1;
 const id=group+'.'+(1+Math.max(999,...rows.filter(r=>parseInt(r.id)===group).map(r=>Number(r.id.split('.')[1]))));
 return {kind:'place',id,name,address,cuisine,meal,service,tags};
}
$('form').onsubmit=async e=>{
 e.preventDefault();const form=e.target;
 try{
 const item=newPlace(Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()])));
 await write('place_'+item.id,item);form.reset();$('editor').close();
 $('search').value=item.id;$('filter').value=$('cuisine').value='';$('service').value=$('diet').value='';$('skip').checked=false;chosen='';render();
 }catch(err){fail(err)}
};
function enablePages(){
 const key='sngFoodieV1';
 const profile=()=>{
   const n=prompt('Diner name for ratings and voting on this device',person)?.trim().slice(0,40);
   if(n){localStorage.setItem('sngDiner',n);setPerson(n);render()}
 };
 function setPerson(n){person=n;uid=encodeURIComponent(n.toLowerCase());$('mode').textContent=n+' · This device'}
 setPerson(localStorage.getItem('sngDiner')||'You');
 $('profile').onclick=profile;$('sharing').hidden=false;
 $('notice').textContent='Saved on this device. Share visits and new places with a checklist link. Ratings, reviews and votes stay here.';
 state=JSON.parse(localStorage.getItem(key)||'{}');
 $('share').onclick=async()=>{
   try{
    const data=Object.values(state).filter(v=>v.kind==='place'||(v.kind==='visit'&&v.date)).map(v=>v.kind==='place'?[v.id,v.name,v.address,v.cuisine,v.meal,v.service||"unknown",(v.tags||[]).join(",")]:[v.id,v.date]);
    const url=location.href.split('#')[0]+'#list='+encodeURIComponent(JSON.stringify(data));
    await navigator.clipboard.writeText(url);
    $('notice').textContent='Copied a snapshot of visits and added places. Anyone with the link can read it. Send a new link after edits.'+(url.length>1900?' This link may exceed Discord’s message limit.':'');
   }catch{alert('Clipboard access unavailable. Open in your regular browser and try again.')}
 };
 if(location.hash?.startsWith('#list=')){
  try{
   const incoming=JSON.parse(decodeURIComponent(location.hash.slice(6)));
   if(!Array.isArray(incoming)||incoming.some(r=>!Array.isArray(r)||![2,5,7].includes(r.length)||r.some(x=>typeof x!=='string'||x.length>160)||!/^\d{1,6}\.\d{3,8}$/.test(r[0])||(r.length===2?!/^\d{4}-\d{2}-\d{2}$/.test(r[1]):r[0].split('.')[1].length<4)))throw Error();
   const next={...state};
   for(const [id,name,address,cuisine,meal,service="unknown",raw=""] of incoming.filter(r=>r.length>=5)){
    const tags=raw.split(',').filter(t=>Object.hasOwn(diets,t));
    if(!Object.hasOwn(services,service))throw Error();
    const k='place_'+id;
    if(next[k]&&(next[k].name!==name||next[k].address!==address))throw Error();
    next[k]={kind:'place',id,name,address,cuisine,meal,service,tags};
   }
   for(const [id,date] of incoming.filter(r=>r.length===2)){
    if(!seed.some(r=>r.id===id)&&!next['place_'+id])throw Error();
    next['visit_'+id]={kind:'visit',id,date};
   }
   if(confirm('Merge '+incoming.length+' shared entries into this browser? Existing visit dates for matching places will be updated.')){
    localStorage.setItem(key,JSON.stringify(next));state=next;
   }
  }catch{alert('Invalid checklist or conflicting restaurant IDs. No changes made.')}
  history.replaceState(null,'',location.pathname);
 }
 $('app').hidden=false;render();
}
async function start(){
 if(demo){enablePages();activateSync();return}
 const config=await (await fetch('/__/firebase/init.json')).json();
 const root='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
 const [core,A,F]=await Promise.all(['app','auth','firestore'].map(x=>import(root+x+'.js')));
 const app=core.initializeApp(config),auth=A.getAuth(app),db=F.getFirestore(app);
 store=(key,value)=>F.setDoc(F.doc(db,'club',key),value);
 let stop=()=>{};
 A.onAuthStateChanged(auth,user=>{
 stop();state={};chosen='';$('app').hidden=true;$('cards').innerHTML=$('chosen').innerHTML=$('poll').innerHTML='';
 $('account').hidden=false;$('account').textContent=user?'Sign out':'Sign in with Google';
 $('account').onclick=()=> (user?A.signOut(auth):A.signInWithPopup(auth,new A.GoogleAuthProvider())).catch(fail);
 $('mode').textContent=user?'Connecting…':'Members only';
 $('notice').textContent=user?'Checking group access…':'Open in your regular browser and sign in to join the shared table.';
 if(!user)return;
 uid=user.uid;person=(user.displayName||'Member').slice(0,80);
 stop=F.onSnapshot(F.collection(db,'club'),{includeMetadataChanges:true},s=>{
 state=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
 $('mode').textContent=s.metadata.hasPendingWrites?'Saving…':s.metadata.fromCache?'Offline · cached':'Shared · '+person;
 $('notice').textContent='';$('app').hidden=false;render();
 },()=>{state={};$('app').hidden=true;$('mode').textContent='Access unavailable';$('notice').textContent='Ask the organizer to approve your Google email in Firestore, then reload.'});
 });
}
start().catch(e=>{$('mode').textContent='Setup needed';$('notice').textContent='Open the Firebase Hosting address or run the local preview. '+e.message});
