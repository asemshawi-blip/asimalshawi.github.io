/* منشئ التقرير العام — للمالك فقط. يُفتح من مركز التقارير (reports-ui.js).
   تحكم كامل: غلاف، مجموعات صور (فروع/مواقع)، توصيات، روابط خرائط، صفحات نص، ملخص، توقيع، ألوان، عدد الصور في الصفحة. */
(function(){
"use strict";
const KEY="pm_gen_report_v1";
const E=v=>typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isOwner=()=>typeof S!=="undefined"&&S.role==="owner";
const abs=u=>{try{return new URL(u,location.href).href}catch(e){return u}};
const AR=s=>String(s).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const hex=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||"")?v:d;
const url=u=>/^https?:\/\//i.test(String(u||"").trim())?String(u).trim():"";
const THEMES={dark:{hd:"#262626",bg:"#f4f3ee",ac:"#8b6b4a",ln:"#b9976b"},navy:{hd:"#102944",bg:"#ffffff",ac:"#bd6900",ln:"#ed8700"}};
const QUAL={hi:{n:"جودة عالية",s:2,j:.9},md:{n:"جودة متوسطة",s:1.5,j:.8},lo:{n:"ملف خفيف",s:1.15,j:.7}};
const DEF=()=>({title:"تقرير التوثيق الميداني للفروع",sub1:"الأكشاك والمواقع المحيطة",sub2:"منطقة الرياض، النطاق الشمالي",
  statsMode:"auto",statsCustom:"",unit:"فروع",arDigits:true,hdr:"عنوان القهوة | التوثيق الميداني",ftr:"تقرير الفروع",logo:null,
  cover:true,summary:true,closing:true,pageNums:true,perPage:4,mapLbl:"فتح موقع الفرع على خرائط جوجل",
  sumTitle:"ملخص بيانات الفروع",sumSub:"حصر الصور ومقاطع الفيديو وروابط المواقع",sumCol1:"رقم الفرع",
  sumNote:"مقاطع الفيديو الأصلية مرفقة في ملف مستقل، مرتبة حسب رقم الفرع.",cl1:"تحياتنا لكم",cl2:"فريق العمل",cl3:"",
  ...THEMES.dark,q:"hi",blocks:[]});
const newPh=()=>({t:"photos",name:"",sub:"صور الموقع والواجهات والمداخل",rec:"",map:"",vid:0,photos:[]});
const G={C:null,open:{},imp:null,tm:0};

function init(){
  if(G.C)return;G.C=DEF();
  try{const s=JSON.parse(localStorage.getItem(KEY)||"null");if(s&&typeof s==="object"){Object.assign(G.C,s);G.C.blocks=(s.blocks||[]).map(b=>({...b,photos:[]}))}}catch(e){}
  if(!G.C.blocks.length)G.C.blocks=[newPh()];
}
function save(){try{const c={...G.C,blocks:G.C.blocks.map(b=>({...b,photos:[]}))};localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}}

/* ---------- ضغط الصور ---------- */
async function cmp(f,max,q,png){
  let bmp;
  try{bmp=await createImageBitmap(f,{imageOrientation:"from-image"})}
  catch(e){bmp=await new Promise((res,rej)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=u})}
  const w=bmp.width||bmp.naturalWidth,h=bmp.height||bmp.naturalHeight,k=Math.min(1,max/Math.max(w,h));
  const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
  const x=c.getContext("2d");if(!png){x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height)}
  x.drawImage(bmp,0,0,c.width,c.height);
  const r={src:png?c.toDataURL("image/png"):c.toDataURL("image/jpeg",q),w:c.width,h:c.height};
  if(bmp.close)bmp.close();c.width=c.height=0;return r;
}
const fit=(w,h,bw,bh)=>{const r=Math.min(bw/w,bh/h);return [Math.round(w*r),Math.round(h*r)]};

