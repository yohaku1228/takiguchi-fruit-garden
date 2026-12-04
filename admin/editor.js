(()=>{
let view='products',state=null,path='',sha=null,dirty=false,busy=false;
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
const statusTone=s=>s==='販売中'?'open':s==='予約受付中'?'reserve':'closed';
function statusBadge(value){const badge=document.createElement('span');badge.className='status-badge '+statusTone(value);badge.textContent=value;return badge}
function statusControl(parent,title,value){
 const group=document.createElement('fieldset');group.className='status-field';const legend=document.createElement('legend');legend.textContent=title;group.append(legend);
 const input=document.createElement('input');input.type='hidden';input.dataset.key='status';input.value=value||'販売準備中';group.append(input);
 const segments=document.createElement('div');segments.className='status-segments';segments.setAttribute('role','radiogroup');segments.setAttribute('aria-label',title);group.append(segments);
 const options=['販売中','予約受付中','今季終了'];
 const update=()=>{segments.querySelectorAll('button').forEach(button=>{const checked=button.dataset.status===input.value;button.setAttribute('aria-checked',String(checked));button.tabIndex=checked||!options.includes(input.value)&&button.dataset.status===options[0]?0:-1});preparing.setAttribute('aria-pressed',String(input.value==='販売準備中'));preparing.textContent=input.value==='販売準備中'?'現在：販売準備中':'販売準備中にする'};
 const select=value=>{if(busy)return;input.value=value;dirty=true;update();input.dispatchEvent(new Event('input',{bubbles:true}))};
 options.forEach((value,i)=>{const button=document.createElement('button');button.type='button';button.className='status-option '+statusTone(value);button.dataset.status=value;button.setAttribute('role','radio');button.textContent=value;button.addEventListener('click',()=>select(value));button.addEventListener('keydown',e=>{if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();const next=(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:2))%3;select(options[next]);segments.children[next].focus()}});segments.append(button)});
 const preparing=document.createElement('button');preparing.type='button';preparing.className='text-link preparation-link';preparing.addEventListener('click',()=>select('販売準備中'));group.append(preparing);parent.append(group);update();return input;
}
function showFruit(index){
 fields.querySelectorAll('[data-product-index]').forEach(p=>p.hidden=p.dataset.productIndex!==String(index));fields.querySelectorAll('[data-fruit-index]').forEach(b=>{const selected=b.dataset.fruitIndex===String(index);b.setAttribute('aria-pressed',String(selected))});
}
function variantForm(host,v={}){
 const row=document.createElement('details');row.className='variant-editor';row.dataset.variant='';row._original=v;
 const summary=document.createElement('summary');summary.className='variant-summary';const title=document.createElement('span');title.className='variant-name';const amount=document.createElement('span');amount.className='variant-price';const badge=statusBadge(v.status||'販売準備中');const chevron=document.createElement('span');chevron.className='variant-chevron';chevron.textContent='›';chevron.setAttribute('aria-hidden','true');summary.append(title,amount,badge,chevron);row.append(summary);
 const body=document.createElement('div');body.className='variant-body';const toolbar=document.createElement('div');toolbar.className='variant-toolbar';const heading=document.createElement('h4');heading.textContent='規格を編集';const remove=document.createElement('button');remove.type='button';remove.className='text-link delete-link';remove.textContent='削除';remove.addEventListener('click',()=>{if(!busy&&confirm('この規格を削除しますか？ 保存するまでは公開サイトに反映されません。')){row.remove();dirty=true;host.closest('[data-product-index]').querySelector('.add-variant').focus()}});toolbar.append(heading,remove);body.append(toolbar);
 const grid=document.createElement('div');grid.className='variant-grid';body.append(grid);
 const name=field(grid,'規格名','name',v.name);name.placeholder='例：贈答用 500g';name.required=true;
 const price=field(grid,'税込価格（円）','price',v.price??'','number');price.placeholder='例：3500';price.min='0';price.max='99999999';price.step='1';price.inputMode='numeric';price.required=true;
 const status=statusControl(body,'この規格の販売状況',v.status);
 const override=document.createElement('p');override.className='hint status-override';body.append(override);
 const details=document.createElement('details');details.className='extra-details';const detailSummary=document.createElement('summary');detailSummary.textContent='品種・内容量・発送時期など';details.append(detailSummary);body.append(details);const extra=document.createElement('div');extra.className='variant-grid';details.append(extra);
 field(extra,'品種','variety',v.variety).placeholder='例：佐藤錦';field(extra,'内容量','weight',v.weight).placeholder='例：500g';field(extra,'箱数・入数','quantity',v.quantity).placeholder='例：1箱';field(extra,'発送時期','shipping',v.shipping);field(extra,'保存方法','storage',v.storage);field(extra,'贈答対応','gift',v.gift);
 row.append(body);host.append(row);
 const update=()=>{title.textContent=name.value||'新しい規格';title.title=title.textContent;amount.textContent=price.value!==''&&Number.isFinite(Number(price.value))?Number(price.value).toLocaleString('ja-JP')+'円':'価格未設定';const overall=row.closest('[data-product-index]')?.querySelector('[data-product-fields] [data-key=status]')?.value;const effective=['今季終了','販売準備中'].includes(overall)?overall:status.value;badge.textContent=effective;badge.className='status-badge '+statusTone(effective);override.textContent=effective!==status.value?'果物全体が「'+overall+'」のため、公開ページには「'+effective+'」と表示されます。':'';override.hidden=!override.textContent};
 row._updateSummary=update;row.addEventListener('input',update);row.addEventListener('toggle',()=>{if(row.open)host.querySelectorAll(':scope > [data-variant]').forEach(other=>{if(other!==row)other.open=false})});update();return row;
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
 const intro=document.createElement('div');intro.className='view-heading';const title=document.createElement('h2');title.textContent='商品・販売状況';const description=document.createElement('p');description.textContent='果物を選んで、販売状況や価格を編集。';intro.append(title,description);fields.append(intro);
 const fruits=document.createElement('div');fruits.className='fruit-picker';fruits.setAttribute('role','group');fruits.setAttribute('aria-label','編集する果物');fields.append(fruits);
 state.products.forEach((product,i)=>{
 const button=document.createElement('button');button.type='button';button.className='fruit-pill';button.dataset.fruitIndex=i;button.setAttribute('aria-pressed',String(i===0));const icon=document.createElement('span');icon.className='fruit-emoji';icon.textContent=({'1':'🍒','2':'🍑','3':'🍇','4':'🍐'})[product.id]||'🌿';icon.setAttribute('aria-hidden','true');const name=document.createElement('span');name.className='fruit-name';name.textContent=product.name;const badge=statusBadge(product.status);button.append(icon,name,badge);button.addEventListener('click',()=>{if(!busy)showFruit(i)});fruits.append(button);
 const container=document.createElement('section');container.className='product-editor';container.dataset.productIndex=i;container.hidden=i!==0;fields.append(container);
 const basic=document.createElement('section');basic.className='panel basic-card';const h=document.createElement('h3');h.textContent='基本情報';const caption=document.createElement('span');caption.textContent='果物全体';caption.className='section-caption';h.append(caption);basic.append(h);container.append(basic);
 const common=document.createElement('div');common.dataset.productFields='';basic.append(common);
 const productName=field(common,'商品名','name',product.name);productName.required=true;
 const overall=statusControl(common,'果物全体の販売状況',product.status);field(common,'販売時期','season',product.season);
 const detail=document.createElement('details');detail.className='basic-details';const summary=document.createElement('summary');summary.textContent='紹介文・写真を編集';detail.append(summary);common.append(detail);field(detail,'紹介文','description',product.description,'textarea');photo(detail,'image',product.image);
 const spec=document.createElement('section');spec.className='panel variants-card';const specTitle=document.createElement('h3');specTitle.textContent='販売する規格・価格';spec.append(specTitle);const hint=document.createElement('p');hint.className='hint';hint.textContent='規格をタップして編集。価格は税込・送料別です。';spec.append(hint);container.append(spec);
 const list=document.createElement('div');list.dataset.variants='';list.className='variant-list';spec.append(list);variants[i].forEach(v=>variantForm(list,v));
 const add=document.createElement('button');add.type='button';add.className='add-variant';add.textContent='＋ 規格を追加';add.addEventListener('click',()=>{if(busy)return;if(list.children.length>=100){say('規格は果物ごとに100件まで登録できます。',true);return}const row=variantForm(list,{id:crypto.randomUUID(),status:'販売準備中'});row.open=true;dirty=true;row.querySelector('[data-key=name]').focus()});spec.append(add);
 const update=()=>{name.textContent=productName.value||product.name;badge.textContent=overall.value;badge.className='status-badge '+statusTone(overall.value);button.setAttribute('aria-label',(productName.value||product.name)+'、'+overall.value);list.querySelectorAll('[data-variant]').forEach(row=>row._updateSummary())};common.addEventListener('input',update);update();
 });}

 else{const choices=await api('?path=content/posts');const bar=document.createElement('div');bar.className='post-select';const select=document.createElement('select');select.setAttribute('aria-label','編集する記事');const option=document.createElement('option');option.textContent='新しい記事';option.value='';select.append(option);choices.forEach(v=>{const o=document.createElement('option');o.value=v.path;o.textContent=v.name;select.append(o)});bar.append(select);fields.append(bar);
 const fresh=()=>{path='content/posts/'+new Date().toISOString().slice(0,10)+'-'+crypto.randomUUID().slice(0,8)+'.json';sha=null;state={title:'',date:new Date().toLocaleDateString('sv-SE'),published:false,image:'',body:''};dirty=false;postForm()};fresh();select.addEventListener('change',async()=>{if(dirty&&!confirm('保存していない記事があります。切り替えますか？')){select.value=sha?path:'';return}try{fields.querySelector('.panel')?.remove();if(select.value){await load(select.value);postForm()}else fresh()}catch(e){say(e.message,true)}finally{document.querySelectorAll('[data-view]').forEach(b=>b.disabled=false)}})}
 form.hidden=false;say(view==='products'?'変更したら、画面下の保存ボタンを押してください。':'編集したら、画面下の保存ボタンを押してください。');
 }catch(e){say(e.message,true)}finally{document.querySelectorAll('[data-view]').forEach(b=>b.disabled=false)}}
