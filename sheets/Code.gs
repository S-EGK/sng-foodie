// Run once as the owner after deploying the web app.
function setup(){
  const props=PropertiesService.getScriptProperties();
  const url=ScriptApp.getService().getUrl();
  if(!url || !url.endsWith('/exec')) throw Error('Deploy as a web app first.');
  const ss=props.getProperty('book')?SpreadsheetApp.openById(props.getProperty('book')):SpreadsheetApp.create('SNG Foodie · group checklist');
  const token=props.getProperty('key')||Utilities.getUuid()+Utilities.getUuid();
  const home=ss.getSheets()[0];
  home.setName('Organizer');
  const sheet=ss.getSheetByName('Records')||ss.insertSheet('Records');
  sheet.getRange(1,1,1,2).setValues([['Record ID','JSON data']]);
  sheet.setFrozenRows(1);
  props.setProperties({book:ss.getId(),key:token});
  home.getRange(1,1,4,1).setValues([['SNG Foodie · Private group invitation'],['Copy the entire link below to your private Discord channel.'],['https://s-egk.github.io/sng-foodie/#join='+url.split('/').slice(-2)[0]+'.'+token],['Anyone with this link can read and change shared records. Keep this spreadsheet private.']]);
  home.setColumnWidth(1,700);home.getRange('A3').setWrap(true);
  console.log(ss.getUrl());
}
function rotateInvite(){
  PropertiesService.getScriptProperties().deleteProperty('key');
  setup();
}
function allowed(k,v){
  const str=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
  const id=x=>typeof x==='string'&&/^[0-9]{1,6}[.][0-9]{3,8}$/.test(x);
  if(!v||typeof v!=='object'||typeof k!=='string'||k.length>500||JSON.stringify(v).length>4000)return false;
  if(v.kind==='poll')return k==='poll'&&str(v.round,60)&&Array.isArray(v.ids)&&[2,3].includes(v.ids.length)&&v.ids.every(id)&&new Set(v.ids).size===v.ids.length;
  if(!id(v.id))return false;
  if(v.kind==='visit')return k==='visit_'+v.id&&typeof v.date==='string'&&(!v.date||/^\d{4}-\d{2}-\d{2}$/.test(v.date));
  if(v.kind==='place')return k==='place_'+v.id&&v.id.split('.')[1].length>=4&&str(v.name,90)&&str(v.cuisine,55)&&str(v.address,150)&&typeof v.meal==='string'&&v.meal.length<=90&&(!v.tags||Array.isArray(v.tags));
  if(!str(v.uid,400)||!/^[a-zA-Z0-9%_.!~*'()-]+$/.test(v.uid))return false;
  if(v.kind==='review')return k==='review_'+v.id+'_'+v.uid&&[null,0,1,2,3,4,5].includes(v.rating)&&typeof v.star==='boolean'&&str(v.author,80)&&typeof v.note==='string'&&v.note.length<=500;
  return v.kind==='ballot'&&k==='ballot_'+v.uid&&str(v.round,60);
}
function doPost(e){
  const send=x=>ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const lock=LockService.getScriptLock();
  try{
    const req=JSON.parse(e.postData.contents),props=PropertiesService.getScriptProperties();
    if(!req.token||req.token!==props.getProperty('key'))return send({error:'Invalid or expired invite.'});
    lock.waitLock(10000);
    const rev=Number(props.getProperty('revision')||0);
    if(!req.changes&&req.rev===rev)return send({rev});
    const sheet=SpreadsheetApp.openById(props.getProperty('book')).getSheetByName('Records');
    const data=sheet.getDataRange().getValues().slice(1);
    const records=Object.fromEntries(data.map(([key,val])=>[key,JSON.parse(val)]));
    if(!req.changes)return send({rev,records});
    if(req.rev!==rev)return send({rev,records,error:'The group updated the list. Review it and try again.'});
    const edits=Object.entries(req.changes);
    if(!edits.length||edits.length>500||edits.some(([k,v])=>!allowed(k,v)))return send({error:'Invalid update.'});
    for(const [k,v] of edits){
      if(v.kind==='place'&&records[k])return send({error:'Restaurant number already used.'});
      records[k]=v;
    }
    const result=Object.entries(records).map(([k,v])=>[k,JSON.stringify(v)]);
    sheet.getRange(2,1,result.length,2).setValues(result);
    SpreadsheetApp.flush();
    props.setProperty('revision',String(rev+1));
    return send({rev:rev+1,records});
  }catch(err){return send({error:'Sheet unavailable. Refresh and retry.'})}
  finally{if(lock.hasLock())lock.releaseLock()}
}
