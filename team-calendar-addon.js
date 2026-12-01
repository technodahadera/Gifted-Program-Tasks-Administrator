
(()=>{
"use strict";
const api=window.TECHNODA_SHEETS,config=window.TECHNODA_CONFIG,root=document.getElementById("root");
if(!api||!root)return;
const html=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nowISO=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jerusalem",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;};
const niceDate=d=>/^\d{4}-\d\d-\d\d$/.test(d||"")?new Intl.DateTimeFormat("he-IL",{day:"numeric",month:"long",year:"numeric"}).format(new Date(d+"T12:00:00Z")):d||"לא נקבע";
const cal={on:false,month:nowISO().slice(0,7),team:"all",q:"",snapshot:null,loading:false,error:"",updated:0,trips:[],tripUpdated:0,tripError:""};
const labels={todo:"טרם בוצע",in_progress:"בתהליך",submitted:"ממתין לאישור",approved:"אושר",returned:"הוחזר לטיפול"};
const css=`
.tc-hide{display:none!important}.tc-tabs{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin:0 0 20px}.tc-tabs button{background:#fff;border:1px solid #cadce8;color:#31576f;border-radius:12px;padding:10px 16px;font-weight:700;min-height:44px}.tc-tabs button.active{background:#173f5c;color:white;border-color:#173f5c}.tc-tabs small{font-size:12px;color:#688298;margin-inline-start:auto}
.tc-panel{padding:24px;border:1px solid #dce6ed;border-radius:20px;background:white;box-shadow:0 9px 25px #1d3d500b}.tc-head,.tc-tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}.tc-head h2{margin:0;font-size:23px}.tc-head p{margin:4px 0;color:#6e8494;font-size:12px}.tc-nav{display:flex;align-items:center;gap:7px}.tc-nav button,.tc-tools button{background:#edf5fa;color:#2a5772;border:1px solid #d0e2ed;border-radius:9px;padding:8px 10px;font-weight:700}.tc-nav strong{min-width:140px;text-align:center}.tc-tools{justify-content:flex-start;margin:16px 0}.tc-tools input,.tc-tools select{border:1px solid #d7e3eb;border-radius:9px;padding:9px;background:white;color:#19334a}.tc-tools input{flex:1;max-width:300px;min-width:160px}.tc-tools small{color:#668194}
.tc-key{display:flex;gap:12px;flex-wrap:wrap;color:#6a7f8e;font-size:11px;margin-bottom:13px}.tc-key b{display:inline-block;background:#4c9bbb;width:9px;height:9px;border-radius:2px;margin-inline-end:4px}.tc-scroll{width:100%;overflow-x:auto}.tc-grid{min-width:770px}.tc-week,.tc-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.tc-week div{text-align:center;color:#567388;font-size:12px;font-weight:700;padding:8px}.tc-date{display:flex;justify-content:space-between;color:#496375;font-size:12px;font-weight:700;margin-bottom:4px}.tc-date small{font-weight:400;color:#748fa1}
.tc-day{min-height:122px;border-radius:9px;border:1px solid #dfe7ed;padding:6px;background:#fff}.tc-day.dim{background:#f8fafb;opacity:.65}.tc-day.today{border:2px solid #3990b4;background:#f3faff}.tc-day.off{background:#fffbf5}.tc-pill{display:block;width:100%;text-align:right;font:inherit;font-size:11px;line-height:1.35;color:#24536d;background:#e7f2fa;border:0;border-right:3px solid #479abd;border-radius:6px;padding:6px 5px;margin:4px 0;overflow-wrap:anywhere}.tc-pill strong,.tc-pill small{display:block}.tc-pill small{opacity:.8;font-size:10px}.tc-pill.approved{background:#e6f5ec;border-right-color:#46a373}.tc-pill.submitted{background:#f2edf9;border-right-color:#9d7ac7}.tc-pill.late{border-right-color:#cd605a}.tc-holiday{display:block;background:#ffd49d;color:#75400e;border:1px solid #f0ae5b;font-size:10px;font-weight:800;border-radius:6px;padding:5px;margin:4px 0}.tc-more{width:100%;background:#eef3f7;color:#3d6076;border:0;border-radius:6px;font-size:11px;padding:6px}
.tc-trip-badge{display:block;width:100%;text-align:right;border-radius:7px;border:1px solid #8fdbaf;background:#e3f8eb;color:#17633e;padding:5px 6px;margin:3px 0;font:inherit;font-size:11px;font-weight:750;line-height:1.35;cursor:pointer;overflow-wrap:anywhere}
.tc-letter-badge{display:block;width:100%;text-align:right;border-radius:7px;border:1px solid #f2c365;background:#fff4d9;color:#80550e;padding:5px 6px;margin:3px 0;font:inherit;font-size:11px;font-weight:750;line-height:1.35;cursor:pointer;overflow-wrap:anywhere}
.tc-trip-badge:hover,.tc-letter-badge:hover{filter:brightness(.96);outline:2px solid #c7dbd3}
.tc-letter-agenda{background:#fff9ea;border:1px solid #f3ddb0;border-radius:13px;padding:14px;margin:12px 0 17px}
.tc-letter-agenda h3{font-size:15px;margin:0 0 8px;color:#77521a}
.tc-letter-agenda-items{display:flex;flex-wrap:wrap;gap:7px}
.tc-letter-agenda-items button{font:inherit;font-size:12px;background:#fff;color:#704d10;border:1px solid #e6c782;border-radius:8px;padding:8px 10px;text-align:right}
.tc-letter-agenda p{font-size:12px;margin:4px 0;color:#80632a}
.tc-trip-detail{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
.tc-trip-detail>div{border:1px solid #e2e9f0;background:#f9fbfd;border-radius:9px;padding:9px;font-size:12px;white-space:pre-line}
.tc-trip-detail strong{display:block;margin-bottom:3px;color:#315773}
.tc-trip-status{display:inline-block;background:#edf3f7;color:#24495e;font-size:13px;padding:6px 12px;border-radius:30px;font-weight:700;margin:10px 0}
@media(max-width:580px){.tc-trip-detail{grid-template-columns:1fr}}.tc-message{background:#fffaf0;border:1px solid #efd5a6;border-radius:11px;padding:15px;color:#845b27;margin:15px 0}.tc-foot{text-align:center;font-size:12px;color:#66849a;margin-top:14px}
.tc-dialog{direction:rtl;width:min(570px,calc(100vw - 28px));max-height:84vh;overflow:auto;border-radius:19px;border:1px solid #dce8ef;padding:0;color:#18394e;box-shadow:0 20px 60px #153c5655}.tc-dialog::backdrop{background:#112b408c}.tc-dialog section{padding:23px}.tc-dialog h2{font-size:22px;margin:0 0 9px}.tc-dialog p{white-space:pre-wrap;line-height:1.6}.tc-person{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #e5edf3;font-size:13px}.tc-person small{border-radius:20px;background:#edf4f7;padding:5px 9px;color:#3b6178}.tc-close-row{text-align:left;padding:11px 21px;border-top:1px solid #e3ebf2}.tc-close-row button{background:#284c65;color:white;border:0;border-radius:9px;padding:10px 17px}.tc-day-choice{width:100%;text-align:right;display:block;background:#f2f8fc;color:#26536b;border:1px solid #dbe7ef;border-radius:9px;padding:12px;margin-top:9px}
@media(max-width:660px){.tc-panel{padding:12px}.tc-head h2{font-size:20px}.tc-nav strong{min-width:105px;font-size:14px}.tc-tabs small{width:100%;margin:0}}
`;
const st=document.createElement("style");st.textContent=css;st.id="technoda-team-calendar-style";document.head.appendChild(st);
const dialog=document.createElement("dialog");dialog.className="tc-dialog";dialog.id="technoda-team-calendar-dialog";dialog.innerHTML='<div id="tc-dialog-content"></div><div class="tc-close-row"><button type="button" id="tc-close">סגירה</button></div>';document.body.appendChild(dialog);
dialog.querySelector("#tc-close").onclick=()=>dialog.close();
dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
const status=t=>{const a=t.assignees||[];if(!a.length)return "todo";if(a.every(x=>x.status==="approved"))return "approved";if(a.some(x=>x.status==="returned"))return "returned";if(a.some(x=>x.status==="todo"))return "todo";if(a.some(x=>x.status==="in_progress"))return "in_progress";return "submitted"};
const current=()=>{const q=cal.q.toLowerCase().trim();return (cal.snapshot?.entries||[]).filter(t=>(cal.team==="all"||(t.assignees||[]).some(a=>a.id===cal.team))&&(!q||[t.title,t.description,(t.assignees||[]).map(a=>a.name).join(" ")].join(" ").toLowerCase().includes(q)))};
const tripHeading=t=>[t.grade,t.place].filter(Boolean).join(" · ")||"טיול";
const tripsForDate=(date,kind)=>cal.trips.filter(t=>kind==="trip"?t.date===date:t.letterDate===date);
const tripBadge=(t,kind)=>kind==="trip"
? `<button type="button" class="tc-trip-badge" data-tc="trip" data-row="${Number(t.row)}" title="הצגת סטטוס טיול">🚌 טיול · ${html(tripHeading(t))}</button>`
: `<button type="button" class="tc-letter-badge" data-tc="letter" data-row="${Number(t.row)}" title="הצגת פרטי חלוקת חוזר">✉️ חלוקת חוזר · ${html(tripHeading(t))}</button>`;
const pill=t=>{const s=status(t),owners=(t.assignees||[]).map(a=>a.name).join(" · ");return `<button type="button" data-tc="task" data-id="${html(t.id)}" class="tc-pill ${s==="approved"?"approved":s==="submitted"?"submitted":""} ${t.dueDate<nowISO()&&s!=="approved"?"late":""}" title="${html(t.title)} — ${html(owners)}"><strong>${html(t.title)}</strong><small>${html(owners||"לא שובץ")}</small></button>`};
function renderCalendar(){
const panel=root.querySelector("#tc-calendar");if(!panel)return;
if(!cal.snapshot){panel.innerHTML=`<div class="tc-message"><b>${cal.loading?"טוען את לוח הצוות...":"הלוח החודשי עדיין אינו זמין"}</b>${cal.error?`<p>${html(cal.error)}</p><p>כדי להפעיל את הלוח המשותף יש לעדכן את Bridge.gs ולפרוס גרסת Apps Script חדשה. המסך האישי ממשיך לפעול.</p><button type="button" data-tc="reload">ניסיון חוזר</button>`:""}</div>`;return}
const [y,m]=cal.month.split("-").map(Number),first=new Date(Date.UTC(y,m-1,1)),offset=first.getUTCDay(),cells=Math.ceil((offset+new Date(Date.UTC(y,m,0)).getUTCDate())/7)*7;
const byDate=new Map(),holidays=new Map(),selected=current();
selected.forEach(t=>{if(!/^\d{4}-\d\d-\d\d$/.test(t.dueDate||""))return;const a=byDate.get(t.dueDate)||[];a.push(t);byDate.set(t.dueDate,a)});
(cal.snapshot.offDays||[]).forEach(d=>{const a=holidays.get(d.date)||[];a.push(d);holidays.set(d.date,a)});
const label=new Intl.DateTimeFormat("he-IL",{month:"long",year:"numeric"}).format(new Date(Date.UTC(y,m-1,15)));
const dayCells=Array.from({length:cells},(_,i)=>{const dt=new Date(Date.UTC(y,m-1,1-offset+i)),key=dt.toISOString().slice(0,10),inMonth=dt.getUTCMonth()===m-1,ev=byDate.get(key)||[],off=holidays.get(key)||[];
return `<div class="tc-day ${inMonth?"":"dim"} ${key===nowISO()?"today":""} ${off.length?"off":""}"><div class="tc-date"><strong>${dt.getUTCDate()}</strong>${ev.length?`<small>${ev.length} משימות</small>`:""}</div>${off.slice(0,2).map(o=>`<span class="tc-holiday" title="${html(o.note)}">🟠 ${html(o.grade)} · ${html((o.note||"אין מפגש").slice(0,35))}</span>`).join("")}${tripsForDate(key,"letter").map(t=>tripBadge(t,"letter")).join("")}${tripsForDate(key,"trip").map(t=>tripBadge(t,"trip")).join("")}${ev.slice(0,3).map(pill).join("")}${ev.length>3?`<button type="button" class="tc-more" data-tc="day" data-date="${key}">עוד ${ev.length-3} משימות</button>`:""}</div>`}).join("");
const upcoming=cal.trips.filter(t=>t.letterDate&&t.letterDate>=nowISO()).sort((a,b)=>a.letterDate.localeCompare(b.letterDate)).slice(0,7);
const agenda=`<div class="tc-letter-agenda"><h3>✉️ מועדי חלוקת חוזרים קרובים</h3>${upcoming.length?`<div class="tc-letter-agenda-items">${upcoming.map(t=>`<button type="button" data-tc="letter" data-row="${Number(t.row)}"><b>${html(niceDate(t.letterDate))}</b> · ${html(tripHeading(t))}</button>`).join("")}</div>`:`<p>${cal.tripError?html("לא ניתן לעדכן את הטיולים: "+cal.tripError):"לא נמצאו מועדי חלוקת חוזרים עתידיים שהוזנו בגיליון."}</p>`}</div>`;
panel.innerHTML=`<div class="tc-head"><div><h2>לוח משימות חודשי · כל הצוות</h2><p>מועדים, אחראים וסטטוס · צפייה בלבד</p></div><div class="tc-nav"><button type="button" data-tc="prev" aria-label="חודש קודם">❯</button><strong>${html(label)}</strong><button type="button" data-tc="next" aria-label="חודש הבא">❮</button><button type="button" data-tc="today">החודש</button></div></div><div class="tc-tools"><label for="tc-staff">איש צוות:</label><select id="tc-staff"><option value="all">כל אנשי הצוות</option>${(config.staff||[]).map(a=>`<option value="${html(a.id)}" ${cal.team===a.id?"selected":""}>${html(a.name)}</option>`).join("")}</select><input id="tc-search" type="search" aria-label="חיפוש משימה או אחראי" placeholder="חיפוש משימה או אחראי..." value="${html(cal.q)}"><button data-tc="reload">↻ רענון</button><small>${selected.filter(t=>t.dueDate?.startsWith(cal.month)).length} משימות בחודש</small></div><div class="tc-key"><span><b></b>לביצוע / בתהליך</span><span><b style="background:#9d7ac7"></b>ממתין לאישור</span><span><b style="background:#46a373"></b>אושר</span><span><b style="background:#f0ae5b"></b>אין מפגש</span><span>🚌 טיול</span><span>✉️ חלוקת חוזר</span></div>${agenda}${cal.tripError?`<div class="tc-message">הטיולים לא התעדכנו: ${html(cal.tripError)}.</div>`:""}${cal.error?`<div class="tc-message">לא ניתן היה לרענן: ${html(cal.error)}. מוצגים נתונים קודמים.</div>`:""}<div class="tc-scroll" tabindex="0" aria-label="גלילת לוח שנה"><div class="tc-grid"><div class="tc-week">${["יום ראשון","יום שני","יום שלישי","יום רביעי","יום חמישי","יום שישי","שבת"].map(d=>`<div>${d}</div>`).join("")}</div><div class="tc-days">${dayCells}</div></div></div><div class="tc-foot">לחצו על משימה להצגת פרטים. רק המנהל רשאי לערוך את המשימות בלוח המשותף.</div>`;
}
async function reload(){
if(cal.loading||api.role()!=="staff")return;
cal.loading=true;cal.error="";renderCalendar();
try{if(typeof api.loadTeamCalendar!=="function")throw Error("חסר חיבור לנתוני הלוח.");const r=await api.loadTeamCalendar();if(!r||!Array.isArray(r.entries))throw Error("נתונים לא תקינים התקבלו מהשרת.");cal.snapshot=r;cal.updated=Date.now()}
catch(e){const msg=String(e?.message||e);cal.error=msg.includes("פעולה לא מוכרת")?"שרת הנתונים טרם עודכן לפעולת teamCalendar.":msg}
finally{cal.loading=false;renderCalendar()}
}
let tripRequest=null;
async function reloadTrips(force=false){
 if(tripRequest)return tripRequest;
 const feed=window.TECHNODA_TRIPS;
 if(!feed||typeof feed.load!=="function"){cal.tripError="חיבור גיליון הטיולים אינו זמין.";renderCalendar();return}
 tripRequest=feed.load(force).then(rows=>{
  if(!Array.isArray(rows))throw Error("גיליון הטיולים לא החזיר רשומות תקינות");
  cal.trips=rows;cal.tripError="";cal.tripUpdated=Date.now();renderCalendar();
 }).catch(e=>{cal.tripError=String(e.message||e);renderCalendar()}).finally(()=>tripRequest=null);
 return tripRequest;
}
function showTrip(row,kind){
 const t=cal.trips.find(x=>Number(x.row)===Number(row));if(!t)return;
 const title=kind==="letter"?"✉️ חלוקת חוזרים להורים":"🚌 פרטי הטיול";
 const details=[
 ["שכבה",t.grade],["יעד",t.place],["תאריך טיול",niceDate(t.date)],
 ["מועד חלוקת חוזרים",t.letterDate?niceDate(t.letterDate):"טרם הוגדר"],
 ["שעות פעילות",t.hours],["מצב תכנון",t.status||"לא הוזן"],
 ["אחראי טיול",t.manager],["מורים מלווים",t.escorts],
 ["מספר תלמידים",t.students],["כיתות",t.classes],
 ["איש קשר",t.contact],["תיאור הפעילות",t.activity],["חוזר להורים",t.letter],
 ["רשימת תלמידים",t.list],["הצעות מחיר",t.offers]
 ].filter(([k,v])=>v!=null&&v!=="");
 const missing=[["מועד חלוקת חוזרים",t.letterDate],["אחראי טיול",t.manager],["חוזר להורים",t.letter]].filter(([k,v])=>!String(v||"").trim()).map(([k])=>k);
 const warning=/בהמתנה|ממתין|בעבודה/.test(t.status||"");
 dialog.querySelector("#tc-dialog-content").innerHTML=`<section><h2>${title}</h2><div><strong>${html(tripHeading(t))}</strong></div><div class="tc-trip-status">סטטוס: ${html(t.status||"לא עודכן בגיליון")}</div>${warning?`<p>⚠️ הטיול עדיין דורש טיפול או אישור בהתאם לסטטוס בגיליון.</p>`:""}<div class="tc-trip-detail">${details.map(([k,v])=>`<div><strong>${html(k)}</strong>${html(v)}</div>`).join("")}</div>${missing.length?`<p>פרטים שלא הוזנו בגיליון: ${html(missing.join(" · "))}</p>`:""}<p style="font-size:12px;color:#667d8e">מידע לקריאה בלבד. תאריך חלוקת חוזר מציין מועד מתוכנן, ולא אישור שהחוזר כבר חולק.</p><a href="${html(window.TECHNODA_TRIPS?.link||"#")}" target="_blank" rel="noopener noreferrer">פתיחת גיליון הטיולים המקורי</a></section>`;
 dialog.showModal();
}
function showTask(id){
const t=(cal.snapshot?.entries||[]).find(x=>x.id===id);if(!t)return;
const users=(t.assignees||[]).map(a=>`<div class="tc-person"><strong>${html(a.name)}</strong><small>${html(labels[a.status]||a.status||"טרם בוצע")}</small><span>${Math.max(0,Math.min(100,Number(a.progress)||0))}%</span></div>`).join("")||"<p>עדיין אין שיבוץ.</p>";
dialog.querySelector("#tc-dialog-content").innerHTML=`<section><h2>${html(t.title)}</h2><div>📅 תאריך יעד: ${html(niceDate(t.dueDate))}</div>${t.description?`<p>${html(t.description)}</p>`:""}<h3>אחראים וסטטוס</h3>${users}<p style="font-size:12px;color:#6b8397">לוח זה מאפשר צפייה בלבד ואינו משנה נתונים.</p></section>`;dialog.showModal()
}
function showDay(date){
const all=current().filter(t=>t.dueDate===date);
dialog.querySelector("#tc-dialog-content").innerHTML=`<section><h2>משימות ל־${html(niceDate(date))}</h2>${all.map(t=>`<button class="tc-day-choice" data-tc-open="${html(t.id)}">${html(t.title)} · ${html((t.assignees||[]).map(a=>a.name).join(" · "))}</button>`).join("")}</section>`;
dialog.showModal()
}
function sync(){
const logged=api.role()==="staff"&&!!root.querySelector(".hero");
if(!logged){cal.on=false;cal.snapshot=null;cal.error="";return}
let nav=root.querySelector("#tc-switch");
if(!nav){nav=document.createElement("nav");nav.id="tc-switch";nav.className="tc-tabs";nav.innerHTML='<button type="button" data-tc="mine">📋 המשימות שלי</button><button type="button" data-tc="calendar">🗓️ לוח חודשי – כל הצוות</button><small>לוח משותף לקריאה בלבד</small>';root.querySelector(".hero").after(nav)}
let panel=root.querySelector("#tc-calendar");
if(!panel){panel=document.createElement("section");panel.id="tc-calendar";panel.className="tc-panel";nav.after(panel);if(cal.on)renderCalendar()}
nav.querySelector('[data-tc="mine"]').classList.toggle("active",!cal.on);
nav.querySelector('[data-tc="calendar"]').classList.toggle("active",cal.on);
[...root.children].forEach(x=>{if(x===nav||x===panel||x.classList.contains("hero"))return;x.classList.toggle("tc-hide",cal.on)});
panel.classList.toggle("tc-hide",!cal.on)
}
root.addEventListener("click",e=>{
const b=e.target.closest("button[data-tc]");if(!b)return;const a=b.dataset.tc;
if(a==="mine"||a==="calendar"){cal.on=a==="calendar";sync();if(cal.on){if(!cal.snapshot||Date.now()-cal.updated>300000)reload();if(!cal.tripUpdated||Date.now()-cal.tripUpdated>300000)reloadTrips();}return}
if(a==="prev"||a==="next"){const [y,m]=cal.month.split("-").map(Number),d=new Date(Date.UTC(y,m-1+(a==="prev"?-1:1),1));cal.month=d.toISOString().slice(0,7);renderCalendar();return}
if(a==="today"){cal.month=nowISO().slice(0,7);renderCalendar();return}
if(a==="reload"){reload();reloadTrips(true);return}
if(a==="letter"||a==="trip"){showTrip(b.dataset.row,a);return}
if(a==="task"){showTask(b.dataset.id);return}
if(a==="day"){showDay(b.dataset.date);return}
});
root.addEventListener("input",e=>{if(e.target.id!=="tc-search")return;cal.q=e.target.value;const p=e.target.selectionStart;renderCalendar();const el=root.querySelector("#tc-search");if(el){el.focus();el.setSelectionRange(p,p)}});
root.addEventListener("change",e=>{if(e.target.id==="tc-staff"){cal.team=e.target.value;renderCalendar()}});
dialog.querySelector("#tc-dialog-content").addEventListener("click",e=>{const b=e.target.closest("[data-tc-open]");if(b){dialog.close();showTask(b.dataset.tcOpen)}});
new MutationObserver(sync).observe(root,{childList:true});sync();
setInterval(()=>{if(cal.on&&document.visibilityState==="visible"){if(Date.now()-cal.updated>300000)reload();if(Date.now()-cal.tripUpdated>300000)reloadTrips()}},60000);
})();
