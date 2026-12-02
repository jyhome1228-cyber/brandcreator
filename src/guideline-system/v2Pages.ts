import { scopeSvg } from './svgScope';
import type { BrandProject, GuidelinePage, LogoAsset } from '../types/guideline';
import { generateGuidelinePages, constructionGridArtwork } from './generatePages';
import { visibleLogoBox, fitLogoFrame, clearSpaceLayout, type LogoFitMode } from './logoLayout';
import { safeHex as hex, contrastRatio, inkOn, editorialInk, secondaryInk } from './colorContrast';
import { documentHeader, documentFooter } from './documentChrome';

export const CORE_ITEMS = [
  ['Primary Logo','기본 로고와 사용 원칙'],
  ['Logo Grid System','로고 구조 및 비율'],
  ['Clear Space','로고 보호 공간'],
  ['Minimum Size','인쇄·디지털 최소 사용 크기'],
  ['Incorrect Usage','변형·회전·효과 등의 금지 사례'],
  ['Monochromatic','흑백·단색 로고'],
  ['Brand Colors','메인·서브·포인트 컬러'],
  ['Color Combinations','브랜드 컬러 조합'],
  ['Color Contrast','배경과 로고의 가독성 검토'],
  ['Title Typography','제목 서체와 계층'],
  ['Body Typography','본문 서체와 정보 위계'],
  ['Brand Overview','브랜드 소개와 핵심 가치'],
  ['Brand Message','슬로건과 핵심 메시지'],
  ['Business Card','명함 앞면·뒷면'],
  ['Logo Sticker','원형·사각 스티커'],
  ['Letterhead','A4 공식 문서'],
  ['Envelope','대봉투·소봉투'],
] as const;

export type ApplicationKey = 'businessCard' | 'logoSticker' | 'letterhead' | 'envelope';
export const APPLICATION_KEYS: ApplicationKey[] = ['businessCard','logoSticker','letterhead','envelope'];

