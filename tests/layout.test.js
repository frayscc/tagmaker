import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseFont,fontFiles} from '../src/font-engine.js';
import {layoutElement} from '../src/layout.js';
import {simpleInitial,toModel} from '../src/simple-model.js';
import {generatePDF} from '../src/pdf.js';
const bytes=key=>readFileSync(new URL(`../public/fonts/${fontFiles[key]}`,import.meta.url));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('all nine paper alignments position visible glyph edges and preserve point size',()=>{
  const m=toModel(simpleInitial()),font=parseFont(bytes('sans'));
  for(const hAlign of ['left','center','right'])for(const vAlign of ['top','center','bottom']){
    const e={...m.elements[0],hAlign,vAlign,size:48};const box=layoutElement(e,m,{内容:'张三'},font),l=box.lines[0];
    const left=l.x+l.minX*box.unit,right=l.x+l.maxX*box.unit;
    close(hAlign==='left'?left:hAlign==='center'?(left+right)/2:right,hAlign==='left'?0:hAlign==='center'?30:60);
    close(vAlign==='top'?box.y:vAlign==='center'?box.y+box.height/2:box.y+box.height,vAlign==='top'?0:vAlign==='center'?20:40);
    close(box.unit*font.unitsPerEm,48*25.4/72);
  }
});
test('wrapped lines form one vertically centered block',()=>{
  const m=toModel(simpleInitial()),font=parseFont(bytes('serif'));
  const box=layoutElement({...m.elements[0],width:25,size:24,hAlign:'center',vAlign:'center'},m,{内容:'欧阳娜娜同学'},font);
  assert.ok(box.lines.length>1);close(box.y+box.height/2,20);
});
test('fifty pages with every font variant remain below 300 KB',async()=>{
  const s=simpleInitial();s.fields[0].values=Array.from({length:50},(_,i)=>`学生${i+1}`).join('\n');
  for(const key of Object.keys(fontFiles)){
    s.fields[0].font=key.replace('-bold','');s.fields[0].bold=key.endsWith('-bold');
    const pdf=await generatePDF(toModel(s,true),()=>{},bytes);
    assert.ok(pdf.length<300*1024,`${key}: ${pdf.length} bytes`);
  }
});
