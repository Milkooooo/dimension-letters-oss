import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {runBenchmark} from './runner.mjs';
import {dimensions,summarize} from './metrics.mjs';
const [command,...args]=process.argv.slice(2);
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const write=async(p,v)=>writeFile(p,JSON.stringify(v,null,2)+'\n',{flag:'wx'});
if(command==='score'){
 if(args.length!==3)throw Error('Usage: score key.json ratings.json report.json');
 const [key,ratings]=await Promise.all([read(args[0]),read(args[1])]);
 if(key.runId!==ratings.runId)throw Error('Run ID mismatch');
 await write(args[2],{runId:key.runId,metadata:key.metadata,...summarize(key.rows,ratings.ratings)});
}else if(command==='smoke'||command==='live'){
 const out=args[0];if(!out)throw Error('Output directory required (must not exist)');
 const smoke=command==='smoke';if(!smoke&&!args.includes('--confirm-cost'))throw Error('Live mode sends the synthetic cases to a provider and may cost money. Add --confirm-cost.');
 const seed=args.find(x=>x.startsWith('--seed='))?.slice(7)||'dl-1';
 const repeats=Number(args.find(x=>x.startsWith('--repeats='))?.slice(10)||1);
 if(!Number.isInteger(repeats)||repeats<1||repeats>5)throw Error('repeats must be 1–5');
 const raw=await readFile(new URL('cases.json',import.meta.url),'utf8'),cases=JSON.parse(raw);
 const model=smoke?'deterministic-mock':process.env.DL_MODEL;
 const endpoint=new URL(smoke?'https://example.invalid/':process.env.DL_API_URL||'https://api.openai.com/v1/chat/completions');
 if(!smoke&&(!model||endpoint.username||endpoint.password||endpoint.hash||!(endpoint.protocol==='https:'||(endpoint.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname)))))throw Error('Configure DL_MODEL and HTTPS or loopback endpoint');
 let gitCommit=null;try{gitCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{}
 const temperature=0.2;
 const complete=async messages=>{
  const headers={'Content-Type':'application/json'};if(process.env.DL_API_KEY)headers.Authorization='Bearer '+process.env.DL_API_KEY;
  const r=await fetch(endpoint,{method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(30000),body:JSON.stringify({model,messages,temperature,response_format:{type:'json_object'}})});
  if(!r.ok)throw Error('Provider rejected benchmark request');
  const data=await r.json();return JSON.parse(data.choices?.[0]?.message?.content||'');
 };
 await mkdir(out,{recursive:false});
 const metadata={benchmarkVersion:'1.0.0',datasetHash:createHash('sha256').update(raw).digest('hex'),gitCommit,seed,repeats,model,temperature:smoke?null:temperature,mode:command,startedAt:new Date().toISOString(),caseCount:cases.length,maxRequests:smoke?0:cases.length*repeats*5};
 const runId=randomUUID();
 const result=await runBenchmark(cases,{complete,smoke,seed,repeats});
 await write(join(out,'key.json'),{runId,metadata,rows:result.key});
 await write(join(out,'blind.json'),{runId,mode:command,cases:cases.map(({id,category,context,rubric})=>({id,category,context,rubric})),rows:result.blind});
 await write(join(out,'ratings.template.json'),{runId,ratings:result.blind.filter(r=>r.status==='ok').map(r=>({id:r.id,scores:Object.fromEntries(dimensions.map(d=>[d,null])),grounding_error:null,note:''}))});
 console.log(JSON.stringify({mode:command,outputs:result.blind.length,valid:result.blind.filter(r=>r.status==='ok').length,requests:result.key.reduce((s,r)=>s+r.requests,0),out}));
}else throw Error('Usage: smoke OUT | live OUT --confirm-cost [--seed=...] [--repeats=1] | score KEY RATINGS REPORT');
