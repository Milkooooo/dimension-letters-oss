export function exact(obj,fields){
 if(!obj||typeof obj!=="object"||Array.isArray(obj)||Object.keys(obj).some(k=>!fields.includes(k)))throw Error("Unknown or invalid template field");
 return obj;
}

export function txt(value,max,required=false){
 if(typeof value!=="string"||value.length>max||required&&!value.trim())throw Error("Invalid template text");
 return value.trim();
}

export function list(value,max){
 if(!Array.isArray(value)||value.length>max)throw Error("Invalid template array");
 return value;
}

export function routine(input){
 const used=new Set();
 return list(input,24).map(w=>{
  exact(w,["start","end","state","label"]);
  if(!Number.isInteger(w.start)||!Number.isInteger(w.end)||w.start<0||w.start>=1440||w.end<0||w.end>=1440||w.start===w.end||!["available","busy","asleep"].includes(w.state))throw Error("Invalid schedule");
  for(let m=w.start;m!==w.end;m=(m+1)%1440){if(used.has(m))throw Error("Overlapping schedule");used.add(m);}
  return {start:w.start,end:w.end,state:w.state,label:txt(w.label,100)};
 });
}

export function profile(c){
 exact(c,["key","name","description","style","routine"]);
 if(typeof c.key!=="string"||!/^c[1-9][0-9]{0,2}$/.test(c.key))throw Error("Invalid template character key");
 return {key:c.key,name:txt(c.name,100,true),description:txt(c.description,4000,true),style:txt(c.style??"",1000),routine:routine(c.routine??[])};
}

export function validateTemplate(input){
 exact(input,["schema","kind","metadata","world","characters","pairs","relationships"]);
 if(input.schema!==1||!["world","character"].includes(input.kind))throw Error("Unsupported template schema or kind");
 const m=exact(input.metadata??{},["title","author","license","description"]);
 const metadata={title:txt(m.title??"",100),author:txt(m.author??"",100),license:txt(m.license??"",100),description:txt(m.description??"",1000)};
 const characters=list(input.characters,50).map(profile),ids=new Set(characters.map(c=>c.key));
 if(ids.size!==characters.length)throw Error("Duplicate character key");
 if(input.kind==="character"){
  if(characters.length!==1||input.world!==undefined||input.pairs!==undefined||input.relationships!==undefined)throw Error("Character template must contain exactly one character");
  return {schema:1,kind:"character",metadata,characters};
 }
 const world=exact(input.world,["name","premise"]);
 const keys=new Set();
 const pairs=list(input.pairs??[],200).map(p=>{
  exact(p,["a","b"]);
  if(p.a===p.b||!ids.has(p.a)||!ids.has(p.b))throw Error("Invalid pair");
  const key=[p.a,p.b].sort().join(":");if(keys.has(key))throw Error("Duplicate pair");keys.add(key);
  const [a,b]=[p.a,p.b].sort();return {a,b};
 });
 const directed=new Set();
 const relationships=list(input.relationships??[],400).map(r=>{
  exact(r,["from","to","note"]);
  if(!keys.has([r.from,r.to].sort().join(":"))||r.from===r.to)throw Error("Relationship requires a declared pair");
  const key=r.from+":"+r.to;if(directed.has(key))throw Error("Duplicate relationship");directed.add(key);
  return {from:r.from,to:r.to,note:txt(r.note,500,true)};
 });
 return {schema:1,kind:"world",metadata,world:{name:txt(world.name,100,true),premise:txt(world.premise??"",4000)},characters,pairs,relationships};
}

export function parseTemplate(raw){
 if(typeof raw!=="string"||raw.length>512*1024)throw Error("Template exceeds size limit");
 return validateTemplate(JSON.parse(raw));
}

export function exportProfile(world,c,key){
 return {key,name:c.name,description:c.description,style:c.style??"",routine:(world.sim?.actors?.[c.id]?.windows||[]).map(w=>({start:w.start,end:w.end,state:w.state,label:w.label}))};
}

export function exportTemplate(world,{kind="world",characterId,metadata={}}={}){
 if(kind==="character"){
  const c=world.characters.find(c=>c.id===characterId);if(!c)throw Error("Select a character");
  return validateTemplate({schema:1,kind,metadata,characters:[exportProfile(world,c,"c1")]});
 }
 if(kind!=="world")throw Error("Unknown template kind");
 const ids=new Map(world.characters.map((c,i)=>[c.id,"c"+(i+1)]));
 return validateTemplate({schema:1,kind,metadata,world:{name:world.name,premise:world.premise??""},characters:world.characters.map(c=>exportProfile(world,c,ids.get(c.id))),pairs:(world.social?.pairs||[]).map(p=>({a:ids.get(p.members[0]),b:ids.get(p.members[1])})),relationships:(world.social?.relationships||[]).map(r=>({from:ids.get(r.from),to:ids.get(r.to),note:r.note}))});
}

export function newId(factory,used){
 const id=factory();
 if(typeof id!=="string"||!/^[a-zA-Z0-9-]{1,128}$/.test(id)||used.has(id)||["user","group","constructor","prototype","__proto__"].includes(id))throw Error("Invalid or colliding generated ID");
 used.add(id);return id;
}

export function instantiateWorld(input,{now=Date.now(),idFactory=()=>crypto.randomUUID(),reserved=[]}={}){
 const t=validateTemplate(input);
 if(t.kind!=="world"||!Number.isSafeInteger(now)||now<0||now>8640000000000000)throw Error("Invalid world creation");
 const used=new Set(reserved),id=newId(idFactory,used),mapping=new Map(),actors={};
 const characters=t.characters.map(c=>{
  const id=newId(idFactory,used);mapping.set(c.key,id);actors[id]={enabled:false,windows:c.routine};
  return {id,name:c.name,description:c.description,style:c.style};
 });
 const pairs=t.pairs.map(p=>({id:newId(idFactory,used),members:[mapping.get(p.a),mapping.get(p.b)].sort()}));
 const relationships=t.relationships.map(r=>({from:mapping.get(r.from),to:mapping.get(r.to),note:r.note}));
 return {id,name:t.world.name,premise:t.world.premise,templateMetadata:t.metadata,characters,messages:[],social:{pairs,relationships,routes:[]},sim:{now,lastWall:now,mode:"real",paused:true,actors,events:[],jobs:[],log:[]}};
}

export function instantiateCharacter(input,world,{idFactory=()=>crypto.randomUUID()}={}){
 const t=validateTemplate(input);if(t.kind!=="character"||!world||!Array.isArray(world.characters)||world.characters.length>=200)throw Error("Invalid character import");
 const c=t.characters[0],used=new Set([world.id,...world.characters.map(x=>x.id),...(world.social?.pairs||[]).map(p=>p.id)]);
 const id=newId(idFactory,used);
 return {character:{id,name:c.name,description:c.description,style:c.style},actor:{enabled:false,windows:c.routine}};
}
