import {STORAGE_KEY,createWorld,addCharacter,addMessage,demoReply,initialState} from './core.mjs';
const $=id=>document.getElementById(id); let state; let room='group';
try { state=JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialState(); if(!Array.isArray(state.worlds)||!state.worlds.length||!state.worlds.every(w=>Array.isArray(w.characters)&&Array.isArray(w.messages))) state=initialState(); } catch {state=initialState();}
const current=()=>state.worlds.find(w=>w.id===state.active)||state.worlds[0];
const save=()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));$('status').textContent='已保存在本地';}catch{$('status').textContent='无法保存，建议导出数据。';}};
function opt(select,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);}
function render(){const w=current(); state.active=w.id; $('world').replaceChildren();state.worlds.forEach(x=>opt($('world'),x.id,x.name));$('world').value=w.id;
 $('room').replaceChildren();opt($('room'),'group','群聊 / Group');w.characters.forEach(c=>opt($('room'),c.id,c.name+' · 私聊'));if(room!=='group'&&!w.characters.some(c=>c.id===room))room='group';$('room').value=room;
 $('characters').replaceChildren();$('replychar').replaceChildren();for(const c of w.characters){const p=document.createElement('p');p.textContent=c.name+' · '+c.description;$('characters').append(p);if(room==='group'||room===c.id)opt($('replychar'),c.id,c.name);}
 $('reply').disabled=!$('replychar').options.length;$('messages').replaceChildren();for(const m of w.messages.filter(m=>m.room===room)){const el=document.createElement('article');el.className=m.sender==='user'?'mine':'';const meta=document.createElement('small');meta.textContent=(m.sender==='user'?'你 / You':w.characters.find(c=>c.id===m.sender)?.name||'Unknown')+' · '+new Date(m.time).toLocaleTimeString();const content=document.createElement('div');content.textContent=m.text;el.append(meta,content);$('messages').append(el);}$('messages').scrollTop=$('messages').scrollHeight;}
function perform(fn){try{fn();save();render();}catch(e){$('status').textContent=e.message;}}
$('world').onchange=()=>perform(()=>{state.active=$('world').value;room='group';});$('room').onchange=()=>{room=$('room').value;render();};
$('newworld').onsubmit=e=>{e.preventDefault();perform(()=>{const w=createWorld($('worldname').value);state.worlds.push(w);state.active=w.id;room='group';e.target.reset();});};
$('newchar').onsubmit=e=>{e.preventDefault();perform(()=>{addCharacter(current(),$('charname').value,$('description').value);e.target.reset();});};
$('send').onsubmit=e=>{e.preventDefault();perform(()=>{addMessage(current(),'user',$('message').value,room);e.target.reset();});};
$('reply').onclick=()=>perform(()=>demoReply(current(),$('replychar').value,room));
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='dimension-letters-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};render();save();
