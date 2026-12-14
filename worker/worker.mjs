import {pluginEvents,validatePlugins} from "../plugins/registry.mjs";
import {simInit,advanceClock,addEvent,takeJob,finishJob,recoverJobs,clearFinished} from '../simulation.mjs';
import {refreshPlanning} from '../planning.mjs';
import {routeOpportunity} from '../social.mjs';
import {addMessage} from '../core.mjs';
import {validateEnvelope,nextWorldOrder,mockScheduledTurn} from './protocol.mjs';

// No network or model calls. A tick mutates a clone; caller persists the whole result atomically.
export function tickSnapshot(input,{wall=Date.now(),budget=2,plugins={schema:1,plugins:[]}}={}){
 validateEnvelope(input);const extensions=validatePlugins(plugins);
 if(!Number.isSafeInteger(wall)||wall<0||!Number.isInteger(budget)||budget<1||budget>10)throw Error('Invalid tick parameters');
 const doc=structuredClone(input),stats={worlds:0,decisions:0,messages:0,silent:0};
 const worlds=nextWorldOrder(doc.selected,doc.revision).map(id=>doc.state.worlds.find(w=>w.id===id));
 for(const w of worlds){
  const s=simInit(w,wall);recoverJobs(w);
  if(s.paused||s.mode!=='real')continue;
  advanceClock(w,{wall});clearFinished(w);
  refreshPlanning(w,(data,id)=>addEvent(w,routeOpportunity(w,data),id));
  pluginEvents(w,extensions,(data,id)=>addEvent(w,data,id));
  stats.worlds++;
 }
 // At most one decision per world per pass, rotating the initial world by revision.
 while(stats.decisions<budget){
  let progress=false;
  for(const w of worlds){
   if(stats.decisions>=budget)break;
   if(w.sim.paused||w.sim.mode!=='real')continue;
   const task=takeJob(w);if(!task)continue;
   const character=w.characters.find(c=>c.id===task.job.actorId);
   const turn=mockScheduledTurn(task,character);
   if(turn.action==='reply'){
    for(const bubble of turn.bubbles){
     const id='worker:'+JSON.stringify([task.job.id,stats.messages]);
     // An existing message indicates this opportunity was already delivered.
     if(w.messages.some(m=>m.simJobId===task.job.id))break;
     const m=addMessage(w,character.id,bubble,task.job.room,new Date(wall).toISOString(),id);
     m.source='mock';m.worldTime=new Date(task.worldTime).toISOString();m.simEventId=task.event.id;m.simJobId=task.job.id;stats.messages++;
    }
   }else stats.silent++;
   finishJob(w,task.job.id,turn.action==='reply'?'spoken':'silent');
   stats.decisions++;progress=true;
  }
  if(!progress)break;
 }
 doc.revision++;doc.lastTick={at:new Date(wall).toISOString(),...stats};return doc;
}
