const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
export const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
export function ready(env){return typeof env.ADMIN_PASSWORD==='string'&&env.ADMIN_PASSWORD.length>=16&&typeof env.SESSION_SECRET==='string'&&env.SESSION_SECRET.length>=32}
async function key(env){return crypto.subtle.importKey('raw',enc.encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
export async function sign(env,s){return hex(await crypto.subtle.sign('HMAC',await key(env),enc.encode(s)))}
async function verify(env,s,sig){if(!/^[a-f0-9]{64}$/.test(sig||''))return false;return crypto.subtle.verify('HMAC',await key(env),new Uint8Array(sig.match(/../g).map(v=>parseInt(v,16))),enc.encode(s))}
export async function password(env,entered){return typeof entered==='string'&&entered.length<=512&&await verify(env,'password:'+entered,await sign(env,'password:'+env.ADMIN_PASSWORD))}
export async function cookie(env){const payload=(Math.floor(Date.now()/1000)+28800)+'.'+crypto.randomUUID();return '__Host-tfg='+payload+'.'+await sign(env,env.ADMIN_PASSWORD+':'+payload)+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800'}
export async function authorized(request,env){if(!ready(env))return false;const value=request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith('__Host-tfg='))?.slice(11);if(!value)return false;const [exp,uuid,sig]=value.split('.');return /^\d{10}$/.test(exp)&&+exp>Date.now()/1000&&+exp<Date.now()/1000+28900&&await verify(env,env.ADMIN_PASSWORD+':'+exp+'.'+uuid,sig)}
export const sameOrigin=request=>request.headers.get('origin')===new URL(request.url).origin;
export function requestCookie(request,name){return request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='))?.slice(name.length+1)||''}
export async function csrfToken(request,env){return sign(env,'csrf:'+requestCookie(request,'__Host-tfg'))}
export async function trustedMutation(request,env,token=request.headers.get('X-TFG-CSRF')){
 const origin=request.headers.get('origin');
 if(request.headers.get('sec-fetch-site')==='cross-site')return false;
 if(sameOrigin(request))return true;
 if(origin&&origin!=='null')return false;
 return !!requestCookie(request,'__Host-tfg')&&await verify(env,'csrf:'+requestCookie(request,'__Host-tfg'),token);
}
export async function loginChallenge(env){const payload=Math.floor(Date.now()/1000)+'.'+crypto.randomUUID();return {token:await sign(env,'login:'+payload),cookie:'__Host-tfg-login='+payload+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=900'}}
export async function validLogin(request,env,token){
 const origin=request.headers.get('origin');if(origin&&origin!=='null'&&!sameOrigin(request))return false;
 if(request.headers.get('sec-fetch-site')==='cross-site')return false;
 const payload=requestCookie(request,'__Host-tfg-login');const age=Date.now()/1000-Number(payload.split('.')[0]);
 return age>=0&&age<900&&await verify(env,'login:'+payload,token);
}

