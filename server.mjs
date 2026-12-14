import http from 'node:http';
import {requestPolicy} from './request-policy.mjs';
import {readFile} from 'node:fs/promises';
import {validateExamples,validateTurn,mockTurn,generateTurn} from './language.mjs';
import {validateBlocks,planPrompt} from './planning.mjs';
import {loadPlugins} from './plugins/load.mjs';
import {reviewSignals} from './plugins/registry.mjs';
const plugins=await loadPlugins(process.env.DL_PLUGIN_FILE);
const reviewEnabled=process.env.DL_LANGUAGE_REVIEW!=='0';
const port=Number(process.env.PORT||8000);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid PORT');
const host='127.0.0.1', origin='http://'+host+':'+port;
const provider=process.env.DL_PROVIDER||'mock';
const model=process.env.DL_MODEL;
const endpoint=new URL(process.env.DL_API_URL||'https://api.openai.com/v1/chat/completions');
if(!['mock','compatible'].includes(provider))throw Error('Invalid DL_PROVIDER');
if(provider==='compatible'&&(!model||(!['https:'].includes(endpoint.protocol)&&!(endpoint.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname)))||endpoint.username||endpoint.password||endpoint.hash))throw Error('Set DL_MODEL and a valid HTTPS or loopback HTTP endpoint');
const assets={'/':'index.html','/index.html':'index.html','/app.mjs':'app.mjs','/core.mjs':'core.mjs','/engine.mjs':'engine.mjs','/language.mjs':'language.mjs','/feedback.mjs':'feedback.mjs','/simulation.mjs':'simulation.mjs','/planning.mjs':'planning.mjs','/social.mjs':'social.mjs','/templates.mjs':'templates.mjs','/style.css':'style.css','/ui.mjs':'ui.mjs','/templates/harbor-workshop.json':'templates/harbor-workshop.json'};
const types={json:'application/json; charset=utf-8',html:'text/html; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
function json(res,code,body){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));}
async function body(req){let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>512*1024)throw Error('Request too large');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
function safeContext(x){
 const valid=(s,n)=>typeof s==='string'&&s.length<=n;
 if(!x||!valid(x.world,4000)||!x.character||!valid(x.character.name,4000)||!valid(x.character.description,4000)||!['group','private'].includes(x.room)||!Array.isArray(x.memories)||x.memories.length>12||!x.memories.every(s=>valid(s,1000))||!Array.isArray(x.history)||x.history.length>20||!x.history.every(m=>m&&valid(m.speaker,4000)&&valid(m.text,4000)))throw Error('Invalid context');
 if(x.premise!==undefined&&!valid(x.premise,4000)||x.character.style!==undefined&&!valid(x.character.style,1000))throw Error('Invalid setting or style');
 let simulation;
 if(x.simulation!==undefined){const t=x.simulation;if(!t||!valid(t.worldTime,40)||!valid(t.occurredAt,40)||!valid(t.activity,100)||!valid(t.publicEvent,500)||!['world','group-message','personal-opportunity'].includes(t.trigger)||!Number.isFinite(Date.parse(t.worldTime))||!Number.isFinite(Date.parse(t.occurredAt))||Date.parse(t.occurredAt)>Date.parse(t.worldTime))throw Error('Invalid simulation context');simulation={worldTime:t.worldTime,occurredAt:t.occurredAt,activity:t.activity,publicEvent:t.publicEvent,trigger:t.trigger};}
 let social;
 if(x.social!==undefined){if(x.room!=='private'||!x.social||!valid(x.social.recipient,4000)||!valid(x.social.relationship,500))throw Error('Invalid social context');social={recipient:x.social.recipient,relationship:x.social.relationship};}
 return {...(social?{social}:{}),...(simulation?{simulation}:{}),world:x.world,...(x.premise?{premise:x.premise}:{}),character:{name:x.character.name,description:x.character.description,...(x.character.style?{style:x.character.style}:{})},room:x.room,examples:validateExamples(x.examples??[]),memories:x.memories,history:x.history.map(m=>({speaker:m.speaker,text:m.text}))};
}
let busy=false;
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
 if(req.headers.host!==host+':'+port)return json(res,403,{error:'Use '+origin});
 if(req.method==='GET'&&req.url==='/api/status')return json(res,200,{provider,reviewEnabled});
 if(req.method==='POST'&&['/api/reply','/api/plan'].includes(req.url)){
  const denial=requestPolicy({provider,origin:req.headers.origin,expectedOrigin:origin,contentType:req.headers['content-type'],consent:req.headers['x-dl-model-consent']});if(denial)return json(res,denial.status,{error:denial.error});
  if(busy)return json(res,429,{error:'A reply is already running'});
  busy=true;
  try{
   let ctx;try{const input=await body(req);if(req.url==='/api/plan'){const str=(x,n)=>typeof x==='string'&&x.length<=n;if(!input||!str(input.name,4000)||!str(input.description,4000)||!str(input.date,10)||!/^\d{4}-\d{2}-\d{2}$/.test(input.date)||!Number.isInteger(input.minute)||input.minute<0||input.minute>=1440)throw Error();ctx={name:input.name,description:input.description,date:input.date,minute:input.minute,routine:validateBlocks(input.routine)};}else ctx=safeContext(input);}catch{return json(res,400,{error:'Invalid or oversized context'});}
   if(provider==='mock')return json(res,200,req.url==='/api/plan'?{blocks:[]}:validateTurn(mockTurn(ctx)));
   const headers={'Content-Type':'application/json'};if(process.env.DL_API_KEY)headers.Authorization='Bearer '+process.env.DL_API_KEY;
   const complete=async messages=>{const upstream=await fetch(endpoint,{method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(30000),body:JSON.stringify({model,messages,response_format:{type:'json_object'}})});
   if(!upstream.ok)throw Error('Provider rejected request');
   const data=await upstream.json();
   return JSON.parse(data.choices?.[0]?.message?.content||'');};
   if(req.url==='/api/plan'){const proposal=await complete(planPrompt(ctx));return json(res,200,{blocks:validateBlocks(proposal?.blocks)});}
   return json(res,200,await generateTurn(ctx,complete,reviewEnabled,turn=>reviewSignals(plugins,turn)));
  }catch{return json(res,502,{error:'Model reply unavailable or invalid'});}finally{busy=false;}
 }
 if(req.method!=='GET'||!Object.hasOwn(assets,req.url))return json(res,404,{error:'Not found'});
 try{const file=assets[req.url],data=await readFile(new URL(file,import.meta.url));res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)],'Cache-Control':'no-store'});res.end(data);}catch{if(!res.headersSent)return json(res,500,{error:'Static asset unavailable'});res.end();}
});
server.listen(port,host,()=>console.log('Dimension Letters OSS 0.5.1 at '+origin+' ('+provider+')'));
