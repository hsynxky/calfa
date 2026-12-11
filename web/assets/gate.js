(function(){try{
var d=document.documentElement,ls=localStorage,ss=sessionStorage;
var th=ls.getItem('calfa-theme');if(th==='dark'||(th==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))d.setAttribute('data-ct','dark');
var h=location.hash;if(h==='#demo'||h.indexOf('#demo/')===0){ls.setItem('calfa-demo','1');ss.setItem('calfa-demo','1');ss.setItem('calfa-splash','1');try{history.replaceState(null,'','#'+(h.slice(6)||'genel'))}catch(e){}}
var auth=ls.getItem('calfa-auth'),demo=ls.getItem('calfa-demo')&&ss.getItem('calfa-demo');
if(!auth&&!demo){location.replace('kaydol.html#panel');return}
var sp=ss.getItem('calfa-splash');if(sp==='bend')d.classList.add('sp-static');if(sp==='1'||sp==='bend'||!ss.getItem('calfa-seen')){d.classList.add('is-splash');d.setAttribute('data-splash',ls.getItem('calfa-demo')?'demo':'user')}
ss.removeItem('calfa-splash');ss.setItem('calfa-seen','1');
}catch(e){}})();