import test from 'node:test';
import assert from 'node:assert/strict';
import { initialArticle, clone, themes, articleHtml, parseText, validateImport, checks, markdown } from '../lib/editor.ts';
import { POST } from '../app/api/ai/route.ts';

test('theme changes preserve the full article and its evidence links',()=>{
 const base=initialArticle();
 for(const theme of themes){const a=clone(base);a.theme=theme.id;assert.deepEqual(a.blocks,base.blocks);const html=articleHtml(a);for(const s of base.sources)assert.ok(html.includes(s.url));assert.ok(html.includes(theme.color));}
});
test('JSON round-trip preserves locks, sources and typography',()=>{
 const a=initialArticle();a.fontSize=19;a.theme='forest';assert.deepEqual(validateImport(JSON.parse(JSON.stringify(a))),a);
});
test('text import preserves content and has no inherited evidence',()=>{
 const a=parseText('# 新文章\n\n## 开头\n\n保留价格 199 元与日期 2026-11-21。\n\n> 这是一句强调。');
 assert.equal(a.title,'新文章');assert.equal(a.blocks[0].type,'heading');assert.equal(a.blocks[2].type,'quote');assert.equal(a.sources.length,0);assert.ok(a.blocks[1].text.includes('199'));assert.ok(a.factReviewNeeded);
});
test('unsafe imported content is escaped on export',()=>{
 const a=parseText('<script>alert(1)</script>\n\n<img src=x onerror=alert(2)>','<b>标题</b>');const html=articleHtml(a);assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(html.includes('&lt;b&gt;'));
});
test('invalid IDs and unsafe source URLs are rejected or removed',()=>{
 const a=initialArticle();a.blocks.push(clone(a.blocks[0]));assert.throws(()=>validateImport(a));const b=initialArticle();b.sources[0].url='javascript:alert(1)';assert.equal(validateImport(b).sources.length,4);
});
test('editor checks flag uncited claims and changed facts without claiming truth verification',()=>{
 const a=initialArticle();assert.equal(checks(a).filter(c=>c.level==='warning').length,0);a.blocks[0].text+='[98]';a.factReviewNeeded=true;const reports=checks(a);assert.ok(reports.some(r=>r.title.includes('引用')));assert.ok(reports.some(r=>r.title.includes('复核')));assert.ok(markdown(a).includes('https://math.mit.edu/~drew/grh/'));
});
test('AI route rejects missing credentials before attempting a provider request',async()=>{
 const r=await POST(new Request('https://example.test/api/ai',{method:'POST',body:JSON.stringify({provider:'deepseek'})}));assert.equal(r.status,400);
});
test('AI route parses valid model suggestions and handles invalid responses safely (mock provider)',async()=>{
 const previous=globalThis.fetch;const payload={provider:'deepseek',apiKey:'test-only-key',model:'test-model',instruction:'缩短',blocks:[{id:'b01',text:'原文'}],context:{}};
 try{globalThis.fetch=async (url,init)=>{assert.equal(url,'https://api.deepseek.com/chat/completions');assert.ok(init.headers.Authorization==='Bearer test-only-key');return Response.json({choices:[{message:{content:'{"summary":"缩短","changes":[{"id":"b01","text":"建议"}]}'}}]});};let r=await POST(new Request('https://example.test/api/ai',{method:'POST',body:JSON.stringify(payload)}));assert.equal(r.status,200);assert.equal((await r.json()).changes[0].text,'建议');globalThis.fetch=async()=>Response.json({choices:[{message:{content:'invalid JSON'}}]});r=await POST(new Request('https://example.test/api/ai',{method:'POST',body:JSON.stringify(payload)}));assert.equal(r.status,502);assert.ok((await r.json()).error.includes('原文保持不变'));}finally{globalThis.fetch=previous;}
});
test('AI route routes xai provider to api.x.ai and flags dropped citation markers',async()=>{
 const previous=globalThis.fetch;
 const payload={provider:'xai',apiKey:'test-only-key',model:'grok-4',instruction:'润色',blocks:[{id:'b01',text:'该结果来自公开核验记录[1]。'}],context:{}};
 try{
  globalThis.fetch=async (url,init)=>{
   assert.equal(url,'https://api.x.ai/v1/chat/completions');
   assert.equal(init.headers.Authorization,'Bearer test-only-key');
   return Response.json({choices:[{message:{content:'{"summary":"润色","changes":[{"id":"b01","text":"该结果来自公开记录。"}]}'}}]});
  };
  const r=await POST(new Request('https://example.test/api/ai',{method:'POST',body:JSON.stringify(payload)}));
  assert.equal(r.status,200);
  const body=await r.json();
  assert.equal(body.changes.length,1);
  assert.deepEqual(body.citationWarnings,[{id:'b01',missingCitations:['[1]']}]);
 }finally{globalThis.fetch=previous;}
});
