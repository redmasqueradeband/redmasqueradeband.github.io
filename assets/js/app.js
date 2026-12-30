// 3D digipak bootstrap (ES module)

  import { initDigipak } from "./digipak.js";
  const host=document.getElementById("dp3d"), chips=document.querySelectorAll(".dp-ctrl .chip");
  let dp=null;
  const mark=v=>chips.forEach(c=>c.classList.toggle("on",c.dataset.view===v));
  try{
    dp=initDigipak(host,{onBooklet:()=>window.openBooklet()}); host.classList.add("ready");
  }catch(e){ console.warn(e); host.classList.add("no-gl"); }
  chips.forEach(c=>c.addEventListener("click",()=>{
    const v=c.dataset.view;
    if(v==="booklet"){ if(dp) dp.pullBooklet(); else window.openBooklet(); mark("open"); return; }
    mark(v); dp&&dp.setView(v);
    document.getElementById("dpHint").textContent = v==="open" ? "Tap the CD to lift it · tap the booklet to read it" : "Drag to rotate · pinch or scroll to zoom";
  }));
  host.addEventListener("dp:view",e=>{ mark(e.detail); dp&&dp.setView(e.detail);
    document.getElementById("dpHint").textContent="Tap the CD to lift it · tap the booklet to read it"; });
