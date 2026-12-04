import test from 'node:test';
import assert from 'node:assert/strict';
import {filterCatalog} from '../app/catalog.js';

const questions = [
  {id:'1',number:1,title:'Two Sum',slug:'two-sum',difficulty:'Easy',tags:[{name:'Array',slug:'array'},{name:'Hash Table',slug:'hash-table'}]},
  {id:'3',number:3,title:'Longest Substring Without Repeating Characters',slug:'longest-substring-without-repeating-characters',difficulty:'Medium',tags:[{name:'Hash Table',slug:'hash-table'},{name:'Sliding Window',slug:'sliding-window'}]},
  {id:'4',number:4,title:'Median of Two Sorted Arrays',slug:'median-of-two-sorted-arrays',difficulty:'Hard',tags:[{name:'Array',slug:'array'},{name:'Binary Search',slug:'binary-search'}]}
];

test('catalog search matches titles as well as slugs', () => {
  assert.deepEqual(filterCatalog(questions,{query:'median'}).questions.map(item=>item.slug),['median-of-two-sorted-arrays']);
  assert.deepEqual(filterCatalog(questions,{query:'two sum'}).questions.map(item=>item.slug),['two-sum']);
});

test('catalog type search matches tag slugs and names', () => {
  assert.deepEqual(filterCatalog(questions,{tag:'hash-table'}).questions.map(item=>item.slug),['two-sum','longest-substring-without-repeating-characters']);
  assert.deepEqual(filterCatalog(questions,{query:'array'}).questions.map(item=>item.slug),['two-sum','median-of-two-sorted-arrays']);
  assert.deepEqual(filterCatalog(questions,{query:'binary search'}).questions.map(item=>item.slug),['median-of-two-sorted-arrays']);
});
