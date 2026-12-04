const publicHeaders={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
// Only these two deliberately public documents are available. Draft articles and CMS APIs stay private.
export async function onRequest({request,env,next}){
 const path=new URL(request.url).pathname;
 if(!['/content/site.json','/content/products.json'].includes(path))return next();
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:publicHeaders});
 const repo=(env.GITHUB_REPO||'yohaku1228/takiguchi-fruit-garden').trim(),branch=(env.GITHUB_BRANCH||'main').trim();
 if(!env.GITHUB_TOKEN||!/^\w[\w.-]*\/[\w.-]+$/.test(repo))return new Response(JSON.stringify({error:'公開データを取得できません。'}),{status:503,headers:publicHeaders});
 const cache=globalThis.caches?.default,key=new Request(new URL(path,request.url).href);
 const hit=await cache?.match(key);if(hit){const h=new Headers(hit.headers);h.set('Cache-Control','no-store');return new Response(request.method==='HEAD'?null:hit.body,{headers:h})}
 try{
  const r=await fetch('https://api.github.com/repos/'+repo+'/contents'+path+'?ref='+encodeURIComponent(branch),{headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json','User-Agent':'Takiguchi-Public-Content'},cache:'no-store'});
  if(!r.ok)throw Error('upstream');const file=await r.json();const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));
  const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
  const productKeys=['id','name','image','description','season','status'],variantKeys=['id','name','image','variety','weight','quantity','price','status','shipping','storage','gift'];
  const body=path.endsWith('site.json')?pick(data,['kicker','headline','intro','hero_image','notice','theme']):{products:data.products.map(p=>({...pick(p,productKeys),...(Array.isArray(p.variants)?{variants:p.variants.map(v=>pick(v,variantKeys))}:{})}))};
  const response=new Response(JSON.stringify(body),{headers:{...publicHeaders,'X-Content-SHA':file.sha}});
  if(cache){const cached=response.clone();cached.headers.set('Cache-Control','public, max-age=5');await cache.put(key,cached)}
  return request.method==='HEAD'?new Response(null,{headers:response.headers}):response;
 }catch{return new Response(JSON.stringify({error:'最新の公開内容を読み込めませんでした。少し待って再読み込みしてください。'}),{status:503,headers:publicHeaders})}
}

