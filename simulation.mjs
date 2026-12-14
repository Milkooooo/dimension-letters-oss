import {pairFor,canSpeak} from './social.mjs';
import {plannedAvailability} from "./planning.mjs";

export function simInit(world,now=Date.now()){
 if(!Number.isSafeInteger(now)||now<0)throw Error("Invalid clock");
 world.sim??={now,mode:"real",lastWall:now,paused:false,actors:{},events:[],jobs:[],log:[]};
 return world.sim;
}

export function simLog(s,kind,detail){
 s.log.push({kind,detail,worldTime:s.now,recordedAt:new Date().toISOString()});
 if(s.log.length>300)s.log.splice(0,s.log.length-300);
}

export function actorConfig(world,id,{enabled,windows=[]}){
 if(!world.characters.some(c=>c.id===id)||typeof enabled!=="boolean"||!Array.isArray(windows)||windows.length>24)throw Error("Invalid actor configuration");
 const valid=windows.map(w=>{
  if(!Number.isInteger(w.start)||!Number.isInteger(w.end)||w.start<0||w.start>=1440||w.end<0||w.end>=1440||w.start===w.end||!["available","busy","asleep"].includes(w.state)||typeof w.label!=="string"||w.label.length>100)throw Error("Invalid schedule window");
  return {...w,label:w.label.trim()};
 });
 const minuteSet=new Set();
 for(const w of valid)for(let m=w.start;m!==w.end;m=(m+1)%1440){if(minuteSet.has(m))throw Error("Overlapping daily schedule");minuteSet.add(m);}
 simInit(world).actors[id]={enabled,windows:valid};
}

export function availability(world,id,at=simInit(world).now){
 const cfg=simInit(world).actors[id];if(!cfg?.enabled)return {state:"disabled",label:""};
 const m=Math.floor(at/60000)%1440;
 const w=cfg.windows.find(x=>x.start<x.end?m>=x.start&&m<x.end:m>=x.start||m<x.end);
 return w?{state:w.state,label:w.label}:plannedAvailability(world,id,at)??{state:"available",label:""};
}

export function setClock(world,{mode,paused},wall=Date.now()){
 const s=simInit(world,wall);
 if(!["real","manual"].includes(mode)||typeof paused!=="boolean"||!Number.isSafeInteger(wall)||wall<0)throw Error("Invalid clock settings");
 s.mode=mode;s.paused=paused;s.lastWall=wall;
}

export function advanceClock(world,{wall=Date.now(),minutes=0}={}){
 const s=simInit(world,wall);
 if(!Number.isSafeInteger(wall)||wall<0||!Number.isInteger(minutes)||minutes<0||minutes>1440)throw Error("Invalid clock advance");
 if(s.paused){s.lastWall=Math.max(s.lastWall,wall);return s.now;}
 if(s.mode==="real"){const elapsed=Math.max(0,wall-s.lastWall);s.now+=elapsed;s.lastWall=Math.max(s.lastWall,wall);}
 else{s.now+=minutes*60000;s.lastWall=Math.max(s.lastWall,wall);}
 return s.now;
}

export function addEvent(world,{text,due,kind="world",sourceId=null,actorId=null,recurrenceId=null,room="group"},id=crypto.randomUUID()){
 const s=simInit(world);
 if(typeof id!=="string"||!id||typeof text!=="string"||!text.trim()||text.length>500||!Number.isSafeInteger(due)||due<s.now||!["world","group-message","personal-opportunity"].includes(kind))throw Error("Invalid event");
 if(room!=="group"&&(kind!=="personal-opportunity"||!pairFor(world,room)?.members.includes(actorId)))throw Error("Invalid private opportunity");
 if(kind==="personal-opportunity"&&(!actorId||!world.characters.some(c=>c.id===actorId)))throw Error("Invalid personal opportunity");
 if(kind==="group-message"&&(!sourceId||!world.messages.some(m=>m.id===sourceId&&m.sender==="user"&&m.room==="group")))throw Error("Invalid group source");
 if(s.events.some(e=>e.id===id||kind==="group-message"&&e.kind===kind&&e.sourceId===sourceId))return null;
 if(s.events.length>=500)throw Error("Event limit reached; clear finished events");
 const e={id,text:text.trim(),due,kind,sourceId,actorId,recurrenceId,room,status:"pending",createdAt:new Date().toISOString()};
 s.events.push(e);simLog(s,"event-created",id);return e;
}

