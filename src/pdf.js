import {PDFDocument, rgb} from 'pdf-lib';
import {pdfFontkit,fontKey,loadFont,parseFont} from './font-engine.js';
import {substitute,validate} from './model.js';
import {layoutElement,features} from './layout.js';
export {fontFiles,loadFonts} from './font-engine.js';
const fontBytes=async key=>(await loadFont(key)).bytes;
export async function generatePDF(model, progress=()=>{}, getBytes=fontBytes) {
  validate(model);if(!model.rows.length)throw Error('请先添加至少一行数据');
  const pdf=await PDFDocument.create();pdf.registerFontkit(pdfFontkit);pdf.setTitle(model.name);pdf.setCreator('Tagmaker');
  const embedded=new Map(),pt=72/25.4;
  for(const e of model.elements){const key=fontKey(e);if(!embedded.has(key)){const bytes=await getBytes(key);embedded.set(key,{pdf:await pdf.embedFont(bytes,{subset:true,fontFeatures:features}),source:parseFont(bytes)});}}
  for(let i=0;i<model.rows.length;i++) {
    const page=pdf.addPage([model.width*pt,model.height*pt]);
    for(const e of model.elements){const entry=embedded.get(fontKey(e)),font=entry.pdf;const text=substitute(e.text,model.rows[i]);const missing=[...new Set([...text].filter(c=>c!=='\n'&&!entry.source.hasGlyphForCodePoint(c.codePointAt(0))))];if(missing.length)throw Error(`第 ${i+1} 行字体不支持字符：${missing.join('')}，请更换字体或内容`);
      const box=layoutElement(e,model,model.rows[i],entry.source);
      if(box.lines.some(line=>line.advance*box.unit>e.width+0.01))throw Error(`第 ${i+1} 页文本框过窄，请增加宽度或减小字号`);
      if(box.y<-.01||box.y+box.height>model.height+.01)throw Error(`第 ${i+1} 页文字超出纸张，请调整字号或位置`);
      const hex=e.color.slice(1);const color=rgb(parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255);
      box.lines.forEach(line=>page.drawText(line.text,{font,size:e.size,x:line.x*pt,y:(model.height-line.y)*pt,color}));
    }
    progress(i+1);await new Promise(resolve=>setTimeout(resolve,0));
  }
  return pdf.save();
}
