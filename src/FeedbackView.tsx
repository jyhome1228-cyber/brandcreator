import {useEffect,useState,useRef,type FormEvent} from 'react';
import BramerLogo from './components/BramerLogo';
import {QUESTIONS,submitFeedback,readFeedback,type FeedbackInput,type FeedbackRecord} from './feedback';
import './feedback.css';
const blank=():FeedbackInput=>({name:'',phone:'',scores:{ease:0,clarity:0,design:0,utility:0,overall:0},good:'',improve:'',consent:false});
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
 <fieldset disabled={busy}><legend>기본 정보</legend>
 <label className="feedback-field">성함 *<input type="text" autoComplete="name" required maxLength={40} value={data.name} onChange={e=>change('name',e.target.value)} placeholder="성함을 입력해 주세요."/></label>
 <label className="feedback-field">연락처 *<input type="tel" autoComplete="tel" inputMode="tel" required maxLength={20} pattern="[0-9\\- ]{9,20}" value={data.phone} onChange={e=>change('phone',e.target.value)} placeholder="010-0000-0000"/></label>
 </fieldset><fieldset disabled={busy}><legend>서비스 평가</legend><p className="feedback-muted">1점 매우 불만족 · 3점 보통 · 5점 매우 만족</p>
 {QUESTIONS.map(([key,label])=><div key={key} className="feedback-rating" role="group" aria-label={label}><strong>{label} *</strong><div>{[1,2,3,4,5].map(n=><label key={n} className={data.scores[key]===n?'selected':''}><input type="radio" required name={key} value={n} checked={data.scores[key]===n} onChange={()=>change('scores',{...data.scores,[key]:n})}/><span>{n}점</span></label>)}</div></div>)}
 </fieldset><fieldset disabled={busy}><legend>자유 의견</legend><label className="feedback-field">좋았던 점 (선택)<textarea maxLength={2000} rows={4} value={data.good} onChange={e=>change('good',e.target.value)} placeholder="유용했던 기능이나 디자인, 제작 과정에 대해 알려 주세요."/><small>{data.good.length}/2000</small></label><label className="feedback-field">개선이 필요한 점 (선택)<textarea maxLength={2000} rows={5} value={data.improve} onChange={e=>change('improve',e.target.value)} placeholder="불편했던 기능, 오류, 추가되었으면 하는 기능을 알려 주세요."/><small>{data.improve.length}/2000</small></label></fieldset>
 <div className="feedback-consent"><p>참여는 자발적이며 별도 회원가입은 필요하지 않습니다. 성함, 연락처, 평가 및 의견, 등록 일시와 중복 제출 방지용 계정 식별자를 수집합니다. 성함과 연락처는 후기 확인 및 필요한 경우 후속 연락에 사용하며, 등록 내용은 관리자만 확인할 수 있습니다. 연구 검토 시 성함과 연락처 등 식별정보는 제외합니다. 자유 의견에는 추가 개인정보나 기밀자료를 포함하지 말아 주세요. 수집에 동의하지 않을 수 있으며, 동의하지 않으면 후기 등록이 제한됩니다.</p><label><input type="checkbox" required checked={data.consent} disabled={busy} onChange={e=>change('consent',e.target.checked)}/> 위 내용을 확인하고 후기 수집 및 활용에 동의합니다.</label></div>
 {error&&<p role="alert" className="feedback-error">{error}</p>}
 <button className="feedback-submit" type="submit" disabled={busy}>{busy?'등록 중…':'후기 등록하기'}</button></form>}
 </main></div>
}
function csv(rows:FeedbackRecord[]){const cell=(v:unknown)=>{let s=String(v??'');if(/^\s*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};const lines=[['등록일시','성함','연락처',...QUESTIONS.map(q=>q[1]),'좋았던 점','개선점'],...rows.map(r=>[r.createdAt,r.name,r.phone,...QUESTIONS.map(([k])=>r.scores[k]),r.good,r.improve])];const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='bramer-feedback.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const SHORT_LABELS={ease:'사용 편의성',clarity:'안내 이해도',design:'디자인 완성도',utility:'실무 활용성',overall:'전체 만족도'} as const;
function formatPhone(phone:string){return /^010\d{8}$/.test(phone)?phone.replace(/^(\d{3})(\d{4})(\d{4})$/,'$1-$2-$3'):phone||'연락처 미등록'}
function dateLabel(value:string){const d=new Date(value);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(d):'—'}
function validScore(v:number){return Number.isFinite(v)&&v>=1&&v<=5}
export function FeedbackAdmin({token,revision=0}:{token:string;revision?:number}){
 const [rows,setRows]=useState<FeedbackRecord[]|null>(null);
 const [error,setError]=useState('');
 const [refresh,setRefresh]=useState(0);
 const [busy,setBusy]=useState(true);
 const [search,setSearch]=useState('');
 const [rating,setRating]=useState('all');
 const [sort,setSort]=useState('new');
 const [open,setOpen]=useState<string|null>(null);
 const [page,setPage]=useState(1);
 const pageSize=10;
 useEffect(()=>{const c=new AbortController();setBusy(true);setError('');readFeedback(token,c.signal).then(v=>{if(!c.signal.aborted){setRows(v);setBusy(false)}}).catch(e=>{if(!c.signal.aborted){setError(e instanceof Error?e.message:'조회 오류');setBusy(false)}});return()=>c.abort()},[token,refresh,revision]);
 useEffect(()=>{setPage(1);setOpen(null)},[search,rating,sort]);
 const all=rows||[];
 const averages=QUESTIONS.map(([k])=>{const scores=all.map(r=>r.scores[k]).filter(validScore);return {key:k,label:SHORT_LABELS[k],value:scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null,count:scores.length}});
 const overall=averages.find(v=>v.key==='overall')?.value??null;
 const lowest=averages.filter(v=>v.key!=='overall'&&v.value!==null).sort((a,b)=>a.value!-b.value!)[0];
 const recent=all.filter(r=>{const d=new Date(r.createdAt).getTime();return d>=Date.now()-7*86400000&&d<=Date.now()}).length;
 const query=search.trim().toLowerCase();
 const filtered=all.filter(r=>{
  const score=r.scores.overall;
  const match=rating==='all'||(validScore(score)&&(rating==='low'?score<=2:rating==='mid'?score===3:score>=4));
  const matches=!query||[r.name,r.phone,formatPhone(r.phone),r.good,r.improve].join(' ').toLowerCase().includes(query)||(/^\d[\d -]*$/.test(query)&&r.phone.replace(/\D/g,'').includes(query.replace(/\D/g,'')));
  return match&&matches;
 }).sort((a,b)=>sort==='low'?(validScore(a.scores.overall)?a.scores.overall:6)-(validScore(b.scores.overall)?b.scores.overall:6)||b.createdAt.localeCompare(a.createdAt):sort==='high'?(validScore(b.scores.overall)?b.scores.overall:0)-(validScore(a.scores.overall)?a.scores.overall:0)||b.createdAt.localeCompare(a.createdAt):sort==='old'?a.createdAt.localeCompare(b.createdAt):b.createdAt.localeCompare(a.createdAt));
 const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize)),current=Math.min(page,pageCount);
 const visible=filtered.slice((current-1)*pageSize,current*pageSize);
 const scoreText=(value:number|null)=>value===null?'—':value.toFixed(2);
 const reset=()=>{setSearch('');setRating('all');setSort('new');setPage(1);setOpen(null)};
 return <div className="feedback-admin feedback-management">
 <div className="feedback-toolbar"><div><h2>응답 현황</h2><p>전체 평가 및 등록된 후기를 확인합니다.</p></div><div className="feedback-admin-actions"><button type="button" disabled={busy} onClick={()=>setRefresh(n=>n+1)}>{busy?'조회 중…':'새로고침'}</button><button type="button" className="feedback-primary" disabled={!filtered.length||busy||!!error} onClick={()=>csv(filtered)}>CSV 내보내기</button></div></div>
 {error&&<div role="alert" className="feedback-load-error">{error} <button type="button" onClick={()=>setRefresh(n=>n+1)}>다시 조회</button></div>}
 {rows===null?<div className="feedback-empty" role="status">{busy?'후기를 불러오는 중입니다.':'후기를 조회하지 못했습니다.'}</div>:<>
 <div className="feedback-kpi-grid">
 <article><span>전체 후기</span><strong>{all.length.toLocaleString('ko-KR')}<small>건</small></strong><p>누적 등록 기준</p></article>
 <article><span>평균 전체 만족도</span><strong>{scoreText(overall)}<small>/ 5</small></strong><p>전체 응답 기준</p></article>
 <article><span>최저 평가 항목</span><strong className="feedback-kpi-label">{lowest?.label||'—'}</strong><p>{lowest?scoreText(lowest.value)+' / 5점':'응답 없음'}</p></article>
 <article><span>최근 7일 신규</span><strong>{recent.toLocaleString('ko-KR')}<small>건</small></strong><p>최근 168시간 기준</p></article>
 </div>
 <section className="feedback-surface feedback-average"><div className="feedback-section-head"><h2>항목별 평균 점수</h2><span>5점 만점 · 전체 응답 기준</span></div>
 <div className="feedback-bars">{averages.map(v=><div key={v.key} className="feedback-bar-row"><span>{v.label}</span><div className="feedback-bar-track" role="img" aria-label={v.label+' '+scoreText(v.value)+'점'}><i style={{width:(v.value===null?0:v.value/5*100)+'%'}}/></div><strong>{scoreText(v.value)}</strong></div>)}</div>
 </section>
 <section className="feedback-surface feedback-list">
 <div className="feedback-section-head"><h2>후기 목록 <span className="feedback-count">{filtered.length}건</span></h2><span>전체 {all.length}건</span></div>
 <div className="feedback-filterbar"><label className="feedback-search"><span className="feedback-sr">후기 검색</span><input aria-label="후기 검색" placeholder="성함, 연락처, 의견 검색" value={search} onChange={e=>setSearch(e.target.value)}/></label>
 <select aria-label="만족도 필터" value={rating} onChange={e=>setRating(e.target.value)}><option value="all">만족도 전체</option><option value="low">1–2점</option><option value="mid">3점</option><option value="high">4–5점</option></select>
 <select aria-label="정렬" value={sort} onChange={e=>setSort(e.target.value)}><option value="new">최신순</option><option value="old">오래된순</option><option value="low">낮은 만족도순</option><option value="high">높은 만족도순</option></select>
 <button type="button" onClick={reset}>초기화</button></div>
 <div className="feedback-table-head"><span>응답자</span><span>주요 의견</span><span>만족도</span><span>등록 일시</span><span/></div>
 {visible.length?visible.map(r=>{const expanded=open===r.id;const score=validScore(r.scores.overall)?r.scores.overall:null;return <article key={r.id} className={'feedback-entry'+(expanded?' expanded':'')}>
 <button type="button" className="feedback-entry-row" aria-expanded={expanded} aria-controls={'feedback-detail-'+r.id} onClick={()=>setOpen(expanded?null:r.id)}>
 <span className="feedback-person"><strong>{r.name||'성함 미등록'}</strong><span>{formatPhone(r.phone)}</span></span>
 <span className="feedback-preview">{r.improve||r.good||'작성된 의견 없음'}</span>
 <span className="feedback-score"><strong>{score??'—'}<small>/5</small></strong><span className="feedback-score-dots" aria-hidden="true">{[1,2,3,4,5].map(n=><i key={n} className={score!==null&&n<=score?'filled':''}/>)}</span></span>
 <time dateTime={r.createdAt}>{dateLabel(r.createdAt)}</time><span className="feedback-chevron" aria-hidden="true">{expanded?'−':'+'}</span>
 </button>
 {expanded&&<div className="feedback-entry-detail" id={'feedback-detail-'+r.id}><h3>세부 평가</h3><div className="feedback-detail-scores">{QUESTIONS.map(([k,label])=><div key={k} title={label}><span>{SHORT_LABELS[k]}</span><strong>{validScore(r.scores[k])?r.scores[k]:'—'}<small>/5</small></strong></div>)}</div><div className="feedback-opinions"><div><h3>좋았던 점</h3><p>{r.good||'작성된 의견 없음'}</p></div><div><h3>개선이 필요한 점</h3><p>{r.improve||'작성된 의견 없음'}</p></div></div></div>}
 </article>}):<div className="feedback-empty">{all.length?'검색 조건에 맞는 후기가 없습니다.':'아직 등록된 후기가 없습니다.'}</div>}
 {filtered.length>0&&<div className="feedback-pagination"><span>{(current-1)*pageSize+1}–{Math.min(current*pageSize,filtered.length)} / {filtered.length}건</span><div><button type="button" disabled={current===1} onClick={()=>{setPage(current-1);setOpen(null)}}>이전</button><span>{current} / {pageCount}</span><button type="button" disabled={current===pageCount} onClick={()=>{setPage(current+1);setOpen(null)}}>다음</button></div></div>}
 </section></>}
 </div>
}
