(()=>{
  function install(){
    const top=document.querySelector('.topbar'),nav=document.querySelector('.sb-nav');
    if(!top||!nav||top.querySelector('.cf-search'))return;
    const demo=!!document.getElementById('demo-pill');
    const icons={
      icerik:['M2 4h16v14H2zM2 8h16M6 2v4M14 2v4','M8 10l5 3-5 3z','draw'],
      garanti:['M10 2l7 3v5q0 5-7 8-7-3-7-8V5z','M6 10l3 3 5-6','draw'],
      simule:['M2 5h16M2 10h16M2 15h16','M6 3v4M13 8v4M8 13v4','slide'],
      memnuniyet:['M3 3h18v15h-9l-6 4v-4H3zM7 8h2M15 8h2','M7 12q5 6 10 0','draw'],
      abonelik:['M3 10a9 9 0 0 1 17-3M20 2v6h-6M21 14a9 9 0 0 1-17 3M4 22v-6h6','M12 8v5l3 1','draw'],
      subeag:['M8 2h8v6H8zM2 16h7v6H2zM15 16h7v6h-7z','M12 8v4M5 16v-4h14v4','draw'],
      demirbas:['M3 4h18v14H3zM1 21h22','M7 11l3 3 7-7','draw'],
      bayiag:['M2 21h20M5 18v-5M11 18V9M17 18V6','M3 9l6-5 4 1 7-3M16 2h4v4','draw'],
      insan:['M9 3a4 4 0 1 0 .1 0M2 21a7 7 0 0 1 14 0','M15 11l3 3 5-6','draw'],
      proje:['M2 4h20v16H2zM9 4v16M16 4v16','M4 8h3M11 12h3M18 16h2','slide'],
      sozlesme:['M4 2h9l5 5v14H4zM13 2v6h5M7 11h8','M7 17q4-7 4-2t5 0','draw'],
      lojistik:['M3 4h9q5 0 5 4t-5 4H8q-5 0-5 4h12','M12 13l3 3-3 3','slide'],
      kalite:['M6 4H3v14h14V4h-3M7 2h6v4H7z','M6 11l3 3 5-6','draw'],
      depo:['M2 17V7l8-5 8 5v10H2z','M6 17V9h8v8M6 12h8m-8 3h8','hop'],
      crm:['M2 17v-1a5 5 0 0 1 10 0v1M10 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M13 3a3 3 0 0 1 0 6m1 3q4 1 4 5','slide'],
      sadakat:['M10 17 3 10C-1 4 6 0 10 5c4-5 11-1 7 5Z','M5 9h3l1-2 2 5 1-3h3','pulse'],
      vardiya:['M3 4h14v13H3zM3 8h14M7 2v4m6-4v4','M7 12l2 2 4-4','draw'],
      atolye:['M2 17V8l5 3V8l5 3 1-8h3l2 14z','M5 14h1m3 0h1m3 0h1','hop'],
      tahmin:['M2 2v16h16','M4 14l4-6 4 3 6-8M13 3h5v5','draw'],
      satinal:['M2 3h2l3 10h9l2-7H6M8 16v1m7-1v1','M9 8l2 2 4-6','draw'],
      mudur:['M3 3v14h14M6 13l4-5 3 2 4-6','M13 4h4v4','hop'],
      gider:['M4 2h12v16l-3-2-3 2-3-2-3 2Z','M7 6h6m-6 4h4m2 0h.2','draw'],
      tahsilat:['M2 6h16v11H2zM3 6l11-4v4','M18 10h-6v4h6m-3-2h.2','slide'],
      teslimtakip:['M2 5h10v9H2zM12 8h3l3 3v3h-6','M7 15a2 2 0 1 1-4 0 2 2 0 1 1 4 0m10 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0','slide'],
      'rapor-arsivi':['M2 3h16v4H2zM4 7v10h12V7','M7 14v-2m3 2v-4m3 4v-3','hop'],
      rapor:['M4 2h8l4 4v12H4zM12 2v5h4','M7 14l2-3 2 1 2-3','draw'],
      siparis:['M4 3h12v14H4zM4 8h12m-8 0v9','M11 11h2m-2 3h2','draw'],
      onay:['M16 10v7H3V4h9','M7 9l3 3 8-9','draw']
    };
    function paint(){
      nav.querySelectorAll('a[data-v]').forEach(a=>{
        const parts=icons[a.dataset.v],svg=a.querySelector('svg');
        if(!parts||!svg||svg.dataset.cf===a.dataset.v)return;
        svg.dataset.cf=a.dataset.v;svg.removeAttribute('data-a');
        svg.innerHTML='<path d="'+parts[0]+'"/><path class="cf-'+parts[2]+'" pathLength="1" d="'+parts[1]+'"/>';
      });
    }
    nav.addEventListener('click',e=>{
      const icon=e.target.closest('a')?.querySelector('[data-cf]');if(!icon)return;
      icon.classList.remove('cf-click');void icon.getBoundingClientRect();icon.classList.add('cf-click');
      icon.addEventListener('animationend',()=>icon.classList.remove('cf-click'),{once:true});
    },true);
    paint();new MutationObserver(paint).observe(nav,{childList:true,subtree:true});
    const style=document.createElement('style');
    style.textContent=`
    .sb-nav a:hover .ni,.sb-foot a:hover .ni{transform:none!important}
    :is(a[href],button:enabled,summary,select:enabled,[role=button],[data-go],[data-act],input[type=checkbox],input[type=radio],tr[data-q],tr[data-sku]){cursor:pointer!important}
    .crm [data-move] label[hidden]{display:none!important}
    .sb-nav a,.sb-nav a *,[data-pick],.crm button:not(:disabled),.crm button:not(:disabled) *{cursor:pointer}
    button:disabled,[aria-disabled=true]{cursor:not-allowed!important}
    @keyframes cf-slide{0%{transform:translateX(-4px);opacity:.15}65%{transform:translateX(1px)}}
    @keyframes cf-hop{0%{transform:translateY(3px);opacity:.1}60%{transform:translateY(-1px)}}
    @keyframes cf-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
    @keyframes cf-pulse{45%{transform:scale(1.32)}}
    @media(prefers-reduced-motion:no-preference){
      .sb-nav a [data-cf].cf-click path:last-child{animation:var(--motion) .55s ease both;transform-box:fill-box;transform-origin:center}
      .cf-slide{--motion:cf-slide}.cf-hop{--motion:cf-hop}.cf-pulse{--motion:cf-pulse}.cf-draw{--motion:cf-draw;stroke-dasharray:1}
    }
    .cf-search{position:relative;margin-left:auto;flex:0 1 370px;min-width:155px;z-index:45}
    .cf-search input{width:100%;height:40px;border:1px solid #d7e1d9;border-radius:12px;background:#fff;color:#193b2a;font:inherit;font-size:14px;padding:0 46px 0 36px;box-sizing:border-box}
    .cf-search input:focus{outline:2px solid #84ac91;outline-offset:1px}
    .cf-search>svg{position:absolute;left:12px;top:11px;width:18px;color:#55715e;pointer-events:none}
    .cf-search kbd{position:absolute;right:10px;top:10px;font:11px system-ui;padding:2px 5px;background:#eef4ee;border-radius:5px;pointer-events:none}
    #cf-list{position:absolute;right:0;top:47px;width:min(420px,88vw);box-sizing:border-box;max-height:min(58vh,480px);overflow:auto;background:white;border:1px solid #dce6df;border-radius:15px;box-shadow:0 16px 45px #193b2a24;padding:7px;color:#173c2b}
    #cf-list a{display:block;padding:10px;border-radius:10px;color:inherit;text-decoration:none;font-size:14px;font-weight:600}
    #cf-list a:hover,#cf-list a[aria-selected=true]{background:#eef6ef}
    #cf-list small{display:block;font-weight:400;color:#53695e;margin-top:3px;line-height:1.4}
    .topbar:has(.cf-search){position:relative;z-index:31;overflow:visible}
    @media(max-width:760px){.topbar:has(.cf-search){position:sticky;flex-wrap:wrap;top:0}.cf-search{flex:1;order:1}.topbar .demo-pill,.topbar .pn-top{order:2;flex-basis:100%}.cf-search kbd{display:none}.cf-search input{padding-right:10px;font-size:16px}}
    `;
    document.head.append(style);
    const wrap=document.createElement('div');wrap.className='cf-search';
    wrap.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="m13 13 5 5"/></svg><input type="search" role="combobox" aria-label="Panelde ürün ara" placeholder="Ürün veya işlem ara" aria-expanded="false" aria-controls="cf-list" autocomplete="off"><kbd>Ctrl K</kbd><div id="cf-list" role="listbox" hidden></div>';
    top.append(wrap);
    const input=wrap.querySelector('input'),list=wrap.lastElementChild;
    const norm=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i').replace(/[^a-z0-9]+/g,' ').trim();
    const data=window.CALFA_CATALOG.map(x=>({...x,route:demo?x.demo:x.v}));
    nav.querySelectorAll('a[data-v]').forEach(a=>{
      if(!data.some(x=>x.route===a.dataset.v)&&a.getAttribute('href')?.startsWith('#'))data.push({n:a.querySelector('span')?.textContent||a.textContent,route:a.dataset.v,d:'Panel menüsü'});
    });
    let pos=0;
    function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')}
    function mark(){
      [...list.children].forEach((a,i)=>a.setAttribute('aria-selected',String(i===pos)));
      const a=list.children[pos];if(a){input.setAttribute('aria-activedescendant',a.id);list.scrollTop=Math.max(0,a.offsetTop-list.clientHeight/2)}
    }
    function render(){
      const q=norm(input.value),ws=q.split(' ');
      const rank=x=>norm(x.n)===q?3:norm(x.n).startsWith(q)?2:norm(x.n).includes(q)?1:0;
      const hits=data.filter(x=>ws.every(w=>norm([x.n,x.d,x.k,x.g,x.route].join(' ')).includes(w))).sort((a,b)=>rank(b)-rank(a));
      list.replaceChildren();pos=0;
      hits.forEach((x,i)=>{
        const a=document.createElement('a'),sub=document.createElement('small');
        const external=demo&&!document.querySelector('.sb-nav a[data-v="'+x.route+'"]')&&!window.CALFA_DASH?.V?.[x.route];
        a.href=external?'panel.html#'+x.v:'#'+x.route;
        a.textContent=x.n+(external?' · Gerçek panel ↗':'');a.id='cf-result-'+i;a.setAttribute('role','option');
        sub.textContent=x.d;a.append(sub);list.append(a);
      });
      if(!hits.length)list.textContent='Sonuç yok. Daha kısa bir ifade dene.';
      list.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');mark();
    }
    input.onfocus=input.oninput=input.onclick=render;
    input.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();close();input.blur();return}
      if(e.key==='Tab'){close();return}
      if(!list.children.length)return;
      if(e.key==='Enter'){e.preventDefault();list.children[pos].click()}
      if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();pos=(pos+(e.key==='ArrowDown'?1:-1)+list.children.length)%list.children.length;mark()}
    };
    list.onclick=e=>{if(e.target.closest('a')){close();input.value='';input.blur()}};
    document.addEventListener('pointerdown',e=>{if(!wrap.contains(e.target))close()});
    function focus(e){if(!input.getClientRects().length)return;e.preventDefault();e.stopImmediatePropagation();input.focus();input.select();render()}
    window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')focus(e)},true);
    document.getElementById('pn-find')?.addEventListener('click',focus,true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
