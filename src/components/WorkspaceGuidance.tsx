import {useEffect,useId,useRef,useState} from 'react';

const stepTips=[
 {title:'먼저 공식 브랜드 정보를 입력하세요.',body:'브랜드명과 영문명은 표지와 문서 전체에 사용됩니다. 소개와 슬로건은 선택 사항이며 나중에 수정할 수 있습니다.'},
 {title:'업종은 사용 기준을 검토하기 위한 참고 정보입니다.',body:'기본 17개 항목은 모든 업종에 동일하게 제공됩니다. 해당 업종에서 중요한 사용 환경과 권장 규정을 먼저 확인하세요.'},
 {title:'최종 확정된 벡터 로고를 준비하세요.',body:'SVG 파일을 등록하면 비율, 색상과 구조를 분석합니다. 권장 보호 공간과 최소 너비는 실제 제작 환경에 맞게 조정할 수 있습니다.'},
 {title:'브랜드에서 실제 사용하는 컬러와 서체를 선택하세요.',body:'이미 확정한 색상 코드와 서체를 우선 적용하세요. 아직 기준이 없다면 미리보기를 확인하며 수정할 수 있습니다.'},
 {title:'사용 규정과 응용 디자인을 마지막으로 확인하세요.',body:'명함과 서식에 들어갈 정보는 선택 사항입니다. 규정과 미리보기를 검토한 뒤 가이드라인을 생성하세요.'},
] as const;

export function HelpTip({title,children,visual}:{title:string;children:string;visual?:'rules'|'colors'|'ratio'|'type'}){
 const [open,setOpen]=useState(false);
 const id=useId();
 const root=useRef<HTMLSpanElement>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  if(!open)return;
  const close=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false)};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}};
  document.addEventListener('pointerdown',close);
  document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key);};
 },[open]);
 return <span className="bramer-context-help" ref={root}>
  <button ref={trigger} type="button" className="bramer-help-trigger" aria-label={title+' 도움말'} aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setOpen(v=>!v)}>?</button>
  {open&&<span id={id} className="bramer-help-bubble" role="note"><strong>{title}</strong>{visual&&<HelpDiagram kind={visual}/>}<span>{children}</span></span>}
 </span>;
}
export function StepGuidance({step}:{step:1|2|3|4|5}){
 const [hidden,setHidden]=useState(()=>{try{return localStorage.getItem('bramer-step-guidance-v2')==='hidden'}catch{return false}});
 const toggle=()=>{const next=!hidden;setHidden(next);try{localStorage.setItem('bramer-step-guidance-v2',next?'hidden':'visible')}catch{/* optional */}};
 const tip=stepTips[step-1];
 return <section className="bramer-step-guidance" aria-label="단계별 제작 안내">
  {hidden?<button type="button" className="bramer-guidance-toggle" onClick={toggle}>단계별 안내 보기</button>:<>
   <div className="bramer-guidance-head"><strong>{step===1?'처음 사용하시나요?':'이번 단계에서 확인할 내용'}</strong><button type="button" className="bramer-guidance-toggle" onClick={toggle}>안내 숨기기</button></div>
   <p><b>{tip.title}</b> {tip.body}</p>
   {step===1&&<small>브랜드 정보 · 업종 선택 · 로고 등록 · 컬러와 서체 · 최종 설정 순서로 진행됩니다. 회원가입은 필요하지 않습니다.</small>}
  </>}
 </section>;
}

