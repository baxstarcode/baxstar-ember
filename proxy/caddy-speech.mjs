// Caddy can speak a validated reply, never choose a voice, URL or model.
import {consume} from './caddy-answer.mjs';
const will='bIHbv24MWmeRgasZH58o';
const greeting='Hi, I’m Caddy. What can I help you with?';
const fail=status=>new Response(null,{status,headers:{'cache-control':'no-store'}});

export async function caddySpeech(request,db,key,send,now){
  if(!key||!db||request.method!=='POST'||request.headers.has('origin')||request.headers.has('cookie'))return fail(404);
  try{
    let text;
    // Render the bundled welcome once for this release. No user input.
    if(request.headers.get('x-caddy-render')==='welcome-will-v1'&&!request.body){
      const row=await db.prepare("INSERT OR IGNORE INTO daily_usage(kind,day,used) VALUES ('welcome-will','v1',1) RETURNING used").first();
      if(!row)return fail(404);
      text=greeting;
    }else{
      const data=await consume(request,db,now);
      if(!data||data.kind!=='speech'||typeof data.text!=='string'||!data.text.trim()||data.text.length>1200)return fail(404);
      text=data.text;
    }
    const res=await send('https://api.elevenlabs.io/v1/text-to-speech/'+will+'?output_format=mp3_44100_128',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(10000),
      headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/mpeg'},
      body:JSON.stringify({text,model_id:'eleven_flash_v2_5',voice_settings:{stability:0.44,similarity_boost:0.75,speed:1.0}})
    });
    if(res.status!==200||res.headers.get('content-type')?.split(';')[0]!=='audio/mpeg'){
      await res.body?.cancel();
      return fail(502);
    }
    return new Response(res.body,{headers:{'content-type':'audio/mpeg','cache-control':'no-store','x-caddy-voice':'Will'}});
  }catch{return fail(502);}
}
