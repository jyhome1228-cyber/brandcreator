import FeedbackView from './FeedbackView';
import ExecutionDemo from './ExecutionDemo';
import { HelpTip, StepGuidance, EditorGuidance } from './components/WorkspaceGuidance';
import { scopeSvg } from './guideline-system/svgScope';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import BramerLogo from './components/BramerLogo';
import { parseLogoSvg } from './engines/svgParser';
import Landing from './Landing';
import AdminDashboard from './AdminDashboard';
import { recordVisit } from './visitorStats';
import { recordBetaUsage } from './firebaseBetaRegistration';
import TechnicalManifesto from './TechnicalManifesto';
import WelcomeExperience from './WelcomeExperience';
import Dashboard from './Dashboard';
import ProjectLibrary from './ProjectLibrary';
import HelpView from './HelpView';
import WorkspaceNav from './components/WorkspaceNav';
import { deleteLocalProject, listSavedProjects, newProjectId, saveLocalProject, type SavedBramerProject } from './engines/projectLibrary';
import BramerSelect from './components/BramerSelect';
import { INDUSTRY_RATIONALE } from './engines/industryRationale';
import { downloadAllSvg, downloadSvg, validateExportPage } from './export/download';
import { CORE_ITEMS, generateV2Pages, getApplicationOptions, generateBusinessCardSvg, generateStickerSvg, generateLetterheadSvg, generateEnvelopeSvg } from './guideline-system/v2Pages';
import { localizeGuidelinePages, type DocumentLanguage } from './guideline-system/localizeGuideline';
import { CATEGORIES, INDUSTRIES, INDUSTRY_GUIDANCE, getDefaultSelection, type GuidelineCategory, type IndustryId } from './engines/industryRecommendations';
import type { ApplicationOptions, BrandProject, GuidelinePage } from './types/guideline';

const FONT_OPTIONS = [
  'Pretendard',
  'Noto Sans KR',
  'SUIT',
  'Wanted Sans',
  'Spoqa Han Sans Neo',
  'Apple SD Gothic Neo',
  'Nanum Gothic',
  'NanumSquare Neo',
  'Gmarket Sans',
  'IBM Plex Sans KR',
  'Inter',
  'Roboto',
  'Open Sans',
  'Montserrat',
  'Poppins',
  'Lato',
  'Helvetica Neue',
  'Arial',
  'Noto Serif KR',
  'Georgia',
];

const initialProject: BrandProject = {
  name: '',
  englishName: '',
  description: '',
  slogan: '',
  year: String(new Date().getFullYear()),
  logo: null,
  contact: { personName: '', position: '', phone: '', email: '', website: '', company: '', address: '' },
  colors: {
    primary: '#111111',
    secondary: '#EAEAEA',
    accent: '#767676',
  },
  typography: {
    title: 'Pretendard',
    body: 'Pretendard',
  },
  rules: {
    clearSpace: 0.25,
    minimumPrintMm: 10,
    minimumDigitalPx: 40,
  },
};

