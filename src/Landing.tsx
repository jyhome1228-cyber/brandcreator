import { useEffect, useMemo, useRef, useState, type TouchEvent, type KeyboardEvent } from 'react';
import BramerLogo from './components/BramerLogo';
import { parseLogoSvg } from './engines/svgParser';
import { generateV2Pages } from './guideline-system/v2Pages';
import { localizeGuidelinePages } from './guideline-system/localizeGuideline';
import type { BrandProject } from './types/guideline';

type LandingProps = { onStart: () => void; onManifesto: () => void };

const audiences = [
  {
    key: 'designer', audience: '브랜드 디자이너',
    titleTop: '로고 디자인을 마쳤다면,', titleBottom: '가이드라인까지 완성하세요.',
    enTop: 'Your logo is ready.', enBottom: 'Now create its guidelines.',
    enDescription: 'Generate, refine and export brand guidelines.',
    description: '반복되는 가이드라인 제작을 줄이고, 로고 사용 규정부터 명함까지 한 번에 정리하세요.',
  },
  {
    key: 'brand', audience: '브랜드 운영 기업',
    titleTop: '로고가 있다면,', titleBottom: '브랜드의 기준을 만들어 보세요.',
    enTop: 'Already have a logo?', enBottom: 'Define your brand standards.',
    enDescription: 'Keep your logo, colors, typography and stationery consistent.',
    description: '로고, 컬러, 서체의 사용 기준을 정리하고 팀과 공유하세요.',
  },
] as const;

const bramerSampleBase: BrandProject = {
  name: '브레이머',
  englishName: 'BRAMER',
  description: 'BRAMER는 로고를 완성한 이후에도 브랜드가 일관된 모습으로 사용될 수 있도록 돕는 브랜드 가이드라인 제작 도구입니다. 로고의 비례와 보호 공간, 최소 사용 크기부터 컬러와 타이포그래피, 명함과 공식 서식에 이르기까지 다양한 제작 기준을 하나의 문서로 정리합니다. 디자이너는 반복적인 문서 작업을 줄이고 브랜드 운영자는 명확한 기준을 공유할 수 있습니다. BRAMER는 디자인 결과물이 실제 업무와 다양한 접점에서 지속적으로 활용되도록 돕는 체계적인 제작 환경을 지향합니다.',
  slogan: 'From Logo to Brand Standards.',
  year: '2026',
  logo: null,
  colors: { primary: '#000000', secondary: '#FFFFFF', accent: '#777777' },
  typography: { title: 'Inter', body: 'Pretendard' },
  rules: { clearSpace: 0.25, minimumPrintMm: 10, minimumDigitalPx: 40 },
  contact: { personName: '홍길동', position: 'Brand Designer', phone: '010-1234-5678', email: 'hello@bramer.kr', website: 'www.bramer.kr', company: 'BRAMER', address: '서울특별시 성동구 성수이로12길 8, 4층' },
};

