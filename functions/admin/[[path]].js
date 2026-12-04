import {headers,ready,password,cookie,authorized,loginChallenge,validLogin,csrfToken,trustedMutation} from '../../lib/auth.js';
async function login(env,reason=''){
 const challenge=await loginChallenge(env);
 return new Response(`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>農園の管理ページ</title><link rel="manifest" href="/admin-app/manifest.webmanifest"><link rel="apple-touch-icon" sizes="180x180" href="/admin-app/apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="農園管理"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="theme-color" content="#171917"><link rel="stylesheet" href="/assets/cms-admin.css"><main class="login"><p>TAKIGUCHI FRUIT GARDEN</p><h1>農園の管理ページ</h1><p>写真や文章を更新できます。</p><form method="post" action="/admin/login"><input type="hidden" name="csrf" value="${challenge.token}"><label>管理用パスワード<input type="password" name="password" required autocomplete="current-password" maxlength="512"></label>${reason?'<p role="alert">'+reason+'</p>':''}<button>ログイン</button></form><a href="/">公開ページに戻る</a></main>`,{status:reason?401:200,headers:{...headers,'Set-Cookie':challenge.cookie,'Content-Type':'text/html; charset=utf-8'}});
}
export async function onRequest({request,env,next}){
 if(!ready(env))return new Response('管理画面の初期設定が必要です。',{status:503,headers});
 const path=new URL(request.url).pathname;
 if(request.method==='POST'){
  let size=0,body='';const decoder=new TextDecoder();for await(const chunk of request.body){size+=chunk.byteLength;if(size>4096)return new Response('入力が長すぎます。',{status:413,headers});body+=decoder.decode(chunk,{stream:true})}body+=decoder.decode();
  const form=new URLSearchParams(body);
  if(path==='/admin/logout'){
   if(!await authorized(request,env)||!await trustedMutation(request,env,form.get('csrf')))return login(env,'ログイン画面から、もう一度お入りください。');
   return new Response(null,{status:303,headers:{...headers,Location:'/admin/','Set-Cookie':'__Host-tfg=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'}});
  }
  if(path!=='/admin/login')return new Response('Method not allowed',{status:405,headers});
  if(!await validLogin(request,env,form.get('csrf')))return login(env,'画面を更新しました。もう一度パスワードを入力してください。');
  if(await password(env,form.get('password')))return new Response(null,{status:303,headers:{...headers,Location:'/admin/','Set-Cookie':await cookie(env)}});
  return login(env,'パスワードを確認してください。');
 }
 if(!await authorized(request,env))return login(env);
 const response=await next();const h=new Headers(response.headers);Object.entries(headers).forEach(([k,v])=>h.set(k,v));
 if(h.get('content-type')?.includes('text/html')){
  const csrf=await csrfToken(request,env);const text=(await response.text()).replace('</head>','<meta name="tfg-csrf" content="'+csrf+'"></head>').replace('<form action="/admin/logout" method="post">','<form action="/admin/logout" method="post"><input type="hidden" name="csrf" value="'+csrf+'">');
  h.delete('content-length');h.delete('etag');return new Response(text,{status:response.status,headers:h});
 }
 return new Response(response.body,{status:response.status,headers:h});
}

