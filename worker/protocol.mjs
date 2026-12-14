export function validateSnapshot(state){
 if(!state||!Array.isArray(state.worlds)||!state.worlds.length||state.worlds.length>50)throw Error("Invalid world collection");
 const ids=new Set();
 for(const w of state.worlds){
  if(!w||typeof w.id!=="string"||!w.id||ids.has(w.id)||typeof w.name!=="string"||!Array.isArray(w.characters)||w.characters.length>200||!Array.isArray(w.messages))throw Error("Invalid world");
  ids.add(w.id);const chars=new Set();
  for(const c of w.characters){if(!c||typeof c.id!=="string"||!c.id||c.id==="user"||c.id==="group"||chars.has(c.id)||typeof c.name!=="string"||typeof c.description!=="string")throw Error("Invalid character");chars.add(c.id);}
  if(w.sim&&(!Number.isSafeInteger(w.sim.now)||!Number.isSafeInteger(w.sim.lastWall)||!["real","manual"].includes(w.sim.mode)||typeof w.sim.paused!=="boolean"||!w.sim.actors||!Array.isArray(w.sim.events)||!Array.isArray(w.sim.jobs)||!Array.isArray(w.sim.log)))throw Error("Invalid simulation snapshot");
 }
 return state;
}

export function selectWorlds(state,selected){
 if(!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||selected.some(id=>!state.worlds.some(w=>w.id===id)))throw Error("Select explicit unique world IDs");
 return selected;
}

export function workerEnvelope(state,selected){
 return {schema:1,revision:0,state:validateSnapshot(state),selected:selectWorlds(state,selected),lastTick:null};
}

export function validateEnvelope(doc){
 if(!doc||doc.schema!==1||!Number.isSafeInteger(doc.revision)||doc.revision<0)throw Error("Invalid worker snapshot");
 validateSnapshot(doc.state);selectWorlds(doc.state,doc.selected);return doc;
}

export function nextWorldOrder(selected,revision){
 const offset=revision%selected.length;
 return [...selected.slice(offset),...selected.slice(0,offset)];
}

export function mockScheduledTurn(task,character){
 if(task.event.kind==="world")return {action:"reply",bubbles:["【Mock / simulated】 "+character.name+" noticed a scheduled public item."]};
 return {action:"silent",bubbles:[]};
}