const esc = (s:string) => String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
/** Fit a single label within its design box without changing the user's value. */
const fittedText = (value:string,x:number,y:number,maxWidth:number,fontSize:number,fill:string,weight=400):string => {
  const v=String(value||'').trim();
  if(!v) return '';
  const estimated=[...v].reduce((sum,ch)=>sum+(/[가-힣\u3040-\u30ff\u4e00-\u9fff]/u.test(ch)?1:/[A-Z0-9]/.test(ch)?.66:/\s/.test(ch)?.33:.53),0);
  const size=Math.max(10,Math.min(fontSize,Math.floor(maxWidth/Math.max(1,estimated*1.08))));
  return `<text x="${x}" y="${y}" font-family="Pretendard,Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(v)}</text>`;
};
const wrapCopy = (value:string,maxUnits:number,maxLines:number):string[] => {
  const content=String(value||'').trim().replace(/\s+/g,' ');
  if(!content)return [];
  const units=(str:string)=>[...str].reduce((sum,ch)=>sum+(/[가-힣\u3040-\u30ff\u4e00-\u9fff]/u.test(ch)?2:1),0);
  const result:string[]=[];
  let current='';
  const push=()=>{if(current.trim())result.push(current.trim());current='';};
  for(const word of content.split(' ')){
    const candidate=current?current+' '+word:word;
    if(units(candidate)<=maxUnits){current=candidate;continue;}
    if(current)push();
    if(units(word)<=maxUnits){current=word;continue;}
    // Break only when an individual token cannot fit within the text frame.
    let part='';
    for(const char of word){
      if(part&&units(part+char)>maxUnits){current=part;push();part='';}
      part+=char;
    }
    current=part;
  }
  push();
  return result.slice(0,maxLines);
};
const guide = (project:BrandProject,title:string,subtitle:string,content:string):string => `<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 2970 2100" font-family="Pretendard,Arial,sans-serif">${'<rect width="2970" height="2100" fill="#fff"/>'}${documentHeader(project,title,subtitle)}${content}${documentFooter(project,title)}</svg>`;
const logo = (project:BrandProject,x:number,y:number,w:number,h:number,mono?:string,mode:LogoFitMode='standard'):string => {
  const asset:LogoAsset|null=project.logo;
  if (!asset) return `<text x="${x+w/2}" y="${y+h/2}" text-anchor="middle" font-size="36" fill="#888">SVG 로고 업로드 필요</text>`;
  const v=visibleLogoBox(asset);
  const frame=fitLogoFrame(asset,{x,y,width:w,height:h},mode);
  const fitW=frame.width,fitH=frame.height,ox=frame.x,oy=frame.y;
  // Keep the original artwork on light pages unless every detected logo
  // color is too pale to read there. Do not turn a multicolor logo monochrome
  // merely because one secondary color is light.
  const effective = mono || (asset.colors.length > 0 && asset.colors.every(color => contrastRatio(color,'#FFFFFF') < 3) ? '#111111' : undefined);
  const channels=effective?[1,3,5].map(i=>(parseInt(hex(effective).slice(i,i+2),16)/255).toFixed(6)):[];
  const filterId=`bm-${Math.round(x)}-${Math.round(y)}-${effective?hex(effective).slice(1):'raw'}`;
  const filter=effective?`<filter id="${filterId}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 ${effective==='#FFFFFF'?1:effective==='#000000'||effective==='#111111'?0:channels[0]} 0 0 0 0 ${effective==='#FFFFFF'?1:effective==='#000000'||effective==='#111111'?0:channels[1]} 0 0 0 0 ${effective==='#FFFFFF'?1:effective==='#000000'||effective==='#111111'?0:channels[2]} 0 0 0 1 0"/></filter>`:'';
  return `<svg x="${ox}" y="${oy}" width="${fitW}" height="${fitH}" viewBox="${v.x} ${v.y} ${v.width} ${v.height}" preserveAspectRatio="xMidYMid meet"><defs>${filter}</defs><g${effective?` filter="url(#${filterId})"`:''}>${scopeSvg(asset.inner,filterId+'-art')}</g></svg>`;
};
const lines = (items:Array<[string,string]>, x:number, y:number, gap=125):string => items.filter(([,value])=>value?.trim()).map(([key,value],i)=>`${fittedText(key,x,y+i*gap,900,24,'#777')}${fittedText(value,x,y+42+i*gap,1250,35,'#171717')}`).join('');
const note = (text:string,y=1700):string=>fittedText(text,110,y,2720,29,'#777');
const missing = (text:string)=>`<text x="110" y="1770" fill="#B45A2A" font-size="28" font-family="Arial,sans-serif">추가 입력 필요: ${esc(text)}</text>`;
const appPage=(id:string,name:string,subtitle:string,project:BrandProject,markup:string):GuidelinePage=>({id,section:'application',title:name,subtitle,svg:guide(project,name,subtitle,markup)});

const contactInfo=(project:BrandProject)=>project.contact||{personName:'',position:'',phone:'',email:'',website:'',company:'',address:''};
export function getApplicationOptions(project:BrandProject) {
  const o=project.applicationOptions;
  const orientation=o?.cardOrientation==='vertical'?'vertical':'horizontal';
  const color=['primary','secondary','accent','white','black'].includes(o?.cardColor||'')?o!.cardColor!:'primary';
  const position=o?.cardLogoPosition==='top-left'?'top-left':'center';
  return {orientation,color,position,width:orientation==='vertical'?500:900,height:orientation==='vertical'?900:500};
}
const cardArtwork=(project:BrandProject,back=false):string=>{
  const c=contactInfo(project),o=getApplicationOptions(project),w=o.width,h=o.height;
  const vertical=o.orientation==='vertical',margin=75;
  const bg=o.color==='white'?'#FFFFFF':o.color==='black'?'#111111':hex(project.colors[o.color]);
  const fg=inkOn(bg);
  if(!back){
    const mark=o.position==='top-left'
      ?logo(project,margin,margin,vertical?240:350,vertical?130:140,fg)
      :logo(project,margin,h*.30,w-margin*2,h*.40,fg);
    return `<rect width="${w}" height="${h}" fill="${bg}"/>${mark}`;
  }
  const mark=vertical?logo(project,75,75,170,70):logo(project,690,75,135,65);
  const textWidth=vertical?w-margin*2:595;
  const y=vertical?260:120;
  const fields=[c.phone,c.email,c.website,c.address].filter(v=>v?.trim());
  const info=fields.map((value,i)=>fittedText(value,margin,y+(vertical?205:133)+i*(vertical?47:37),w-margin*2,vertical?25:25,'#333333')).join('');
  return `<rect width="${w}" height="${h}" fill="#FFFFFF"/>
    ${mark}
    ${fittedText(c.personName||'이름 입력 필요',margin,y,textWidth,vertical?45:52,'#151515',700)}
    ${fittedText(c.position||'',margin,y+43,textWidth,26,'#555555')}
    ${fittedText(c.company||project.englishName||project.name,margin,y+(vertical?130:85),w-margin*2,vertical?27:29,'#222222',650)}
    ${info}
    <path d="M${margin} ${h-75}H${w-margin}" stroke="#DCDCDC" stroke-width="2"/>`;
};
export function generateBusinessCardSvg(project:BrandProject,reverse=false):string {
  const o=getApplicationOptions(project);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width/10}mm" height="${o.height/10}mm" viewBox="0 0 ${o.width} ${o.height}">${cardArtwork(project,reverse)}</svg>`;
}

