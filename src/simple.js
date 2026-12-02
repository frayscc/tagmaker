import './simple.css';
import './workbench.css';
import {drawLabel,validate} from './model.js';
import {generatePDF,loadFonts} from './pdf.js';
import {simpleInitial,normalizeState,toModel,applyTable} from './simple-model.js';
import {parseTable,formatTable} from './table-data.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=normalizeState(simpleInitial()),notice='';
try{const saved=JSON.parse(localStorage.getItem('tagmaker-simple'));if(saved){const next=normalizeState(saved);validate(toModel(next));state=next;}}catch{notice='本地草稿读取失败，已显示示例。';}
let selected=state.fields[0]?.id,page=0,batch=true,boxes=[],drag=null,ready=false,busy=false,observer;

$('#app').innerHTML=`
<header><div><h1>标签生成器</h1><p>粘贴 Excel 表格，一次排版，批量生成。</p></div><button class="primary" id="export" disabled>导出 PDF</button></header>
<main>
 <aside>
  <h2>1. 粘贴表格</h2>
  <p class="hint">在 Excel 中复制含表头的完整区域，粘贴到下面。首行是字段名，每一行作为一条完整记录生成标签。</p>
  <label for="table-input">表头与数据</label>
  <textarea id="table-input" rows="7" spellcheck="false" placeholder="内容&#9;编号&#10;示例 A&#9;001&#10;示例 B&#9;002"></textarea>
  <button class="primary apply-button" id="apply-table">应用表格</button>
  <p id="table-error" class="error" role="alert"></p>
  <p class="hint">应用后替换数据；同名字段会保留已有排版。空单元格和编号前导零都会保留。</p>
  <div class="field-title"><h3>字段占位符</h3><span id="field-count"></span></div>
  <nav id="fields" aria-label="字段列表"></nav>
  <p class="hint">点击字段设置它的位置、字体和颜色。</p>
  <div class="table-title"><h3>已应用的数据</h3><span id="row-count"></span></div>
  <div id="data-table" class="data-table" tabindex="0" aria-label="已应用的数据表格"></div>
 </aside>
 <section class="editor">
  <div class="paper-settings"><h2>2. 排版与输出</h2><label>纸张宽<input id="paper-width" type="number" min="10" max="300"> mm</label><label>高<input id="paper-height" type="number" min="10" max="300"> mm</label></div>
  <div class="copies-settings"><label>每页连续重复<input id="copies" type="number" min="1" max="100" step="1"> 次</label><span>同一条记录连续输出指定次数，再输出下一条记录。</span></div>
  <div id="properties"></div>
  <div class="canvas-toolbar"><div class="view-tabs" role="group" aria-label="视图切换"><button id="mode-edit">排版编辑</button><button id="mode-batch">批量预览</button></div><span id="count"></span></div>
  <div id="edit-stage" class="stage" hidden><div class="paper-scroll"><div id="paper"><canvas id="canvas" aria-label="标签排版画布，可拖动字段调整位置"></canvas><div id="selection"></div></div></div><p id="editing-page" class="hint"></p><p class="hint">拖动字段或输入 X / Y 定位。批量预览中点击任意页，可在这里编辑该页的排版。</p></div>
  <div id="batch-stage"><p class="grid-hint">每行 5 页，向下滚动查看全部。点击任意页进入排版编辑。</p><div id="preview-scroll" tabindex="0" aria-label="所有输出页的滚动预览"><div id="preview-grid"></div></div></div>
 </section>
</main><footer id="status" role="status">正在加载字体…</footer>`;

