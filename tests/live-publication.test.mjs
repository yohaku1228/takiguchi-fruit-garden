import test from 'node:test';import assert from 'node:assert/strict';
import {onRequest as content} from '../functions/content/[[path]].js';
import {onRequest as image} from '../functions/assets/uploads/[[path]].js';
const env={GITHUB_TOKEN:'unit-test-token',GITHUB_REPO:'test/garden'};
const url='https://garden.example';const encoded=(value,sha='hash')=>Response.json({sha,content:Buffer.from(JSON.stringify(value)).toString('base64')});
test('published feed is fresh and paginated, drafts/private fields never appear',async()=>{
 const original=globalThis.fetch;let published=true;try{globalThis.fetch=async(u,options)=>{assert.equal(options.cache,'no-store');if(u.includes('/posts?'))return Response.json([{type:'file',name:'2026-live.json'},{type:'file',name:'2026-draft.json'}]);if(u.includes('2026-draft'))return encoded({published:false,title:'PRIVATE DRAFT',body:'PRIVATE BODY'});return encoded({published,title:'農園のお知らせ',date:'2026-12-04',body:'本文',internal:'PRIVATE'},'latest')};
 let r=await content({request:new Request(url+'/content/news.json'),env});assert.equal(r.headers.get('Cache-Control'),'no-store');let d=await r.json();assert.equal(d.posts.length,1);assert.equal(d.posts[0].source_sha,'latest');assert(!JSON.stringify(d).includes('PRIVATE'));assert.equal(d.nextCursor,null);
 published=false;r=await content({request:new Request(url+'/content/news.json'),env});assert.deepEqual((await r.json()).posts,[]);
 assert.equal((await content({request:new Request(url+'/content/news.json?cursor=../private'),env})).status,400);
 globalThis.fetch=async(u)=>u.includes('/posts?')?Response.json(Array.from({length:21},(_,i)=>({type:'file',name:'post-'+String(i).padStart(2,'0')+'.json'}))):encoded({published:true,title:'記事',date:'2026-12-04',body:'本文'});
 d=await(await content({request:new Request(url+'/content/news.json'),env})).json();assert.equal(d.posts.length,20);assert.equal(d.nextCursor,'20');d=await(await content({request:new Request(url+'/content/news.json?cursor=20'),env})).json();assert.equal(d.posts.length,1);assert.equal(d.nextCursor,null);
 }finally{globalThis.fetch=original}
});
test('site/products bypass any old edge cache and always return no-store with exact file SHA',async()=>{
 const fetchBefore=globalThis.fetch,cacheBefore=globalThis.caches;try{let touched=false;globalThis.caches={default:{match:async()=>{touched=true;return Response.json({theme:'old'})}}};globalThis.fetch=async()=>encoded({theme:'cherry'},'fresh');const r=await content({request:new Request(url+'/content/site.json'),env});assert.equal((await r.json()).theme,'cherry');assert.equal(r.headers.get('X-Content-SHA'),'fresh');assert.equal(r.headers.get('CDN-Cache-Control'),'no-store');assert.equal(touched,false)}finally{globalThis.fetch=fetchBefore;globalThis.caches=cacheBefore}
});
test('new uploaded images can be fetched immediately, MIME checked, secret paths rejected',async()=>{
 const before=globalThis.fetch;try{const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9p0AAAAASUVORK5CYII=','base64');globalThis.fetch=async(u,options)=>{assert.equal(options.headers.Accept,'application/vnd.github.raw+json');return new Response(png)};let r=await image({request:new Request(url+'/assets/uploads/new-photo.png'),env});assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'image/png');assert.deepEqual(Buffer.from(await r.arrayBuffer()),png);
 r=await image({request:new Request(url+'/assets/uploads/new-photo.svg'),env});assert.equal(r.status,404);
 r=await image({request:new Request(url+'/assets/uploads/new-photo.png',{method:'POST'}),env});assert.equal(r.status,405);
 globalThis.fetch=async()=>new Response('not an image');assert.equal((await image({request:new Request(url+'/assets/uploads/new-photo.png'),env})).status,415);
 globalThis.fetch=async()=>new Response('',{status:404});r=await image({request:new Request(url+'/assets/uploads/not-yet.png'),env});assert.equal(r.status,404);assert.equal(r.headers.get('Cache-Control'),'no-store');
 }finally{globalThis.fetch=before}
});

