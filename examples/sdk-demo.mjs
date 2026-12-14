import {readFile} from 'node:fs/promises';
import {SDK_VERSION,parseTemplate,instantiateWorld,addMessage,remember,runCharacterTurn,actorConfig,setClock,addEvent,workerEnvelope,tickSnapshot,exportTemplate} from 'dimension-letters-oss';

const template=parseTemplate(await readFile(new URL('../templates/harbor-workshop.json',import.meta.url),'utf8'));
const wall=Date.UTC(2026,0,1,12);
let world=instantiateWorld(template,{now:wall});
const character=world.characters[0];
addMessage(world,'user','Is the workshop open today?');
remember(world,character.id,'group','The workshop opens on weekdays.');
const decision=await runCharacterTurn(world,character.id);
world=decision.world;
console.log(JSON.stringify({sdk:SDK_VERSION,mode:decision.source,turn:decision.turn,requests:decision.requests},null,2));

// Explicitly enable a fictional actor and resume the otherwise paused imported world.
actorConfig(world,character.id,{enabled:true,windows:world.sim.actors[character.id].windows});
setClock(world,{mode:'real',paused:false},wall);
addEvent(world,{text:'The workshop bulletin is due.',due:wall});
const snapshot=workerEnvelope({worlds:[world],active:world.id},[world.id]);
const updated=tickSnapshot(snapshot,{wall,budget:2});
console.log(JSON.stringify({worker:updated.lastTick,templateCharacters:exportTemplate(updated.state.worlds[0]).characters.length},null,2));
