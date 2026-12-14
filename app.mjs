import {STORAGE_KEY,createWorld,addCharacter,addMessage,demoReply,initialState} from './core.mjs';
import {remember,forget,contextFor} from './engine.mjs';
import {addExample,removeExample,selectExamples,validateTurn,mockTurn} from './language.mjs';
import {recordFeedback,feedbackExamples,clearFeedback} from './feedback.mjs';
const $=id=>document.getElementById(id); let state; let room='group'; let pending=false; let mode='offline'; let reviewEnabled=true;
try { state=JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialState(); if(!Array.isArray(state.worlds)||!state.worlds.length||!state.worlds.every(w=>Array.isArray(w.characters)&&Array.isArray(w.messages))) state=initialState(); } catch {state=initialState();}
const current=()=>state.worlds.find(w=>w.id===state.active)||state.worlds[0];
const save=()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));$('status').textContent='已保存在本地';}catch{$('status').textContent='无法保存，建议导出数据。';}};
function opt(select,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);}
function render(){const selected=$('replychar').value;const w=current(); state.active=w.id; $('world').replaceChildren();state.worlds.forEach(x=>opt($('world'),x.id,x.name));$('world').value=w.id;
 $('room').replaceChildren();opt($('room'),'group','群聊 / Group');w.characters.forEach(c=>opt($('room'),c.id,c.name+' · 私聊'));if(room!=='group'&&!w.characters.some(c=>c.id===room))room='group';$('room').value=room;
 $('characters').replaceChildren();$('replychar').replaceChildren();for(const c of w.characters){const p=document.createElement('p');p.textContent=c.name+' · '+c.description;$('characters').append(p);if(room==='group'||room===c.id)opt($('replychar'),c.id,c.name);}
 if([...$('replychar').options].some(o=>o.value===selected))$('replychar').value=selected;
 $('reply').disabled=pending||!$('replychar').options.length;$('messages').replaceChildren();for(const m of w.messages.filter(m=>m.room===room)){const el=document.createElement('article');el.className=m.sender==='user'?'mine':'';const meta=document.createElement('small');meta.textContent=(m.sender==='user'?'你 / You':w.characters.find(c=>c.id===m.sender)?.name||'Unknown')+' · '+new Date(m.time).toLocaleTimeString();const content=document.createElement('div');content.textContent=m.text;el.append(meta,content);$('messages').append(el);}$('messages').scrollTop=$('messages').scrollHeight;renderMemories();renderExamples();renderFeedback();}
