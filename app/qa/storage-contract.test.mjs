import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
// Compile the dependency-free TypeScript port using the project's pinned compiler.
const source=await readFile(new URL('../src/shared/storage-contract.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
const {readStored,writeStored,withStorageRollback}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'));
const number=v=>typeof v==='number'&&Number.isFinite(v);
function memory(entries=[]){
 const map=new Map(entries);
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),map};
}
test('storage reads distinguish absent, malformed and valid values',()=>{
 const s=memory([['valid','0'],['bad','{'],['wrong','"text"']]);
 assert.equal(readStored(s,'valid',JSON.parse,number,7),0);
 for(const key of ['absent','bad','wrong'])assert.equal(readStored(s,key,JSON.parse,number,7),7);
 assert.equal(readStored({getItem(){throw Error('unavailable')}},'x',JSON.parse,number,7),7);
});
test('storage validates before encoding and writes only the requested key',()=>{
 const s=memory([['untouched','keep']]);
 assert.throws(()=>writeStored(s,'x','bad',number,()=>assert.fail('invalid value encoded')),/Invalid stored value/);
 assert.throws(()=>writeStored(s,'x',1,number,()=>{throw Error('encoder')}),/encoder/);
 assert.equal(s.getItem('x'),null);
 writeStored(s,'x',42,number,String);
 assert.equal(s.getItem('x'),'42');assert.equal(s.getItem('untouched'),'keep');
});
test('write failures propagate without reporting success',()=>{
 assert.throws(()=>writeStored({setItem(){throw Error('quota')}},'x',1,number,String),/quota/);
});
test('rollback restores changed and removed records and removes newly inserted keys',()=>{
 const s=memory([['a','old'],['b','old-b'],['unrelated','keep']]);
 assert.throws(()=>withStorageRollback(s,['a','b','new','a'],()=>{
  s.setItem('a','new');s.removeItem('b');s.setItem('new','insert');throw Error('quota');
 }),/restore-failed/);
 assert.equal(s.getItem('a'),'old');assert.equal(s.getItem('b'),'old-b');assert.equal(s.getItem('new'),null);assert.equal(s.getItem('unrelated'),'keep');
});
test('successful mutation retains all changes and unrelated records',()=>{
 const s=memory([['a','old'],['other','keep']]);
 withStorageRollback(s,['a','b'],()=>{s.setItem('a','new');s.setItem('b','new-b')});
 assert.equal(s.getItem('a'),'new');assert.equal(s.getItem('b'),'new-b');assert.equal(s.getItem('other'),'keep');
});
test('rollback continues after compensation failure and reports incomplete recovery',()=>{
 const s=memory([['a','old'],['b','old']]);
 const set=s.setItem;
 assert.throws(()=>withStorageRollback(s,['a','b'],()=>{
  set('a','new');set('b','new');
  s.setItem=(k,v)=>{if(k==='a')throw Error('quota');set(k,v)};
  throw Error('failure');
 }),/rollback-incomplete/);
 assert.equal(s.getItem('a'),'new');assert.equal(s.getItem('b'),'old');
});
test('snapshot failure does not start mutation',()=>{
 assert.throws(()=>withStorageRollback({getItem(){throw Error('unavailable')},setItem(){},removeItem(){}},['x'],()=>assert.fail('mutation started')),/unavailable/);
});
