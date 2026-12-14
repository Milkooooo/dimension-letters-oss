import test from 'node:test';import assert from 'node:assert/strict';import {createWorld,addCharacter,addMessage,demoReply} from './core.mjs';
test('worlds are isolated',()=>{const a=createWorld('a','a'),b=createWorld('b','b');addMessage(a,'user','hello','group','2026-01-01','m');assert.equal(b.messages.length,0);});
test('private and group rooms stay distinct',()=>{const w=createWorld('x','w');addCharacter(w,'A','demo','a');addCharacter(w,'B','demo','b');addMessage(w,'user','private','a','2026-01-01','m');assert.throws(()=>addMessage(w,'b','bad','a'));assert.equal(w.messages.filter(m=>m.room==='group').length,0);});
test('reject blank content and unknown roles',()=>{const w=createWorld('x','w');assert.throws(()=>addMessage(w,'user',' '));assert.throws(()=>addMessage(w,'fake','hi'));});
test('mock reply is visibly marked',()=>{const w=createWorld('x','w');addCharacter(w,'A','demo','a');assert.match(demoReply(w,'a','group').text,/Local demo/);});
