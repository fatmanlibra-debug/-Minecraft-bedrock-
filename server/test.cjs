'use strict';
const assert=require('node:assert/strict'),{WebSocket}=require('ws'),{createRelay}=require('./server.cjs');
const {server,wss}=createRelay();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='ws://127.0.0.1:'+server.address().port;
 async function client(room,seed){let ws=new WebSocket(url),messages=[];ws.on('message',b=>messages.push(JSON.parse(b)));await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)});ws.send(JSON.stringify({t:'join',room,seed}));await until(()=>messages.some(m=>m.t==='ready'));return {ws,messages}}
 async function until(f){for(let i=0;i<100;i++){if(f())return;await wait(20)}throw Error('Timed out')}
 const a=await client('test',1729),b=await client('test',9000);assert.equal(b.messages.find(m=>m.t==='welcome').seed,1729);
 a.ws.send(JSON.stringify({t:'pos',x:64,y:48,z:64,yaw:1}));await until(()=>b.messages.some(m=>m.t==='pos'));
 a.ws.send(JSON.stringify({t:'edit',x:-17,y:25,z:8,b:11}));await until(()=>b.messages.some(m=>m.t==='edit'&&m.b===11));
 let c=await client('test',1);assert.ok(c.messages.some(m=>m.t==='edits'&&m.edits.some(([key,b])=>key==='-17,25,8'&&b===11)));
 a.ws.send(JSON.stringify({t:'edit',x:1,y:0,z:1,b:11}));await wait(100);assert.ok(!b.messages.some(m=>m.t==='edit'&&m.y===0));
 for(let v of [a,b,c])v.ws.terminate();console.log('PASS: relay join, shared seed, position broadcast, block edits, late join and invalid edit rejection');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(let ws of wss.clients)ws.terminate();server.close()});
