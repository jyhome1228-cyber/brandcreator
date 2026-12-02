import { fitSize } from './textLayout';
import type {BrandProject} from '../types/guideline';
import {documentTokens as T} from './documentTokens';
import {editorialInk,secondaryInk,surfaceLine} from './colorContrast';

const esc=(value:string)=>String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
const fit=(value:string,width:number,max:number)=>fitSize(value,width,max,700);
export function documentHeader(project:BrandProject,title:string,subtitle:string,inkFallback='#242424'):string {
 const x=T.marginX,right=T.width-x;
 const ink=editorialInk(project.colors.primary,'#FFFFFF',inkFallback);
 return `<g data-bramer-chrome="header" font-family="Pretendard,Arial,sans-serif"><text x="${x}" y="137" fill="${ink}" font-size="${fit(title,890,84)}" font-weight="700">${esc(title)}</text><text x="1035" y="137" fill="#555555" font-size="${fit(subtitle,1830,35)}" font-weight="500">${esc(subtitle)}</text><path d="M${x} ${T.headerRuleY}H${right}" stroke="#D9D9D9" stroke-width="2"/></g>`;
}
export function documentFooter(project:BrandProject,section:string,background='#FFFFFF'):string {
 const x=T.marginX,right=T.width-x,ink=secondaryInk(background);
 const brand=project.englishName||project.name||'Brand';
 return `<g data-bramer-chrome="footer" font-family="Pretendard,Arial,sans-serif"><path d="M${x} ${T.footerRuleY}H${right}" stroke="${surfaceLine(background)}" stroke-width="2"/><text x="${x}" y="1970" fill="${ink}" font-size="${fit(brand,1060,28)}" font-weight="500">${esc(brand)}</text><text x="1485" y="1970" fill="${ink}" font-size="${fit(section,620,24)}" text-anchor="middle">${esc(section)}</text><text x="${right}" y="1970" fill="${ink}" font-size="24" text-anchor="end">BRAMER · BRAND GUIDELINES</text></g>`;
}
