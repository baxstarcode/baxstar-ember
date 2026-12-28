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
 const long=await signed({...query,question:"a".repeat(4096)});
 long.headers.delete("Content-Length");
 assert.equal((await matchGuide(long,"fixture",()=>{throw Error()},now,verifier)).status,404);
});
