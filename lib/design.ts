export type Design = { id:string; name:string; description:string; color:string; bg:string; font:'serif'|'sans'; heading:'line'|'label'|'plain'; leading:number };
export const presets:Design[] = [
  ['journal','深蓝观察','观点 · 细线标题','#244a83','#eef3fa','serif','line',1.95],
  ['forest','青绿札记','随笔 · 宋体留白','#176956','#eef6f2','serif','plain',2.15],
  ['ink','极简黑白','访谈 · 黑体标题','#262933','#f1f2f4','sans','plain',1.95],
  ['terra','赤陶刊物','文化 · 色块标题','#983f30','#f9eee5','serif','label',2.05],
  ['violet','紫罗兰专栏','生活 · 色块标题','#704d91','#f5eff9','sans','label',1.95],
  ['signal','靛蓝简报','科技 · 紧凑细线','#204ab1','#edf3ff','sans','line',1.75]
].map(([id,name,description,color,bg,font,heading,leading])=>({id,name,description,color,bg,font,heading,leading}) as Design);
export const hex=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
export function validDesign(v:unknown):v is Design {
  const d=v as Design;
  return !!d&&typeof d.id==='string'&&typeof d.name==='string'&&typeof d.description==='string'&&hex(d.color)&&hex(d.bg)&&['serif','sans'].includes(d.font)&&['line','label','plain'].includes(d.heading)&&Number.isFinite(d.leading)&&d.leading>=1.5&&d.leading<=2.4;
}
export function fromBrief(prompt:string):Design {
  const base=/复古|人文|杂志|陶|暖/.test(prompt)?presets[3]:/科技|简报|现代/.test(prompt)?presets[5]:/自然|森|清新/.test(prompt)?presets[1]:presets[0];
  const colors:[RegExp,string][]=[[/墨绿|森林绿/,'#245943'],[/绿色?|青绿/,'#28755b'],[/橙|橘/,'#ab5228'],[/金|黄/,'#906b20'],[/粉/,'#a14c71'],[/紫/,'#744792'],[/红/,'#a13940'],[/蓝/,'#305c9c'],[/黑/,'#282828']];
  const color=prompt.match(/#[0-9a-f]{6}\b/i)?.[0]||colors.find(([re])=>re.test(prompt))?.[1]||base.color;
  const bg=/米白|奶油|暖白/.test(prompt)?'#faf3e5':'#'+[1,3,5].map(i=>Math.round(parseInt(color.slice(i,i+2),16)*.09+255*.91).toString(16).padStart(2,'0')).join('');
  return {...base,id:'custom-'+Date.now().toString(36),name:prompt.slice(0,20),description:prompt.slice(0,160),color,bg,font:/宋|衬线|复古/.test(prompt)&&!prompt.includes('无衬线')?'serif':/黑体|无衬线|现代/.test(prompt)?'sans':base.font,heading:/色块/.test(prompt)?'label':/细线|分隔线/.test(prompt)?'line':/极简/.test(prompt)?'plain':base.heading,leading:/留白|宽松|舒展/.test(prompt)?2.15:/紧凑/.test(prompt)?1.75:base.leading};
}
export const fontStack=(d:Design)=>d.font==='serif'?"'Songti SC',SimSun,Georgia,serif":"'Microsoft YaHei',Arial,sans-serif";
export const headingCss=(d:Design)=>d.heading==='line'?'border-bottom:1px solid '+d.color+';padding-bottom:8px;':d.heading==='label'?'background:'+d.bg+';border-left:4px solid '+d.color+';padding:6px 12px;':'';
export type Illustration={src:string;caption:string};
export const validArt=(v:unknown):v is Illustration=>{const a=v as Illustration;return !!a&&typeof a.caption==='string'&&typeof a.src==='string'&&a.src.length<=1300000&&/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/]+=*$/i.test(a.src);};

