import {STORAGE_KEY,createWorld,addCharacter,addMessage,demoReply,initialState} from './core.mjs';
import {remember,forget,contextFor} from './engine.mjs';
import {addExample,removeExample,selectExamples,validateTurn,mockTurn} from './language.mjs';
import {recordFeedback,feedbackExamples,clearFeedback} from './feedback.mjs';
import {simInit,actorConfig,availability,setClock,advanceClock,addEvent,onGroupMessage,takeJob,finishJob,recoverJobs,clearFinished,simulationContext} from './simulation.mjs';
import {dayKey,dayMinute,planning,planSettings,draftDay,getDay,applyDay,validateBlocks,addRecurrence,disableRecurrence,refreshPlanning} from './planning.mjs';
import {social,pairFor,openPair,canSpeak,setRelationship,relationshipContext,setRoute,routeOpportunity} from './social.mjs';
import {parseTemplate,exportTemplate,instantiateWorld,instantiateCharacter} from './templates.mjs';
import {createDrafts} from './ui.mjs';
const drafts=createDrafts();let displayedScope=null,displayedTranscript=null;
const $=id=>document.getElementById(id); let state; let room='group'; let pending=false; let mode='offline'; let reviewEnabled=true; let providerReady=false; let simRunning=false; let planningBusy=false; let planDraft=null;
try { state=JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialState(); if(!Array.isArray(state.worlds)||!state.worlds.length||!state.worlds.every(w=>Array.isArray(w.characters)&&Array.isArray(w.messages))) state=initialState(); } catch {state=initialState();}
for(const w of state.worlds)if(w.sim)recoverJobs(w);
const current=()=>state.worlds.find(w=>w.id===state.active)||state.worlds[0];
const save=()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));$('status').textContent='Saved locally';}catch{$('status').textContent='Storage unavailable. Export a backup.';}};
function opt(select,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);}
function render(){const selected=$('replychar').value;const w=current(); state.active=w.id; $('world').replaceChildren();state.worlds.forEach(x=>opt($('world'),x.id,x.name));$('world').value=w.id;
 $('room').replaceChildren();opt($('room'),'group','Group chat');w.characters.forEach(c=>opt($('room'),c.id,c.name+' · Private'));for(const p of social(w).pairs){opt($('room'),p.id,p.members.map(id=>w.characters.find(c=>c.id===id)?.name||'?').join(' ↔ ')+' · Observation');}if(room!=='group'&&!w.characters.some(c=>c.id===room)&&!pairFor(w,room))room='group';$('room').value=room;
 $('characters').replaceChildren();$('replychar').replaceChildren();for(const c of w.characters){const p=document.createElement('p');p.textContent=c.name+' · '+c.description;$('characters').append(p);if(canSpeak(w,c.id,room))opt($('replychar'),c.id,c.name);}
 if([...$('replychar').options].some(o=>o.value===selected))$('replychar').value=selected;
 renderConversation(w);updateActions();renderMemories();renderExamples();renderFeedback();renderSimulation();renderSocial();renderTemplateControls();}

