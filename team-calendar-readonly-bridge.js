(function teamCalendarReadOnlyBridge(){
  "use strict";
  const api=window.TECHNODA_SHEETS;
  if(!api||typeof api.loadTeamCalendar!=="function")return;
  const original=api.loadTeamCalendar.bind(api);
  const SHEET="15Y8xDYLAcSZQOdRWLYN0YixFhyS5loE3nAfW8F86ids";
  const BASE=`https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq`;
  let nativeAvailable=true;
  let seq=0;
  function sheetQuery(gid,cols){
    return new Promise((resolve,reject)=>{
      const cb=`__tnReadonlyCal_${Date.now()}_${++seq}`;
      const script=document.createElement("script");
      let done=false;
      let timer;
      const finish=(error,response)=>{
        if(done)return;
        done=true;
        clearTimeout(timer);
        script.remove();
        delete window[cb];
        if(error)reject(error);else resolve(response);
      };
      window[cb]=response=>{
        if(response?.status==="error"||!Array.isArray(response?.table?.rows)){
          const msg=response?.errors?.map(e=>e.message||e.reason).filter(Boolean).join("; ")||"Google Sheets לא החזיר נתונים תקינים.";
          finish(new Error(msg));
          return;
        }
        const rows=response.table.rows.map(r=>cols.map((_,i)=>{
          const cell=r.c?.[i];
          if(!cell)return "";
          let value=cell.v??cell.f??"";
          if(value instanceof Date)return value.toISOString().slice(0,10);
          return String(value).trim();
        }));
        finish(null,rows);
      };
      script.onerror=()=>finish(new Error("לא ניתן לטעון נתונים מגיליון המשימות."));
      const tq=`select ${cols.join(",")}`;
      script.src=`${BASE}?gid=${gid}&headers=1&tq=${encodeURIComponent(tq)}&tqx=${encodeURIComponent("out:json;responseHandler:"+cb)}&v=${Date.now()}`;
      script.referrerPolicy="no-referrer";
      timer=setTimeout(()=>finish(new Error("גיליון המשימות לא הגיב בזמן.")),16000);
      document.head.appendChild(script);
    });
  }
  function isoDate(value){
    const s=String(value||"").trim();
    if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
    let m=s.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})/);
    if(m)return `${m[1]}-${String(Number(m[2])+1).padStart(2,"0")}-${m[3].padStart(2,"0")}`;
    m=s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2,4})$/);
    if(m)return `${m[3].length===2?"20"+m[3]:m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
    return "";
  }
  const statusNames={"טרם התחיל":"todo","טרם בוצע":"todo","בתהליך":"in_progress","ממתין לאישור":"submitted","הוגש לאישור":"submitted","הוחזר לטיפול":"returned","אושר":"approved","הושלם":"approved"};
  const toStatus=x=>statusNames[x]||(["todo","in_progress","submitted","returned","approved"].includes(x)?x:"todo");
  const parseNum=x=>Math.max(0,Math.min(100,Number.parseFloat(String(x||"0").replace("%",""))||0));
  async function sheetCalendar(){
    if(api.role()!=="staff"||!api.authorized())throw new Error("יש להתחבר כאיש צוות כדי לצפות בלוח המשותף.");
    // Read only the public display columns; never load manager notes, emails, private updates or files.
    const [tasks,assignments,approvals]=await Promise.all([
      sheetQuery("0",["A","B","C","D","E","K"]),
      sheetQuery("19600101",["A","B","C","D","F","G","I"]),
      sheetQuery("19600104",["B","D","F","G"])
    ]);
    const byTask=new Map();
    for(const [assignmentId,taskId,memberId,memberName,state,percent,submittedAt] of assignments){
      if(!assignmentId||!taskId||!memberId)continue;
      const arr=byTask.get(taskId)||[];
      arr.push({assignmentId,id:memberId,name:memberName||memberId,status:toStatus(state),progress:parseNum(percent),submittedAt});
      byTask.set(taskId,arr);
    }
    const byAssignment=new Map();
    for(const [assignmentId,decision,at,submissionKey] of approvals){
      if(!assignmentId)continue;
      const prev=byAssignment.get(assignmentId);
      if(!prev||String(at)>String(prev.at))byAssignment.set(assignmentId,{decision,at,submissionKey});
    }
    const priorityMap={"קריטית":"critical","גבוהה":"high","בינונית":"medium","רגילה":"low"};
    const entries=[];
    for(const [id,title,description,priority,dueDate,archived] of tasks){
      if(!id||["כן","true","1"].includes(String(archived||"").toLowerCase()))continue;
      const a=byTask.get(id)||[];
      // Unassigned manager-only tasks are not part of the staff-wide calendar.
      if(!a.length)continue;
      const assignees=a.map(x=>{
        const last=byAssignment.get(x.assignmentId);
        const approved=x.status==="submitted"&&last?.decision==="אושר"&&last.submissionKey===x.submittedAt;
        const returned=x.status==="in_progress"&&last?.decision==="הוחזר לטיפול";
        return {id:x.id,name:x.name,status:approved?"approved":returned?"returned":x.status,progress:approved?100:x.progress};
      });
      entries.push({id,title,description,dueDate:isoDate(dueDate),priority:priorityMap[priority]||"medium",assignees});
    }
    return {entries,offDays:[],asOf:new Date().toISOString(),source:"Google Sheets · read-only"};
  }
  api.loadTeamCalendar=async()=>{
    if(nativeAvailable){
      try{
        const result=await original();
        if(result&&Array.isArray(result.entries))return result;
        nativeAvailable=false;
      }catch(e){
        const s=String(e?.message||e);
        if(/פעולה לא מוכרת|unknown action|teamCalendar/i.test(s))nativeAvailable=false;
        else{
          try{return await sheetCalendar()}catch(fallbackError){
            throw new Error(`קריאת הלוח נכשלה: ${String(fallbackError?.message||fallbackError)}`);
          }
        }
      }
    }
    return sheetCalendar();
  };
})();