export function generateStickerSvg(project:BrandProject,shape:'circle'|'square'):string {
  const primary=hex(project.colors.primary),fg=inkOn(primary);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="50mm" height="50mm" viewBox="0 0 500 500">${shape==='circle'?`<circle cx="250" cy="250" r="246" fill="${primary}"/>`:`<rect x="0" y="0" width="500" height="500" fill="${primary}"/>`}${logo(project,85,165,330,170,fg)}</svg>`;
}

export function generateLetterheadSvg(project:BrandProject):string {
 const c=contactInfo(project),p=hex(project.colors.primary);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 2100 2970">
 <rect width="2100" height="2970" fill="#FFFFFF"/>
 ${logo(project,165,175,550,175)}
 <path d="M165 430H1935" stroke="${p}" stroke-width="5"/>
 ${fittedText(project.name||project.englishName,165,620,1770,57,'#191919',650)}
 <path d="M165 2560H1935" stroke="#D7D7D7" stroke-width="3"/>
 ${fittedText(c.company||project.name,165,2640,850,32,'#242424',650)}
 ${fittedText(c.address||'',165,2695,1750,26,'#555555')}
 ${fittedText([c.phone,c.email,c.website].filter(Boolean).join(' · '),165,2750,1760,25,'#555555')}

 </svg>`;
}
export function generateEnvelopeSvg(project:BrandProject,size:'small'|'large'):string {
 const small=size==='small',w=small?2200:3300,h=small?1050:2450;
 const c=contactInfo(project),p=hex(project.colors.primary);
 const flap=small?160:235,origin=flap+(small?110:150),top=small?150:205;
 const markW=small?545:745,markH=small?150:215;
 const textWidth=small?Math.min(1250,w-origin-150):Math.min(1700,w-origin-150),base=small?top+220:top+320;
 const postalBox=small?52:72,boxGap=small?10:14;
 const postalX=w-5*(postalBox+boxGap)-120,postalY=h-(small?170:280);
 const boxes=Array.from({length:5},(_,i)=>`<rect x="${postalX+i*(postalBox+boxGap)}" y="${postalY}" width="${postalBox}" height="${postalBox}" rx="1" fill="none" stroke="#8B8B8B" stroke-width="2"/>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w/10}mm" height="${h/10}mm" viewBox="0 0 ${w} ${h}">
 <rect width="${w}" height="${h}" fill="#FFFFFF"/>
 <rect width="${flap}" height="${h}" fill="${p}"/>
 <path d="M${flap} 0V${h}" stroke="#C8C8C8" stroke-width="3"/>
 ${logo(project,origin,top,markW,markH)}
 ${fittedText(c.company||project.englishName||project.name,origin,base,textWidth,small?31:40,'#171717',650)}
 ${fittedText(c.address||'',origin,base+(small?58:76),textWidth,small?28:36,'#333333')}
 ${fittedText(c.phone||'',origin,base+(small?116:152),textWidth,small?27:34,'#333333')}
 ${fittedText(c.email||'',origin,base+(small?158:207),textWidth,small?26:32,'#333333')}
 ${fittedText(c.website||'',origin,base+(small?200:262),textWidth,small?25:30,'#555555')}
 ${boxes}
 </svg>`;
}
const embedApplication=(svg:string,x:number,y:number,width:number,height:number):string=>{
 const inner=svg.slice(svg.indexOf('>')+1,svg.lastIndexOf('</svg>'));
 const viewBox=(svg.match(/viewBox="([^"]+)"/)||[])[1]||'0 0 900 500';
 return `<svg xmlns="http://www.w3.org/2000/svg" x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet">${scopeSvg(inner,'application-'+Math.round(x)+'-'+Math.round(y))}</svg>`;
};
const dimensionH=(x:number,y:number,w:number,labelText:string):string=>`<path d="M${x} ${y-11}v22M${x+w} ${y-11}v22M${x} ${y}H${x+w}" stroke="#909090" stroke-width="2" fill="none"/><text x="${x+w/2}" y="${y+40}" font-family="Arial,sans-serif" font-size="26" fill="#444" text-anchor="middle">${labelText}</text>`;
const dimensionV=(x:number,y:number,h:number,labelText:string):string=>`<path d="M${x-11} ${y}h22M${x-11} ${y+h}h22M${x} ${y}V${y+h}" stroke="#909090" stroke-width="2" fill="none"/><text x="${x+18}" y="${y+h/2}" font-family="Arial,sans-serif" font-size="24" fill="#444">${labelText}</text>`;


export function generateApplicationPages(project:BrandProject):GuidelinePage[] {
 const c=contactInfo(project),p=hex(project.colors.primary),fg=inkOn(p);
 const card=getApplicationOptions(project);
 const front=generateBusinessCardSvg(project),back=generateBusinessCardSvg(project,true);
 const stationery=generateLetterheadSvg(project);
 const smallEnvelope=generateEnvelopeSvg(project,'small'),largeEnvelope=generateEnvelopeSvg(project,'large');
 return [
 appPage('v2-14-business-card','Business Card',`${card.width/10} × ${card.height/10} mm · front and back`,project,
  `${[front,back].map((asset,i)=>{
    const scale=Math.min(1150/card.width,1080/card.height),w=card.width*scale,h=card.height*scale;
    const x=(i===0?795:2175)-w/2,y=365+(1080-h)/2;
    return `${embedApplication(asset,x,y,w,h)}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#D0D0D0" stroke-width="2.5"/>
    ${dimensionH(x,y+h+42,w,card.width/10+' mm')}
    ${dimensionV(x+w+32,y,h,card.height/10+' mm')}
    ${fittedText(i===0?'FRONT · BRAND MARK':'BACK · CONTACT DETAILS',i===0?235:1615,1610,1120,36,'#444444',600)}`;
   }).join('')}
   ${note(`인쇄 규격 ${card.width/10} × ${card.height/10} mm · 안전 여백 7.5 mm · 도련 및 서체 별도 검수`,1760)}`),
 appPage('v2-15-logo-sticker','Logo Sticker','원형 / 사각형 · 50 mm',project,
   `${embedApplication(generateStickerSvg(project,'circle'),430,540,800,800)}
   ${embedApplication(generateStickerSvg(project,'square'),1610,540,800,800)}
   <circle cx="830" cy="940" r="394" fill="none" stroke="#CCCCCC" stroke-width="2"/>
   <rect x="1610" y="540" width="800" height="800" fill="none" stroke="#CCCCCC" stroke-width="2"/>
   <text x="630" y="1450" fill="#555" font-size="30">ROUND · 50mm</text><text x="1790" y="1450" fill="#555" font-size="30">SQUARE · 50mm</text>${note('스티커 SVG는 완성 크기 예시입니다. 인쇄 전 도무송선 및 도련을 별도로 확인하세요.')}`),
 appPage('v2-16-letterhead','Letterhead','A4 210 × 297 mm',project,
  `${fittedText('A4 LETTERHEAD',220,430,680,54,'#171717',700)}
   ${fittedText('Portrait stationery',220,495,700,30,'#777777')}
   ${fittedText('Document body',220,665,700,30,'#666666')}
   ${fittedText('Reserved writing area',220,725,700,26,'#888888')}
   ${embedApplication(stationery,1070,320,850,1202)}
   <rect x="1070" y="320" width="850" height="1202" fill="none" stroke="#CACACA" stroke-width="3"/>
   ${dimensionH(1070,1585,850,'210 mm')}
   ${dimensionV(1970,320,1202,'297 mm')}
   ${note('A4 문서 규격 · 헤더/푸터는 안전 여백 내 배치, 본문 작성 영역 확보',1760)}`),
 appPage('v2-17-envelope','Envelope','Small 220 × 105 mm / Large 330 × 245 mm',project,
  `${fittedText('SMALL ENVELOPE',190,385,1110,43,'#333333',600)}
   ${embedApplication(smallEnvelope,185,460,1220,582)}
   <rect x="185" y="460" width="1220" height="582" fill="none" stroke="#D3D3D3" stroke-width="2"/>
   ${dimensionH(185,1100,1220,'220 mm')}
   ${dimensionV(1450,460,582,'105 mm')}
   ${fittedText('LARGE ENVELOPE',1550,385,1160,43,'#333333',600)}
   ${embedApplication(largeEnvelope,1535,465,1185,880)}
   <rect x="1535" y="465" width="1185" height="880" fill="none" stroke="#D3D3D3" stroke-width="2"/>
   ${dimensionH(1535,1400,1185,'330 mm')}
   ${dimensionV(2755,465,880,'245 mm')}
   ${note('제시 규격은 완성품 외형 기준입니다. 재단·접착 플랩 전개도는 인쇄소 기준에 맞춰 별도 검수하세요.',1740)}`)
 ];
}

function reviewPage(project:BrandProject,title:string,description:string,body:string,section:GuidelinePage['section'],id:string):GuidelinePage {
 return {id,title,subtitle:description,section,svg:guide(project,title,description,body)};
}
/**
 * V2-only examples. The legacy 26-page generator contains sections whose
 * original IDs no longer match the 17-item program. Never relabel unrelated
 * artwork: construct the intended page with a matching visual example.
 */

function gridDetailPage(project:BrandProject):GuidelinePage {
 const bounds=project.logo?.analysis?.geometry?.visualBounds;
 const ratio=bounds&&bounds.height>0?bounds.width/bounds.height:project.logo?.aspectRatio||1;
 const body=`${fittedText('VISUAL PROPORTION '+ratio.toFixed(2)+' : 1',160,495,820,47,'#242424',700)}
   ${fittedText('1X = visible logo height',160,585,800,33,'#555555')}
   ${fittedText('Measured from actual SVG bounds',160,655,810,27,'#777777')}
   ${constructionGridArtwork(project,1070,375,1750,1230,'proportion')}
   ${note('표시 비율은 SVG 시각 경계의 실측값입니다. 로고는 원본 비율로 재현하고, 세부 광학 정렬은 별도 검토합니다.',1770)}`;
 return reviewPage(project,'Logo Grid Detail','시각 영역 비율',body,'logo','06-grid-system-2');
}
function clearSpaceDetailPage(project:BrandProject):GuidelinePage {
  const rule=Math.max(0.1,Math.min(2,project.rules.clearSpace||0.25));
  const card=(x:number,y:number,blocked:boolean)=>{
    const w=1120,h=655;
    const layout=clearSpaceLayout(project.logo,{x:x+130,y:y+75,width:w-260,height:450},rule);
    const v=layout.visual,p=layout.viewport,b=layout.protected;
    const intrusion=Math.min(60,layout.space*.7);
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FAFAFA" stroke="#E3E3E3" stroke-width="3"/>
      <rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" fill="none" stroke="#93B7C8" stroke-dasharray="13 9" stroke-width="3"/>
      ${logo(project,p.x,p.y,p.width,p.height,undefined,'exact')}
      ${blocked?`<rect x="${b.x+b.width-intrusion}" y="${v.y+v.height*.25}" width="105" height="${Math.min(145,Math.max(24,v.height*.5))}" fill="#B95151" opacity=".8"/>`:''}
      ${fittedText(blocked?'NOT ALLOWED · 침범':'ALLOWED · 여백 확보',x+45,y+h-65,1030,35,blocked?'#B95151':'#252525',600)}`;
  };
  return reviewPage(project,'Clear Space Detail','보호 공간 사용 예시',
    card(235,500,false)+card(1590,500,true)+
    `${fittedText('X = displayed logo height · clear space = '+rule.toFixed(2)+'X',235,1400,2100,45,'#222222',600)}
      ${note('보호 공간은 사용자 설정값입니다. 실제 승인된 브랜드 기준과 대조하세요.',1700)}`,
    'logo','08-clear-space-2');
}
function monochromePage(project:BrandProject):GuidelinePage {
  const panel=(x:number,bg:string,fg:string,title:string)=>
    `<rect x="${x}" y="490" width="1240" height="850" fill="${bg}" stroke="#DFDFDF" stroke-width="2"/>
      ${logo(project,x+170,760,900,300,fg)}
      ${fittedText(title,x+45,1250,1080,38,fg,600)}`;
  return reviewPage(project,'Monochromatic','흑백 로고 적용',
    panel(180,'#F7F7F7','#111111','BLACK ON LIGHT')+
    panel(1560,'#151515','#FFFFFF','WHITE ON DARK')+
    `${note('흑백 버전은 원본 구조를 유지한 단색 미리보기입니다. 최종 승인 및 획 가독성을 확인하세요.',1690)}`,
    'logo','11-monochromatic');
}
function sectionIntroV2(project:BrandProject,title:string,index:string,items:string[],id:string,section:GuidelinePage['section']):GuidelinePage{
  const bg=hex(project.colors.primary),foreground=inkOn(bg),muted=secondaryInk(bg);
  const list=items.map((item,i)=>`${fittedText(String(i+1).padStart(2,'0'),2020,470+i*115,80,32,muted)}
    ${fittedText(item,2140,470+i*115,680,44,foreground)}`).join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 2970 2100">
    <rect width="2970" height="2100" fill="${bg}"/>
    ${fittedText('BRAND IDENTITY SYSTEM · '+index,120,170,1550,30,muted,600)}
    ${fittedText(title.toUpperCase(),120,1680,1830,190,foreground,700)}
    <path d="M2000 300H2820" stroke="${foreground}" stroke-opacity=".3" stroke-width="3"/>
    ${list}
    ${documentFooter(project,title,bg)}
  </svg>`;
  return {id,title:title+' System',subtitle:'챕터 구분',section,svg};
}

export function generateV2Pages(project:BrandProject):GuidelinePage[] {
  const old=generateGuidelinePages(project);
  const byId=(id:string)=>old.find(page=>page.id===id);
  const withTitle=(id:string,title:string,subtitle:string,section:GuidelinePage['section']):GuidelinePage[]=>{
    const original=byId(id);
    return original?[{...original,title,subtitle,section}]:[];
  };
  const important=project.slogan?.trim()||'슬로건을 입력해 주세요.';
  const message=reviewPage(project,'Brand Message','브랜드 슬로건과 메시지',
    `<text x="130" y="480" font-size="31" fill="#777" font-family="Pretendard,Arial,sans-serif">BRAND SLOGAN</text>
      ${wrapCopy(important,53,3).map((line,i)=>fittedText(line,130,670+i*116,2610,78,editorialInk(project.colors.primary),650)).join('')}
      <path d="M130 1160H2830" stroke="#DFDFDF" stroke-width="3"/>
      <text x="130" y="1280" font-size="29" fill="#666" font-family="Pretendard,Arial,sans-serif">브랜드가 공식적으로 사용하는 문구를 입력하고 검토하세요.</text>
      ${project.slogan?.trim()?'':missing('슬로건')}`, 'verbal','v2-13-brand-message');
  // A consistent specimen grid with explicit status, independent of color.
  // Each transformed mark is centered in its own clipped specimen area.
  const misuseCases=[
    {title:'KEEP ORIGINAL',ko:'원본 형태 유지',kind:'original'},
    {title:'DO NOT ROTATE',ko:'임의 회전 금지',kind:'rotate'},
    {title:'DO NOT DISTORT',ko:'비율 왜곡 금지',kind:'distort'},
    {title:'DO NOT RECOLOR',ko:'비지정 컬러 금지',kind:'recolor'},
    {title:'DO NOT ADD EFFECTS',ko:'임의 그림자 효과 금지',kind:'effect'},
    {title:'AVOID LOW CONTRAST',ko:'낮은 대비 금지',kind:'contrast'},
  ];
  const forbiddenColor=['#D946EF','#00A37A','#F97316','#2563EB'].find(c=>![project.colors.primary,project.colors.secondary,project.colors.accent,...(project.logo?.colors||[])].some(v=>hex(v)===c))||'#C00066';
  const misuseMarkup=misuseCases.map((item,i)=>{
    const x=150+(i%3)*925,y=360+Math.floor(i/3)*705,w=820,h=620,cx=x+w/2,cy=y+240;
    const normal=item.kind==='original',bg=item.kind==='contrast'?'#EEEEEE':'#FAFAFA';
    const clip='misuse-clip-'+i;
    const mark=logo(project,cx-245,cy-105,490,210,item.kind==='contrast'?'#FFFFFF':item.kind==='recolor'?forbiddenColor:undefined);
    const artwork=item.kind==='rotate'?`<g transform="rotate(10 ${cx} ${cy})">${mark}</g>`:
      item.kind==='distort'?`<g transform="translate(${cx} ${cy}) scale(1.24 .80) translate(${-cx} ${-cy})">${mark}</g>`:
      item.kind==='effect'?`<g filter="url(#misuse-shadow)">${mark}</g>`:mark;
    const statusInk=normal?'#222222':'#A13939';
    const statusMark=normal?`<path d="M${x+42} ${y+45}l10 10 20 -22" fill="none" stroke="${statusInk}" stroke-width="5"/>`:
      `<path d="M${x+43} ${y+35}l22 22m0 -22l-22 22" fill="none" stroke="${statusInk}" stroke-width="5"/>`;
    return `<defs><clipPath id="${clip}"><rect x="${x+25}" y="${y+95}" width="${w-50}" height="305"/></clipPath></defs>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFFFFF" stroke="#D9D9D9" stroke-width="2"/>
      <rect x="${x+25}" y="${y+95}" width="${w-50}" height="305" fill="${bg}"/>
      ${statusMark}${fittedText(normal?'ALLOWED':'NOT ALLOWED',x+88,y+57,690,26,statusInk,650)}
      <g clip-path="url(#${clip})">${artwork}</g>
      <path d="M${x+30} ${y+430}H${x+w-30}" stroke="#DDDDDD" stroke-width="2"/>
      ${fittedText(item.title,x+32,y+491,w-64,33,'#222222',650)}
      ${fittedText(item.ko,x+32,y+550,w-64,28,'#555555')}
      `;
  }).join('');
  const incorrect=reviewPage(project,'Incorrect Usage','로고 사용 금지 사례',
    `<defs><filter id="misuse-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="14" dy="16" stdDeviation="12" flood-color="#111111" flood-opacity=".45"/></filter></defs>
      ${misuseMarkup}${note('금지 사례는 설명을 위한 의도적인 변형입니다. 원본 로고와 승인된 컬러·사용 규정을 준수하세요.',1780)}`,
    'logo','v2-05-incorrect-usage');
  const contrastPage=reviewPage(project,'Color Contrast','배경 대비 확인',
    [project.colors.primary,project.colors.secondary,project.colors.accent,'#FFFFFF','#111111'].map((bg,i)=>{
      const safe=hex(bg),fg=inkOn(safe),x=140+(i%3)*925,y=440+Math.floor(i/3)*570;
      const ratio=contrastRatio(safe,fg);
      return `<rect x="${x}" y="${y}" width="825" height="470" fill="${safe}" stroke="#DDD" stroke-width="2"/>
        ${logo(project,x+130,y+95,565,245,fg)}
        ${fittedText(safe,x+25,y+390,250,27,fg,650)}
        ${fittedText('MONO ' + fg + ' · ' + ratio.toFixed(1) + ':1',x+280,y+390,520,25,fg)}`;
    }).join('')+`${note('비율은 단색 로고와 배경의 계산값입니다. 실제 컬러 원본 로고의 적합성은 별도 검수하세요.',1765)}`,'color','v2-09-color-contrast');
  const main:GuidelinePage[]=[
    ...withTitle('01-cover','Cover','표지','intro'),
    ...withTitle('02-index','Index','목차 · 17개 제작 항목','intro'),
    ...withTitle('03-brand-asset-notice','Brand Asset Notice','사용 전 확인 사항','intro'),
    sectionIntroV2(project,'Logo','01',['Primary Logo','Logo Grid System','Clear Space','Minimum Size','Incorrect Usage','Monochromatic'],'03-logo-section','logo'),
    ...withTitle('04-signature-logo','Primary Logo','기본 로고','logo'),
    ...withTitle('05-grid-system-1','Logo Grid System','로고 구조 그리드','logo'),
    gridDetailPage(project),
    ...withTitle('07-clear-space-1','Clear Space','로고 보호 공간','logo'),
    clearSpaceDetailPage(project),
    ...withTitle('09-minimum-size','Minimum Size','최소 사용 크기','logo'),
    incorrect,
    monochromePage(project),
    sectionIntroV2(project,'Color','02',['Brand Colors','Color Combinations','Color Contrast'],'10-color-section','color'),
    ...withTitle('11-monochromatic','Brand Colors','브랜드 지정 색상 · HEX/RGB/CMYK','color').map(page=>({...page,id:'v2-07-brand-colors'})),
    ...withTitle('13-color-combination','Color Combinations','컬러 조합','color'),
    contrastPage,
    sectionIntroV2(project,'Typography','03',['Title Typography','Body Typography'],'15-typography-section','typography'),
    ...withTitle('16-title-typeface','Title Typography','제목 서체','typography'),
    ...withTitle('17-body-typeface','Body Typography','본문 서체','typography'),
    reviewPage(project,'Brand Overview','브랜드 소개',
      `<text x="130" y="455" fill="#777" font-size="31" font-family="Pretendard,Arial,sans-serif">BRAND PROFILE</text>
      ${fittedText(project.name||project.englishName,130,610,2600,88,editorialInk(project.colors.primary),700)}
      ${fittedText(project.englishName||'',130,705,2600,33,'#777777')}
      <path d="M130 810H2830" stroke="#E2E2E2" stroke-width="3"/>
      ${wrapCopy(project.description?.trim()||'브랜드 설명을 입력해 주세요.',66,7).map((line,i)=>fittedText(line,130,930+i*94,2600,39,'#242424')).join('')}
      ${project.description?.trim()?'':missing('브랜드 소개')}`, 'intro','v2-12-brand-overview'),
    message,
    ...generateApplicationPages(project),
    ...withTitle('18-back-cover','Back Cover','뒷표지','end')
  ];
  // Replace the older static index with a live 17-item table of contents.
  const index=main.findIndex(page=>page.id==='02-index');
  if(index>=0){
    const body=CORE_ITEMS.map(([label,description],i)=>{
      const col=i<9?0:1,row=i<9?i:i-9,x=150+col*1370,y=340+row*145;
      return `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="35" fill="#888">${String(i+1).padStart(2,'0')}</text><text x="${x+115}" y="${y}" font-family="Arial,sans-serif" font-size="41" fill="#171717" font-weight="600">${esc(label)}</text><text x="${x+115}" y="${y+47}" font-family="Arial,sans-serif" font-size="24" fill="#777">${esc(description)}</text>`;
    }).join('');
    main[index]={...main[index],svg:guide(project,'CONTENTS','17 guideline items',body)};
  }
  return main;
}
