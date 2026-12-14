import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {validateSnapshot,workerEnvelope} from './protocol.mjs';
import {tickSnapshot} from './worker.mjs';
import {withLock,readSnapshot,atomicWrite,initSnapshot} from './store.mjs';

import {loadPlugins} from '../plugins/load.mjs';
const [command,...args]=process.argv.slice(2);
const parse=async file=>JSON.parse(await readFile(file,'utf8'));
const usage='Usage: list EXPORT | init EXPORT STATE WORLD_ID... | tick STATE | run STATE --interval=60 | status STATE | export STATE OUTPUT';
if(command==='list'&&args.length===1){
 const state=validateSnapshot(await parse(args[0]));console.log(JSON.stringify(state.worlds.map(w=>({id:w.id,name:w.name})),null,2));
}else if(command==='init'&&args.length>=3){
 const [input,file,...ids]=args;const doc=workerEnvelope(await parse(input),ids);
 await mkdir(dirname(resolve(file)),{recursive:true,mode:0o700});await initSnapshot(file,doc);console.log('Initialized mock-only worker snapshot.');
}else if(command==='tick'&&args.length===1){
 await withLock(args[0],async file=>{const doc=tickSnapshot(await readSnapshot(file),{plugins:await loadPlugins(process.env.DL_PLUGIN_FILE)});await atomicWrite(file,doc);console.log(JSON.stringify(doc.lastTick));});
}else if(command==='run'&&args.length===2){
 const seconds=Number(args[1].match(/^--interval=(\d+)$/)?.[1]);if(!Number.isInteger(seconds)||seconds<30||seconds>3600)throw Error('Interval must be 30–3600 seconds');
 let stop=false;const controller=new AbortController();
 const halt=()=>{stop=true;controller.abort();};
 process.once('SIGINT',halt);process.once('SIGTERM',halt);
 try{await withLock(args[0],async file=>{
  while(!stop){const doc=tickSnapshot(await readSnapshot(file),{plugins:await loadPlugins(process.env.DL_PLUGIN_FILE)});await atomicWrite(file,doc);console.log(JSON.stringify(doc.lastTick));if(!stop)await sleep(seconds*1000,null,{signal:controller.signal}).catch(e=>{if(e.name!=='AbortError')throw e;});}
 });}finally{process.removeListener('SIGINT',halt);process.removeListener('SIGTERM',halt);}
}else if(command==='status'&&args.length===1){
 const doc=await readSnapshot(args[0]);console.log(JSON.stringify({revision:doc.revision,selected:doc.selected,lastTick:doc.lastTick},null,2));
}else if(command==='export'&&args.length===2){
 const doc=await readSnapshot(args[0]);await writeFile(args[1],JSON.stringify(doc.state,null,2)+'\n',{flag:'wx',mode:0o600});
}else throw Error(usage);
