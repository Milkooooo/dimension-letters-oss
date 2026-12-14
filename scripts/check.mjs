import {readdir,readFile,mkdtemp,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('..',import.meta.url));
const skip=new Set(['.git','node_modules','.dl-worker']);
async function walk(dir){const files=[];for(const e of await readdir(dir,{withFileTypes:true})){if(skip.has(e.name)||e.name.startsWith('benchmark-results'))continue;const p=join(dir,e.name);if(e.isDirectory())files.push(...await walk(p));else if(e.isFile()&&p.endsWith('.mjs'))files.push(p);}return files;}
function run(args){const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});if(r.error)throw r.error;if(r.status!==0)throw Error('Failed: '+args.join(' '));}
for(const file of await walk(root))run(['--check',file]);
run(['--test']);
run(['examples/sdk-demo.mjs']);
const dir=await mkdtemp(join(tmpdir(),'dl-check-'));
try{run(['benchmark/cli.mjs','smoke',join(dir,'result')]);const result=JSON.parse(await readFile(join(dir,'result','key.json'),'utf8'));if(result.rows.length!==36||result.rows.some(r=>r.status!=='ok'||r.requests!==0))throw Error('Invalid benchmark smoke output');}finally{await rm(dir,{recursive:true,force:true});}
console.log('Syntax, test suite, SDK example and zero-cost benchmark smoke passed.');
