import WorkspaceNav from './components/WorkspaceNav';
import BramerLogo from './components/BramerLogo';

type Props = {
  onHome:()=>void;
  onProjects:()=>void;
  onGuide:()=>void;
  onNew:()=>void;
  onHelp:()=>void;
};

const steps = [
  {number:'01',title:'브랜드 정보 입력',description:'브랜드명과 영문명을 입력하세요. 소개와 슬로건은 선택 사항입니다.',detail:'입력한 문구는 브랜드 소개와 메시지 페이지에 반영됩니다.'},
  {number:'02',title:'업종 선택',description:'8개 업종 중 해당 분야를 선택하고 권장 기준을 확인하세요.',detail:'기본 17개 제작 항목은 업종에 관계없이 같으며, 업종별 가이드는 참고용 제안입니다.'},
  {number:'03',title:'로고 등록',description:'SVG 로고 파일을 올려 주세요.',detail:'업로드 후 로고의 실제 영역, 비율, 색상을 분석합니다. AI 원본 파일 자체는 직접 업로드할 수 없습니다.'},
  {number:'04',title:'컬러와 서체',description:'브랜드 컬러와 제목·본문 서체를 선택하세요.',detail:'선택한 컬러와 서체가 가이드라인에 반영됩니다.'},
  {number:'05',title:'최종 설정',description:'보호 공간과 최소 너비를 확인하고 명함·서식 정보를 입력하세요.',detail:'권장 규정을 검토한 뒤 가이드라인을 생성하고 PDF 또는 SVG로 저장하세요.'},
] as const;

const questions = [
 {title:'이전 작업은 어디에서 다시 열 수 있나요?',answer:'왼쪽의 내 프로젝트에서 현재 브라우저에 자동 저장된 프로젝트를 열 수 있습니다. 회원 계정이나 클라우드 동기화 기능은 아직 제공하지 않습니다.'},
 {title:'다른 컴퓨터에서도 같은 프로젝트를 사용할 수 있나요?',answer:'현재 프로젝트는 사용 중인 브라우저에 저장됩니다. 다른 기기에서 이어서 작업하려면 프로젝트 백업(JSON)을 저장한 뒤 불러오세요.'},
 {title:'Adobe Illustrator의 AI 파일을 바로 업로드할 수 있나요?',answer:'현재는 SVG 파일만 지원합니다. Illustrator에서 파일 → 다른 이름으로 저장 → SVG를 선택해 내보내 주세요.'},
 {title:'자동 생성된 로고 규칙을 바로 납품해도 되나요?',answer:'최소 크기와 보호 공간은 제안값입니다. 실제 브랜드의 승인된 규정, 사용 매체, 인쇄 및 디지털 환경을 확인한 후 확정해 주세요.'},
 {title:'명함·스티커·봉투는 바로 인쇄 가능한가요?',answer:'편집 가능한 기본 SVG 디자인을 제공합니다. 인쇄 전 도련, 도무송, 봉투 전개도, 인쇄 컬러와 서체를 별도로 확인해야 합니다.'},
] as const;