/* ---------- توليد الصفحات ---------- */
function css(C){
  const hd=hex(C.hd,"#262626"),bg=hex(C.bg,"#f4f3ee"),ac=hex(C.ac,"#8b6b4a"),ln=hex(C.ln,"#b9976b");
  return `.gpg{width:794px;height:1123px;background:${bg};position:relative;overflow:hidden;direction:rtl;text-align:right;font-family:'Tajawal',Tahoma,sans-serif;color:#262626;line-height:1.6;box-sizing:border-box}
.gpg *{box-sizing:border-box;letter-spacing:0!important;word-spacing:0!important}
.gpg .gph{height:96px;background:${hd};color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 36px}
.gpg .gph .t{font-size:19px;font-weight:500}
.gpg .gph .lg{width:64px;height:64px;display:flex;align-items:center;justify-content:center}
.gpg .gpf{position:absolute;bottom:34px;right:40px;left:40px;border-top:2px solid ${ln};padding-top:8px;display:flex;justify-content:space-between;font-size:13px;color:#444}
.gpg .gbd{padding:30px 56px 0}
.gpg .gtr{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
.gpg h2{margin:0;font-size:31px;font-weight:800;line-height:1.3}
.gpg h2.big{font-size:34px}
.gpg .grc{background:#eceae4;border-radius:6px;padding:8px 14px;font-size:13.5px;max-width:300px;max-height:84px;overflow:hidden;font-weight:600}
.gpg .gsb{font-size:22px;margin-top:6px;font-weight:400}
.gpg .gmp{display:block;font-size:19px;color:${ac};margin-top:4px;text-decoration:none}
.gpg .grg{font-size:17px;margin-top:6px}
.gpg .ggrid{position:absolute;top:292px;right:56px;left:56px;display:grid}
.gpg .gc{display:flex;flex-direction:column;align-items:center}
.gpg .gc .gi{display:flex;align-items:center;justify-content:center;width:100%}
.gpg .gc .cp{margin-top:6px;font-size:14px;color:#333;line-height:1.4;text-align:center;max-height:22px;overflow:hidden}
.gpg .gcv{padding:77px 56px 0;text-align:center}
.gpg .gcl{margin:0 auto 26px;width:280px;height:280px;display:flex;align-items:center;justify-content:center}
.gpg .gcv h1{margin:0 0 8px;font-size:33px;font-weight:800;line-height:1.35}
.gpg .gcv .s1{font-size:23px;font-weight:300}.gpg .gcv .s2{font-size:19px;font-weight:700;margin-top:2px}.gpg .gcv .s3{font-size:19px;font-weight:700;margin-top:2px}
.gpg .glist{margin-top:22px;text-align:right;overflow:hidden;max-height:400px}
.gpg .glist .gr{display:flex;justify-content:space-between;border-bottom:1px solid #ddd9d0;font-size:18px}
.gpg .gtx{padding:14px 56px 0;font-size:18px;line-height:1.95;white-space:pre-wrap;height:850px;overflow:hidden}
.gpg table.gsm{width:calc(100% - 112px);margin:26px 56px 0;border-collapse:collapse;font-size:17px;text-align:center}
.gpg table.gsm th{padding:12px 6px;font-weight:800;font-size:17px}
.gpg table.gsm td{padding:11px 6px;border-bottom:1px solid #d6d2c8}
.gpg table.gsm tr.tt td{font-weight:800;border-bottom:0}
.gpg table.gsm a{color:${ac};text-decoration:none}
.gpg .gnt{padding:26px 56px 0;font-size:15px}
.gpg .gcls{text-align:center;margin-top:34px}
.gpg .gcls .c1{font-size:23px;font-weight:800}.gpg .gcls .c2{font-size:19px;font-weight:700;margin-top:2px}.gpg .gcls .c3{font-size:25px;font-weight:800;margin-top:6px}
.gpg .gem{padding:60px;text-align:center;color:#888;font-size:18px}`;
}
function lg(C,box){
  const L=C.logo||{src:abs("icon-512.png"),w:512,h:512},[w,h]=fit(L.w,L.h,box,box);
  return `<span class="${box>100?"gcl":"lg"}" style="${box>100?"margin:0 auto 26px;":""}"><img src="${E(L.src)}" style="width:${w}px;height:${h}px;display:block" alt=""></span>`;
}
function pages(C){
  const PB=C.blocks.filter(b=>b.t==="photos"),np=PB.reduce((a,b)=>a+b.photos.length,0),nv=PB.reduce((a,b)=>a+(+b.vid||0),0);
  const P=[];
  const nm=b=>E(b.name||"—");
  if(C.cover){
    let st="";
    if(C.statsMode==="auto"){st=`${PB.length} ${C.unit} | ${np} ${np===1?"صورة":"صورة"}${nv?` | ${nv} ${nv===1?"مقطع فيديو":"مقاطع فيديو"}`:""}`;if(C.arDigits)st=AR(st)}
    else if(C.statsMode==="custom")st=C.statsCustom||"";
    const big=PB.length>9;
    P.push(`<div class="gcv"><span class="gcl">${(()=>{const L=C.logo||{src:abs("icon-512.png"),w:512,h:512},[w,h]=fit(L.w,L.h,280,280);return `<img src="${E(L.src)}" style="width:${w}px;height:${h}px;display:block" alt="">`})()}</span><h1>${E(C.title)}</h1>${C.sub1?`<div class="s1">${E(C.sub1)}</div>`:""}${C.sub2?`<div class="s2">${E(C.sub2)}</div>`:""}${st?`<div class="s3">${E(st)}</div>`:""}
      ${PB.length?`<div class="glist">${PB.slice(0,14).map(b=>`<div class="gr" style="padding:${big?5:11}px 0"><b>${nm(b)}</b><span>${b.photos.length} ${b.photos.length===1?"صورة":"صور"}</span></div>`).join("")}</div>`:""}</div>`);
  }
  const [cols,rows]={1:[1,1],2:[1,2],4:[2,2],6:[2,3],9:[3,3]}[C.perPage]||[2,2];
  const GW=682,GH=748,gap=22,rg=14,cw=(GW-(cols-1)*gap)/cols,ih=Math.floor((GH-(rows-1)*rg)/rows)-30;
  C.blocks.forEach(b=>{
    if(b.t==="text"){P.push(`<div class="gbd"><h2>${nm(b)}</h2></div><div class="gtx">${E(b.body||"")}</div>`);return}
    const n=b.photos.length,mp=url(b.map),per=cols*rows,chunks=Math.max(1,Math.ceil(n/per));
    for(let k=0;k<chunks;k++){
      const ph=b.photos.slice(k*per,(k+1)*per),a=k*per+1,z=k*per+ph.length;
      const head=`<div class="gbd"><div class="gtr"><h2>${nm(b)}</h2>${b.rec?`<div class="grc">التوصية: ${E(b.rec)}</div>`:""}</div>${b.sub?`<div class="gsb">${E(b.sub)}</div>`:""}${mp?`<a class="gmp" href="${E(mp)}" target="_blank" rel="noopener" data-u="${E(mp)}">${E(C.mapLbl||"فتح الموقع على الخريطة")}</a>`:""}${n?`<div class="grg">الصور ${a} إلى ${z} من ${n}</div>`:""}</div>`;
      const cells=ph.map((p,j)=>{const [w,h]=fit(p.w,p.h,cw,ih);return `<div class="gc" style="height:${ih+30}px"><div class="gi" style="height:${ih}px"><img src="${E(p.src)}" style="width:${w}px;height:${h}px;display:block" alt=""></div><div class="cp">${E(p.cap||"صورة "+(a+j))}</div></div>`}).join("");
      P.push(head+(n?`<div class="ggrid" style="grid-template-columns:repeat(${cols},1fr);column-gap:${gap}px;row-gap:${rg}px">${cells}</div>`:`<div class="gem">لا توجد صور في هذه المجموعة</div>`));
    }
  });
  const closing=()=>`<div class="gcls">${C.cl1?`<div class="c1">${E(C.cl1)}</div>`:""}${C.cl2?`<div class="c2">${E(C.cl2)}</div>`:""}${C.cl3?`<div class="c3">${E(C.cl3)}</div>`:""}</div>`;
  if(C.summary&&PB.length){
    const R=PB.map(b=>`<tr><td>${nm(b)}</td><td>${b.photos.length}</td><td>${+b.vid||0}</td><td>${url(b.map)?`<a href="${E(url(b.map))}" target="_blank" rel="noopener" data-u="${E(url(b.map))}">فتح الموقع</a>`:"-"}</td></tr>`),per=11;
    const nl=Math.max(1,Math.ceil(R.length/per));
    for(let k=0;k<nl;k++){
      const last=k===nl-1,part=R.slice(k*per,(k+1)*per);
      const tot=last?`<tr class="tt"><td>الإجمالي</td><td>${np}</td><td>${nv}</td><td>${PB.length} ${PB.length===1?"موقع":"مواقع"}</td></tr>`:"";
      let h=`<div class="gbd"><h2 class="big">${E(C.sumTitle)}</h2>${C.sumSub?`<div class="gsb" style="font-size:19px">${E(C.sumSub)}</div>`:""}</div><table class="gsm"><thead><tr><th>${E(C.sumCol1)}</th><th>الصور</th><th>الفيديو</th><th>الموقع</th></tr></thead><tbody>${part.join("")}${tot}</tbody></table>`;
      if(last){
        if(C.sumNote)h+=`<div class="gnt">${E(C.sumNote)}</div>`;
        if(C.closing){if(part.length<=7)h+=closing();else{P.push(h);h=`<div class="gbd" style="padding-top:60px">${closing()}</div>`}}
      }
      P.push(h);
    }
  }else if(C.closing)P.push(`<div class="gbd" style="padding-top:80px">${closing()}</div>`);
  return P.map((inner,i)=>`<div class="gpg"><div class="gph"><span class="t">${E(C.hdr)}</span>${lg(C,64)}</div>${inner}${C.pageNums?`<div class="gpf"><span>${E(C.ftr)}</span><span>${i+1}</span></div>`:""}</div>`);
}
function prevHtml(){
  const C=G.C,P=pages(C),w=Math.min(typeof innerWidth==="number"?innerWidth:900,1000)-90,s=Math.max(.3,Math.min(1,w/794));
  return `<style>${css(C)}.gpw{position:relative;margin:0 auto 14px;box-shadow:0 4px 18px #0002;overflow:hidden;background:#fff}.gpw .gpg{position:absolute;top:0;right:0;transform-origin:top right}</style><div class="lbl" style="margin-bottom:8px">${P.length} صفحة</div>`+P.map(p=>`<div class="gpw" style="width:${Math.round(794*s)}px;height:${Math.round(1123*s)}px"><div style="position:absolute;top:0;right:0;width:794px;height:1123px;transform:scale(${s});transform-origin:top right">${p.replace('class="gpg"','class="gpg" style="position:relative"')}</div></div>`).join("");
}
function upd(){
  clearTimeout(G.tm);G.tm=setTimeout(()=>{save();const el=document.getElementById("gPrev");if(el)el.innerHTML=prevHtml()},350);
}
const msg=t=>{const m=document.getElementById("gMsg");if(m)m.textContent=t||""};
function gRender(){const b=document.getElementById("rptBox"),y=b?b.scrollTop:0;render();const n=document.getElementById("rptBox");if(n)n.scrollTop=y;save()}

