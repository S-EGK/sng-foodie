const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const els={},events={};
const context={events,location:{hostname:'localhost',hash:''},localStorage:{getItem:()=>null,setItem(){}},confirm:()=>true,
 document:{getElementById:id=>els[id]??={value:''},addEventListener:(k,v)=>events[k]=v},assert,console};
vm.runInNewContext(['docs/data.js','docs/sync.js','docs/app.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+`
assert.equal(rows.length,231);
assert.equal(new Set(rows.map(r=>r.id)).size,231);
$('skip').checked=true;render();assert.equal(pool.length,177);
$('skip').checked=false;render();
const a=pool[0].id,b=pool[1].id;
chosen=a;state.poll={round:'abc',ids:[a,b]};
events.change({target:{closest:()=>({dataset:{id:a}}),dataset:{field:'visit'},checked:true}});
assert.equal(pool.length,230);assert(!pool.some(r=>r.id===a));assert(!$('poll').innerHTML.includes(rows[0].name));
assert.equal($('chosen').innerHTML,'');
review(a,{rating:0});uid='friend';review(a,{rating:5});assert.equal(average(a),2.5);
assert.equal(sample(pool,3).length,3);
const fresh=newPlace({name:'<new>',address:'Here',meal:'tofu',cuisine:'Thai'});
assert(fresh.id.startsWith('25.'));assert(card(fresh).includes('&lt;new&gt;'));
state['place_'+fresh.id]=fresh;render();assert.equal(rows.length,232);
assert.throws(()=>newPlace(fresh));
for(const r of rows)state['visit_'+r.id]={date:'2026-12-17'};
render();assert($('draw').disabled);assert($('vote').disabled);
console.log('Passed directory, filters, visits, voting, ratings, additions, escaping and empty draw.');
`,context);
