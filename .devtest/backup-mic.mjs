import {chromium} from './console-browser.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ember-mic-'));
const sample=path.join(dir,'input.wav');
execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','sine=frequency=580:duration=1','-af','apad=pad_dur=4','-ar','44100',sample]);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+sample]});
const base='https://ember.baxstarfishing.com';
try{
for(const mode of ['native','empty','cancel','denied','conversation']){
 const c=await browser.newContext({permissions:['microphone'],viewport:{width:mode==='native'?1440:390,height:850},reducedMotion:'reduce'});
 const page=await c.newPage(),posts=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(mode=>{
   window.tracks=[];
   const media=navigator.mediaDevices,get=media.getUserMedia.bind(media);
   media.getUserMedia=async o=>{const s=await get(o);tracks.push(...s.getAudioTracks());return s};
   if(mode!=='native') window.SpeechRecognition=class{
     start(){setTimeout(()=>mode==='empty'?this.onend?.():this.onerror?.({error:mode==='denied'?'not-allowed':'network'}),30)}
     abort(){queueMicrotask(()=>this.onend?.())}
   };
 },mode);
 await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==base)return r.abort();
   if(u.pathname.startsWith('/api/')){
     if(u.pathname==='/api/voice/transcribe'){
       const body=r.request().postDataJSON(); posts.push(body);
       return r.fulfill({json:{text:mode==='conversation'&&posts.length===1?'Tell me something useful.':'Stop.'}});
     }
     if(u.pathname==='/api/messages'){
       return r.fulfill({json:{model:'claude-sonnet-5-6',content:[{type:'text',text:'Your voice is connected.'}],stop_reason:'end_turn'}});
     }
     if(u.pathname==='/api/tts'||u.pathname==='/api/voice/speak'){
       return r.fulfill({path:sample,contentType:'audio/wav'});
     }
     return r.fulfill({json:{}});
   }
   const file=path.resolve('dist','.'+(u.pathname==='/'?'/index.html':u.pathname));
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort();
 });
 await page.goto(base,{waitUntil:'domcontentloaded'});
 const talk=page.getByRole('button',{name:'Talk to Ember',exact:true});
 await talk.click({timeout:15000});
 try{
  if(mode==='denied') await page.getByText(/Microphone permission was denied/).first().waitFor({timeout:4000});
  else {
   await page.getByText(/Ember will transcribe/).first().waitFor({timeout:9000});
   if(mode==='cancel')await page.getByRole('button',{name:'Stop voice',exact:true}).click();
   else await page.getByText(/Voice stopped/).first().waitFor({timeout:24000});
  }
  await page.waitForTimeout(400);
  assert.equal(posts.length,mode==='conversation'?2:['native','empty'].includes(mode)?1:0);
  assert.equal(await page.evaluate(()=>tracks.every(t=>t.readyState==='ended')),true);
  if(mode==='denied')assert.equal(await page.evaluate(()=>tracks.length),0);
  if(posts.length){
    const data=Buffer.from(posts[0].audio,'base64');
    assert.ok(data.length>1000);
    const raw=execFileSync('ffmpeg',['-loglevel','error','-i','pipe:0','-f','s16le','pipe:1'],{input:data});
    assert.ok(raw.some(v=>v!==0));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',mode,posts.length,posts[0]?.mime);
 }catch(e){console.log(mode,await page.locator('.foreground-voice').innerText(),errors,posts.length);throw e}
 await c.close();
}
}finally{await browser.close();fs.rmSync(dir,{recursive:true})}
