import {useEffect,useId,useRef,useState} from 'react';

const stepTips=[
 {title:'먼저 공식 브랜드 정보를 입력하세요.',body:'브랜드명과 영문명은 표지와 문서 전체에 사용됩니다. 소개와 슬로건은 선택 사항이며 나중에 수정할 수 있습니다.'},
 {title:'업종은 사용 기준을 검토하기 위한 참고 정보입니다.',body:'기본 17개 항목은 모든 업종에 동일하게 제공됩니다. 해당 업종에서 중요한 사용 환경과 권장 규정을 먼저 확인하세요.'},
 {title:'최종 확정된 벡터 로고를 준비하세요.',body:'SVG 파일을 등록하면 비율, 색상과 구조를 분석합니다. 권장 보호 공간과 최소 너비는 실제 제작 환경에 맞게 조정할 수 있습니다.'},
 {title:'브랜드에서 실제 사용하는 컬러와 서체를 선택하세요.',body:'이미 확정한 색상 코드와 서체를 우선 적용하세요. 아직 기준이 없다면 미리보기를 확인하며 수정할 수 있습니다.'},
 {title:'사용 규정과 응용 디자인을 마지막으로 확인하세요.',body:'명함과 서식에 들어갈 정보는 선택 사항입니다. 규정과 미리보기를 검토한 뒤 가이드라인을 생성하세요.'},
] as const;

export function HelpTip({title,children}:{title:string;children:string}){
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
  {open&&<span id={id} className="bramer-help-bubble" role="note"><strong>{title}</strong><span>{children}</span></span>}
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
