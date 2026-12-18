// Invite fragments are never sent to GitHub or stored in the public source.
let cloud=null;
function activateSync(){
 const storage='sngInviteV1',fragment=location.hash.slice(1);
 let invite=localStorage.getItem(storage);
 const format=/^([a-zA-Z0-9_-]{20,200})\.([a-f0-9-]{72})$/;
 if(fragment.startsWith('join=')){
  history.replaceState(null,'',location.pathname);
  const proposed=fragment.slice(5);
  if(!format.test(proposed))return alert('Incomplete invitation.');
  if(proposed!==invite&&confirm('Join this shared checklist? Your local list will stay separate. Only accept links from your organizer.')){
   invite=proposed;localStorage.setItem(storage,invite);
  }
 }
 if(!invite||!format.test(invite))return;
 const [,deployment,token]=invite.match(format);
 const endpoint='https://script.google.com/macros/s/'+deployment+'/exec';
 let rev=-1,busy=false;
 const status=msg=>$('mode').textContent=person+' · '+msg;
 $('profile').onclick=()=>{
   const name=prompt('Use a unique diner name. Matching names share one vote and rating.',person)?.trim().slice(0,40);
   if(name){localStorage.setItem('sngDiner',name);location.reload()}
 };
 if(person==='You'){
  const name=prompt('Your diner name for the group')?.trim().slice(0,40);
  if(name){person=name;uid=encodeURIComponent(name.toLowerCase());localStorage.setItem('sngDiner',name)}
 }
 state={};chosen='';render();$('app').hidden=true;
 $('account').hidden=false;$('account').textContent='Leave group';
 $('account').onclick=()=>{if(confirm('Return to your local checklist? Keep the invitation to rejoin.')){localStorage.removeItem(storage);location.reload()}};
 $('share').textContent='Import local visits';
 $('share').onclick=async()=>{
  const local=JSON.parse(localStorage.getItem('sngFoodieV1')||'{}'),edits={};
  for(const [k,v] of Object.entries(local)){
   if(v.kind==='place'){
    if(state[k]&&(state[k].name!==v.name||state[k].address!==v.address))return alert('Conflicting added restaurants. Add them manually.');
    if(!state[k])edits[k]=v;
   }
   if(v.kind==='visit'&&v.date&&!state[k])edits[k]=v;
  }
  const count=Object.keys(edits).length;
  if(!count)return alert('No new visits or places to import.');
  if(confirm('Share '+count+' new local visits and places with everyone? Reviews stay local.'))try{await refresh(edits)}catch(e){alert(e.message)}
 };
 async function refresh(changes){
  if(busy){if(changes){render();throw Error('Sync in progress. Please retry.')}return}
  busy=true;status(changes?'Saving…':'Checking…');
  try{
   const result=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify({token,rev,changes}),signal:AbortSignal.timeout(25000)});
   if(!result.ok)throw Error('Cannot reach the shared sheet.');
   const data=await result.json();
   if(data.records&&Number.isInteger(data.rev)){
    state=data.records;rev=data.rev;render();$('app').hidden=false;
   }
   if(data.error)throw Error(data.error);
   if(rev<0)throw Error('Group not loaded.');
   status('Shared');$('notice').textContent='Shared checklist · Refreshes every 30 seconds. Ratings and votes use your diner name.';
  }catch(e){
   status('Sync paused');$('notice').textContent=e.message+' No offline edits are saved.';render();
   if(changes)throw e;
  }finally{busy=false}
 }
 cloud=(k,v)=>refresh({[k]:v});refresh();
 setInterval(()=>{if(!document.hidden)refresh()},30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
}
