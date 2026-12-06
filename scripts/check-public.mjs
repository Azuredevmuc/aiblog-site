import { readdir, readFile, lstat } from 'node:fs/promises';
import { join } from 'node:path';
export async function checkPublic(root=process.cwd()) {
  const forbidden=['editorial','factory','logs','.env'];
  for(const name of forbidden) {
    try { await lstat(join(root,name)); throw new Error('Private Daten im öffentlichen Quellbereich: '+name); }
    catch(error) { if(error.code!=='ENOENT') throw error; }
  }
  async function walk(dir) {
    for(const entry of await readdir(dir,{withFileTypes:true})) {
      if(entry.isSymbolicLink()) throw new Error('Keine symbolischen Inhaltslinks.');
      const path=join(dir,entry.name);
      if(entry.isDirectory()) await walk(path);
      else if(entry.name.endsWith('.md')) {
        const body=await readFile(path,'utf8');
        const status=body.match(/^---\r?\n[\s\S]*?^status:\s*['"]?(published|draft)['"]?\s*$/m)?.[1];
        if(status!=='published') throw new Error('Nur freigegebene veröffentlichbare Artikel im öffentlichen Repository: '+entry.name);
      }
    }
  }
  await walk(join(root,'src/content/articles'));
}
await checkPublic();
console.log('Öffentlicher Quellbereich geprüft.');
