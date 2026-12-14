import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('.',import.meta.url));
async function listen(server){
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 return server.address().port;
}
async function close(server){if(server.listening)await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
async function launch(env){
 const probe=http.createServer(),port=await listen(probe);await close(probe);
 const origin='http://127.0.0.1:'+port;
 const childEnv={...process.env};for(const k of Object.keys(childEnv))if(k.startsWith('DL_'))delete childEnv[k];
 const child=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...childEnv,PORT:String(port),...env},stdio:['ignore','pipe','pipe']});
 let logs='';child.stdout.on('data',x=>{logs+=x;});child.stderr.on('data',x=>{logs+=x;});
 const stop=async()=>{if(child.exitCode===null&&child.signalCode===null){const exit=once(child,'exit');child.kill();await exit;}};
 try{
  for(let i=0;i<100;i++){
   if(child.exitCode!==null)throw Error('Server exited: '+logs);
   try{const r=await fetch(origin+'/api/status',{signal:AbortSignal.timeout(200)});if(r.ok)return {origin,stop};}catch{}
   await delay(30);
  }
  throw Error('Server did not start: '+logs);
 }catch(e){await stop();throw e;}
}
const context={world:'Fictional workshop',character:{name:'Ari',description:'Archivist'},room:'group',memories:[],history:[{speaker:'User',text:'Hello'}]};
function reply(origin,headers={},body=context){return fetch(origin+'/api/reply',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});}
test('compatible HTTP endpoint rejects unconfirmed requests before reaching local fake provider',{timeout:20000},async()=>{
 let calls=0;const upstream=http.createServer(async(req,res)=>{for await(const chunk of req){}calls++;res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({action:'reply',bubbles:['Hello from fake provider']})}}]}));});
 const port=await listen(upstream);let app;
 try{
  app=await launch({DL_PROVIDER:'compatible',DL_MODEL:'local-test',DL_API_URL:'http://127.0.0.1:'+port+'/v1/chat/completions'});
  const {origin}=app;
  assert.equal((await reply(origin)).status,403);
  assert.equal((await reply(origin,{'X-DL-Model-Consent':'confirmed',Origin:'https://example.invalid'})).status,403);
  assert.equal((await reply(origin,{'X-DL-Model-Consent':'confirmed','Content-Type':'text/plain'})).status,403);
  assert.equal((await reply(origin,{'X-DL-Model-Consent':'confirmed'},{})).status,400);
  assert.equal(calls,0);
  const r=await reply(origin,{'X-DL-Model-Consent':'confirmed'});assert.equal(r.status,200);assert.equal((await r.json()).bubbles[0],'Hello from fake provider');assert.equal(calls,2);
  assert.equal((await fetch(origin+'/.env')).status,404);
  assert.equal((await fetch(origin+'/worker/store.mjs')).status,404);
  const page=await fetch(origin+'/');assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/connect-src 'self'/);
 }finally{if(app)await app.stop();await close(upstream);}
});
test('mock HTTP endpoint needs no paid confirmation and remains labeled',{timeout:15000},async()=>{
 const app=await launch({DL_PROVIDER:'mock'});
 try{const r=await reply(app.origin);assert.equal(r.status,200);assert.match((await r.json()).bubbles[0],/Mock/);assert.equal((await reply(app.origin,{},{})).status,400);}finally{await app.stop();}
});
