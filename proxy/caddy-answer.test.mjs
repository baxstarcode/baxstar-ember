import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import worker from './cloudflare-worker.js';
const url='https://ember-claude-proxy.brady-9d1.workers.dev/services/caddy-answer/v1';
const db=new DatabaseSync(':memory:');
db.exec("CREATE TABLE daily_usage(kind TEXT, day TEXT, used INTEGER, PRIMARY KEY(kind,day)); INSERT INTO daily_usage VALUES('answer','2026-01-01',2)");
const env={ANTHROPIC_API_KEY:'fixture',CADDY_USAGE:{prepare:sql=>({bind:(...v)=>({first:()=>db.prepare(sql).get(...v)})})}};
const now=Date.now();
const question='How can I improve my putting?';
const sent=[];
let content=[{type:'text',text:'Practice starting the ball on line with a gate of two tees.'}];
function ticket(q=question,ttl=30000,extra={}){
  const nonce=randomBytes(32).toString('hex');
  const body=JSON.stringify({question:q,history:[],web:true,...extra});
  const kind='ticket:'+createHash('sha256').update('caddy-v1\n'+nonce+'\n'+body).digest('hex');
  db.prepare("INSERT INTO daily_usage VALUES(?,'once',?)").run(kind,now+ttl);
  return {method:'POST',body,headers:{'content-type':'application/json','x-caddy-ticket':nonce}};
}
function run(init,config=env,path=url){
 return worker.fetch(new Request(path,init),config,{},{
  now:()=>now,fetch:async(u,opts)=>{
   assert.equal(u,'https://api.anthropic.com/v1/messages');
   assert.equal(opts.headers['x-api-key'],'fixture');
   assert.equal(opts.redirect,'manual');
   sent.push(JSON.parse(opts.body));
   return Response.json({stop_reason:'end_turn',content});
  }
 });
}
test('one request consumes one body-bound ticket, no browser or private route',async()=>{
 const good=ticket();
 for(const req of [undefined,ticket(question,-10),{...good,body:good.body+' '},
    {...good,headers:{...good.headers,origin:'https://www.lakesgolfsim.com'}},
    {...good,headers:{...good.headers,cookie:'anything'}},{...good,body:'x'.repeat(8200)}]){
   assert.equal((await run(req)).status,404);
 }
 assert.equal((await run(good,{})).status,404);
 assert.equal((await run(good,env,url+'?bad')).status,404);
 assert.equal((await run(good,env,new URL('/api/messages',url))).status,404);
 assert.equal((await run(ticket('My password is private'))).status,400);
 assert.equal((await run(ticket(question,30000,{tools:[]}))).status,400);
 assert.equal(sent.length,0);
 const both=await Promise.all([run(good),run(good)]);
 assert.deepEqual(both.map(r=>r.status).sort(),[200,404]);
 assert.equal(sent.length,1);
 assert.equal(sent[0].model,'claude-sonnet-5-6');
 assert.equal(sent[0].output_config.effort,'medium');
 assert.deepEqual(sent[0].tools.map(t=>t.name),['web_search']);
 assert.equal(db.prepare("SELECT used FROM daily_usage WHERE kind='answer'").get().used,2);
});
test('search needs a result cited by the final answer, with no invented price or booking',async()=>{
 const q='Compare the current PGA rankings';
 assert.equal((await run(ticket(q))).status,424);
 assert.equal(sent.at(-1).model,'claude-opus-5-6');
 const source='https://www.pgatour.com/stats';
 content=[{type:'text',text:'Checking...'},
 {type:'web_search_tool_result',content:[{type:'web_search_result',url:source}]},
 {type:'text',text:'The rankings changed today.',citations:[{type:'web_search_result_location',url:'https://example.com'}]}];
 assert.equal((await run(ticket(q))).status,424);
 content[2].citations[0].url=source;
 assert.deepEqual(await (await run(ticket(q))).json(),{answer:content[2].text,sources:[{url:source}]});
 for(const text of ['Booked you for $40.','Your reservation is confirmed.','NONE']){
  content=[{type:'text',text}];
  assert.equal((await run(ticket())).status,422);
 }
});
test('speech requires a consumed Caddy ticket, uses Will and allows a single fixed greeting',async()=>{
 const path=url.replace('caddy-answer','caddy-speech');
 const dbEnv={ELEVENLABS_API_KEY:'fixture',CADDY_USAGE:{prepare:sql=>({
   first:()=>db.prepare(sql).get(),bind:(...v)=>({first:()=>db.prepare(sql).get(...v)})})}};
 const calls=[];
 const speak=init=>worker.fetch(new Request(path,init),dbEnv,{},{
  now:()=>now,fetch:async(u,o)=>{
   assert.match(u,/^https:\/\/api.elevenlabs.io\/v1\/text-to-speech\/bIHbv24MWmeRgasZH58o\?/);
   assert.equal(o.headers['xi-api-key'],'fixture');
   calls.push(JSON.parse(o.body).text);
   return new Response('fixture',{headers:{'content-type':'audio/mpeg'}});
  }});
 const render={method:'POST',headers:{'x-caddy-render':'welcome-will-v1'}};
 assert.equal((await speak({...render,body:'arbitrary'})).status,404);
 assert.equal((await speak({...render,body:''})).status,200);
 assert.equal((await speak(render)).status,409);
 assert.equal((await speak(ticket())).status,404);
 const init=ticket(undefined,30000,{kind:'speech',text:'Practice your putting.'});
 assert.equal((await speak(init)).status,200);
 assert.equal((await speak(init)).status,404);
 assert.deepEqual(calls,['Hi, I’m Caddy. What can I help you with?','Practice your putting.']);
});