/* ---------- التصدير ---------- */
const fname=()=>(G.C.title+" "+new Date().toISOString().slice(0,10)).replace(/[\\/:*?"<>|]+/g," ").trim();
function saveBlob(blob,name){
  try{if(typeof isMob==="function"&&isMob()&&navigator.canShare){const f=new File([blob],name,{type:blob.type});if(navigator.canShare({files:[f]})){navigator.share({files:[f],title:name}).catch(()=>{});return}}}catch(e){}
  const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
window.gPdf=async function(){
  if(G.busy)return;const C=G.C,P=pages(C);if(!P.length)return uiAlert("لا توجد صفحات");
  G.busy=true;msg("تحميل المكتبات…");let root;
  try{
    await loadLib("html2canvas.min.js?v=22");await loadLib("jspdf.umd.min.js");
    if(document.fonts){await Promise.all(["300","400","500","600","700","800"].map(w=>document.fonts.load(w+" 16px Tajawal","ابتثجحخدذرزسشصضطظعغفقكلمنهوىيءأإآؤئة٠١٢٣٤٥٦٧٨٩ Aa0").catch(()=>0)));await document.fonts.ready}
    root=document.createElement("div");root.style.cssText="position:fixed;left:-12000px;top:0;pointer-events:none";document.body.appendChild(root);
    const st=document.createElement("style");st.textContent=css(C);root.appendChild(st);
    const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:"p",unit:"pt",format:"a4",compress:true}),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),k=W/794,Q=QUAL[C.q]||QUAL.hi;
    try{Intl.Segmenter=undefined}catch(e){}
    for(let i=0;i<P.length;i++){
      msg(`إنتاج الصفحة ${i+1} من ${P.length}…`);
      const w=document.createElement("div");w.innerHTML=P[i];const pg=w.firstElementChild;root.appendChild(pg);
      await Promise.all([...pg.querySelectorAll("img")].map(async im=>{if(!(im.complete&&im.naturalWidth))await new Promise(r=>{im.onload=im.onerror=r;setTimeout(r,8000)});try{await im.decode()}catch(e){}}));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const links=[...pg.querySelectorAll("a[data-u]")],pr=pg.getBoundingClientRect(),L=links.map(a=>{const r=a.getBoundingClientRect();return {u:a.getAttribute("data-u"),x:r.left-pr.left,y:r.top-pr.top,w:r.width,h:r.height}});
      const cv=await html2canvas(pg,{scale:Q.s,backgroundColor:"#ffffff",logging:false,useCORS:true,windowWidth:1280,windowHeight:1280});
      if(i)doc.addPage();doc.addImage(cv.toDataURL("image/jpeg",Q.j),"JPEG",0,0,W,H);cv.width=cv.height=0;
      L.forEach(l=>{try{doc.link(l.x*k,l.y*k,l.w*k,l.h*k,{url:l.u})}catch(e){}});
      pg.remove();
    }
    msg("حفظ الملف…");saveBlob(doc.output("blob"),fname()+".pdf");msg("تم إنشاء PDF ✔ ("+P.length+" صفحة)");
  }catch(e){msg("");uiAlert("تعذر إنشاء PDF: "+(e.message||e))}
  finally{if(root)root.remove();G.busy=false}
};
window.gPrint=function(){
  const C=G.C,P=pages(C);
  const h=`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${E(fname())}</title><link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800&display=swap" rel="stylesheet"><style>${css(C)}@page{size:A4;margin:0}html,body{margin:0;padding:0}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.gpg{page-break-after:always;break-after:page}.gpg:last-child{page-break-after:auto}</style></head><body>${P.join("")}</body></html>`;
  const f=document.createElement("iframe");f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(f);
  const d=f.contentWindow.document;d.open();d.write(h);d.close();
  setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){uiAlert("تعذر فتح الطباعة")}setTimeout(()=>f.remove(),90000)},1200);
};

