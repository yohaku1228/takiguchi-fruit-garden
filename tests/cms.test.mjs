import test from 'node:test';import assert from 'node:assert/strict';
import {cookie,authorized,password,loginChallenge,csrfToken,trustedMutation} from '../lib/auth.js';
import {onRequest,validPath} from '../functions/api/cms.js';
import {onRequest as admin} from '../functions/admin/[[path]].js';
const env={ADMIN_PASSWORD:'unit-test-password-only',SESSION_SECRET:'unit-test-secret-32-characters-long',GITHUB_TOKEN:'mock-not-a-real-token'};
const url='https://garden.example';
test('signed sessions, tampering, logout/password change',async()=>{
 assert.equal(await password(env,env.ADMIN_PASSWORD),true);assert.equal(await password(env,'wrong'),false);
 const c=(await cookie(env)).split(';')[0];const req=new Request(url,{headers:{cookie:c}});assert.equal(await authorized(req,env),true);
 assert.equal(await authorized(new Request(url,{headers:{cookie:c+'x'}}),env),false);
 assert.equal(await authorized(req,{...env,ADMIN_PASSWORD:'a-different-password'}),false);
});
test('public callers cannot read or write CMS',async()=>{for(const method of ['GET','PUT']){const r=await onRequest({env,request:new Request(url+'/api/cms?path=content/site.json',{method})});assert.equal(r.status,401)}});
test('admin login and CSRF rejection',async()=>{
 assert.equal((await admin({env,request:new Request(url+'/admin/')})).status,200);
 const challenge=await loginChallenge(env);const csrfCookie=challenge.cookie.split(';')[0];
 const req=new Request(url+'/admin/login',{method:'POST',headers:{origin:'https://evil.example',cookie:csrfCookie},body:new URLSearchParams({password:env.ADMIN_PASSWORD,csrf:challenge.token})});assert.equal((await admin({env,request:req})).status,401);
 for(const origin of [url,'null']){const login=new Request(url+'/admin/login',{method:'POST',headers:{origin,cookie:csrfCookie},body:new URLSearchParams({password:env.ADMIN_PASSWORD,csrf:challenge.token})});const result=await admin({env,request:login});assert.equal(result.status,303);assert.match(result.headers.get('set-cookie'),/HttpOnly/)}
 const missing=new Request(url+'/admin/login',{method:'POST',headers:{origin:'null',cookie:csrfCookie},body:new URLSearchParams({password:env.ADMIN_PASSWORD})});assert.equal((await admin({env,request:missing})).status,401);
});

test('opaque-origin requests require session-bound CSRF proof',async()=>{
 const c=(await cookie(env)).split(';')[0];const req=new Request(url,{headers:{cookie:c,origin:'null'}});const token=await csrfToken(req,env);
 assert.equal(await trustedMutation(req,env),false);assert.equal(await trustedMutation(req,env,token),true);
 assert.equal(await trustedMutation(new Request(url,{headers:{cookie:c,origin:'https://evil.example'}}),env,token),false);
 const other=(await cookie(env)).split(';')[0];assert.equal(await trustedMutation(new Request(url,{headers:{cookie:other,origin:'null'}}),env,token),false);
});
test('paths are confined to approved content/image files',()=>{assert.equal(validPath('content/posts/2026-12-04-note.json'),true);for(const p of ['../password','content/../site.json','assets/uploads/a.svg','package.json','content/posts/x/y.json'])assert.equal(validPath(p),false)});
test('save UTF-8, optimistic concurrency, invalid image, CSRF',async()=>{
 const c=(await cookie(env)).split(';')[0];const original=globalThis.fetch;let sent;
 const req=body=>new Request(url+'/api/cms',{method:'PUT',headers:{cookie:c,origin:url,'Content-Type':'application/json'},body:JSON.stringify(body)});
 try{globalThis.fetch=async(u,options)=>{sent=JSON.parse(options.body);return Response.json({content:{sha:'new'},commit:{sha:'commit'}})};
 let r=await onRequest({env,request:req({path:'content/site.json',sha:'previous',content:{headline:'旬の果物'}})});assert.equal(r.status,200);assert.equal(sent.sha,'previous');assert.equal(JSON.parse(Buffer.from(sent.content,'base64').toString()).headline,'旬の果物');
 globalThis.fetch=async()=>new Response('',{status:409});r=await onRequest({env,request:req({path:'content/site.json',sha:'old',content:{}})});assert.equal(r.status,409);
 r=await onRequest({env,request:req({path:'assets/uploads/a.png',base64:btoa('<svg>bad</svg>')})});assert.equal(r.status,400);
 const bad=new Request(url+'/api/cms',{method:'PUT',headers:{cookie:c,origin:'https://evil.example'}});assert.equal((await onRequest({env,request:bad})).status,403);
 }finally{globalThis.fetch=original}
});
test('product variants accept integer yen and reject malformed prices before GitHub writes',async()=>{
 const c=(await cookie(env)).split(';')[0];const original=globalThis.fetch;let writes=0;
 const base={products:[{id:'1',name:'さくらんぼ',status:'販売中',variants:[{name:'500g',price:3500,status:'販売中'},{name:'1kg',price:6000,status:'予約受付中'}]}]};
 const req=content=>new Request(url+'/api/cms',{method:'PUT',headers:{cookie:c,origin:url,'Content-Type':'application/json'},body:JSON.stringify({path:'content/products.json',sha:'old',content})});
 try{globalThis.fetch=async(u,options)=>{writes++;const data=JSON.parse(Buffer.from(JSON.parse(options.body).content,'base64').toString());assert.equal(data.products[0].variants[1].price,6000);return Response.json({content:{sha:'new'},commit:{sha:'commit'}})};
 assert.equal((await onRequest({env,request:req(base)})).status,200);assert.equal(writes,1);
 for(const price of [-1,3.5,'3500',null,100000000]){const data=structuredClone(base);data.products[0].variants[0].price=price;assert.equal((await onRequest({env,request:req(data)})).status,400)}
 const data=structuredClone(base);data.products[0].variants[0].name='';assert.equal((await onRequest({env,request:req(data)})).status,400);assert.equal(writes,1);
 }finally{globalThis.fetch=original}
});

