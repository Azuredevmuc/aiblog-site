export function mediaPath(src,base='/') {
 if(typeof src!=='string')return src;
 const prefix=String(base||'/').replace(/^\/+|\/+$/g,'');
 const root=prefix?'/'+prefix:'';
 if(root&&src.startsWith(root+'/media/'))return src;
 return src.startsWith('/media/')?root+src:src;
}
// Astro 7's installed Satteri processor uses HAST visitors rather than deprecated rehypePlugins.
export function mediaBasePlugin(base='/') {
 return {name:'article-media-base',element:{filter:['img'],visit(node,ctx){const src=node.properties?.src,target=mediaPath(src,base);if(target!==src)ctx.setProperty(node,'src',target);}}};
}
export function absoluteMediaMarkdown(markdown,{site,base='/'}={}) {
 let fence=null;
 return String(markdown||'').split('\n').map(line=>{
  const marker=line.match(/^\s*(`{3,}|~{3,})/);
  if(marker){if(!fence)fence={character:marker[1][0],length:marker[1].length};else if(marker[1][0]===fence.character&&marker[1].length>=fence.length)fence=null;return line;}
  if(fence)return line;
  return line.replace(/^(!\[(?:\\.|[^\]\\])*\]\()(\/media\/[a-zA-Z0-9_/-]+\.(?:png|webp))(\))$/,(_match,start,src,end)=>start+new URL(mediaPath(src,base),site).href+end);
 }).join('\n');
}
