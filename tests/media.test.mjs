import test from 'node:test';
import assert from 'node:assert/strict';
import {mediaPath,mediaBasePlugin,absoluteMediaMarkdown} from '../src/lib/media.mjs';
test('canonical image paths honor base once and keep external or unrelated paths unchanged',()=>{
 assert.equal(mediaPath('/media/picture.png','/aiblog/'),'/aiblog/media/picture.png');assert.equal(mediaPath('/media/picture.webp','/'),'/media/picture.webp');assert.equal(mediaPath('/aiblog/media/picture.png','/aiblog'),'/aiblog/media/picture.png');assert.equal(mediaPath('/media/media/picture.png','/media'),'/media/media/picture.png');
 for(const source of ['https://example.test/media/picture.png','//example.test/media/picture.png','/other/picture.png','/media-similar/picture.png',undefined])assert.equal(mediaPath(source,'/aiblog'),source);
 const node={properties:{src:'/media/picture.png'}},plugin=mediaBasePlugin('/aiblog');plugin.element.visit(node,{setProperty:(target,key,value)=>{target.properties[key]=value;}});assert.equal(node.properties.src,'/aiblog/media/picture.png');
});
test('source Markdown exposes canonical materializer images as absolute URLs without altering examples or other links',()=>{
 const raw='![Ein \\[belegtes\\] Bild](/media/visual-01234567890123456789.png)\n\n*Bildunterschrift.*\n\n[Quelle](https://example.test/report)\n\n```md\n![Beispiel](/media/sample.png)\n```\n\n![Extern](https://other.test/x.webp)\n![Bereits](/aiblog/media/picture.png)';
 const result=absoluteMediaMarkdown(raw,{site:'https://example.test',base:'/aiblog'});assert.match(result,/\(https:\/\/example\.test\/aiblog\/media\/visual-01234567890123456789\.png\)/);assert.ok(result.includes('```md\n![Beispiel](/media/sample.png)\n```'));assert.ok(result.includes('![Extern](https://other.test/x.webp)'));assert.ok(result.includes('![Bereits](/aiblog/media/picture.png)'));assert.ok(result.includes('[Quelle](https://example.test/report)'));assert.ok(result.includes('*Bildunterschrift.*'));
 assert.equal(absoluteMediaMarkdown('![Bild](/media/picture.webp)',{site:'https://example.test',base:'/'}),'![Bild](https://example.test/media/picture.webp)');
});