export default function HelpView({onHome,onProjects,onGuide,onNew,onHelp}:Props) {
 return <div className="bramer-dash bramer-help-page">
  <header className="bramer-dash-header">
    <button type="button" className="bramer-dash-logo" onClick={onHome} aria-label="BRAMER 홈"><BramerLogo /></button>
    <span className="bramer-dash-product">브랜드 가이드라인 제작</span>
    <button type="button" className="bramer-dash-header-start" onClick={onNew}>새 가이드라인 만들기</button>
  </header>
  <div className="bramer-dash-layout">
    <aside className="bramer-dash-sidebar" aria-label="서비스 메뉴">
      <div>
        <WorkspaceNav active="help" onHome={onHome} onProjects={onProjects} onGuide={onGuide} onHelp={onHelp} onNew={onNew}/>
        <nav className="bramer-help-local-nav" aria-label="사용 방법 목차">
          <span>문서 목차</span>
          <button type="button" onClick={()=>document.getElementById('help-overview')?.scrollIntoView({behavior:'smooth',block:'start'})}>시작하기</button>
          <button type="button" onClick={()=>document.getElementById('help-steps')?.scrollIntoView({behavior:'smooth',block:'start'})}>제작 과정</button>
          <button type="button" onClick={()=>document.getElementById('help-files')?.scrollIntoView({behavior:'smooth',block:'start'})}>준비할 자료</button>
          <button type="button" onClick={()=>document.getElementById('help-output')?.scrollIntoView({behavior:'smooth',block:'start'})}>결과물과 저장</button>
          <button type="button" onClick={()=>document.getElementById('help-faq')?.scrollIntoView({behavior:'smooth',block:'start'})}>자주 묻는 질문</button>
        </nav>
      </div>
      <div className="bramer-dash-sidebar-bottom"><p>브랜드 가이드라인 제작을 위한 BRAMER 사용 안내입니다.</p></div>
    </aside>
    <main className="bramer-dash-content bramer-help-content">
      <div className="bramer-help-document">
        <section id="help-overview" className="bramer-help-intro">
          
          <h1>BRAMER 사용 가이드</h1>
          <p className="bramer-help-lead">회원가입 없이 제작할 수 있습니다. 브랜드명과 SVG 로고를 준비해 주세요.</p>
          <div className="bramer-help-intro-actions">
            <button type="button" className="bramer-dash-primary" onClick={onNew}>가이드라인 만들기</button>
            <button type="button" className="bramer-help-secondary" onClick={onProjects}>이전 프로젝트 열기</button>
          </div>
        </section>

        <section className="bramer-help-hero-graphic" aria-label="BRAMER 제작 흐름">
          <div className="bramer-help-hero-brand">
            <small>Brand Identity Guidelines</small>
          </div>
          <div className="bramer-help-graphic-steps">
            <div><b>01</b><span>브랜드 정보</span></div>
            <div><b>02</b><span>로고 등록</span></div>
            <div><b>03</b><span>사용 규정</span></div>
            <div><b>04</b><span>PDF / SVG</span></div>
          </div>
          <span className="bramer-help-hero-footer"></span>
        </section>

        <section id="help-steps" className="bramer-help-chapter">
          <div className="bramer-help-chapter-heading"><span>01</span><h2>제작 과정</h2></div>
          <div className="bramer-help-steps-list">
            {steps.map(step=><article key={step.number} className="bramer-help-step">
              <span>{step.number}</span>
              <div><h3>{step.title}</h3><p>{step.description}</p><small>{step.detail}</small></div>
            </article>)}
          </div>
        </section>

        <section id="help-files" className="bramer-help-chapter">
          <div className="bramer-help-chapter-heading"><span>02</span><h2>준비할 자료</h2><p>브랜드명과 SVG 로고는 필수이며 명함과 서식 정보는 선택 사항입니다.</p></div>
          <div className="bramer-help-info-grid">
            <article><span>기본 자료</span><strong>브랜드명 · 로고 · 컬러</strong><p>국문·영문 브랜드명, SVG 로고, 브랜드 컬러와 제목·본문 서체.</p></article>
            <article><span>브랜드 내용</span><strong>소개 · 슬로건</strong><p>브랜드를 설명하는 공식 문구와 주요 메시지를 입력해 주세요.</p></article>
            <article><span>응용 정보</span><strong>연락처 · 회사 주소</strong><p>명함·레터헤드·봉투에 활용할 이름, 직책, 이메일, 회사 정보를 입력합니다.</p></article>
          </div>
          <button type="button" className="bramer-help-text-link" onClick={onGuide}>업종별로 참고할 규칙 살펴보기</button>
        </section>

        <section id="help-output" className="bramer-help-chapter">
          <div className="bramer-help-chapter-heading"><span>03</span><h2>결과물과 프로젝트 저장</h2><p>파일 저장과 프로젝트 백업의 차이를 확인하세요.</p></div>
          <div className="bramer-help-output-grid">
            <div><span>01</span><strong>PDF</strong><p>선택한 페이지를 인쇄 창에서 PDF로 저장하세요. 기본 26페이지, A4 가로형입니다.</p></div>
            <div><span>02</span><strong>SVG</strong><p>페이지별 SVG 또는 선택한 페이지 전체를 ZIP으로 저장할 수 있습니다.</p></div>
            <div><span>03</span><strong>프로젝트 백업 (JSON)</strong><p>편집 데이터를 백업하고 다른 기기에서 가져올 수 있습니다.</p></div>
          </div>
          <div className="bramer-help-storage-note"><strong>저장 안내</strong><p>프로젝트는 현재 브라우저에 저장됩니다. 브라우저 데이터를 지우기 전에 JSON 파일로 백업해 주세요.</p></div>
        </section>

        <section id="help-faq" className="bramer-help-chapter bramer-help-faq">
          <div className="bramer-help-chapter-heading"><span>04</span><h2>자주 묻는 질문</h2></div>
          {questions.map(item=><details key={item.title}><summary>{item.title}</summary><p>{item.answer}</p></details>)}
        </section>
        <footer className="bramer-help-document-footer"><span>브랜드 가이드라인 제작 안내</span></footer>
      </div>
    </main>
  </div>
 </div>;
}
