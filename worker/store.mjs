import {mkdir,open,readFile,rename,unlink,rmdir,realpath} from 'node:fs/promises';
import {dirname,basename,join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {validateEnvelope} from './protocol.mjs';
export async function canonicalPath(file){
 const p=resolve(file);return join(await realpath(dirname(p)),basename(p));
}
export async function withLock(file,fn){
 const target=await canonicalPath(file),lock=target+'.lock';
 try{await mkdir(lock,{mode:0o700});}catch(e){if(e.code==='EEXIST')throw Error('State is locked. Stop any existing worker; after a confirmed crash, remove the empty lock directory manually.');throw e;}
 try{return await fn(target);}finally{await rmdir(lock);}
}
export async function readSnapshot(file){
 return validateEnvelope(JSON.parse(await readFile(file,'utf8')));
}
export async function atomicWrite(file,doc){
 validateEnvelope(doc);
 const temp=join(dirname(file),'.'+basename(file)+'.'+randomUUID()+'.tmp');
 let h;
 try{
  h=await open(temp,'wx',0o600);await h.writeFile(JSON.stringify(doc,null,2)+'\n');await h.sync();await h.close();h=null;
  await rename(temp,file);
 }finally{if(h)await h.close();await unlink(temp).catch(e=>{if(e.code!=='ENOENT')throw e;});}
}
export async function initSnapshot(file,doc){
 return withLock(file,async target=>{
  try{await readFile(target);throw Error('State file already exists');}catch(e){if(e.code!=='ENOENT')throw e;}
  await atomicWrite(target,doc);
 });
}
