import {canSpeak} from './social.mjs';
export function recordFeedback(world,characterId,room,messageId,input,id=crypto.randomUUID(),now=new Date().toISOString()){
 if(!world.characters.some(c=>c.id===characterId)||!canSpeak(world,characterId,room))throw Error("Invalid feedback scope");
 const message=world.messages.find(m=>m.id===messageId&&m.room===room&&m.sender===characterId);
 if(!message)throw Error("Unknown character message in this scope");
 if(!["approve","revise","reject"].includes(input.action))throw Error("Invalid feedback action");
 const bounded=(s,max)=>{if(typeof s!=="string"||s.length>max)throw Error("Invalid feedback text");return s.trim();};
 const reason=bounded(input.reason??"",300),situation=bounded(input.situation??"",300);
 const previous=(world.authorFeedback||[]).filter(f=>f.messageId===messageId&&f.characterId===characterId&&f.room===room);
 const revised=input.action==="revise"?bounded(input.revised??"",2000):message.text;
 if(!revised.trim())throw Error("A correction cannot be empty");
 const original=previous[0]?.original??message.text;
 const learn=input.learn===true;
 if(learn&&(input.action==="reject"||message.source!=="model"||!situation||original.length>500||revised.length>500))throw Error("Learning requires a model message, approval or revision, a situation, and original/final wording of at most 500 characters");
 if((world.authorFeedback||[]).length>=1000)throw Error("Feedback log is full; export or delete old entries first");
 if((world.authorFeedback||[]).some(f=>f.id===id))throw Error("Duplicate feedback ID");
 const row={id,messageId,characterId,room,revision:previous.length+1,original,before:message.text,after:revised,action:input.action,reason,situation,learn,at:now,provenance:"author-feedback"};
 world.authorFeedback??=[];world.authorFeedback.push(row);
 if(input.action==="revise")message.text=revised;
 return row;
}

export function latestFeedback(world,characterId,room){
 const latest=new Map();
 for(const f of world.authorFeedback||[])if(f.characterId===characterId&&f.room===room)latest.set(f.messageId,f);
 return [...latest.values()];
}

export function feedbackExamples(world,characterId,room){
 return latestFeedback(world,characterId,room).filter(f=>f.learn&&f.action!=="reject"&&world.messages.some(m=>m.id===f.messageId&&m.sender===characterId&&m.room===room&&m.source==="model"&&m.text===f.after)).map(f=>({id:"feedback:"+f.id,characterId,room,situation:f.situation,before:f.original,after:f.after,note:f.reason,provenance:"user-curated"}));
}

export function clearFeedback(world,characterId,room){
 world.authorFeedback=(world.authorFeedback||[]).filter(f=>!(f.characterId===characterId&&f.room===room));
}