function updateActions(){
 $('reply').disabled=!providerReady||pending||simRunning||planningBusy||!$('replychar').options.length;
 $('simtick').disabled=!providerReady||pending||simRunning||planningBusy||simInit(current()).paused;
}
function renderConversation(w){
 const observed=!!pairFor(w,room),scope=JSON.stringify([w.id,room]);
 $('send').hidden=observed;$('observerNotice').hidden=!observed;
 $('conversationTitle').textContent=$('room').selectedOptions[0]?.textContent||'Conversation';
 const messages=w.messages.filter(m=>m.room===room);
 $('conversationMeta').textContent=w.name+' · '+messages.length+' '+(messages.length===1?'message':'messages');
 $('welcome').hidden=messages.length>0||observed;
 if(displayedScope!==scope)$('message').value=drafts.get(w.id,room);
 const log=$('messages'),transcript=JSON.stringify(messages);
 if(displayedScope!==scope||displayedTranscript!==transcript){
  const bottom=displayedScope!==scope||log.scrollHeight-log.scrollTop-log.clientHeight<60,previousScroll=log.scrollTop;
  log.replaceChildren();
  for(const m of messages){
   const el=document.createElement('article');el.className=m.sender==='user'?'mine':'';
   const meta=document.createElement('small');meta.textContent=(m.sender==='user'?'You':w.characters.find(c=>c.id===m.sender)?.name||'Unknown')+' · '+new Date(m.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
   const content=document.createElement('div');content.textContent=m.text;el.append(meta,content);log.append(el);
  }
  log.scrollTop=bottom?log.scrollHeight:previousScroll;
 }
 displayedScope=scope;displayedTranscript=transcript;
}
$('message').oninput=()=>drafts.set(current().id,room,$('message').value);
$('loadSample').onclick=async()=>{
 const b=$('loadSample');b.disabled=true;
 try{
  if(pending||simRunning||planningBusy)throw Error('Finish the current operation first.');
  const r=await fetch('./templates/harbor-workshop.json',{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Sample unavailable');
  const t=parseTemplate(await r.text());
  if(state.worlds.length>=50)throw Error('World limit reached');
  if(pending||simRunning||planningBusy)throw Error('Finish the current operation first.');
  const reserved=state.worlds.flatMap(w=>[w.id,...w.characters.map(c=>c.id),...(w.social?.pairs||[]).map(p=>p.id)]);
  const w=instantiateWorld(t,{reserved});state.worlds.push(w);state.active=w.id;room='group';$('simauto').checked=false;
  save();render();$('message').focus();
 }catch(e){$('status').textContent=e.message;}finally{b.disabled=false;}
};

function perform(fn){try{fn();save();render();}catch(e){$('status').textContent=e.message;}}
$('world').onchange=()=>perform(()=>{state.active=$('world').value;room='group';});$('room').onchange=()=>{room=$('room').value;render();};
$('newworld').onsubmit=e=>{e.preventDefault();perform(()=>{if(state.worlds.length>=50)throw Error('World limit reached');const w=createWorld($('worldname').value);state.worlds.push(w);state.active=w.id;room='group';e.target.reset();});};
$('newchar').onsubmit=e=>{e.preventDefault();perform(()=>{addCharacter(current(),$('charname').value,$('description').value);e.target.reset();});};
$('send').onsubmit=e=>{e.preventDefault();perform(()=>{const w=current();const m=addMessage(w,'user',$('message').value,room);if(w.sim){advanceClock(w);m.worldTime=new Date(w.sim.now).toISOString();if(room==='group'){try{onGroupMessage(w,m);}catch(e){console.warn('Simulation opportunity skipped:',e.message);}}}drafts.clear(w.id,room);e.target.reset();});};
function renderMemories(){
 const w=current(),id=$('replychar').value, list=$('memorylist');list.replaceChildren();
 for(const m of (w.memories||[]).filter(m=>m.characterId===id&&m.room===room)){
  const p=document.createElement('p'),b=document.createElement('button');p.textContent=m.text+' ';b.textContent='Remove';b.type='button';b.onclick=()=>perform(()=>forget(w,id,room,m.id));p.append(b);list.append(p);
 }
}
function renderExamples(){
 const w=current(),id=$('replychar').value,target=room,list=$('examplelist');list.replaceChildren();
 for(const e of (w.languageExamples||[]).filter(e=>e.characterId===id&&e.room===target)){
  const p=document.createElement('p'),b=document.createElement('button');p.textContent=e.situation+' | '+e.before+' → '+e.after+' '+e.note+' ';b.textContent='Remove';b.type='button';b.onclick=()=>perform(()=>removeExample(w,id,target,e.id));p.append(b);list.append(p);
 }
}
function languageContext(w,id,target){const ctx=contextFor(w,id,target);const source={...w,languageExamples:[...(w.languageExamples||[]),...feedbackExamples(w,id,target)]};return {...ctx,examples:selectExamples(source,id,target,ctx.history)};}
function renderFeedback(){
 const w=current(),id=$('replychar').value,target=room,select=$('feedbacktarget'),previous=select.value;
 select.replaceChildren();
 for(const m of w.messages.filter(m=>m.sender===id&&m.room===target).slice(-100).reverse())opt(select,m.id,m.text.slice(0,120));
 if([...select.options].some(o=>o.value===previous))select.value=previous;
 $('feedbacksave').disabled=!select.options.length;
 const list=$('feedbackhistory');list.replaceChildren();
 const records=(w.authorFeedback||[]).filter(f=>f.characterId===id&&f.room===target);
 const summary=document.createElement('p');summary.textContent='Feedback records: '+records.length+' · Eligible style examples: '+feedbackExamples(w,id,target).length;list.append(summary);
 for(const f of records.slice(-30).reverse()){const p=document.createElement('p');p.textContent='v'+f.revision+' '+f.action+' | '+f.before+' → '+f.after+(f.reason?' | '+f.reason:'')+(f.learn?' | Learning enabled':' | Not authorized')+' | '+f.at;list.append(p);}
}
$('feedbacktarget').onchange=()=>{$('feedbackrevision').value='';$('feedbacklearn').checked=false;};
$('feedbackaction').onchange=()=>{if($('feedbackaction').value==='reject')$('feedbacklearn').checked=false;};
$('feedbackform').onsubmit=e=>{e.preventDefault();perform(()=>{recordFeedback(current(),$('replychar').value,room,$('feedbacktarget').value,{action:$('feedbackaction').value,revised:$('feedbackrevision').value,reason:$('feedbackreason').value,situation:$('feedbacksituation').value,learn:$('feedbacklearn').checked});e.target.reset();});};
$('feedbackclear').onclick=()=>{if(confirm('Delete feedback history and learning permissions for this character and conversation? Corrected chat messages will remain.'))perform(()=>clearFeedback(current(),$('replychar').value,room));};
$('replychar').onchange=()=>{renderMemories();renderExamples();renderFeedback();};
$('exampleform').onsubmit=e=>{e.preventDefault();perform(()=>{addExample(current(),$('replychar').value,room,{situation:$('situation').value,before:$('before').value,after:$('after').value,note:$('stylenote').value});e.target.reset();});};
$('memoryform').onsubmit=e=>{e.preventDefault();perform(()=>{remember(current(),$('replychar').value,room,$('memorytext').value);e.target.reset();});};
fetch('./api/status',{signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(x=>{mode=x.provider==='compatible'?'compatible':'mock';providerReady=true;updateActions();reviewEnabled=x.reviewEnabled!==false;$('provider').textContent=mode==='compatible'?'Model mode · selected context is sent only after confirmation':'Mock mode · no AI requests';}).catch(()=>{providerReady=true;updateActions();$('provider').textContent='Offline mock mode · no AI requests';});
$('reply').onclick=async()=>{
 if(!providerReady||pending||simRunning||planningBusy)return;const w=current(),id=$('replychar').value,target=room;
 let ctx;try{ctx=languageContext(w,id,target);}catch(e){$('status').textContent=e.message;return;}
 if(mode==='compatible'&&!confirm('Send selected character, messages, memories and style examples to the configured provider? '+(reviewEnabled?'Up to two model requests. ':'One model request. ')+'This may incur charges.'))return;
 pending=true;$('reply').disabled=true;$('status').textContent='Running character turn…';
 try{
  let decision;
  if(mode==='offline'||mode==='mock')decision=mockTurn(ctx);
  else{const r=await fetch('./api/reply',{method:'POST',headers:{'Content-Type':'application/json','X-DL-Model-Consent':'confirmed'},body:JSON.stringify(ctx)});const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed');decision=validateTurn(data);}
  if(current()!==w||room!==target||JSON.stringify(languageContext(w,id,target))!==JSON.stringify(ctx)){$('status').textContent='Context changed. Stale reply discarded.';return;}
  if(decision.action==='reply'){for(const bubble of decision.bubbles){const m=addMessage(w,id,bubble,target);m.source=mode==='compatible'?'model':'mock';}save();render();}
  else $('status').textContent='The character chose silence.';
 }catch(e){$('status').textContent=e.message;}finally{pending=false;updateActions();}
};

function renderSimulation(){
 const w=current(),s=simInit(w),sel=$('simactor'),prev=sel.value;
 $('simclock').textContent=new Date(s.now).toISOString()+' · '+(s.paused?'Paused':s.mode);
 $('clockmode').value=s.mode;$('clockpause').checked=s.paused;
 sel.replaceChildren();w.characters.forEach(c=>opt(sel,c.id,c.name));
 if([...sel.options].some(o=>o.value===prev))sel.value=prev;
 loadActor();renderPlanning();
 $('actorstates').textContent=w.characters.map(c=>c.name+': '+availability(w,c.id).state).join(' · ');
 $('simqueue').textContent='Pending '+s.jobs.filter(j=>j.status==='pending').length+' · Running '+s.jobs.filter(j=>j.status==='running').length+' · Scheduled events '+s.events.filter(e=>e.status==='pending').length;
 updateActions();
 $('simlog').replaceChildren();for(const l of s.log.slice(-8).reverse()){const p=document.createElement('p');p.textContent=new Date(l.worldTime).toISOString()+' '+l.kind+' '+l.detail;$('simlog').append(p);}
}
function fmtMinute(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
function loadActor(){const cfg=simInit(current()).actors[$('simactor').value];$('actorenabled').checked=!!cfg?.enabled;$('actorwindows').value=(cfg?.windows||[]).map(w=>fmtMinute(w.start)+'-'+fmtMinute(w.end)+' '+w.state+' '+w.label).join('\n');}
function parseWindows(raw){return raw.split('\n').filter(x=>x.trim()).map(line=>{const m=line.trim().match(/^(\d\d):(\d\d)-(\d\d):(\d\d)\s+(available|busy|asleep)(?:\s+(.*))?$/);if(!m||+m[1]>23||+m[2]>59||+m[3]>23||+m[4]>59)throw Error('Use HH:MM-HH:MM available/busy/asleep label');return {start:+m[1]*60+ +m[2],end:+m[3]*60+ +m[4],state:m[5],label:m[6]||''};});}
$('simactor').onchange=()=>{planDraft=null;loadActor();renderPlanning();};
$('clockform').onsubmit=e=>{e.preventDefault();perform(()=>{const w=current();advanceClock(w);setClock(w,{mode:$('clockmode').value,paused:$('clockpause').checked});});};
$('advanceform').onsubmit=e=>{e.preventDefault();perform(()=>{const w=current();if(simInit(w).mode!=='manual')throw Error('Select manual clock first');advanceClock(w,{minutes:Number($('advance').value)});});};
$('actorform').onsubmit=e=>{e.preventDefault();perform(()=>actorConfig(current(),$('simactor').value,{enabled:$('actorenabled').checked,windows:parseWindows($('actorwindows').value)}));};
$('eventform').onsubmit=e=>{e.preventDefault();perform(()=>{const w=current(),delay=Number($('eventdelay').value);if(!Number.isInteger(delay)||delay<0||delay>1440)throw Error('Invalid delay');advanceClock(w);addEvent(w,{text:$('eventtext').value,due:simInit(w).now+delay*60000});e.target.reset();});};
$('simclear').onclick=()=>perform(()=>clearFinished(current()));
async function runSimulation(automatic=false){
 if(!providerReady||pending||simRunning||planningBusy||document.hidden)return;
 const w=current(),s=simInit(w);if(s.paused)return;
 if(automatic&&mode==='compatible'){$('simauto').checked=false;return;}
 if(mode==='compatible'&&!confirm('Run at most two character decisions (up to four model requests). Public events and selected character context will be sent to the configured provider and may incur charges.'))return;
 simRunning=true;$('simtick').disabled=true;$('reply').disabled=true;
 try{
  advanceClock(w);refreshPlanning(w,(data,id)=>addEvent(w,routeOpportunity(w,data),id));save();
  for(let i=0;i<2;i++){
   if(current()!==w||s.paused||document.hidden)break;
   const task=takeJob(w);if(!task){save();break;}save();
   const id=task.job.actorId,target=task.job.room,source=languageContext(w,id,target),snapshot=JSON.stringify(source),ctx=simulationContext(source,task);
   try{
    let turn;
    if(mode==='offline'||mode==='mock'){turn=task.event.kind==='personal-opportunity'?{action:'silent',bubbles:[]}:task.event.kind==='world'?{action:'reply',bubbles:['[Mock] '+source.character.name+' noticed a public item.']}:mockTurn(ctx);}
    else{const r=await fetch('/api/reply',{method:'POST',headers:{'Content-Type':'application/json','X-DL-Model-Consent':'confirmed'},body:JSON.stringify(ctx)});const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed');turn=validateTurn(data);}
    if(current()!==w||s.paused||document.hidden||availability(w,id).state!=='available'||availability(w,id).label!==task.activity||JSON.stringify(languageContext(w,id,target))!==snapshot||s.now!==task.worldTime){finishJob(w,task.job.id,'stale');save();continue;}
    if(finishJob(w,task.job.id,turn.action==='reply'?'spoken':'silent')&&turn.action==='reply'){
     for(const bubble of turn.bubbles){const m=addMessage(w,id,bubble,target);m.source=mode==='compatible'?'model':'mock';m.worldTime=new Date(task.worldTime).toISOString();m.simEventId=task.event.id;}
    }
   }catch(e){finishJob(w,task.job.id,'failed');$('status').textContent=e.message;}
   save();render();
  }
 }finally{simRunning=false;save();render();}
}

function planLines(blocks){return blocks.map(b=>fmtMinute(b.start)+'-'+fmtMinute(b.end)+' '+b.state+' '+b.label).join('\n');}
function parsePlan(raw){return validateBlocks(raw.split('\n').filter(s=>s.trim()).map(line=>{const m=line.trim().match(/^(\d\d):(\d\d)-(\d\d):(\d\d)\s+(available|busy|asleep)(?:\s+(.*))?$/);if(!m||+m[1]>23||+m[2]>59||+m[3]>24||+m[4]>59||(+m[3]===24&&+m[4]!==0))throw Error('Use HH:MM-HH:MM state label (end may be 24:00)');return {start:+m[1]*60+ +m[2],end:+m[3]*60+ +m[4],state:m[5],label:m[6]||''};}));}
function renderPlanning(){
 const w=current(),id=$('simactor').value,p=planning(w),settings=p.settings[id],row=getDay(w,id),date=dayKey(w.sim.now);
 $('planauto').checked=!!settings?.auto;$('planopportunity').checked=!!settings?.opportunity;
 const validDraft=planDraft&&planDraft.worldId===w.id&&planDraft.actorId===id&&planDraft.date===date;
 $('planmeta').textContent=date+' UTC · '+(row?'Saved plan v'+row.revision+' ('+row.source+')':'No plan today')+(validDraft?' · Unapplied proposal':'');
 $('planblocks').value=validDraft?planLines(planDraft.blocks):row?planLines(row.blocks):'';
 $('planai').disabled=planningBusy||!id;$('planapply').disabled=planningBusy||!id;
 const list=$('repeatList');list.replaceChildren();for(const r of p.recurrences.filter(x=>x.enabled)){const item=document.createElement('p'),b=document.createElement('button');item.textContent=fmtMinute(r.minute)+' UTC · '+r.text+' ';b.textContent='Disable';b.type='button';b.onclick=()=>perform(()=>disableRecurrence(w,r.id));item.append(b);list.append(item);}
}
$('planform').onsubmit=e=>{e.preventDefault();perform(()=>planSettings(current(),$('simactor').value,{auto:$('planauto').checked,opportunity:$('planopportunity').checked}));};
$('planlocal').onclick=()=>perform(()=>{const w=current();advanceClock(w);applyDay(w,$('simactor').value,[],{source:'local-template',reason:'Requested local plan'});planDraft=null;});
$('planapply').onclick=()=>perform(()=>{const w=current(),id=$('simactor').value,raw=$('planblocks').value;advanceClock(w);const src=planDraft&&planDraft.worldId===w.id&&planDraft.actorId===id&&planDraft.date===dayKey(w.sim.now)&&planLines(planDraft.blocks)===raw?'model-proposal':'author';applyDay(w,id,parsePlan(raw),{source:src,reason:'Explicit author application'});planDraft=null;});
$('planai').onclick=async()=>{
 if(!providerReady||pending||simRunning||planningBusy)return;
 const w=current(),id=$('simactor').value,c=w.characters.find(x=>x.id===id),cfg=simInit(w).actors[id];if(!c||!cfg?.enabled){$('status').textContent='Enable this actor first';return;}
 if(mode!=='compatible'){$('status').textContent='AI proposals require a configured model. Local plans are free.';return;}
 if(!confirm('Send selected fictional character profile and routine to configured model for one paid request? This produces a proposal only.'))return;
 advanceClock(w);const date=dayKey(w.sim.now),routine=JSON.stringify(cfg.windows),minute=dayMinute(w.sim.now);
 planningBusy=true;$('planai').disabled=true;updateActions();
 try{const r=await fetch('./api/plan',{method:'POST',headers:{'Content-Type':'application/json','X-DL-Model-Consent':'confirmed'},body:JSON.stringify({name:c.name,description:c.description,date,minute,routine:draftDay(cfg.windows).filter(b=>b.label!=='Unscheduled'&&!b.label.endsWith('(planned)'))})});const data=await r.json();if(!r.ok)throw Error(data.error||'Plan request failed');
  if(current()!==w||$('simactor').value!==id||dayKey(w.sim.now)!==date||JSON.stringify(w.sim.actors[id]?.windows)!==routine)throw Error('Plan context changed');
  planDraft={worldId:w.id,actorId:id,date,blocks:validateBlocks(data.blocks)};$('status').textContent='Proposal ready. Review before applying.';
 }catch(e){$('status').textContent=e.message;}finally{planningBusy=false;renderPlanning();updateActions();}
};
$('repeatForm').onsubmit=e=>{e.preventDefault();perform(()=>{const w=current();advanceClock(w);const [h,m]=$('repeatTime').value.split(':').map(Number);const days={daily:[0,1,2,3,4,5,6],weekdays:[1,2,3,4,5],weekend:[0,6]}[$('repeatDays').value];addRecurrence(w,{text:$('repeatText').value,minute:h*60+m,days});e.target.reset();});};

$('simtick').onclick=()=>runSimulation(false);
setInterval(()=>{if($('simauto').checked&&!document.hidden&&mode!=='compatible'&&simInit(current()).mode==='real')runSimulation(true);},30000);


function renderSocial(){
 const w=current(),s=social(w),a=$('socialFrom'),b=$('socialTo'),pa=a.value,pb=b.value;
 for(const sel of [a,b]){sel.replaceChildren();w.characters.forEach(c=>opt(sel,c.id,c.name));}
 if([...a.options].some(o=>o.value===pa))a.value=pa;if([...b.options].some(o=>o.value===pb))b.value=pb;else if(b.options.length>1)b.selectedIndex=1;
 renderRelationship();
 const list=$('pairList');list.replaceChildren();
 for(const p of s.pairs){const button=document.createElement('button');button.type='button';button.textContent=p.members.map(id=>w.characters.find(c=>c.id===id)?.name||'?').join(' ↔ ');button.onclick=()=>{room=p.id;render();};list.append(button);}
}
function renderRelationship(){
 const w=current(),from=$('socialFrom').value,to=$('socialTo').value;
 $('relationshipNote').value=(social(w).relationships||[]).find(r=>r.from===from&&r.to===to)?.note||'';
 const route=(social(w).routes||[]).find(r=>r.actorId===from)?.room;
 $('routeNote').textContent='Initiative target: '+(route?(pairFor(w,route)?.members.filter(id=>id!==from).map(id=>w.characters.find(c=>c.id===id)?.name).join('')||'Unavailable'):'Group chat');
}
$('socialFrom').onchange=renderRelationship;$('socialTo').onchange=renderRelationship;
$('relationshipForm').onsubmit=e=>{e.preventDefault();perform(()=>{const w=current(),a=$('socialFrom').value,b=$('socialTo').value;openPair(w,a,b);setRelationship(w,a,b,$('relationshipNote').value);});};
$('routePair').onclick=()=>perform(()=>{const w=current(),a=$('socialFrom').value,b=$('socialTo').value;setRoute(w,a,openPair(w,a,b).id);});
$('routeGroup').onclick=()=>perform(()=>setRoute(current(),$('socialFrom').value,'group'));


function renderTemplateControls(){
 const w=current(),s=$('templateCharacter'),prev=s.value;s.replaceChildren();
 w.characters.forEach(c=>opt(s,c.id,c.name));if([...s.options].some(o=>o.value===prev))s.value=prev;
 $('worldPremise').value=w.premise||'';loadTemplateStyle();
}
function loadTemplateStyle(){const c=current().characters.find(c=>c.id===$('templateCharacter').value);$('characterStyle').value=c?.style||'';}
$('templateCharacter').onchange=loadTemplateStyle;
$('premiseSave').onclick=()=>perform(()=>{current().premise=$('worldPremise').value.trim().slice(0,4000);});
$('styleSave').onclick=()=>perform(()=>{const c=current().characters.find(c=>c.id===$('templateCharacter').value);if(!c)throw Error('Select a character');c.style=$('characterStyle').value.trim().slice(0,1000);});
$('templatePrepare').onclick=()=>{try{
 const kind=$('templateKind').value,t=exportTemplate(current(),{kind,characterId:$('templateCharacter').value,metadata:{title:$('templateTitle').value,author:$('templateAuthor').value,license:$('templateLicense').value}});
 $('templateText').value=JSON.stringify(t,null,2);$('templateStatus').textContent='Preview created locally. Review every field before sharing.';
}catch(e){$('templateStatus').textContent=e.message;}};
$('templateFile').onchange=async()=>{const f=$('templateFile').files[0];if(!f)return;try{if(f.size>512*1024)throw Error('File exceeds 512 KiB');const t=parseTemplate(await f.text());$('templateText').value=JSON.stringify(t,null,2);$('templateStatus').textContent='Valid template loaded. Nothing imported yet.';}catch(e){$('templateStatus').textContent=e.message;}finally{$('templateFile').value='';}};
$('templateDownload').onclick=()=>{try{const t=parseTemplate($('templateText').value);if(!confirm('Share only reviewed fictional design material. Names, descriptions, relationship notes and schedules may contain private information. Download this exact validated template?'))return;const url=URL.createObjectURL(new Blob([JSON.stringify(t,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='dimension-letters-'+t.kind+'-template.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$('templateStatus').textContent=e.message;}};
$('templateImport').onclick=()=>{try{
 if(pending||simRunning||planningBusy)throw Error('Wait until the current operation finishes');
 const t=parseTemplate($('templateText').value);
 if(!confirm(t.kind==='world'?'Create a new paused world with '+t.characters.length+' characters? Existing worlds stay unchanged.':'Add this character to the current world? It will be disabled for autonomous simulation.'))return;
 if(t.kind==='world'){
  if(state.worlds.length>=50)throw Error('World limit reached');
  const reserved=state.worlds.flatMap(w=>[w.id,...w.characters.map(c=>c.id),...(w.social?.pairs||[]).map(p=>p.id)]);
  const w=instantiateWorld(t,{reserved});state.worlds.push(w);state.active=w.id;room='group';$('simauto').checked=false;
 }else{const w=current(),x=instantiateCharacter(t,w);simInit(w);w.characters.push(x.character);w.sim.actors[x.character.id]=x.actor;}
 save();render();$('templateStatus').textContent='Template imported locally. No model calls made.';
}catch(e){$('templateStatus').textContent=e.message;}};

$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='dimension-letters-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};render();save();
