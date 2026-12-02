import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,validate,substitute,wrapText} from '../src/model.js';
test('example is valid and placeholders preserve multiline text',()=>{const m=validate(initial());assert.equal(substitute('{{规格}} / {{不存在}}',m.rows[0]),'云南 · 水洗处理\n净含量 200g / ');});
test('wrap respects explicit empty lines and unicode characters',()=>{const ctx={measureText:s=>({width:[...s].length})};assert.deepEqual(wrapText(ctx,'中文测试\n\nABC',2),['中文','测试','','AB','C']);});
test('rejects invalid template bounds, duplicate fields, corrupt elements',()=>{const m=initial();assert.throws(()=>validate({...m,width:0}));assert.throws(()=>validate({...m,fields:['重复','重复']}));assert.throws(()=>validate({...m,rows:[null]}));m.elements[0].width=100;assert.throws(()=>validate(m));});
