import {generateTurn,validateTurn,selectExamples,mockTurn} from '../language.mjs';
import {recordFeedback,feedbackExamples} from '../feedback.mjs';
import {arms,seededOrder,blindRows} from './metrics.mjs';
export function feedbackContext(c){
 const w={characters:[{id:'speaker'}],messages:[{id:'example',sender:'speaker',room:c.context.room==='group'?'group':'speaker',source:'model',text:c.feedback.before}]};
 const room=w.messages[0].room;
 // Synthetic fixed contrast examples, not actual historical user feedback.
 recordFeedback(w,'speaker',room,'example',{action:'revise',revised:c.feedback.after,situation:c.feedback.situation,reason:c.feedback.note,learn:true},'synthetic','2026-01-01T00:00:00Z');
 return {...c.context,examples:selectExamples({...w,languageExamples:feedbackExamples(w,'speaker',room)},'speaker',room,c.context.history)};
}
export async function runArm(c,arm,complete,smoke=false){
 const ctx={...c.context,examples:[]};
 if(smoke)return validateTurn(mockTurn(ctx));
 if(arm==='baseline')return validateTurn(await complete([{role:'system',content:'Roleplay the selected fictional character using the conversation and memories. Return only JSON with action (reply or silent) and bubbles (array of one to six text messages for reply, empty for silence; max 3000 total characters). Do not speak for the user.'},{role:'user',content:JSON.stringify(ctx)}]));
 if(arm==='engine')return generateTurn(ctx,complete,true);
 if(arm==='feedback')return generateTurn(feedbackContext(c),complete,true);
 throw Error('Unknown arm');
}
export async function runBenchmark(cases,{complete,smoke=false,seed='dl-1',repeats=1}){
 if(!Number.isInteger(repeats)||repeats<1||repeats>5)throw Error('repeats must be 1–5');
 const rows=[];
 for(let repeat=1;repeat<=repeats;repeat++)for(const c of cases)for(const arm of seededOrder(arms,seed+':run:'+c.id+':'+repeat)){
  let requests=0;const start=Date.now();
  try{const turn=await runArm(c,arm,async msgs=>{requests++;return complete(msgs);},smoke);rows.push({caseId:c.id,repeat,arm,status:'ok',turn,requests,durationMs:Date.now()-start});}
  catch{rows.push({caseId:c.id,repeat,arm,status:'error',requests,durationMs:Date.now()-start});}
 }
 return blindRows(rows,seed);
}
