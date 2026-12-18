import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, cp, symlink, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scratchRoot = path.join(root, '.tmp-site-check');
async function filesUnder(directory) {
 const result=[];
 for(const entry of (await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  const current=path.join(directory,entry.name);
  if(entry.isDirectory()) result.push(...await filesUnder(current)); else result.push(current);
 }
 return result;
}
async function digest(directory){
 const hash=createHash('sha256');
 for(const file of await filesUnder(directory)){hash.update(path.relative(directory,file).split(path.sep).join('/'));hash.update(await readFile(file));}
 return hash.digest('hex');
}
test('published output is useful as a source, draft-free and reproducible',{timeout:120_000},async()=>{
 await mkdir(scratchRoot,{recursive:true});
 const sandbox=await mkdtemp(path.join(scratchRoot,'build-'));
 try{
  for(const item of ['src','public','astro.config.mjs','site.config.json','tsconfig.json','package.json']) await cp(path.join(root,item),path.join(sandbox,item),{recursive:true});
  await symlink(path.join(root,'node_modules'),path.join(sandbox,'node_modules'),process.platform==='win32'?'junction':'dir');
  await mkdir(path.join(sandbox,'public/media'),{recursive:true});
  const podcastSnapshot=(await import('../src/lib/podcast-feed.mjs')).mergeSnapshot(null,(await import('../src/lib/podcast-feed.mjs')).parseFeed(await readFile(path.join(root,'tests/fixtures/podcast-feed.xml'),'utf8')),'2026-12-17T00:00:00.000Z');
  await writeFile(path.join(sandbox,'src/data/podcast.json'),JSON.stringify(podcastSnapshot));
  const yt=await import('../src/lib/youtube-feed.mjs');
  const videoSnapshot=yt.mergeSnapshot(null,yt.parseFeed(await readFile(path.join(root,'tests/fixtures/youtube-feed.xml'),'utf8')),'2026-12-17T00:00:00.000Z');
  await writeFile(path.join(sandbox,'src/data/youtube.json'),JSON.stringify(videoSnapshot));
  const eventsFixture={updatedAt:'2026-12-17',events:[
   {slug:'zukunft-test',title:'Zukünftiges Testevent <script>alert(1)</script>',role:'speaker',start:'2099-05-04',location:{name:'Testhalle',city:'Bremen'},url:'https://example.org/zukunft',description:['Beschreibung <b>fett</b>'],organizer:{name:'Testverein',url:'https://example.org/verein'},sessions:[{title:'Testvortrag',kind:'Breakout',speakers:['Ralf Richter'],abstract:['Abstract-Absatz']}]},
   {slug:'vergangen-test',title:'Vergangenes Testevent',role:'organizer',series:'Testgruppe',start:'2020-03-04T17:30',end:'2020-03-04T20:30',language:'en',location:{name:'Testhaus',address:'Teststraße 1',city:'München',country:'DE'},url:'https://example.org/vergangen',registration:{url:'https://example.org/anmelden',required:true,free:true}}]};
  await writeFile(path.join(sandbox,'src/data/events.json'),JSON.stringify(eventsFixture));

  const fixtureImage=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
  await writeFile(path.join(sandbox,'public/media/site-verification-fixture.png'),fixtureImage);
  await writeFile(path.join(sandbox,'src/content/articles/site-verification-fixture.md'),`---
title: "Veröffentlichte Testperspektive"
description: "Eine isolierte Testquelle für Metadaten und Quellenzugang."
author: "Ralf Richter"
publishedAt: "2026-12-01T10:00:00+01:00"
updatedAt: "2026-12-02T10:00:00+01:00"
topics: ["Azure", "DevOps"]
audience: "Architekturverantwortliche"
takeaway: "Eine überprüfbare Entscheidung aus der Quelle ableiten."
status: published
---

## Konkreter Schritt

Sichtbarer Artikelvolltext als Testquelle.

![Eine synthetische Grafik](/media/site-verification-fixture.png)

*Eine lesbare synthetische Bildunterschrift.*

## Quellen

[Primärquelle](https://learn.microsoft.com/azure/)
`,'utf8');
  await writeFile(path.join(sandbox,'src/content/articles/site-private-fixture.md'),`---
title: "PRIVATE_DRAFT_DO_NOT_PUBLISH"
description: "PRIVATE_DRAFT_DO_NOT_PUBLISH"
author: "Ralf Richter"
publishedAt: "2026-12-01T10:00:00+01:00"
topics: ["Strategie"]
audience: "Test"
takeaway: "PRIVATE_DRAFT_DO_NOT_PUBLISH"
status: draft
---

PRIVATE_DRAFT_DO_NOT_PUBLISH
`,'utf8');
  const pkg=JSON.parse(await readFile(path.join(root,'node_modules/astro/package.json'),'utf8'));
  const cli=path.resolve(root,'node_modules/astro',typeof pkg.bin==='string'?pkg.bin:pkg.bin.astro);
  const build=(base='/aiblog')=>{
   const result=spawnSync(process.execPath,[cli,'build'],{cwd:sandbox,encoding:'utf8',timeout:60_000,env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1',PREVIEW_DRAFTS:'true',PUBLIC_SITE_URL:'https://example.test',PUBLIC_BASE_PATH:base}});
   assert.equal(result.status,0,`Build failed: ${result.stdout}\n${result.stderr}`);
   assert.doesNotMatch(result.stdout+'\n'+result.stderr,/\[(?:WARN|warn)\]|DeprecationWarning/,'Build warnings must be investigated');
  };
  build();
  const dist=path.join(sandbox,'dist');
  const page=await readFile(path.join(dist,'artikel/site-verification-fixture/index.html'),'utf8');
  assert.match(page,/Sichtbarer Artikelvolltext als Testquelle/);
  assert.match(page,/src="\/aiblog\/media\/site-verification-fixture\.png"/);
  assert.match(page,/alt="Eine synthetische Grafik"/);
  assert.match(page,/Eine lesbare synthetische Bildunterschrift/);
  assert.deepEqual(await readFile(path.join(dist,'media/site-verification-fixture.png')),fixtureImage);
  assert.match(page,/id="konkreter-schritt"/);
  assert.match(page,/<html lang="de"/);
  assert.match(page,/<article class="prose"[^>]*lang="de"/);
  assert.match(page,/<header class="article-header"[^>]*lang="de"/);
  assert.match(page,/rel="canonical" href="https:\/\/example\.test\/aiblog\/artikel\/site-verification-fixture\/"/);
  assert.match(page,/href="https:\/\/learn\.microsoft\.com\/azure\/"/);
  const schema=JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema.author.name,'Ralf Richter');
  assert.equal(schema.datePublished,'2026-12-01T09:00:00.000Z');
  assert.equal(schema.dateModified,'2026-12-02T09:00:00.000Z');
  assert.equal(schema.mainEntityOfPage,'https://example.test/aiblog/artikel/site-verification-fixture/');
  assert.equal(schema.abstract,'Eine überprüfbare Entscheidung aus der Quelle ableiten.');
  const markdown=await readFile(path.join(dist,'artikel/site-verification-fixture.md'),'utf8');
  assert.match(markdown,/Sichtbarer Artikelvolltext als Testquelle/);
  assert.match(markdown,/Autor: Ralf Richter/);
  assert.match(markdown,/!\[Eine synthetische Grafik\]\(https:\/\/example\.test\/aiblog\/media\/site-verification-fixture\.png\)/);
  assert.match(markdown,/https:\/\/example\.test\/aiblog\/artikel\/site-verification-fixture\//);
  const podcastPage=await readFile(path.join(dist,'podcast/vibe-coding-im-realitatscheck-was-kosten-ai-agents-wirklich/index.html'),'utf8');
  assert.match(podcastPage,/data-src="https:\/\/www\.buzzsprout\.com\/2327274\/episodes\/12345-vibe-coding\.mp3"/);
  assert.doesNotMatch(podcastPage,/<audio|<script[^>]*>[^<]*alert\(1\)|<iframe/i,'Kein Audio-Element und kein Fremdcode vor der Aktivierung');
  assert.match(podcastPage,/"@type":"PodcastEpisode"/);
  assert.match(await readFile(path.join(dist,'podcast/index.html'),'utf8'),/Vibe Coding im Realitätscheck/);
  assert.match(await readFile(path.join(dist,'sitemap.xml'),'utf8'),/podcast\/vibe-coding/);
  const videoPage=await readFile(path.join(dist,'videos/azure-container-apps-in-der-praxis-kosten/index.html'),'utf8');
  assert.match(videoPage,/class="video-facade" href="https:\/\/www\.youtube\.com\/watch\?v=abcdefghijk"/);
  assert.doesNotMatch(videoPage,/<iframe|youtube-nocookie\.com\/embed\/abcdefghijk\?/,'Kein YouTube-Frame vor dem Klick');
  assert.match(videoPage,/"@type":"VideoObject"/);
  assert.doesNotMatch(videoPage,/<script>alert\(1\)/);
  assert.match(await readFile(path.join(dist,'videos/index.html'),'utf8'),/Global Azure Recap/);
  assert.match(await readFile(path.join(dist,'sitemap.xml'),'utf8'),/videos\/global-azure-recap/);
  for(const [html,image] of [['index.html','share/default.png'],['artikel/site-verification-fixture/index.html','share/artikel/site-verification-fixture.png'],['podcast/vibe-coding-im-realitatscheck/index.html',null],['termine/vergangen-test/index.html','share/termine/vergangen-test.png']]){
   const doc=await readFile(path.join(dist,html),'utf8').catch(()=>null);
   if(doc===null||image===null) continue;
   assert.ok(doc.includes(`<meta property="og:image" content="https://example.test/aiblog/${image}">`),`og:image in ${html}`);
   assert.ok(doc.includes(`<meta name="twitter:image" content="https://example.test/aiblog/${image}">`),`twitter:image in ${html}`);
   assert.match(doc,/<meta name="twitter:card" content="summary_large_image">/);
   assert.match(doc,/<meta property="og:image:width" content="1200">/);
   const file=path.join(dist,image);
   const info=await sharp(file).metadata();
   assert.equal([info.width,info.height,info.format].join('x'),'1200x630xpng',`Teilbild ${image}`);
   assert.ok((await readFile(file)).length<1_000_000,'Teilbild unter 1 MB (LinkedIn erlaubt 5 MB)');
  }
  const eventPage=await readFile(path.join(dist,'termine/vergangen-test/index.html'),'utf8');
  assert.match(eventPage,/"@type":"Event"/);
  assert.match(eventPage,/"startDate":"2020-03-04T17:30"/);
  assert.match(eventPage,/17:30–20:30\u00a0Uhr|17:30–20:30&#160;Uhr|17:30–20:30 Uhr/);
  assert.match(eventPage,/vergangen/);
  const futureEvent=await readFile(path.join(dist,'termine/zukunft-test/index.html'),'utf8');
  assert.doesNotMatch(futureEvent,/<script>alert\(1\)/,'Event-Titel werden maskiert');
  const eventList=await readFile(path.join(dist,'termine/index.html'),'utf8');
  assert.ok(eventList.indexOf('Kommende Termine')<eventList.indexOf('Zukünftiges Testevent')&&eventList.indexOf('Zukünftiges Testevent')<eventList.indexOf('Archiv 2020'),'Kommende vor Archiv');
  assert.match(futureEvent,/Abstract-Absatz/);
  assert.match(futureEvent,/Veranstalter: <a[^>]*href="https:\/\/example\.org\/verein"/);
  assert.doesNotMatch(futureEvent,/<b>fett<\/b>/,'Beschreibung ist Klartext');
  assert.match(await readFile(path.join(dist,'index.html'),'utf8'),/Nächste Termine/);
  assert.match(await readFile(path.join(dist,'sitemap.xml'),'utf8'),/termine\/vergangen-test/);
  const feed=await readFile(path.join(dist,'feed.xml'),'utf8');
  const sitemap=await readFile(path.join(dist,'sitemap.xml'),'utf8');
  assert.match(feed,/Veröffentlichte Testperspektive/);
  assert.match(feed,/<dc:creator>Ralf Richter<\/dc:creator>/);
  assert.match(sitemap,/2026-12-02T09:00:00.000Z/);
  for(const file of await filesUnder(dist)) if(/\.(html|xml|md|txt|json|js|css)$/.test(file)) assert.doesNotMatch(await readFile(file,'utf8'),/PRIVATE_DRAFT_DO_NOT_PUBLISH|Redaktioneller Musterentwurf|Offene Frage an Ralf/,`Draft leaked in ${file}`);
  const before=await digest(dist);
  build();
  assert.equal(await digest(dist),before,'Identical builds must produce identical public artifacts');
  build('/');
  const rootPage=await readFile(path.join(dist,'artikel/site-verification-fixture/index.html'),'utf8');
  assert.match(rootPage,/src="\/media\/site-verification-fixture\.png"/);
  assert.doesNotMatch(rootPage,/src="\/aiblog\/media/);
  assert.match(await readFile(path.join(dist,'artikel/site-verification-fixture.md'),'utf8'),/!\[Eine synthetische Grafik\]\(https:\/\/example\.test\/media\/site-verification-fixture\.png\)/);
 }finally{
  const resolved=path.resolve(sandbox);
  assert.ok(resolved.startsWith(path.resolve(scratchRoot)+path.sep),'Cleanup must remain inside test scratch directory');
  await rm(resolved,{recursive:true,force:true});
 }
});
