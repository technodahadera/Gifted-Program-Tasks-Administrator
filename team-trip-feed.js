/* Technoda team trip calendar — read-only source, same sheet used in the manager's calendar. */
(()=>{
"use strict";
const ID="1NKcYt1FKqqE8qUBfnAYI2N8iOPfO7MlWcOwT7LhamxA";
const GID="1137828231";
const link="https://docs.google.com/spreadsheets/d/"+ID+"/edit#gid="+GID;
let cached=null,cacheAt=0,pending=null,sequence=0;
function value(cell){
 if(!cell)return "";
 const v=cell.f??cell.v??"";
 return String(v).trim();
}
function dateValue(cell){
 if(!cell)return "";
 for(const x of [cell.v,cell.f]){
  const s=String(x??"").trim();
  if(!s)continue;
  let d=s.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})/);
  if(d)return [d[1],String(+d[2]+1).padStart(2,"0"),String(+d[3]).padStart(2,"0")].join("-");
  d=s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if(d){
   const year=d[3].length===2?"20"+d[3]:d[3];
   if(+d[1]>0&&+d[1]<=31&&+d[2]>0&&+d[2]<=12)return [year,d[2].padStart(2,"0"),d[1].padStart(2,"0")].join("-");
  }
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
 }
 return "";
}
function fromResponse(response){
 if(response?.status==="error"||!Array.isArray(response?.table?.rows))throw Error(response?.errors?.[0]?.message||"גיליון הטיולים לא השיב נתונים תקינים.");
 const trips=[];
 response.table.rows.forEach((row,i)=>{
  // The visualization query selects columns B:R (not A); fields below are indexed from B.
  const cells=row.c||[];
  const date=dateValue(cells[3]),letterDate=dateValue(cells[4]);
  if(!date&&!letterDate)return;
  const at=j=>value(cells[j]);
  trips.push({
   row:i+1,grade:at(0),status:at(1),place:at(2),date,letterDate,
   classes:at(5),students:at(6),groupSize:at(7),hours:at(8),
   contact:at(9),activity:at(10),price:at(11),offers:at(12),
   manager:at(13),escorts:at(14),list:at(15),letter:at(16)
  });
 });
 return trips.sort((a,b)=>(a.date||a.letterDate).localeCompare(b.date||b.letterDate));
}
function load(force=false){
 if(!force&&cached&&Date.now()-cacheAt<300000)return Promise.resolve(cached.slice());
 if(pending)return pending;
 pending=new Promise((resolve,reject)=>{
  const callback="__technoda_team_trips_"+Date.now()+"_"+(++sequence);
  const script=document.createElement("script");
  let complete=false,timer;
  function finish(error,result){
   if(complete)return;
   complete=true;clearTimeout(timer);
   try{delete window[callback]}catch(_e){}
   script.remove();
   error?reject(error):resolve(result);
  }
  window[callback]=response=>{
   try{finish(null,fromResponse(response))}catch(e){finish(e)}
  };
  script.onerror=()=>finish(Error("לא ניתן לטעון את גיליון הטיולים. יש לבדוק הרשאות קריאה באמצעות קישור."));
  const tqx=encodeURIComponent("out:json;responseHandler:"+callback);
  const tq=encodeURIComponent("select B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R");
  script.src="https://docs.google.com/spreadsheets/d/"+ID+"/gviz/tq?gid="+GID+"&headers=0&tq="+tq+"&tqx="+tqx+"&v="+Date.now();
  script.referrerPolicy="no-referrer";
  timer=setTimeout(()=>finish(Error("חלף זמן ההמתנה לנתוני גיליון הטיולים.")),18000);
  document.head.appendChild(script);
 }).then(rows=>{cached=rows;cacheAt=Date.now();return rows.slice()}).finally(()=>{pending=null});
 return pending;
}
window.TECHNODA_TRIPS={load,link,sourceId:ID,tabGid:GID};
})();