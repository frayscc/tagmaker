export function substitute(text,row){return text.replace(/\{\{([^{}]+)\}\}/g,(_,key)=>row[key]??'');}
export function wrapText(ctx,text,width){return text.split('\n').flatMap(paragraph=>{const lines=[];let line='';for(const char of paragraph){if(line&&ctx.measureText(line+char).width>width){lines.push(line);line='';}line+=char;}lines.push(line);return lines;});}
