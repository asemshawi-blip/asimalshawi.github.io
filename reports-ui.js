/* مركز التقارير — للمالك فقط. يعتمد على sb و S و MT و esc و loadLib و timing من pm.html.
   يعرض خانة في أعلى الرئيسية، وتفتح كل بطاقة تقريرا قابلا للمعاينة والتصدير PDF / طباعة / Excel (CSV). */
(function(){
"use strict";
const LOC="ar-u-ca-gregory-nu-latn";
const E=v=>typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const M=v=>v==null||v===""||isNaN(+v)?"-":(+v).toLocaleString("en-US",{maximumFractionDigits:2});
const pd=s=>s?new Date(String(s).slice(0,10)+"T00:00:00"):null;
const D=d=>{if(!d)return "-";const x=typeof d==="string"&&d.length===10?pd(d):new Date(d);return isNaN(x)?"-":x.toLocaleDateString(LOC,{day:"numeric",month:"short",year:"numeric"})};
const DT=d=>d?new Date(d).toLocaleString(LOC,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"-";
const T0=()=>{const x=new Date();x.setHours(0,0,0,0);return x};
const days=(a,b)=>Math.round((b-a)/864e5);
const cp=v=>Math.max(0,Math.min(100,parseInt(v)||0));
const cutT=(s,n)=>{s=String(s==null?"":s).replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n).trimEnd()+"…":s};
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const isOwner=()=>typeof S!=="undefined"&&S.role==="owner";
const B=(t,tone)=>({t:String(t),h:`<span class="xb x${tone||"m"}">${E(t)}</span>`});
const BAR=p=>({t:p+"%",h:`<div class="xbar"><i style="width:${p}%"></i></div>${p}%`});
const mOK=()=>typeof MT!=="undefined"&&!MT.err&&Array.isArray(MT.t);

const TYPES=[
 {k:"exec",ic:"📋",n:"الملخص التنفيذي",d:"حالة كل المشاريع ونسب الإنجاز في صفحة واحدة"},
 {k:"late",ic:"⏰",n:"المشاريع المتأخرة",d:"ما تجاوز موعد التسليم وعدد أيام التأخر"},
 {k:"plan",ic:"📈",n:"الإنجاز مقابل الزمن",d:"هل كل مشروع متقدم أو متأخر عن خطته"},
 {k:"fin",ic:"💰",n:"التكاليف والتسعير",d:"قيم المشاريع وتسعيرات الترميم وتكلفة الصيانة"},
 {k:"mnt",ic:"🔧",n:"تقرير الصيانة",d:"الطلبات حسب المرحلة والفرع والتكلفة"},
 {k:"iss",ic:"🚧",n:"المعوقات المفتوحة",d:"معوقات المشاريع والصيانة التي لم تُحل"},
 {k:"act",ic:"🕘",n:"سجل النشاط",d:"ما تم في النظام خلال الفترة ومن قام به"},
 {k:"full",ic:"🗂",n:"التقرير الشامل",d:"كل التقارير أعلاه في ملف واحد"},
 {k:"gen",ic:"✍️",n:"تقرير عام (تحكم كامل)",d:"ابنِ تقريرك بنفسك: غلاف، صور، توصيات، ملخص وتوقيع"},
 {k:"project",ic:"🏗",n:"تقرير مشروع تفصيلي",d:"تقرير PDF بالصور والتحديثات لمشروع واحد"}
];
const RP={col:false,type:"exec",per:"all",from:"",to:"",st:"",ty:"",hid:false,pid:"",rep:null,busy:false,d:{},pdfBusy:false};

/* ---------- الفترة والفلاتر ---------- */
function rng(){
  const n=new Date(),e=new Date(n);e.setHours(23,59,59,999);let s=null,t=e;
  switch(RP.per){
    case "m":s=new Date(n.getFullYear(),n.getMonth(),1);break;
    case "30":s=new Date(n.getTime()-30*864e5);break;
    case "90":s=new Date(n.getTime()-90*864e5);break;
    case "y":s=new Date(n.getFullYear(),0,1);break;
    case "c":s=RP.from?new Date(RP.from+"T00:00:00"):null;t=RP.to?new Date(RP.to+"T23:59:59"):e;break;
    default:return null;
  }
  return {s,t};
}
const inR=d=>{const r=rng();if(!r||!d)return true;const x=new Date(d);return (!r.s||x>=r.s)&&x<=r.t};
const perTxt=()=>{const r=rng();return r?(r.s?D(r.s):"البداية")+" ← "+D(r.t):"كل الفترات"};
const PJ=()=>S.projects.filter(p=>(RP.hid||!p.hidden)&&(!RP.st||p.status===RP.st)&&(!RP.ty||(p.ptype||"new")===RP.ty));
const pName=id=>{const p=S.projects.find(x=>String(x.id)===String(id));return p?p.name:"-"};
const stB=s=>B(ST[s]?ST[s][0]:s,s==="done"?"g":s==="run"?"o":"b");
const tyT=p=>TYN[p.ptype||"new"]||"إنشاء";
const lateDays=p=>{const e=pd(p.due);return e&&p.status!=="done"?days(e,T0()):0};

/* ---------- تحميل البيانات الإضافية ---------- */
async function load(force){
  const d=RP.d;
  if(typeof loadM==="function"&&typeof MT!=="undefined"&&!MT.err&&(force||!MT.t.length)){try{await loadM()}catch(e){}}
  const need=["iss","full"].includes(RP.type),needA=["act"].includes(RP.type);
  if(need&&(force||!d.iss)){
    let all=[],err=null;
    for(let o=0;o<3000;o+=1000){
      const {data,error}=await sb.from("entries").select("id,project_id,body,created_at,resolved,author_role").eq("kind","issues").order("created_at",{ascending:false}).range(o,o+999);
      if(error){err=error;break}all=all.concat(data||[]);if(!data||data.length<1000)break;
    }
    d.iss=err?null:all;
  }
  if(needA&&(force||!d.act)){
    const {data,error}=await sb.from("activity_log").select("*").order("created_at",{ascending:false}).limit(1500);
    d.act=error?null:(data||[]);
  }
}

/* ---------- بناة التقارير: كل قسم {h,kpis,cols,rows,note} ---------- */
function bExec(){
  const P=PJ(),c=k=>P.filter(p=>p.status===k).length,late=P.filter(p=>timing(p)&&timing(p).late).length;
  const avg=P.length?Math.round(P.reduce((a,p)=>a+cp(p.progress),0)/P.length):0,sum=P.reduce((a,p)=>a+(+p.price||0),0);
  const k=[["إجمالي المشاريع",P.length],["التصميم",c("plan")],["قيد التنفيذ",c("run")],["تم التسليم",c("done")],["متأخرة",late,late?"bad":"good"],["متوسط الإنجاز",avg+"%"],["إجمالي قيم المشاريع",M(sum)+" ر.س"]];
  if(mOK())k.push(["طلبات صيانة مفتوحة",MT.t.filter(t=>!t.closed_at).length]);
  const ord={run:0,plan:1,done:2};
  const rows=[...P].sort((a,b)=>(ord[a.status]-ord[b.status])||String(a.due||"9").localeCompare(String(b.due||"9"))).map((p,i)=>{
    const t=timing(p);
    return [i+1,p.name,p.loc||"-",tyT(p),stB(p.status),BAR(cp(p.progress)),D(p.start_date),D(p.due),t?B(t.t,t.late?"r":"g"):"-"];
  });
  return [{h:"الملخص التنفيذي",kpis:k,cols:["#","المشروع","الموقع","النوع","الحالة","الإنجاز","البداية","التسليم","الموقف"],rows}];
}
function bLate(){
  const P=PJ().filter(p=>lateDays(p)>0).sort((a,b)=>lateDays(b)-lateDays(a));
  return [{h:"المشاريع المتأخرة عن موعد التسليم",
    kpis:[["عدد المتأخرة",P.length,P.length?"bad":"good"],["أطول تأخر",P.length?lateDays(P[0])+" يوم":"-"],["متوسط التأخر",P.length?Math.round(P.reduce((a,p)=>a+lateDays(p),0)/P.length)+" يوم":"-"]],
    cols:["المشروع","الموقع","التسليم المتوقع","أيام التأخر","الإنجاز","مدير المشروع","المقاول","مدير الموقع"],
    rows:P.map(p=>[p.name,p.loc||"-",D(p.due),B(lateDays(p)+" يوم","r"),BAR(cp(p.progress)),p.pm_name||"-",p.contractor_name||"-",p.site_manager||"-"]),
    note:P.length?"":"لا توجد مشاريع متأخرة ضمن الفلاتر الحالية ✅"}];
}
function bPlan(){
  const t0=T0(),P=PJ().filter(p=>p.status!=="done");
  const R=P.map(p=>{const s=pd(p.start_date),e=pd(p.due);let el=null;if(s&&e&&e>s)el=Math.max(0,Math.min(100,Math.round((t0-s)/(e-s)*100)));const pr=cp(p.progress);return {p,pr,el,v:el==null?null:pr-el}});
  R.sort((a,b)=>(a.v==null)-(b.v==null)||(a.v||0)-(b.v||0));
  const beh=R.filter(r=>r.v!=null&&r.v<-10).length,ahd=R.filter(r=>r.v!=null&&r.v>10).length,ok=R.filter(r=>r.v!=null&&r.v>=-10&&r.v<=10).length;
  return [{h:"الإنجاز الفعلي مقابل الزمن المنقضي",
    kpis:[["مشاريع جارية",R.length],["متأخرة عن الخطة",beh,beh?"bad":"good"],["مطابقة للخطة",ok],["متقدمة",ahd]],
    cols:["المشروع","البداية","التسليم","الزمن المنقضي","الإنجاز الفعلي","الفرق","التقييم"],
    rows:R.map(r=>[r.p.name,D(r.p.start_date),D(r.p.due),r.el==null?"-":BAR(r.el),BAR(r.pr),r.v==null?"-":(r.v>0?"+":"")+r.v+"%",r.v==null?B("بدون جدول","m"):r.v<-10?B("متأخر عن الخطة","r"):r.v>10?B("متقدم","g"):B("مطابق","b")]),
    note:"الزمن المنقضي = نسبة الأيام المنقضية من مدة المشروع (من البداية إلى التسليم). الفرق أكبر من 10% يُعدّ تقدما أو تأخرا."}];
}
function bFin(){
  const P=PJ().filter(p=>p.price||p.rq_total),sum=P.reduce((a,p)=>a+(+p.price||0),0);
  const rqA=P.filter(p=>p.rq_status==="approved").reduce((a,p)=>a+(+p.rq_total||0),0),rqP=P.filter(p=>p.rq_status&&p.rq_status!=="approved"&&p.rq_status!=="rejected").reduce((a,p)=>a+(+p.rq_total||0),0);
  const S1={h:"قيم المشاريع وتسعيرات الترميم",kpis:[["إجمالي قيم المشاريع",M(sum)+" ر.س"],["تسعيرات ترميم معتمدة",M(rqA)+" ر.س"],["تسعيرات بانتظار القرار",M(rqP)+" ر.س"]],
    cols:["المشروع","النوع","قيمة المشروع","تسعيرة الترميم","حالة التسعيرة"],
    rows:P.map(p=>[p.name,tyT(p),p.price?M(p.price)+" ر.س":"-",p.rq_total?M(p.rq_total)+" ر.س":"-",p.rq_status&&RQS[p.rq_status]?B(RQS[p.rq_status][0],p.rq_status==="approved"?"g":p.rq_status==="rejected"?"r":"o"):"-"]),
    note:P.length?"":"لا توجد مشاريع بقيم أو تسعيرات ضمن الفلاتر الحالية."};
  const out=[S1];
  if(mOK()){
    const del=MT.t.filter(t=>t.closed_at&&t.outcome==="done"&&inR(t.closed_at)),tot=del.reduce((a,t)=>a+(+mCost(t)||0),0);
    const op=MT.t.filter(t=>!t.closed_at&&mCost(t)!=null&&inR(t.created_at)),opT=op.reduce((a,t)=>a+(+mCost(t)||0),0);
    out.push({h:"تكلفة الصيانة",kpis:[["أعمال مسلّمة",del.length],["إجمالي التكلفة المنجزة",M(tot)+" ر.س"],["متوسط تكلفة الطلب",del.length?M(Math.round(tot/del.length))+" ر.س":"-"],["مسعّرة وغير مسلّمة",M(opT)+" ر.س"]],
      cols:["الطلب","الفرع","العنوان","تاريخ التسليم","التكلفة"],
      rows:del.sort((a,b)=>(+mCost(b)||0)-(+mCost(a)||0)).slice(0,60).map(t=>[mNo(t),t.branch||"-",cutT(t.title,70),D(t.closed_at),M(mCost(t))+" ر.س"]),
      note:"الفترة: "+perTxt()+(del.length>60?" · عُرض أعلى 60 طلبا تكلفة.":"")});
  }
  return out;
}
function bMnt(){
  if(!mOK())return [{h:"تقرير الصيانة",note:"الصيانة غير مفعّلة أو تعذر تحميل بياناتها."}];
  const T=MT.t.filter(t=>inR(t.created_at)),op=T.filter(t=>!t.closed_at),dn=T.filter(t=>t.closed_at&&t.outcome==="done");
  const urg=op.filter(t=>t.priority==="urgent").length,dur=T.filter(t=>t.closed_at).map(t=>days(new Date(t.created_at),new Date(t.closed_at)));
  const avg=dur.length?Math.round(dur.reduce((a,b)=>a+b,0)/dur.length):null;
  const sec=[{h:"ملخص طلبات الصيانة",kpis:[["إجمالي الطلبات",T.length],["مفتوحة",op.length],["مستعجلة مفتوحة",urg,urg?"bad":"good"],["تم تسليمها",dn.length],["أُلغيت / لا تحتاج عمل",T.filter(t=>t.closed_at&&t.outcome!=="done").length],["متوسط مدة الإغلاق",avg==null?"-":avg+" يوم"]],
    cols:["المرحلة","عدد الطلبات المفتوحة"],rows:MST.map(s=>[s[1],op.filter(t=>mStg(t)===s[0]).length]).filter(r=>r[1]>0),note:"الفترة: "+perTxt()}];
  const br={};T.forEach(t=>{const k=t.branch||"-";(br[k]=br[k]||{n:0,o:0,c:0}).n++;if(!t.closed_at)br[k].o++;if(t.closed_at&&t.outcome==="done")br[k].c+=(+mCost(t)||0)});
  sec.push({h:"حسب الفرع",cols:["الفرع","عدد الطلبات","المفتوحة","تكلفة المنجز"],rows:Object.entries(br).sort((a,b)=>b[1].n-a[1].n).map(([k,v])=>[k,v.n,v.o,v.c?M(v.c)+" ر.س":"-"])});
  const pr={urgent:0,high:1,normal:2};
  sec.push({h:"الطلبات المفتوحة",cols:["الطلب","الفرع","المشكلة","المرحلة","الأولوية","العمر","مدير الموقع"],
    rows:[...op].sort((a,b)=>(pr[a.priority]??2)-(pr[b.priority]??2)||new Date(a.created_at)-new Date(b.created_at)).map(t=>{
      const s=MST.find(x=>x[0]===mStg(t)),age=days(new Date(t.created_at),new Date()),P=MPRI[t.priority]||MPRI.normal;
      return [mNo(t),t.branch||"-",cutT(t.title,60),B(s?s[1]:"-","b"),B(P[0],t.priority==="urgent"?"r":t.priority==="high"?"o":"m"),age+" يوم",t.assignee||"-"]}),
    note:op.length?"":"لا توجد طلبات مفتوحة ✅"});
  return sec;
}
function bIss(){
  const out=[],d=RP.d;
  if(d.iss===null)out.push({h:"معوقات المشاريع",note:"تعذر قراءة معوقات المشاريع من قاعدة البيانات."});
  else{
    const all=(d.iss||[]).filter(e=>inR(e.created_at)),op=all.filter(e=>e.resolved!==true);
    out.push({h:"معوقات المشاريع غير المحلولة",kpis:[["غير محلولة",op.length,op.length?"bad":"good"],["تم حلها",all.filter(e=>e.resolved===true).length],["أقدم معوق",op.length?Math.max(...op.map(e=>days(new Date(e.created_at),new Date())))+" يوم":"-"]],
      cols:["المشروع","المعوق","كتبه","التاريخ","العمر","الحالة"],
      rows:op.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).slice(0,200).map(e=>[pName(e.project_id),cutT(e.body,160),e.author_role||"-",D(e.created_at),days(new Date(e.created_at),new Date())+" يوم",e.resolved===false?B("مفتوح","r"):B("مسجّل","o")]),
      note:"الفترة: "+perTxt()+(op.length?"":" · لا توجد معوقات مفتوحة ✅")});
  }
  if(mOK()){
    const O=(MT.o||[]).filter(o=>!o.resolved&&inR(o.created_at));
    out.push({h:"معوقات الصيانة غير المحلولة",kpis:[["غير محلولة",O.length,O.length?"bad":"good"]],cols:["الطلب","الفرع","المعوق","كتبه","التاريخ","العمر"],
      rows:O.map(o=>{const t=mT(o.ticket_id);return [t?mNo(t):"-",t?t.branch||"-":"-",cutT(o.body,160),o.author_role||"-",D(o.created_at),days(new Date(o.created_at),new Date())+" يوم"]}),
      note:O.length?"":"لا توجد معوقات صيانة مفتوحة ✅"});
  }
  return out;
}
function bAct(){
  const d=RP.d;if(d.act===null)return [{h:"سجل النشاط",note:"لم يُفعَّل سجل النشاط في قاعدة البيانات (ملف activity-log.sql)."}];
  const A=(d.act||[]).filter(a=>inR(a.created_at)),AC={project:"المشروع",work:"الأعمال",entry:"السجل",quote:"التسعير"};
  const byR={};A.forEach(a=>{const k=a.role||"-";byR[k]=(byR[k]||0)+1});
  return [{h:"ملخص النشاط",kpis:[["عدد العمليات",A.length],["أيام فيها نشاط",new Set(A.map(a=>String(a.created_at).slice(0,10))).size]],
      cols:["الدور","عدد العمليات"],rows:Object.entries(byR).sort((a,b)=>b[1]-a[1]),note:"الفترة: "+perTxt()+" (آخر 1500 عملية مسجلة كحد أقصى)"},
    {h:"تفاصيل العمليات",cols:["الوقت","المشروع","الدور","النوع","التفاصيل"],rows:A.slice(0,400).map(a=>[DT(a.created_at),pName(a.project_id),a.role||"-",AC[a.action]||a.action||"-",cutT(a.detail,140)]),
      note:A.length>400?"عُرضت أحدث 400 عملية من "+A.length+". استخدم تصدير Excel لتقليص الفترة.":""}];
}
const BUILD={
  exec:()=>({title:"الملخص التنفيذي للمشاريع",secs:bExec()}),
  late:()=>({title:"تقرير المشاريع المتأخرة",secs:bLate()}),
  plan:()=>({title:"تقرير الإنجاز مقابل الزمن",secs:bPlan()}),
  fin:()=>({title:"تقرير التكاليف والتسعير",secs:bFin()}),
  mnt:()=>({title:"تقرير الصيانة",secs:bMnt()}),
  iss:()=>({title:"تقرير المعوقات المفتوحة",secs:bIss()}),
  act:()=>({title:"تقرير سجل النشاط",secs:bAct()}),
  full:()=>({title:"التقرير الشامل",secs:[].concat(bExec(),bLate(),bPlan(),bFin(),bMnt(),bIss())})
};

/* ---------- القوالب (معاينة / PDF / طباعة) ---------- */
const CSS=`
.xr{direction:rtl;text-align:right;font-family:'Tajawal',Tahoma,sans-serif;color:#182b3d;line-height:1.6;font-size:12.5px}
.xr *{box-sizing:border-box}
.xr .sec{margin:0 0 16px}
.xr h3{font-size:15px;color:#102944;border-right:4px solid #ed8700;padding-right:8px;margin:12px 0 8px}
.xr .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:0 0 10px}
.xr .kp div{border:1px solid #e3e9ef;border-radius:10px;padding:6px 10px;background:#f8fafc}
.xr .kp span{display:block;font-size:11px;color:#647589}.xr .kp b{display:block;font-size:16px;color:#102944}
.xr .kp .bad b{color:#dc2626}.xr .kp .good b{color:#21865c}
.xr .tw{overflow-x:auto}
.xr table{width:100%;border-collapse:collapse;font-size:11.5px}
.xr th{background:#102944;color:#fff;padding:6px 7px;text-align:right;font-weight:700;white-space:nowrap}
.xr td{padding:5px 7px;border-bottom:1px solid #e3e9ef;vertical-align:top}
.xr tbody tr:nth-child(even) td{background:#f8fafc}
.xr .xb{display:inline-block;padding:1px 9px;border-radius:10px;color:#fff;font-size:10.5px;white-space:nowrap}
.xr .xg{background:#21865c}.xr .xo{background:#ed8700}.xr .xb2,.xr .xbb{background:#2e69ad}.xr .xr2,.xr .xrr{background:#dc2626}.xr .xm{background:#64748b}
.xr .xbar{height:6px;background:#e3e9ef;border-radius:4px;overflow:hidden;margin-bottom:2px;min-width:50px}.xr .xbar i{display:block;height:100%;background:#2e69ad}
.xr .xn{font-size:11.5px;color:#647589;margin:6px 0}
.xr .xe{padding:10px;color:#647589;text-align:center;background:#f8fafc;border-radius:8px}
.xh{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:3px solid #ed8700;padding:0 0 8px;margin:0 0 10px;font-family:'Tajawal',Tahoma,sans-serif;direction:rtl}
.xh .l{display:flex;align-items:center;gap:10px;font-weight:800;color:#102944;font-size:15px}.xh img{width:34px;height:34px;border-radius:8px}
.xh .r{font-size:11px;color:#647589;text-align:left;line-height:1.5}.xh .r b{color:#102944;font-size:12px}
`;
const CLS={g:"xg",o:"xo",b:"xbb",r:"xrr",m:"xm"};
const fixTone=h=>h.replace(/class="xb x(\w)"/g,(m,t)=>`class="xb ${CLS[t]||"xm"}"`);
const cell=c=>c==null||c===""?"-":(typeof c==="object"?fixTone(c.h):E(c));
const txt=c=>c==null?"":(typeof c==="object"?c.t:c);
function body(rep){
  return rep.secs.map(s=>{
    let h=`<div class="sec">${s.h?`<h3>${E(s.h)}</h3>`:""}`;
    if(s.kpis&&s.kpis.length)h+=`<div class="kp">${s.kpis.map(k=>`<div class="${k[2]||""}"><span>${E(k[0])}</span><b>${E(k[1])}</b></div>`).join("")}</div>`;
    if(s.cols){
      h+=s.rows&&s.rows.length?`<div class="tw"><table><thead><tr>${s.cols.map(c=>`<th>${E(c)}</th>`).join("")}</tr></thead><tbody>${s.rows.map(r=>`<tr>${r.map(c=>`<td>${cell(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:(s.note?"":`<div class="xe">لا توجد بيانات ضمن هذا القسم</div>`);
    }
    if(s.note)h+=`<div class="xn">${E(s.note)}</div>`;
    return h+"</div>";
  }).join("");
}
const hdr=rep=>`<div class="xh"><div class="l"><img src="icon-192.png" alt=""><span>${E(rep.title)}</span></div><div class="r"><b>إدارة المشاريع</b><br>تاريخ الإصدار: ${D(new Date())}<br>سري — للمالك فقط</div></div>`;
const fname=rep=>(rep.title+" "+iso(new Date())).replace(/[\\/:*?"<>|]+/g," ").trim();

/* ---------- تصدير ---------- */
function saveBlob(blob,name){
  try{if(typeof isMob==="function"&&isMob()&&navigator.canShare){const f=new File([blob],name,{type:blob.type});if(navigator.canShare({files:[f]})){navigator.share({files:[f],title:name}).catch(()=>{});return}}}catch(e){}
  const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
function exCsv(){
  const rep=RP.rep;if(!rep)return;
  const q=v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"',rows=[[rep.title],["تاريخ الإصدار",D(new Date())],["الفترة",perTxt()],[]];
  rep.secs.forEach(s=>{
    if(s.h)rows.push([s.h]);
    (s.kpis||[]).forEach(k=>rows.push([k[0],k[1]]));
    if(s.cols&&s.rows&&s.rows.length){rows.push(s.cols);s.rows.forEach(r=>rows.push(r.map(txt)))}
    if(s.note)rows.push([s.note]);rows.push([]);
  });
  saveBlob(new Blob(["\uFEFF"+rows.map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),fname(rep)+".csv");
}
function exPrint(){
  const rep=RP.rep;if(!rep)return;
  const h=`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${E(fname(rep))}</title><link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet"><style>${CSS}@page{size:A4;margin:14mm}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{break-inside:avoid}thead{display:table-header-group}.xr h3{break-after:avoid}.xr .sec{break-inside:auto}</style></head><body><div class="xr">${hdr(rep)}${body(rep)}</div></body></html>`;
  const f=document.createElement("iframe");f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(f);
  const d=f.contentWindow.document;d.open();d.write(h);d.close();
  setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){uiAlert("تعذر فتح الطباعة")}setTimeout(()=>f.remove(),60000)},900);
}
async function exPdf(){
  const rep=RP.rep;if(!rep||RP.pdfBusy)return;
  const msg=t=>{const m=document.getElementById("rptMsg");if(m)m.textContent=t};
  RP.pdfBusy=true;msg("تحميل المكتبات…");
  let root;
  try{
    await loadLib("html2canvas.min.js?v=22");await loadLib("jspdf.umd.min.js");
    if(document.fonts){await Promise.all(["400","700","800"].map(w=>document.fonts.load(w+" 16px Tajawal","ابتثجحخدذرزسشصضطظعغفقكلمنهوىيءأإآؤئة٠١٢٣٤٥٦٧٨٩ Aa0").catch(()=>0)));await document.fonts.ready}
    root=document.createElement("div");root.style.cssText="position:fixed;left:-12000px;top:0;pointer-events:none";document.body.appendChild(root);
    const st=document.createElement("style");st.textContent=CSS+`.xpg{width:794px;height:1123px;background:#fff;position:relative;overflow:hidden}.xpc{position:absolute;top:80px;right:40px;left:40px}.xph{position:absolute;top:18px;right:40px;left:40px;margin:0}.xpf{position:absolute;bottom:0;right:0;left:0;height:46px;padding:0 40px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid #e3e9ef;font:11px 'Tajawal',Tahoma,sans-serif;color:#8996a5;direction:rtl}`;root.appendChild(st);
    const H=body(rep),U=960;
    const meas=document.createElement("div");meas.className="xr";meas.style.cssText="width:714px;position:absolute;top:0;left:0";meas.innerHTML=H;root.appendChild(meas);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const t0=meas.getBoundingClientRect().top,total=Math.ceil(meas.getBoundingClientRect().height),cand=[];
    meas.querySelectorAll(".sec").forEach(s=>cand.push(s.getBoundingClientRect().top-t0));
    meas.querySelectorAll("tbody").forEach(tb=>[...tb.rows].slice(1).forEach(r=>cand.push(r.getBoundingClientRect().top-t0)));
    cand.sort((a,b)=>a-b);
    const pages=[];let y=0;
    while(total-y>U){let b=0;for(const c of cand){if(c>y+150&&c<=y+U)b=c}if(!b)b=y+U;pages.push([y,b]);y=b}
    pages.push([y,total]);meas.remove();
    const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:"p",unit:"pt",format:"a4",compress:true}),W=doc.internal.pageSize.getWidth(),Hh=doc.internal.pageSize.getHeight();
    try{Intl.Segmenter=undefined}catch(e){}
    for(let i=0;i<pages.length;i++){
      msg(`إنتاج الصفحة ${i+1} من ${pages.length}…`);
      const [a,b]=pages[i],pg=document.createElement("div");pg.className="xpg xr";
      pg.innerHTML=hdr(rep).replace('class="xh"','class="xh xph"')+`<div class="xpc"><div style="height:${Math.ceil(b-a)}px;overflow:hidden"><div class="xr" style="width:714px;margin-top:-${a}px">${H}</div></div></div><div class="xpf"><span>سري — للمالك فقط</span><span>صفحة ${i+1} من ${pages.length}</span></div>`;
      root.appendChild(pg);
      await Promise.all([...pg.querySelectorAll("img")].map(im=>im.complete&&im.naturalWidth?0:new Promise(r=>{im.onload=im.onerror=r;setTimeout(r,5000)})));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const cv=await html2canvas(pg,{scale:2,backgroundColor:"#ffffff",logging:false,useCORS:true,windowWidth:1280,windowHeight:1280,onclone:d=>{const s=d.createElement("style");s.textContent=".xr,.xr *{letter-spacing:0!important;word-spacing:0!important;word-break:normal!important;overflow-wrap:normal!important;text-rendering:optimizeLegibility}";d.head.appendChild(s)}});
      if(i)doc.addPage();doc.addImage(cv.toDataURL("image/jpeg",.9),"JPEG",0,0,W,Hh);cv.width=cv.height=0;pg.remove();
    }
    msg("حفظ الملف…");saveBlob(doc.output("blob"),fname(rep)+".pdf");msg("تم إنشاء PDF ✔");
  }catch(e){msg("");uiAlert("تعذر إنشاء PDF: "+(e.message||e))}
  finally{if(root)root.remove();RP.pdfBusy=false}
}

/* ---------- الواجهة ---------- */
const CSSUI=`
.rptP{background:#fff;border:1px solid #e3e9ef;border-right:5px solid #ed8700;border-radius:16px;padding:12px 16px;margin:0 0 16px;box-shadow:0 4px 14px #0f274210}
.rptH{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.rptH b{font-size:17px;color:#102944}
.rptTag{background:#fff3df;color:#bd6900;border-radius:20px;padding:1px 10px;font-size:12px;font-weight:700}
.rptT{margin-inline-start:auto;background:#eef2f6;color:#102944;border:0;border-radius:8px;padding:5px 12px;cursor:pointer;font-family:inherit}
.rptG{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin-top:12px}
.rptC{text-align:right;background:#f8fafc;border:1px solid #e3e9ef;border-radius:12px;padding:10px 12px;cursor:pointer;font-family:inherit;color:#182b3d;transition:transform .15s,box-shadow .15s}
.rptC:hover{transform:translateY(-2px);box-shadow:0 8px 20px #10294414;border-color:#ed8700}
.rptC i{font-style:normal;font-size:22px;display:block}.rptC b{display:block;font-size:14.5px;color:#102944;margin-top:2px}.rptC span{display:block;font-size:12px;color:#647589;line-height:1.5;margin-top:2px}
.modal .box.rptM{max-width:1000px;max-height:94vh;width:min(1000px,100%);overflow:auto}
.rptBar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.rptBar select,.rptBar input{width:auto;margin:0;min-width:120px}
.rptBar .btn{margin:0;padding:9px 16px}.rptBar label{font-size:13px;display:flex;gap:5px;align-items:center}.rptBar label input{min-width:0}
.rptAct{position:sticky;top:-18px;background:#fff;padding:8px 0;z-index:2;border-bottom:1px solid #e3e9ef}
.rptPrev{border:1px solid #e3e9ef;border-radius:12px;padding:14px;margin-top:10px;background:#fff}
`;
function injectCss(){if(document.getElementById("rptCss"))return;const s=document.createElement("style");s.id="rptCss";s.textContent=CSSUI+CSS;document.head.appendChild(s)}

window.rptPanel=function(){
  if(!isOwner())return "";injectCss();
  return `<div class="rptP"><div class="rptH"><b>📊 مركز التقارير</b><span class="rptTag">للمالك فقط</span><button class="rptT" onclick="rptTog()">${RP.col?"إظهار ▾":"إخفاء ▴"}</button></div>${RP.col?"":`<div class="rptG">${TYPES.map(t=>`<button class="rptC" onclick="rptOpen('${t.k}')"><i>${t.ic}</i><b>${t.n}</b><span>${t.d}</span></button>`).join("")}</div>`}</div>`;
};
window.rptTog=function(){RP.col=!RP.col;render()};
window.rptOpen=function(k){
  if(!isOwner())return;injectCss();RP.type=k;RP.rep=null;S.modal="rptc";
  if(k==="project"||k==="gen"){render();return}
  rptRun();
};
window.rptSet=function(k,v){RP[k]=k==="hid"?!!v:v;if(k==="type"){RP.rep=null;if(v==="project"||v==="gen"){render();return}}rptRun()};
window.rptRun=async function(force){
  if(!isOwner())return;
  const sc=document.getElementById("rptBox"),y=sc?sc.scrollTop:0;
  RP.busy=true;render();
  try{await load(force);RP.rep=RP.type==="project"?null:BUILD[RP.type]()}
  catch(e){RP.rep={title:"خطأ",secs:[{h:"تعذر تجهيز التقرير",note:String(e&&e.message||e)}]}}
  RP.busy=false;render();
  const n=document.getElementById("rptBox");if(n)n.scrollTop=y;
};
window.rptPdf=exPdf;window.rptPrint=exPrint;window.rptCsv=exCsv;
window.rptProj=async function(){
  if(!RP.pid)return uiAlert("اختر المشروع أولا");
  S.modal=null;await openP(RP.pid);if(typeof openReport==="function")openReport();
};
window.rptTypeSel=()=>`<select style="width:auto;margin:0" onchange="rptSet('type',this.value)">${TYPES.map(t=>`<option value="${t.k}" ${RP.type===t.k?"selected":""}>${t.ic} ${t.n}</option>`).join("")}</select>`;
window.rptModal=function(){
  if(!isOwner())return "";
  if(RP.type==="gen"&&typeof window.genModal==="function")return window.genModal(window.rptTypeSel());
  const sel=(k,o)=>`<select onchange="rptSet('${k}',this.value)">${o.map(([v,n])=>`<option value="${v}" ${String(RP[k])===String(v)?"selected":""}>${n}</option>`).join("")}</select>`;
  const isP=RP.type==="project";
  const bar=`<div class="rptBar">${sel("type",TYPES.map(t=>[t.k,t.ic+" "+t.n]))}${isP?"":sel("per",[["all","كل الفترات"],["m","هذا الشهر"],["30","آخر 30 يوم"],["90","آخر 90 يوم"],["y","هذه السنة"],["c","فترة مخصصة"]])}${!isP&&RP.per==="c"?`<input type="date" value="${RP.from}" onchange="rptSet('from',this.value)" aria-label="من"><input type="date" value="${RP.to}" onchange="rptSet('to',this.value)" aria-label="إلى">`:""}${isP?"":sel("st",[["","كل الحالات"],...Object.keys(ST).map(k=>[k,ST[k][0]])])}${isP?"":sel("ty",[["","كل الأنواع"],["new","🏗 إنشاء"],["kiosk","☕ كشك جاهز"],["reno","🛠 ترميم"]])}${isP?"":`<label><input type="checkbox" ${RP.hid?"checked":""} onchange="rptSet('hid',this.checked)"> تضمين المخفية</label>`}</div>`;
  let main="";
  if(isP){
    main=`<div class="rptBar"><select onchange="RP_pid(this.value)" id="rptPid"><option value="">اختر المشروع…</option>${S.projects.map(p=>`<option value="${E(p.id)}" ${String(RP.pid)===String(p.id)?"selected":""}>${E(p.name)}</option>`).join("")}</select><button class="btn" onclick="rptProj()">فتح مولّد التقرير التفصيلي ←</button></div><div class="hlq">التقرير التفصيلي يضم الصور والتحديثات والمعوقات لمشروع واحد، ويُنتَج PDF بالصور من مولّد التقارير الحالي.</div>`;
  }else if(RP.busy||!RP.rep){
    main=`<div class="note" style="padding:30px;text-align:center">جاري تجهيز التقرير…</div>`;
  }else{
    main=`<div class="rptAct rptBar"><button class="btn" onclick="rptPdf()">📄 PDF</button><button class="btn alt" onclick="rptPrint()">🖨 طباعة</button><button class="btn alt" onclick="rptCsv()">📊 Excel</button><button class="btn alt" onclick="rptRun(true)">↻ تحديث البيانات</button><span class="lbl" id="rptMsg"></span></div>
    <div class="lbl">الفترة تؤثر على الصيانة والمعوقات وسجل النشاط · الحالة والنوع والإخفاء تؤثر على المشاريع.</div>
    <div class="rptPrev"><div class="xr">${hdr(RP.rep)}${body(RP.rep)}</div></div>`;
  }
  return `<div class="modal"><div class="box rptM" id="rptBox"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:4px 0">📊 مركز التقارير</h3><button class="btn alt" style="margin:0" onclick="modal(null)">إغلاق</button></div>${bar}${main}</div></div>`;
};
window.RP_pid=function(v){RP.pid=v};
})();