/* ---------- معالجات الواجهة ---------- */
window.gSet=(k,v)=>{G.C[k]=k==="perPage"?+v:v;upd()};
window.gTog=(k,v)=>{G.C[k]=!!v;upd()};
window.gB=(i,k,v)=>{const b=G.C.blocks[i];if(b){b[k]=k==="vid"?Math.max(0,parseInt(v)||0):v;upd()}};
window.gCap=(i,j,v)=>{const p=G.C.blocks[i]&&G.C.blocks[i].photos[j];if(p){p.cap=v;upd()}};
window.G_open=(k,v)=>{G.open[k]=!!v};
window.gTheme=n=>{Object.assign(G.C,THEMES[n]);gRender()};
window.gAdd=t=>{G.C.blocks.push(t==="text"?{t:"text",name:"",body:""}:newPh());gRender()};
window.gDel=async i=>{if(!(await uiConfirm("حذف هذه المجموعة بكل صورها؟")))return;G.C.blocks.splice(i,1);G.imp=null;gRender()};
window.gDup=i=>{const b=G.C.blocks[i];G.C.blocks.splice(i+1,0,JSON.parse(JSON.stringify(b)));gRender()};
window.gMv=(i,d)=>{const L=G.C.blocks,j=i+d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];G.imp=null;gRender()};
window.gPm=(i,j,d)=>{const L=G.C.blocks[i].photos,t=j+d;if(t<0||t>=L.length)return;[L[j],L[t]]=[L[t],L[j]];gRender()};
window.gPd=(i,j)=>{G.C.blocks[i].photos.splice(j,1);gRender()};
window.gReset=async()=>{if(!(await uiConfirm("إعادة ضبط كل الإعدادات والصور؟")))return;G.C=DEF();G.C.blocks=[newPh()];G.imp=null;gRender()};
window.gLogo=async f=>{if(!f)return;try{G.C.logo=await cmp(f,600,0,true);gRender()}catch(e){uiAlert("تعذر قراءة الشعار")}};
window.gLogoClear=()=>{G.C.logo=null;gRender()};
window.gAddPh=async(i,files)=>{
  const b=G.C.blocks[i];if(!b||!files||!files.length)return;const L=[...files];
  for(let n=0;n<L.length;n++){msg(`معالجة الصورة ${n+1} من ${L.length}…`);try{const r=await cmp(L[n],1600,.82);b.photos.push({...r,cap:""})}catch(e){}}
  msg("");gRender();
};
window.gImpOpen=async i=>{
  if(G.imp&&G.imp.i===i){G.imp=null;return gRender()}
  G.imp={i,pid:"",list:null,sel:{}};gRender();
};
window.gImpLoad=async pid=>{
  if(!G.imp)return;G.imp.pid=pid;G.imp.list=null;G.imp.sel={};if(!pid)return gRender();gRender();
  try{
    const {data,error}=await sb.from("entries").select("id,file_path,file_type,body").eq("project_id",pid).eq("kind","media").not("file_path","is",null).order("created_at",{ascending:true}).limit(300);
    if(error)throw error;const L=(data||[]).filter(e=>(e.file_type||"").startsWith("image"));
    await sign(L.map(e=>e.file_path));G.imp.list=L;
  }catch(e){uiAlert("تعذر تحميل صور المشروع: "+(e.message||e));G.imp.list=[]}
  gRender();
};
window.gImpSel=(id,v)=>{if(G.imp)G.imp.sel[id]=!!v};
window.gImpAll=v=>{if(G.imp&&G.imp.list){G.imp.list.forEach(e=>G.imp.sel[e.id]=!!v);gRender()}};
window.gImpAdd=async()=>{
  const im=G.imp;if(!im||!im.list)return;const b=G.C.blocks[im.i],L=im.list.filter(e=>im.sel[e.id]);
  if(!L.length)return uiAlert("حدد صورة واحدة على الأقل");
  for(let n=0;n<L.length;n++){
    msg(`جلب الصورة ${n+1} من ${L.length}…`);
    try{const r=await fetch(S.urls[L[n].file_path]);if(!r.ok)throw 0;const bl=await r.blob(),c=await cmp(bl,1600,.82);b.photos.push({...c,cap:String(L[n].body||"").slice(0,60)})}catch(e){}
  }
  msg("");G.imp=null;gRender();
};

