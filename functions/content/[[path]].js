const publicHeaders={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const decode=file=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
export async function onRequest({request,env,next}){
 const u=new URL(request.url),path=u.pathname;
 if(!['/content/site.json','/content/products.json','/content/news.json'].includes(path))return next();
 const respond=(body,status=200,extra={})=>new Response(request.method==='HEAD'?null:JSON.stringify(body),{status,headers:{...publicHeaders,...extra}});
 if(!['GET','HEAD'].includes(request.method))return respond({error:'Method not allowed'},405);
 const repo=(env.GITHUB_REPO||'yohaku1228/takiguchi-fruit-garden').trim(),branch=(env.GITHUB_BRANCH||'main').trim();
 if(!env.GITHUB_TOKEN||!/^\w[\w.-]*\/[\w.-]+$/.test(repo))return respond({error:'公開データを取得できません。'},503);
 const get=async file=>fetch('https://api.github.com/repos/'+repo+'/contents/'+file+'?ref='+encodeURIComponent(branch),{headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json','Cache-Control':'no-cache','User-Agent':'Takiguchi-Public-Content'},cache:'no-store'});
 try{
  if(path==='/content/news.json'){
   const cursor=u.searchParams.get('cursor')||'0';if(!/^\d{1,6}$/.test(cursor))return respond({error:'Invalid cursor'},400);
   const listing=await get('content/posts');if(listing.status===404)return respond({posts:[],nextCursor:null});if(!listing.ok)throw Error('upstream');
   const files=(await listing.json()).filter(f=>f.type==='file'&&/^[a-z0-9-]{1,100}\.json$/.test(f.name)).sort((a,b)=>b.name.localeCompare(a.name));
   const offset=Number(cursor),page=files.slice(offset,offset+20);
   const posts=(await Promise.all(page.map(async file=>{const r=await get('content/posts/'+file.name);if(!r.ok)throw Error('upstream');const raw=await r.json(),p=decode(raw);if(p.published!==true)return null;return {...pick(p,['title','date','image','body']),slug:file.name.slice(0,-5),source_sha:raw.sha}}))).filter(Boolean);
   return respond({posts,nextCursor:offset+20<files.length?String(offset+20):null});
  }
  const r=await get(path.slice(1));if(!r.ok)throw Error('upstream');const file=await r.json(),data=decode(file);
  const productKeys=['id','name','image','description','season','status'],variantKeys=['id','name','image','price','status','shipping','storage','gift'];
  const body=path.endsWith('site.json')?pick(data,['kicker','headline','intro','hero_image','notice','theme']):{products:data.products.map(p=>({...pick(p,productKeys),...(Array.isArray(p.variants)?{variants:p.variants.map(v=>pick(v,variantKeys))}:{})}))};
  return respond(body,200,{'X-Content-SHA':file.sha});
 }catch{return respond({error:'最新の公開内容を読み込めませんでした。少し待って再読み込みしてください。'},503)}
}

