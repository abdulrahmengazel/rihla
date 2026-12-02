import test from 'node:test';
import assert from 'node:assert/strict';
import {validateOfficialVerseSequence as validate} from '../src/quran/mushaf-official-validation.ts';
const counts=[7,286,200];
const w=(key,position,kind='word')=>({key,position,kind});
const check=words=>validate(words,counts);
test('accepts page starting or ending within a verse',()=>check([w('2:255',12),w('2:255',13)]));
test('accepts consecutive verses',()=>check([w('1:1',1),w('1:1',2,'end'),w('1:2',1)]));
test('accepts canonical chapter transition',()=>check([w('1:7',4,'end'),w('2:1',1)]));
for(const [name,words] of [
 ['empty',[]],
 ['invalid chapter',[w('4:1',1)]],
 ['invalid verse',[w('1:8',1)]],
 ['noncanonical key',[w('01:1',1)]],
 ['duplicate word',[w('1:1',1),w('1:1',1)]],
 ['skipped word',[w('1:1',1),w('1:1',3)]],
 ['word after end',[w('1:1',1,'end'),w('1:1',2)]],
 ['missing end',[w('1:1',1),w('1:2',1)]],
 ['skipped verse',[w('1:1',1,'end'),w('1:3',1)]],
 ['invalid new verse position',[w('1:1',1,'end'),w('1:2',2)]],
 ['invalid kind',[w('1:1',1,'header')]],
 ['invalid position',[w('1:1',0)]]
])test('rejects '+name,()=>assert.throws(()=>check(words)));
