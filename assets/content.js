(()=>{
 const root=new URL('../',document.currentScript.src);
 const imageURL=value=>{if(typeof value!=='string')return '';let u;try{u=new URL(value.replace(/^\//,''),root)}catch{return ''}return u.origin===root.origin&&u.pathname.startsWith(root.pathname+'assets/')?u.href:''};
 const get=async path=>{const r=await fetch(new URL('content/'+path,root),{cache:'no-store'});if(!r.ok)throw Error(r.status);return r.json()};
 const text=(el,value)=>{if(el)el.textContent=value||''};
 function applySite(s){
  window.tfgApplyTheme?.(s.theme||'normal');
  text(document.querySelector('.tfg-hero-copy .tfg-kicker'),s.kicker);
  const h=document.querySelector('.tfg-hero-copy h1');if(h){h.replaceChildren();String(s.headline).split('\n').forEach(line=>{const span=document.createElement('span');span.textContent=line;h.append(span)})}
  text(document.querySelector('.tfg-hero-copy>p:not(.tfg-kicker)'),s.intro);text(document.querySelector('.tfg-note>p'),s.notice);
  const mode=document.documentElement.dataset.theme;
  const hero=['cherry','peach','grape','pear'].includes(mode)?'/assets/gift-'+mode+'.jpg':s.hero_image;
  const img=document.querySelector('.tfg-hero-photo>img:first-child');if(img&&imageURL(hero)){img.src=imageURL(hero);img.alt='タキグチフルーツガーデンの旬の果実'}
 }
 function applyProducts(s){s.products.forEach(p=>{
  document.querySelectorAll('[data-tfg-product="'+CSS.escape(p.id)+'"]').forEach(card=>{
   text(card.querySelector('[data-product-title],h3,h1'),p.name);
   text(card.querySelector('[data-product-description],.tfg-product-body>p,.tfg-detail-description p'),p.description);
   text(card.querySelector('.tfg-detail-season'), '販売時期　'+p.season);
   text(card.querySelector('.tfg-product-body>b>span'),p.season);
   const open=['販売中','予約受付中'].includes(p.status);card.dataset.available=open?'1':'0';
   const badge=card.querySelector('.tfg-stock-badge');if(badge){text(badge,p.status);badge.classList.toggle('tfg-stock-open',open)}
   const photo=card.querySelector('.tfg-card-art img,.tfg-detail-photo img');if(photo&&imageURL(p.image)){photo.src=imageURL(p.image);photo.alt=p.name}
   const bg=card.querySelector('.tfg-product-photo');if(bg&&imageURL(p.image))bg.style.backgroundImage='url("'+imageURL(p.image)+'")';
   if(card.matches('.tfg-product-card')&&!badge){const b=document.createElement('p');b.className='tfg-stock-badge';text(b,p.status);card.querySelector('.tfg-product-body').prepend(b)}
   if(card.matches('main')&&Array.isArray(p.variants)){
    card.querySelector('.tfg-product-specs')?.remove();
    const host=card.querySelector('.tfg-variant-cards');if(host){host.replaceChildren();
     if(!p.variants.length){const empty=document.createElement('p');empty.textContent='商品の規格・価格は準備中です。';host.append(empty)}
     p.variants.forEach(v=>{const status=['今季終了','販売準備中'].includes(p.status)?p.status:(v.status||p.status);const article=document.createElement('article');article.className='tfg-variant-card';
      const img=document.createElement('img');img.src=imageURL(v.image||p.image);img.alt=v.name;img.loading='lazy';article.append(img);
      const body=document.createElement('div');const add=(tag,value,className)=>{const el=document.createElement(tag);el.textContent=value||'';if(className)el.className=className;body.append(el);return el};
      add('span',status,'tfg-variant-status');add('h3',v.name);if(v.variety)add('p','品種：'+v.variety);add('p',[v.weight,v.quantity].filter(Boolean).join('　'));
      if(Number.isSafeInteger(v.price)&&v.price>=0){const price=add('strong',v.price.toLocaleString('ja-JP')+'円 ');const small=document.createElement('small');small.textContent='（税込・送料別）';price.append(small)}else add('p','価格は準備中です。');
      for(const [key,label] of [['shipping','発送時期'],['storage','保存方法'],['gift','贈答対応']])if(v[key])add('p',label+'：'+v[key],'tfg-variant-info');
      add('span',['販売中','予約受付中'].includes(status)?'オンライン注文は受付準備中です':status,'tfg-unavailable');article.append(body);host.append(article)});
    }
   }
   if(card.matches('main')){let b=card.querySelector('.cms-status');if(!b){b=document.createElement('p');b.className='cms-status';card.querySelector('.tfg-detail-copy')?.append(b)}text(b,p.status)}
  });
 });document.querySelector('[data-shop-filter][aria-pressed=true]')?.click()}
 let refreshing=false;
 async function refresh(){if(refreshing)return;refreshing=true;try{const [site,products]=await Promise.all([get('site.json'),get('products.json')]);applySite(site);applyProducts(products);document.getElementById('tfg-content-error')?.remove()}catch{let error=document.getElementById('tfg-content-error');if(!error){error=document.createElement('p');error.id='tfg-content-error';error.setAttribute('role','alert');error.className='tfg-service-pending';document.querySelector('.tfg-header')?.after(error)}error.textContent='最新の販売状況を読み込めませんでした。ページを再読み込みしてください。'}finally{refreshing=false}}
 refresh();window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});

 const host=document.querySelector('[data-news]');if(!host)return;
 get('news.json').then(({posts})=>{
  host.replaceChildren();const slug=new URLSearchParams(location.search).get('article');
  const selected=slug?posts.filter(p=>p.slug===slug):posts.slice(0,host.dataset.news==='home'?3:posts.length);
  if(!selected.length){const p=document.createElement('p');p.textContent=slug?'記事が見つかりません。':'農園からのお知らせは、こちらでお伝えします。';host.append(p);return}
  selected.forEach(p=>{const a=document.createElement('article');a.className='cms-news-card';const date=document.createElement('time');date.textContent=p.date;a.append(date);const h=document.createElement('h3');if(slug)h.textContent=p.title;else{const link=document.createElement('a');link.href=new URL('news.html?article='+encodeURIComponent(p.slug),root);link.textContent=p.title;h.append(link)}a.append(h);if(p.image&&imageURL(p.image)){const img=document.createElement('img');img.src=imageURL(p.image);img.alt=p.title;img.loading='lazy';a.append(img)}const body=document.createElement('p');body.className='cms-news-body';body.textContent=slug?p.body:String(p.body).slice(0,100);a.append(body);host.append(a)});
 }).catch(()=>{host.textContent='お知らせを読み込めませんでした。時間をおいて再度お試しください。'});
})();