function perform(fn){try{fn();save();render();}catch(e){$('status').textContent=e.message;}}
$('world').onchange=()=>perform(()=>{state.active=$('world').value;room='group';});$('room').onchange=()=>{room=$('room').value;render();};
$('newworld').onsubmit=e=>{e.preventDefault();perform(()=>{const w=createWorld($('worldname').value);state.worlds.push(w);state.active=w.id;room='group';e.target.reset();});};
$('newchar').onsubmit=e=>{e.preventDefault();perform(()=>{addCharacter(current(),$('charname').value,$('description').value);e.target.reset();});};
$('send').onsubmit=e=>{e.preventDefault();perform(()=>{addMessage(current(),'user',$('message').value,room);e.target.reset();});};
function renderMemories(){
 const w=current(),id=$('replychar').value, list=$('memorylist');list.replaceChildren();
 for(const m of (w.memories||[]).filter(m=>m.characterId===id&&m.room===room)){
  const p=document.createElement('p'),b=document.createElement('button');p.textContent=m.text+' ';b.textContent='删除';b.type='button';b.onclick=()=>perform(()=>forget(w,id,room,m.id));p.append(b);list.append(p);
 }
}
function renderExamples(){
 const w=current(),id=$('replychar').value,target=room,list=$('examplelist');list.replaceChildren();
 for(const e of (w.languageExamples||[]).filter(e=>e.characterId===id&&e.room===target)){
  const p=document.createElement('p'),b=document.createElement('button');p.textContent=e.situation+' | '+e.before+' → '+e.after+' '+e.note+' ';b.textContent='删除';b.type='button';b.onclick=()=>perform(()=>removeExample(w,id,target,e.id));p.append(b);list.append(p);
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
 const summary=document.createElement('p');summary.textContent='反馈记录：'+records.length+' · 当前有效授权语料：'+feedbackExamples(w,id,target).length;list.append(summary);
 for(const f of records.slice(-30).reverse()){const p=document.createElement('p');p.textContent='v'+f.revision+' '+f.action+' | '+f.before+' → '+f.after+(f.reason?' | '+f.reason:'')+(f.learn?' | 已授权检索':' | 未授权')+' | '+f.at;list.append(p);}
}
$('feedbacktarget').onchange=()=>{$('feedbackrevision').value='';$('feedbacklearn').checked=false;};
$('feedbackaction').onchange=()=>{if($('feedbackaction').value==='reject')$('feedbacklearn').checked=false;};
$('feedbackform').onsubmit=e=>{e.preventDefault();perform(()=>{recordFeedback(current(),$('replychar').value,room,$('feedbacktarget').value,{action:$('feedbackaction').value,revised:$('feedbackrevision').value,reason:$('feedbackreason').value,situation:$('feedbacksituation').value,learn:$('feedbacklearn').checked});e.target.reset();});};
$('feedbackclear').onclick=()=>{if(confirm('Delete feedback history and learning permissions for this character and conversation? Corrected chat messages will remain.'))perform(()=>clearFeedback(current(),$('replychar').value,room));};
$('replychar').onchange=()=>{renderMemories();renderExamples();renderFeedback();};
$('exampleform').onsubmit=e=>{e.preventDefault();perform(()=>{addExample(current(),$('replychar').value,room,{situation:$('situation').value,before:$('before').value,after:$('after').value,note:$('stylenote').value});e.target.reset();});};
$('memoryform').onsubmit=e=>{e.preventDefault();perform(()=>{remember(current(),$('replychar').value,room,$('memorytext').value);e.target.reset();});};
fetch('/api/status').then(r=>{if(!r.ok)throw Error();return r.json();}).then(x=>{mode=x.provider==='compatible'?'compatible':'mock';reviewEnabled=x.reviewEnabled!==false;$('provider').textContent=mode==='compatible'?'远程/本地兼容模型已配置 · 请求可能产生费用并发送所选上下文':'模拟模式 · 不调用 AI';}).catch(()=>{$('provider').textContent='离线模拟模式 · 启动 Node 服务以连接模型';});
$('reply').onclick=async()=>{
 if(pending)return;const w=current(),id=$('replychar').value,target=room;
 let ctx;try{ctx=languageContext(w,id,target);}catch(e){$('status').textContent=e.message;return;}
 if(mode==='compatible'&&!confirm('Send selected character, messages, memories and style examples to the configured provider? '+(reviewEnabled?'Up to two model requests. ':'One model request. ')+'This may incur charges.'))return;
 pending=true;$('reply').disabled=true;$('status').textContent='生成决策…';
 try{
  let decision;
  if(mode==='offline')decision=mockTurn(ctx);
  else{const r=await fetch('/api/reply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ctx)});const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed');decision=validateTurn(data);}
  if(current()!==w||room!==target||JSON.stringify(languageContext(w,id,target))!==JSON.stringify(ctx)){$('status').textContent='上下文已改变，忽略过期回复。';return;}
  if(decision.action==='reply'){for(const bubble of decision.bubbles){const m=addMessage(w,id,bubble,target);m.source=mode==='compatible'?'model':'mock';}save();render();}
  else $('status').textContent='角色选择暂时不回复。';
 }catch(e){$('status').textContent=e.message;}finally{pending=false;$('reply').disabled=!$('replychar').options.length;}
};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='dimension-letters-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};render();save();
