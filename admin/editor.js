(()=>{
let view='design',state=null,path='',sha=null,dirty=false,busy=false;
const fields=document.querySelector('#fields'),message=document.querySelector('#message'),form=document.querySelector('#editor');
const say=(s,error=false)=>{message.textContent=s;message.classList.toggle('error',error)};
async function api(url,options={}){options.headers={...options.headers,'X-TFG-CSRF':document.querySelector('meta[name=tfg-csrf]')?.content||''};const r=await fetch('/api/cms'+url,options);const d=await r.json();if(!r.ok)throw Error(d.error||'通信できませんでした。');return d}
const saveData=(p,content,s)=>api('',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({path:p,content,sha:s})});
async function confirmPublic(p,expected){
 for(let attempt=0;attempt<20;attempt++){
  try{const r=await fetch('/'+p+'?confirm='+Date.now(),{cache:'no-store'});if(r.ok&&r.headers.get('X-Content-SHA')===expected)return true}catch{}
  await new Promise(resolve=>setTimeout(resolve,1500));
 }
 return false;
}
function field(parent,title,key,value,type='text'){
 const label=document.createElement('label');label.textContent=title;
 const input=type==='textarea'?document.createElement('textarea'):type==='select'?document.createElement('select'):document.createElement('input');
 if(type==='select')for(const text of ['販売中','予約受付中','販売準備中','今季終了']){const option=document.createElement('option');option.value=option.textContent=text;input.append(option)}
 if(type!=='textarea'&&type!=='select')input.type=type;
 input.dataset.key=key;input.value=value??'';if(type==='checkbox')input.checked=!!value;
 input.addEventListener('input',()=>{dirty=true});label.append(input);parent.append(label);return input;
}
function photo(parent,key,value){const input=field(parent,'写真',key,value);input.type='hidden';const img=document.createElement('img');img.className='picture';if(/^\/assets\//.test(value||''))img.src=value;img.alt='選択した写真';parent.append(img);const file=document.createElement('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.setAttribute('aria-label','写真を選んでアップロード');parent.append(file);
 file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;if(f.size>5000000){say('写真は5MB以下にしてください。',true);return}const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type];if(!ext){say('JPEG・PNG・WebPを選んでください。',true);return}busy=true;document.querySelector('#save').disabled=true;try{say('写真を保存しています…');const base64=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(f)});const p='assets/uploads/'+crypto.randomUUID()+'.'+ext;await api('',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({path:p,base64})});input.value='/'+p;img.src='/'+p;dirty=true;say('写真を選びました。最後に「保存して公開サイトに反映」を押してください。')}catch(e){say(e.message,true)}finally{busy=false;document.querySelector('#save').disabled=false}});
}
const panel=title=>{const el=document.createElement('section');el.className='panel';const h=document.createElement('h2');h.textContent=title;el.append(h);fields.append(el);return el};
async function load(p){const d=await api('?path='+encodeURIComponent(p));path=p;state=d.content;sha=d.sha;dirty=false;return d.content}
function postForm(){const p=panel('記事の内容');field(p,'タイトル','title',state.title);field(p,'日付','date',state.date,'date');field(p,'公開する（外すと下書き）','published',state.published,'checkbox');photo(p,'image',state.image||'');field(p,'本文','body',state.body,'textarea');const preview=document.createElement('div');preview.className='post-preview';preview.setAttribute('aria-label','記事のプレビュー');p.append(preview);const update=()=>{preview.replaceChildren();const h=document.createElement('h3');h.textContent=p.querySelector('[data-key=title]').value;const body=document.createElement('p');body.className='preview-body';body.textContent=p.querySelector('[data-key=body]').value;preview.append(h,body)};p.addEventListener('input',update);update()}
function variantForm(host,v={}){
 const row=document.createElement('fieldset');row.className='variant-editor';row.dataset.variant='';row._original=v;
 const title=document.createElement('legend');title.textContent='販売する規格';row.append(title);
 const grid=document.createElement('div');grid.className='variant-grid';row.append(grid);
 const name=field(grid,'規格名（例：500g・1kg）','name',v.name);name.required=true;
 const price=field(grid,'税込価格（円）','price',v.price??'','number');price.min='0';price.max='99999999';price.step='1';price.required=true;
 field(grid,'販売状況','status',v.status||'販売準備中','select');
 const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='品種・内容量・発送時期などを編集';details.append(summary);row.append(details);const extra=document.createElement('div');extra.className='variant-grid';details.append(extra);
 field(extra,'品種（例：佐藤錦）','variety',v.variety);field(extra,'内容量（例：500g）','weight',v.weight);field(extra,'箱数・入数（例：1箱）','quantity',v.quantity);
 field(extra,'発送時期','shipping',v.shipping);field(extra,'保存方法','storage',v.storage);field(extra,'贈答対応','gift',v.gift);
 const updateTitle=()=>title.textContent=name.value||'新しい規格';name.addEventListener('input',updateTitle);updateTitle();
 const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='この規格を削除';remove.addEventListener('click',()=>{if(confirm('この規格を削除しますか？ 保存するまでは公開サイトに反映されません。')){row.remove();dirty=true}});row.append(remove);host.append(row);return row;
}
async function legacyVariants(product){
 if(Array.isArray(product.variants))return product.variants;
 const r=await fetch('/product-'+encodeURIComponent(product.id)+'.html');if(!r.ok)throw Error('既存の規格を読み込めませんでした。再度お試しください。');
 const doc=new DOMParser().parseFromString(await r.text(),'text/html');
 return [...doc.querySelectorAll('.tfg-variant-card')].map((card)=>({id:crypto.randomUUID(),name:card.querySelector('h3')?.textContent||'',weight:card.querySelector('div>p')?.textContent||'',price:Number((card.querySelector('strong')?.textContent||'').replace(/[^0-9]/g,'')),status:card.querySelector('.tfg-variant-status')?.textContent||product.status,shipping:card.querySelector('.tfg-variant-info')?.textContent.replace(/^発送時期：/,'')||''}));
}
async function render(next){if(dirty&&!confirm('保存していない内容があります。画面を切り替えますか？'))return;
 view=next;say('読み込んでいます…');fields.replaceChildren();document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));form.hidden=true;document.querySelectorAll('[data-view]').forEach(b=>b.disabled=true);
 try{if(view==='design'){await load('content/site.json');const p=panel('サイト全体のモード');const choose=field(p,'公開するデザイン','theme',state.theme||'normal','select');choose.replaceChildren();for(const [value,label] of [['normal','通常・ゴージャス（ブラック × ゴールド）'],['cherry','さくらんぼ'],['peach','桃'],['grape','ぶどう'],['pear','ラ・フランス']]){const o=document.createElement('option');o.value=value;o.textContent=label;choose.append(o)}choose.value=state.theme==='gorgeous'?'normal':(state.theme||'normal');const preview=document.createElement('a');preview.target='_blank';preview.rel='noopener';preview.textContent='保存前にこのデザインを確認する ↗';const update=()=>preview.href='/?previewTheme='+choose.value;choose.addEventListener('change',update);update();p.append(preview);const hint=document.createElement('p');hint.className='hint';hint.textContent='保存すると、トップ・商品・カレンダーなど公開サイト全体に反映されます。お客様向けの切り替えボタンは表示しません。';p.append(hint)}else if(view==='home'){await load('content/site.json');const p=panel('トップページ');field(p,'小見出し','kicker',state.kicker);field(p,'大きな見出し（改行できます）','headline',state.headline,'textarea');field(p,'農園の紹介文','intro',state.intro,'textarea');photo(p,'hero_image',state.hero_image);field(p,'季節のお知らせ','notice',state.notice,'textarea')}
 else if(view==='products'){await load('content/products.json');
 const variants=await Promise.all(state.products.map(legacyVariants));
 const choose=document.createElement('select');choose.setAttribute('aria-label','編集する果物');fields.append(choose);
 state.products.forEach((product,i)=>{const o=document.createElement('option');o.value=i;o.textContent=product.name;choose.append(o);const p=panel(product.name);p.dataset.productIndex=i;p.hidden=i!==0;
 const common=document.createElement('div');common.dataset.productFields='';p.append(common);
 field(common,'商品名','name',product.name);field(common,'果物全体の販売状況','status',product.status,'select');field(common,'販売時期','season',product.season);photo(common,'image',product.image);field(common,'紹介文','description',product.description,'textarea');
 const h=document.createElement('h3');h.textContent='販売する規格・価格';p.append(h);const hint=document.createElement('p');hint.className='hint';hint.textContent='500g・1kgなどを別々に登録できます。価格は税込の円単位で入力してください。送料は含みません。トップの商品一覧には「果物全体の販売状況」が表示されます。果物全体を「今季終了」「販売準備中」にすると規格側にも優先して適用されます。';p.append(hint);
 const list=document.createElement('div');list.dataset.variants='';p.append(list);variants[i].forEach(v=>variantForm(list,v));
 const add=document.createElement('button');add.type='button';add.textContent='＋ 規格を追加（500g・1kgなど）';add.addEventListener('click',()=>{if(list.children.length>=100){say('規格は果物ごとに100件まで登録できます。',true);return}const row=variantForm(list,{id:crypto.randomUUID(),status:'販売準備中'});dirty=true;row.querySelector('input').focus()});p.append(add)});
 choose.addEventListener('change',()=>fields.querySelectorAll('[data-product-index]').forEach(p=>p.hidden=p.dataset.productIndex!==choose.value))}

 else{const choices=await api('?path=content/posts');const bar=document.createElement('div');bar.className='post-select';const select=document.createElement('select');select.setAttribute('aria-label','編集する記事');const option=document.createElement('option');option.textContent='新しい記事';option.value='';select.append(option);choices.forEach(v=>{const o=document.createElement('option');o.value=v.path;o.textContent=v.name;select.append(o)});bar.append(select);fields.append(bar);
 const fresh=()=>{path='content/posts/'+new Date().toISOString().slice(0,10)+'-'+crypto.randomUUID().slice(0,8)+'.json';sha=null;state={title:'',date:new Date().toLocaleDateString('sv-SE'),published:false,image:'',body:''};dirty=false;postForm()};fresh();select.addEventListener('change',async()=>{if(dirty&&!confirm('保存していない記事があります。切り替えますか？')){select.value=sha?path:'';return}try{fields.querySelector('.panel')?.remove();if(select.value){await load(select.value);postForm()}else fresh()}catch(e){say(e.message,true)}finally{document.querySelectorAll('[data-view]').forEach(b=>b.disabled=false)}})}
 form.hidden=false;say('文章や写真を編集して、下のボタンで保存してください。');
 }catch(e){say(e.message,true)}finally{document.querySelectorAll('[data-view]').forEach(b=>b.disabled=false)}}
