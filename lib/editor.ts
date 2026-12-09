import {presets, validDesign, validArt, headingCss, fontStack, type Design, type Illustration} from './design.ts';
import seed from '../research-article.json' with { type: 'json' };
export type Block = { id: string; type: 'paragraph' | 'heading' | 'quote'; text: string; sourceIds: string[]; locked?: boolean; art?:Illustration };
export type Source = { id: string; title: string; url: string; claim: string; status: string; checkedAt: string; kind?: string; sourceUpdatedAt?: string };
export type Article = { id: string; title: string; subtitle: string; author: string; date: string; blocks: Block[]; sources: Source[]; editorialNote: string; evidenceSummary?: string; evidenceSnapshot?: string; theme: string; customDesign?:Design; fontSize: number; lineHeight: number; showCover: boolean; showSources: boolean; factReviewNeeded: boolean };
export type Version = { id: string; label: string; time: string; article: Article };
export type Issue = { level: 'warning' | 'info' | 'ok'; title: string; detail: string; blockId?: string };
export const themes=presets;
export const designOf=(a:Article)=>a.customDesign&&a.customDesign.id===a.theme?a.customDesign:themes.find(t=>t.id===a.theme)||themes[0];
export const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
export const uid = () => globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function initialArticle(): Article {
  return { id: 'claude-riemann-first-edition', title: seed.title, subtitle: seed.subtitle, author: seed.author, date: seed.date, blocks: seed.blocks.map(b => ({ ...b, sourceIds:[...b.sourceIds], type: b.type as Block['type'], locked: ['b03','b04','b05'].includes(b.id) })), sources: clone(seed.sources), editorialNote: seed.editorialNote, evidenceSummary: seed.evidenceSummary, evidenceSnapshot: seed.evidenceSnapshot, theme: 'journal', fontSize: 17, lineHeight: 1.95, showCover: true, showSources: true, factReviewNeeded: false };
}
export const research = seed;
export const wordCount = (article: Article) => article.blocks.map(b => b.text).join('').replace(/\s|\[\d+\]/g, '').length;
export const plainText = (article: Article) => `${article.title}\n\n${article.subtitle}\n\n${article.blocks.map(b => b.text).join('\n\n')}`;
export function markdown(article: Article) {
  return `# ${article.title}\n\n${article.subtitle}\n\n${article.blocks.map(b => `${b.type === 'heading' ? '## ' : b.type === 'quote' ? '> ' : ''}${b.text}${b.art?`\n\n![插图](${b.art.src})\n\n${b.art.caption}`:""}`).join('\n\n')}${article.showSources && article.sources.length ? '\n\n## 资料来源\n\n' + article.sources.map((s,i) => `[${i+1}] [${s.title}](${s.url})`).join('\n\n') : ''}${article.editorialNote ? '\n\n' + article.editorialNote : ''}\n`;
}
export function parseText(text: string, title = '未命名文章'): Article {
  if (text.length > 100000) throw new Error('单篇稿件请控制在 10 万字符内。');
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const first = lines.findIndex(l => l.trim());
  if (first >= 0 && /^#\s/.test(lines[first])) { title = lines[first].replace(/^#\s+/, '').trim(); lines.splice(first,1); }
  const groups = lines.join('\n').split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);
  const blocks: Block[] = [];
  for (const group of groups) for (const part of group.split(/\n(?=#{1,6}\s)/)) blocks.push({ id: uid(), type: /^#{1,6}\s/.test(part) ? 'heading' : /^>\s/.test(part) ? 'quote' : 'paragraph', text: part.replace(/^#{1,6}\s+/, '').replace(/^>\s?/gm, ''), sourceIds: [], locked: false });
  if (!blocks.length) throw new Error('请先放入正文。');
  return { id: uid(), title, subtitle: '', author: '我的文章', date: new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'}), blocks, sources: [], editorialNote: '', theme:'journal', fontSize:17, lineHeight:1.95, showCover:false, showSources:true, factReviewNeeded:true };
}
export function validateImport(value: unknown): Article {
  const a = value as Partial<Article>;
  if (!a || typeof a !== 'object' || typeof a.title !== 'string' || !Array.isArray(a.blocks) || !a.blocks.length || a.blocks.length > 1000) throw new Error('这不是有效的成稿项目文件。');
  const ids = new Set<string>();
  const blocks = a.blocks.map(b => {
    if (!b || typeof b.id !== 'string' || ids.has(b.id) || typeof b.text !== 'string' || b.text.length > 50000 || !['heading','paragraph','quote'].includes(b.type)) throw new Error('项目的内容块无效或编号重复。');
    ids.add(b.id); return {id:b.id,type:b.type,text:b.text,locked:!!b.locked,...(validArt(b.art)?{art:b.art}:{}),sourceIds:Array.isArray(b.sourceIds)?b.sourceIds.filter(s=>typeof s==='string'):[]};
  });
  const sources: Source[] = Array.isArray(a.sources) ? a.sources.filter(s => s && typeof s.id==='string' && typeof s.title==='string' && typeof s.url==='string' && /^https?:\/\//i.test(s.url)).map(s=>({id:s.id,title:s.title,url:s.url,claim:String(s.claim||''),status:String(s.status||'待核对'),checkedAt:String(s.checkedAt||''),...(typeof s.kind==='string'?{kind:s.kind}:{}),...(typeof s.sourceUpdatedAt==='string'?{sourceUpdatedAt:s.sourceUpdatedAt}:{})})) : [];
  return { id: typeof a.id==='string'?a.id:uid(), title:a.title.slice(0,300), subtitle:String(a.subtitle||'').slice(0,1000), author:String(a.author||'我的文章'), date:String(a.date||''), blocks, sources, editorialNote:String(a.editorialNote||''), ...(typeof a.evidenceSummary==='string'?{evidenceSummary:a.evidenceSummary}:{}), ...(typeof a.evidenceSnapshot==='string'?{evidenceSnapshot:a.evidenceSnapshot}:{}), ...(validDesign(a.customDesign)?{customDesign:a.customDesign}:{}),theme:themes.some(t=>t.id===a.theme)||validDesign(a.customDesign)&&a.customDesign.id===a.theme?a.theme!:'journal', fontSize:Math.min(21,Math.max(15,Number(a.fontSize)||17)), lineHeight:Math.min(2.4,Math.max(1.5,Number(a.lineHeight)||1.95)), showCover:!!a.showCover, showSources:a.showSources!==false, factReviewNeeded:a.factReviewNeeded!==false };
}
export function checks(a: Article): Issue[] {
  const issues: Issue[] = [];
  if (!a.title.trim()) issues.push({level:'warning',title:'标题为空',detail:'请在导出前填写文章标题。'});
  if (!a.blocks.some(b=>b.text.trim())) issues.push({level:'warning',title:'正文为空',detail:'请先加入文章内容。'});
  if (a.title.length > 64) issues.push({level:'warning',title:'标题较长',detail:'建议缩短标题，并在公众号后台确认当前长度要求。'});
  a.blocks.forEach(b => {
    if (!b.text.trim()) issues.push({level:'warning',title:'发现空白内容块',detail:'可以补充文字，或移除这个内容块。',blockId:b.id});
    if (b.type==='paragraph' && b.text.length>260) issues.push({level:'info',title:'这段较长，建议检查阅读节奏',detail:`${b.text.length} 字，可在合适的语义位置拆段。`,blockId:b.id});
    if (/(已被正式公认|所有核验均已完成|尚无人验证|完全不需要人类|百分之百正确)/.test(b.text)) issues.push({level:'warning',title:'这处措辞需要人工核对',detail:'规则检测到较强断言，请结合原始来源、时间与范围判断。',blockId:b.id});
    if (b.sourceIds.some(id=>!a.sources.some(s=>s.id===id)) || [...b.text.matchAll(/\[(\d+)\]/g)].some(m=>+m[1]<1||+m[1]>a.sources.length)) issues.push({level:'warning',title:'引用缺少对应来源',detail:'补齐资料来源，或修正引用编号。',blockId:b.id});
  });
  if (a.sources.length && !a.showSources) issues.push({level:'warning',title:'来源列表已隐藏',detail:'正文中仍可能带有引用编号，建议保留来源一起导出。'});
  if (a.factReviewNeeded) issues.push({level:'warning',title:'内容已修改，事实待复核',detail:'修改后的文字需要重新对照来源；确认后可在这里标记复核完成。'});
  if (!a.sources.length) issues.push({level:'info',title:'尚未附上资料来源',detail:'涉及外部事实时，可在来源面板补充原始材料。'});
  if (!issues.some(i=>i.level==='warning')) issues.push({level:'ok',title:'未发现基础结构问题',detail:'规则检查不替代事实判断或微信中的最终显示确认。'});
  if (a.sources.length) issues.push({level:'info',title:'时效性需在发布前再检查',detail:'资料是本次写作的核对记录，不会自动随原网页更新。'});
  return issues;
}
export const escapeHtml = (s:string) => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function articleHtml(a: Article, full = true): string {
  const t = designOf(a);
  const textStyle=`font-family:${fontStack(t)};font-size:${a.fontSize}px;line-height:${a.lineHeight};letter-spacing:.035em;color:#29313e;word-break:break-word;`;
  const body = a.blocks.map(b => {
    const txt=escapeHtml(b.text).replace(/\n/g,'<br>');
    const figure=b.art&&validArt(b.art)?`<figure style="margin:24px 0"><img style="width:100%;height:auto;display:block" alt="${escapeHtml(b.art.caption)}" src="${b.art.src}"><figcaption style="color:#526170;font-size:13px;margin-top:8px">${escapeHtml(b.art.caption)}</figcaption></figure>`:'';
    if (b.type==='heading') return `<h2 style="font-family:${fontStack(t)};${headingCss(t)}margin:36px 0 18px;font-size:21px;line-height:1.6;font-weight:700;color:${t.color};">${txt}</h2>${figure}`;
    if (b.type==='quote') return `<blockquote style="margin:25px 0;padding:18px 20px;border-left:3px solid ${t.color};background:${t.bg};${textStyle}font-weight:600;">${txt}</blockquote>${figure}`;
    return `<p style="margin:0 0 19px;${textStyle}">${txt}</p>${figure}`;
  }).join('\n');
  const sources = a.showSources && a.sources.length ? `<section style="margin-top:40px;border-top:1px solid #e4e8ed;padding-top:20px;"><h3 style="font-size:15px;color:#526170;">资料来源</h3>${a.sources.map((s,i)=>`<p style="font-size:13px;line-height:1.8;color:#607080;margin:10px 0;word-break:break-all;">[${i+1}] ${escapeHtml(s.title)}<br><a href="${escapeHtml(s.url)}" style="color:${t.color};">${escapeHtml(s.url)}</a></p>`).join('')}</section>` : '';
  const note = a.editorialNote ? `<p style="margin-top:25px;font-size:13px;line-height:1.9;color:#78818e;">${escapeHtml(a.editorialNote)}</p>`:'';
  const content=`<section style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Microsoft YaHei',sans-serif;padding:0 10px;">${body}${sources}${note}</section>`;
  if (!full) return content;
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(a.title)}</title></head><body style="margin:0;background:#f5f7fa;"><article style="max-width:680px;margin:32px auto;padding:36px 26px;background:white;"><p style="font-size:13px;letter-spacing:3px;color:${t.color};">成稿观察 · ${escapeHtml(a.date)}</p><h1 style="font-size:30px;line-height:1.5;color:#142132;">${escapeHtml(a.title)}</h1><p style="font-size:16px;line-height:1.8;color:#75808e;margin-bottom:32px;">${escapeHtml(a.subtitle)}</p>${content}</article></body></html>`;
}
