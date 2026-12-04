import {headers,authorized,trustedMutation} from '../../lib/auth.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json'}});
export function validPath(path){return ['content/site.json','content/products.json'].includes(path)||/^content\/posts\/[a-z0-9-]{1,100}\.json$/.test(path)||/^assets\/uploads\/[a-z0-9-]+\.(jpg|png|webp)$/.test(path)}
const bytes64=s=>btoa(unescape(encodeURIComponent(s)));
export async function onRequest({request,env}){
 if(!await authorized(request,env))return json({error:'ログインし直してください。'},401);
 if(!env.GITHUB_TOKEN)return json({error:'GitHub保存先の初期設定が必要です。'},503);
 const repo=(env.GITHUB_REPO||'yohaku1228/takiguchi-fruit-garden').trim();if(!/^[\w.-]+\/[\w.-]+$/.test(repo))return json({error:'保存先の設定が不正です。'},503);
 const branch=(env.GITHUB_BRANCH||'main').trim();
 const api=async(path,init={})=>fetch('https://api.github.com/repos/'+repo+'/contents/'+path,{...init,headers:{'Authorization':'Bearer '+env.GITHUB_TOKEN,'Accept':'application/vnd.github+json','User-Agent':'Takiguchi-CMS','Content-Type':'application/json',...init.headers}});
 const u=new URL(request.url),path=u.searchParams.get('path');
 try{
  if(request.method==='GET'){
   if(path==='content/posts'){const r=await api(path+'?ref='+encodeURIComponent(branch));if(r.status===404)return json([]);if(!r.ok)return json({error:'記事一覧を取得できません。'},502);return json((await r.json()).filter(v=>v.name.endsWith('.json')).map(v=>({path:v.path,name:v.name})));}
   if(!validPath(path||'')||path.startsWith('assets/'))return json({error:'Invalid path'},400);
   const r=await api(path+'?ref='+encodeURIComponent(branch));if(!r.ok)return json({error:'保存内容を取得できません。'},r.status===404?404:502);const data=await r.json();const content=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(data.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));return json({content,sha:data.sha});
  }
  if(request.method!=='PUT')return json({error:'Method not allowed'},405);
  if(!await trustedMutation(request,env))return json({error:'ログイン画面を開き直してください。入力内容は画面に残っています。'},403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required'},415);
  // Bound streamed bodies, including chunked transfers.
  let size=0;const chunks=[];for await(const chunk of request.body){size+=chunk.byteLength;if(size>7500000)return json({error:'写真は5MB以下にしてください。'},413);chunks.push(chunk)}
  const raw=new Uint8Array(size);let offset=0;for(const c of chunks){raw.set(c,offset);offset+=c.length}const body=JSON.parse(new TextDecoder().decode(raw));
  if(!validPath(body.path||''))return json({error:'保存先が不正です。'},400);
  let content;
  if(body.path.startsWith('assets/')){
   if(body.sha)return json({error:'画像は新規保存のみです。'},400);
   if(typeof body.base64!=='string'||body.base64.length>7000000||!/^[A-Za-z0-9+/]*={0,2}$/.test(body.base64))return json({error:'画像形式が不正です。'},400);
   const b=atob(body.base64),ext=body.path.split('.').pop();const valid=ext==='jpg'?b.startsWith('\xff\xd8\xff'):ext==='png'?b.startsWith('\x89PNG\r\n\x1a\n'):b.startsWith('RIFF')&&b.slice(8,12)==='WEBP';if(!valid)return json({error:'JPEG・PNG・WebPの写真を選んでください。'},400);content=body.base64;
  }else{
   if(typeof body.content!=='object'||!body.content)return json({error:'内容が不正です。'},400);
   if(body.path==='content/site.json'&&body.content.theme!==undefined&&!['normal','gorgeous','cherry','peach','grape','pear'].includes(body.content.theme))return json({error:'デザインの選択を確認してください。'},400);
   if(body.path==='content/products.json'){
    const products=body.content.products;
    if(!Array.isArray(products)||products.length>100||products.some(p=>!p||typeof p.id!=='string'||typeof p.name!=='string'||!p.name.trim()||!['販売中','予約受付中','販売準備中','今季終了'].includes(p.status)||p.variants!==undefined&&(!Array.isArray(p.variants)||p.variants.length>100||p.variants.some(v=>!v||typeof v.name!=='string'||!v.name.trim()||!Number.isSafeInteger(v.price)||v.price<0||v.price>99999999||!['販売中','予約受付中','販売準備中','今季終了'].includes(v.status)))))return json({error:'果物名・商品名・税込価格（0円以上の整数）・販売状況を確認してください。'},400);
   }
   const text=JSON.stringify(body.content,null,2);if(text.length>200000)return json({error:'文章が長すぎます。'},413);
   if(body.path.includes('/posts/')&&(!body.content.title||typeof body.content.published!=='boolean'||!/^\d{4}-\d{2}-\d{2}$/.test(body.content.date||'')))return json({error:'記事のタイトル・日付を確認してください。'},400);
   content=bytes64(text);
  }
  const r=await api(body.path,{method:'PUT',body:JSON.stringify({message:(['content/site.json','content/products.json'].includes(body.path)?'[skip ci] ':'')+'農園管理: '+body.path,content,branch,...(body.sha?{sha:body.sha}:{})})});
  if(r.status===409||r.status===422)return json({error:'別の更新があります。入力内容を控えてから読み直してください。上書きはしていません。'},409);
  if(!r.ok)return json({error:'GitHubへ保存できませんでした。入力内容は画面に残っています。'},502);
  const result=await r.json();if(['content/site.json','content/products.json'].includes(body.path)&&globalThis.caches?.default){await caches.default.delete(new Request(new URL('/'+body.path,request.url).href))}return json({sha:result.content.sha,url:'/'+body.path,commit:result.commit.sha});
 }catch{return json({error:'通信またはデータ形式を確認してください。入力内容は画面に残っています。'},500)}
}

