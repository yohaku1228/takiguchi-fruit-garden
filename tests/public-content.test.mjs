import test from 'node:test';import assert from 'node:assert/strict';
import {onRequest} from '../functions/content/[[path]].js';
const env={GITHUB_TOKEN:'not-a-real-secret',GITHUB_REPO:'yohaku1228/takiguchi-fruit-garden'};
const req=p=>new Request('https://garden.example'+p);
const upstream=(content,sha)=>Response.json({sha,content:Buffer.from(JSON.stringify(content)).toString('base64')});
test('public content uses latest GitHub data without a new deployment and whitelists public fields',async()=>{
 const original=globalThis.fetch;let current={theme:'pear',headline:'旬の果物',privateSetting:'hidden'};
 try{globalThis.fetch=async(url,options)=>{assert.match(url,/\/contents\/content\/site.json/);assert.equal(options.headers.Authorization,'Bearer '+env.GITHUB_TOKEN);return upstream(current,current.theme)};
 let r=await onRequest({request:req('/content/site.json'),env});assert.equal(r.headers.get('X-Content-SHA'),'pear');assert.equal(r.headers.get('Cache-Control'),'no-store');assert.deepEqual(await r.json(),{headline:'旬の果物',theme:'pear'});
 current.theme='cherry';r=await onRequest({request:req('/content/site.json'),env});assert.equal((await r.json()).theme,'cherry');
 globalThis.fetch=async()=>upstream({products:[{id:'1',name:'さくらんぼ',status:'今季終了',internal:'private',variants:[{name:'500g',price:3500,status:'今季終了',internal:'private'}]}]},'new');r=await onRequest({request:req('/content/products.json'),env});const p=await r.json();assert.equal(p.products[0].status,'今季終了');assert.equal(p.products[0].variants[0].price,3500);assert(!JSON.stringify(p).includes('private'));
 }finally{globalThis.fetch=original}
});
test('public reader cannot expose draft posts, credentials or write data; upstream failure is explicit',async()=>{
 const original=globalThis.fetch;try{let calls=0;globalThis.fetch=async()=>{calls++;return new Response('secret upstream message',{status:403})};
 for(const path of ['/content/posts/draft.json','/content/news.json','/content/.dev.vars']){const r=await onRequest({request:req(path),env,next:()=>new Response('static',{status:404})});assert.equal(r.status,404)}assert.equal(calls,0);
 let r=await onRequest({request:new Request('https://garden.example/content/site.json',{method:'POST'}),env});assert.equal(r.status,405);assert.equal(calls,0);
 r=await onRequest({request:req('/content/site.json'),env});assert.equal(r.status,503);assert(!(await r.text()).includes('secret'));assert.equal(calls,1);
 }finally{globalThis.fetch=original}
});

