import {useEffect,useMemo,useState} from 'react';
import BramerLogo from './components/BramerLogo';
import {parseLogoSvg} from './engines/svgParser';
import {generateV2Pages,generateBusinessCardSvg} from './guideline-system/v2Pages';
import {localizeGuidelinePages} from './guideline-system/localizeGuideline';
import {downloadAllSvg,downloadSvg} from './export/download';
import type {BrandProject,LogoAsset} from './types/guideline';
import './execution-demo.css';

const assetUrl=import.meta.env.BASE_URL+'elevos-demo-logo.svg';
const sample={
 name:'일레보스',englishName:'ELEVOS',
 description:'ELEVOS는 선수 수집과 팀 구성, 전술 운영을 통해 자신만의 축구 클럽을 성장시키는 온라인 축구 매니지먼트 게임입니다. 다양한 선수와 전술을 조합하고 리그와 컵 대회에 도전하며 감독으로서의 경쟁과 성취를 경험할 수 있습니다.',
 slogan:'Build Your Legacy.',year:'2026',
 colors:{primary:'#040000',secondary:'#BFF928',accent:'#FFFFFF'},
 typography:{title:'Inter',body:'Pretendard'},
 contact:{personName:'ELEVOS TEAM',position:'Game Operations',phone:'',email:'',website:'elevos.co.kr',company:'ELEVOS',address:''},
 applicationOptions:{cardOrientation:'horizontal',cardColor:'primary',cardLogoPosition:'center'} as const
};
const stages=[
 {title:'브랜드 정보',heading:'브랜드를 소개해 주세요.',duration:9400,tip:'공식 브랜드명과 영문명, 소개, 슬로건을 입력합니다. 입력된 문구는 표지와 브랜드 소개, 메시지 페이지에 반영됩니다.',sub:'이 예시의 소개와 슬로건은 시연용으로 작성했습니다.'},
 {title:'업종 선택',heading:'어떤 분야의 브랜드인가요?',duration:4300,tip:'온라인 축구 게임이므로 콘텐츠·엔터테인먼트 업종을 선택합니다. 업종은 운영환경에 맞는 사용 기준을 검토하기 위한 참고정보입니다.',sub:'기본 17개 제작 항목은 업종과 관계없이 동일합니다.'},
 {title:'로고 등록',heading:'브랜드 로고를 올려 주세요.',duration:6800,tip:'실제 ELEVOS의 SVG 원본을 등록합니다. BRAMER가 로고의 그래픽 경계, 비율, 패스와 컬러를 분석해 사용 규정을 추천합니다.',sub:'오른쪽 수치가 아니라 화면에 표시되는 분석값은 실제 엔진에서 산출합니다.'},
 {title:'컬러와 서체',heading:'브랜드 컬러와 서체를 정해 주세요.',duration:5700,tip:'SVG 원본의 블랙과 라임 컬러를 사용하고 화이트를 보조적으로 추가합니다. 제목과 본문 서체를 선택하면 관련 가이드라인 항목에 반영됩니다.',sub:'화이트와 서체는 공식 규정이 아닌 시연용 설정입니다.'},
 {title:'최종 설정',heading:'사용 규정과 응용 디자인 정보',duration:7800,tip:'실제 SVG 분석 결과의 추천값을 적용하고 명함 정보를 입력합니다. 보호 공간과 최소 너비는 검토용이며 실제 사용 환경에 따라 수정할 수 있습니다.',sub:'명함 연락처는 가상의 전화번호나 이메일을 입력하지 않습니다.'},
 {title:'가이드라인 생성',heading:'가이드라인을 생성합니다.',duration:1800,tip:'지금까지 입력한 브랜드 정보와 SVG 분석 데이터를 실제 BRAMER 생성 엔진에 전달합니다.',sub:'결과물은 미리 제작한 이미지가 아니라 현재 입력값을 기반으로 생성됩니다.'},
 {title:'결과물 확인',heading:'ELEVOS 브랜드 가이드라인',duration:0,tip:'완성된 페이지를 선택해 확대해 보세요. 실제 생성된 SVG를 개별 저장하거나 전체 ZIP으로 저장할 수 있습니다.',sub:'실행 예시는 개인 프로젝트와 분리되어 저장되거나 제작 통계에 포함되지 않습니다.'}
] as const;
const industries=['금융·핀테크','커머스·리테일','뷰티·라이프스타일','콘텐츠·엔터테인먼트','모빌리티','생활·서비스 플랫폼','IT·테크 플랫폼','기업·제조·지주'];
const image=(svg:string)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
function TypedField({label,value,ms,start=0,duration=700,multiline=false}:{label:string;value:string;ms:number;start?:number;duration?:number;multiline?:boolean}){
 const chars=Array.from(value);
 const progress=Math.max(0,Math.min(1,(ms-start)/duration));
 const shown=chars.slice(0,Math.floor(chars.length*progress)).join('');
 return <div className={'execution-field'+(ms>=start&&progress<1?' is-typing':'')}><span>{label}</span><div className={multiline?'execution-value multiline':'execution-value'}>{shown||'\u00a0'}{ms>=start&&progress<1&&<i className="execution-caret"/>}</div></div>;
}
export default function ExecutionDemo({onHome,onStart}:{onHome:()=>void;onStart:()=>void}){
 const [logo,setLogo]=useState<LogoAsset|null>(null);
 const [error,setError]=useState('');
 const [stage,setStage]=useState(0);
 const [elapsed,setElapsed]=useState(0);
 const [playing,setPlaying]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [selected,setSelected]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();
  fetch(assetUrl,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('예시 로고를 불러오지 못했습니다.');return r.text()}).then(raw=>setLogo(parseLogoSvg(raw,'elevos-demo-logo.svg'))).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'예시 로고 분석에 실패했습니다.')});
  return()=>controller.abort();
 },[]);
 const project=useMemo<BrandProject|null>(()=>logo?{...sample,logo,rules:{clearSpace:logo.analysis.recommendation.clearSpace,minimumPrintMm:logo.analysis.recommendation.minimumPrintMm,minimumDigitalPx:logo.analysis.recommendation.minimumDigitalPx}}:null,[logo]);
 const result=useMemo(()=>{
  if(stage<5||!project)return {pages:[],error:''};
  try{return {pages:localizeGuidelinePages(generateV2Pages(project),'ko'),error:''}}catch(e){return {pages:[],error:e instanceof Error?e.message:'문서 생성에 실패했습니다.'}}
 },[stage>=5,project]);
 const pages=result.pages;
 const pageImages=useMemo(()=>pages.map(page=>({...page,image:image(page.svg)})),[pages]);
 const cardImages=useMemo(()=>project?[image(generateBusinessCardSvg(project)),image(generateBusinessCardSvg(project,true))]:[],[project]);
 const total=stages.reduce((sum,s)=>sum+s.duration,0);
 const progress=Math.min(100,(stages.slice(0,stage).reduce((sum,s)=>sum+s.duration,0)+elapsed)/total*100);
 const move=(next:number)=>{setStage(Math.max(0,Math.min(stages.length-1,next)));setElapsed(0);setSelected(null)};
 useEffect(()=>{
  if(!playing||!logo||stage>=6||error||result.error)return;
  let previous=performance.now();
  const id=window.setInterval(()=>{const now=performance.now();const delta=Math.min(120,now-previous);previous=now;setElapsed(t=>Math.min(stages[stage].duration,t+delta))},40);
  return()=>clearInterval(id);
 },[playing,logo,stage,error,result.error]);
 useEffect(()=>{
  if(playing&&stage<6&&elapsed>=stages[stage].duration){setStage(stage+1);setElapsed(0);}
 },[playing,stage,elapsed]);
 useEffect(()=>{if(stage===6)setPlaying(false)},[stage]);
 const replay=()=>{move(0);setPlaying(true);setError('')};
 const advance=()=>{const next=Math.min(stages.length-1,stage+1);move(next);setPlaying(next<stages.length-1)};
 const valueMs=stage===6?0:elapsed;
 const analysis=logo?.analysis;
 const active=pageImages.find(p=>p.id===selected);
 const exportZip=async()=>{setBusy(true);setError('');try{await downloadAllSvg(pages,'ELEVOS-demo')}catch(e){setError(e instanceof Error?e.message:'저장하지 못했습니다.')}finally{setBusy(false)}};
 return <div className="execution-demo">
  <header className="execution-header"><div><button type="button" className="execution-brand" onClick={onHome} aria-label="BRAMER 홈"><BramerLogo/></button><span>실행 예시</span></div><button type="button" onClick={onStart} className="execution-primary">직접 만들기</button></header>
  <main className="execution-main">
   <div className="execution-intro"><div><h1>실행 예시</h1><p>실제 ELEVOS 로고를 사용해 브랜드 가이드라인이 완성되는 과정을 확인하세요.</p></div><span className="execution-sample"><img src={assetUrl} alt="ELEVOS 원본 로고"/>시연용 브랜드</span></div>
   <div className="execution-progress" role="progressbar" aria-label="시연 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><i style={{width:progress+'%'}}/></div>
   <nav className="execution-steps" aria-label="시연 단계">{stages.map((s,i)=><button type="button" key={s.title} aria-current={i===stage?'step':undefined} disabled={!logo} className={i===stage?'active':i<stage?'done':''} onClick={()=>{setPlaying(false);move(i);setElapsed(s.duration)}}><span>{String(i+1).padStart(2,'0')}</span>{s.title}</button>)}</nav>
   <div className="execution-control"><div><button type="button" disabled={!logo||stage===0} onClick={()=>{setPlaying(false);move(stage-1);setElapsed(stages[stage-1].duration)}}>이전</button><button type="button" disabled={!logo||stage===6} onClick={()=>setPlaying(v=>!v)}>{playing?'일시정지':'재생'}</button><button type="button" disabled={!logo} onClick={replay}>다시 보기</button><button type="button" disabled={!logo||stage===6} onClick={advance}>다음</button></div><span>{stage+1} / {stages.length} 단계</span></div>
   {(!logo&&!error)&&<p role="status">실행 예시를 준비하고 있습니다.</p>}
   {(error||result.error)&&<p role="alert" className="execution-error">{error||result.error}</p>}
   {logo&&<div className={'execution-workspace'+(stage===6?' is-result':'')}>
    <section className="execution-panel" aria-label={stages[stage].heading}>
     <h2>{stages[stage].heading}</h2>
     {stage===0&&<><div className="execution-two"><TypedField label="브랜드명 *" value={sample.name} ms={valueMs} start={250}/><TypedField label="영문 브랜드명 *" value={sample.englishName} ms={valueMs} start={1200}/></div><TypedField label="브랜드 설명" value={sample.description} ms={valueMs} start={2100} duration={4900} multiline/><div className="execution-two"><TypedField label="슬로건" value={sample.slogan} ms={valueMs} start={7150} duration={850}/><TypedField label="제작 연도" value={sample.year} ms={valueMs} start={8100}/></div></>}
     {stage===1&&<><p>브랜드 업종</p><div className="execution-industries">{industries.map((v,i)=><div key={v} className={i===3&&valueMs>800?'selected':''}>{v}{i===3&&valueMs>800&&<span>✓</span>}</div>)}</div>{valueMs>1700&&<p className="execution-note">디지털 서비스와 게임 화면에서 로고의 식별성, 컬러 대비, 서체의 일관성을 검토합니다.</p>}<p className="execution-note">기본 제작 항목 17개 · 문서 26페이지</p></>}
     {stage===2&&<><div className={'execution-upload'+(valueMs>650?' loaded':'')}>{valueMs>650?<><img src={assetUrl} alt="등록한 ELEVOS 로고"/><span>✓ elevos-demo-logo.svg</span></>:<span>SVG 로고 파일 선택</span>}</div>{valueMs>1800&&analysis&&<><div className="execution-metrics"><div><span>시각 영역 비율</span><strong>{analysis.geometry.visualAspectRatio.toFixed(2)} : 1</strong></div><div><span>구조 복잡도</span><strong>{analysis.structure.complexityScore} / 100</strong></div><div><span>패스 수</span><strong>{analysis.structure.pathCount}</strong></div></div><div className="execution-swatches">{logo.colors.map(c=><div key={c}><i style={{background:c}}/>{c}</div>)}</div></>}{valueMs>3700&&analysis&&<div className="execution-note">추천 규정 · {analysis.recommendation.clearSpace.toFixed(2)}X · {analysis.recommendation.minimumPrintMm}mm · {analysis.recommendation.minimumDigitalPx}px</div>}</>}
     {stage===3&&<><div className="execution-colors">{Object.values(sample.colors).map((c,i)=><div key={c}><div style={{background:valueMs>400+i*600?c:'#eee'}}/><strong>{['메인 컬러','서브 컬러','포인트 컬러'][i]}</strong><span>{valueMs>400+i*600?c:''}</span></div>)}</div><div className="execution-two"><TypedField label="제목 서체" value="Inter" ms={valueMs} start={2800}/><TypedField label="본문 서체" value="Pretendard" ms={valueMs} start={3800}/></div><div className="execution-type-example">Aa Bb Cc <span>브랜드 아이덴티티</span></div></>}
     {stage===4&&project&&<><div className="execution-metrics"><div><span>보호 공간</span><strong>{valueMs>500?project.rules.clearSpace.toFixed(2)+'X':'—'}</strong></div><div><span>인쇄 최소 너비</span><strong>{valueMs>900?project.rules.minimumPrintMm+'mm':'—'}</strong></div><div><span>디지털 최소 너비</span><strong>{valueMs>1300?project.rules.minimumDigitalPx+'px':'—'}</strong></div></div><div className="execution-two"><TypedField label="담당자 (예시)" value={sample.contact.personName} ms={valueMs} start={1800}/><TypedField label="직책 (예시)" value={sample.contact.position} ms={valueMs} start={2900}/><TypedField label="회사명" value={sample.contact.company} ms={valueMs} start={4000}/><TypedField label="웹사이트" value={sample.contact.website} ms={valueMs} start={4900}/></div>{valueMs>5900&&<div className="execution-two execution-cards">{cardImages.map((src,i)=><img key={src} src={src} alt={i?'명함 뒷면':'명함 앞면'}/>)}</div>}</>}
     {stage===5&&<div className="execution-generating" role="status"><div className="execution-loader"/><strong>브랜드 가이드라인 구성 중</strong><p>로고 규정, 컬러, 서체와 응용 디자인을 문서로 구성합니다.</p></div>}
     {stage===6&&pages.length>0&&<><div className="execution-result-heading"><span>{pages.length}페이지 생성 완료</span><button type="button" disabled={busy} onClick={()=>void exportZip()}>{busy?'저장 중…':'전체 SVG 저장'}</button></div>{active&&<div className="execution-detail"><div><strong>{active.subtitle||active.title}</strong><button type="button" onClick={()=>setSelected(null)}>전체 보기</button><button type="button" onClick={()=>{try{downloadSvg(active,'ELEVOS-demo')}catch(e){setError(e instanceof Error?e.message:'저장하지 못했습니다.')}}}>SVG 저장</button></div><img src={active.image} alt={active.subtitle||active.title}/></div>}<div className="execution-gallery">{pageImages.map((page,i)=><button type="button" key={page.id} onClick={()=>setSelected(page.id)} aria-pressed={selected===page.id} style={{animationDelay:Math.min(i*45,700)+'ms'}}><img loading="lazy" src={page.image} alt={page.subtitle||page.title}/><span>{String(i+1).padStart(2,'0')} · {page.subtitle||page.title}</span></button>)}</div></>}
     {stage<5&&<div className="execution-panel-footer"><span>{stage+1} / 5 제작 단계</span><button type="button" className={'execution-primary'+(elapsed>=stages[stage].duration-400?' ready':'')} onClick={advance}>{stage===4?'가이드라인 생성':'다음'}</button></div>}
    </section>
    <aside className="execution-coach"><div className="execution-bubble"><span>BRAMER 이용 안내 · {String(stage+1).padStart(2,'0')}</span><strong>{stages[stage].title}</strong><p>{stages[stage].tip}</p><small>{stages[stage].sub}</small></div><div className="execution-note">자동 입력은 실행 예시에서만 진행되며 기존 프로젝트는 변경되지 않습니다.</div>{stage===6&&<button className="execution-primary" type="button" onClick={onStart}>내 브랜드로 만들기</button>}</aside>
   </div>}
  </main>
 </div>;
}
