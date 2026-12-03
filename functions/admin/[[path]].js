import {headers,ready,password,cookie,authorized,sameOrigin} from '../../lib/auth.js';
function login(failed=false){return new Response(`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>農園の管理ページ</title><link rel="stylesheet" href="/assets/cms-admin.css"><main class="login"><p>TAKIGUCHI FRUIT GARDEN</p><h1>農園の管理ページ</h1><p>写真や文章を更新できます。</p><form method="post" action="/admin/login"><label>管理用パスワード<input type="password" name="password" required autocomplete="current-password" maxlength="512"></label>${failed?'<p role="alert">パスワードを確認してください。</p>':''}<button>ログイン</button></form><a href="/">公開ページに戻る</a></main>`,{status:failed?401:200,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})}
export async function onRequest({request,env,next}){
 if(!ready(env))return new Response('管理画面の初期設定が必要です。ADMIN_PASSWORD（16文字以上）とSESSION_SECRET（32文字以上）をCloudflareのシークレットに設定してください。',{status:503,headers});
 const path=new URL(request.url).pathname;
 if(request.method==='POST'){
  if(!sameOrigin(request))return new Response('Forbidden',{status:403,headers});
  if(path==='/admin/logout')return new Response(null,{status:303,headers:{...headers,Location:'/admin/','Set-Cookie':'__Host-tfg=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'}});
  if(path!=='/admin/login')return new Response('Method not allowed',{status:405,headers});
  if((request.headers.get('content-length')||0)>4096)return new Response('Too large',{status:413,headers});
  const body=await request.text();if(body.length>4096)return new Response('Too large',{status:413,headers});
  if(await password(env,new URLSearchParams(body).get('password')))return new Response(null,{status:303,headers:{...headers,Location:'/admin/','Set-Cookie':await cookie(env)}});
  return login(true);
 }
 if(!await authorized(request,env))return login();
 const response=await next();const h=new Headers(response.headers);Object.entries(headers).forEach(([k,v])=>h.set(k,v));return new Response(response.body,{status:response.status,headers:h});
}
