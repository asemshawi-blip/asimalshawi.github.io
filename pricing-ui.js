/* واجهة التسعير — للمالك فقط. تعتمد على sb و S و esc من pm.html وجداول price_catalog / price_quotes / price_quote_items */
(function(){
const PR={cat:[],q:"",c:"",lim:40,lines:[],qid:null,saved:[],m:{title:"تسعيرة جديدة",branch:"",oh:10,pf:10,vat:1,steel:3}};
const nz=s=>String(s||"").replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").toLowerCase();
const f=n=>(Math.round((+n||0)*100)/100).toLocaleString("en-US");
const E=v=>typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $p=id=>document.getElementById(id);
const LV={market_low:"منخفض",market_fair:"عادل",market_high:"مرتفع",custom:"سعر يدوي"};
const age=d=>d?Math.floor((Date.now()-new Date(d))/864e5):9999;

async function loadCat(){let all=[],from=0;for(;;){const{data,error}=await sb.from("price_catalog").select("*").eq("is_active",true).order("category").order("code").range(from,from+999);if(error)throw error;all=all.concat(data||[]);if(!data||data.length<1000)break;from+=1000}PR.cat=all}
async function loadSaved(){const{data}=await sb.from("price_quotes").select("id,title,branch,updated_at").order("updated_at",{ascending:false}).limit(50);PR.saved=data||[]}

function unit(l,lv){let b=l.method==="custom"?+l.custom||0:+l[lv||l.method]||0;const k=+l.steel_kg||0;
 if(k&&l.method!=="custom"){const s=k*PR.m.steel;if(l.def)b-=l.inc?0:s;else b+=l.inc?s:0}return Math.max(b,0)}
function qty(l){const a=+l.q||0,L=+l.L||0,W=+l.W||0,D=+l.D||0;
 if(l.unit==="م²"&&L&&W)return a*L*W;if(l.unit==="م³"&&L&&W&&D)return a*L*W*D;if(l.unit==="م.ط"&&L)return a*L;return a}
function tot(lv){const m=PR.m;let s=0;PR.lines.forEach(l=>{s+=unit(l,l.method==="custom"?null:lv)*qty(l)});
 const oh=s*m.oh/100,pf=(s+oh)*m.pf/100,pre=s+oh+pf,vat=m.vat?pre*.15:0;return{s,oh,pf,pre,vat,t:pre+vat}}

function shell(){
 let r=$p("prRoot");if(r)r.remove();r=document.createElement("div");r.id="prRoot";r.className="modal";r.dir="rtl";
 r.innerHTML=`<div class="box prApp"><div class="prActions"><h3>💰 التسعير</h3><div><button class="btn alt" onclick="prNew()">+ جديدة</button> <button class="btn alt" onclick="prClose()">إغلاق</button></div></div>
 <div class="prGrid"><section><h4>كتالوج البنود <small id="prCnt"></small></h4><small>درجة الثقة: A مرجع رسمي · B سعر سوق منشور · C تقدير محلل</small>
 <div class="prRefTop"><input type="text" id="prQ" placeholder="ابحث: اسم، كود، مواصفة..." oninput="prSearch(this.value)"></div>
 <select id="prC" onchange="prCat(this.value)" style="margin:8px 0"></select>
 <div id="prList" class="priceList" style="max-height:62vh"></div>
 <details class="prCustom"><summary>إدارة الكتالوج</summary><div class="prBulk">تعديل أسعار التصنيف المختار بنسبة <input type="number" id="prPct" placeholder="مثال 5 أو -3" style="width:90px"> % <button class="btn" onclick="prBulk()">تطبيق</button></div></details></section>
 <section><h4>التسعيرة</h4><div class="prMeta"><div><label>العنوان</label><input id="mT" onchange="prM('title',this.value)"></div><div><label>الفرع / الموقع</label><input id="mB" onchange="prM('branch',this.value)"></div>
 <div><label>مصاريف عامة %</label><input type="number" id="mO" onchange="prM('oh',+this.value)"></div><div><label>ربح %</label><input type="number" id="mP" onchange="prM('pf',+this.value)"></div>
 <div><label>سعر حديد التسليح ر.س/كجم</label><input type="number" step="0.1" id="mS" onchange="prM('steel',+this.value)"></div><div><label>ضريبة 15%</label><select id="mV" onchange="prM('vat',+this.value)"><option value="1">تُضاف</option><option value="0">لا تُضاف</option></select></div></div>
 <div id="prQuote"></div>
 <div class="prRowActs" style="margin-top:10px"><button class="btn" onclick="prSave()">💾 حفظ</button><button class="btn alt" onclick="prCsv()">⬇ Excel/CSV</button><button class="btn alt" onclick="prCustomLine()">+ بند يدوي</button></div>
 <details class="prSaved"><summary>التسعيرات المحفوظة (<span id="prSN">0</span>)</summary><div id="prSaved"></div></details></section></div></div>`;
 document.body.appendChild(r);r.addEventListener("click",e=>{if(e.target===r)prClose()});
 const cs={};PR.G.forEach(x=>cs[x.category]=(cs[x.category]||0)+1);
 $p("prC").innerHTML=`<option value="">كل التصنيفات (${PR.G.length})</option>`+Object.keys(cs).sort().map(k=>`<option value="${E(k)}">${E(k)} (${cs[k]})</option>`).join("");
 meta();list();quote();saved()}
function meta(){const m=PR.m;$p("mT").value=m.title;$p("mB").value=m.branch;$p("mO").value=m.oh;$p("mP").value=m.pf;$p("mS").value=m.steel;$p("mV").value=m.vat}
function grp(){PR.G=[];PR.sel=PR.sel||{};const m=new Map();
 PR.cat.forEach(x=>{const p=x.name.split(" – ");
  if(/^R26-.+-\d+$/.test(x.code)&&p.length>1&&p[1].includes("، كمية")){const k=x.category+"|"+p[0];let g=m.get(k);
   if(!g){g={g:1,key:k,name:p[0],category:x.category,unit:x.unit,v:[]};m.set(k,g);PR.G.push(g)}
   const s=p.slice(1).join(" – ").split("، كمية");g.v.push({x,lv:s[0].trim(),qt:"كمية"+s[1]})}
  else PR.G.push(x)})}
function cur(g){const lvs=[...new Set(g.v.map(v=>v.lv))],qts=[...new Set(g.v.map(v=>v.qt))],s=PR.sel[g.key]||{};
 const lv=s.lv||(lvs.includes("متوسط")?"متوسط":lvs[0]),qt=s.qt||qts.find(q=>q.includes("متوسطة"))||qts[0];
 return{lvs,qts,lv,qt,v:g.v.find(v=>v.lv===lv&&v.qt===qt)||g.v.find(v=>v.lv===lv)||g.v[0]}}
function list(){const q=nz(PR.q).split(/\s+/).filter(Boolean);
 const a=PR.G.map((x,i)=>[x,i]).filter(([x])=>(!PR.c||x.category===PR.c)&&q.every(w=>nz(x.g?x.name+" "+x.category+" "+x.v.map(v=>v.lv).join(" "):x.code+" "+x.category+" "+x.name+" "+x.spec).includes(w)));
 $p("prCnt").textContent="— "+a.length+" بند";
 const cf=x=>{const c=(x.confidence||"C").toUpperCase();return ' <span class="prBadge" title="'+(c==="A"?"مرجع رسمي":c==="B"?"سعر سوق منشور موثق":"تقدير محلل — يحتاج عرض مقاول للتأكد")+'">ثقة '+c+'</span>'};
 const bd=x=>cf(x)+(age(x.checked_at)>120?' <span class="prBadge h">قديم +120 يوم</span>':"")+(+x.market_fair?"":' <span class="prBadge">بلا سعر</span>');
 $p("prList").innerHTML=a.slice(0,PR.lim).map(([x,i])=>{
  if(!x.g)return `<button class="prPick" onclick="prAdd('${E(x.code)}')"><b>${E(x.name)}</b><span>${E(x.category)} · ${E(x.unit)} · ${E(x.code)}</span><small>${f(x.market_low)} / <b>${f(x.market_fair)}</b> / ${f(x.market_high)} ر.س${bd(x)}</small></button>`;
  const c=cur(x),y=c.v.x,o=(a,s)=>a.map(t=>`<option${t===s?" selected":""}>${E(t)}</option>`).join("");
  return `<div class="prPick" style="cursor:default"><b>${E(x.name)}</b><span>${E(x.category)} · ${E(x.unit)} · ${x.v.length} خيار مجمّع</span>
  <div class="prDims"><label>المستوى / الحالة<select onchange="prSel(${i},'lv',this.value)">${o(c.lvs,c.v.lv)}</select></label><label>حجم الكمية<select onchange="prSel(${i},'qt',this.value)">${o(c.qts,c.v.qt)}</select></label></div>
  <small>${f(y.market_low)} / <b>${f(y.market_fair)}</b> / ${f(y.market_high)} ر.س / ${E(y.unit)}${bd(y)}</small><button class="btn" style="margin-top:4px" onclick="prAdd('${E(y.code)}')">+ أضف للتسعيرة</button></div>`}).join("")
  +(a.length>PR.lim?`<button class="prPick" onclick="prMore()" style="text-align:center">عرض المزيد (${a.length-PR.lim})</button>`:"")||'<div class="note">لا نتائج</div>'}
function bidInfo(l){const b=+l.bid||0;if(!b||l.method==="custom")return null;const lo=unit(l,"market_low"),fa=unit(l,"market_fair"),hi=unit(l,"market_high");
 if(!fa)return{t:"لا يوجد سعر مرجعي لهذا البند للمقارنة",c:"#475569",bg:"#f1f5f9",b,fa:0};
 let t,c,bg;
 if(b<lo*.85){t="⚠️ أقل بكثير من نطاق السوق — تأكد من المواصفة ونطاق العمل";c="#92400e";bg="#fffbeb"}
 else if(b<lo){t="✅ أقل من نطاق السوق";c="#166534";bg="#f0fdf4"}
 else if(b<=fa*1.05){t="✅ ضمن السعر العادل";c="#166534";bg="#f0fdf4"}
 else if(b<=hi){t="⚠️ فوق العادل — مجال للتفاوض";c="#92400e";bg="#fffbeb"}
 else{t="🔴 أعلى من نطاق السوق — راجع العرض";c="#991b1b";bg="#fef2f2"}
 return{t,c,bg,b,fa}}
const sg=v=>(v>=0?"+":"−")+f(Math.abs(v));
function bidV(l,n){const v=bidInfo(l);if(!v)return"";
 return `<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:${v.bg};color:${v.c};font-size:13px;line-height:1.7"><b>${v.t}</b>${v.fa?`<br><small>الفرق عن العادل: ${sg((v.b-v.fa)*n)} ر.س (${v.b>=v.fa?"+":"−"}${Math.round(Math.abs(v.b/v.fa-1)*100)}%) للكمية ${f(n)}</small>`:""}</div>`}
function bidSum(){let sumB=0,sumF=0,k=0;PR.lines.forEach(l=>{const b=+l.bid||0,fa=unit(l,"market_fair");if(!b||l.method==="custom"||!fa)return;const n=qty(l);sumB+=b*n;sumF+=fa*n;k++});
 if(!k)return"";const d=sumB-sumF;
 return `<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#eef2f7;font-size:13px;line-height:1.7"><b>مقارنة عرض المقاول (${k} بند، قبل الضريبة)</b><br>عرض المقاول: <b>${f(sumB)}</b> · العادل: <b>${f(sumF)}</b> · الفرق: <b>${sg(d)} ر.س</b> (${d>=0?"+":"−"}${Math.round(Math.abs(d/sumF)*100)}%)<br><small>النطاق السوقي تقديري ولا يغني عن المعاينة وطلب أكثر من عرض.</small></div>`}
function quote(){const L=PR.lines;let h=L.length?"":'<div class="note">اختر بنودًا من الكتالوج.</div>';
 L.forEach((l,i)=>{const u=unit(l),n=qty(l),ud=l.unit,dm=(ud==="م²"?"LW":ud==="م³"?"LWD":ud==="م.ط"?"L":"");
 h+=`<div class="prLine"><div class="prLineHead"><b>${E(l.name)}</b><button class="btn alt" onclick="prDel(${i})">✕</button></div><small>${E(l.category)} · ${E(l.code||"يدوي")}</small>
 <div class="prDims"><label>العدد<input type="number" step="any" value="${l.q}" onchange="prL(${i},'q',this.value)"></label>
 ${[["L","الطول م"],["W","العرض م"],["D","العمق م"]].filter(d=>dm.includes(d[0])).map(d=>`<label>${d[1]}<input type="number" step="any" value="${l[d[0]]||""}" onchange="prL(${i},'${d[0]}',this.value)"></label>`).join("")}
 <label>السعر<select onchange="prL(${i},'method',this.value)">${Object.keys(LV).map(k=>`<option value="${k}"${l.method===k?" selected":""}>${LV[k]}</option>`).join("")}</select></label>
 ${l.method==="custom"?`<label>سعر الوحدة<input type="number" step="any" value="${l.custom||""}" onchange="prL(${i},'custom',this.value)"></label>`:""}${l.method!=="custom"?`<label>سعر المقاول للوحدة<input type="number" step="any" placeholder="اختياري" value="${l.bid||""}" onchange="prL(${i},'bid',this.value)"></label>`:""}</div>
 ${+l.steel_kg&&l.method!=="custom"?`<label class="prSteel"><input type="checkbox" ${l.inc?"checked":""} onchange="prL(${i},'inc',this.checked)">يشمل حديد التسليح (${l.steel_kg} كجم/${E(ud)})</label>`:""}
 <div class="prBreak"><span>الكمية: <b>${f(n)}</b> ${E(ud)}</span><span>الوحدة: <b>${f(u)}</b></span><span>الإجمالي: <b>${f(u*n)} ر.س</b></span></div>${bidV(l,n)}</div>`});
 if(L.length){const a=tot("market_fair"),lo=tot("market_low"),hi=tot("market_high");
 h+=`<div class="prLine"><div class="prBreak"><span>المجموع: <b>${f(a.s)}</b></span><span>مصاريف عامة: ${f(a.oh)}</span><span>ربح: ${f(a.pf)}</span><span>ضريبة: ${f(a.vat)}</span></div>
 <div class="mcostbox" style="margin:6px 0"><span>الإجمالي النهائي</span><b>${f(a.t)} ر.س</b></div><small>النطاق المتوقع (منخفض ← مرتفع): ${f(lo.t)} ← ${f(hi.t)} ر.س</small>${bidSum()}</div>`}
 $p("prQuote").innerHTML=h}
function saved(){$p("prSN").textContent=PR.saved.length;$p("prSaved").innerHTML=PR.saved.map(q=>`<div class="prRowActs" style="margin:4px 0;align-items:center"><span style="flex:3">${E(q.title)} <small>${E(q.branch)}</small></span><button class="btn alt" onclick="prOpenQ('${q.id}')">فتح</button><button class="btn alt" onclick="prDelQ('${q.id}')">حذف</button></div>`).join("")||'<small>لا يوجد</small>'}

const W=window;
W.openPricing=async function(){if(S.role!=="owner")return;try{await Promise.all([loadCat(),loadSaved()]);grp();shell()}catch(e){uiAlert("تعذر تحميل التسعير: "+(e.message||e)+"\nتأكد من تشغيل pricing.sql في Supabase.")}};
W.prClose=()=>{const r=$p("prRoot");if(r)r.remove()};
W.prSearch=v=>{PR.q=v;PR.lim=40;list()};W.prCat=v=>{PR.c=v;PR.lim=40;list()};W.prMore=()=>{PR.lim+=60;list()};
W.prSel=(i,k,v)=>{const g=PR.G[i];PR.sel[g.key]={...(PR.sel[g.key]||{}),[k]:v};if(k==="lv"){const c=cur(g);if(!g.v.some(x=>x.lv===v&&x.qt===c.qt))delete PR.sel[g.key].qt}list()};
W.prM=(k,v)=>{PR.m[k]=v;quote()};
W.prNew=async()=>{if(PR.lines.length&&!(await uiConfirm("بدء تسعيرة جديدة؟ التغييرات غير المحفوظة ستضيع.")))return;PR.lines=[];PR.qid=null;PR.m={...PR.m,title:"تسعيرة جديدة",branch:""};meta();quote()};
W.prAdd=code=>{const x=PR.cat.find(y=>y.code===code);if(!x)return;const ex=PR.lines.find(l=>l.code===code);if(ex){ex.q=(+ex.q||0)+1;return quote()}
 PR.lines.push({code:x.code,category:x.category,name:x.name,spec:x.spec,unit:x.unit,q:1,L:"",W:"",D:"",method:"market_fair",custom:"",market_low:x.market_low,market_fair:x.market_fair,market_high:x.market_high,material_cost:x.material_cost,labor_cost:x.labor_cost,equipment_cost:x.equipment_cost,steel_kg:x.steel_kg_per_unit||0,def:!!x.steel_included_default,inc:!!x.steel_included_default,checked_at:x.checked_at,source:x.source});quote()};
W.prCustomLine=async()=>{const n=(await uiPrompt("اسم البند:"));if(!n)return;const u=(await uiPrompt("الوحدة (م² / م.ط / حبة / مقطوعية):","حبة"))||"حبة",p=+(await uiPrompt("سعر الوحدة قبل الضريبة (ر.س):","0"))||0;
 PR.lines.push({code:null,category:"بند يدوي",name:n,spec:"",unit:u,q:1,L:"",W:"",D:"",method:"custom",custom:p,market_low:p,market_fair:p,market_high:p,material_cost:0,labor_cost:0,equipment_cost:0,steel_kg:0,def:false,inc:false,source:"إدخال يدوي"});quote()};
W.prL=(i,k,v)=>{PR.lines[i][k]=v;quote()};W.prDel=i=>{PR.lines.splice(i,1);quote()};
W.prSave=async function(){if(!PR.lines.length)return uiAlert("أضف بنودًا أولًا");const m=PR.m;
 try{const row={title:m.title||"تسعيرة",branch:m.branch||"",overhead_pct:m.oh,profit_pct:m.pf,updated_at:new Date().toISOString()};let id=PR.qid;
 if(id){let r=await sb.from("price_quotes").update(row).eq("id",id);if(r.error)throw r.error;r=await sb.from("price_quote_items").delete().eq("quote_id",id);if(r.error)throw r.error}
 else{const r=await sb.from("price_quotes").insert(row).select("id").single();if(r.error)throw r.error;id=r.data.id;PR.qid=id}
 const hasBid=PR.lines.some(l=>+l.bid);const rows=PR.lines.map(l=>({quote_id:id,code:l.code,category:l.category,name:l.name,spec:l.spec||"",unit:l.unit,quantity:+l.q||1,length_m:+l.L||null,width_m:+l.W||null,depth_m:+l.D||null,material_cost:l.material_cost||0,labor_cost:l.labor_cost||0,equipment_cost:l.equipment_cost||0,market_low:l.market_low||0,market_fair:l.market_fair||0,market_high:l.market_high||0,pricing_method:"market",custom_unit_price:l.method==="custom"?(+l.custom||0):null,checked_at:l.checked_at||null,source:l.source||"",note:l.method,steel_kg_per_unit:l.steel_kg||0,include_steel:!!l.inc,...(hasBid?{contractor_price:+l.bid||null}:{})}));
 const r=await sb.from("price_quote_items").insert(rows);if(r.error)throw r.error;await loadSaved();saved();uiAlert("تم الحفظ ✓")}catch(e){uiAlert("تعذر الحفظ: "+(e.message||e)+(/contractor_price/.test(e.message||"")?"\nشغّل pricing_update_2026-12-06.sql في Supabase أولًا":""))}};
W.prOpenQ=async function(id){const[a,b]=await Promise.all([sb.from("price_quotes").select("*").eq("id",id).single(),sb.from("price_quote_items").select("*").eq("quote_id",id).order("created_at")]);
 if(a.error||b.error)return uiAlert((a.error||b.error).message);const q=a.data;PR.qid=id;PR.m={...PR.m,title:q.title,branch:q.branch,oh:+q.overhead_pct,pf:+q.profit_pct};
 PR.lines=(b.data||[]).map(r=>{const c=PR.cat.find(x=>x.code===r.code)||{},cu=r.custom_unit_price!=null;return{code:r.code,category:r.category,name:r.name,spec:r.spec,unit:r.unit,q:r.quantity,L:r.length_m||"",W:r.width_m||"",D:r.depth_m||"",method:cu?"custom":(LV[r.note]?r.note:"market_fair"),custom:cu?r.custom_unit_price:"",market_low:r.market_low,market_fair:r.market_fair,market_high:r.market_high,material_cost:r.material_cost,labor_cost:r.labor_cost,equipment_cost:r.equipment_cost,steel_kg:+r.steel_kg_per_unit||0,def:!!c.steel_included_default,inc:!!r.include_steel,checked_at:r.checked_at,source:r.source,bid:r.contractor_price||""}});meta();quote()};
W.prDelQ=async function(id){if(!(await uiConfirm("حذف هذه التسعيرة نهائيًا؟")))return;const r=await sb.from("price_quotes").delete().eq("id",id);if(r.error)return uiAlert(r.error.message);if(PR.qid===id)PR.qid=null;await loadSaved();saved()};
W.prBulk=async function(){const p=+$p("prPct").value;if(!PR.c)return uiAlert("اختر تصنيفًا أولًا");if(!p)return uiAlert("اكتب النسبة");
 const a=PR.cat.filter(x=>x.category===PR.c);if(!(await uiConfirm(`تعديل ${a.length} بند في «${PR.c}» بنسبة ${p}% ؟`)))return;const k=1+p/100,r2=v=>Math.round(v*k*100)/100,d=new Date().toISOString().slice(0,10);
 try{for(let i=0;i<a.length;i+=20)await Promise.all(a.slice(i,i+20).map(x=>sb.from("price_catalog").update({material_cost:r2(x.material_cost),labor_cost:r2(x.labor_cost),equipment_cost:r2(x.equipment_cost),market_low:r2(x.market_low),market_fair:r2(x.market_fair),market_high:r2(x.market_high),checked_at:d}).eq("code",x.code).then(r=>{if(r.error)throw r.error})));
 await loadCat();grp();list();uiAlert("تم التحديث ✓")}catch(e){uiAlert("تعذر التحديث: "+(e.message||e))}};
W.prCsv=function(){if(!PR.lines.length)return;const t=tot("market_fair");
 const rows=[["الكود","التصنيف","البند","الوحدة","الكمية","سعر الوحدة","الإجمالي","المصدر","سعر المقاول"]].concat(PR.lines.map(l=>[l.code||"",l.category,l.name,l.unit,qty(l),unit(l),unit(l)*qty(l),l.source||"",l.bid||""]),[[],["","","","","","المجموع",t.s],["","","","","","مصاريف عامة",t.oh],["","","","","","ربح",t.pf],["","","","","","ضريبة",t.vat],["","","","","","الإجمالي النهائي",t.t]]);
 const csv="\ufeff"+rows.map(r=>r.map(c=>`"${String(c==null?"":c).replace(/"/g,'""')}"`).join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download=(PR.m.title||"تسعيرة")+".csv";a.click()};
})();
