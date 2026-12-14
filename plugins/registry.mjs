export function validatePlugins(input){
 const str=(x,max)=>typeof x==="string"&&x.trim().length>0&&x.length<=max;
 const slug=x=>typeof x==="string"&&/^[a-z][a-z0-9-]{0,39}$/.test(x);
 const keys=(obj,allowed)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).every(k=>allowed.includes(k));
 if(!keys(input,["schema","plugins"])||input.schema!==1||!Array.isArray(input.plugins)||input.plugins.length>20)throw Error("Invalid plugin bundle");
 const ids=new Set();
 const plugins=input.plugins.map(p=>{
  if(!keys(p,["id","version","name","enabled","permissions","rules","events"])||!slug(p.id)||ids.has(p.id)||!str(p.name,100)||typeof p.version!=="string"||!/^\d+\.\d+\.\d+$/.test(p.version)||typeof p.enabled!=="boolean"||!Array.isArray(p.permissions)||new Set(p.permissions).size!==p.permissions.length||p.permissions.some(x=>!["dialogue.review","world.public-event"].includes(x)))throw Error("Invalid plugin manifest");
  ids.add(p.id);
  const rules=p.rules??[],events=p.events??[];
  if(!Array.isArray(rules)||rules.length>20||!Array.isArray(events)||events.length>20||rules.length&&!p.permissions.includes("dialogue.review")||events.length&&!p.permissions.includes("world.public-event"))throw Error("Undeclared capability or excessive entries");
  const ruleIds=new Set(),eventIds=new Set();
  const cleanRules=rules.map(r=>{
   if(!keys(r,["id","kind","phrase","limit"])||!slug(r.id)||ruleIds.has(r.id)||!["phrase-present","bubble-count","total-length"].includes(r.kind))throw Error("Invalid dialogue rule");
   ruleIds.add(r.id);
   if(r.kind==="phrase-present"){if(!str(r.phrase,80)||r.limit!==undefined)throw Error("Invalid phrase rule");return {id:r.id,kind:r.kind,phrase:r.phrase};}
   const max=r.kind==="bubble-count"?6:3000;
   if(!Number.isInteger(r.limit)||r.limit<1||r.limit>max||r.phrase!==undefined)throw Error("Invalid limit rule");
   return {id:r.id,kind:r.kind,limit:r.limit};
  });
  const cleanEvents=events.map(e=>{
   if(!keys(e,["id","worldIds","minute","weekdays","text"])||!slug(e.id)||eventIds.has(e.id)||!Array.isArray(e.worldIds)||!e.worldIds.length||e.worldIds.length>50||new Set(e.worldIds).size!==e.worldIds.length||e.worldIds.some(x=>!str(x,128))||!Number.isInteger(e.minute)||e.minute<0||e.minute>=1440||!Array.isArray(e.weekdays)||!e.weekdays.length||new Set(e.weekdays).size!==e.weekdays.length||e.weekdays.some(d=>!Number.isInteger(d)||d<0||d>6)||!str(e.text,400))throw Error("Invalid public event");
   eventIds.add(e.id);return {id:e.id,worldIds:[...e.worldIds],minute:e.minute,weekdays:[...e.weekdays],text:e.text.trim()};
  });
  return {id:p.id,version:p.version,name:p.name,enabled:p.enabled,permissions:[...p.permissions],rules:cleanRules,events:cleanEvents};
 });
 return {schema:1,plugins};
}

export function reviewSignals(bundle,turn){
 if(turn.action!=="reply")return [];
 const out=[],text=turn.bubbles.join("\n").toLowerCase();
 for(const p of bundle.plugins.filter(p=>p.enabled&&p.permissions.includes("dialogue.review")))for(const r of p.rules){
  const hit=r.kind==="phrase-present"?text.includes(r.phrase.toLowerCase()):r.kind==="bubble-count"?turn.bubbles.length>r.limit:turn.bubbles.join("").length>r.limit;
  if(hit)out.push({plugin:p.id,rule:r.id,kind:r.kind});
 }
 return out.slice(0,40);
}

export function pluginEvents(world,bundle,enqueue){
 const s=world.sim;if(!s||s.paused||s.mode!=="real")return 0;
 const date=new Date(s.now).toISOString().slice(0,10),minute=Math.floor(s.now/60000)%1440,weekday=new Date(s.now).getUTCDay();
 world.pluginOccurrences??={};
 let count=0;
 for(const p of bundle.plugins.filter(p=>p.enabled&&p.permissions.includes("world.public-event")))for(const e of p.events){
  const key=p.id+":"+e.id;
  if(!e.worldIds.includes(world.id)||!e.weekdays.includes(weekday)||minute<e.minute||minute>e.minute+120||world.pluginOccurrences[key]===date||s.events.length>=500)continue;
  const id="plugin:"+key+":"+date;
  if(s.events.some(x=>x.id===id)){world.pluginOccurrences[key]=date;continue;}
  const added=enqueue({kind:"world",text:"Scheduled public item (not confirmed complete): "+e.text,due:s.now},id);
  if(added){world.pluginOccurrences[key]=date;count++;}
 }
 return count;
}
