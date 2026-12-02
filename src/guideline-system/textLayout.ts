export const documentFont='Pretendard, Arial, sans-serif';
export const escapeText=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
let ctx:CanvasRenderingContext2D|null=null;
export function textWidth(value:string,size:number,weight=400,font=documentFont):number{
  if(typeof document!=='undefined'){
    ctx ||= document.createElement('canvas').getContext('2d');
    if(ctx){ctx.font=weight+' '+size+'px '+font;return ctx.measureText(value).width*1.08;}
  }
  return [...value].reduce((s,c)=>s+(/[\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(c)?1.08:/[MW@%]/.test(c)?.96:/[A-Z0-9]/.test(c)?.72:/\s/.test(c)?.35:.60),0)*size*1.12;
}
export function fitSize(value:string,width:number,max:number,weight=400,font=documentFont):number{
  return Math.max(.1,Math.min(max,Math.floor(width/Math.max(.001,textWidth(value,1,weight,font))*10)/10));
}
export function wrapLines(value:string,width:number,size:number,weight=400,font=documentFont):string[]{
  const result:string[]=[];
  for(const paragraph of String(value||'').split(/\r?\n/)){
    let line='';
    for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
      const candidate=line?line+' '+word:word;
      if(textWidth(candidate,size,weight,font)<=width){line=candidate;continue;}
      if(line){result.push(line);line='';}
      for(const char of word){
        if(line&&textWidth(line+char,size,weight,font)>width){result.push(line);line='';}
        line+=char;
      }
    }
    if(line)result.push(line);
  }
  return result;
}
export function fitParagraph(value:string,width:number,height:number,maxSize:number,minSize=28,weight=400,font=documentFont){
  let size=maxSize,lines=wrapLines(value,width,size,weight,font);
  while(size>minSize&&lines.length*size*1.55>height){size=Math.max(minSize,size-1);lines=wrapLines(value,width,size,weight,font);}
  const capacity=Math.max(1,Math.floor(height/(size*1.55)));
  const overflow=lines.length>capacity;
  if(overflow){lines=lines.slice(0,capacity);let last=lines[capacity-1];while(last&&textWidth(last+'…',size,weight,font)>width)last=last.slice(0,-1);lines[capacity-1]=last+'…';}
  return {lines,size,leading:size*1.55,overflow};
}
export function fittedLabel(value:string,x:number,y:number,width:number,maxSize:number,fill:string,weight=400,font=documentFont):string{
  const v=String(value||'').trim();if(!v)return '';
  const size=fitSize(v,width,maxSize,weight,font);
  return `<text x="${x}" y="${y}" font-family="${escapeText(font)}" font-size="${size}" font-weight="${weight}" fill="${fill}">${escapeText(v)}</text>`;
}
