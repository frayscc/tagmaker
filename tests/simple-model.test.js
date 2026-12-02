import {test} from 'node:test';
import assert from 'node:assert/strict';
import {simpleInitial,newField,toModel} from '../src/simple-model.js';
test('one field with fifty entries produces fifty rows and one layout element',()=>{const state=simpleInitial();state.fields[0].values=Array.from({length:50},(_,i)=>`记录${i+1}`).join('\n');state.fields[0].size=24;state.fields[0].x=8;const m=toModel(state,true);assert.equal(m.rows.length,50);assert.equal(m.elements.length,1);assert.equal(m.rows[49]['内容'],'记录50');assert.equal(m.elements[0].size,24);assert.equal(m.elements[0].x,8);});
test('fields pair by row; one constant repeats, unequal lists are rejected',()=>{const s=simpleInitial();s.fields.push({...newField('班级'),values:'一年级'});assert.equal(toModel(s,true).rows[2]['班级'],'一年级');s.fields[1].values='一班\n二班';assert.throws(()=>toModel(s,true),/班级/);});
