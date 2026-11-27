import { DurableObject } from 'cloudflare:workers';
import { validBoard } from '../public/engine.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  const match=url.pathname.match(/^\/api\/room\/([a-f0-9]{32})$/);
  if(match){
   if(request.headers.get('Origin')!==url.origin)return json({error:'Origin denied'},403);
   if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket required'},426);
   return env.ROOMS.get(env.ROOMS.idFromName(match[1])).fetch(request);
  }
  if(url.pathname.startsWith('/api/'))return json({error:'Not found'},404);
  return env.ASSETS.fetch(request);
 }
};
export class CircuitRoom extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.ctx=ctx;}
 async fetch(){
  if(this.ctx.getWebSockets().length>=8)return json({error:'Room full'},429);
  const pair=new WebSocketPair();
  this.ctx.acceptWebSocket(pair[1]);
  const state=await this.ctx.storage.get('state')??{parts:[],revision:0};
  pair[1].send(JSON.stringify({type:'state',...state}));
  return new Response(null,{status:101,webSocket:pair[0]});
 }
 async webSocketMessage(ws,message){
  if(typeof message!=='string'||message.length>10000)return;
  let data;try{data=JSON.parse(message)}catch{return;}
  if(data?.type!=='board'||!validBoard(data.parts))return;
  const previous=await this.ctx.storage.get('state')??{parts:[],revision:0};
  if(data.revision!==previous.revision){ws.send(JSON.stringify({type:'state',...previous,conflict:true}));return;}
  const state={parts:data.parts.map(({id,type,x,y,r,l,on})=>({id,type,x,y,r,l,on})),revision:previous.revision+1};
  await this.ctx.storage.put('state',state);
  for(const client of this.ctx.getWebSockets())try{client.send(JSON.stringify({type:'state',...state}))}catch{}
 }
 webSocketClose(ws,code){try{ws.close(code===1006?1000:code,'Closed')}catch{}}
 webSocketError(ws){try{ws.close(1011,'Connection error')}catch{}}
}
