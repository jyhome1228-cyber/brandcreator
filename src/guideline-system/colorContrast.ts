export function safeHex(value:string,fallback='#111111'):string {
  const normalized=String(value||'').trim();
  return /^#[0-9a-f]{6}$/i.test(normalized)?normalized.toUpperCase():fallback;
}
export function hexRgb(value:string):[number,number,number] {
  const hex=safeHex(value).slice(1);
  return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)) as [number,number,number];
}
export function relativeLuminance(value:string):number {
  const [r,g,b]=hexRgb(value).map(c=>c/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
export function contrastRatio(a:string,b:string):number {
  const x=relativeLuminance(a),y=relativeLuminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
/** Choose the stronger neutral foreground. Pure black is a fallback only
 * where the preferred near-black ink and white cannot reach 4.5:1. */
export function inkOn(background:string):string {
  const dark='#111111',light='#FFFFFF';
  const d=contrastRatio(background,dark),l=contrastRatio(background,light);
  if(Math.max(d,l)<4.5)return '#000000';
  return d>=l?dark:light;
}
export function editorialInk(primary:string,background='#FFFFFF',fallback='#242424'):string {
  if(contrastRatio(primary,background)>=4.5)return safeHex(primary);
  return contrastRatio(fallback,background)>=4.5?safeHex(fallback):inkOn(background);
}
/** Logo contrast is an internal guideline recommendation, not a WCAG
 * conformance claim (brand marks are exempt from the text criterion). */
export function safeLogoColor(background:string,proposed:string):string {
  return contrastRatio(background,proposed)>=3?safeHex(proposed):inkOn(background);
}
export function secondaryInk(background:string):string {
  const ink=inkOn(background);
  const candidate=ink==='#FFFFFF'?'#DADADA':'#555555';
  return contrastRatio(background,candidate)>=4.5?candidate:ink;
}
export function surfaceLine(background:string):string {
  return inkOn(background)==='#FFFFFF'?'rgba(255,255,255,.28)':'rgba(0,0,0,.22)';
}