function isHex(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

export default function App() {
  const [project, setProject] = useState<BrandProject>(initialProject);
  const [mode, setMode] = useState<'landing' | 'demo' | 'feedback' | 'admin' | 'manifesto' | 'welcome' | 'dashboard' | 'guide' | 'setup' | 'editor' | 'projects' | 'help'>(() => location.hash === '#/feedback' ? 'feedback' : location.hash === '#/demo' ? 'demo' : location.hash === '#/admin' ? 'admin' : location.hash === '#/technology' ? 'manifesto' : location.hash === '#/create' || location.hash === '#/editor' ? 'setup' : location.hash === '#/dashboard' ? 'dashboard' : location.hash === '#/welcome' ? 'welcome' : location.hash === '#/guide' ? 'guide' : location.hash === '#/projects' ? 'projects' : location.hash === '#/help' ? 'help' : 'landing');
  const [showFirstCoach, setShowFirstCoach] = useState(false);
  useEffect(() => {
    // Public pages are counted once per browser tab/day. Admin traffic is excluded.
    // Tracking only writes date and aggregate counts. Availability depends on
    // Firebase anonymous auth + published Firestore rules.
    if(mode!=='demo') void recordVisit().catch(() => { /* Tracking must never block the website. */ });
  }, [mode]);
  const [welcomeLanguage] = useState<'ko'|'en'>(() => {
    try { return localStorage.getItem('bramer-site-language')==='en'?'en':'ko'; } catch { return 'ko'; }
  });
  const openManifesto = () => {
    window.location.hash = '/technology';
    setMode('manifesto');
    window.scrollTo({top:0,behavior:'instant'});
  };
    const goToDashboard = () => {
    window.location.hash = '/dashboard';
    setMode('dashboard');
    window.scrollTo({top:0,behavior:'instant'});
  };
  const finishWelcome = () => {
    try { localStorage.setItem('bramer-onboarding-v1','seen'); } catch { /* Optional preference */ }
    setShowFirstCoach(true);
    goToDashboard();
  };
  const enterWorkspace = () => {
    window.location.hash = '/create';
    setMode('setup');
    window.scrollTo({top:0,behavior:'instant'});
  };
  const enterBetaFromManifesto = enterWorkspace;
  const navigateWorkspace = (view: 'dashboard' | 'guide') => {
    if (view === 'guide') {
      window.location.hash = '/guide';
      setMode('guide');
    } else {
      window.location.hash = '/dashboard';
      setMode('dashboard');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const goHome = () => {
    window.location.hash = '/';
    setMode('landing');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  useEffect(() => {
    const syncRoute = () => {
      if (window.location.hash === '#/feedback') { setMode('feedback'); window.scrollTo(0,0); }
      else if (window.location.hash === '#/demo') { setMode('demo'); window.scrollTo(0,0); }
      else if (window.location.hash === '#/admin') setMode('admin');
      else if (window.location.hash === '#/technology') setMode('manifesto');
      else if (window.location.hash === '#/dashboard') setMode('dashboard');
      else if (window.location.hash === '#/welcome') setMode('welcome');
      else if (window.location.hash === '#/guide') setMode('guide');
      else if (window.location.hash === '#/projects') setMode('projects');
      else if (window.location.hash === '#/help') setMode('help');
      else if (window.location.hash === '#/create') setMode('setup');
      else if (window.location.hash === '#/editor') setMode(previous => previous === 'editor' ? 'editor' : 'setup');
      else setMode('landing');
    };
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);
  const [setupStep, setSetupStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [currentId, setCurrentId] = useState('01-cover');
  const [pageView, setPageView] = useState<'overview' | 'single'>('overview');
  const [editorSettingsOpen,setEditorSettingsOpen]=useState(false);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [exportBusy, setExportBusy] = useState<'zip' | 'pdf' | null>(null);
  const exportLock = useRef(false);
  const [exportError, setExportError] = useState('');
  const [industry, setIndustry] = useState<IndustryId>('service');
  const [selectedCategories, setSelectedCategories] = useState<GuidelineCategory[]>(getDefaultSelection('service'));
  const [projectId, setProjectId] = useState(() => newProjectId());
  const [hydrated, setHydrated] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedBramerProject[]>([]);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [libraryError, setLibraryError] = useState('');
  const saveRevision = useRef(0);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentSnapshot = (): SavedBramerProject => ({
    id: projectId, updatedAt: Date.now(), project, industry, selectedCategories, enabled, step: setupStep,
  });
  const backupProject = () => {
    let url: string | undefined;
    try {
      const snapshot = currentSnapshot();
      const payload = { version: 1, ...snapshot };
      url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = (project.englishName || project.name || 'bramer').replace(/[^a-zA-Z0-9가-힣_-]+/g, '-') + '-project.json';
      document.body.appendChild(anchor);
      try { anchor.click(); } finally { anchor.remove(); }
    } catch (cause) {
      console.error('BRAMER backup error', cause);
      window.alert('프로젝트 백업 파일을 만들지 못했습니다. 다시 시도해 주세요.');
    } finally {
      if (url) { const objectUrl = url; window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30000); }
    }
  };
  const hasDraftContent = () => Boolean(
    project.name.trim() || project.englishName.trim() || project.description.trim() ||
    project.slogan.trim() || project.logo || setupStep > 1 ||
    project.colors.primary !== initialProject.colors.primary ||
    project.colors.secondary !== initialProject.colors.secondary ||
    project.colors.accent !== initialProject.colors.accent ||
    Object.values(project.contact ?? {}).some(value=>typeof value==='string' && value.trim())
  );
  const refreshProjects = async () => {
    try { setSavedProjects(await listSavedProjects()); setLibraryError(''); }
    catch (e) { setLibraryError(e instanceof Error ? e.message : '저장된 프로젝트를 불러오지 못했습니다.'); }
  };
  const saveToBrowser = async (): Promise<boolean> => {
    if (!hasDraftContent()) return false;
    const revision = ++saveRevision.current;
    setSaveStatus('saving');
    try {
      await saveLocalProject(currentSnapshot());
      if (revision !== saveRevision.current) return true;
      try { localStorage.setItem('bramer-active-project-v1',projectId); } catch { /* browser may block storage */ }
      setSaveStatus('saved');
      await refreshProjects();
      return true;
    } catch (e) {
      if (revision !== saveRevision.current) return false;
      setSaveStatus('error');
      setLibraryError(e instanceof Error ? e.message : '브라우저에 저장하지 못했습니다. 프로젝트 백업을 이용해 주세요.');
      return false;
    }
  };
  useEffect(() => {
    let cancelled=false;
    const restoreActive = async () => {
      try {
        const list=await listSavedProjects();
        if(cancelled) return;
        setSavedProjects(list);
        let activeId: string | null = null;
        try { activeId=localStorage.getItem('bramer-active-project-v1'); } catch { /* private browsing */ }
        const current=list.find(item=>item.id===activeId) ?? (!activeId ? list[0] : undefined);
        if(current && (window.location.hash==='#/create' || window.location.hash==='#/editor' || window.location.hash==='#/dashboard')) {
          const restoredLogo=current.project.logo?.raw && current.project.logo.fileName
            ? parseLogoSvg(current.project.logo.raw,current.project.logo.fileName) : null;
          setProjectId(current.id);
          setProject({...current.project,logo:restoredLogo});
          setIndustry(current.industry);
          setSelectedCategories(current.selectedCategories ?? getDefaultSelection(current.industry));
          setEnabled(current.enabled ?? {});
          setSetupStep(Math.max(1,Math.min(5,current.step)) as 1|2|3|4|5);
          setCurrentId('01-cover');
        }
      } catch(e) {
        if(!cancelled) setLibraryError(e instanceof Error ? e.message : '프로젝트 자동 복원에 실패했습니다. 내 프로젝트에서 다시 열어 주세요.');
      } finally { if(!cancelled) setHydrated(true); }
    };
    void restoreActive();
    return () => { cancelled=true; };
  }, []);
  useEffect(() => {
    if (!hydrated || !hasDraftContent()) return;
    ++saveRevision.current;
    setSaveStatus('saving');
    autosaveTimer.current = setTimeout(() => { void saveToBrowser(); }, 550);
    return () => { if (autosaveTimer.current) clearTimeout(autosaveTimer.current); };
  }, [hydrated, project, projectId, industry, selectedCategories, enabled, setupStep]);
  // On tab backgrounding, commit the latest state immediately rather than
  // waiting for the 550ms debounce. A browser may still terminate mid-write.
  useEffect(() => {
    if(!hydrated) return;
    const flush = () => {
      if(document.visibilityState !== 'hidden' || !hasDraftContent()) return;
      if(autosaveTimer.current) clearTimeout(autosaveTimer.current);
      void saveToBrowser();
    };
    document.addEventListener('visibilitychange',flush);
    return () => document.removeEventListener('visibilitychange',flush);
  },[hydrated,project,projectId,industry,selectedCategories,enabled,setupStep]);
  useEffect(() => {
    if (saveStatus !== 'saving' && saveStatus !== 'error') return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveStatus]);
  const openHelp = () => {
    window.location.hash = '/help';
    setMode('help');
    window.scrollTo({top:0,behavior:'instant'});
  };
  const openGuide = () => {
    window.location.hash = '/guide';
    setMode('guide');
    window.scrollTo({top:0,behavior:'instant'});
  };
  const openProjectLibrary = async () => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    if (hasDraftContent() && !(await saveToBrowser())) {
      window.alert('현재 프로젝트를 저장하지 못했습니다. 작업 화면에서 다시 저장해 주세요.');
      return;
    }
    await refreshProjects();
    window.location.hash = '/projects';
    setMode('projects');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const createNewProject = async (nextIndustry?: IndustryId) => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    if (hasDraftContent() && !(await saveToBrowser())) {
      window.alert('현재 프로젝트를 저장하지 못했습니다. 프로젝트를 백업한 후 새로 만들기를 다시 시도해 주세요.');
      return;
    }
    const nextId=newProjectId();
    try { localStorage.setItem('bramer-active-project-v1',nextId); } catch { /* unavailable */ }
    setProject({ ...initialProject, year: String(new Date().getFullYear()), contact:{...initialProject.contact!}, colors:{...initialProject.colors}, typography:{...initialProject.typography}, rules:{...initialProject.rules} });
    setProjectId(nextId); setIndustry(nextIndustry ?? 'service'); setSelectedCategories(getDefaultSelection(nextIndustry ?? 'service'));
    setEnabled({}); setCurrentId('01-cover'); setSetupStep(1); setError(''); setSaveStatus('idle');
    window.location.hash='/create'; setMode('setup');
    window.scrollTo({ top:0, behavior:'instant' });
  };
  const resumeSavedProject = async (id: string) => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    if (hasDraftContent() && !(await saveToBrowser())) { window.alert('현재 프로젝트를 먼저 저장해 주세요.'); return; }
    try {
      const entries = await listSavedProjects();
      const item = entries.find(entry => entry.id === id);
      if (!item) throw new Error('선택한 프로젝트를 찾을 수 없습니다.');
      const restoredLogo = item.project.logo?.raw && item.project.logo.fileName ?
        parseLogoSvg(item.project.logo.raw,item.project.logo.fileName) : null;
      setProjectId(item.id);
      try { localStorage.setItem('bramer-active-project-v1',item.id); } catch { /* unavailable */ }
      setProject({...item.project,logo:restoredLogo});
      setIndustry(item.industry);
      setSelectedCategories(item.selectedCategories);
      setEnabled(item.enabled ?? {});
      setSetupStep(Math.min(5,Math.max(1,item.step)) as 1|2|3|4|5);
      setError('');setSaveStatus('saved');
      window.location.hash='/create';setMode('setup');
      window.scrollTo({top:0,behavior:'instant'});
    } catch(e) {setLibraryError(e instanceof Error ? e.message : '프로젝트를 열지 못했습니다.');}
  };
  const removeSavedProject = async (id: string) => {
    if (!window.confirm('이 프로젝트를 브라우저에서 삭제할까요? 복구할 수 없습니다.')) return;
    if (id === projectId && autosaveTimer.current) clearTimeout(autosaveTimer.current);
    try {
      await deleteLocalProject(id);
      if (id === projectId) {
        ++saveRevision.current;
        setProjectId(newProjectId());
        setProject(initialProject);
        setIndustry('service'); setSelectedCategories(getDefaultSelection('service'));
        setEnabled({}); setSetupStep(1); setCurrentId('01-cover'); setSaveStatus('idle');
        try { localStorage.removeItem('bramer-active-project-v1'); } catch { /* optional pointer */ }
      }
      await refreshProjects();
    }
    catch(e) {setLibraryError(e instanceof Error ? e.message : '프로젝트를 삭제하지 못했습니다.');}
  };

  const [documentLanguage, setDocumentLanguage] = useState<DocumentLanguage>(() => { try { return localStorage.getItem('bramer-document-language') === 'en' ? 'en' : 'ko'; } catch { return 'ko'; } });
  const selectDocumentLanguage = (value: DocumentLanguage) => { setDocumentLanguage(value); try { localStorage.setItem('bramer-document-language',value); } catch { /* Optional preference */ } };
  const generation = useMemo((): { pages: GuidelinePage[]; failed: boolean } => {
    try {
      const result = localizeGuidelinePages(generateV2Pages(project), documentLanguage);
      if (!result.length) throw new Error('No guideline pages generated');
      return { pages: result, failed: false };
    } catch (cause) {
      console.error('BRAMER guideline generation error', cause);
      return { pages: [], failed: true };
    }
  }, [project, documentLanguage]);
  const pages = generation.pages;
  const changeIndustry = (value: IndustryId) => {
    setIndustry(value);
    setSelectedCategories(getDefaultSelection(value));
  };

  const currentPage = pages.find((page) => page.id === currentId) ?? pages[0];
  const currentPageNumber = Math.max(1, pages.findIndex(page => page.id === currentPage?.id) + 1);
  const enabledPages = useMemo(() => pages.filter((page) => enabled[page.id] !== false), [pages, enabled]);
  // Reuse serialized artwork on selection, navigation and save-state changes.
  // Keep generation synchronous so an immediate export always sees current data.
  const pageAssets = useMemo(() => mode==='editor' ? new Map(pages.map(page=>[page.id,{
    image:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(page.svg),
    print:scopeSvg(page.svg,'print-'+page.id),
  }])) : new Map<string,{image:string;print:string}>(), [pages, mode]);
  const detailMarkup = useMemo(() => mode==='editor' && pageView==='single' && currentPage ? scopeSvg(currentPage.svg,'preview-'+currentPage.id) : '', [mode,pageView,currentPage]);
  const cardPreviewImages = useMemo(() => mode==='setup' && setupStep===5 && project.logo ? [false,true].map(back=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(generateBusinessCardSvg(project,back))) : [], [mode,setupStep,project]);
  const coverPreview = useMemo(() => {
    const cover=mode==='setup'&&setupStep===5?pages.find(page=>page.id==='01-cover'):undefined;
    return cover?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(cover.svg):'';
  },[pages,mode,setupStep]);
  const exportSingle = (makePage: () => GuidelinePage) => {
    if (exportLock.current) return;
    setExportError('');
    if (!colorsValid || !rulesValid) { setExportError('컬러와 로고 사용 규정의 입력값을 확인한 후 저장해 주세요.'); return; }
    try { downloadSvg(makePage(), project.englishName || project.name); void recordBetaUsage('export_svg').catch(()=>{}); }
    catch (cause) { console.error('BRAMER SVG export error', cause); setExportError(cause instanceof Error ? cause.message+' 로고와 출력 설정을 확인해 주세요.' : 'SVG 파일을 저장하지 못했습니다. 로고와 출력 설정을 확인해 주세요.'); }
  };
  const exportDocument = async (kind: 'zip' | 'pdf') => {
    if (exportLock.current) return;
    setExportError('');
    if (!colorsValid || !rulesValid) { setExportError('컬러와 로고 사용 규정의 입력값을 확인한 후 저장해 주세요.'); return; }
    if (!enabledPages.length) { setExportError('저장할 페이지를 하나 이상 선택해 주세요.'); return; }
    exportLock.current = true;
    setExportBusy(kind);
    try {
      if (kind === 'zip') {
        await downloadAllSvg(enabledPages, project.englishName || project.name);
        void recordBetaUsage('export_svg').catch(()=>{});
      } else {
        enabledPages.forEach(validateExportPage);
        // Give web fonts a chance to load without blocking the user indefinitely.
        if (document.fonts) {
          let timer: ReturnType<typeof setTimeout> | undefined;
          try { await Promise.race([document.fonts.ready, new Promise<void>(resolve => { timer = setTimeout(resolve, 4000); })]); }
          finally { if (timer !== undefined) clearTimeout(timer); }
        }
        window.print();
        void recordBetaUsage('pdf_print_requested').catch(()=>{});
      }
    } catch (cause) {
      console.error('BRAMER export error', cause);
      setExportError(cause instanceof Error ? cause.message+' 선택한 페이지와 로고를 확인해 주세요.' : kind === 'pdf' ? 'PDF 저장 창을 열지 못했습니다. 다시 시도해 주세요.' : 'SVG 파일을 묶지 못했습니다. 다시 시도해 주세요.');
    } finally { exportLock.current = false; setExportBusy(null); }
  };
  const industryLabel = INDUSTRIES.find(item => item.id === industry)?.label ?? '브랜드';
  const selectedCount = CORE_ITEMS.length;
  const setupChecks = [
    Boolean(project.name.trim()),
    Boolean(project.englishName.trim()),
    Boolean(project.logo),
    isHex(project.colors.primary),
    Boolean(project.typography.title && project.typography.body),
  ];
  const setupProgress = Math.round((setupChecks.filter(Boolean).length / setupChecks.length) * 100);
  const colorsValid = [project.colors.primary,project.colors.secondary,project.colors.accent].every(isHex);
  const rulesValid = Number.isFinite(project.rules.clearSpace) && project.rules.clearSpace >= .1 && project.rules.clearSpace <= 2 && Number.isFinite(project.rules.minimumPrintMm) && project.rules.minimumPrintMm >= 1 && Number.isFinite(project.rules.minimumDigitalPx) && project.rules.minimumDigitalPx >= 8;
  const stepStatus = {
    1: Boolean(project.name.trim() && project.englishName.trim()),
    2: selectedCategories.length > 0,
    3: Boolean(project.logo),
    4: Boolean(colorsValid && project.typography.title && project.typography.body),
    5: rulesValid,
  } as const;
  const recommendationsApplied = Boolean(
    project.logo &&
    project.rules.clearSpace === project.logo.analysis.recommendation.clearSpace &&
    project.rules.minimumPrintMm === project.logo.analysis.recommendation.minimumPrintMm &&
    project.rules.minimumDigitalPx === project.logo.analysis.recommendation.minimumDigitalPx
  );
  const sectionLabels: Record<GuidelinePage['section'], string> = {
    intro: '소개',
    logo: '로고',
    color: '컬러',
    typography: '서체',
    graphic: '그래픽',
    photography: '사진',
    verbal: '브랜드 메시지',
    application: '응용 디자인',
    end: '마무리',
  };

  const updateProject = <K extends keyof BrandProject>(key: K, value: BrandProject[K]) => {
    setProject((previous) => ({ ...previous, [key]: value }));
  };

  const handleLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (/\.ai$/i.test(file.name)) {
      setError('AI 파일은 Illustrator에서 SVG 형식으로 저장한 후 올려 주세요.');
      event.target.value = '';
      return;
    }
    try {
      const raw = await file.text();
      const logo = parseLogoSvg(raw, file.name);
      setProject((previous) => {
        const suggested = logo.colors.find((color) => !['#FFFFFF', '#000000'].includes(color));
        return {
          ...previous,
          logo,
          colors: {
            ...previous.colors,
            primary: previous.colors.primary === '#111111' && suggested ? suggested : previous.colors.primary,
          },
        };
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'SVG 파일을 불러오지 못했습니다.');
    } finally {
      event.target.value = '';
    }
  };

  const applyLogoRecommendations = () => {
    if (!project.logo) return;
    const recommendation = project.logo.analysis.recommendation;
    setProject((previous) => ({
      ...previous,
      rules: {
        ...previous.rules,
        clearSpace: recommendation.clearSpace,
        minimumPrintMm: recommendation.minimumPrintMm,
        minimumDigitalPx: recommendation.minimumDigitalPx,
      },
    }));
  };

  const restoreProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || !('version' in data) || data.version !== 1 || !('project' in data) || !data.project || typeof data.project !== 'object') {
        throw new Error('BRAMER에서 백업한 프로젝트 파일을 선택해 주세요.');
      }
      const snapshot = data as { project: BrandProject; industry?: IndustryId; selectedCategories?: GuidelineCategory[]; enabled?: Record<string, boolean> };
      if (typeof snapshot.project.name !== 'string' || typeof snapshot.project.englishName !== 'string' || !snapshot.project.colors || !snapshot.project.typography || !snapshot.project.rules) {
        throw new Error('프로젝트 파일에 필요한 브랜드 정보가 없습니다. 다른 백업 파일을 선택해 주세요.');
      }
      const restoredIndustry = INDUSTRIES.some(item => item.id === snapshot.industry) ? snapshot.industry! : 'service';
      const restoredModules = Array.isArray(snapshot.selectedCategories)
        ? CATEGORIES.filter(item => snapshot.selectedCategories!.includes(item.id)).map(item => item.id)
        : getDefaultSelection(restoredIndustry);
      const saved = snapshot.project;
      if ([saved.description, saved.slogan, saved.year, saved.typography.title, saved.typography.body].some(value => typeof value !== 'string') || ![saved.colors.primary, saved.colors.secondary, saved.colors.accent].every(value => typeof value === 'string' && isHex(value)) || ![saved.rules.clearSpace, saved.rules.minimumPrintMm, saved.rules.minimumDigitalPx].every(value => typeof value === 'number' && Number.isFinite(value) && value > 0)) {
        throw new Error('프로젝트의 색상, 서체 또는 사용 규정 정보가 올바르지 않습니다. 다른 백업 파일을 선택해 주세요.');
      }
      const safeLogo = saved.logo && typeof saved.logo.raw === 'string' && typeof saved.logo.fileName === 'string'
        ? parseLogoSvg(saved.logo.raw, saved.logo.fileName)
        : null;
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      if (hasDraftContent() && !(await saveToBrowser())) throw new Error('현재 작업을 저장하지 못했습니다. 먼저 저장하거나 백업해 주세요.');
      setIndustry(restoredIndustry);
      setSelectedCategories(restoredModules);
      const importedId=newProjectId();
      setProjectId(importedId);
      try { localStorage.setItem('bramer-active-project-v1',importedId); } catch { /* unavailable */ }
      setProject({ ...saved, logo: safeLogo });
      setEnabled(Object.fromEntries(Object.entries(snapshot.enabled ?? {}).filter(([, value]) => typeof value === 'boolean')));
      setCurrentId('01-cover');
      const importedStep = (data as { step?: unknown }).step;
      setSetupStep(typeof importedStep === 'number' && Number.isInteger(importedStep) && importedStep >= 1 && importedStep <= 5 ? importedStep as 1|2|3|4|5 : 1);
      setMode('setup');
      window.location.hash = '/create';
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '프로젝트 파일을 열지 못했습니다.');
    } finally {
      event.target.value = '';
    }
  };

  const generate = () => {
    if (!project.name.trim()) {
      setSetupStep(1);
      setError('브랜드명을 입력해 주세요.');
      return;
    }
    if (!project.englishName.trim()) {
      setSetupStep(1);
      setError('영문 브랜드명을 입력해 주세요.');
      return;
    }
    if (!project.logo) {
      setSetupStep(3);
      setError('SVG 로고를 먼저 올려 주세요.');
      return;
    }
    if (!colorsValid) { setSetupStep(4); setError('메인·서브·포인트 컬러를 #123456 형식의 HEX 코드로 입력해 주세요.'); return; }
    if (!rulesValid) { setSetupStep(5); setError('보호 공간은 0.1~2X, 인쇄 최소 너비는 1mm 이상, 디지털 최소 너비는 8px 이상으로 입력해 주세요.'); return; }
    if (generation.failed || !pages.length) {
      setError('가이드라인을 만들지 못했습니다. 로고와 브랜드 정보를 확인한 후 다시 시도해 주세요.');
      return;
    }
    setError('');
    setEnabled(previous=>Object.fromEntries(pages.map(page=>[page.id,previous[page.id]!==false])));
    setCurrentId(pages[0].id);
    setPageView('overview');
    void recordBetaUsage('guideline_generated').catch(()=>{});
    setMode('editor');
    window.location.hash = '/editor';
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (!hydrated && (mode==='setup' || mode==='editor')) return <div className="bramer-loading-project" role="status">저장된 프로젝트 확인 중...</div>;
  if (mode === 'feedback') return <FeedbackView onHome={goHome}/>;
  if (mode === 'demo') return <ExecutionDemo onHome={goHome} onStart={enterWorkspace}/>;
  if (mode === 'admin') return <AdminDashboard onHome={goHome}/>;
  if (mode === 'manifesto') return <TechnicalManifesto onHome={goHome} onBeta={enterBetaFromManifesto}/>;
  if (mode === 'projects') return <ProjectLibrary projects={savedProjects}
    onOpen={id=>void resumeSavedProject(id)} onRemove={id=>void removeSavedProject(id)}
    onNew={()=>void createNewProject()} onBack={goToDashboard} onGuide={openGuide} onHelp={openHelp}
    error={libraryError}/>;
  if (mode === 'help') return <HelpView onHome={goToDashboard} onProjects={()=>void openProjectLibrary()}
    onGuide={openGuide} onNew={()=>void createNewProject()} onHelp={openHelp}/>;
  if (mode === 'landing') return <Landing onStart={enterWorkspace} onManifesto={openManifesto} />;
  if (mode === 'welcome') return <WelcomeExperience onFinish={finishWelcome} english={welcomeLanguage==='en'}/>;
  if (mode === 'dashboard' || mode === 'guide') return <Dashboard
    view={mode}
    onNavigate={navigateWorkspace}
    onHome={goHome}
    onProjects={()=>{void openProjectLibrary();}}
    onHelp={openHelp}
    onCreate={(nextIndustry) => {  void createNewProject(nextIndustry); }}
    onContinue={() => { window.location.hash = '/create'; setMode('setup'); }}
    onImport={event => void restoreProject(event)}
    currentProject={project.name.trim() || undefined}
    currentIndustry={industry}
    firstUseCoach={mode==='dashboard' && showFirstCoach}
    onDismissCoach={()=>setShowFirstCoach(false)}
  />;

  if (mode === 'setup') {
    return (
      <div className="bramer-dash bramer-create-shell setup-mode">
        <header className="bramer-dash-header">
          <button type="button" className="bramer-dash-logo" onClick={goHome} aria-label="Bramer 서비스 소개로 이동"><BramerLogo /></button>
          <span className="bramer-dash-product">브랜드 가이드라인 제작 <span className="bramer-save-state">{saveStatus === 'saving' ? '· 저장 중' : saveStatus === 'saved' ? '· 저장 완료' : saveStatus === 'error' ? '· 저장하지 못함' : ''}</span></span>
          <div className="bramer-create-header-actions">
            <label className="bramer-create-import">프로젝트 불러오기<input type="file" accept=".json,application/json" onChange={event => void restoreProject(event)} /></label>
            <button type="button" className="button secondary" onClick={backupProject}>프로젝트 백업</button>
            <button type="button" className="bramer-dash-header-start" onClick={() => void saveToBrowser()}>저장</button>
          </div>
        </header>
        <div className="bramer-dash-layout">
          <aside className="bramer-dash-sidebar" aria-label="서비스 메뉴">
            <WorkspaceNav active="create" onHome={goToDashboard} onProjects={()=>void openProjectLibrary()} onGuide={openGuide} onHelp={openHelp} onNew={()=>void createNewProject()}/>
            <div className="bramer-dash-sidebar-bottom">
              
              <button type="button" onClick={openHelp}>사용 방법 보기</button>
            </div>
          </aside>
          <main className="bramer-dash-content bramer-create-content">
        <div className="setup-workspace">
          <nav className="setup-step-nav" aria-label="제작 단계">
            <div className="step-nav-head">
              
              <strong>제작 단계</strong>
              
            </div>
            <div className="step-nav-list">
              {([
                [1, '브랜드 정보', '브랜드명과 소개'],
                [2, '업종 선택', '17개 기본 항목'],
                [3, '로고 등록', 'SVG 파일'],
                [4, '컬러와 서체', '브랜드 스타일'],
                [5, '최종 설정', '사용 규정과 명함'],
              ] as const).map(([step, label, detail]) => (
                <button
                  key={step}
                  type="button"
                  className={`step-nav-item ${setupStep === step ? 'active' : ''}`}
                  onClick={() => setSetupStep(step)}
                >
                  <span className="step-nav-number">{String(step).padStart(2, '0')}</span>
                  <span className="step-nav-copy">
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </span>
                  <i className={stepStatus[step] ? 'complete' : ''}>{stepStatus[step] ? '✓' : ''}</i>
                </button>
              ))}
            </div>
            <div className="step-nav-progress">
              <div>
                <span>필수 정보 입력</span>
                <strong>{setupProgress}%</strong>
              </div>
              <div className="progress-track"><i style={{ width: `${setupProgress}%` }} /></div>
            </div>
          </nav>

          <section className="setup-main">
            <p className="bramer-desktop-notice bramer-workspace-notice" role="note">BRAMER는 PC 웹 환경에 최적화되어 있습니다. 원활한 제작과 파일 저장을 위해 PC에서 이용해 주세요.</p><div className="bramer-workspace-heading">
              <div><span className="bramer-workspace-kicker">가이드라인 제작</span>
                <h1>{project.name.trim() ? `${project.name.trim()} 브랜드 가이드라인 만들기` : '새 브랜드 가이드라인 만들기'}</h1>
                
              </div>
              <div className="bramer-workspace-meta"><span>제작 단계</span><strong>{String(setupStep).padStart(2, '0')} / 05</strong></div>
            </div>
            <StepGuidance step={setupStep}/><div className="setup-module-stack">
              <section className={`setup-module setup-panel ${setupStep === 1 ? 'active' : ''}`}>
                <div className="module-index">01</div>
                <div className="module-content">
                  <div className="module-heading">
                    <div>
                      
                      <h2>브랜드를 소개해 주세요.</h2>
                      <p className="module-description">브랜드명과 소개는 가이드라인에 반영됩니다.</p>
                    </div>
                    
                  </div>
                  <div className="field-grid two-column">
                    <label className="field">
                      <span>브랜드명 *</span>
                      <input value={project.name} onChange={(e) => updateProject('name', e.target.value)} placeholder="브랜드명" required /><small className="bramer-field-hint">예: 나인웍스</small>
                    </label>
                    <label className="field">
                      <span>영문 브랜드명 *</span>
                      <input value={project.englishName} onChange={(e) => updateProject('englishName', e.target.value)} placeholder="Brand name" required aria-label="영문 브랜드명" /><small className="bramer-field-hint">로고와 공식 문서에서 사용하는 영문 표기를 입력하세요.</small>
                    </label>
                  </div>
                  <label className="field">
                    <span>브랜드 설명 (선택)</span>
                    <textarea value={project.description} onChange={(e) => updateProject('description', e.target.value)} placeholder="브랜드가 추구하는 가치와 주요 서비스를 소개해 주세요." /><small className="bramer-field-hint">예: 브랜드가 제공하는 서비스, 주요 고객, 추구하는 가치 등을 2~4문장으로 작성하세요.</small>
                  </label>
                  <div className="field-grid two-column">
                    <label className="field">
                      <span>슬로건 (선택)</span>
                      <input value={project.slogan} onChange={(e) => updateProject('slogan', e.target.value)} placeholder="선택 입력" /><small className="bramer-field-hint">예: Design for Growth. 공식 슬로건이 없다면 비워 두세요.</small>
                    </label>
                    <label className="field">
                      <span>가이드라인 제작 연도</span>
                      <input value={project.year} onChange={(e) => updateProject('year', e.target.value)} />
                    </label>
                  </div>
                </div>
              </section>

              <section className={`setup-module setup-panel ${setupStep === 2 ? 'active' : ''}`}>
                <div className="module-index">02</div>
                <div className="module-content">
                  <div className="module-heading">
                    <div>
                      
                      <h2>어떤 분야의 브랜드인가요?</h2>
                      <p className="module-description">업종에 맞는 권장 사용 기준을 확인하세요.</p>
                    </div>
                    
                  </div>
                  <div className="field bramer-industry-picker">
                    <span>브랜드 업종</span>
                    <BramerSelect value={industry} onChange={value => changeIndustry(value as IndustryId)} ariaLabel="브랜드 업종 선택" options={INDUSTRIES.map(item => ({ value: item.id, label: item.label }))}/>
                    <p className="module-description bramer-research-note">업종별 권장 기준은 다르지만 기본 17개 제작 항목은 동일합니다.</p>
                  <div className="bramer-industry-focus">
                    <strong>업종별 권장 기준</strong>
                    <p>{INDUSTRY_RATIONALE[industry].why}</p>
                    <div>{INDUSTRY_GUIDANCE[industry].touchpoints.map(point => <span key={point}>{point}</span>)}</div>
                  </div>
                    <div className="bramer-v2-guideline-head"><strong>17개 기본 제작 항목</strong><span>응용 디자인 4종 포함</span></div>
                    <div className="bramer-v2-guideline-grid">
                      {CORE_ITEMS.map(([name, description], index) => (
                        <div className="bramer-v2-guideline-item" key={name}>
                          <span>{String(index+1).padStart(2,'0')}</span>
                          <div><strong>{name}</strong><small>{description}</small></div>
                          <span className="bramer-v2-check">✓</span>
                        </div>
                      ))}
                    </div>
                    <p className="module-description">명함과 봉투에 들어갈 정보는 마지막 단계에서 입력할 수 있습니다.</p>
                  </div>
                  </div>
              </section>

              <section className={`setup-module setup-panel ${setupStep === 3 ? 'active' : ''}`}>
                <div className="module-index">03</div>
                <div className="module-content">
                  <div className="module-heading">
                    <div>
                      
                      <h2>브랜드 로고를 올려 주세요.</h2>
                      <p className="module-description">로고의 비율과 컬러를 분석해 사용 규정을 제안합니다.</p>
                    </div>
                    
                  </div>
                  <div className="bramer-svg-requirement" role="note">
                    <strong>SVG 파일만 지원합니다.</strong>
                    <p><strong>AI 파일은 직접 업로드할 수 없습니다.</strong> Adobe Illustrator에서 AI 파일을 연 뒤, <b>파일 → 다른 이름으로 저장 → SVG</b>로 저장하고 업로드해 주세요.</p>
                  </div>
                  <label className={`upload-zone creator-upload ${project.logo ? 'has-file' : ''}`}>
                    <input type="file" accept=".svg,image/svg+xml" onChange={handleLogo} />
                    <span className="upload-icon">{project.logo ? '✓' : '+'}</span>
                    <strong>{project.logo ? project.logo.fileName : 'SVG 로고 올리기'}</strong>
                    <span>{project.logo ? `가로세로 비율 ${project.logo.aspectRatio.toFixed(2)} : 1 · 감지된 색상 ${project.logo.colors.length}개` : 'SVG 파일 선택'}</span>
                    <em>{project.logo ? '파일 변경' : '파일 선택'}</em>
                  </label>
                  <details className="bramer-svg-help">
                    <summary>AI 파일을 SVG로 저장하는 방법</summary>
                    <div className="bramer-svg-help-content">
                      <p>SVG는 로고의 선과 형태를 유지하는 벡터 파일이에요. Illustrator에서 AI 파일을 SVG로 저장하면 Bramer에 사용할 수 있습니다.</p>
                      <ol>
                        <li>Adobe Illustrator에서 로고 AI 파일을 엽니다.</li>
                        <li><strong>파일 → 다른 이름으로 저장</strong>을 선택합니다.</li>
                        <li>파일 형식에서 <strong>SVG (*.SVG)</strong>를 선택하고 저장합니다.</li>
                        <li>저장한 SVG 파일을 위 업로드 영역에 올립니다.</li>
                      </ol>
                      <p>로고의 글자가 다른 컴퓨터에서 달라 보이지 않게 하려면, 필요할 때 글꼴을 윤곽선으로 변환한 복사본을 저장하세요. 원본 AI 파일은 따로 보관하는 것을 권장합니다.</p>
                    </div>
                  </details>
                  {project.logo ? (
                    <div className="svg-analysis">
                      <div className="analysis-heading">
                        <div>
                          
                          <strong>로고 분석 결과</strong>
                        </div>
                        <span className="analysis-confidence">
                          {Math.round(project.logo.analysis.classification.confidence * 100)}% 분류 참고 점수
                        </span>
                      </div>

                      <div className="analysis-summary-grid">
                        <div className="analysis-primary-card">
                          <span className="bramer-help-label"><span>로고 유형</span><HelpTip title="로고 유형">문자 중심의 워드마크, 도형 중심의 심볼, 두 요소를 결합한 조합형 등을 구조와 비율로 추정합니다. 자동 분류는 참고용이며 브랜드의 공식 분류와 다를 수 있습니다.</HelpTip></span>
                          <strong>{({wordmark:'워드마크',symbol:'심볼',combination:'조합형',emblem:'엠블럼',unknown:'분류 어려움'})[project.logo.analysis.classification.type]}</strong>
                          <small>{({horizontal:'가로형',vertical:'세로형',compact:'정방형',balanced:'균형형'})[project.logo.analysis.geometry.orientation]}</small>
                        </div>
                        <div className="analysis-metric">
                          <span className="bramer-help-label"><span>시각 영역 비율</span><HelpTip title="시각 영역 비율" visual="ratio">아트보드 전체가 아닌 로고의 실제 그래픽 경계를 기준으로 가로와 세로의 비율을 추정합니다. 복잡한 마스크나 효과가 있으면 실제 보이는 영역과 차이가 생길 수 있습니다.</HelpTip></span>
                          <strong>{project.logo.analysis.geometry.visualAspectRatio.toFixed(2)} : 1</strong>
                          <small>{Math.round(project.logo.analysis.geometry.canvasOccupancy * 100)}% 아트보드 점유율</small>
                        </div>
                        <div className="analysis-metric">
                          <span className="bramer-help-label"><span>구조 복잡도</span><HelpTip title="구조 복잡도">패스 수, 구성 요소, 명령 수, 색상 및 작은 요소 비율을 조합한 내부 지표입니다. 디자인의 우수성을 평가하는 점수가 아닙니다.</HelpTip></span>
                          <strong>{({low:'낮음',medium:'보통',high:'높음','very-high':'매우 높음'})[project.logo.analysis.structure.complexity]}</strong>
                          <small>{project.logo.analysis.structure.complexityScore} / 100</small>
                        </div>
                        <div className="analysis-metric">
                          <span className="bramer-help-label"><span>구성 요소</span><HelpTip title="구성 요소">패스는 벡터의 선과 면을 만드는 경로이며 그룹은 여러 요소를 묶은 구조입니다. 로고를 분석하는 데 사용하는 기술적 정보입니다.</HelpTip></span>
                          <strong>{project.logo.analysis.structure.pathCount}개 패스</strong>
                          <small>{project.logo.analysis.structure.elementCount}개 요소 · {project.logo.analysis.structure.groupCount}개 그룹</small>
                        </div>
                      </div>

                      <div className="analysis-detail-row">
                        <div>
                          <span className="bramer-help-label"><span>세부 요소 비율</span><HelpTip title="세부 요소 비율">로고 전체 경계에 비해 작은 그래픽 요소가 차지하는 개수의 비율입니다. 작은 크기로 사용할 때 세부 요소의 식별성을 검토하는 데 참고합니다.</HelpTip></span>
                          <strong>{Math.round(project.logo.analysis.structure.smallDetailRatio * 100)}%</strong>
                        </div>
                        <div>
                          <span className="bramer-help-label"><span>패스 명령 수</span><HelpTip title="패스 명령 수">SVG 경로를 구성하는 이동, 직선, 곡선 등 명령의 개수입니다. 로고의 구조적 복잡도를 계산하는 참고값입니다.</HelpTip></span>
                          <strong>{project.logo.analysis.structure.commandCount}</strong>
                        </div>
                        <div>
                          <span>로고 방향</span>
                          <strong>{({horizontal:'가로형',vertical:'세로형',compact:'정방형',balanced:'균형형'})[project.logo.analysis.geometry.orientation]}</strong>
                        </div>
                      </div>

                      <div className="analysis-color-section">
                        <div className="inline-label-row">
                          <span className="bramer-help-label"><span className="metadata-label">감지된 컬러</span><HelpTip title="감지된 컬러">SVG에 지정된 색상 속성과 그라데이션 색상 등을 감지합니다. 표시하는 사용 빈도는 속성의 등장 횟수이며 실제 색상 면적의 비율은 아닙니다.</HelpTip></span>
                          <small>SVG 속성 사용 빈도를 기준으로 계산합니다.</small>
                        </div>
                        <div className="analysis-color-list">
                          {project.logo.analysis.color.colors.length ? project.logo.analysis.color.colors.slice(0, 6).map((item, index) => (
                            <button
                              className="analysis-color-item"
                              key={item.hex}
                              type="button"
                              onClick={() => setProject((previous) => ({ ...previous, colors: { ...previous.colors, primary: item.hex } }))}
                            >
                              <i style={{ background: item.hex }} />
                              <span>
                                <strong>{String(index + 1).padStart(2, '0')} · {item.hex}</strong>
                                <small>{Math.round(item.usageRatio * 100)}% 사용 빈도</small>
                              </span>
                            </button>
                          )) : <p className="analysis-empty">채우기 또는 획에 지정된 색상을 찾지 못했습니다.</p>}
                        </div>
                      </div>

                      <div className="analysis-recommendation">
                        <div className="analysis-recommendation-head">
                          <div>
                            <span className="metadata-label">권장 사용 규정</span>
                            <span className="bramer-help-label"><strong>로고 사용 규정 추천</strong><HelpTip title="권장 사용 규정" visual="rules">로고 구조에 따라 계산된 참고값입니다. 추천값 적용을 누르면 사용 규정에 반영되며 마지막 단계에서 직접 수정할 수 있습니다. 실제 인쇄와 화면 테스트를 거쳐 확정하세요.</HelpTip></span>
                          </div>
                          <button
                            className={`button small ${recommendationsApplied ? 'secondary' : 'primary'}`}
                            type="button"
                            onClick={applyLogoRecommendations}
                          >
                            {recommendationsApplied ? '적용 완료' : '추천값 적용'}
                          </button>
                        </div>
                        <div className="recommendation-grid">
                          <div>
                            <span>로고 보호 공간</span>
                            <strong>{project.logo.analysis.recommendation.clearSpace.toFixed(2)}X</strong>
                            <small>로고 높이 기준</small>
                          </div>
                          <div>
                            <span>인쇄 최소 크기</span>
                            <strong>{project.logo.analysis.recommendation.minimumPrintMm} mm</strong>
                            <small>권장 최소 너비</small>
                          </div>
                          <div>
                            <span>디지털 최소 크기</span>
                            <strong>{project.logo.analysis.recommendation.minimumDigitalPx} px</strong>
                            <small>권장 최소 너비</small>
                          </div>
                        </div>
                        <div className="recommendation-reasons">
                          {project.logo.analysis.recommendation.rationale.map((reason) => <span key={reason}>{({'Base clear space 0.25X':'기본 보호 공간 0.25X','High structural complexity +0.05X':'높은 구조 복잡도 +0.05X','Very high structural complexity +0.10X':'매우 높은 구조 복잡도 +0.10X','Compact proportion +0.05X':'정방형 비율 +0.05X','Fine detail density +0.05X':'세부 요소 밀도 +0.05X'} as Record<string,string>)[reason]||reason}</span>)}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {project.logo?.colors.length ? (
                    <div className="detected-colors legacy-detected-colors" aria-label="SVG에서 감지된 컬러">
                      <div className="inline-label-row">
                        <span className="metadata-label">감지된 컬러 적용</span>
                        <small>선택한 색상을 메인 컬러로 적용합니다.</small>
                      </div>
                      <div className="color-chip-row">
                        {project.logo.colors.map((color) => (
                          <button
                            className="color-chip"
                            key={color}
                            type="button"
                            onClick={() => setProject((previous) => ({ ...previous, colors: { ...previous.colors, primary: color } }))}
                          >
                            <i style={{ background: color }} />
                            {color}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>

              <section className={`setup-module setup-panel ${setupStep === 4 ? 'active' : ''}`}>
                <div className="module-index">04</div>
                <div className="module-content">
                  <div className="module-heading">
                    <div>
                      
                      <h2>브랜드 컬러와 서체를 정해 주세요.</h2>
                      <p className="module-description">브랜드에서 사용할 컬러와 제목·본문 서체를 선택하세요.</p>
                    </div>
                    
                  </div>
                  <div className="system-split">
                    <div className="system-block">
                      <div className="system-block-title">
                        <div>
                          <span className="system-index">01</span>
                          <span className="bramer-help-label"><strong>브랜드 컬러</strong><HelpTip title="브랜드 컬러" visual="colors">메인 컬러는 브랜드를 대표하는 색, 서브 컬러는 보조 색, 포인트 컬러는 강조에 사용하는 색입니다. HEX는 화면용 색상 코드이며 CMYK 변환값은 인쇄용 참고값입니다.</HelpTip></span>
                        </div>
                        <span>HEX · RGB · CMYK 자동 변환</span>
                      </div>
                      <div className="field-grid three-column compact-color-grid">
                        {(['primary', 'secondary', 'accent'] as const).map((key) => (
                          <label className="field" key={key}>
                            <span>{{primary:'메인 컬러',secondary:'서브 컬러',accent:'포인트 컬러'}[key]}</span>
                            <div className="color-input refined-color-input">
                              <input
                                className="native-color"
                                type="color"
                                value={isHex(project.colors[key]) ? project.colors[key] : '#111111'}
                                onChange={(e) => setProject((previous) => ({ ...previous, colors: { ...previous.colors, [key]: e.target.value.toUpperCase() } }))}
                              />
                              <input
                                value={project.colors[key]}
                                onChange={(e) => setProject((previous) => ({ ...previous, colors: { ...previous.colors, [key]: e.target.value } }))}
                                aria-invalid={!isHex(project.colors[key])} aria-label={`${({primary:'메인',secondary:'서브',accent:'포인트'})[key]} 컬러 HEX 값`}
                              />
                            </div><small className="bramer-field-hint">{!isHex(project.colors[key])?'#123456 형식으로 입력해 주세요.':({primary:'브랜드 대표 색상',secondary:'보조 색상',accent:'강조 색상'})[key]}</small>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="system-block">
                      <div className="system-block-title">
                        <div>
                          <span className="system-index">02</span>
                          <span className="bramer-help-label"><strong>브랜드 서체</strong><HelpTip title="브랜드 서체" visual="type">제목 서체는 큰 제목과 주요 메시지에, 본문 서체는 설명과 정보에 사용하는 기준입니다. SVG를 다른 프로그램에서 열 때 해당 서체가 설치되어 있어야 동일하게 표시될 수 있습니다.</HelpTip></span>
                        </div>
                        
                      </div>
                      <div className="field-grid two-column">
                        <div className="field">
                          <span>제목 서체</span>
                          <BramerSelect value={project.typography.title} onChange={value => setProject(previous => ({ ...previous, typography: { ...previous.typography, title: value } }))} ariaLabel="제목 서체 선택" options={FONT_OPTIONS.map(font => ({ value: font, label: font }))}/>
                        </div>
                        <div className="field">
                          <span>본문 서체</span>
                          <BramerSelect value={project.typography.body} onChange={value => setProject(previous => ({ ...previous, typography: { ...previous.typography, body: value } }))} ariaLabel="본문 서체 선택" options={FONT_OPTIONS.map(font => ({ value: font, label: font }))}/>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className={`setup-module setup-panel ${setupStep === 5 ? 'active' : ''}`}>
                <div className="module-index">05</div>
                <div className="module-content">
                  <div className="module-heading">
                    <div>
                      
                      <h2>사용 규정과 응용 디자인 정보</h2>
                      <p className="module-description">권장 사용 규정을 확인하고 명함과 서식에 들어갈 정보를 입력하세요.</p>
                    </div>
                    
                  </div>
                  <div className="bramer-rule-help-row"><span>보호 공간과 최소 너비는 무엇인가요?</span><HelpTip title="로고 보호 공간과 최소 너비" visual="rules">X는 로고의 실제 높이를 기준으로 하는 단위입니다. 0.25X는 로고 높이의 4분의 1만큼 주변 여백을 확보한다는 의미입니다. 최소 너비는 로고의 가로 길이를 기준으로 하며 실제 사용 환경에서 식별성을 확인해 주세요.</HelpTip></div>{project.logo&&<div className="bramer-rule-help-row"><span>분석 추천값: {project.logo.analysis.recommendation.clearSpace.toFixed(2)}X · {project.logo.analysis.recommendation.minimumPrintMm}mm · {project.logo.analysis.recommendation.minimumDigitalPx}px</span><button type="button" className="bramer-guidance-toggle" onClick={applyLogoRecommendations}>추천값 다시 적용</button></div>}{!rulesValid&&<p className="error-message" role="alert">보호 공간 0.1~2X, 인쇄 1mm 이상, 디지털 8px 이상으로 설정해 주세요.</p>}<div className="rules-grid">
                    <label className="field">
                      <span>로고 보호 공간</span>
                      <div className="suffix-input"><input type="number" min="0.1" max="2" step="0.05" value={project.rules.clearSpace} onChange={(e) => setProject((previous) => ({ ...previous, rules: { ...previous.rules, clearSpace: Number(e.target.value) } }))} /><span>X</span></div>
                    </label>
                    <label className="field">
                      <span>인쇄 최소 너비</span>
                      <div className="suffix-input"><input type="number" min="1" value={project.rules.minimumPrintMm} onChange={(e) => setProject((previous) => ({ ...previous, rules: { ...previous.rules, minimumPrintMm: Number(e.target.value) } }))} /><span>mm</span></div>
                    </label>
                    <label className="field">
                      <span>디지털 최소 너비</span>
                      <div className="suffix-input"><input type="number" min="8" value={project.rules.minimumDigitalPx} onChange={(e) => setProject((previous) => ({ ...previous, rules: { ...previous.rules, minimumDigitalPx: Number(e.target.value) } }))} /><span>px</span></div>
                    </label>
                  </div>
                  <div className="bramer-v2-contact">
                    <div className="module-heading"><div><div className="bramer-help-label"><h3>명함과 서식 정보 (선택)</h3><HelpTip title="응용 디자인 정보">이름, 직책, 연락처 등은 실제 명함과 공식 서식에 들어갈 정보입니다. 입력하지 않아도 가이드라인을 생성할 수 있지만 빈 항목은 임의로 채워지지 않습니다.</HelpTip></div><p className="module-description">입력한 정보는 명함과 서식에 반영됩니다.</p></div></div>
                    <div className="field-grid two-column">
                      {([
                        ['personName','성함','홍길동'],['position','직책','대표 / Designer'],
                        ['phone','연락처','010-0000-0000'],['email','이메일','name@example.com'],
                        ['company','회사명','브랜드명과 다를 경우'],['website','웹사이트','www.example.com'],
                        ['address','회사 주소','인쇄물에 표기할 주소'],
                      ] as const).map(([key,label,placeholder])=>(
                        <label className="field" key={key}><span>{label}</span>
                          <input placeholder={placeholder} value={project.contact?.[key] ?? ''}
                            onChange={event=>setProject(prev=>({...prev,contact:{personName:'',position:'',phone:'',email:'',website:'',company:'',address:'',...prev.contact,[key]:event.target.value}}))}/>
                        </label>
                      ))}
                    </div>
                    <div className="bramer-application-options">
                      <h4>명함 디자인 설정</h4>
                      <div className="field-grid two-column">
                        <label className="field"><span>명함 방향</span><select value={getApplicationOptions(project).orientation} onChange={e=>setProject(prev=>({...prev,applicationOptions:{...prev.applicationOptions,cardOrientation:e.target.value as ApplicationOptions['cardOrientation']}}))}><option value="horizontal">가로형 · 90 × 50 mm</option><option value="vertical">세로형 · 50 × 90 mm</option></select></label>
                        <label className="field"><span>앞면 배경</span><select value={getApplicationOptions(project).color} onChange={e=>setProject(prev=>({...prev,applicationOptions:{...prev.applicationOptions,cardColor:e.target.value as ApplicationOptions['cardColor']}}))}><option value="primary">메인 컬러</option><option value="secondary">서브 컬러</option><option value="accent">포인트 컬러</option><option value="white">화이트</option><option value="black">블랙</option></select></label>
                        <label className="field"><span>앞면 로고 위치</span><select value={getApplicationOptions(project).position} onChange={e=>setProject(prev=>({...prev,applicationOptions:{...prev.applicationOptions,cardLogoPosition:e.target.value as ApplicationOptions['cardLogoPosition']}}))}><option value="center">중앙</option><option value="top-left">좌측 상단</option></select></label>
                      </div>
                      {project.logo && <div className="bramer-card-live-preview">{[false,true].map(back=><figure key={String(back)}><img alt={back?'명함 뒷면':'명함 앞면'} src={cardPreviewImages[back?1:0]}/><figcaption>{back?'뒷면':'앞면'} · {getApplicationOptions(project).width/10} × {getApplicationOptions(project).height/10} mm</figcaption></figure>)}</div>}
                    </div>
                    <div className="bramer-v2-export">
                      <strong>응용 디자인 다운로드</strong>
                      <p className="module-description">각 디자인을 SVG로 저장할 수 있습니다. 인쇄 전 도련, 서체, 재단 규격과 봉투 전개도를 확인하세요.</p>
                      {project.logo && <div className="bramer-v2-export-buttons">
                        <button type="button" onClick={()=>exportSingle(()=>({id:'business-card-front',section:'application',title:'Business Card Front',subtitle:'',svg:generateBusinessCardSvg(project)}))}>명함 앞면 SVG</button>
                        <button type="button" onClick={()=>exportSingle(()=>({id:'business-card-back',section:'application',title:'Business Card Back',subtitle:'',svg:generateBusinessCardSvg(project,true)}))}>명함 뒷면 SVG</button>
                        <button type="button" onClick={()=>exportSingle(()=>({id:'sticker-round',section:'application',title:'Round Sticker',subtitle:'',svg:generateStickerSvg(project,'circle')}))}>원형 스티커 SVG</button>
                        <button type="button" onClick={()=>exportSingle(()=>({id:'sticker-square',section:'application',title:'Square Sticker',subtitle:'',svg:generateStickerSvg(project,'square')}))}>사각 스티커 SVG</button>
                        <button type="button" onClick={()=>exportSingle(()=>({id:'letterhead-a4',section:'application',title:'A4 Letterhead',subtitle:'',svg:generateLetterheadSvg(project)}))}>A4 레터헤드 SVG</button>
                        <button type="button" onClick={()=>exportSingle(()=>({id:'envelope-small',section:'application',title:'Small Envelope',subtitle:'',svg:generateEnvelopeSvg(project,'small')}))}>소봉투 SVG</button>
                        <button type="button" onClick={()=>exportSingle(()=>({id:'envelope-large',section:'application',title:'Large Envelope',subtitle:'',svg:generateEnvelopeSvg(project,'large')}))}>대봉투 SVG</button>
                      </div>}
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {error ? <p className="error-message setup-error" role="alert">{error}</p> : null}
            {exportError && <p className="setup-error" role="alert">{exportError}</p>}

            <div className="setup-actions creator-actions step-actions">
              <div className="action-copy"><strong>{setupStep} / 5 단계</strong>{setupStep===5&&<span>기본 {pages.length}페이지 · PDF 및 SVG 저장 가능</span>}</div>
              <div className="step-action-buttons">
                {setupStep > 1 ? (
                  <button className="button secondary step-back" type="button" onClick={() => setSetupStep((setupStep - 1) as 1 | 2 | 3 | 4 | 5)}>
                    이전
                  </button>
                ) : null}
                {setupStep < 5 ? (
                  <button className="button primary creator-primary" type="button" onClick={() => setSetupStep((setupStep + 1) as 1 | 2 | 3 | 4 | 5)}>
                    다음
                    <span aria-hidden="true">→</span>
                  </button>
                ) : (
                  <button className="button primary creator-primary" type="button" onClick={generate}>
                    가이드라인 생성
                    <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          <aside className={`setup-preview-panel ${setupStep !== 5 ? 'bramer-preview-hidden' : ''}`}>
            <div className="preview-sticky">
              <div className="preview-panel-heading">
                <div>
                  <span className="metadata-label">표지 미리보기</span>
                  <strong>{project.englishName || '브랜드명'}</strong>
                </div>
                <span className="preview-format">A4 · 297×210</span>
              </div>

              <div className="creator-document-preview" style={{background:'#fff',padding:0,aspectRatio:'297 / 210',minHeight:0,overflow:'hidden'}}>
                {coverPreview ? <img alt="가이드라인 표지 미리보기" style={{display:'block',width:'100%',height:'100%',objectFit:'contain'}} src={coverPreview} /> : <span>표지 미리보기 준비 중</span>}
              </div>

              <div className="preview-system-grid">
                <div className="preview-stat">
                  <span>페이지</span>
                  <strong>{pages.length}</strong>
                  <small>자동 생성</small>
                </div>
                <div className="preview-stat">
                  <span>파일 형식</span>
                  <strong>SVG</strong>
                  <small>벡터 편집 가능</small>
                </div>
                <div className="preview-stat">
                  <span>저장 형식</span>
                  <strong>PDF</strong>
                  <small>A4 Landscape</small>
                </div>
              </div>

              <div className="preview-progress-card">
                <div className="progress-label">
                  <span>Project readiness</span>
                  <strong>{setupProgress}%</strong>
                </div>
                <div className="progress-track"><i style={{ width: `${setupProgress}%` }} /></div>
                <p>필수 설정이 완료되면 가이드라인 문서를 생성할 수 있습니다.</p>
              </div>

              <div className="page-structure-card">
                <div className="page-structure-heading">
                  <div>
                    <span className="metadata-label">문서 구성</span>
                    <strong>가이드라인 구성</strong>
                  </div>
                  <span>{pages.length}P</span>
                </div>
                <div className="page-structure-list">
                  {pages.map((page, index) => (
                    <div className="structure-row" key={page.id}>
                      <span className="structure-number">{String(index + 1).padStart(2, '0')}</span>
                      <span className="structure-title">{page.subtitle || page.title}</span>
                      <span className="structure-section">{sectionLabels[page.section]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
          </main>
        </div>
      </div>
    );
  }

  if (!currentPage || generation.failed) return (
    <main role="alert" style={{ maxWidth: 560, margin: '15vh auto', padding: 24 }}>
      <h1>가이드라인을 표시하지 못했습니다.</h1>
      <p>현재 작업을 유지한 채 브랜드 설정을 다시 확인할 수 있습니다.</p>
      <button className="button primary" onClick={() => { setMode('setup'); window.location.hash = '/create'; }}>브랜드 설정으로 돌아가기</button>
      <button className="button secondary" onClick={() => void saveToBrowser()}>현재 작업 저장</button>
      <button className="button secondary" onClick={backupProject}>프로젝트 백업</button>
      <p role="status">{saveStatus === 'saved' ? '저장 완료' : saveStatus === 'error' ? '저장 실패. 다시 시도해 주세요.' : saveStatus === 'saving' ? '저장 중' : ''}</p>
    </main>
  );
  return (
    <div className="app-shell editor-mode">
      <header className="topbar editor-topbar">
        <div className="topbar-inner editor-header-inner">
          <div className="product-brand editor-product-brand">
            <div>
              <button type="button" className="bramer-brand-home" onClick={goHome} aria-label="Bramer 홈으로 이동"><BramerLogo /></button>
              <span className="project-name">{project.englishName} · {enabledPages.length}개 선택</span><span className="bramer-editor-save-status" role="status">{saveStatus==='saving'?'저장 중…':saveStatus==='saved'?'현재 브라우저에 저장됨':saveStatus==='error'?'저장하지 못했습니다. 프로젝트를 백업해 주세요.':''}</span>
            </div>
          </div>
          <div className="header-actions bramer-editor-actions"><div className="bramer-editor-tools"><label className="bramer-doc-language">문서 언어 <select value={documentLanguage} onChange={event => selectDocumentLanguage(event.target.value as DocumentLanguage)} aria-label="가이드라인 출력 언어"><option value="ko">한국어</option><option value="en">English</option></select></label><button className="button ghost" onClick={() => navigateWorkspace('dashboard')}>대시보드</button>
            <button className="button ghost" onClick={() => void saveToBrowser()} title="현재 브라우저에 프로젝트 저장" disabled={saveStatus==='saving'}>{saveStatus==='saving'?'저장 중…':'저장'}</button>
            <button className="button ghost" onClick={backupProject} title="다른 기기에서 불러올 수 있는 JSON 파일 저장">프로젝트 백업</button>
            <button className="button ghost" onClick={() => void openProjectLibrary()}>내 프로젝트</button>
            <button className="button ghost" onClick={() => { setSetupStep(1); setMode('setup'); window.location.hash = '/create'; }}>기본 정보 수정</button>
            </div><div className="bramer-editor-exports"><button className="button secondary" disabled={exportBusy !== null || !enabledPages.length} onClick={() => void exportDocument('zip')}>{exportBusy === 'zip' ? 'SVG 준비 중…' : '전체 SVG'}</button>
            <button className="button primary" disabled={exportBusy !== null || !enabledPages.length} onClick={() => void exportDocument('pdf')}>{exportBusy === 'pdf' ? 'PDF 준비 중…' : 'PDF로 저장'}</button></div>
          </div>
        </div>
      </header>
      <details className="bramer-export-guide"><summary>저장 및 다운로드 안내</summary><div><p><strong>저장</strong> 현재 브라우저에서 작업을 이어갈 수 있습니다.</p><p><strong>프로젝트 백업</strong> 다른 기기에서 불러올 수 있는 JSON 파일입니다.</p><p><strong>전체 SVG</strong> 선택한 페이지를 SVG 파일로 묶어 ZIP으로 다운로드합니다.</p><p><strong>PDF로 저장</strong> 인쇄 창에서 대상을 PDF로 저장으로 선택하세요. 브라우저에서 저장을 완료해야 합니다.</p><p><strong>편집 전 확인</strong> SVG의 텍스트는 윤곽선으로 변환되지 않습니다. 사용한 서체를 설치하고 Illustrator에서 색상, 필터, 마스크를 확인하세요.</p><p><strong>인쇄 전 확인</strong> CMYK 수치는 RGB 기반 참고값입니다. 인쇄소의 컬러 프로파일, 별색, 도련, 재단선, 봉투 전개도를 별도로 확인하세요.</p></div></details>

      {exportError && <p className="bramer-export-error" role="alert" style={{ padding: "12px 24px" }}>{exportError}</p>}
      <p className="bramer-desktop-notice bramer-workspace-notice" role="note">정밀한 편집과 파일 저장은 PC 웹 브라우저 사용을 권장합니다.</p><div className="bramer-editor-overview">
        <div><span>가이드라인 편집</span><h1>{project.englishName || project.name}</h1></div>
        <div><strong>{enabledPages.length} / {pages.length}개 페이지 선택</strong><small>{industryLabel} · {selectedCount}개 항목 · A4 가로형</small></div>
      </div>
      <EditorGuidance pageCount={pages.length}/><main className={`editor-layout ${editorSettingsOpen?"with-settings":"without-settings"}`}>
        <aside className="page-sidebar" aria-label="가이드라인 목차">
          <div className="bramer-editor-global-menu">
            <WorkspaceNav active="create" onHome={goToDashboard} onProjects={()=>void openProjectLibrary()} onGuide={openGuide} onHelp={openHelp} onNew={()=>void createNewProject()}/>
          </div>
          <div className="sidebar-heading">
            <strong>페이지 목록</strong>
            <span>{enabledPages.length}/{pages.length}</span>
          </div>
          <p className="bramer-selection-note">선택한 페이지만 PDF와 전체 SVG에 포함됩니다.</p><div className="bramer-rule-help-row"><span>페이지 선택 방법</span><HelpTip title="페이지 선택">체크한 페이지가 전체 SVG ZIP 및 PDF에 포함됩니다. 체크 해제한 페이지도 미리보기에서 확인할 수 있으며 현재 페이지 SVG는 개별 저장할 수 있습니다.</HelpTip></div><div className="bramer-page-selection-actions"><button type="button" onClick={()=>setEnabled(Object.fromEntries(pages.map(p=>[p.id,true])))}>전체 선택</button><button type="button" onClick={()=>setEnabled(Object.fromEntries(pages.map(p=>[p.id,false])))}>전체 해제</button></div>
          <div className="page-list grouped-page-list">
            {(['intro', 'logo', 'color', 'typography', 'graphic', 'photography', 'verbal', 'application', 'end'] as GuidelinePage['section'][]).map((section) => {
              const groupPages = pages.filter((page) => page.section === section);
              if (!groupPages.length) return null;
              return (
                <div className="page-group" key={section}>
                  <div className="page-group-label">
                    <span>{sectionLabels[section]}</span>
                    <i>{groupPages.length}</i>
                  </div>
                  {groupPages.map((page) => {
                    const index = pages.findIndex((item) => item.id === page.id);
                    return (
                      <div className={`page-row ${page.id === currentPage.id ? 'selected' : ''}`} key={page.id}>
                        <button className="page-select" onClick={() => { setCurrentId(page.id); setPageView('single'); }}>
                          <span>{String(index + 1).padStart(2, '0')}</span>
                          <span>{page.subtitle || page.title}</span>
                        </button>
                        <input
                          type="checkbox"
                          checked={enabled[page.id] !== false}
                          onChange={(event) => setEnabled((previous) => ({ ...previous, [page.id]: event.target.checked }))}
                          aria-label={`${page.title} 페이지 출력 선택`}
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </aside>

        <section className="preview-area">
          <div className="bramer-page-view-switch" role="group" aria-label="페이지 보기 방식">
            <button type="button" aria-pressed={pageView === 'overview'} onClick={() => setPageView('overview')}>전체 페이지 ({pages.length})</button>
            <button type="button" aria-pressed={pageView === 'single'} onClick={() => setPageView('single')}>현재 페이지</button>
            <button type="button" className="bramer-settings-toggle" aria-expanded={editorSettingsOpen} onClick={()=>setEditorSettingsOpen(v=>!v)}>{editorSettingsOpen?"설정 닫기":"문서 설정"}</button>
          </div>
          <div hidden={pageView === 'overview'}>
          <div className="preview-toolbar creator-preview-toolbar">
            <div className="preview-title-block">
              <span className="metadata-label">{currentPage.title}</span>
              <strong>{currentPage.subtitle || currentPage.title}</strong>
            </div>
            <div className="preview-toolbar-meta">
              <span>{String(currentPageNumber).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}</span>
              <button type="button" className="button secondary small" disabled={currentPageNumber===1} onClick={()=>setCurrentId(pages[currentPageNumber-2].id)}>이전</button>
              <button type="button" className="button secondary small" disabled={currentPageNumber===pages.length} onClick={()=>setCurrentId(pages[currentPageNumber].id)}>다음</button>
              <button className="button tertiary small" disabled={exportBusy !== null} onClick={() => exportSingle(() => currentPage)}>현재 페이지 SVG 저장</button>
            </div>
          </div>
          <div className="page-stage">
            <div className="svg-page" dangerouslySetInnerHTML={{ __html: detailMarkup }} />
          </div>
          </div>
          <section hidden={pageView==='single'} className={`bramer-page-gallery ${pageView === 'overview' ? 'is-overview' : ''}`} aria-label="전체 가이드라인 미리보기">
            <div className="bramer-page-gallery-head">
              <h2>가이드라인 미리보기</h2>
              <span>{pages.length}개 중 {enabledPages.length}개 선택</span>
            </div>
            <div className="bramer-page-gallery-grid">
              {pages.map((page, index) => (
                <button type="button" className="bramer-page-thumb" key={page.id}
                  aria-current={currentPage.id === page.id ? 'page' : undefined}
                  data-excluded={enabled[page.id] === false}
                  aria-label={`${index + 1}. ${page.subtitle || page.title}${enabled[page.id] === false ? ' (출력 제외)' : ''}`}
                  onClick={() => { setCurrentId(page.id); setPageView('single'); }}>
                  <span className="bramer-page-thumb-paper">
                    <img loading="lazy" decoding="async" alt="" src={pageAssets.get(page.id)?.image} />
                  </span>
                  <span className="bramer-page-thumb-meta"><strong>{String(index + 1).padStart(2, '0')}</strong><span>{page.subtitle || page.title}{enabled[page.id] === false ? ' · 출력 제외' : ''}</span></span>
                </button>
              ))}
            </div>
          </section>
        </section>

        <aside className={`settings-panel ${editorSettingsOpen?"is-open":"is-collapsed"}`}>
          <div className="settings-heading">
            <h2>전체 문서 설정</h2>
            <p>변경한 내용은 관련 페이지에 함께 적용됩니다.</p>
          </div>

          <div className="setting-group">
            <label className="field compact">
              <span>브랜드 설명</span>
              <textarea value={project.description} onChange={(e) => updateProject('description', e.target.value)} />
            </label>
          </div>

          <div className="setting-group">
            <div className="bramer-help-label"><h3>로고 사용 규정</h3><HelpTip title="로고 사용 규정" visual="rules">보호 공간은 로고 주변에 확보할 여백입니다. 인쇄 최소 너비는 mm, 디지털 최소 너비는 px 단위이며 가독성을 확인한 후 최종 확정하세요.</HelpTip></div>
            <label className="field compact">
              <span>로고 보호 공간</span>
              <div className="suffix-input"><input type="number" min="0.1" max="2" step="0.05" value={project.rules.clearSpace} onChange={(e) => setProject((previous) => ({ ...previous, rules: { ...previous.rules, clearSpace: Number(e.target.value) } }))} /><span>X</span></div>
            </label>
            <div className="field-grid two-column">
              <label className="field compact">
                <span>인쇄 최소 너비</span>
                <div className="suffix-input"><input type="number" min="1" value={project.rules.minimumPrintMm} onChange={(e) => setProject((previous) => ({ ...previous, rules: { ...previous.rules, minimumPrintMm: Number(e.target.value) } }))} /><span>mm</span></div>
              </label>
              <label className="field compact">
                <span>디지털 최소 너비</span>
                <div className="suffix-input"><input type="number" min="8" value={project.rules.minimumDigitalPx} onChange={(e) => setProject((previous) => ({ ...previous, rules: { ...previous.rules, minimumDigitalPx: Number(e.target.value) } }))} /><span>px</span></div>
              </label>
            </div>
          </div>


          <div className="setting-group">
            <label className="field compact"><span>슬로건 · 브랜드 메시지</span><textarea value={project.slogan} onChange={e=>updateProject('slogan',e.target.value)} /></label>
            <h3>문서 정보</h3>
            <div className="spec-row"><span>문서 규격</span><strong>A4 가로형</strong></div>
            <div className="spec-row"><span>크기</span><strong>297 × 210 mm</strong></div>
            
            <div className="spec-row"><span>파일 형식</span><strong>SVG 벡터</strong></div>
          </div>
        </aside>
      </main>

      <div className="print-pages" aria-hidden="true">
        {enabledPages.map((page) => <div className="print-page" key={page.id} dangerouslySetInnerHTML={{ __html: pageAssets.get(page.id)?.print || '' }} />)}
      </div>
    </div>
  );
}
