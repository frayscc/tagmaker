// Excel's plain-text clipboard is TSV, with CSV-style quoting for cells that
// contain tabs, newlines or quotes. Preserve empty cells and leading zeroes.
export function parseTable(text){
  const matrix=[];let row=[],cell='',quoted=false,closed=false;
  text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else if(c==='\r'){cell+='\n';if(text[i+1]==='\n')i++;}else cell+=c;continue;}
    if(c==='"'&&!cell&&!closed){quoted=true;continue;}
    if(c==='\t'){row.push(cell);cell='';closed=false;continue;}
    if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);matrix.push(row);row=[];cell='';closed=false;continue;}
    if(closed)throw Error('表格引号格式不正确，请从 Excel 重新复制');cell+=c;
  }
  if(quoted)throw Error('表格存在未闭合的引号，请完整复制单元格');
  row.push(cell);matrix.push(row);
  while(matrix.length&&matrix.at(-1).every(c=>!c.trim()))matrix.pop();
  const headers=matrix.shift()?.map(c=>c.trim())||[];
  if(!headers.length||headers.some(h=>!h||/[{}\n\r]/.test(h))||new Set(headers).size!==headers.length)throw Error('首行字段名不能为空、重复或包含换行、花括号');
  if(headers.length>20)throw Error('最多支持 20 个字段');
  if(!matrix.length)throw Error('表头下方至少需要一行内容');
  const rows=matrix.map((cells,index)=>{if(cells.length!==headers.length)throw Error(`第 ${index+2} 行有 ${cells.length} 列，表头有 ${headers.length} 列。请复制完整的矩形表格区域`);return Object.fromEntries(headers.map((h,i)=>[h,cells[i]]));});
  if(rows.length>1000)throw Error('最多支持 1000 行数据');
  return {headers,rows};
}
export function formatTable(headers,rows){return [headers,...rows.map(r=>headers.map(h=>r[h]??''))].map(cells=>cells.map(c=>/[\t\r\n"]/.test(c)?`"${c.replaceAll('"','""')}"`:c).join('\t')).join('\n');}
