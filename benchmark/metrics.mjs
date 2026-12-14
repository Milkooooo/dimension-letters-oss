export const arms = ["baseline","engine","feedback"];
export const dimensions = ["context_fit","character_voice","social_tone","economy","bubble_rhythm","reply_necessity"];
export function seededOrder(items,seed){
 let s=2166136261;for(const ch of String(seed)){s^=ch.codePointAt(0);s=Math.imul(s,16777619);}
 const out=[...items];for(let i=out.length-1;i>0;i--){s^=s<<13;s^=s>>>17;s^=s<<5;const j=(s>>>0)%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;
}

export function blindRows(rows,seed){
 const blind=[],key=[];
 for(const group of new Set(rows.map(r=>r.caseId+"#"+r.repeat))){
  const batch=rows.filter(r=>r.caseId+"#"+r.repeat===group);const ordered=seededOrder(batch,seed+":"+group);
  for(let i=0;i<ordered.length;i++){const r=ordered[i],id=group+"-"+String.fromCharCode(65+i);
   blind.push({id,caseId:r.caseId,repeat:r.repeat,turn:r.turn??null,status:r.status});
   key.push({id,caseId:r.caseId,repeat:r.repeat,arm:r.arm,status:r.status,requests:r.requests,durationMs:r.durationMs});
  }
 }
 return {blind,key};
}

export function validateRatings(key,ratings){
 if(!Array.isArray(ratings))throw Error("Ratings must be an array");
 const available=new Map(key.filter(k=>k.status==="ok").map(k=>[k.id,k]));
 const seen=new Set(),out=[];
 for(const r of ratings){
  if(!available.has(r.id)||seen.has(r.id))throw Error("Unknown, failed, or duplicate rating ID: "+r.id);
  seen.add(r.id);
  const values=dimensions.map(d=>r.scores?.[d]);
  if(values.every(v=>v===null||v===undefined)&&r.grounding_error==null)continue;
  if(!values.every(v=>Number.isInteger(v)&&v>=1&&v<=5)||typeof r.grounding_error!=="boolean")throw Error("Complete all six 1–5 ratings and grounding_error for "+r.id);
  out.push({...available.get(r.id),scores:Object.fromEntries(dimensions.map((d,i)=>[d,values[i]])),grounding_error:r.grounding_error});
 }
 return out;
}

export function summarize(key,ratings){
 const rated=validateRatings(key,ratings),mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
 const overall=r=>dimensions.reduce((s,d)=>s+r.scores[d],0)/dimensions.length;
 const byArm=Object.fromEntries(arms.map(arm=>{
  const rows=key.filter(k=>k.arm===arm),rr=rated.filter(r=>r.arm===arm);
  return [arm,{attempted:rows.length,valid:rows.filter(r=>r.status==="ok").length,rated:rr.length,requests:rows.reduce((s,r)=>s+r.requests,0),meanDurationMs:mean(rows.map(r=>r.durationMs)),dimensionMeans:Object.fromEntries(dimensions.map(d=>[d,mean(rr.map(r=>r.scores[d]))])),overallMean:mean(rr.map(overall)),groundingErrorRate:mean(rr.map(r=>Number(r.grounding_error)))}];
 }));
 const paired=[];
 for(const [a,b] of [["baseline","engine"],["engine","feedback"],["baseline","feedback"]]){
  const pairs=rated.filter(r=>r.arm===a).flatMap(r=>{const match=rated.find(x=>x.arm===b&&x.caseId===r.caseId&&x.repeat===r.repeat);return match?[[r,match]]:[];});
  paired.push({from:a,to:b,n:pairs.length,meanDelta:mean(pairs.map(([x,y])=>overall(y)-overall(x))),wins:pairs.filter(([x,y])=>overall(y)>overall(x)).length,ties:pairs.filter(([x,y])=>overall(y)===overall(x)).length,losses:pairs.filter(([x,y])=>overall(y)<overall(x)).length});
 }
 return {byArm,paired,totalRated:rated.length,expectedRatings:key.filter(r=>r.status==="ok").length};
}
