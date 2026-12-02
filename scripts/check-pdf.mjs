import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {generatePDF,fontFiles} from '../src/pdf.js';
import {initial} from '../src/model.js';
import {PDFDocument,PDFName} from 'pdf-lib';
const m=initial();
m.elements[0].font='sans';m.elements[1].font='serif';m.elements[2].font='kai';
await mkdir('test-output',{recursive:true});
const bytes=await generatePDF(m,()=>{},key=>readFile(new URL(`../public/fonts/${fontFiles[key]}`,import.meta.url)));
await writeFile('test-output/labels.pdf',bytes);
const doc=await PDFDocument.load(bytes);
if(doc.getPageCount()!==3)throw Error('Incorrect page count');
for(const page of doc.getPages()){const {width,height}=page.getSize();if(Math.abs(width-60*72/25.4)>0.01||Math.abs(height-40*72/25.4)>0.01)throw Error('Incorrect page size');}
for(const page of doc.getPages()) {
  const fonts=page.node.Resources().lookup(PDFName.of('Font'));
  if(new Set(fonts.entries().map(([,ref])=>ref.toString())).size!==3)throw Error('Expected three font styles');
  for(const [,ref] of fonts.entries()) {
    const font=doc.context.lookup(ref);
    const descendant=font.lookup(PDFName.of('DescendantFonts')).lookup(0);
    const descriptor=descendant.lookup(PDFName.of('FontDescriptor'));
    if(!descriptor.has(PDFName.of('FontFile2')))throw Error('Font is not embedded');
  }
}
const portrait=initial();portrait.width=40;portrait.height=60;portrait.elements.forEach(e=>e.width=30);
const portraitPDF=await PDFDocument.load(await generatePDF(portrait,()=>{},key=>readFile(new URL(`../public/fonts/${fontFiles[key]}`,import.meta.url))));
if(portraitPDF.getPage(0).getWidth()>portraitPDF.getPage(0).getHeight())throw Error('Incorrect portrait orientation');
console.log('PDF page count, metric dimensions, three embedded font styles and portrait orientation verified');