function GuidelinePreview({ english }: { english: boolean }) {
  const [mobilePreview, setMobilePreview] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches
  );
  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const onChange = () => setMobilePreview(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  const [sampleProject, setSampleProject] = useState<BrandProject | null>(null);
  const [sampleError, setSampleError] = useState(false);
  const [index, setIndex] = useState(0);
  const [previewMode, setPreviewMode] = useState<'overview' | 'detail'>('overview');
  const [outgoingSvg, setOutgoingSvg] = useState<string | null>(null);
  const [transitionDirection, setTransitionDirection] = useState<'forward' | 'backward'>('forward');
  const [transitionKey, setTransitionKey] = useState(0);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartX = useRef<number | null>(null);
  const changePage = (next: number, total: number) => {
    if (!total) return;
    const normalized = ((next % total) + total) % total;
    if (normalized === index) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setTransitionDirection(next < index ? 'backward' : 'forward');
    setOutgoingSvg(!reduceMotion && pages[index] ? pages[index].svg : null);
    setTransitionKey(key => key + 1);
    setIndex(normalized);
    leaveTimer.current = setTimeout(() => setOutgoingSvg(null), 540);
  };
  useEffect(() => () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
  }, []);
  useEffect(() => {
    let cancelled = false;
    const source = window.location.pathname.startsWith("/brandcreator/") ? "/brandcreator/bramer-sample-logo.svg" : "/bramer-sample-logo.svg";
    fetch(source)
      .then(response => { if (!response.ok) throw new Error('Sample logo unavailable'); return response.text(); })
      .then(svg => {
        if (!cancelled) {
          // Preview-only monochrome variant; original source asset remains unchanged.
          const logo = parseLogoSvg(svg.replace(/#231815/gi, '#000000'), 'bramer-sample-logo.svg');
          setSampleProject({
            ...bramerSampleBase,
            logo,
            rules: {
              clearSpace: logo.analysis.recommendation.clearSpace,
              minimumPrintMm: logo.analysis.recommendation.minimumPrintMm,
              minimumDigitalPx: logo.analysis.recommendation.minimumDigitalPx,
            },
          });
        }
      })
      .catch(() => { if (!cancelled) setSampleError(true); });
    return () => { cancelled = true; };
  }, []);
  const pages = useMemo(() => {
    if (!sampleProject) return [];
    const generated = localizeGuidelinePages(generateV2Pages(sampleProject), english ? 'en' : 'ko');
    // The BRAMER demo uses a strict monochrome presentation. Other brands
    // retain the original guideline engine's guide and warning colors.
    const monochrome = (svg: string) => svg.replace(
      /#(?:5CC4D3|7297BD|91A9C1|93B7C8|B95151|B04343|E25555|B45A2A)/gi,
      '#767676',
    );
    return generated.map(page => ({ ...page, svg: monochrome(page.svg) }));
  }, [sampleProject, english]);
  useEffect(() => { if (index >= pages.length && pages.length) setIndex(0); }, [pages.length, index]);
  const onSwipeStart = (event: TouchEvent<HTMLDivElement>) => { touchStartX.current = event.touches[0]?.clientX ?? null; };
  const onSwipeEnd = (event: TouchEvent<HTMLDivElement>) => {
    const x = touchStartX.current;
    touchStartX.current = null;
    if (x === null || !event.changedTouches[0]) return;
    const dx = event.changedTouches[0].clientX - x;
    if (Math.abs(dx) > 45) changePage(index + (dx < 0 ? 1 : -1),pages.length);
  };
  const onPreviewKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key==='ArrowRight'){event.preventDefault();changePage(index+1,pages.length);}
    if (event.key==='ArrowLeft'){event.preventDefault();changePage(index-1,pages.length);}
    if (event.key==='Home'){event.preventDefault();changePage(0,pages.length);}
    if (event.key==='End'){event.preventDefault();changePage(pages.length-1,pages.length);}
  };
  const current = pages[index];
  const selectedImage = useMemo(() => current ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(current.svg)}` : '', [current]);
  const overviewImages = useMemo(
    () => pages.map(page => ({ id: page.id, title: page.title, image: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(page.svg)}` })),
    [pages],
  );
  const showDetail = (pageIndex: number) => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setOutgoingSvg(null);
    setTransitionKey(key => key + 1);
    setIndex(pageIndex);
    setPreviewMode('detail');
  };
  return (
    <div className="bramer-preview bramer-engine-preview" data-reveal>
      {mobilePreview ? (
        <div className="bramer-mobile-guideline-carousel" role="region" aria-label={english ? 'Guideline samples' : '가이드라인 예시'}>
          {pages.length ? <>
            <div className="bramer-mobile-guideline-paper" onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd} onKeyDown={onPreviewKey} tabIndex={0}>
              <img key={current.id} src={selectedImage} alt={current.title + ' — ' + current.subtitle} draggable={false} />
            </div>
            <div className="bramer-mobile-guideline-controls">
              <button type="button" onClick={()=>changePage(index-1,pages.length)} aria-label={english?'Previous page':'이전 페이지'}>‹</button>
              <div aria-live="polite"><strong>{current.title}</strong><span>{String(index+1).padStart(2,'0')} / {pages.length}</span></div>
              <button type="button" onClick={()=>changePage(index+1,pages.length)} aria-label={english?'Next page':'다음 페이지'}>›</button>
            </div>
            <div className="bramer-mobile-guideline-progress"><i style={{width:((index+1)/pages.length*100)+'%'}}/></div>
          </> : <p role="status">{sampleError ? (english?'Preview unavailable':'미리보기를 불러올 수 없습니다.') : (english?'Preparing preview…':'가이드라인을 준비하고 있습니다…')}</p>}
        </div>
      ) : (
      <>
      <div className="bramer-preview-view-switch" role="group" aria-label={english ? 'Select guideline view' : '가이드라인 보기 방식'}>
        <button type="button" className={previewMode === 'overview' ? 'active' : ''} aria-pressed={previewMode === 'overview'}
          onClick={() => setPreviewMode('overview')}>{english ? 'View all' : '전체 보기'}</button>
        <button type="button" className={previewMode === 'detail' ? 'active' : ''} aria-pressed={previewMode === 'detail'}
          onClick={() => setPreviewMode('detail')}>{english ? 'Page view' : '페이지 보기'}</button>
      </div>
      {previewMode === 'overview' ? (
        <section className="bramer-preview-overview" aria-label={english ? 'Complete guideline gallery' : '전체 브랜드 가이드라인 보기'}>
          <div className="bramer-preview-overview-head">
            <span>{english ? 'BRAMER BRAND GUIDELINES' : 'BRAMER 브랜드 가이드라인'}</span>
            <span>{String(pages.length).padStart(2, '0')} {english ? 'PAGES' : '페이지'}</span>
          </div>
          {pages.length ? (
            <div className="bramer-preview-gallery">
              {overviewImages.map((page, pageIndex) => (
                <button type="button" className="bramer-preview-gallery-card" key={page.id}
                  title={page.title} aria-label={english ? `Open page ${pageIndex + 1}: ${page.title}` : `${pageIndex + 1}페이지 ${page.title} 자세히 보기`}
                  onClick={() => showDetail(pageIndex)}>
                  <span className="bramer-preview-gallery-paper">
                    <img src={page.image} alt="" loading={pageIndex < 10 ? 'eager' : 'lazy'} draggable={false}/>
                  </span>
                  <span className="bramer-preview-gallery-meta"><span>{String(pageIndex + 1).padStart(2,'0')}</span><span>{page.title}</span></span>
                </button>
              ))}
            </div>
          ) : (
            <p className="bramer-engine-loading" role="status">{sampleError ? (english ? 'Preview unavailable' : '미리보기를 불러올 수 없습니다.') : (english ? 'Preparing pages…' : '가이드라인을 준비하고 있습니다…')}</p>
          )}
        </section>
      ) : (
        <div className="bramer-preview-window bramer-preview-detail-view">
          <div className="bramer-preview-toolbar" aria-label={english ? 'Guideline page number' : '가이드라인 페이지 번호'}>
            <span className="bramer-preview-page-count">{pages.length ? `${String(index+1).padStart(2,'0')} / ${String(pages.length).padStart(2,'0')}` : '—'}</span>
          </div>
          <div className="bramer-preview-canvas bramer-engine-canvas bramer-engine-side-controls" aria-live="polite" tabIndex={0} role="region"
            aria-label={english ? 'Guideline sample, use arrow keys or swipe to change pages' : '가이드라인 미리보기, 방향키 또는 스와이프로 페이지 이동'}
            onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd} onKeyDown={onPreviewKey}>
            <div className="bramer-preview-page-stage">
              {outgoingSvg ? <img aria-hidden="true" alt="" className={`bramer-engine-exit-page ${transitionDirection}`}
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(outgoingSvg)}`} /> : null}
              {current ? <img className={`bramer-engine-page bramer-engine-enter-page ${transitionDirection}`}
                key={current.id+'-'+transitionKey+(english?'-en':'-ko')} src={selectedImage}
                alt={`${current.title} — ${current.subtitle}`} loading="eager"/> :
                <p className="bramer-engine-loading" role="status">{sampleError?(english?'Preview unavailable':'미리보기를 불러올 수 없습니다.'):(english?'Preparing preview…':'미리보기를 준비하고 있습니다…')}</p>}
            </div>
            {pages.length>0 && <>
              <button type="button" className="bramer-preview-side-button previous" onClick={()=>changePage(index-1,pages.length)}
                aria-label={english?'Previous page':'이전 페이지'}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" width="23" height="23"><path d="M14.5 5.5 8 12l6.5 6.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
              <button type="button" className="bramer-preview-side-button next" onClick={()=>changePage(index+1,pages.length)}
                aria-label={english?'Next page':'다음 페이지'}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" width="23" height="23"><path d="M9.5 5.5 16 12l-6.5 6.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
            </>}
          </div>
          {pages.length>0 && <div className="bramer-preview-page-select">
            <label className="bramer-engine-jump"><span className="bramer-sr-only">{english?'Select page':'페이지 선택'}</span>
              <select aria-label={english?'Jump to page':'페이지 바로 이동'} value={index}
                onChange={event=>changePage(Number(event.target.value),pages.length)}>
                {pages.map((page,i)=><option value={i} key={page.id}>{String(i+1).padStart(2,'0')} · {page.title}</option>)}
              </select>
            </label>
          </div>}
        </div>
      )}
      </>
      )}
    </div>
  );
}

export default function Landing({ onStart, onManifesto }: LandingProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [language, setLanguage] = useState<'ko' | 'en'>(() => { try { return localStorage.getItem('bramer-site-language') === 'en' ? 'en' : 'ko'; } catch { return 'ko'; } });
  const en = language === 'en';
  const tr = (ko: string, english: string) => en ? english : ko;
  const changeLanguage = (next: 'ko' | 'en') => { setLanguage(next); try { localStorage.setItem('bramer-site-language', next); } catch { /* optional preference */ } };
  const [audienceIndex, setAudienceIndex] = useState(0);
  const [rollPaused, setRollPaused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const startUsing = () => { setMobileMenuOpen(false); onStart(); };
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [mobileMenuOpen]);
  useEffect(() => {
    if (rollPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const interval = window.setInterval(() => setAudienceIndex(index => (index + 1) % audiences.length), 4000);
    return () => window.clearInterval(interval);
  }, [rollPaused]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('bramer-is-visible');
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -25px 0px' });
    targets.forEach(el => { el.classList.add('bramer-will-reveal'); observer.observe(el); });
    return () => { observer.disconnect(); targets.forEach(el => el.classList.remove('bramer-will-reveal')); };
  }, []);
  return <div className="bramer-landing" ref={rootRef}>
    <header className="bramer-site-header">
      <div className="bramer-site-header-inner">
        <a className="bramer-site-logo" href="#top" aria-label="Bramer 홈"><BramerLogo light /></a>
        <nav aria-label={tr("메인 메뉴", "Main navigation")} className="bramer-site-menu">
          <a href="#preview">{tr("서비스 소개","Overview")}</a>
          <a href="#how">{tr("이용 방법","How it works")}</a>
          <a href="#/guide">{tr("업종별 가이드","Industry guide")}</a>
          <a href="#/technology" onClick={event=>{event.preventDefault();onManifesto()}}>{tr("기술 소개","Technology")}</a>
        </nav>
        <div className="bramer-site-actions">
          <div className="bramer-language-switch" aria-label="Language"><button type="button" className={!en ? "active" : ""} aria-pressed={!en} onClick={() => changeLanguage("ko")}>KO</button><span>/</span><button type="button" className={en ? "active" : ""} aria-pressed={en} onClick={() => changeLanguage("en")}>EN</button></div>
          <button type="button" className="bramer-site-start" onClick={startUsing}>{tr("시작하기","Get started")}</button>
          <button type="button" className="bramer-mobile-menu-trigger" aria-label={mobileMenuOpen ? tr("메뉴 닫기","Close menu") : tr("메뉴 열기","Open menu")} aria-expanded={mobileMenuOpen} aria-controls="bramer-mobile-site-nav" onClick={() => setMobileMenuOpen(open => !open)}>
            <span/><span/>
          </button>
        </div>
      </div>
      {mobileMenuOpen && <div className="bramer-mobile-menu-backdrop" onClick={() => setMobileMenuOpen(false)} />}
      <nav id="bramer-mobile-site-nav" className={`bramer-mobile-menu ${mobileMenuOpen ? 'open' : ''}`} aria-label={tr("모바일 메뉴","Mobile navigation")} aria-hidden={!mobileMenuOpen}>
        <a href="#preview" onClick={() => setMobileMenuOpen(false)}>{tr("서비스 소개","Overview")}</a>
        <a href="#how" onClick={() => setMobileMenuOpen(false)}>{tr("이용 방법","How it works")}</a>
        <a href="#/guide" onClick={() => setMobileMenuOpen(false)}>{tr("업종별 가이드","Industry guide")}</a>
        <a href="#/technology" onClick={event => {event.preventDefault();setMobileMenuOpen(false);onManifesto()}}>{tr("기술 소개","Technology")}</a>
      </nav>
    </header>

    <main id="top">
      <section className="bramer-home-hero">
        <div className="bramer-hero-image-layer" aria-hidden="true">
          <div className={`bramer-hero-image ${audiences[audienceIndex].key === 'designer' ? 'bramer-hero-image-right' : 'bramer-hero-image-left'}`}/>
        </div>
        <div className="bramer-home-hero-content" data-reveal>
          <p className="bramer-home-overline">{tr("브랜드 가이드라인 제작 도구","BRAND GUIDELINE CREATOR")}</p>
          <div className="bramer-hero-rotation" aria-label="기업과 디자이너를 위한 서비스 소개"
            onMouseEnter={() => setRollPaused(true)}
            onMouseLeave={() => setRollPaused(false)}
            onFocusCapture={() => setRollPaused(true)}
            onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setRollPaused(false); }}>
            <div className="bramer-hero-rotation-stage" aria-live="off">
              <div className="bramer-hero-rotation-slide" key={audiences[audienceIndex].key}>
                <h1>{en ? audiences[audienceIndex].enTop : audiences[audienceIndex].titleTop}<br/><span>{en ? audiences[audienceIndex].enBottom : audiences[audienceIndex].titleBottom}</span></h1>
                <p className="bramer-hero-slide-description">{en ? audiences[audienceIndex].enDescription : audiences[audienceIndex].description}</p>
              </div>
            </div>
            <div className="bramer-roller-controls" aria-label="대상별 소개 선택">
              {audiences.map((item,index) => <button key={item.key} type="button"
                aria-label={item.audience + ' 소개 보기'} aria-pressed={index === audienceIndex}
                className={index === audienceIndex ? 'active' : ''}
                onClick={() => setAudienceIndex(index)}/>)}
            </div>
          </div>
          <button type="button" className="bramer-home-primary" onClick={startUsing}>{tr("무료로 사용하기","Start for free")}</button>
          <p className="bramer-start-note">{tr("회원가입 없이 바로 시작","No sign-up required")}</p><p className="bramer-desktop-notice">{tr("가이드라인 제작은 PC 웹 브라우저 사용을 권장합니다.","For creating guidelines, we recommend a desktop browser.")}</p>
          <button type="button" className="bramer-hero-tech-link" onClick={onManifesto}>{tr("제작 원리 살펴보기","How BRAMER works")}</button>
        </div>
      </section>

      <section className="bramer-home-preview-section" id="preview">
        <div className="bramer-home-section-heading" data-reveal>
          <h2>{tr("로고만 있다면, 가이드라인이 뚝딱.","Start with a logo. Create brand guidelines.")}</h2>
          <p>{tr("17개 제작 항목, 기본 26페이지. 실제 생성되는 가이드라인을 미리 확인하세요.","Preview the generated guideline: 17 core items across 26 pages.")}</p>
        </div>
        <GuidelinePreview english={en}/>
      </section>

      <section className="bramer-home-steps-section" id="how">
        <div className="bramer-home-section-heading" data-reveal>
          
          <h2>{tr("가이드라인 제작 방법","How to create your guidelines")}</h2>
          <p>{tr("브랜드 정보 입력부터 파일 저장까지.","From brand information to file export.")}</p>
        </div>
        <div className="bramer-home-process" data-reveal>
          <div className="bramer-process-list">
            <article className="bramer-process-step">
              <div className="bramer-process-index"><span>01</span></div>
              <div className="bramer-process-copy"><h3>{tr('브랜드 정보 입력','Enter brand information')}</h3><p>{tr('브랜드명을 입력하고 SVG 로고를 올려 주세요. 컬러와 서체도 선택할 수 있습니다.','Enter your brand name, upload an SVG logo and choose your colors and fonts.')}</p></div>
              <div className="bramer-process-graphic bramer-process-graphic-logo" aria-hidden="true"><span>BRAND.</span><i/></div>
            </article>
            <article className="bramer-process-step">
              <div className="bramer-process-index"><span>02</span></div>
              <div className="bramer-process-copy"><h3>{tr('사용 규정 확인','Review usage rules')}</h3><p>{tr('자동으로 제안된 로고 보호 공간과 최소 크기를 확인하고 조정하세요.','Review and adjust suggested logo clear space and minimum sizes.')}</p></div>
              <div className="bramer-process-graphic bramer-process-graphic-grid" aria-hidden="true"><span>B.</span><i/></div>
            </article>
            <article className="bramer-process-step">
              <div className="bramer-process-index"><span>03</span></div>
              <div className="bramer-process-copy"><h3>{tr('가이드라인 저장','Export your guidelines')}</h3><p>{tr('완성된 페이지를 확인하고 필요한 항목을 선택해 PDF 또는 SVG로 저장하세요.','Review the pages, select what you need and export to PDF or SVG.')}</p></div>
              <div className="bramer-process-graphic bramer-process-graphic-pages" aria-hidden="true"><i/><i/><i/><span>GUIDELINES</span></div>
            </article>
          </div>
        </div>
      </section>

      <section className="bramer-home-last-section" data-reveal>
        <h2>{tr("브랜드 가이드라인을 만들어 보세요.","Create your brand guidelines.")}</h2>
        <p>{tr("회원가입 없이 무료로 시작할 수 있습니다.","Start for free, without signing up.")}</p>
        <button type="button" className="bramer-home-primary" onClick={startUsing}>{tr("무료로 사용하기","Start for free")}</button>
      </section>
<section className="bramer-help-section" id="help" aria-labelledby="bramer-help-heading">
      <div className="bramer-help-inner">
        <div className="bramer-home-section-heading">
          
          <h2 id="bramer-help-heading">{tr("이용 안내","Getting started")}</h2>
          
        </div>
        <div className="bramer-help-grid">
          <article id="resources">
            <h3>{tr('준비할 자료','What to prepare')}</h3>
            <p>{tr('브랜드명과 SVG 로고를 준비해 주세요. 명함을 만들려면 연락처도 입력할 수 있습니다.','Prepare your brand name and SVG logo. Add contact details for business cards.')}</p>
            <a href="#/guide">{tr('업종별 가이드 보기','View industry guide')}</a>
          </article>
          <article id="data-info">
            <h3>{tr('프로젝트 저장과 불러오기','Saving your projects')}</h3>
            <p>{tr('프로젝트는 현재 브라우저에 저장됩니다. 다른 기기에서 사용하려면 프로젝트를 백업해 주세요.','Projects are saved in this browser. Back up your project to use it on another device.')}</p>
            <button type="button" className="bramer-help-link-button" onClick={startUsing}>{tr('무료로 사용하기','Start for free')}</button>
          </article>
          <article id="privacy-info">
            <h3>{tr('파일 이용 안내','How files are handled')}</h3>
            <p>{tr('로고와 브랜드 정보는 브라우저에서 처리합니다. 이용 통계는 익명 계정으로 집계합니다.','Logo and brand information are processed in your browser. Usage statistics use anonymous accounts.')}</p>
            <button type="button" className="bramer-help-link-button" onClick={startUsing}>{tr('무료로 사용하기','Start for free')}</button>
          </article>
        </div>
        <section className="bramer-tech-section bramer-tech-editorial" id="technology" aria-labelledby="bramer-tech-title">
          
          <h3 id="bramer-tech-title">{tr('가이드라인 생성 원리','How guidelines are generated')}</h3>
          <p>{tr('SVG 분석과 사용 규정 추천에 적용되는 기준을 확인하세요.','Learn how SVG analysis and usage recommendations work.')}</p>
          <button type="button" className="bramer-tech-open-docs" onClick={onManifesto}>{tr('기술과 설계 원칙 자세히 보기','Explore the technology')}</button>
        </section>
        <div className="bramer-help-faq" id="faq">
          <h3>{tr('자주 묻는 질문','Frequently asked questions')}</h3>
          <details><summary>{tr('어떤 로고 파일을 업로드해야 하나요?','What logo file should I upload?')}</summary><p>{tr('SVG 파일을 올려 주세요. AI 파일은 Illustrator에서 다른 이름으로 저장을 선택하고 SVG 형식으로 저장하면 됩니다.','Upload an SVG vector file. In Illustrator, use Save As and select SVG, then upload that file to BRAMER.')}</p></details>
          <details><summary>{tr('업종에 따라 결과물이 달라지나요?','Does the output vary by industry?')}</summary><p>{tr('업종별 권장 기준은 다르지만 기본 17개 제작 항목은 동일합니다.','Industry recommendations differ, but the 17 core guideline items remain the same.')}</p></details>
          <details><summary>{tr('완성한 가이드라인은 어떻게 저장하나요?','How do I save my guideline?')}</summary><p>{tr('페이지별 SVG, 전체 SVG 또는 PDF로 내보낼 수 있습니다. 프로젝트는 현재 브라우저에 저장됩니다.','Export individual SVGs, a complete SVG set, or a PDF. Projects are stored in this browser.')}</p></details>
          <details><summary>{tr('모든 가이드라인이 자동으로 완성되나요?','Is everything generated automatically?')}</summary><p>{tr('로고 사용 규정과 컬러·서체·응용 디자인을 생성합니다. 브랜드 소개와 슬로건, 연락처는 직접 입력해 주세요. 사진과 모션은 생성하지 않습니다.','BRAMER generates core logo, color, typography, and application pages. You must supply your own story, slogan, and contact details. Photos and motion are not generated.')}</p></details>
        </div>
      </div>
    </section>
    </main>
    <footer className="bramer-home-footer">
      <div className="bramer-footer-inner">
        <div className="bramer-footer-columns bramer-footer-curated">
          <div className="bramer-footer-col"><h3>BRAMER</h3>
            <a href="#preview">{tr('가이드라인 미리보기','Guideline preview')}</a>
            <a href="#how">{tr('이용 방법','How it works')}</a>
          </div>
          <div className="bramer-footer-col"><h3>{tr('가이드','Guides')}</h3>
            <a href="#/guide">{tr('업종별 가이드','Industry guide')}</a>
            <a href="#faq">{tr('자주 묻는 질문','FAQ')}</a>
          </div>
          <div className="bramer-footer-col"><h3>{tr('기술 소개','Technology')}</h3>
            <a href="#/technology" onClick={event=>{event.preventDefault();onManifesto()}}>{tr('설계와 기술','Design & technology')}</a>
          </div>
          <div className="bramer-footer-col"><h3>{tr('이용하기','Get started')}</h3>
            <button type="button" className="bramer-footer-link-button" onClick={startUsing}>{tr('무료로 사용하기','Start for free')}</button>
            <span className="bramer-footer-company">NINEWORKS · 박재영</span>
          </div>
        </div>
        <div className="bramer-footer-bottom"><div><BramerLogo light /><span>{tr('브랜드 가이드라인 제작 서비스','Brand guideline creation service')}</span></div><small>© 2026 NINEWORKS</small></div>
      </div>
    </footer>
  </div>;
}
