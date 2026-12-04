const orchardAssetRoot=new URL('../',document.currentScript.src);
const orchardThemes={"normal": ":root{--premium-bg:#171917;--premium-panel:#232620;--premium-accent:#C6A35B;--premium-text:#F1EBDC;--premium-muted:#BEB8AA}", "cherry": ":root{--premium-bg:#281B20;--premium-panel:#38262D;--premium-accent:#D39BA3;--premium-text:#FAF0E7;--premium-muted:#D0BBB9}", "peach": ":root{--premium-bg:#34282B;--premium-panel:#443438;--premium-accent:#E0B6BD;--premium-text:#FFF1E9;--premium-muted:#D6C3C2}", "grape": ":root{--premium-bg:#18241F;--premium-panel:#24372C;--premium-accent:#B9C69A;--premium-text:#F3F2E4;--premium-muted:#BECAB9}", "pear": ":root{--premium-bg:#292C20;--premium-panel:#383D2C;--premium-accent:#D6C58E;--premium-text:#FAF4DF;--premium-muted:#CBCBB8}", "gorgeous": ":root{--premium-bg:#171917;--premium-panel:#232620;--premium-accent:#C6A35B;--premium-text:#F1EBDC;--premium-muted:#BEB8AA}"};
window.tfgApplyTheme=(saved)=>{
 const preview=new URLSearchParams(location.search).get('previewTheme');
 const mode=Object.hasOwn(orchardThemes,preview)?preview:Object.hasOwn(orchardThemes,saved)?saved:'normal';
 let style=document.getElementById('tfg-season-theme');if(!style){style=document.createElement('style');style.id='tfg-season-theme';document.head.append(style)}
 style.textContent=orchardThemes[mode];document.documentElement.dataset.theme=mode;
 const logoMode=mode==='gorgeous'?'normal':mode;
 document.querySelectorAll('.tfg-brand img,.tfg-footer-brand img').forEach(img=>img.src=new URL('assets/logo-premium-'+logoMode+'.png',orchardAssetRoot).href);
 document.querySelectorAll('a[href]').forEach(a=>{if(!preview)return;const u=new URL(a.href,location.href);if(u.origin===location.origin&&u.pathname.endsWith('.html')){u.searchParams.set('previewTheme',mode);a.href=u.href}});
};

