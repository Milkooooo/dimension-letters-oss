// Drafts remain in this tab, scoped to the exact world and room.
export function createDrafts(limit=100){
 const values=new Map(),key=(world,room)=>JSON.stringify([world,room]);
 return {
  get(world,room){return values.get(key(world,room))??'';},
  set(world,room,text){const k=key(world,room);values.delete(k);if(text)values.set(k,text.slice(0,4000));while(values.size>limit)values.delete(values.keys().next().value);},
  clear(world,room){values.delete(key(world,room));}
 };
}
