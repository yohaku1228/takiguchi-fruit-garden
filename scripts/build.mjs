import {cp,mkdir,readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});
for(const e of await readdir('.',{withFileTypes:true})){
 if(e.isFile()&&e.name.endsWith('.html'))await cp(e.name,'dist/'+e.name);
}
for(const d of ['assets','admin','admin-app','site-app'])if(existsSync(d))await cp(d,'dist/'+d,{recursive:true});
// Retired design-demo behavior is retained only as source, never served in production.
await rm('dist/assets/demo.js',{force:true});
await mkdir('dist/content',{recursive:true});
for(const name of ['site.json','products.json']){JSON.parse(await readFile('content/'+name,'utf8'));await cp('content/'+name,'dist/content/'+name)}
const posts=[];
for(const name of await readdir('content/posts'))if(name.endsWith('.json')){
 const p=JSON.parse(await readFile('content/posts/'+name,'utf8'));
 if(p.published===true){p.slug=name.slice(0,-5);posts.push(p)}
}
posts.sort((a,b)=>String(b.date).localeCompare(String(a.date))||a.slug.localeCompare(b.slug));
await writeFile('dist/content/news.json',JSON.stringify({posts}));
// Content stays private until an editor publishes it. Build output never contains drafts.
await writeFile('dist/_routes.json',JSON.stringify({version:1,include:['/api/*','/admin','/admin/*','/content/*','/assets/uploads/*'],exclude:[]}));
await writeFile('dist/_headers',`/admin/*
  Cache-Control: no-store
  X-Frame-Options: DENY
  Referrer-Policy: same-origin
/content/*
  Cache-Control: no-store
/*
  X-Content-Type-Options: nosniff
`);
console.log('Built dist; published articles:',posts.length);


