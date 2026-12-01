import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roomAction} from '../server/rooms.js';
test('cooperative room shares a board and passes the keyboard after examples pass',()=>{
 const host=roomAction({action:'create',mode:'coop',problem:'two-sum',language:'javascript',source:'starter',minutes:15,name:'Host'});
 const guest=roomAction({action:'join',room:host.room,name:'Guest'});
 roomAction({action:'start',room:host.room,key:host.key});
 const edit=roomAction({action:'edit',room:host.room,key:host.key,revision:0,text:'solution'});
 roomAction({action:'score',room:host.room,key:host.key,revision:edit.board.revision,pass:2,total:2});
 const passed=roomAction({action:'pen',room:host.room,key:host.key});
 assert.equal(passed.board.writer,guest.index);
 const updated=roomAction({action:'edit',room:host.room,key:guest.key,revision:passed.board.revision,text:'improved'});
 assert.equal(updated.board.text,'improved');
});
