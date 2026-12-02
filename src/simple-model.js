export const valuesOf=field=>field.values.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
export function newField(name,index=0){return {id:crypto.randomUUID(),name,values:'',x:5,y:Math.min(5+index*10,30),width:50,font:'sans',size:18,bold:false,hAlign:'free',vAlign:'free',color:'#182e28'};}
export function simpleInitial(){return {width:60,height:40,fields:[{...newField('内容'),values:'示例 A\n示例 B\n示例 C',y:12}]};}
export function toModel(state,strict=false){
  if(Array.isArray(state.rows)){
    const copies=state.copies??1;
    if(!Number.isInteger(copies)||copies<1||copies>100)throw Error('每页重复次数必须是 1–100 的整数');
    if(strict&&(!state.fields.length||!state.rows.length))throw Error('请先粘贴带表头和数据行的表格');
    if(state.rows.length*copies>1000)throw Error('包含重复份数后，最多生成 1000 页');
    return {name:'标签',width:state.width,height:state.height,fields:state.fields.map(f=>f.name),rows:state.rows.flatMap(row=>Array.from({length:copies},()=>({...row}))),elements:state.fields.map(f=>({...f,text:`{{${f.name}}}`,color:f.color||'#182e28',align:f.hAlign&&f.hAlign!=='free'?f.hAlign:f.textAlign||'left',lineHeight:1.4}))};
  }
  const lists=state.fields.map(valuesOf),count=Math.max(0,...lists.map(l=>l.length));
  if(strict){if(!state.fields.length)throw Error('请先添加一个字段');if(!count)throw Error('请填写字段的内容列表');for(let i=0;i<lists.length;i++)if(lists[i].length!==count&&lists[i].length!==1)throw Error(`“${state.fields[i].name}”有 ${lists[i].length} 项，请填写 ${count} 项；只填一项则每页重复。`);if(count>1000)throw Error('一次最多生成 1000 页');}
  return {name:'标签',width:state.width,height:state.height,fields:state.fields.map(f=>f.name),rows:Array.from({length:count},(_,i)=>Object.fromEntries(state.fields.map((f,j)=>[f.name,lists[j].length===1?lists[j][0]:lists[j][i]||'']))),elements:state.fields.map(f=>({...f,text:`{{${f.name}}}`,color:'#182e28',align:f.hAlign&&f.hAlign!=='free'?f.hAlign:f.textAlign||'left',lineHeight:1.4}))};
}
export function normalizeState(state){
  const model=toModel(state);
  return {...state,copies:state.copies??1,rows:Array.isArray(state.rows)?state.rows:model.rows,fields:state.fields.map(f=>({...f,color:f.color||'#182e28'}))};
}
export function applyTable(state,table){
  const fields=table.headers.map((name,i)=>{const old=state.fields.find(f=>f.name===name);if(old)return {...old};const f=newField(name,i);f.x=Math.min(f.x,state.width-1);f.y=Math.min(f.y,state.height-1);f.width=Math.min(f.width,state.width-f.x);return f;});
  const next={...state,fields,rows:table.rows};toModel(next,true);return next;
}