function collect(parent){const d={};parent.querySelectorAll('[data-key]').forEach(e=>d[e.dataset.key]=e.type==='checkbox'?e.checked:e.value);return d}
form.addEventListener('invalid',e=>{const p=e.target.closest('[data-product-index]');if(p){fields.querySelector('select').value=p.dataset.productIndex;fields.querySelectorAll('[data-product-index]').forEach(x=>x.hidden=x!==p)}},true);
form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;const button=document.querySelector('#save');button.disabled=true;try{let content;if(view==='products'){content={...state,products:state.products.map((v,i)=>{const panel=fields.querySelector('[data-product-index="'+i+'"]');const variants=[...panel.querySelectorAll('[data-variant]')].map(row=>{const data=collect(row);if(!data.name.trim()||!/^\d+$/.test(data.price)||!Number.isSafeInteger(Number(data.price))||Number(data.price)>99999999)throw Error(v.name+'：規格名と0円以上の整数の税込価格を入力してください。');return {...row._original,...data,price:Number(data.price)}});return {...v,...collect(panel.querySelector('[data-product-fields]')),variants}})}}else content={...state,...collect(fields)};if(view==='posts'&&!content.title.trim())throw Error('タイトルを入力してください。');say('GitHubに保存しています…');const r=await saveData(path,content,sha);state=content;sha=r.sha;dirty=false;if(['content/site.json','content/products.json'].includes(path)){say('保存しました。公開ページへの反映を確認しています…');const confirmed=await confirmPublic(path,sha);say(confirmed?'保存して公開ページへの反映を確認しました。「公開ページを見る」で確認できます。':'GitHubへの保存は完了しましたが、公開反映を確認できませんでした。再保存せず、少し待って公開ページを再読み込みしてください。',!confirmed)}else say('保存できました。記事と新しい写真の公開処理を開始しました。反映には少し時間がかかります。')}catch(e){say(e.message,true)}finally{busy=false;button.disabled=false}});
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{if(!busy)render(b.dataset.view)}));window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});render('design');
})();




