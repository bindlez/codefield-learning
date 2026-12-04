import test from 'node:test';
import assert from 'node:assert/strict';
import {createEditJournal} from '../src/edit-journal.js';
test('command checkpoints undo and redo a whole-file AI edit',()=>{
 const journal=createEditJournal();journal.record('before','after');
 assert.equal(journal.undo('after'),'before');assert.equal(journal.redo('before'),'after');
});
test('undo never erases subsequent unmatched user edits',()=>{
 const journal=createEditJournal();journal.record('before','after');
 assert.equal(journal.undo('after user typed'),null);assert.equal(journal.undo('after'),'before');
});
test('checkpoints are bounded and new commands invalidate redo',()=>{
 const journal=createEditJournal(2);journal.record('0','1');journal.record('1','2');journal.record('2','3');
 assert.equal(journal.undo('3'),'2');assert.equal(journal.undo('2'),'1');assert.equal(journal.undo('1'),null);
 journal.record('1','new');assert.equal(journal.redo('1'),null);journal.reset();assert.equal(journal.undo('new'),null);
});
