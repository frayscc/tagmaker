import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTable,formatTable} from '../src/table-data.js';
import {simpleInitial,normalizeState,applyTable,toModel} from '../src/simple-model.js';
test('Excel rows preserve empty cells, leading zeroes and exact name/ID pairs',()=>{
 const table=parseTable('姓名\t学号\r\n张三\t0001\r\n李四\t\r\n王五\t0003\r\n');
 assert.deepEqual(table.rows,[{姓名:'张三',学号:'0001'},{姓名:'李四',学号:''},{姓名:'王五',学号:'0003'}]);
});
test('quoted Excel cells preserve embedded line breaks, tabs and doubled quotes',()=>{
 const input='姓名\t备注\n张三\t"第一行\n第二行"\n李四\t"有\t制表符和""引号"""';
 const parsed=parseTable(input);assert.equal(parsed.rows[0].备注,'第一行\n第二行');assert.equal(parsed.rows[1].备注,'有\t制表符和"引号"');assert.deepEqual(parseTable(formatTable(parsed.headers,parsed.rows)),parsed);
 assert.equal(parseTable('备注\r\n"第一行\r\n第二行"').rows[0].备注,'第一行\n第二行');
});
test('reject malformed headers, incomplete rectangular selections and unclosed quotes',()=>{
 for(const input of ['姓名\t姓名\n张三\t001','姓名\t\n张三\t001','姓名\t学号\n张三','姓名\n"张三'])assert.throws(()=>parseTable(input));
});
test('applying table keeps same-name styling; repeated pages repeat the whole record',()=>{
 let s=normalizeState(simpleInitial());s.fields[0].name='姓名';s.rows=s.rows.map(row=>({姓名:row.内容}));s.fields[0].color='#cc2233';s.fields[0].font='chillkai';s.copies=3;
 s=applyTable(s,parseTable('姓名\t学号\n张三\t0001\n李四\t\n王五\t0003'));
 const m=toModel(s,true);assert.equal(m.rows.length,9);assert.deepEqual(m.rows.slice(0,3),Array(3).fill({姓名:'张三',学号:'0001'}));assert.deepEqual(m.rows.slice(3,6),Array(3).fill({姓名:'李四',学号:''}));assert.equal(m.rows[8].学号,'0003');assert.equal(m.elements[0].color,'#cc2233');assert.equal(m.elements[0].font,'chillkai');assert.equal(s.rows.length,3);
});
test('repetitions survive reload without exponential duplication and are bounded',()=>{
 let s=normalizeState(simpleInitial());s.copies=3;const restored=normalizeState(JSON.parse(JSON.stringify(s)));assert.equal(restored.rows.length,3);assert.equal(toModel(restored).rows.length,9);assert.throws(()=>toModel({...s,copies:1.5},true));assert.throws(()=>toModel({...s,rows:Array(500).fill({姓名:'甲'})},true));
});
