'use client';
import {useEffect,useState} from 'react';
import {fromBrief,fontStack,validDesign,type Design,type Illustration} from '../lib/design';
import type {Article} from '../lib/editor';

export function TemplateStudio({apply}:{apply:(d:Design)=>void}){
 const [brief,setBrief]=useState(''),[draft,setDraft]=useState<Design|null>(null),[library,setLibrary]=useState<Design[]>([]),[note,setNote]=useState('');
 useEffect(()=>{try{setLibrary(JSON.parse(localStorage.getItem('chenggao-designs')||'[]').filter(validDesign))}catch{}},[]);
 return <section className="studio"><h3>按描述设计模板</h3><p>本地规则识别颜色、字体、标题和疏密。支持六位色值。</p>
 <textarea aria-label="模板设计要求" placeholder="例如：墨绿配米白，宋体，细线标题，宽松留白" value={brief} maxLength={180} onChange={e=>setBrief(e.target.value)}/>
 <button className="btn btn-outline" disabled={!brief.trim()} onClick={()=>{setDraft(fromBrief(brief.trim()));setNote('')}}>生成模板预览</button>
 {draft&&<div className="design-preview" style={{background:draft.bg,color:draft.color,fontFamily:fontStack(draft)}}><label>模板名称<input value={draft.name} maxLength={40} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>主色<input type="color" value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})}/></label><h4 style={{borderBottom:draft.heading==='line'?'1px solid':undefined,borderLeft:draft.heading==='label'?'5px solid':undefined}}>章节标题</h4><p style={{lineHeight:draft.leading}}>这里预览正文字体与段落的呼吸感。<br/>下一行展示阅读间距。</p><button className="btn btn-primary" disabled={!draft.name.trim()} onClick={()=>{const items=[draft,...library.filter(d=>d.id!==draft.id)].slice(0,24);try{localStorage.setItem('chenggao-designs',JSON.stringify(items));setLibrary(items);apply(draft);setDraft(null);setNote('已应用，并存入我的模板')}catch{setNote('模板未能保存，请检查浏览器存储。')}}}>保存并应用</button></div>}
 {library.length>0&&<><label>我的模板</label><select aria-label="我的模板" value="" onChange={e=>{const d=library.find(x=>x.id===e.target.value);if(d)apply(d)}}><option value="">选择已保存的设计</option>{library.map(d=><option value={d.id} key={d.id}>{d.name}</option>)}</select></>}{note&&<p role="status">{note}</p>}</section>
}

async function compactImage(src:string){
 const image=new Image();image.src=src;await image.decode();const scale=Math.min(1,960/image.width,960/image.height);
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('无法读取图片');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/jpeg',.72);
}

export function IllustrationStudio({article,selectedId,design,insert}:{article:Article;selectedId?:string;design:Design;insert:(id:string,art?:Illustration)=>void}){
 const [style,setStyle]=useState(''),[caption,setCaption]=useState(''),[preview,setPreview]=useState(''),[key,setKey]=useState(''),[model,setModel]=useState('gpt-image-2'),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [scope,setScope]=useState(selectedId||'all');
 const [placement,setPlacement]=useState(selectedId||article.blocks[0]?.id||'');
 const block=article.blocks.find(b=>b.id===placement)||article.blocks[0];
 const reference=article.blocks.find(b=>b.id===scope);
 const excerpt=reference?.text.slice(0,9000)||article.blocks.map(b=>b.text).join('\n\n').slice(0,9000);
 const prompt=['为中文公众号文章创作横向概念插画。','文章：'+article.title,'导读：'+article.subtitle,(reference?'对应段落：':'全文内容（长稿节选）：')+excerpt,'版面主色：'+design.color+'，辅色：'+design.bg,'绘画要求：'+(style.trim()||'根据文章主题和配色选择合适的编辑插画风格'),'以具体场景或物体表达段落的观点，避免文字、水印或虚构数据。'].join('\n');
 async function generate(){setBusy(true);setMessage('正在绘制…');try{const res=await fetch('/api/illustrate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,model,prompt})});const data=await res.json() as {src?:string;error?:string};if(!res.ok||!data.src)throw Error(data.error||'生成失败');setPreview(await compactImage(data.src));setMessage('插入前可补充图注。')}catch(e){setMessage(e instanceof Error?e.message:'生成失败')}finally{setBusy(false)}}
 return <section className="studio"><h3>文章配图</h3><label>参考内容<select value={reference ? scope : "all"} disabled={busy} onChange={e=>{setScope(e.target.value);if(e.target.value!=="all")setPlacement(e.target.value);}}><option value="all">全文主题</option>{article.blocks.map((b,i)=><option key={b.id} value={b.id}>{i+1}. {b.text.slice(0,35)}</option>)}</select></label><label>插入位置<select value={block?.id||""} onChange={e=>setPlacement(e.target.value)}>{article.blocks.map((b,i)=><option key={b.id} value={b.id}>第 {i+1} 段后 · {b.text.slice(0,26)}{b.art?"（已有图片）":""}</option>)}</select></label><label>画面与风格（可选）<textarea placeholder="例如：暖色水彩，简洁构图" value={style} maxLength={800} onChange={e=>setStyle(e.target.value)}/></label>
 <details open><summary>通过 OpenAI 生成插图</summary><p>生成时将绘图描述发给 OpenAI，费用由你的账户承担。密钥仅用于本次页面。</p><label>图像模型<input value={model} onChange={e=>setModel(e.target.value)}/></label><label>图像 API Key<input type="password" autoComplete="off" value={key} onChange={e=>setKey(e.target.value)}/></label><button className="btn btn-primary" disabled={busy||!key.trim()||!model.trim()||!block} onClick={generate}>{busy?'正在绘制…':'生成插图'}</button></details>
 <button className="btn btn-outline" onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setMessage('已复制，可交给你常用的绘图工具。')}catch{setMessage(prompt)}}}>复制绘图描述</button><label>从绘图工具导入图片<input type="file" disabled={busy} accept="image/png,image/jpeg,image/webp" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>12e6){setMessage('请选择 12 MB 以内的图片');return}const url=URL.createObjectURL(f);try{setPreview(await compactImage(url));setMessage('图片已就绪')}catch{setMessage('图片读取失败')}finally{URL.revokeObjectURL(url)}}}/></label>
 {preview&&<><img alt="待插入的插图预览" src={preview}/><label>图注<input value={caption} maxLength={160} onChange={e=>setCaption(e.target.value)} placeholder="简要说明画面与段落的关系"/></label><button className="btn btn-primary" disabled={!block} onClick={()=>{if(!block)return;insert(block.id,{src:preview,caption:caption.trim()||'文章插图'});setPreview('');setMessage('已插入到所选段落下方')}}>{block?.art?'替换本段插图':'插入本段下方'}</button></>}
 {block?.art&&<a href={block?.art.src} download="文章插图.jpg">下载本段插图</a>}{block?.art&&<button className="text-link" onClick={()=>insert(block.id)}>移除本段插图</button>}{message&&<p role="status">{message}</p>}</section>
}
