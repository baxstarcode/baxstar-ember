import test from "node:test";
import assert from "node:assert/strict";
import {matchGuide} from "./skipper-guide.mjs";
import worker from "./cloudflare-worker.js";

const url="https://ember-claude-proxy.brady-9d1.workers.dev/services/skipper-guide/v1";
const algo={name:"ECDSA",namedCurve:"P-256"};
const keys=await crypto.subtle.generateKey(algo,true,["sign","verify"]);
const verifier=Buffer.from(await crypto.subtle.exportKey("spki",keys.publicKey)).toString("base64");
const now=Date.now();
const query={question:"How do I read fish finder arcs?",product:"guided",lastCardId:""};
async function signed(payload=query,changed=payload,extra={}) {
 const input="skipper-guide-v1\n"+now+"\n"+JSON.stringify(payload);
 const sig=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},keys.privateKey,new TextEncoder().encode(input));
 const body=JSON.stringify(changed);
 return new Request(url,{method:"POST",body,headers:{"Content-Length":String(Buffer.byteLength(body)),
  "Content-Type":"application/json","X-Skipper-Time":String(now),"X-Skipper-Signature":Buffer.from(sig).toString("base64"),...extra}});
}
test("Worker refuses unsigned and wrong-key requests without entering private routes",async()=>{
 let calls=0;
 for(const req of [new Request(url),new Request(url,{method:"POST"}),await signed(),new Request(url+"?a=1",{method:"POST"})]) {
  const res=await worker.fetch(req,{ANTHROPIC_API_KEY:"fixture"},null,{fetch:()=>{calls++}});
  assert.equal(res.status,404);
 }
 assert.equal(calls,0);
});
test("Signature binds the body and deadline. Browser requests and injected options are refused",async()=>{
 let calls=0;
 for(const [req,time,status] of [[await signed(query,{...query,product:"ice"}),now,404],
  [await signed(),now+20001,404],[await signed(query,query,{Origin:"https://ember.baxstarfishing.com"}),now,404],
  [await signed({...query,tools:[]}),now,400],[await signed({...query,question:"me@example.com"}),now,400]]){
  assert.equal((await matchGuide(req,"fixture",()=>{calls++},time,verifier)).status,status);
 }
 assert.equal(calls,0);
});
test("Only guide IDs leave the dedicated service, never provider output",async()=>{
 let sent;
 for(const [question,model] of [[query.question,"sonnet"],["Compare fishing techniques","opus"]]){
  const res=await matchGuide(await signed({...query,question}),"fixture",(url,options)=>{
   sent={url,...options};return Response.json({content:[{type:"text",text:"[0]"}],extra:"private"});
  },now,verifier);
  assert.deepEqual(await res.json(),{ids:["about-baxstar"]});
  assert.equal(sent.redirect,"manual");assert.equal(sent.url,"https://api.anthropic.com/v1/messages");
  const data=JSON.parse(sent.body);
  assert.equal(sent.headers["x-api-key"],"fixture");assert.ok(data.model.includes(model));
  assert.equal(data.output_config.effort,"medium");assert.equal(data.tools,undefined);
  assert.equal(data.mcp_servers,undefined);assert.equal(data.messages.length,1);
 }
 for(const text of ["[9000]","[] and a link","[0,1,2]","I booked it"]){
  const res=await matchGuide(await signed(),"fixture",()=>Response.json({content:[{type:"text",text}]}),now,verifier);
  assert.ok(!res.ok);assert.deepEqual(await res.json(),{});
 }
});

test("A streamed signed request needs no Content-Length and redirects never expose content",async()=>{
 const req=await signed();
 req.headers.delete("Content-Length");
 const result=await matchGuide(req,"fixture",()=>Response.redirect("https://other.test"),now,verifier);
 assert.equal(result.status,502);
 assert.deepEqual(await result.json(),{status:302});
 const long=await signed({...query,question:"a".repeat(13000)});
 long.headers.delete("Content-Length");
 assert.equal((await matchGuide(long,"fixture",()=>{throw Error()},now,verifier)).status,404);
});

