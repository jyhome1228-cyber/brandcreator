import {firebaseWebConfig} from './firebaseWebConfig';
import {getAnonymousFirebaseIdentity} from './visitorStats';
export const QUESTIONS=[
 ['ease','제작 과정의 이해 및 사용 편의성'],
 ['clarity','입력 안내와 도움말의 이해도'],
 ['design','가이드라인 디자인 및 구성의 완성도'],
 ['utility','결과물의 실무 활용 가능성'],
 ['overall','전체 만족도']
] as const;
export type ScoreKey=typeof QUESTIONS[number][0];
export type FeedbackInput={name:string;phone:string;scores:Record<ScoreKey,number>;good:string;improve:string;consent:boolean};
export type FeedbackRecord=FeedbackInput & {id:string;createdAt:string};
const root='https://firestore.googleapis.com/v1/projects/'+firebaseWebConfig.projectId+'/databases/(default)/documents';
export async function submitFeedback(input:FeedbackInput){
 const name=input.name.trim().normalize('NFC'),phone=input.phone.replace(/[-\s]/g,'');
 if(!name||name.length>40||!/^\d{9,11}$/.test(phone)||!input.consent||QUESTIONS.some(([k])=>!Number.isInteger(input.scores[k])||input.scores[k]<1||input.scores[k]>5)||input.good.length>2000||input.improve.length>2000)throw Error('필수 항목과 응답 내용을 확인해 주세요.');
 const {uid,token}=await getAnonymousFirebaseIdentity();
 const fields={name:{stringValue:name},phone:{stringValue:phone},scores:{mapValue:{fields:Object.fromEntries(QUESTIONS.map(([k])=>[k,{integerValue:String(input.scores[k])}]))}},good:{stringValue:input.good.trim()},improve:{stringValue:input.improve.trim()},consent:{booleanValue:true},createdAt:{timestampValue:new Date().toISOString()}};
 const response=await fetch(root+'/feedback?documentId='+encodeURIComponent(uid),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({fields})});
 if(response.ok)return;
 const body=await response.json().catch(()=>({}));
 if(response.status===409||body.error?.status==='ALREADY_EXISTS')throw Error('이 브라우저의 후기 등록이 이미 완료되었습니다.');
 if(response.status===403)throw Error('후기 등록 권한이 아직 설정되지 않았습니다. 관리자에게 문의해 주세요.');
 throw Error('후기를 저장하지 못했습니다. 다시 시도해 주세요.');
}
export async function readFeedback(token:string,signal?:AbortSignal):Promise<FeedbackRecord[]>{
 const rows:FeedbackRecord[]=[];
 let next='';
 do{
 const qs=new URLSearchParams({pageSize:'100'});if(next)qs.set('pageToken',next);
 const response=await fetch(root+'/feedback?'+qs,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal});
 if(!response.ok)throw Error(response.status===403?'후기 조회 권한이 없습니다. 관리자 인증 및 Firestore 규칙을 확인해 주세요.':'후기 목록을 불러오지 못했습니다. ('+response.status+')');
 const data=await response.json() as {documents?:Array<{name:string;fields:Record<string,any>}>;nextPageToken?:string};
 for(const d of data.documents||[]){
 const f=d.fields||{};
 rows.push({id:d.name.split('/').pop()||'',name:f.name?.stringValue||'',phone:f.phone?.stringValue||'',scores:Object.fromEntries(QUESTIONS.map(([k])=>[k,Number(f.scores?.mapValue?.fields?.[k]?.integerValue)||0])) as Record<ScoreKey,number>,good:f.good?.stringValue||'',improve:f.improve?.stringValue||'',consent:f.consent?.booleanValue===true,createdAt:f.createdAt?.timestampValue||''});
 }
 next=data.nextPageToken||'';
 }while(next);
 return rows.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
