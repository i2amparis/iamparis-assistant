import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { loopbackArgs } from './launch_hybrid.mjs';

test('options force local host',()=>{
  const cb=()=>{};assert.deepEqual(loopbackArgs([{port:3014,host:'0.0.0.0',backlog:50},cb]),[{port:3014,host:'127.0.0.1',backlog:50},cb]);
});
test('positional signatures',()=>{
  const cb=()=>{};assert.deepEqual(loopbackArgs([3014,undefined,cb]),[{port:3014,host:'127.0.0.1'},cb]);assert.deepEqual(loopbackArgs([3014,'::',20,cb]),[{port:3014,host:'127.0.0.1',backlog:20},cb]);
});
test('reject other ports and sockets',()=>{
  for(const a of [[8000],[{port:3015}],[{port:3014,path:'/tmp/socket'}],[{port:3014,fd:3}],['/tmp/socket']])assert.throws(()=>loopbackArgs(a));
});
test('real loopback socket',async()=>{
  const s=net.createServer();await new Promise((resolve,reject)=>{s.once('error',reject);s.listen(...loopbackArgs([{port:0,host:'0.0.0.0'},resolve],0))});
  try{assert.equal(s.address().address,'127.0.0.1');assert.ok(s.address().port>0)}finally{await new Promise(resolve=>s.close(resolve))}
});
