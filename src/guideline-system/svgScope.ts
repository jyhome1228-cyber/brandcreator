/** Namespace each artwork instance. Keep literal color values unchanged. */
export function scopeSvg(markup:string,prefix:string):string {
  const safe=prefix.replace(/[^a-zA-Z0-9_-]/g,'-');
  const ids=new Map<string,string>();
  const classes=new Map<string,string>();
  const idPattern=/\sid\s*=\s*(["'])(.*?)\1/g;
  const classPattern=/\sclass\s*=\s*(["'])(.*?)\1/g;
  for(const match of markup.matchAll(idPattern))if(!ids.has(match[2]))ids.set(match[2],safe+'-id-'+ids.size);
  for(const match of markup.matchAll(classPattern))for(const name of match[2].split(/\s+/).filter(Boolean))if(!classes.has(name))classes.set(name,safe+'-cls-'+classes.size);
  const urls=(value:string)=>value.replace(/url\(\s*(["']?)(?:#)([^)"'\s]+)\1\s*\)/g,(all,q,id)=>ids.has(id)?'url(#'+ids.get(id)+')':all);
  return urls(markup.replace(idPattern,(_all,q,id)=>' id='+q+ids.get(id)+q)
    .replace(classPattern,(_all,q,value)=>' class='+q+value.split(/\s+/).map((c:string)=>classes.get(c)||c).join(' ')+q)
    .replace(/\b((?:xlink:)?href)\s*=\s*(["'])#([^"']+)\2/g,(all,name,q,id)=>ids.has(id)?name+'='+q+'#'+ids.get(id)+q:all)
    .replace(/\b(aria-labelledby|aria-describedby)\s*=\s*(["'])(.*?)\2/g,(_all,name,q,value)=>name+'='+q+value.split(/\s+/).map((id:string)=>ids.get(id)||id).join(' ')+q)
    .replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi,(_all:string,attrs:string,css:string)=>'<style'+attrs+'>'+css.replace(/([^{}]+)\{/g,(_rule:string,selector:string)=>selector.replace(/([.#])([\w-]+)/g,(_m:string,sigil:string,name:string)=>sigil+((sigil==='#'?ids:classes).get(name)||name))+'{')+'</style>'));
}
