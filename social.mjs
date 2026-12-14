export function social(world){return world.social??={pairs:[],relationships:[],routes:[]};}

export function pairFor(world,room){return (world.social?.pairs||[]).find(p=>p.id===room&&p.members.length===2&&p.members.every(id=>world.characters.some(c=>c.id===id)));}

export function openPair(world,a,b,id=crypto.randomUUID()){
 if(a===b||![a,b].every(id=>world.characters.some(c=>c.id===id))||typeof id!=="string"||!id||id==="group"||world.characters.some(c=>c.id===id))throw Error("Invalid character pair");
 const s=social(world),members=[a,b].sort();
 const existing=s.pairs.find(p=>p.members[0]===members[0]&&p.members[1]===members[1]);
 if(existing)return existing;
 if(s.pairs.length>=200||s.pairs.some(p=>p.id===id))throw Error("Pair limit or duplicate ID");
 const p={id,members};s.pairs.push(p);return p;
}

export function canSpeak(world,id,room){
 if(id==="user")return room==="group"||world.characters.some(c=>c.id===room);
 if(!world.characters.some(c=>c.id===id))return false;
 return room==="group"||room===id||!!pairFor(world,room)?.members.includes(id);
}

export function setRelationship(world,from,to,note){
 if(from===to||![from,to].every(id=>world.characters.some(c=>c.id===id))||typeof note!=="string"||note.length>500)throw Error("Invalid directed relationship");
 const s=social(world);s.relationships=s.relationships.filter(r=>!(r.from===from&&r.to===to));
 if(note.trim())s.relationships.push({from,to,note:note.trim()});
}

export function relationshipContext(world,id,room){
 const p=pairFor(world,room);if(!p||!p.members.includes(id))return null;
 const peer=p.members.find(x=>x!==id),c=world.characters.find(x=>x.id===peer);
 return {recipient:c.name,relationship:(world.social.relationships||[]).find(r=>r.from===id&&r.to===peer)?.note||""};
}

export function setRoute(world,id,room){
 if(!world.characters.some(c=>c.id===id)||room!=="group"&&!pairFor(world,room)?.members.includes(id))throw Error("Invalid autonomous route");
 const s=social(world);s.routes=s.routes.filter(r=>r.actorId!==id);if(room!=="group")s.routes.push({actorId:id,room});
}

export function routeOpportunity(world,data){
 if(data.kind!=="personal-opportunity")return data;
 const room=(world.social?.routes||[]).find(r=>r.actorId===data.actorId)?.room;
 if(!room||!pairFor(world,room)?.members.includes(data.actorId))return data;
 return {...data,room,text:"Optional opportunity to initiate a private conversation with the selected recipient. No event or commitment is implied."};
}