function collect(parent){const d={};parent.querySelectorAll('[data-key]').forEach(e=>d[e.dataset.key]=e.type==='checkbox'?e.checked:e.value);return d}
let focusingInvalid=false;
form.addEventListener('invalid',e=>{e.preventDefault();if(focusingInvalid)return;focusingInvalid=true;const target=e.target;const p=target.closest('[data-product-index]');if(p)showFruit(p.dataset.productIndex);let ancestor=target.parentElement;while(ancestor&&ancestor!==fields){if(ancestor.tagName==='DETAILS')ancestor.open=true;ancestor=ancestor.parentElement}const title=target.closest('label')?.firstChild?.textContent||'入力内容';say(title+'を確認してください。規格名と0円以上の整数の価格は必須です。',true);setTimeout(()=>{target.focus();focusingInvalid=false},0)},true);
form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;const button=document.querySelector('#save');button.disabled=true;const locked=[...fields.querySelectorAll('input,textarea,select,button')].filter(el=>!el.disabled);locked.forEach(el=>el.disabled=true);try{let content;if(view==='products'){content={...state,products:state.products.map((v,i)=>{const panel=fields.querySelector('[data-product-index="'+i+'"]');const variants=[...panel.querySelectorAll('[data-variant]')].map(row=>{const data=collect(row);if(!data.name.trim()||!/^\d+$/.test(data.price)||!Number.isSafeInteger(Number(data.price))||Number(data.price)>99999999)throw Error(v.name+'：規格名と0円以上の整数の税込価格を入力してください。');return {...row._original,...data,price:Number(data.price)}});return {...v,...collect(panel.querySelector('[data-product-fields]')),variants}})}}else content={...state,...collect(fields)};if(view==='posts'&&!content.title.trim())throw Error('タイトルを入力してください。');say('GitHubに保存しています…');const r=await saveData(path,content,sha);state=content;sha=r.sha;dirty=false;if(['content/site.json','content/products.json'].includes(path)){say('保存しました。公開ページへの反映を確認しています…');const confirmed=await confirmPublic(path,sha);say(confirmed?'保存して公開ページへの反映を確認しました。「公開ページを見る」で確認できます。':'GitHubへの保存は完了しましたが、公開反映を確認できませんでした。再保存せず、少し待って公開ページを再読み込みしてください。',!confirmed)}else say('保存できました。記事と新しい写真の公開処理を開始しました。反映には少し時間がかかります。')}catch(e){say(e.message,true)}finally{busy=false;button.disabled=false;locked.forEach(el=>el.disabled=false)}});
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{if(!busy)render(b.dataset.view)}));window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});render('products');
})();




