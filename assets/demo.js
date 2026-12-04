const demoThemes={"normal": ":root{--premium-bg:#171917;--premium-panel:#232620;--premium-accent:#C6A35B;--premium-text:#F1EBDC;--premium-muted:#BEB8AA}", "cherry": ":root{--premium-bg:#281B20;--premium-panel:#38262D;--premium-accent:#D39BA3;--premium-text:#FAF0E7;--premium-muted:#D0BBB9}", "peach": ":root{--premium-bg:#34282B;--premium-panel:#443438;--premium-accent:#E0B6BD;--premium-text:#FFF1E9;--premium-muted:#D6C3C2}", "grape": ":root{--premium-bg:#18241F;--premium-panel:#24372C;--premium-accent:#B9C69A;--premium-text:#F3F2E4;--premium-muted:#BECAB9}", "pear": ":root{--premium-bg:#292C20;--premium-panel:#383D2C;--premium-accent:#D6C58E;--premium-text:#FAF4DF;--premium-muted:#CBCBB8}"};

(()=>{
 const file=location.pathname.split('/').pop()||'index.html';
 const isHome=file==='index.html'||file.startsWith('mode-');
 const own=file.startsWith('mode-')?file.slice(5,-5):'normal';
 let saved=null;try{saved=sessionStorage.getItem('tfg-demo-mode')}catch{}
 if(saved==='gorgeous')saved='normal';
 if(saved && demoThemes[saved]===undefined)saved=null;
 let mode=isHome?own:(saved||'normal');
 if(isHome&&saved&&saved!==own&&demoThemes[saved]!==undefined){location.replace(saved==='normal'?'index.html':'mode-'+saved+'.html');return}
 const style=document.querySelector('#tfg-season-theme')||Object.assign(document.createElement('style'),{id:'tfg-season-theme'});document.head.append(style);style.textContent=demoThemes[mode]||'';
 const updateLogo=()=>document.querySelectorAll('.tfg-brand img,.tfg-footer-brand img').forEach(img=>img.src='assets/logo-premium-'+mode+'.png');updateLogo();
 const dialog=document.querySelector('.demo-mode-dialog');
 document.querySelector('.demo-mode-open').addEventListener('click',()=>dialog.showModal());
 document.querySelector('.demo-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 dialog.querySelectorAll('[data-demo-mode]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.demoMode===mode));b.addEventListener('click',()=>{mode=b.dataset.demoMode;try{sessionStorage.setItem('tfg-demo-mode',mode)}catch{};if(isHome){location.href=mode==='normal'?'index.html':'mode-'+mode+'.html'}else{style.textContent=demoThemes[mode];updateLogo();dialog.querySelectorAll('[data-demo-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));dialog.close()}})});
 document.querySelectorAll('form').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault()}));
})();
