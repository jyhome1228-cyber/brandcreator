import {firebaseWebConfig} from './firebaseWebConfig';
import {getAnonymousFirebaseIdentity} from './visitorStats';
export type UsageMetric='used'|'makers'|'exporters';
export type UsageTotals=Record<UsageMetric,number>;
const base='projects/'+firebaseWebConfig.projectId+'/databases/(default)/documents';
const root='https://firestore.googleapis.com/v1/'+base;
export async function recordUniqueUsage(metric:UsageMetric,identity?:{uid:string;token:string}):Promise<void>{
 const {uid,token}=identity||await getAnonymousFirebaseIdentity();
 const marker=base+'/usageUnique/'+uid+'/metrics/'+metric;
 const total=base+'/usageTotals/'+metric;
 const headers={'Content-Type':'application/json',Authorization:'Bearer '+token};
 const check=()=>fetch('https://firestore.googleapis.com/v1/'+marker,{headers,cache:'no-store'});
 const existing=await check();
 if(existing.ok)return;
 if(existing.status!==404)throw Error('활용 집계 권한 오류 ('+existing.status+')');
 const response=await fetch(root+':commit',{method:'POST',headers,body:JSON.stringify({writes:[
  {update:{name:marker,fields:{metric:{stringValue:metric}}},currentDocument:{exists:false}},
  {update:{name:total,fields:{metric:{stringValue:metric}}},updateMask:{fieldPaths:['metric']},updateTransforms:[{fieldPath:'count',increment:{integerValue:'1'}}]}
 ]})});
 if(response.ok)return;
 // Concurrent tabs or an ambiguous response must not count the same UID twice.
 if((await check()).ok)return;
 throw Error('활용 집계 저장 오류 ('+response.status+')');
}
export async function fetchUsageTotals():Promise<UsageTotals>{
 const response=await fetch(root+'/usageTotals?pageSize=10',{cache:'no-store'});
 if(!response.ok)throw Error('활용 통계 조회 오류 ('+response.status+') — 최신 Firestore 규칙을 게시하세요.');
 const data=await response.json() as {documents?:Array<{fields?:{metric?:{stringValue?:string};count?:{integerValue?:string}}}>};
 const totals:UsageTotals={used:0,makers:0,exporters:0};
 for(const doc of data.documents||[]){
  const metric=doc.fields?.metric?.stringValue as UsageMetric;
  const count=Number(doc.fields?.count?.integerValue);
  if(Object.prototype.hasOwnProperty.call(totals,metric)&&Number.isSafeInteger(count)&&count>=0)totals[metric]=count;
 }
 return totals;
}
