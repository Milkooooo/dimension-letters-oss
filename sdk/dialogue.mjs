import {addMessage} from '../core.mjs';
import {contextFor} from '../engine.mjs';
import {feedbackExamples} from '../feedback.mjs';
import {selectExamples,generateTurn,mockTurn,validateTurn} from '../language.mjs';
import {validatePlugins,reviewSignals} from '../plugins/registry.mjs';

/** Build the same scoped style evidence used by the browser application. */
export function buildCharacterContext(world,characterId,room='group'){
 const ctx=contextFor(world,characterId,room);
 const source={...world,languageExamples:[...(world.languageExamples||[]),...feedbackExamples(world,characterId,room)]};
 return {...ctx,examples:selectExamples(source,characterId,room,ctx.history)};
}

/**
 * Generate and append one turn to a new world snapshot, not the input.
 * The caller owns storage, serialization of concurrent writes, and provider consent.
 * The default mode is local mock; real model calls require explicit mode and callback.
 */
export async function runCharacterTurn(world,characterId,room='group',options={}){
 const {mode='mock',complete,review=true,plugins={schema:1,plugins:[]}}=options;
 if(!world||typeof world.id!=='string'||!world.id||!Array.isArray(world.characters)||!Array.isArray(world.messages))throw Error('Expected a world snapshot');
 if(!['mock','model'].includes(mode)||typeof review!=='boolean'||(mode==='model'?typeof complete!=='function':complete!==undefined))throw Error('Explicit model mode requires a completion callback; mock mode takes none');
 const extensions=validatePlugins(plugins),fingerprint=JSON.stringify(world),next=structuredClone(world);
 const ctx=buildCharacterContext(next,characterId,room);
 let requests=0;
 const turn=mode==='mock'?validateTurn(mockTurn(ctx)):await generateTurn(ctx,async messages=>{requests++;return complete(messages);},review,draft=>reviewSignals(extensions,draft));
 if(JSON.stringify(world)!==fingerprint)throw Error('World changed while generating; discard this result');
 const messages=[];
 if(turn.action==='reply')for(const bubble of turn.bubbles){
  const m=addMessage(next,characterId,bubble,room);m.source=mode==='model'?'model':'mock';messages.push(m);
 }
 return {world:next,turn,messages,requests,source:mode};
}
