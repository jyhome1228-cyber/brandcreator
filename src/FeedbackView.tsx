import {useEffect,useState,useRef,type FormEvent} from 'react';
import BramerLogo from './components/BramerLogo';
import {QUESTIONS,roles,experiences,devices,submitFeedback,readFeedback,type ScoreKey,type FeedbackInput,type FeedbackRecord} from './feedback';
import './feedback.css';
const blank=():FeedbackInput=>({role:'',experience:'',device:'',scores:{ease:0,clarity:0,design:0,utility:0,overall:0},good:'',improve:'',consent:false});
export default function FeedbackView({onHome}:{onHome:()=>void}){
 const [data,setData]=useState(blank);
 const [busy,setBusy]=useState(false);
 const [done,setDone]=useState(false);
 const [error,setError]=useState('');
 const lock=useRef(false);
 const change=<K extends keyof FeedbackInput>(key:K,value:FeedbackInput[K])=>setData(prev=>({...prev,[key]:value}));
 async function send(e:FormEvent<HTMLFormElement>){e.preventDefault();if(lock.current)return;
 if(QUESTIONS.some(([k])=>!data.scores[k])){setError('모든 평가 항목의 점수를 선택해 주세요.');return}
 lock.current=true;setBusy(true);setError('');
 try{await submitFeedback(data);setDone(true)}catch(e){setError(e instanceof Error?e.message:'등록에 실패했습니다. 다시 시도해 주세요.')}finally{lock.current=false;setBusy(false)}}
 return <div className="bramer-feedback"><header><button className="feedback-logo" type="button" aria-label="BRAMER 홈" onClick={onHome}><BramerLogo/></button><button type="button" onClick={onHome}>홈으로</button></header><main>
 <h1>후기 등록</h1><p className="feedback-lead">BRAMER를 이용하며 느낀 점을 알려 주세요. 보내주신 의견은 서비스 개선과 연구 검토에 활용됩니다.</p>
 {done?<section className="feedback-success" role="status"><h2>후기가 등록되었습니다.</h2><p>소중한 의견 감사합니다. 보내주신 내용을 서비스 개선에 참고하겠습니다.</p><button type="button" onClick={onHome}>홈으로 돌아가기</button></section>:<form onSubmit={send}>
 <fieldset disabled={busy}><legend>이용 정보</legend>
 {([['role','직업 및 분야',roles],['experience','이용 경험',experiences],['device','이용 기기',devices]] as const).map(([key,label,options])=><label key={key} className="feedback-field">{label} *<select required value={data[key]} onChange={e=>change(key,e.target.value)}><option value="">선택해 주세요.</option>{options.map(v=><option key={v}>{v}</option>)}</select></label>)}
 </fieldset><fieldset disabled={busy}><legend>서비스 평가</legend><p className="feedback-muted">1점 매우 불만족 · 3점 보통 · 5점 매우 만족</p>
 {QUESTIONS.map(([key,label])=><div key={key} className="feedback-rating" role="group" aria-label={label}><strong>{label} *</strong><div>{[1,2,3,4,5].map(n=><label key={n} className={data.scores[key]===n?'selected':''}><input type="radio" required name={key} value={n} checked={data.scores[key]===n} onChange={()=>change('scores',{...data.scores,[key]:n})}/><span>{n}점</span></label>)}</div></div>)}
 </fieldset><fieldset disabled={busy}><legend>자유 의견</legend><label className="feedback-field">좋았던 점 (선택)<textarea maxLength={2000} rows={4} value={data.good} onChange={e=>change('good',e.target.value)} placeholder="유용했던 기능이나 디자인, 제작 과정에 대해 알려 주세요."/><small>{data.good.length}/2000</small></label><label className="feedback-field">개선이 필요한 점 (선택)<textarea maxLength={2000} rows={5} value={data.improve} onChange={e=>change('improve',e.target.value)} placeholder="불편했던 기능, 오류, 추가되었으면 하는 기능을 알려 주세요."/><small>{data.improve.length}/2000</small></label></fieldset>
 <div className="feedback-consent"><p>참여는 자발적이며 회원가입이나 성명, 연락처 입력은 필요하지 않습니다. 중복 제출을 제한하기 위한 익명 계정 식별자와 이용 정보, 평가, 의견 및 등록 일시가 저장됩니다. 등록 내용은 관리자만 확인할 수 있으며 서비스 개선 및 연구 검토에 활용됩니다. 자유 의견에 개인정보나 기밀자료를 포함하지 말아 주세요.</p><label><input type="checkbox" required checked={data.consent} disabled={busy} onChange={e=>change('consent',e.target.checked)}/> 위 내용을 확인하고 후기 수집 및 활용에 동의합니다.</label></div>
 {error&&<p role="alert" className="feedback-error">{error}</p>}
 <button className="feedback-submit" type="submit" disabled={busy}>{busy?'등록 중…':'후기 등록하기'}</button></form>}
 </main></div>
}
function csv(rows:FeedbackRecord[]){const cell=(v:unknown)=>{let s=String(v??'');if(/^\s*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};const lines=[['등록일시','분야','이용 경험','기기',...QUESTIONS.map(q=>q[1]),'좋았던 점','개선점'],...rows.map(r=>[r.createdAt,r.role,r.experience,r.device,...QUESTIONS.map(([k])=>r.scores[k]),r.good,r.improve])];const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='bramer-feedback.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function FeedbackAdmin({token,revision=0}:{token:string;revision?:number}){
 const [rows,setRows]=useState<FeedbackRecord[]|null>(null);const [error,setError]=useState('');const [refresh,setRefresh]=useState(0);const [search,setSearch]=useState('');const [experience,setExperience]=useState('all');
 useEffect(()=>{const c=new AbortController();setRows(null);setError('');readFeedback(token,c.signal).then(v=>{if(!c.signal.aborted)setRows(v)}).catch(e=>{if(!c.signal.aborted)setError(e instanceof Error?e.message:'조회 오류')});return()=>c.abort()},[token,refresh,revision]);
 const filtered=(rows||[]).filter(r=>(experience==='all'||r.experience===experience)&&[r.role,r.device,r.good,r.improve].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 return <section className="bramer-admin-panel feedback-admin"><div className="bramer-admin-list-head"><div><h2>테스트 후기</h2><p>{rows===null?'후기 조회 중 또는 연결 확인 필요':'전체 '+rows.length+'건 · 검색 결과 '+filtered.length+'건'}</p></div><div className="feedback-admin-actions"><button type="button" onClick={()=>setRefresh(n=>n+1)}>후기 새로고침</button><button type="button" disabled={!rows} onClick={()=>csv(filtered)}>CSV 내보내기</button></div></div>
 {error?<p role="alert" className="feedback-error">{error}</p>:rows===null?<p role="status">후기를 불러오는 중입니다.</p>:<>
 <div className="bramer-admin-metrics">{QUESTIONS.map(([k,label])=><article key={k}><span>{label}</span><strong>{rows.length?(rows.reduce((a,r)=>a+r.scores[k],0)/rows.length).toFixed(2):'—'}</strong><small>5점 척도 · 전체 응답 기준</small></article>)}</div>
 <div className="bramer-admin-filters"><input aria-label="후기 검색" placeholder="분야·의견 검색" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="이용 경험 필터" value={experience} onChange={e=>setExperience(e.target.value)}><option value="all">전체 이용 경험</option>{experiences.map(v=><option key={v}>{v}</option>)}</select></div>
 {filtered.length?filtered.map(r=><details key={r.id} className="feedback-record"><summary><strong>{r.role} · {r.experience}</strong><span>{r.device} · 만족도 {r.scores.overall}/5 · {r.createdAt?new Date(r.createdAt).toLocaleString('ko-KR'):''}</span></summary><div>{QUESTIONS.map(([k,label])=><p key={k}>{label}: {r.scores[k]}점</p>)}<h4>좋았던 점</h4><p className="feedback-opinion">{r.good||'미작성'}</p><h4>개선이 필요한 점</h4><p className="feedback-opinion">{r.improve||'미작성'}</p></div></details>):<p>등록된 후기가 없습니다.</p>}</>}
 </section>
}
