// An explicit client-side acknowledgement is a cost guard, not authentication.
export function requestPolicy({provider,origin,expectedOrigin,contentType,consent}){
 if(origin!==expectedOrigin||typeof contentType!=='string'||!/^application\/json(?:;|$)/i.test(contentType))return {status:403,error:'Same-origin JSON required'};
 if(provider==='compatible'&&consent!=='confirmed')return {status:403,error:'Explicit model request confirmation required'};
 return null;
}
