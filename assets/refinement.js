document.addEventListener('DOMContentLoaded',()=>{
 if(!document.querySelector('.tfg-site'))return;
 const menu=document.querySelector('.tfg-menu'),nav=document.querySelector('#tfg-nav');
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('is-open')){nav.classList.remove('is-open');menu?.setAttribute('aria-expanded','false');menu?.focus()}});
 document.addEventListener('click',e=>{if(nav?.classList.contains('is-open')&&!nav.contains(e.target)&&!menu?.contains(e.target)){nav.classList.remove('is-open');menu?.setAttribute('aria-expanded','false')}});

 document.querySelectorAll('form label').forEach(label=>{const input=label.querySelector('input,select,textarea');if(!input)return;if(input.required&&!label.querySelector('.tfg-required')){const existing=[...label.children].find(e=>e.tagName==='SPAN'&&e.textContent.trim()==='必須');if(existing)existing.classList.add('tfg-required');else{const badge=document.createElement('span');badge.className='tfg-required';badge.textContent='必須';input.parentElement.insertBefore(badge,input)}}if(input.type==='checkbox')label.classList.add('tfg-consent');if(input.name?.includes('zip'))input.inputMode='numeric'});
 document.querySelectorAll('.tfg-btn-secondary').forEach(a=>{if(!/[→↗↓]/.test(a.textContent)){const arrow=document.createElement('span');arrow.textContent=' →';arrow.setAttribute('aria-hidden','true');a.append(arrow)}});
});