const chat={...query,mode:"answer",notes:["Fishing electronics help show depth."],context:"",research:false};
const dnr="https://www.dnr.state.mn.us/fishing/index.html";
const evidence={type:"web_search_tool_result",content:[{type:"web_search_result",url:dnr}]};
const cited={type:"text",text:"Check the lake's listing.",citations:[{type:"web_search_result_location",url:dnr}]};
async function turn(input,content,inspect=()=>{},stop_reason="end_turn"){
 return matchGuide(await signed(input),"fixture",async (url,o)=>{
  inspect(JSON.parse(o.body));
  return Response.json({content,stop_reason});
 },now,verifier);
}
test("Skipper composes original replies with bounded search and no private connectors",async()=>{
 let sent;
 const text="Read the top of the arch for the fish’s shallowest point.";
 const r=await turn(chat,[{type:"text",text}],body=>{sent=body});
 assert.deepEqual(await r.json(),{answer:text,links:[]});
 assert.deepEqual(sent.tools.map(t=>t.name),["web_search"]);
 assert.equal(sent.tools[0].max_uses,2);
 assert.equal(sent.mcp_servers,undefined);
 assert.ok(sent.messages[0].content.includes(chat.notes[0]));
 assert.equal((await turn({...chat,question:"What is your cancellation policy?"},[])).status,400);
 assert.equal((await turn({...chat,context:"My name is Test"},[])).status,400);
 assert.equal((await turn({...chat,tools:[]},[])).status,400);
});
test("Require native, matching sources for searches. No raw tool blocks or fake citations",async()=>{
 const input={...chat,research:true,question:"What are current walleye regulations?"};
 const r=await turn(input,[{type:"text",text:"Searching..."},evidence,cited]);
 assert.deepEqual(await r.json(),{answer:cited.text,links:[dnr]});
 for(const blocks of [[cited],[evidence,{type:"text",text:"Guess."}],[{type:"web_search_tool_result",content:{error_code:"unavailable"}},cited],
  [evidence,{...cited,citations:[{type:"web_search_result_location",url:"https://example.org"}]}]]){
  assert.equal((await turn(input,blocks)).status,424);
 }
 for(const url of ["javascript:eval()","https://localhost","https://user:pwd@example.org","https://example.org/"]){
  const blocks=JSON.parse(JSON.stringify([evidence,cited]).replaceAll(dnr,url));
  assert.equal((await turn(input,blocks)).status,424);
 }
 assert.equal((await turn(chat,[cited],undefined,"pause_turn")).status,502);
 assert.equal((await turn(chat,[{type:"text",text:"Visit https://example.org"}])).status,502);
});

test("Opener dates require a government citation, even with a matching third-party result",async()=>{
 const input={...chat,research:true,question:"When is the Minnesota walleye opener?"};
 const blocks=JSON.parse(JSON.stringify([evidence,cited]).replaceAll(dnr,"https://www.somefishingblog.com/dates"));
 let body;
 assert.equal((await turn(input,blocks,b=>{body=b})).status,424);
 assert.ok(body.tools[0].allowed_domains.includes("dnr.state.mn.us"));
 assert.equal(body.tools[0].blocked_domains,undefined);
 assert.equal((await turn(input,[evidence,cited])).status,200);
});

test("Skipper voice accepts only signed speech and pins Will",async()=>{
 const item={mode:'speech',text:'Hi, I’m Skipper. How can I help?'};
 let count=0;
 const run=req=>matchGuide(req,null,async(u,o)=>{
  count++;
  assert.ok(u.includes('elevenlabs.io/v1/text-to-speech/bIHbv24MWmeRgasZH58o?'));
  assert.equal(o.headers['xi-api-key'],'speech-fixture');
  assert.equal(JSON.parse(o.body).text,item.text);
  assert.equal(o.redirect,'manual');
  return new Response('audio',{headers:{'Content-Type':'audio/mpeg'}});
 },now,verifier,'speech-fixture');
 assert.equal((await run(await signed(item,{...item,text:'tampered'}))).status,404);
 assert.equal((await run(await signed({...item,voice:'arbitrary'}))).status,400);
 assert.equal((await run(await signed(item))).status,200);
 assert.equal(count,1);
});
