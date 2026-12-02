import {wrapText,substitute} from './text.js';
export const features={kern:false,liga:false};
export function measureLine(font,text){
  const glyphs=font.layout(text,features).glyphs;let advance=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  const positioned=glyphs.map(g=>{const x=advance;advance+=g.advanceWidth;const b=g.bbox;if(b.maxX>b.minX&&b.maxY>b.minY){minX=Math.min(minX,x+b.minX);maxX=Math.max(maxX,x+b.maxX);minY=Math.min(minY,b.minY);maxY=Math.max(maxY,b.maxY);}return {glyph:g,x};});
  if(minX===Infinity){minX=0;maxX=advance;minY=0;maxY=font.capHeight||font.unitsPerEm;}
  return {glyphs:positioned,advance,minX,maxX,minY,maxY};
}
export function layoutElement(el,model,row,font,placeholders=false){
  const unit=el.size*25.4/72/font.unitsPerEm,step=el.size*25.4/72*el.lineHeight;
  // Both renderers use the exact same glyph advances, wrapping and ink bounds.
  const texts=wrapText({measureText:t=>({width:measureLine(font,t).advance*unit})},placeholders?el.text:substitute(el.text,row),el.width);
  const lines=texts.map(text=>({text,...measureLine(font,text)}));
  const top=Math.min(...lines.map((l,i)=>i*step-l.maxY*unit));
  const bottom=Math.max(...lines.map((l,i)=>i*step-l.minY*unit));
  const height=bottom-top;
  const h=el.hAlign||'free',v=el.vAlign||'free',align=h==='free'?el.align:h;
  const x=h==='center'?(model.width-el.width)/2:h==='right'?model.width-el.width:h==='left'?0:el.x;
  const y=v==='center'?(model.height-height)/2:v==='bottom'?model.height-height:v==='top'?0:el.y;
  lines.forEach((l,i)=>{const inkWidth=(l.maxX-l.minX)*unit;const offset=align==='center'?(el.width-inkWidth)/2:align==='right'?el.width-inkWidth:0;l.x=x+offset-l.minX*unit;l.y=y-top+i*step;l.inkWidth=inkWidth;});
  return {id:el.id,x,y,width:el.width,height,unit,lines};
}
