export async function onRequest({request,env}){
 const fail=status=>new Response(null,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 const path=new URL(request.url).pathname;if(!/^\/assets\/uploads\/[a-z0-9-]+\.(jpg|png|webp)$/.test(path))return fail(404);
 if(!['GET','HEAD'].includes(request.method))return fail(405);
 const repo=(env.GITHUB_REPO||'yohaku1228/takiguchi-fruit-garden').trim(),branch=(env.GITHUB_BRANCH||'main').trim();
 if(!env.GITHUB_TOKEN||!/^\w[\w.-]*\/[\w.-]+$/.test(repo))return fail(503);
 try{
  const key=new Request(new URL(path,request.url).href),cache=globalThis.caches?.default,hit=await cache?.match(key);if(hit)return new Response(request.method==='HEAD'?null:hit.body,{headers:hit.headers});
  const r=await fetch('https://api.github.com/repos/'+repo+'/contents'+path+'?ref='+encodeURIComponent(branch),{headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github.raw+json','Cache-Control':'no-cache','User-Agent':'Takiguchi-Public-Image'},cache:'no-store'});if(!r.ok)return fail(r.status===404?404:503);
  const bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length>5000000)return fail(413);
  const ext=path.split('.').pop(),mime={jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[ext];
  const magic=ext==='jpg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:ext==='png'?[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP';if(!magic)return fail(415);
  const response=new Response(bytes,{headers:{'Content-Type':mime,'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});if(cache)await cache.put(key,response.clone());return request.method==='HEAD'?new Response(null,{headers:response.headers}):response;
 }catch{return fail(503)}
}

