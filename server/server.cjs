'use strict';
const http=require('node:http'),https=require('node:https'),fs=require('node:fs'),crypto=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws');
const rooms=new Map(),maxRooms=16,MAX_EDITS=40000;
const valid=(v,max)=>Number.isFinite(v)&&Math.abs(v)<max;
const integer=(v,max)=>Number.isInteger(v)&&Math.abs(v)<max;
function createRelay(options={}){
 const tls=options.tls;
 const handler=(req,res)=>{res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end('Stonewake LAN relay. Connect from the game.\n')};
 const server=tls?https.createServer(tls,handler):http.createServer(handler);
 const wss=new WebSocketServer({server,maxPayload:8192,perMessageDeflate:false});
 function send(ws,data){if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<1024*1024)ws.send(JSON.stringify(data))}
 function broadcast(room,data,except){for(let ws of room.players.keys())if(ws!==except)send(ws,data)}
 function leave(ws){let room=ws.room;if(!room)return;room.players.delete(ws);broadcast(room,{t:'leave',id:ws.id});ws.room=null}
 wss.on('connection',ws=>{
  if(wss.clients.size>48){ws.close(1013,'Relay full');return}
  ws.id=crypto.randomBytes(8).toString('hex');ws.room=null;ws.messages=0;ws.last=Date.now();
  const joinTimer=setTimeout(()=>{if(!ws.room)ws.close(1008,'Join required')},10000);
  ws.on('message',raw=>{
   let now=Date.now();if(now-ws.last>1000){ws.last=now;ws.messages=0}if(++ws.messages>150){ws.close(1008,'Rate limit');return}
   let m;try{m=JSON.parse(raw.toString())}catch{return}
   if(!m||typeof m!=='object')return;
   if(m.t==='join'&&!ws.room){
    if(typeof m.room!=='string'||!/^[a-zA-Z0-9_-]{1,24}$/.test(m.room))return ws.close(1008,'Invalid room');
    let room=rooms.get(m.room);if(!room){if(rooms.size>=maxRooms)return ws.close(1013,'Room limit');room={seed:integer(m.seed,2147483647)?m.seed:38429,players:new Map(),edits:new Map()};rooms.set(m.room,room)}
    if(room.players.size>=8)return ws.close(1013,'Room full');
    clearTimeout(joinTimer);ws.room=room;room.players.set(ws,null);
    send(ws,{t:'welcome',id:ws.id,seed:room.seed,players:[...room.players].filter(([a,b])=>b&&a!==ws).map(([a,b])=>({id:a.id,...b}))});
    let batch=[];for(let [key,b] of room.edits){batch.push([key,b]);if(batch.length===300){send(ws,{t:'edits',edits:batch});batch=[]}}if(batch.length)send(ws,{t:'edits',edits:batch});send(ws,{t:'ready'});
    return;
   }
   let room=ws.room;if(!room)return;
   if(m.t==='pos'&&valid(m.x,1e6)&&valid(m.z,1e6)&&valid(m.y,150)&&valid(m.yaw,1e6)){
    const pos={x:m.x,y:m.y,z:m.z,yaw:m.yaw};room.players.set(ws,pos);broadcast(room,{t:'pos',id:ws.id,...pos},ws);
   }else if(m.t==='edit'&&integer(m.x,1e6)&&integer(m.z,1e6)&&Number.isInteger(m.y)&&m.y>0&&m.y<96&&Number.isInteger(m.b)&&m.b>=0&&m.b<=54){
    let key=m.x+','+m.y+','+m.z;if(room.edits.size>=MAX_EDITS&&!room.edits.has(key)){send(ws,{t:'error',message:'Room edit limit'});return}room.edits.set(key,m.b);broadcast(room,{t:'edit',x:m.x,y:m.y,z:m.z,b:m.b},ws)
   }
  });
  ws.on('close',()=>{clearTimeout(joinTimer);leave(ws)});ws.on('error',()=>{});
 });
 server.on('close',()=>{for(let ws of wss.clients)ws.terminate();wss.close()});
 return {server,wss};
}
if(require.main===module){
 let tls=process.env.STONEWAKE_TLS_KEY&&process.env.STONEWAKE_TLS_CERT?{key:fs.readFileSync(process.env.STONEWAKE_TLS_KEY),cert:fs.readFileSync(process.env.STONEWAKE_TLS_CERT)}:null;
 let {server}=createRelay({tls});server.listen(Number(process.env.PORT)||8787,process.env.HOST||'0.0.0.0',()=>console.log('Stonewake relay listening on '+(tls?'wss':'ws')+' port '+server.address().port+' — trusted LAN only; no accounts or authentication.'));
}
module.exports={createRelay};
