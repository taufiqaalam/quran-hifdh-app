// Exercise the built local Next server using an isolated fake Supabase server.
// No real Supabase project or OpenAI credential is used.
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const alice='11111111-1111-4111-8111-111111111111';
const bob='22222222-2222-4222-8222-222222222222';
let quota='deny', reservations=0;
const mock=http.createServer((req,res)=>{
 res.setHeader('Content-Type','application/json');
 if(req.url.startsWith('/auth/v1/user')){
  const id={'Bearer local-alice':alice,'Bearer local-bob':bob}[req.headers.authorization];
  if(!id){res.statusCode=401;return res.end(JSON.stringify({message:'Invalid JWT'}));}
  return res.end(JSON.stringify({id,aud:'authenticated',role:'authenticated',email:'test@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}));
 }
 if(req.url.startsWith('/rest/v1/rpc/reserve_transcription_quota')){
  reservations++; req.resume();
  if(quota==='error'){res.statusCode=503;return res.end(JSON.stringify({message:'mock failure'}));}
  return res.end(JSON.stringify(quota==='deny'?false:'malformed'));
 }
 res.statusCode=404; res.end('{}');
});
mock.listen(Number(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).port),'127.0.0.1'); await once(mock,'listening');
const probe=http.createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;await new Promise(r=>probe.close(r));
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{stdio:'inherit',env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:`http://127.0.0.1:${mock.address().port}`,NEXT_PUBLIC_SUPABASE_ANON_KEY:'test-anon-not-real',SUPABASE_SERVICE_ROLE_KEY:'test-service-not-real',OPENAI_API_KEY:'test-not-real'}});
const base=`http://127.0.0.1:${port}`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function call(path,expected,{token,body,method='GET'}={}){
 const headers=token?{Authorization:`Bearer ${token}`}:{ };let payload=body;
 if(body&&!(body instanceof FormData)){headers['Content-Type']='application/json';payload=JSON.stringify(body);}
 const res=await fetch(base+path,{method,headers,body:payload,signal:AbortSignal.timeout(10000)});
 const text=await res.text(); assert.equal(res.status,expected,`${method} ${path}: ${text.slice(0,250)}`); return text;
}
try{
 let ready=false;
 for(let i=0;i<60;i++){if(child.exitCode!==null)throw Error('Next server exited');try{await fetch(base+'/api/progress',{signal:AbortSignal.timeout(1000)});ready=true;break;}catch{await wait(500);}}
 assert.equal(ready,true,'local server ready');
 await call('/api/progress',401);
 await call('/api/progress',401,{token:'invalid'});
 await call('/api/progress?userId='+bob,403,{token:'local-alice'});
 await call('/api/progress',403,{method:'POST',token:'local-alice',body:{userId:bob,surahId:1,ayahNumber:1}});
 await call('/api/progress',400,{method:'POST',token:'local-alice',body:{surahId:1,ayahNumber:1,accuracy:101}});
 await call('/api/progress',200,{method:'POST',token:'local-alice',body:{surahId:1,ayahNumber:1,accuracy:90}});
 const mine=JSON.parse(await call('/api/progress',200,{token:'local-alice'}));
 assert.equal(mine.progress[0].userId,alice); assert.equal(mine.progress[0].accuracy,90);
 const theirs=JSON.parse(await call('/api/progress',200,{token:'local-bob'}));assert.equal(theirs.progress.length,0);
 await call('/api/progress?action=export&userId='+alice,403,{token:'local-bob'});
 const audio=()=>{const f=new FormData();f.set('audio',new Blob([new Uint8Array(1024)],{type:'audio/webm'}),'test.webm');return f;};
 await call('/api/transcribe',401,{method:'POST',body:audio()});assert.equal(reservations,0);
 await call('/api/transcribe',400,{method:'POST',token:'local-alice',body:new FormData()});assert.equal(reservations,0);
 await call('/api/transcribe',429,{method:'POST',token:'local-alice',body:audio()});assert.equal(reservations,1);
 quota='error';await call('/api/transcribe',503,{method:'POST',token:'local-alice',body:audio()});assert.equal(reservations,2);
 quota='malformed';await call('/api/transcribe',503,{method:'POST',token:'local-alice',body:audio()});assert.equal(reservations,3);
 console.log('PASS: local HTTP authentication, ownership, validation, quota-denial and fail-closed checks');
}finally{child.kill('SIGTERM');mock.close();setTimeout(()=>{child.kill('SIGKILL');mock.closeAllConnections();},2000).unref();}