/* ---------- الواجهة ---------- */
const UI=`.gTop{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.gTop h3{margin:4px 0}
.gSec{border:1px solid #e3e9ef;border-radius:12px;margin:10px 0;background:#fff}.gSec>summary{cursor:pointer;padding:10px 14px;font-weight:800;color:#102944;font-size:15.5px}
.gSec .gIn{padding:2px 14px 14px}.gGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:0 12px}
.gChk{display:flex;gap:6px;align-items:center;font-size:14px;margin:8px 0}.gChk input{width:auto;margin:0}
.gClr{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0}.gClr label{font-size:13px;display:flex;gap:5px;align-items:center}.gClr input{width:40px;height:32px;padding:0;margin:0}
.gBlk{border:1px solid #e3e9ef;border-right:4px solid #ed8700;border-radius:12px;padding:10px 12px;margin:10px 0;background:#fbfcfd}
.gBh{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.gBh b{color:#102944}.gBh button,.gT button{background:#eef2f6;color:#102944;border:0;border-radius:6px;padding:3px 9px;cursor:pointer;font-family:inherit}
.gTh{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin:8px 0}
.gT{border:1px solid #e3e9ef;border-radius:8px;padding:5px;background:#fff;display:flex;flex-direction:column;gap:4px}.gT img{width:100%;height:90px;object-fit:cover;border-radius:5px}.gT input{margin:0;padding:4px 6px;font-size:12px}.gT span{display:flex;gap:3px;justify-content:center}
.gUp{display:inline-flex;align-items:center;gap:6px;background:#eef2f6;border-radius:10px;padding:8px 14px;cursor:pointer;font-weight:700;color:#102944;font-size:14px}
.gImp{background:#f4f6fa;border-radius:10px;padding:10px;margin:8px 0}.gImg{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px;margin:8px 0;max-height:260px;overflow:auto}.gImg label{position:relative;display:block;cursor:pointer}.gImg img{width:100%;height:72px;object-fit:cover;border-radius:6px}.gImg input{position:absolute;top:4px;right:4px;width:18px;height:18px;margin:0}
.gPrevBox{background:#e9edf2;border-radius:12px;padding:12px;margin-top:6px;max-height:none}`;
function injectUI(){if(document.getElementById("genCss"))return;const s=document.createElement("style");s.id="genCss";s.textContent=UI;document.head.appendChild(s)}
const fld=(lbl,k,ph)=>`<label class="lbl">${lbl}</label><input value="${E(G.C[k])}" placeholder="${E(ph||"")}" oninput="gSet('${k}',this.value)">`;
const chk=(lbl,k)=>`<label class="gChk"><input type="checkbox" ${G.C[k]?"checked":""} onchange="gTog('${k}',this.checked)"> ${lbl}</label>`;
const sec=(k,t,h)=>`<details class="gSec" ${G.open[k]===false?"":"open"} ontoggle="G_open('${k}',this.open)"><summary>${t}</summary><div class="gIn">${h}</div></details>`;
function blockHtml(b,i){
  const nb=G.C.blocks.length,ctl=`<span class="gT" style="display:flex;gap:4px;border:0;padding:0;flex-direction:row;background:none"><button onclick="gMv(${i},-1)" ${i?"":"disabled"} aria-label="أعلى">▲</button><button onclick="gMv(${i},1)" ${i<nb-1?"":"disabled"} aria-label="أسفل">▼</button><button onclick="gDup(${i})" aria-label="نسخ">⧉</button><button onclick="gDel(${i})" aria-label="حذف">🗑</button></span>`;
  if(b.t==="text")return `<div class="gBlk"><div class="gBh"><b>${i+1}. 📝 صفحة نص</b>${ctl}</div><label class="lbl">العنوان</label><input value="${E(b.name)}" oninput="gB(${i},'name',this.value)"><label class="lbl">النص (يتسع لنحو 1800 حرف في الصفحة)</label><textarea rows="6" style="width:100%" oninput="gB(${i},'body',this.value)">${E(b.body)}</textarea></div>`;
  const im=G.imp&&G.imp.i===i?G.imp:null;
  const imp=im?`<div class="gImp"><select onchange="gImpLoad(this.value)"><option value="">اختر المشروع…</option>${S.projects.map(p=>`<option value="${E(p.id)}" ${String(im.pid)===String(p.id)?"selected":""}>${E(p.name)}</option>`).join("")}</select>${im.pid&&!im.list?`<div class="lbl">جاري تحميل الصور…</div>`:""}${im.list?(im.list.length?`<div class="gImg">${im.list.map(e=>`<label><img src="${E(S.urls[e.file_path]||"")}" loading="lazy" alt=""><input type="checkbox" ${im.sel[e.id]?"checked":""} onchange="gImpSel('${e.id}',this.checked)"></label>`).join("")}</div><button class="btn alt" onclick="gImpAll(true)">تحديد الكل</button> <button class="btn alt" onclick="gImpAll(false)">إلغاء التحديد</button> <button class="btn" onclick="gImpAdd()">＋ إضافة المحدد</button>`:`<div class="lbl">لا توجد صور في هذا المشروع</div>`):""}</div>`:"";
  return `<div class="gBlk"><div class="gBh"><b>${i+1}. 📷 ${E(b.name||"مجموعة صور")} <small style="color:#647589">(${b.photos.length} صورة)</small></b>${ctl}</div>
  <div class="gGrid"><div><label class="lbl">الاسم (مثال: الفرع 3304)</label><input value="${E(b.name)}" oninput="gB(${i},'name',this.value)"></div><div><label class="lbl">العنوان الفرعي</label><input value="${E(b.sub)}" oninput="gB(${i},'sub',this.value)"></div>
  <div><label class="lbl">رابط الموقع على الخريطة (اختياري)</label><input dir="ltr" value="${E(b.map)}" placeholder="https://maps.google.com/..." oninput="gB(${i},'map',this.value)"></div><div><label class="lbl">عدد مقاطع الفيديو (للملخص)</label><input type="number" min="0" value="${+b.vid||0}" oninput="gB(${i},'vid',this.value)"></div></div>
  <label class="lbl">التوصية (اختياري، تظهر في أعلى كل صفحة من المجموعة)</label><input value="${E(b.rec)}" oninput="gB(${i},'rec',this.value)">
  ${b.photos.length?`<div class="gTh">${b.photos.map((p,j)=>`<div class="gT"><img src="${E(p.src)}" alt=""><input value="${E(p.cap)}" placeholder="صورة ${j+1}" oninput="gCap(${i},${j},this.value)" aria-label="تعليق الصورة"><span><button onclick="gPm(${i},${j},-1)" aria-label="تقديم">▶</button><button onclick="gPm(${i},${j},1)" aria-label="تأخير">◀</button><button onclick="gPd(${i},${j})" aria-label="حذف">✕</button></span></div>`).join("")}</div>`:`<div class="lbl" style="margin:8px 0">لا توجد صور بعد (الصور لا تُحفظ بين الجلسات، أعد رفعها عند فتح التقرير لاحقا).</div>`}
  <label class="gUp">＋ رفع صور من الجهاز<input type="file" accept="image/*" multiple hidden onchange="gAddPh(${i},this.files);this.value=''"></label> <button class="btn alt" style="margin:0" onclick="gImpOpen(${i})">🖼 من صور مشروع</button>${imp}</div>`;
}
window.genModal=function(typeSel){
  if(!isOwner())return "";injectUI();init();const C=G.C,sel=(k,o)=>`<select onchange="gSet('${k}',this.value)">${o.map(([v,n])=>`<option value="${v}" ${String(C[k])===String(v)?"selected":""}>${n}</option>`).join("")}</select>`;
  const cover=sec("cov","1) الغلاف والهوية",`${chk("إظهار صفحة الغلاف","cover")}<div class="gGrid"><div>${fld("عنوان التقرير","title")}</div><div>${fld("سطر فرعي 1","sub1")}</div><div>${fld("سطر فرعي 2 (المنطقة مثلا)","sub2")}</div>
   <div><label class="lbl">سطر الإحصائيات في الغلاف</label>${sel("statsMode",[["auto","تلقائي (عدد المجموعات والصور والفيديو)"],["custom","نص مخصص"],["none","بدون"]])}</div><div>${fld("نص مخصص للإحصائيات","statsCustom")}</div><div>${fld("اسم المجموعات بالجمع (فروع / مواقع / مشاريع)","unit")}</div>
   <div>${fld("نص الترويسة (الشريط العلوي)","hdr")}</div><div>${fld("نص التذييل","ftr")}</div></div>${chk("أرقام عربية (٠١٢) في سطر الإحصائيات","arDigits")}${chk("ترقيم الصفحات","pageNums")}
   <div style="margin-top:6px"><label class="gUp">🖼 رفع الشعار<input type="file" accept="image/*" hidden onchange="gLogo(this.files[0]);this.value=''"></label> ${C.logo?`<button class="btn alt" style="margin:0" onclick="gLogoClear()">إزالة الشعار</button> <span class="lbl">شعار مخصص</span>`:`<span class="lbl">يُستخدم شعار النظام حتى ترفع شعارك</span>`}</div>`);
  const look=sec("lk","2) المظهر والتخطيط",`<div class="gClr"><button class="btn alt" style="margin:0" onclick="gTheme('dark')">داكن وكريمي (مثل نموذجك)</button><button class="btn alt" style="margin:0" onclick="gTheme('navy')">كحلي وبرتقالي</button></div>
   <div class="gClr"><label>الشريط العلوي <input type="color" value="${hex(C.hd,"#262626")}" oninput="gSet('hd',this.value)"></label><label>الخلفية <input type="color" value="${hex(C.bg,"#f4f3ee")}" oninput="gSet('bg',this.value)"></label><label>الروابط <input type="color" value="${hex(C.ac,"#8b6b4a")}" oninput="gSet('ac',this.value)"></label><label>خط التذييل <input type="color" value="${hex(C.ln,"#b9976b")}" oninput="gSet('ln',this.value)"></label></div>
   <div class="gGrid"><div><label class="lbl">عدد الصور في الصفحة</label>${sel("perPage",[["1","1 (كبيرة)"],["2","2"],["4","4 (مثل نموذجك)"],["6","6"],["9","9"]])}</div><div>${fld("نص رابط الخريطة","mapLbl")}</div></div>`);
  const cont=sec("ct","3) المحتوى (مجموعات الصور والنصوص)",`${C.blocks.map(blockHtml).join("")}<button class="btn" onclick="gAdd('photos')">＋ مجموعة صور</button> <button class="btn alt" onclick="gAdd('text')">＋ صفحة نص</button>`);
  const fin=sec("fn","4) الملخص والختام",`${chk("صفحة ملخص (جدول الصور والفيديو والمواقع)","summary")}<div class="gGrid"><div>${fld("عنوان الملخص","sumTitle")}</div><div>${fld("وصف الملخص","sumSub")}</div><div>${fld("عنوان العمود الأول","sumCol1")}</div></div>${fld("ملاحظة تحت الجدول","sumNote")}
   ${chk("توقيع الختام","closing")}<div class="gGrid"><div>${fld("السطر 1","cl1")}</div><div>${fld("السطر 2","cl2")}</div><div>${fld("السطر 3 (الأسماء)","cl3")}</div></div>`);
  return `<div class="modal"><div class="box rptM" id="rptBox"><div class="gTop"><h3>✍️ تقرير عام — تحكم كامل</h3><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${typeSel||""}<button class="btn alt" style="margin:0" onclick="modal(null)">إغلاق</button></span></div>
  <div class="rptAct rptBar"><button class="btn" onclick="gPdf()">📄 PDF</button><button class="btn alt" onclick="gPrint()">🖨 طباعة</button>${sel("q",Object.keys(QUAL).map(k=>[k,QUAL[k].n]))}<button class="btn alt" onclick="gReset()">↺ إعادة ضبط</button><span class="lbl" id="gMsg"></span></div>
  <div class="lbl">الإعدادات تُحفظ تلقائيا على جهازك. الصور تُحفظ في الجلسة الحالية فقط.</div>
  ${cover}${look}${cont}${fin}<h4 style="margin:14px 0 4px">المعاينة</h4><div class="gPrevBox" id="gPrev">${prevHtml()}</div></div></div>`;
};
})();