function HelpDiagram({kind}:{kind:'rules'|'colors'|'ratio'|'type'}){
 return <svg className="bramer-help-diagram" viewBox="0 0 260 132" role="img" aria-label="개념 설명용 예시">
 <rect width="260" height="132" fill="#f5f5f5"/>
 {kind==='rules'?<>
 <rect x="48" y="12" width="164" height="72" fill="#ddd" stroke="#999" strokeDasharray="3 3"/>
 <rect x="60" y="24" width="140" height="48" fill="#fff" stroke="#777"/>
 <text x="130" y="54" textAnchor="middle" fontSize="20" fontWeight="700" fill="#222">BRAND</text>
 <path d="M220 24V72M216 24H224M216 72H224M60 91H200M60 87V95M200 87V95" stroke="#555" fill="none"/>
 <text x="228" y="51" fill="#222" fontSize="10">X</text>
 <text x="130" y="105" textAnchor="middle" fontSize="10" fill="#333">최소 너비 (mm / px)</text>
 <text x="130" y="122" textAnchor="middle" fontSize="9" fill="#555">보호 공간 예시: 0.25X</text></>:kind==='colors'?<>
 <rect x="12" y="16" width="132" height="70" fill="#222"/><rect x="144" y="16" width="65" height="70" fill="#ccc"/><rect x="209" y="16" width="39" height="70" fill="#627687"/>
 <text x="78" y="102" textAnchor="middle" fontSize="10" fill="#222">메인</text><text x="176" y="102" textAnchor="middle" fontSize="10" fill="#222">서브</text><text x="229" y="102" textAnchor="middle" fontSize="9" fill="#222">포인트</text>
 <text x="130" y="121" textAnchor="middle" fontSize="9" fill="#555">색상과 면적은 설명용 예시</text></>:kind==='ratio'?<>
 <rect x="20" y="14" width="220" height="100" stroke="#aaa" fill="#fff" strokeDasharray="4 4"/>
 <rect x="58" y="42" width="144" height="40" stroke="#222" fill="#eee"/>
 <text x="130" y="67" textAnchor="middle" fontSize="19" fontWeight="700" fill="#222">BRAND</text>
 <text x="130" y="34" textAnchor="middle" fontSize="9" fill="#555">아트보드</text>
 <text x="130" y="99" textAnchor="middle" fontSize="9" fill="#555">실제 로고 경계</text></>:<>
 <text x="14" y="39" fontSize="22" fontWeight="700" fill="#222">BRAND</text><text x="14" y="58" fontSize="10" fill="#555">제목 서체 · 주요 메시지</text>
 <path d="M14 70H246" stroke="#ccc"/>
 <text x="14" y="91" fontSize="13" fill="#222">브랜드를 소개하는 문장입니다.</text><text x="14" y="110" fontSize="10" fill="#555">본문 서체 · 설명과 정보</text></>}
 </svg>;
}
export function EditorGuidance({pageCount}:{pageCount:number}){
 const [hidden,setHidden]=useState(()=>{try{return localStorage.getItem('bramer-editor-guidance-v1')==='hidden'}catch{return false}});
 const toggle=()=>{const next=!hidden;setHidden(next);try{localStorage.setItem('bramer-editor-guidance-v1',next?'hidden':'visible')}catch{/* optional */}};
 return <section className="bramer-step-guidance bramer-editor-guidance" aria-label="편집 화면 이용 안내">
 {hidden?<button type="button" className="bramer-guidance-toggle" onClick={toggle}>편집 안내 다시 보기</button>:<>
 <div className="bramer-guidance-head"><strong>가이드라인이 완성되었습니다. ({pageCount}페이지)</strong><button type="button" className="bramer-guidance-toggle" onClick={toggle}>안내 숨기기</button></div>
 <div className="bramer-editor-guidance-grid">
 <p><b>01. 페이지 확인</b><br/>미리보기에서 페이지를 선택해 자세히 확인하세요.</p>
 <p><b>02. 문서 수정</b><br/>기본 정보 수정 또는 문서 설정에서 변경하세요.</p>
 <p><b>03. 저장과 다운로드</b><br/>출력할 페이지를 선택한 뒤 PDF 또는 SVG로 저장하세요. 작업 복원용 JSON은 프로젝트 백업에서 저장합니다.</p>
 </div></>}
 </section>;
}
