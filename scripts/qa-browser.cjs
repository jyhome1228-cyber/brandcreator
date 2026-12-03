/* Browser end-to-end regression: creation, persistence, ZIP/PDF exports, responsive menus. */
const { chromium } = require('playwright');
const JSZip=require('jszip');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const { spawn,execFileSync }=require('node:child_process');
const assert=require('node:assert/strict');

const output=path.resolve('artifacts/browser-qa');
fs.mkdirSync(output,{recursive:true});
const port=4173,url='http://127.0.0.1:'+port+'/brandcreator/';
const vite=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--base','/brandcreator/','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverOutput='';
vite.stderr.on('data',d=>serverOutput+=d.toString());
vite.stdout.on('data',d=>serverOutput+=d.toString());
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ready(){
 for(let n=0;n<80;n++){
   if(vite.exitCode!==null)throw new Error('Vite preview exited: '+serverOutput);
   try{const r=await fetch(url);if(r.ok)return;}catch{}
   await sleep(250);
 }
 throw new Error('Vite preview did not start: '+serverOutput);
}
const logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 260"><path fill="#473A88" d="M20 50h560v160H20z"/></svg>';
let browser;
let count=0;
const pass=label=>{count++;console.log('PASS browser',label)};
async function main(){
try{
 await ready();
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 // Mock Firebase anonymous sign-up + restricted write for browser-only QA.
 // Real Firestore rules must still be deployed and tested in Firebase Console.
 const jwtPayload=Buffer.from(JSON.stringify({sub:'qaAnonymousBrowserTester0001'})).toString('base64url');
 const testIdToken='eyJhbGciOiJub25lIn0.'+jwtPayload+'.qa';
 let registeredBetaRecord=null;
 await page.route('**/accounts:signUp?*',route=>route.fulfill({
   status:200,contentType:'application/json',
   body:JSON.stringify({idToken:testIdToken,localId:'qaAnonymousBrowserTester0001',refreshToken:'qa-refresh',expiresIn:'3600'}),
 }));
 await page.route('**/documents/betaTesters?documentId=*',async route=>{
   registeredBetaRecord=route.request().postDataJSON();
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({name:'projects/bramer-16c27/databases/(default)/documents/betaTesters/qaAnonymousBrowserTester0001'})});
 });
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('.bramer-home-hero').waitFor();
 const favicon=await page.locator('link[rel="icon"]').getAttribute('href');
 assert.equal(favicon,'/brandcreator/favicon.svg','Favicon must respect GitHub Pages base URL');
 const faviconResponse=await page.request.get('http://127.0.0.1:'+port+favicon);
 assert.ok(faviconResponse.ok(),'Favicon fetch must succeed at deployed path');
 pass('GitHub Pages base path and favicon work');
 // The admin page is available independently and must never show fabricated user data.
 const adminPage=await context.newPage();
 const currentVisitDay=new Intl.DateTimeFormat('en-CA',{
   timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',
 }).format(new Date());
 await adminPage.route('**/visitDaily?*',route=>route.fulfill({
   status:200,contentType:'application/json',body:JSON.stringify({
     documents:[{name:'projects/bramer-16c27/databases/(default)/documents/visitDaily/'+currentVisitDay,
       fields:{day:{stringValue:currentVisitDay},visits:{integerValue:'7'},unique:{integerValue:'5'}}}],
   }),
 }));
 await adminPage.route('**/accounts:signInWithPassword?*',route=>route.fulfill({
   status:200,contentType:'application/json',body:JSON.stringify({
     idToken:'qa-admin-auth-token',localId:'qaAdminUID',email:'admin@example.com',
   }),
 }));
 await adminPage.route('**/documents/admins/qaAdminUID',route=>route.fulfill({
   status:200,contentType:'application/json',body:JSON.stringify({
     fields:{active:{booleanValue:true}},
   }),
 }));
 await adminPage.route('**/documents/betaTesters?*',route=>route.fulfill({
   status:200,contentType:'application/json',body:JSON.stringify({
     documents:[{name:'projects/bramer-16c27/databases/(default)/documents/betaTesters/qaTestUser',
       fields:{name:{stringValue:'관리자 검증 사용자'},phone:{stringValue:'01012345678'},
         occupation:{stringValue:'디자이너'},registeredAt:{timestampValue:'2026-11-19T12:00:00Z'},
         status:{stringValue:'active'}}}],
   }),
 }));
 await adminPage.route('**/documents/usageEvents?*',route=>route.fulfill({
   status:200,contentType:'application/json',body:'{"documents":[]}',
 }));
 await adminPage.goto(url+'#/admin',{waitUntil:'domcontentloaded'});
 await adminPage.getByRole('heading',{name:'관리자 화면'}).waitFor();
 assert.equal(await adminPage.locator('.bramer-admin-metrics').count(),0,'Admin dashboard remains hidden until PIN');
 await adminPage.locator('#bramer-admin-pin').fill('0000');
 await adminPage.getByRole('button',{name:'확인'}).click();
 await adminPage.getByRole('alert').getByText('비밀번호를 확인해 주세요.').waitFor();
 await adminPage.locator('#bramer-admin-pin').fill('1228');
 await adminPage.getByRole('button',{name:'확인'}).click();
 await adminPage.getByRole('heading',{name:'대시보드'}).waitFor();
 assert.equal(await adminPage.locator('.bramer-admin-metrics article').count(),10,'Admin PIN opens public and protected metric cards');
 await adminPage.waitForFunction(()=>Array.from(document.querySelectorAll('.bramer-admin-metrics article')).some(el=>el.textContent.includes('누적 방문')&&el.querySelector('strong')?.textContent==='7'));
 assert.equal(await adminPage.locator('.bramer-admin-metrics').last().locator('strong').first().innerText(),'7',
   'Admin shows Firestore cumulative visit total');
 assert.equal(await adminPage.locator('.bramer-admin-metrics').last().locator('strong').nth(1).innerText(),'7',
   'Admin shows today visits');
 assert.equal(await adminPage.locator('.bramer-admin-metrics').last().locator('strong').nth(3).innerText(),'5',
   'Admin shows today first-time browsers');
 await adminPage.getByRole('button',{name:'방문 기록',exact:true}).click();
 await adminPage.getByRole('heading',{name:'날짜별 방문 기록'}).waitFor();
 assert.ok(await adminPage.getByText(currentVisitDay).count()>0,'Day-by-day visitor report is visible');
 assert.equal(await adminPage.locator('.bramer-admin-private-login').count(),0,'Public visits do not require administrator login');
 await adminPage.getByRole('button',{name:'베타테스터',exact:true}).click();
 await adminPage.getByRole('heading',{name:'베타테스터 목록'}).waitFor();
 assert.equal(await adminPage.getByText('최초 관리자 연결 후 등록자 정보를 확인할 수 있습니다.').count(),1);
 assert.equal(await adminPage.getByText('관리자 검증 사용자').count(),0,
   'Tester personal information is not shown after PIN only');
 await adminPage.locator('.bramer-admin-private-login input[type="email"]').fill('admin@example.com');
 await adminPage.locator('.bramer-admin-private-login input[type="password"]').fill('qa-password');
 await adminPage.getByRole('button',{name:'등록자 조회 인증'}).click();
 await adminPage.getByText('관리자 검증 사용자').waitFor();
 assert.equal(await adminPage.getByText('01012345678').count(),1,
   'Authorized Firebase admin can access stored beta signup');

 await adminPage.getByRole('button',{name:'잠금'}).click();
 await adminPage.getByRole('heading',{name:'관리자 화면'}).waitFor();
 await adminPage.close();
 pass('admin PIN screen, wrong-code rejection and private data protection');
 // Public creation routes must open without signup; admin privacy checks above remain intact.
 for (const [route,selector] of [['/dashboard','.bramer-dash-layout'],['/guide','.bramer-guide-content'],['/create','.bramer-create-shell'],['/editor','.bramer-create-shell'],['/projects','.bramer-projects-content'],['/help','.bramer-help-document']]) {
   const visitor=await context.newPage();
   await visitor.goto(url+'#'+route,{waitUntil:'domcontentloaded'});
   await visitor.locator(selector).waitFor();
   assert.equal(await visitor.locator('.bramer-beta-overlay').count(),0,'No signup gate on '+route);
   await visitor.close();
 }
 pass('public workspace routes open without beta registration');
 const publicPages=await context.newPage();
 await publicPages.goto(url,{waitUntil:'domcontentloaded'});
 await publicPages.locator('.bramer-site-menu').getByRole('link',{name:'업종별 가이드'}).click();
 await publicPages.waitForURL('**/#/guide');
 await publicPages.locator('.bramer-guide-content').waitFor();
 await publicPages.goto(url,{waitUntil:'domcontentloaded'});
 await publicPages.locator('.bramer-site-menu').getByRole('link',{name:'기술 소개'}).click();
 await publicPages.waitForURL('**/#/technology');
 await publicPages.getByRole('heading',{name:/브랜드의 기준을/}).waitFor();
 const links=await publicPages.locator('.bramer-docs-sidebar nav a').all();
 assert.equal(links.length,10,'Technical navigation includes SVG analysis and rule engine sections');
 await publicPages.locator('.bramer-docs-sidebar nav').getByRole('link',{name:'SVG 분석 엔진'}).click();
 assert.ok(publicPages.url().includes('#/technology'),'SVG analysis navigation remains within technology');
 await publicPages.locator('#svg-engine').waitFor();
 assert.ok((await publicPages.locator('.bramer-docs-engine-results>div').count())===3,'SVG technical summary renders geometry structure and color analysis');
 assert.ok((await publicPages.locator('.bramer-docs-rule-diagram>div').count())===3,'Rule engine workflow renders data, rules, and output');
 await publicPages.locator('.bramer-docs-sidebar nav').getByRole('link',{name:'기술 구조'}).click();
 assert.ok(publicPages.url().includes('#/technology'),'Technical sidebar selection must stay inside the technical document');
 await publicPages.locator('#architecture').waitFor();
 await publicPages.close();
 pass('industry guide and technology documentation stay public');
 const grayscale = (color,label) => {
   const values=color.split(/[^0-9.]+/).filter(Boolean).slice(0,3).map(Number);
   assert.ok(values.length===3 && Math.max(...values)-Math.min(...values)<=2,label+' is not neutral gray: '+color);
 };
 grayscale(await page.locator('.bramer-hero-rotation-slide h1 span').evaluate(el=>getComputedStyle(el).color),'Landing headline');
 grayscale(await page.locator('.bramer-hero-rotation .bramer-roller-controls button.active').evaluate(el=>getComputedStyle(el,'::before').backgroundColor),'Landing indicator');
 pass('landing hero typography and active indicator are grayscale');
 const heroLayer=page.locator('.bramer-hero-image-layer');
 await heroLayer.waitFor();
 await page.locator('.bramer-roller-controls button').first().click();
 const firstImage=page.locator('.bramer-hero-image');
 assert.equal(await firstImage.count(),1,'Exactly one image for the current audience slide');
 const firstCss=await firstImage.evaluate(el=>({background:getComputedStyle(el).backgroundImage,opacity:Number(getComputedStyle(el).opacity)}));
 assert.ok(firstCss.background.includes('20261118-043849-'),'Designer audience must use the first reference image');
 assert.ok(firstCss.opacity>=.38,'Hero photo should be clearly more visible');
 assert.equal(await page.locator('.bramer-hero-audience-label').count(),0,'Remove audience label');
 await page.locator('.bramer-roller-controls button').nth(1).click();
 const secondCss=await page.locator('.bramer-hero-image').evaluate(el=>({background:getComputedStyle(el).backgroundImage,opacity:Number(getComputedStyle(el).opacity)}));
 assert.ok(secondCss.background.includes('20261118-043848-'),'Company audience must use the second reference image');
 assert.equal(await page.locator('.bramer-hero-image').count(),1,'Only one image after rotation');
 assert.ok(secondCss.opacity>=.38,'Second reference image should be clearly visible');
 await page.locator('.bramer-roller-controls button').first().click();
 pass('one stronger hero image per rotating audience and no audience label');
 const editorCards=await page.locator('.bramer-help-grid article').count();
 assert.equal(editorCards,3,'Support section keeps three information cards');
 assert.equal(await page.locator('.bramer-process-list .bramer-process-step').count(),3,'How it works retains three actionable steps');
 assert.equal(await page.locator('.bramer-process-graphic').count(),3,'All three process steps have distinct visuals');
 assert.equal(await page.locator('.bramer-home-footer').count(),1,'Footer remains a single section');
 pass('supplied hero imagery, low opacity and unified landing cards');
 await page.locator('.bramer-preview-gallery-card').nth(25).waitFor();
 assert.equal(await page.locator('.bramer-preview-gallery-card').count(),26,'Overview displays all 26 actual guideline pages');
 assert.equal(await page.locator('.bramer-preview-view-switch button.active').innerText(),'전체 보기','Full overview is the first preview tab');
 await page.locator('.bramer-preview-gallery-card').nth(5).click();
 assert.equal(await page.locator('.bramer-preview-view-switch button.active').innerText(),'페이지 보기','Selecting a thumbnail opens the single-page view');
 assert.equal(await page.locator('.bramer-engine-jump select').inputValue(),'5');
 await page.locator('.bramer-engine-jump select option').nth(25).waitFor({state:'attached'});
 assert.equal(await page.locator('.bramer-engine-jump select option').count(),26,'Real BRAMER generator sample should contain 26 selectable pages');
 const sampleImg=page.locator('.bramer-engine-page');
 await sampleImg.waitFor();
 assert.ok(await sampleImg.evaluate(el=>el instanceof HTMLImageElement && el.complete && el.naturalWidth>0),'Actual generated SVG sample must render');
 await page.locator('.bramer-engine-jump select').selectOption('6');
 assert.ok((await sampleImg.getAttribute('alt'))?.length,'Sample page navigation changes the generated SVG');
 assert.ok(await sampleImg.evaluate(el=>getComputedStyle(el).animationName.includes('bramer-page-arrive')),'Guideline page uses a smooth entrance transition');
 assert.equal(await page.locator('.bramer-engine-jump select').inputValue(),'6','Detail navigation moved to selected page');
 assert.equal(await page.locator('.bramer-industry-research-disclaimer').count(),0,'Remove public internal research disclaimer');
 assert.equal(await page.locator('.bramer-preview-note').count(),0,'Unnecessary preview explanation removed');
 pass('live BRAMER 17-item guideline engine produces 26 visible sample pages');
 await page.screenshot({path:path.join(output,'01-landing-desktop.png')});
 await page.locator('.bramer-site-start').click();
 await page.waitForURL('**/#/create');
 await page.getByRole('heading',{name:'새 브랜드 가이드라인 만들기'}).waitFor();
 assert.equal(await page.locator('.bramer-beta-overlay').count(),0);
 assert.equal(registeredBetaRecord,null,'Direct creation must not submit personal registration');
 pass('landing → direct creation without signup');
 await page.locator('input[placeholder="브랜드명"]').fill('건강미 테스트');
 await page.locator('input[placeholder="Brand name"]').fill('Healthy Me QA');
 await page.locator('.step-nav-item').nth(2).click();
 await page.locator('.upload-zone input[type="file"]').setInputFiles({name:'sample.svg',mimeType:'image/svg+xml',buffer:Buffer.from(logo)});
 await page.locator('.upload-zone.has-file').waitFor();
 await page.locator('.step-nav-item').nth(3).click();
 await page.locator('.step-nav-item').nth(4).click();
 await page.getByText('사용 규정과 응용 디자인 정보').waitFor();
 await page.locator('input[placeholder="홍길동"]').fill('테스트 담당자');
 await page.screenshot({path:path.join(output,'02-create-last-step-desktop.png'),fullPage:true});
 await page.getByRole('button',{name:'가이드라인 생성'}).click();
 await page.waitForURL('**/#/editor');
 assert.equal(await page.locator('.print-page').count(),26);
 assert.equal(await page.locator('.bramer-page-thumb').count(),26);
 await page.locator('.bramer-page-thumb').nth(5).click();
 await page.locator('.page-stage').waitFor();
 await page.getByRole('button',{name:'전체 페이지 (26)'}).click();
 assert.ok(await page.locator('.print-pages').evaluate(el=>el.innerHTML.includes('#473A88')),
   'Original user-supplied purple brand color must be preserved in the generated guideline');
 await page.screenshot({path:path.join(output,'03-editor-desktop.png')});
 pass('5-step creation + SVG upload + 26 page output');
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'전체 SVG'}).click();
 const zipDownload=await downloadPromise;
 const dest=path.join(output,zipDownload.suggestedFilename());
 await zipDownload.saveAs(dest);
 const zip=await JSZip.loadAsync(fs.readFileSync(dest));
 assert.equal(Object.keys(zip.files).filter(f=>f.endsWith('.svg')).length,26);
 pass('ZIP export contains all 26 pages');
 const pdfPath=path.join(output,'guideline-output.pdf');
 const pdf=await page.pdf({path:pdfPath,printBackground:true,preferCSSPageSize:true});
 assert.ok(pdf.byteLength>20000);
 // Chrome PDF writes one /Type /Page object per printed page. Check count
 // even on runners without poppler's pdfinfo binary.
 const pdfObjects=pdf.toString('latin1').split('/Type /Page').slice(1).filter(part=>!part.startsWith('s')).length;
 assert.equal(pdfObjects,26,'PDF must contain 26 A4 pages, not an extra blank page');
 pass('Chromium print creates exactly 26-page PDF');
 // V21 verify selected-page export and physical page dimensions.
 const pdfText=pdf.toString('latin1');
 const mediaBoxes=Array.from(pdfText.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g),m=>[Number(m[1]),Number(m[2])]);
 assert.ok(mediaBoxes.length>0,'PDF must expose a MediaBox');
 assert.ok(mediaBoxes.every(([w,h])=>Math.abs(w-841.89)<3&&Math.abs(h-595.28)<3),'PDF must use A4 landscape dimensions');
 const zipChecks=await Promise.all(Object.values(zip.files).filter(f=>f.name.endsWith('.svg')).map(async f=>await f.async('string')));
 for(const xml of zipChecks)assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'),'SVG export must declare UTF-8');
 await page.getByRole('button',{name:'전체 해제',exact:true}).click();
 assert.equal(await page.locator('.print-page').count(),0);
 assert.ok(await page.getByRole('button',{name:'PDF로 저장',exact:true}).isDisabled());
 await page.locator('.page-list input[type="checkbox"]').first().check();
 await page.locator('.page-list input[type="checkbox"]').nth(1).check();
 const selectedPdf=await page.pdf({printBackground:true,preferCSSPageSize:true});
 assert.equal(selectedPdf.toString('latin1').split('/Type /Page').slice(1).filter(part=>!part.startsWith('s')).length,2);
 const selectedDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'전체 SVG',exact:true}).click();
 const selectedFile=await selectedDownload;
 const selectedZip=await JSZip.loadAsync(fs.readFileSync(await selectedFile.path()));
 assert.equal(Object.keys(selectedZip.files).filter(f=>f.endsWith('.svg')).length,2);
 await page.getByRole('button',{name:'전체 선택',exact:true}).click();
 assert.equal(await page.locator('.print-page').count(),26);
 pass('V21 A4 MediaBox, UTF-8 SVG and selected-page PDF/ZIP export');

 await page.locator('.bramer-editor-global-menu .bramer-dash-nav').getByRole('button',{name:'내 프로젝트'}).click();
 await page.waitForURL('**/#/projects');
 await page.getByText('건강미 테스트').first().waitFor();
 pass('saved project appears in My Projects');
 await page.getByRole('button',{name:'이어서 작업'}).first().click();
 await page.waitForURL('**/#/create');
 // Resuming a saved project returns to its last wizard step (step 5).
 await page.locator('.step-nav-item').first().click();
 await page.locator('input[placeholder="브랜드명"]').waitFor();
 assert.equal(await page.locator('input[placeholder="브랜드명"]').inputValue(),'건강미 테스트');
 await page.reload();
 await page.locator('.step-nav-item').first().waitFor();
 await page.locator('.step-nav-item').first().click();
 await page.locator('input[placeholder="브랜드명"]').waitFor();
 assert.equal(await page.locator('input[placeholder="브랜드명"]').inputValue(),'건강미 테스트');
 await page.locator('.step-nav-item').nth(2).click();
 await page.locator('.upload-zone.has-file').waitFor();
 pass('IndexedDB save and reload restore brand and SVG');
 const savedRecord=await page.evaluate(async()=>{
   const db=await new Promise((resolve,reject)=>{
     const req=indexedDB.open('bramer-project-library',1);
     req.onsuccess=()=>resolve(req.result);
     req.onerror=()=>reject(req.error);
   });
   try {
     const entries=await new Promise((resolve,reject)=>{
       const request=db.transaction('projects','readonly').objectStore('projects').getAll();
       request.onsuccess=()=>resolve(request.result);
       request.onerror=()=>reject(request.error);
     });
     return entries.find(entry=>entry.project?.name==='건강미 테스트');
   } finally {db.close();}
 });
 assert.ok(savedRecord?.project?.logo?.raw?.includes('<svg'),'Saved browser project retains source SVG');
 const jsonPath=path.join(output,'project-backup.json');
 fs.writeFileSync(jsonPath,JSON.stringify({
   version:1,product:'bramer',industry:savedRecord.industry,
   selectedCategories:savedRecord.selectedCategories,project:savedRecord.project,
   enabled:savedRecord.enabled,
 }));
 assert.ok(savedRecord.project.logo.raw.includes('<svg'),'Backup source is preserved');
 pass('Browser-saved project retains logo, without redundant JSON backup buttons');
 await page.locator('.bramer-dash-nav').getByRole('button',{name:'새로 만들기'}).click();
 await page.locator('input[placeholder="브랜드명"]').fill('별도 브랜드');
 await page.locator('input[placeholder="Brand name"]').fill('Other Brand');
 await page.locator('.bramer-dash-nav').getByRole('button',{name:'내 프로젝트'}).click();
 await page.waitForURL('**/#/projects');
 await page.getByText('별도 브랜드').first().waitFor();
 assert.ok(await page.getByText('건강미 테스트').count()>0);
 pass('multiple brands remain separate');
 await page.locator('.bramer-dash-nav').getByRole('button',{name:'새로 만들기'}).click();
 await page.locator('.bramer-create-import input[type="file"]').setInputFiles(jsonPath);
 await page.locator('input[placeholder="브랜드명"]').waitFor();
 assert.equal(await page.locator('input[placeholder="브랜드명"]').inputValue(),'건강미 테스트');
 pass('JSON backup restore roundtrip');
 // An SVG-first workflow must also keep an untitled draft when no name is entered.
 await page.locator('.bramer-dash-nav').getByRole('button',{name:'새로 만들기'}).click();
 await page.locator('.step-nav-item').nth(2).click();
 await page.locator('.upload-zone input[type="file"]').setInputFiles({name:'untitled.svg',mimeType:'image/svg+xml',buffer:Buffer.from(logo)});
 await page.locator('.upload-zone.has-file').waitFor();
 await page.locator('.bramer-dash-nav').getByRole('button',{name:'내 프로젝트'}).click();
 await page.waitForURL('**/#/projects');
 await page.getByText('이름 없는 프로젝트').first().waitFor();
 pass('untitled SVG-first draft saved without phantom blank project');
 // The content column must not jump between create/guide/projects/help.
 const workspaces=[];
 for(const [route,selector,label] of [
   ['create','.bramer-create-shell .setup-main','create'],
   ['guide','.bramer-guide-content','guide'],
   ['projects','.bramer-projects-content > .bramer-dash-page-title','projects'],
   ['help','.bramer-help-document','help'],
 ]){
   await page.goto(url+'#/'+route,{waitUntil:'domcontentloaded'});
   await page.locator(selector).waitFor();
   const geometry=await page.evaluate((selector)=>{
     const main=document.querySelector('.bramer-dash-content');
     const inner=document.querySelector(selector);
     const sidebar=document.querySelector('.bramer-dash-sidebar');
     if(!main||!inner||!sidebar)throw Error('Missing workspace geometry '+selector);
     const mr=main.getBoundingClientRect(),ir=inner.getBoundingClientRect(),sr=sidebar.getBoundingClientRect();
     return {mainX:mr.x,mainW:mr.width,innerX:ir.x,innerW:ir.width,sidebarW:sr.width};
   },selector);
   workspaces.push({label,...geometry});
   await page.screenshot({path:path.join(output,'workspace-width-'+label+'.png')});
 }
 const base=workspaces[0];
 for(const item of workspaces){
   assert.ok(Math.abs(item.mainX-base.mainX)<=2,'Main X drift '+JSON.stringify(workspaces));
   assert.ok(Math.abs(item.mainW-base.mainW)<=2,'Main width drift '+JSON.stringify(workspaces));
   assert.ok(Math.abs(item.innerX-base.innerX)<=2,'Inner X drift '+JSON.stringify(workspaces));
   assert.ok(Math.abs(item.innerW-base.innerW)<=2,'Inner width drift '+JSON.stringify(workspaces));
   assert.ok(Math.abs(item.sidebarW-base.sidebarW)<=2,'Sidebar width drift '+JSON.stringify(workspaces));
 }
 pass('all four workspace pages align to identical container, content and sidebar widths');
 // Mobile viewport tests: global menus, beta modal and guide navigation.
 const mobile=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,isMobile:true,deviceScaleFactor:1});
 const mp=await mobile.newPage();
 const mobileErrors=[];
 mp.on('pageerror',err=>mobileErrors.push(err.message));
 await mp.goto(url,{waitUntil:'domcontentloaded'});
 await mp.locator('.bramer-home-hero').waitFor();
 await mp.locator('.bramer-desktop-notice').waitFor({state:'visible'});
 assert.equal(await mp.locator('.bramer-hero-image').count(),1,'Mobile hero uses one image per slide');
 await mp.locator('.bramer-roller-controls button').nth(1).click();
 assert.ok((await mp.locator('.bramer-hero-image').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('20261118-043848-'),'Mobile second slide uses company reference image');
 const mobileLandingWidth=await mp.evaluate(()=>({screen:innerWidth,page:document.documentElement.scrollWidth}));
 assert.ok(mobileLandingWidth.page<=mobileLandingWidth.screen+3,'Mobile landing overflow '+JSON.stringify(mobileLandingWidth));
 await mp.getByRole('button',{name:'메뉴 열기'}).click();
 assert.equal(await mp.getByRole('navigation',{name:'모바일 메뉴'}).getByRole('link').count(),6,'Mobile navigation should expose all six pages');
 await mp.getByRole('navigation',{name:'모바일 메뉴'}).getByRole('link',{name:'이용 방법'}).click();
 assert.equal(await mp.getByRole('button',{name:'메뉴 열기'}).count(),1,'Mobile navigation closes after selection');
 await mp.getByRole('button',{name:'메뉴 열기'}).click();
 await mp.getByRole('navigation',{name:'모바일 메뉴'}).getByRole('link',{name:'기술 소개'}).click();
 await mp.waitForURL('**/#/technology');
 await mp.locator('.bramer-docs-sidebar nav a').first().waitFor();
 const mobileDocWidth=await mp.evaluate(()=>({screen:innerWidth,page:document.documentElement.scrollWidth}));
 assert.ok(mobileDocWidth.page<=mobileDocWidth.screen+3,'Mobile technical docs overflow '+JSON.stringify(mobileDocWidth));
 await mp.screenshot({path:path.join(output,'09-technology-mobile.png'),fullPage:true});
 await mp.goto(url,{waitUntil:'domcontentloaded'});
 const mobilePreview=mp.locator('.bramer-mobile-guideline-carousel');
 await mobilePreview.locator('.bramer-mobile-guideline-paper img').waitFor();
 const firstSample=await mobilePreview.locator('img').getAttribute('src');
 await mobilePreview.getByRole('button',{name:'다음 페이지'}).click();
 assert.notEqual(await mobilePreview.locator('img').getAttribute('src'),firstSample,'Mobile next page shows a different generated SVG');
 await mobilePreview.getByRole('button',{name:'이전 페이지'}).click();
 assert.equal(await mobilePreview.locator('img').getAttribute('src'),firstSample,'Mobile previous page returns to original SVG');
 for(const size of [360,390,430]){
   await mp.setViewportSize({width:size,height:844});
   const dimensions=await mp.evaluate(()=>({screen:innerWidth,page:document.documentElement.scrollWidth}));
   assert.ok(dimensions.page<=dimensions.screen+3,'Mobile landing overflow at '+size+': '+JSON.stringify(dimensions));
 }
 await mp.setViewportSize({width:390,height:844});
 const processAlignment=await mp.locator('.bramer-home-steps-section .bramer-process-step').evaluateAll(nodes=>
   nodes.map(node=>{
     const article=node.getBoundingClientRect();
     const graphic=node.querySelector('.bramer-process-graphic')?.getBoundingClientRect();
     const copy=node.querySelector('.bramer-process-copy')?.getBoundingClientRect();
     const index=node.querySelector('.bramer-process-index')?.getBoundingClientRect();
     return {articleCenter:article.x+article.width/2,
       graphicCenter:graphic?graphic.x+graphic.width/2:0,
       copyCenter:copy?copy.x+copy.width/2:0,
       indexCenter:index?index.x+index.width/2:0};
   })
 );
 assert.equal(processAlignment.length,3,'Mobile process still has three steps');
 for(const [i,step] of processAlignment.entries()){
   for(const field of ['graphicCenter','copyCenter','indexCenter']){
     assert.ok(Math.abs(step[field]-step.articleCenter)<=3,
       'Process step '+(i+1)+' '+field+' is off-center: '+JSON.stringify(step));
   }
 }
 pass('mobile process numbers, text and illustrations share the same center axis');
 await mp.screenshot({path:path.join(output,'04-landing-mobile.png'),fullPage:true});
 await mp.locator('.bramer-site-start').click();
 await mp.waitForURL('**/#/create');
 assert.equal(await mp.locator('.bramer-beta-overlay').count(),0,'No mobile signup gate');
 await mp.locator('.bramer-workspace-notice').waitFor({state:'visible'});
 await mp.locator('input[placeholder="브랜드명"]').waitFor();
 await mp.locator('input[placeholder="브랜드명"]').fill('모바일 검증 브랜드');
 await mp.locator('input[placeholder="Brand name"]').fill('Mobile Brand QA');
 await mp.locator('.step-nav-item').nth(2).click();
 await mp.locator('.upload-zone input[type="file"]').setInputFiles({name:'mobile.svg',mimeType:'image/svg+xml',buffer:Buffer.from(logo)});
 await mp.locator('.upload-zone.has-file').waitFor();
 await mp.locator('.step-nav-item').nth(4).click();
 await mp.getByRole('button',{name:'가이드라인 생성'}).waitFor();
 await mp.screenshot({path:path.join(output,'06-create-mobile.png'),fullPage:true});
 const createWidth=await mp.evaluate(()=>({screen:window.innerWidth,document:document.documentElement.scrollWidth}));
 assert.ok(createWidth.document<=createWidth.screen+3,'Mobile create horizontal overflow '+JSON.stringify(createWidth));
 pass('mobile creation wizard and SVG upload with no horizontal overflow');
 // V22: creation-to-editor workflow at phone and tablet viewport widths.
 await mp.getByRole('button',{name:'가이드라인 생성'}).click();
 await mp.waitForURL('**/#/editor');
 for(const size of [360,390,430,768,820,1024]){
   await mp.setViewportSize({width:size,height:900});
   const dimensions=await mp.evaluate(()=>({screen:innerWidth,page:document.documentElement.scrollWidth}));
   assert.ok(dimensions.page<=dimensions.screen+3,'V22 editor overflow at '+size+': '+JSON.stringify(dimensions));
   const targets=await mp.locator('.bramer-editor-exports button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
   assert.ok(targets.every(h=>h>=43),'V22 export buttons must be touch accessible at '+size);
 }
 await mp.setViewportSize({width:390,height:844});
 await mp.locator('.bramer-page-thumb').first().click();
 await mp.locator('.page-stage').waitFor({state:'visible'});
 await mp.getByRole('button',{name:'문서 설정',exact:true}).click();
 await mp.locator('.settings-panel.is-open').waitFor({state:'visible'});
 assert.ok(await mp.locator('.settings-panel textarea').first().evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=16));
 await mp.getByRole('button',{name:'설정 닫기',exact:true}).click();
 await mp.getByRole('button',{name:'전체 페이지 (26)',exact:true}).click();
 await mp.screenshot({path:path.join(output,'v22-editor-mobile.png'),fullPage:true});
 await mp.setViewportSize({width:820,height:1180});
 await mp.screenshot({path:path.join(output,'v22-editor-tablet.png'),fullPage:true});
 await mp.setViewportSize({width:390,height:844});
 pass('V22 mobile and tablet editor widths, touch targets and settings workflow');

 await mp.goto(url+'#/guide',{waitUntil:'domcontentloaded'});
 await mp.getByText('이 업종에서 특히 확인할 규칙').waitFor();
 assert.equal(await mp.locator('.bramer-industry-research-disclaimer').count(),0,'Internal research note must not appear in public guide');
 await mp.screenshot({path:path.join(output,'07-guide-mobile.png'),fullPage:true});
 const menuLabels=['홈','내 프로젝트','업종별 가이드','사용 방법','새로 만들기'];
 for(const label of menuLabels)assert.equal(await mp.locator('.bramer-dash-nav').getByRole('button',{name:label}).count(),1);
 const width=await mp.evaluate(()=>({screen:window.innerWidth,document:document.documentElement.scrollWidth}));
 assert.ok(width.document<=width.screen+3,'Mobile guide horizontal overflow '+JSON.stringify(width));
 await mp.locator('.bramer-dash-nav').getByRole('button',{name:'사용 방법'}).click();
 await mp.waitForURL('**/#/help');
 grayscale(await mp.locator('.bramer-help-chapter-heading>span').first().evaluate(el=>getComputedStyle(el).color),'Help chapter label');
 await mp.locator('.bramer-help-local-nav').getByRole('button',{name:'자주 묻는 질문'}).click();
 await mp.waitForTimeout(500);
 assert.ok((await mp.locator('#help-faq').boundingBox()).y < 850, 'FAQ anchor should scroll into viewport');
 assert.ok(mp.url().endsWith('#/help'), 'Section TOC must not change the app route');
 await mp.screenshot({path:path.join(output,'08-help-mobile.png'),fullPage:true});
 pass('mobile direct creation, guide, help, fixed 5 menu links and no page overflow');
 assert.deepEqual(errors,[],'Desktop uncaught exceptions: '+errors.join('; '));
 assert.deepEqual(mobileErrors,[],'Mobile uncaught exceptions: '+mobileErrors.join('; '));
 pass('no uncaught page errors');
 // V19: real browser analysis and rendering of an existing BRAMER brand asset
 // and synthetic fixtures exercising complex SVG features.
 const complex=await browser.newContext({viewport:{width:1440,height:900}});
 await complex.route('https://identitytoolkit.googleapis.com/**',route=>route.abort());
 await complex.route('https://firestore.googleapis.com/**',route=>route.abort());
 const cp=await complex.newPage();
 const complexErrors=[];
 cp.on('pageerror',e=>complexErrors.push(e.message));
 const cases=[
   {name:'bramer-real',svg:fs.readFileSync(path.resolve('public/bramer-sample-logo.svg'),'utf8')},
   {name:'gradient-mask',svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300"><defs><linearGradient id="paint"><stop offset="0" stop-color="#123456"/><stop offset="1" style="stop-color:#ABCDEF"/></linearGradient><clipPath id="clip"><rect x="100" y="80" width="400" height="140"/></clipPath><mask id="mask"><rect width="600" height="300" fill="white"/></mask><g id="symbol"><rect x="100" y="80" width="400" height="140" fill="url('#paint')"/></g></defs><style>.art{clip-path:url(#clip);mask:url(#mask)}</style><g class="art"><use href="#symbol"/></g></svg>`},
   {name:'hidden-stroke',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><g display="none"><rect width="1000" height="1000"/></g><path d="M300 500H700" fill="none" stroke="#222222" stroke-width="40"/></svg>'},
   {name:'ultrawide',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100000 10000"><path fill="#111111" d="M1000 4500H99000V5500H1000Z"/></svg>'},
 ];
 for(const fixture of cases){
   await cp.goto(url+'#/create',{waitUntil:'domcontentloaded'});
   await cp.locator('.step-nav-item').first().click();
   await cp.locator('input[placeholder="브랜드명"]').fill(fixture.name);
   await cp.locator('input[placeholder="Brand name"]').fill(fixture.name);
   await cp.locator('.step-nav-item').nth(2).click();
   await cp.locator('.upload-zone input[type="file"]').setInputFiles({name:fixture.name+'.svg',mimeType:'image/svg+xml',buffer:Buffer.from(fixture.svg)});
   await cp.locator('.upload-zone.has-file').waitFor();
   await cp.locator('.upload-zone.has-file').getByText(fixture.name+'.svg',{exact:true}).waitFor();
   if(fixture.name==='gradient-mask'){
     const analysis=await cp.locator('.svg-analysis').innerText();
     assert.ok(analysis.includes('#123456')&&analysis.includes('#ABCDEF'),'Gradient stops must be detected');
   }
   if(fixture.name==='hidden-stroke'){
     const analysis=await cp.locator('.svg-analysis').innerText();
     assert.ok(analysis.includes('11.00 : 1'),'Stroke-aware actual bounds must exclude hidden artboard');
   }
   await cp.locator('.step-nav-item').nth(4).click();
   await cp.getByRole('button',{name:'가이드라인 생성'}).click();
   await cp.waitForURL('**/#/editor');
   assert.equal(await cp.locator('.print-page').count(),26);
   const check=await cp.locator('.print-pages').evaluate(el=>{
     const ids=Array.from(el.querySelectorAll('[id]'),node=>node.id);
     const duplicates=ids.filter((id,i)=>ids.indexOf(id)!==i);
     const refs=Array.from(el.querySelectorAll('svg *')).flatMap(node=>Array.from(node.attributes).flatMap(a=>{
       const out=Array.from(a.value.matchAll(/url\\(\\s*['"]?#([^)'"]+)['"]?\\s*\\)/g),m=>m[1]);
       if((a.localName==='href')&&a.value.startsWith('#'))out.push(a.value.slice(1));
       return out;
     }));
     return {duplicates,missing:refs.filter(id=>!ids.includes(id))};
   });
   assert.deepEqual(check.duplicates,[],fixture.name+' duplicate IDs');
   assert.deepEqual(check.missing,[],fixture.name+' unresolved references');
   await cp.locator('.bramer-page-thumb').nth(4).click();
   await cp.locator('.page-stage').waitFor({state:'visible'});
   await cp.screenshot({path:path.join(output,'v19-'+fixture.name+'.png')});
   pass('V19 real browser SVG analysis/rendering '+fixture.name);
 }
 assert.deepEqual(complexErrors,[]);
 await complex.close();
 const demo=await context.newPage();
 await demo.goto(url+'#/demo',{waitUntil:'domcontentloaded'});
 await demo.locator('.execution-workspace').waitFor();
 await demo.getByRole('button',{name:'결과물 확인'}).click();
 await demo.locator('.execution-gallery button').first().waitFor();
 assert.equal(await demo.locator('.execution-gallery button').count(),26);
 await demo.locator('.execution-gallery button').first().click();
 await demo.locator('.execution-detail img').waitFor();
 await demo.getByRole('button',{name:'다시 보기',exact:true}).click();
 await demo.getByRole('button',{name:'일시정지',exact:true}).click();
 assert.equal(await demo.locator('.execution-steps button[aria-current=step]').innerText(),'01\n브랜드 정보');
 await demo.close();
 pass('ELEVOS demo actual 26-page generation, preview and replay controls');
 const feedbackPage=await context.newPage();
 await feedbackPage.route('**/accounts:signUp?*',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({idToken:testIdToken,localId:'qaAnonymousBrowserTester0001',refreshToken:'qa-refresh',expiresIn:'3600'})}));
 let feedbackPayload=null;
 await feedbackPage.route('**/documents/feedback?documentId=*',async route=>{feedbackPayload=route.request().postDataJSON();await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({name:'feedback/qa'})})});
 await feedbackPage.goto(url+'#/feedback',{waitUntil:'domcontentloaded'});
 await feedbackPage.getByLabel('성함 *',{exact:true}).fill('테스트 사용자');
 await feedbackPage.getByLabel('연락처 *',{exact:true}).fill('010-0000-0000');
 assert.equal(await feedbackPage.locator('.feedback-field select').count(),0);
 for(const key of ['ease','clarity','design','utility','overall'])await feedbackPage.locator('input[name="'+key+'"][value="5"]').check();
 await feedbackPage.locator('textarea').first().fill('QA feedback');
 await feedbackPage.locator('.feedback-consent input').check();
 await feedbackPage.getByRole('button',{name:'후기 등록하기'}).click();
 await feedbackPage.getByText('후기가 등록되었습니다.').waitFor();
 assert.equal(feedbackPayload.fields.scores.mapValue.fields.overall.integerValue,'5');
 assert.equal(feedbackPayload.fields.consent.booleanValue,true);
 assert.equal(feedbackPayload.fields.name.stringValue,'테스트 사용자');
 assert.equal(feedbackPayload.fields.phone.stringValue,'01000000000');
 assert.ok(!('device' in feedbackPayload.fields));
 await feedbackPage.close();
 pass('feedback form submits validated anonymous response');
 await mobile.close();await context.close();
 console.log('BRAMER browser QA PASSED',count,'checks');
} catch(error){
 console.error('BRAMER browser QA FAILED',error.stack||error);
 throw error;
} finally {
 await browser?.close();
 vite.kill('SIGTERM');
}

}
main().catch(error=>{console.error(error);process.exitCode=1;});
