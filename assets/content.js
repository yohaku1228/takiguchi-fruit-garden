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
 function applyOrderProducts(products){
  const host=document.querySelector('[data-order-products]');if(!host)return;
  const previous=Object.fromEntries([...host.querySelectorAll('input[name]')].map(input=>[input.name,input.value]));host.replaceChildren();let count=0;
  products.forEach(p=>(p.variants||[]).forEach((v,i)=>{const status=['今季終了','販売準備中'].includes(p.status)?p.status:v.status||p.status;if(!['販売中','予約受付中'].includes(status)||!Number.isSafeInteger(v.price)||v.price<0)return;count++;
   const label=document.createElement('label');label.className='tfg-order-line';const info=document.createElement('span');const name=document.createElement('b');name.textContent=p.name+' ／ '+v.name;const size=document.createElement('small');size.textContent=status;const price=document.createElement('small');price.textContent=v.price.toLocaleString('ja-JP')+'円（税込・送料別）';info.append(name,size,price);
   const quantity=document.createElement('span');quantity.className='tfg-qty';const input=document.createElement('input');input.type='number';input.min=0;input.max=30;input.step=1;input.inputMode='numeric';input.name='qty['+p.id+':'+(v.id||i)+']';input.value=previous[input.name]||'0';input.dataset.price=v.price;input.setAttribute('aria-label',p.name+' '+v.name+'の数量');quantity.append(input,document.createTextNode('点'));label.append(info,quantity);host.append(label)
  }));if(!count){const empty=document.createElement('p');empty.textContent='現在販売中の果物はありません。次の旬までお待ちください。';host.append(empty)}host.closest('form')?.dispatchEvent(new Event('input',{bubbles:true}));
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
   if(card.matches('.tfg-product-card')&&!badge){const b=document.createElement('p');b.className='tfg-stock-badge';b.classList.toggle('tfg-stock-open',open);text(b,p.status);card.querySelector('.tfg-product-body').prepend(b)}
   if(card.matches('.tfg-product-card')&&Array.isArray(p.variants)){
    const specs=card.querySelector('.tfg-category-specs');if(specs){specs.replaceChildren();const names=document.createElement('span');names.textContent=p.variants.length?p.variants.map(v=>v.name).join(' ／ '):'商品は準備中です';const price=document.createElement('strong');const prices=p.variants.map(v=>v.price).filter(n=>Number.isSafeInteger(n)&&n>=0);if(prices.length){const tax=document.createElement('small');tax.textContent='税込';const amount=document.createElement('span');amount.className='tfg-category-amount';amount.textContent=Math.min(...prices).toLocaleString('ja-JP')+'円'+(new Set(prices).size>1?'〜':'');const shipping=document.createElement('small');shipping.textContent='（送料別）';price.append(tax,amount,shipping)}else price.textContent='価格は準備中です';specs.append(names,price)}
    const link=card.querySelector('.tfg-product-body>a');if(link)link.textContent=p.name+'の詳細・価格を見る →';
   }
   if(card.matches('main')&&Array.isArray(p.variants)){
    card.querySelector('.tfg-product-specs')?.remove();
    const host=card.querySelector('.tfg-variant-cards');if(host){host.replaceChildren();
     if(!p.variants.length){const empty=document.createElement('p');empty.textContent='商品・価格は準備中です。';host.append(empty)}
     const selectedKey=host.dataset.selectedKey||'';
     const choices=[];
     p.variants.forEach((v,index)=>{
      const status=['今季終了','販売準備中'].includes(p.status)?p.status:(v.status||p.status);
      const article=document.createElement('article');article.className='tfg-variant-card';article.dataset.saleStatus=status;
      const img=document.createElement('img');img.src=imageURL(v.image||p.image);img.alt=v.name;img.loading='lazy';article.append(img);
      const body=document.createElement('div');const add=(tag,value,className)=>{const el=document.createElement(tag);el.textContent=value||'';if(className)el.className=className;body.append(el);return el};
      add('span',status,'tfg-variant-status');const title=add('h3','');String(v.name).split(/(\s+)/).forEach(part=>{if(!part)return;if(/^\s+$/.test(part))title.append(document.createTextNode(part));else{const chunk=document.createElement('span');chunk.className='tfg-name-part';chunk.textContent=part;title.append(chunk)}});
      const validPrice=Number.isSafeInteger(v.price)&&v.price>=0;
      if(validPrice){const price=add('strong',v.price.toLocaleString('ja-JP')+'円 ');const small=document.createElement('small');small.textContent='（税込・送料別）';price.append(small)}else add('p','価格は準備中です。');
      for(const [key,label] of [['shipping','発送時期'],['storage','保存方法'],['gift','贈答対応']])if(v[key])add('p',label+'：'+v[key],'tfg-variant-info');
      const canSelect=['販売中','予約受付中'].includes(status)&&validPrice;
      const label=document.createElement('label');label.className='tfg-variant-choice'+(canSelect?'':' is-disabled');const radio=document.createElement('input');radio.type='radio';radio.name='product-variant-'+p.id;radio.value=v.id||String(index);radio.disabled=!canSelect;radio.checked=canSelect&&selectedKey===radio.value;
      radio.setAttribute('aria-label',[v.name,validPrice?v.price.toLocaleString('ja-JP')+'円':'価格未設定',status].filter(Boolean).join('、'));
      const choose=document.createElement('span');choose.textContent=canSelect?'この商品を選ぶ':'この商品は受付していません';label.append(radio,choose);body.append(label);
      const action=document.createElement('button');action.type='button';action.disabled=true;action.className='tfg-variant-action';action.textContent=status==='今季終了'?'今季の販売は終了しました':status==='販売準備中'?'販売開始までお待ちください':status==='予約受付中'?'オンライン予約は受付準備中です':'オンライン注文は受付準備中です';body.append(action);
      article.append(body);host.append(article);choices.push({radio,article,name:v.name,price:v.price});
     });
     let selection=card.querySelector('[data-selected-variant]');if(!selection){selection=document.createElement('p');selection.dataset.selectedVariant='';selection.className='tfg-variant-selection';host.after(selection)}
     const updateSelection=()=>{const selected=choices.find(c=>c.radio.checked&&!c.radio.disabled);host.dataset.selectedKey=selected?.radio.value||'';choices.forEach(c=>c.article.classList.toggle('is-selected',c===selected));selection.textContent=selected?'選択中：'+[selected.name,selected.price.toLocaleString('ja-JP')+'円（税込・送料別）'].filter(Boolean).join(' ／ ')+'。オンライン受付は準備中です。':choices.some(c=>!c.radio.disabled)?'商品を選ぶと、商品名・価格をこちらで確認できます。オンライン受付は準備中です。':'現在、お申し込みいただける商品はありません。次の旬をお待ちください。'};
     choices.forEach(c=>c.radio.addEventListener('change',updateSelection));updateSelection();
    }
   }
   if(card.matches('main')){let b=card.querySelector('.cms-status');if(!b){b=document.createElement('p');b.className='cms-status';card.querySelector('.tfg-detail-copy')?.append(b)}text(b,p.status)}
  });
 });applyOrderProducts(s.products);document.querySelector('[data-shop-filter][aria-pressed=true]')?.click()}
 let refreshing=false,pendingRefresh=false;
 async function refresh(){if(refreshing){pendingRefresh=true;return}refreshing=true;try{const [site,products]=await Promise.all([get('site.json'),get('products.json')]);applySite(site);applyProducts(products);document.getElementById('tfg-content-error')?.remove()}catch{let error=document.getElementById('tfg-content-error');if(!error){error=document.createElement('p');error.id='tfg-content-error';error.setAttribute('role','alert');error.className='tfg-service-pending';document.querySelector('.tfg-header')?.after(error)}error.textContent='最新の販売状況を読み込めませんでした。ページを再読み込みしてください。'}finally{refreshing=false;if(pendingRefresh){pendingRefresh=false;refresh()}}}
 if('BroadcastChannel' in window){const updates=new BroadcastChannel('tfg-content-updates');updates.onmessage=()=>{refresh();document.dispatchEvent(new Event('tfg:news-update'))}}
 refresh();window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});

 const host=document.querySelector('[data-news]');if(!host)return;
 const getNews=async()=>{let cursor=null;const posts=[];do{const data=await get('news.json'+(cursor?'?cursor='+cursor:''));posts.push(...data.posts);cursor=data.nextCursor}while(cursor);return {posts:[...new Map(posts.map(post=>[post.slug,post])).values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))||b.slug.localeCompare(a.slug))}};
 let newsBusy=false,newsPending=false;function refreshNews(){if(newsBusy){newsPending=true;return}newsBusy=true;return getNews().then(({posts})=>{
  host.replaceChildren();const slug=new URLSearchParams(location.search).get('article');
  const selected=slug?posts.filter(p=>p.slug===slug):posts.slice(0,host.dataset.news==='home'?3:posts.length);
  if(!selected.length){const p=document.createElement('p');p.textContent=slug?'記事が見つかりません。':'農園からのお知らせは、こちらでお伝えします。';host.append(p);return}
  selected.forEach(p=>{const a=document.createElement('article');a.className='cms-news-card';const date=document.createElement('time');date.textContent=p.date;a.append(date);const h=document.createElement('h3');if(slug)h.textContent=p.title;else{const link=document.createElement('a');link.href=new URL('news.html?article='+encodeURIComponent(p.slug),root);link.textContent=p.title;h.append(link)}a.append(h);if(p.image&&imageURL(p.image)){const img=document.createElement('img');img.src=imageURL(p.image);img.alt=p.title;img.loading='lazy';a.append(img)}const body=document.createElement('p');body.className='cms-news-body';body.textContent=slug?p.body:String(p.body).slice(0,100);a.append(body);host.append(a)});
 }).catch(()=>{host.textContent='お知らせを読み込めませんでした。時間をおいて再度お試しください。'}).finally(()=>{newsBusy=false;if(newsPending){newsPending=false;refreshNews()}})}
 refreshNews();document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshNews()});window.addEventListener('pageshow',e=>{if(e.persisted)refreshNews()});document.addEventListener('tfg:news-update',refreshNews);
})();

