// Red Masquerade – EPK page logic
(function(){
  "use strict";
  const $=s=>document.querySelector(s);
  // ---- safety helpers: everything that goes into innerHTML is escaped, every link is checked ----
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl=u=>{ try{ const x=new URL(u,location.href); return (x.protocol==="https:"||x.protocol==="mailto:")?x.href:""; }catch(e){ return ""; } };
  const safeAsset=u=>/^assets\/[\w\/.-]+\.(jpe?g|png|webp)$/i.test(u||"")?u:"";
  const ytId=id=>/^[A-Za-z0-9_-]{11}$/.test(id||"")?id:"";
  const ICONS={
    instagram:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 4.8a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zm5.2-9.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>',
    facebook:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.4H7.6V14h2.8v8h3.1z"/></svg>',
    mail:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.4L4 7.2V17h16V7.2l-8 5.2zM4.6 7l7.4 4.8L19.4 7H4.6z"/></svg>'
  };
  const sbtn=(href,label,icon)=>{const a=document.createElement("a");a.className="sbtn";a.href=safeUrl(href)||"#";
    if(!a.href.startsWith("mailto:")){a.target="_blank";a.rel="noopener noreferrer";} a.innerHTML=(ICONS[icon]||"")+esc(label); return a;};
  // probe an image; calls ok(url) only if it loads
  const probe=(url,ok)=>{url=safeAsset(url); if(!url) return; const i=new Image();i.onload=()=>ok(url);i.src=url;};

  // generic links
  document.querySelectorAll("[data-link]").forEach(el=>{
    const v=safeUrl(LINKS[el.dataset.link]); if(!v){el.hidden=true;return;}
    el.href=v; el.target="_blank"; el.rel="noopener noreferrer";
  });
  // emails: decoded only here, and written into the page only when their section approaches the viewport
  const mail=k=>{ const v=EMAILS[k]; if(!v) return "";
    try{ const d=atob(v).split("").reverse().join(""); return /^[^@\s<>"']+@[^@\s<>"']+\.[a-z]{2,}$/i.test(d)?d:""; }catch(e){ return ""; } };
  const whenSeen=(sel,fn)=>{ const el=$(sel); if(!el) return;
    const o=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ o.disconnect(); fn(); } },{rootMargin:"300px 0px"}); o.observe(el); };
  document.querySelectorAll("[data-mail]").forEach(el=>{
    if(!mail(el.dataset.mail)){ el.hidden=true; const w=el.closest("[data-wrap]"); if(w) w.hidden=true; }
  });
  whenSeen("#contacts",()=>document.querySelectorAll("[data-mail]").forEach(el=>{
    const v=mail(el.dataset.mail); if(v){ el.href="mailto:"+encodeURI(v); el.textContent=v; }
  }));

  // members: photo turns to colour with a slight zoom (hover on desktop, tap on phones)
  MEMBERS.forEach(m=>{
    const b=document.createElement("button"); b.className="member r"; b.type="button"; b.setAttribute("aria-label",m.name+", "+m.role);
    b.innerHTML=`<div class="ph empty" data-initial="${esc(m.name[0])}"></div><div class="name"><h3>${esc(m.name)}</h3><p>${esc(m.role)}</p></div>`;
    probe(m.photo,u=>{const ph=b.querySelector(".ph");ph.classList.remove("empty");ph.style.backgroundImage=`url("${u}")`;});
    b.addEventListener("click",()=>{const o=!b.classList.contains("open");
      document.querySelectorAll(".member.open").forEach(x=>x.classList.remove("open")); if(o) b.classList.add("open");});
    $("#members").append(b);
  });


  // videos
  VIDEOS.forEach(v=>{
    const c=document.createElement("div"); c.className="video r";
    const id=ytId(v.id);
    // click-to-load: a local button stands in for the player; YouTube is contacted only after the click
    const inner=id?`<button class="yt" type="button" aria-label="Play ${esc(v.title)} on YouTube"><span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span><span class="note">Plays from YouTube</span></button>`:`<div class="soon">${esc(v.soon||"Coming soon")}</div>`;
    c.innerHTML=`<div class="frame">${inner}</div><div class="t">${esc(v.title)}</div>`;
    if(id){
      const btn=c.querySelector(".yt");
      if(v.thumb) probe(v.thumb,u=>{btn.classList.add("has-thumb");btn.style.backgroundImage=`url("${u}")`;});
      btn.addEventListener("click",()=>{
        const f=document.createElement("iframe");
        f.src=`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1`;
        f.title=`${v.title} – Red Masquerade`; f.referrerPolicy="strict-origin-when-cross-origin";
        f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen=true;
        btn.replaceWith(f); f.focus();
      });
    }
    $("#videoGrid").append(c);
  });

  // merch
  MERCH.forEach(m=>{
    const c=document.createElement("div"); c.className="item r";
    c.innerHTML=`<div class="ph empty" data-label="${esc(m.name)}"></div><div class="meta"><h3>${esc(m.name)}</h3>${m.price?`<span class="price">${esc(m.price)}</span>`:""}</div>`;
    const ph=c.querySelector(".ph");
    if(m.photos && m.photos.length){
      // carousel: cycles while hovered (desktop); tap or swipe (touch)
      c.classList.add("carousel"); ph.classList.remove("empty");
      const sl=m.photos.map(safeAsset).filter(Boolean).map((u,i)=>{const d=document.createElement("div");d.className="sl"+(i?"":" on");d.style.backgroundImage=`url("${u}")`;ph.append(d);return d;});
      const dots=document.createElement("div");dots.className="dots";dots.innerHTML=sl.map((_,i)=>`<i class="${i?"":"on"}"></i>`).join("");ph.append(dots);
      let k=0,t=null;
      const go=n=>{sl[k].classList.remove("on");dots.children[k].classList.remove("on");k=(n+sl.length)%sl.length;sl[k].classList.add("on");dots.children[k].classList.add("on");};
      if(matchMedia("(hover:hover)").matches){
        ph.addEventListener("mouseenter",()=>{go(k+1);t=setInterval(()=>go(k+1),1300);});
        ph.addEventListener("mouseleave",()=>{clearInterval(t);t=null;});
      }
      let x0=null,swiped=false;
      ph.addEventListener("touchstart",e=>{x0=e.touches[0].clientX;swiped=false;},{passive:true});
      ph.addEventListener("touchend",e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40){swiped=true;go(k+(dx<0?1:-1));}});
      ph.addEventListener("click",()=>{if(swiped){swiped=false;return;} if(!t)go(k+1);});
    } else {
      probe(m.photo,u=>{ph.classList.remove("empty");ph.style.backgroundImage=`url("${u}")`;});
    }
    $("#merchGrid").append(c);
  });
  if(safeUrl(LINKS.instagram)) $("#buyRow").append(sbtn(LINKS.instagram,"DM on Instagram","instagram"));
  whenSeen("#merch",()=>{ if(mail("band")) $("#buyRow").append(sbtn("mailto:"+encodeURI(mail("band"))+"?subject=Merch","Email us","mail")); });

  // contacts
  if(safeUrl(LINKS.instagram)) $("#socials").append(sbtn(LINKS.instagram,"Instagram","instagram"));
  if(safeUrl(LINKS.facebook))  $("#socials").append(sbtn(LINKS.facebook,"Facebook","facebook"));
  whenSeen("#contacts",()=>{ const v=mail("band"); if(v){ const m=sbtn("mailto:"+encodeURI(v),v,"mail"); m.classList.add("addr"); $("#socials").append(m); } });
  if(!LINKS.instagram && !LINKS.facebook && !mail("band")) $("#socials").closest("[data-wrap]").hidden=true;
  $("#agencyName").textContent=AGENCY.name;
  if(safeUrl(AGENCY.url)){$("#agencyName").innerHTML=`<a href="${esc(safeUrl(AGENCY.url))}" target="_blank" rel="noopener noreferrer">${esc(AGENCY.name)}</a>`;}



  // landing logo: intro plays once, then the idle glitch loop takes over (same final frame = invisible hand-off)
  (function(){
    const intro=$("#logoVid"), idle=$("#logoIdle"); if(!intro||!idle) return;
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){ intro.removeAttribute("autoplay"); intro.pause(); return; }
    // Fallback: if the browser refuses to autoplay video (e.g. iOS Low Power Mode, data saver),
    // show the same animation as GIFs (intro once, then the idle loop), which those modes still animate.
    let started=false;
    intro.addEventListener("playing",()=>{ started=true; },{once:true});
    const gifFallback=()=>{
      if(started) return; started=true;
      const lv=intro.parentNode, img=new Image();
      img.alt="Red Masquerade"; img.decoding="async";
      img.onload=()=>{
        lv.querySelectorAll("video").forEach(v=>{ v.pause(); v.remove(); });
        lv.append(img);
        const idleGif=new Image(); idleGif.src="assets/logo-idle.gif";             // preload while the intro plays
        setTimeout(()=>{ img.src=idleGif.src; },3200);                              // same hand-off time as the videos
      };
      img.src="assets/logo-intro.gif";
    };
    intro.muted=true;                                                               // some iOS versions need the property, not just the attribute
    const pp=intro.play(); if(pp&&pp.catch) pp.catch(gifFallback);
    setTimeout(()=>{ if(!started && intro.paused) gifFallback(); },2500);
    intro.addEventListener("ended",()=>{
      idle.currentTime=0;
      const p=idle.play(); const swap=()=>intro.classList.add("done");
      if(p&&p.then) p.then(()=>requestAnimationFrame(swap)).catch(()=>{}); else swap();   // if idle can't play, the intro stays on its last frame
    });
  })();


  // ---------- booklet flipbook ----------
  (function(){
    // reading order: booklet front cover = right half of spread 3, then spreads 4-10, back cover = left half of spread 3
    const B="assets/digipak/booklet/";
    const pages=[B+"s03-R.jpg"]; for(let i=4;i<=10;i++){const n=String(i).padStart(2,"0"); pages.push(B+`s${n}-L.jpg`,B+`s${n}-R.jpg`);} pages.push(B+"s03-L.jpg");
    const bk=$("#bk"), L=pages.length/2; let n=0;                    // n = leaves turned
    const leaves=[];
    for(let i=0;i<L;i++){
      const lf=document.createElement("div"); lf.className="leaf";
      lf.innerHTML=`<div class="page front"><img loading="lazy" decoding="async" src="${pages[2*i]}" alt="Booklet page ${2*i+1}"></div>`+
                   `<div class="page back"><img loading="lazy" decoding="async" src="${pages[2*i+1]}" alt="Booklet page ${2*i+2}"></div>`;
      bk.append(lf); leaves.push(lf);
    }
    function render(){
      leaves.forEach((lf,i)=>{ const t=i<n; lf.classList.toggle("turned",t); lf.style.zIndex = t ? i+1 : L-i; });
      bk.style.transform = n===0 ? "translateX(-25%)" : n===L ? "translateX(25%)" : "none";
      $("#bkCount").textContent = n===0 ? "Cover" : n===L ? "Back" : `${2*n} – ${2*n+1} / ${pages.length}`;
      $("#bkPrev").disabled = n===0; $("#bkNext").disabled = n===L;
    }
    const next=()=>{ if(n<L){n++;render();} }, prev=()=>{ if(n>0){n--;render();} };
    $("#bkNext").addEventListener("click",next); $("#bkPrev").addEventListener("click",prev);
    // swipe
    let sx=null, moved=false;
    const st=$("#bkStage");
    st.addEventListener("pointerdown",e=>{sx=e.clientX;moved=false;});
    st.addEventListener("pointermove",e=>{ if(sx!==null && Math.abs(e.clientX-sx)>10) moved=true; });
    st.addEventListener("pointerup",e=>{ if(sx===null) return; const dx=e.clientX-sx; sx=null;
      if(Math.abs(dx)>40){ dx<0?next():prev(); return; }
      // tap: open the tapped page full size
      const img=e.target.closest(".page")?.querySelector("img"); if(img && !moved){ $("#lbImg").src=img.src; $("#lb").classList.add("on"); document.body.style.overflow="hidden"; }
    });
    addEventListener("keydown",e=>{ if($("#lb").classList.contains("on")){ if(e.key==="Escape") closeLb(); return; }
      if($("#booklet").classList.contains("on")){ if(e.key==="ArrowRight") next(); if(e.key==="ArrowLeft") prev(); } });
    function closeLb(){ $("#lb").classList.remove("on"); document.body.style.overflow=""; }
    $("#lbX").addEventListener("click",closeLb);
    $("#lb").addEventListener("click",e=>{ if(e.target.id==="lb") closeLb(); });
    render();
    window.openBooklet=()=>{ $("#booklet").classList.add("on"); document.body.style.overflow="hidden"; };
    const closeBk=()=>{ $("#booklet").classList.remove("on"); document.body.style.overflow=""; };
    $("#bkClose").addEventListener("click",closeBk);
    $("#booklet").addEventListener("click",e=>{ if(e.target.id==="booklet") closeBk(); });
    addEventListener("keydown",e=>{ if(e.key==="Escape" && $("#booklet").classList.contains("on") && !$("#lb").classList.contains("on")) closeBk(); });
  })();

  $("#year").textContent=new Date().getFullYear();

  // bar + menu
  const bar=$("#bar"), nav=$("#nav"), btn=$("#menuBtn");
  const onScroll=()=>bar.classList.toggle("solid", scrollY>40 || nav.classList.contains("open"));
  addEventListener("scroll",onScroll,{passive:true}); onScroll();
  btn.addEventListener("click",()=>{const o=nav.classList.toggle("open"); btn.setAttribute("aria-expanded",o); btn.textContent=o?"Close":"Menu"; onScroll();});
  nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");btn.textContent="Menu";btn.setAttribute("aria-expanded",false);onScroll();}));

  // reveal + glitch
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting) return;
    e.target.classList.add("in");
    const gs=e.target.classList.contains("glitch")?[e.target]:e.target.querySelectorAll(".glitch");
    gs.forEach(g=>{g.classList.add("on");setTimeout(()=>g.classList.remove("on"),800);});
    io.unobserve(e.target);
  }),{threshold:.15});
  document.querySelectorAll(".r").forEach(el=>io.observe(el));

})();