export function onGroupMessage(world,message){
 const s=simInit(world);
 if(message.sender!=="user"||message.room!=="group")return null;
 // A new player message supersedes pending replies to older player messages only.
 for(const e of s.events.filter(e=>e.kind==="group-message"&&e.sourceId!==message.id&&e.status==="pending"))e.status="cancelled";
 for(const j of s.jobs.filter(j=>["pending","running"].includes(j.status)&&s.events.some(e=>e.id===j.eventId&&e.kind==="group-message"&&e.sourceId!==message.id)))j.status="cancelled";
 if(!Object.values(s.actors).some(a=>a.enabled))return null;
 return addEvent(world,{text:message.text.slice(0,500),due:s.now,kind:"group-message",sourceId:message.id},"msg:"+message.id);
}

export function populateJobs(world){
 const s=simInit(world);if(s.paused)return;
 for(const j of s.jobs)if(j.status==="pending"&&s.now>j.expires){j.status="expired";simLog(s,"expired",j.id);}
 const enabled=world.characters.filter(c=>s.actors[c.id]?.enabled).map(c=>c.id);
 for(const e of s.events.filter(e=>e.status==="pending"&&e.due<=s.now).sort((a,b)=>a.due-b.due||a.id.localeCompare(b.id))){
  if(s.now>e.due+2*3600000){e.status="expired";simLog(s,"event-expired",e.id);continue;}
  const candidates=e.kind==="personal-opportunity"?enabled.filter(id=>id===e.actorId):enabled;
  if(!candidates.length){e.status="processed";continue;}
  if(s.jobs.length+candidates.length>2000)break;
  // Rotate the starting candidate by event index to avoid a fixed first speaker.
  const offset=s.events.indexOf(e)%candidates.length;
  for(const id of [...candidates.slice(offset),...candidates.slice(0,offset)]){
   const key=JSON.stringify([e.id,id]);
   if(!s.jobs.some(j=>j.id===key))s.jobs.push({id:key,eventId:e.id,actorId:id,room:e.room||"group",status:"pending",expires:e.due+2*3600000});
  }
  e.status="processed";simLog(s,"event-processed",e.id);
 }
}

export function takeJob(world){
 const s=simInit(world);if(s.paused||s.jobs.some(j=>j.status==="running"))return null;
 populateJobs(world);
 const j=s.jobs.find(j=>j.status==="pending"&&canSpeak(world,j.actorId,j.room)&&availability(world,j.actorId).state==="available");
 if(!j)return null;
 const e=s.events.find(e=>e.id===j.eventId);if(!e||e.status==="cancelled"){j.status="cancelled";return null;}
 j.status="running";simLog(s,"job-started",j.id);return {job:{...j},event:{...e},worldTime:s.now,activity:availability(world,j.actorId).label};
}

export function finishJob(world,id,status){
 const s=simInit(world),j=s.jobs.find(j=>j.id===id);
 if(!j||j.status!=="running")return false;
 if(!["spoken","silent","stale","failed"].includes(status))throw Error("Invalid terminal state");
 j.status=status;simLog(s,"job-"+status,id);return true;
}

export function recoverJobs(world){
 const s=simInit(world);for(const j of s.jobs.filter(j=>j.status==="running")){j.status="interrupted";simLog(s,"job-interrupted",j.id);}
}

export function clearFinished(world){
 const s=simInit(world);
 s.jobs=s.jobs.filter(j=>["pending","running"].includes(j.status));
 const keep=new Set(s.jobs.map(j=>j.eventId));
 s.events=s.events.filter(e=>e.status==="pending"||keep.has(e.id));
}

export function simulationContext(ctx,job){
 return {...ctx,simulation:{worldTime:new Date(job.worldTime).toISOString(),activity:job.activity,trigger:job.event.kind,publicEvent:job.event.text,occurredAt:new Date(job.event.due).toISOString()}};
}
