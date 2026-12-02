import {fontKey,getFont} from './font-engine.js';
import {layoutElement} from './layout.js';
import {substitute,wrapText} from './text.js';
export {substitute,wrapText} from './text.js';
export const fonts = { sans: 'LabelSans', serif: 'LabelSerif', kai: 'LabelKai',chillkai:'LabelChillKai' };
export const initial = () => ({ name: '日常产品标签', width: 60, height: 40, fields: ['产品名称', '规格', '编号'], rows: [{产品名称:'手冲咖啡豆',规格:'云南 · 水洗处理\n净含量 200g',编号:'COFFEE-001'},{产品名称:'日晒精品咖啡',规格:'埃塞俄比亚 · 日晒\n净含量 200g',编号:'COFFEE-002'},{产品名称:'经典拼配咖啡',规格:'中深烘焙\n净含量 500g',编号:'COFFEE-003'}], elements: [{id:'title',text:'{{产品名称}}',x:5,y:6,width:50,size:16,font:'sans',bold:true,color:'#142e2b',align:'left',lineHeight:1.4},{id:'detail',text:'{{规格}}',x:5,y:17,width:50,size:9,font:'sans',bold:false,color:'#46544f',align:'left',lineHeight:1.5},{id:'code',text:'{{编号}}',x:5,y:31,width:50,size:8,font:'sans',bold:false,color:'#46544f',align:'left',lineHeight:1.4}] });
export function drawLabel(canvas, model, row, scale=12, placeholders=false) {
  canvas.width=Math.round(model.width*scale); canvas.height=Math.round(model.height*scale);
  const ctx=canvas.getContext('2d'); ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  const boxes=[];
  for(const el of model.elements) {
    const font=getFont(fontKey(el));
    if(font){
      const box=layoutElement(el,model,row,font,placeholders);ctx.fillStyle=el.color;
      for(const line of box.lines)for(const {glyph,x} of line.glyphs){ctx.save();ctx.translate((line.x+x*box.unit)*scale,line.y*scale);ctx.scale(box.unit*scale,-box.unit*scale);ctx.fill(new Path2D(glyph.path.toSVG()));ctx.restore();}
      boxes.push(box);continue;
    }
    const px=el.size*25.4/72*scale;ctx.font=`${el.bold?'700':'400'} ${px}px ${fonts[el.font]}`;ctx.textBaseline='top';ctx.fillStyle=el.color;ctx.textAlign=el.align;
    const lines=wrapText(ctx,placeholders?el.text:substitute(el.text,row),el.width*scale);
    const offset=el.align==='center'?el.width/2:el.align==='right'?el.width:0;
    lines.forEach((line,i)=>ctx.fillText(line,(el.x+offset)*scale,el.y*scale+i*px*el.lineHeight));
    boxes.push({id:el.id,x:el.x,y:el.y,width:el.width,height:lines.length*px*el.lineHeight/scale});
  }
  return boxes;
}
export function validate(model) {
  if(!model || typeof model.name!=='string' || !Number.isFinite(model.width) || !Number.isFinite(model.height) || model.width<10 || model.height<10 || model.width>300 || model.height>300) throw Error('标签宽高必须在 10–300 mm 之间');
  if(!Array.isArray(model.fields) || !model.fields.length || model.fields.some(f=>typeof f!=='string'||!f.trim()||/[{}]/.test(f)) || new Set(model.fields).size!==model.fields.length) throw Error('字段名称不能为空、重复或包含花括号');
  if(!Array.isArray(model.rows)||model.rows.length>1000||model.rows.some(r=>!r||typeof r!=='object'||Array.isArray(r)||Object.values(r).some(v=>typeof v!=='string'))) throw Error('数据需为字符串记录，最多 1000 行');
  if(!Array.isArray(model.elements)||model.elements.length>100) throw Error('最多支持 100 个文本元素');
  const ids=new Set();
  for(const e of model.elements) {if(typeof e.id!=='string'||ids.has(e.id)||typeof e.text!=='string'||!fonts[e.font]||!['left','center','right'].includes(e.align)||!/^#[0-9a-f]{6}$/i.test(e.color)||![e.x,e.y,e.width,e.size,e.lineHeight].every(Number.isFinite)||e.x<0||e.y<0||e.x>=model.width||e.y>=model.height||e.width<1||e.width>model.width-e.x+0.01||e.size<4||e.size>100||e.lineHeight<1||e.lineHeight>3) throw Error('文本元素格式或位置不正确');ids.add(e.id);}
  return model;
}