function status(message){$('#status').textContent=message;}
function field(){return state.fields.find(f=>f.id===selected);}
function persist(){try{localStorage.setItem('tagmaker-simple',JSON.stringify(state));}catch{status('浏览器存储不可用，请保持页面打开。');}}
function paintGrid(model){
 observer?.disconnect();
 const root=$('#preview-scroll'),grid=$('#preview-grid');
 grid.innerHTML=model.rows.map((_,i)=>`<button class="preview-card ${page===i?'current':''}" data-page="${i}" aria-label="编辑第 ${i+1} 页，第 ${Math.floor(i/state.copies)+1} 条记录，第 ${i%state.copies+1} 份"><canvas style="aspect-ratio:${state.width}/${state.height}" aria-hidden="true"></canvas><span>第 ${i+1} 页<small>记录 ${Math.floor(i/state.copies)+1}${state.copies>1?` · ${i%state.copies+1}/${state.copies} 份`:''}</small></span></button>`).join('');
 if(!model.rows.length){grid.innerHTML='<p class="empty">应用表格后，这里会显示所有输出页。</p>';return;}
 observer=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;const card=entry.target,index=Number(card.dataset.page);drawLabel(card.querySelector('canvas'),model,model.rows[index],220/state.width);observer.unobserve(card);}},{root,rootMargin:'160px'});
 grid.querySelectorAll('.preview-card').forEach(card=>observer.observe(card));
}
function draw(){
 const model=toModel(state);page=Math.max(0,Math.min(page,model.rows.length-1));
 $('#mode-edit').classList.toggle('active',!batch);$('#mode-batch').classList.toggle('active',batch);
 $('#mode-edit').setAttribute('aria-pressed',String(!batch));$('#mode-batch').setAttribute('aria-pressed',String(batch));
 $('#edit-stage').hidden=batch;$('#batch-stage').hidden=!batch;
 $('#count').textContent=`${state.rows.length} 条 × ${state.copies} 份 = ${model.rows.length} 页`;
 $('#export').textContent=`导出 PDF · ${model.rows.length} 页`;
 const scale=Math.min(8,600/state.width);
 boxes=drawLabel($('#canvas'),model,model.rows[page]||{},scale);
 Object.assign($('#paper').style,{width:`${state.width*scale}px`,height:`${state.height*scale}px`});
 const box=boxes.find(b=>b.id===selected);
 $('#selection').style.display=box?'block':'none';
 if(box){Object.assign($('#selection').style,{left:`${box.x*scale}px`,top:`${box.y*scale}px`,width:`${box.width*scale}px`,height:`${box.height*scale}px`});if($('#x'))$('#x').value=Number(box.x.toFixed(2));if($('#y'))$('#y').value=Number(box.y.toFixed(2));}
 $('#editing-page').textContent=model.rows.length?`当前编辑第 ${page+1} 页 · 第 ${Math.floor(page/state.copies)+1} 条记录 · 同一排版应用于所有页面`:'请先应用数据表格';
 if(batch)paintGrid(model);else observer?.disconnect();
 persist();
}
function renderTable(){
 const names=state.fields.map(f=>f.name);
 $('#row-count').textContent=`${state.rows.length} 行`;
 $('#data-table').innerHTML=`<table><thead><tr><th>#</th>${names.map(n=>`<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>${state.rows.map((row,i)=>`<tr data-record="${i}" tabindex="0" aria-label="编辑第 ${i+1} 条记录的排版"><th>${i+1}</th>${names.map(name=>`<td>${esc(row[name]??'')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function renderProperties(){
 const f=field();
 $('#properties').innerHTML=f?`<div class="selected-title">正在编辑：<strong>${esc(f.name)}</strong></div><div class="property-row">
 <label class="font-property">字体<select id="font"><option value="sans">黑体</option><option value="serif">宋体</option><option value="chillkai">寒蝉正楷</option><option value="kai">霞鹜文楷</option></select></label>
 <label>字号 · pt<input id="size" type="number" min="4" max="100" value="${f.size}"></label>
 <label>X · mm<input id="x" type="number" min="0" step="0.5" value="${f.x}"></label>
 <label>Y · mm<input id="y" type="number" min="0" step="0.5" value="${f.y}"></label>
 <label>文本宽 · mm<input id="width" type="number" min="1" step="0.5" value="${f.width}"></label>
 <label class="toggle"><input id="bold" type="checkbox" ${f.bold?'checked':''} ${!['sans','serif'].includes(f.font)?'disabled':''}>加粗</label>
 <label class="color-property">文字颜色<input id="color" type="color" value="${f.color}"></label><label class="hex-property">色值<input id="color-hex" value="${f.color}" maxlength="7" spellcheck="false"></label></div>
 <div class="alignment-row"><span>相对整张纸对齐</span><label>水平<select id="h-align"><option value="free">自由定位</option><option value="left">居左</option><option value="center">居中</option><option value="right">居右</option></select></label><label>垂直<select id="v-align"><option value="free">自由定位</option><option value="top">居上</option><option value="center">垂直居中</option><option value="bottom">居下</option></select></label></div>`:'<p class="hint">请先应用带表头的表格。</p>';
 if(!f)return;
 $('#font').value=f.font;
 $('#x').disabled=!!f.hAlign&&f.hAlign!=='free';$('#y').disabled=!!f.vAlign&&f.vAlign!=='free';
 for(const [id,key] of [['h-align','hAlign'],['v-align','vAlign']]){
  $('#'+id).value=f[key]||'free';$('#'+id).onchange=e=>{const box=boxes.find(b=>b.id===selected);if(box){f.x=box.x;f.y=Math.max(0,box.y);}f[key]=e.target.value;if(key==='hAlign'&&f[key]!=='free')f.textAlign=f[key];renderProperties();draw();};
 }
 for(const key of ['font','size','x','y','width','bold'])$('#'+key).onchange=e=>{
  let value=e.target.type==='checkbox'?e.target.checked:e.target.type==='number'?Number(e.target.value):e.target.value;
  if(typeof value==='number'){if(!Number.isFinite(value))return;const ranges={size:[4,100],x:[0,state.width-f.width],y:[0,state.height-1],width:[1,state.width-f.x]};value=Math.max(ranges[key][0],Math.min(ranges[key][1],value));}
  f[key]=value;if(!['sans','serif'].includes(f.font))f.bold=false;renderProperties();draw();
 };
 $('#color').oninput=e=>{f.color=e.target.value;$('#color-hex').value=f.color;draw();};
 $('#color-hex').onchange=e=>{if(!/^#[0-9a-f]{6}$/i.test(e.target.value)){e.target.value=f.color;return status('颜色格式应为 #RRGGBB，例如 #CC2233');}f.color=e.target.value;$('#color').value=f.color;draw();};
}
function render(){
 $('#paper-width').value=state.width;$('#paper-height').value=state.height;$('#copies').value=state.copies;
 $('#field-count').textContent=`${state.fields.length} 个`;
 $('#fields').innerHTML=state.fields.map(f=>`<button data-field-id="${esc(f.id)}" class="${selected===f.id?'selected':''}">${esc(f.name)}</button>`).join('');
 renderProperties();renderTable();draw();
}

$('#table-input').value=formatTable(state.fields.map(f=>f.name),state.rows);
$('#apply-table').onclick=()=>{
 try{const parsed=parseTable($('#table-input').value);const next=applyTable(state,parsed);validate(toModel(next,true));state=next;if(!state.fields.some(f=>f.id===selected))selected=state.fields[0]?.id;page=0;batch=true;$('#table-error').textContent='';render();status(`已应用 ${state.rows.length} 行、${state.fields.length} 个字段；每行数据保持配套。`);}catch(e){$('#table-error').textContent=e.message;status('表格未应用，原有数据保持不变。');}
};
$('#table-input').oninput=()=>{$('#table-error').textContent='';};
$('#fields').onclick=e=>{const button=e.target.closest('[data-field-id]');if(button){selected=button.dataset.fieldId;batch=false;render();}};
function editRecord(target){const row=target.closest('[data-record]');if(row){page=Number(row.dataset.record)*state.copies;batch=false;draw();}}
$('#data-table').onclick=e=>editRecord(e.target);$('#data-table').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();editRecord(e.target);}};
$('#preview-grid').onclick=e=>{const card=e.target.closest('[data-page]');if(card){page=Number(card.dataset.page);batch=false;draw();}};
$('#mode-edit').onclick=()=>{batch=false;draw();};$('#mode-batch').onclick=()=>{batch=true;draw();};
$('#copies').onchange=e=>{const value=Number(e.target.value);if(!Number.isInteger(value)||value<1||value>100||value*state.rows.length>1000){e.target.value=state.copies;return status('重复次数需为 1–100 的整数，输出总页数不超过 1000 页。');}const record=Math.floor(page/state.copies);state.copies=value;page=record*value;draw();status(`每条记录连续输出 ${value} 页，所有字段会一起重复。`);};
for(const [id,key] of [['paper-width','width'],['paper-height','height']])$('#'+id).onchange=e=>{const value=Number(e.target.value);if(!Number.isFinite(value)||value<10||value>300){status('纸张宽高范围：10–300 mm');render();return;}state[key]=value;state.fields.forEach(f=>{f.x=Math.min(f.x,state.width-1);f.y=Math.min(f.y,state.height-1);f.width=Math.min(f.width,state.width-f.x);});render();};

$('#canvas').onpointerdown=e=>{
 const rect=e.target.getBoundingClientRect(),scale=rect.width/state.width,x=(e.clientX-rect.left)/scale,y=(e.clientY-rect.top)/scale;
 const box=[...boxes].reverse().find(b=>x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height);if(!box)return;
 selected=box.id;render();drag={x,y,ox:box.x,oy:box.y,moved:false};e.target.setPointerCapture(e.pointerId);
};
$('#canvas').onpointermove=e=>{
 if(!drag)return;const rect=e.target.getBoundingClientRect(),scale=rect.width/state.width,dx=(e.clientX-rect.left)/scale-drag.x,dy=(e.clientY-rect.top)/scale-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)*scale<2)return;const f=field();
 if(!drag.moved){if(f.hAlign&&f.hAlign!=='free')f.textAlign=f.hAlign;f.hAlign='free';f.vAlign='free';drag.moved=true;renderProperties();}
 f.x=Math.round(Math.max(0,Math.min(state.width-f.width,drag.ox+dx))*10)/10;f.y=Math.round(Math.max(0,Math.min(state.height-1,drag.oy+dy))*10)/10;draw();
};
$('#canvas').onpointerup=$('#canvas').onpointercancel=()=>{if(drag){drag=null;renderProperties();draw();}};

$('#export').onclick=async()=>{
 if(!ready||busy)return;busy=true;$('#export').disabled=true;
 try{const model=structuredClone(toModel(state,true));validate(model);status(`正在生成 ${model.rows.length} 页 PDF…`);const bytes=await generatePDF(model,n=>status(`正在生成 ${n} / ${model.rows.length} 页…`));const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),link=document.createElement('a');link.href=url;link.download='标签.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status(`已导出 ${model.rows.length} 页 · ${(bytes.length/1024).toFixed(1)} KB · 矢量文字 PDF。打印请选择“实际大小 / 100%”。`);}catch(e){status(e.message);}finally{busy=false;$('#export').disabled=!ready;}
};
render();loadFonts().then(()=>{ready=true;$('#export').disabled=false;draw();status(notice||'字体已就绪 · 支持寒蝉正楷、文字颜色和按行绑定的 Excel 数据。');}).catch(()=>status('字体加载失败，请刷新后重试。'));
