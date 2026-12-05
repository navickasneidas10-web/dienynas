/* Dienynas — naudotojo veiksmų apdorojimas (paspaudimai, formos) */
$("#dlg").addEventListener("close",()=>{dialogOpen=false;if(pendingRender)render();});
$("#dlg").addEventListener("click",e=>{if(e.target.id==="dlg")closeDlg();});
const UIKEYS=["progStu","progMode","repStuCls","repStu","lesson","gid","pid","lpid","cls","sid","month","stPid","tab","repCls","repPid","ttTeacher","evalCls","child","dSubj"];

document.addEventListener("change",e=>{
  if(e.target.dataset&&e.target.dataset.grp){const g=e.target;$$(`input[name=to][data-role="${g.dataset.grp}"]`).forEach(c=>{if(!c.closest(".ritem").hidden)c.checked=g.checked;});msgCountUpd();return;}
  if(e.target.name==="to"&&e.target.closest('form[data-form="sendMsg"]')){msgCountUpd();return;}
  if(e.target.name==="st"&&e.target.closest("#socStudents")){socSummary();return;}
  if(e.target.id==="wDate"){showDayWorks("#dayWorks",e.target.value,ui.gid);$("#workCheck").innerHTML="";return;}
  const el=e.target.closest("[data-ch]");if(!el)return;const k=el.dataset.ch,v=el.value;
  if(UIKEYS.includes(k)){if(lessonDirty&&ui.view==="t_journal"&&!confirm("Pamokos informacija neišsaugota. Tęsti neišsaugojus?")){render();return;}lessonDirty=false;ui[k]=v;if(k==="gid"&&ui.view==="t_periods")ui.tab=null;render();return;}
  if(k==="lvTxt"){const{gid,dt,ro}=ls;if(ro)return;const sid=el.dataset.s;const d=G(gid);const txt=String(v).trim();const gs=d.grades.filter(x=>x.s===sid&&x.d===dt&&x.v==="txt");const cur=gs[gs.length-1];
    if(!d.lessons.find(l=>l.d===dt)){ensureLesson(d,dt,gid);DB.lesson(gid,d.lessons.find(l=>l.d===dt));}
    const upd=()=>{const tr=el.closest("tr");const td=tr&&tr.querySelector(".gcol");if(!td)return;const all=d.grades.filter(x=>x.s===sid&&x.d===dt);const last=all[all.length-1];td.classList.toggle("typed",!!last);if(last)td.style.setProperty("--tc",tc(last.t));else td.style.removeProperty("--tc");const gv=td.querySelector(".gvs");if(gv)gv.innerHTML=all.map(x=>chip(x)).join(" ");};
    if(!txt){if(cur){d.grades=d.grades.filter(x=>x.id!==cur.id);upd();DB.del("grades",{id:cur.id});}return;}
    if(cur){if(cur.c===txt)return;cur.c=txt;DB.upd("grades",{comment:txt},{id:cur.id});}
    else{const l=d.lessons.find(x=>x.d===dt);const x={id:uid(),s:sid,d:dt,t:ls.types[sid]||lessonDefType(l),v:"txt",c:txt,by:me().id,at:new Date().toISOString()};d.grades.push(x);DB.ins("grades",R.grade(gid,x));}
    upd();return;}
  if(k==="target"){const sid=viewedStudent();const gid=el.dataset.g;const key=sid+"|"+gid;const t=parseFloat(String(v).replace(",","."));
    if(v===""||isNaN(t)){delete core.targets[key];setTimeout(render,0);DB.del("targets",{student_id:sid,group_id:gid});return;}
    if(t<1||t>10){toast("Tikslas turi būti nuo 1 iki 10");return;}core.targets[key]=Math.round(t*100)/100;setTimeout(render,0);DB.up("targets",{student_id:sid,group_id:gid,target:core.targets[key]},"student_id,group_id");return;}
  if(k==="theme"){try{localStorage.setItem("dienynas-theme",v);}catch(e){}applyTheme(v);toast("Tema pakeista");return;}
  if(k==="socCls"){$$("#socStudents .soc-cls").forEach(b=>b.hidden=b.dataset.c!==v);return;}
  if(k==="week"){if(v)ui.week=v;render();return;}
  if(k==="rowType"){const{gid,dt}=ls;const sid=el.dataset.s;ls.types[sid]=v;const ids=[];G(gid).grades.forEach(x=>{if(x.s===sid&&x.d===dt&&x.t!==v){x.t=v;ids.push(x.id);}});
    refreshLessonRow(sid);if(ids.length)ids.forEach(id=>queueWrite("g:"+gid+"|"+sid+"|"+dt,()=>DB.upd("grades",{type:v},{id})));return;}
  if(k==="evalSys"){const g=grp(el.dataset.g);g.evalSys=v;DB.upd("groups",{eval_sys:v},{id:g.id}).then(r=>r&&toast("Vertinimo sistema pakeista"));return;}
  if(k==="extraName"){const g=grp(el.dataset.g);g.extra??={};const t=v.trim();if(t)g.extra[el.dataset.p]=t;else delete g.extra[el.dataset.p];DB.upd("groups",{extra:g.extra},{id:g.id}).then(r=>r&&toast("Išsaugota"));return;}
});

document.addEventListener("click",async e=>{
  const el=e.target.closest("[data-act]");if(!el)return;const a=el.dataset.act,v=el.dataset.v;if(el.tagName==="A")e.preventDefault();const u=me();
  switch(a){
  case"nyArchive":{try{toast("Kuriamas archyvas…");await loadXlsx();const wb=buildArchive();const y=core.settings.yearStart;XLSX.writeFile(wb,`dienynas-archyvas-${y}-${y+1}.xlsx`);ui.nyArch=true;render();toast("Archyvas atsisiųstas");}catch(e){toast("Nepavyko sukurti archyvo: "+e.message);}break;}
  case"calM":if(v){ui.calM=v;render();}break;
  case"delEvent":if(!confirm("Ištrinti renginį?"))return;core.events=core.events.filter(x=>x.id!==v);render();await DB.del("events",{id:v});break;
  case"nfDlg":nfDlg(v);break;
  case"delNfTime":if(!confirm("Ištrinti šį užsiėmimų laiką?"))return;core.timetable=core.timetable.filter(t=>t.id!==v);render();await DB.del("timetable",{id:v});break;
  case"menuOpen":$(".app").classList.add("menu-open");break;
  case"menuClose":$(".app").classList.remove("menu-open");break;
  case"view":if(lessonDirty&&ui.view==="t_journal"&&v!=="t_journal"&&!confirm("Pamokos informacija neišsaugota. Tęsti neišsaugojus?"))return;lessonDirty=false;ui.view=v;ui.tab=null;render();window.scrollTo(0,0);break;
  case"logout":closeDlg();await logout();break;
  case"close":closeDlg();break;
  case"authTab":authUi.tab=v;authUi.err="";authUi.info="";authUi.keyInfo=null;renderAuth();break;
  case"keyReset":authUi.keyInfo=null;authUi.err="";renderAuth();break;
  case"forgot":authUi.err="";authUi.info="Kreipkitės į mokyklos direktorių — jis nustatys laikiną slaptažodį, kurį prisijungę pasikeisite.";renderAuth();break;
  case"wipe":if(!confirm("Ištrinti VISUS dienyno duomenis, išskyrus jūsų direktoriaus paskyrą?"))return;if(await DB.rpc("wipe_school")){await loadAll();render();toast("Duomenys ištrinti");}break;
  case"exportAll":exportFile(`dienynas-${realToday()}.json`,JSON.stringify({core,users,gd,social,msgs},null,1),"application/json");break;

  /* ---------- direktorius ---------- */
  case"classDlg":classDlg(v);break;
  case"delClass":if(classStudents(v).length){toast("Klasėje yra mokinių — pirma perkelkite arba pašalinkite juos");return;}if(!confirm("Šalinti klasę?"))return;
    core.classes=core.classes.filter(c=>c.id!==v);render();await DB.del("classes",{id:v});break;
  case"studentDlg":studentDlg(v);break;
  case"delStudent":{if(!confirm(`Šalinti mokinį ${uNameFL(v)}? Bus ištrinti ir visi jo pažymiai bei lankomumas.`))return;delete users[v];core.groups.forEach(g=>{g.students=g.students.filter(s=>s!==v);});render();await DB.del("people",{id:v});break;}
  case"importDlg":openDlg(dlgHead("Įkelti mokinių sąrašą")+`<form data-form="importStudents"><div class="dlg-b"><p class="small muted" style="margin:0">Įklijuokite eilutes iš Excel arba įrašykite formatu <span class="mono">Vardas;Pavardė;Klasė</span>. Neegzistuojančios klasės bus sukurtos automatiškai.</p><label class="field">Sąrašas<textarea name="data" required style="min-height:220px" placeholder="Ugnė;Kazlauskaitė;8A&#10;Matas;Petrauskas;8A"></textarea></label></div><div class="dlg-f"><button type="button" class="btn" data-act="close">Atšaukti</button><button class="btn pri">Įkelti</button></div></form>`);break;
  case"newParentKey":{const s=U(v);const k={id:uid(),key:genKey(s.first,s.last,"T"),usedBy:null};if(await DB.ins("reg_keys",{id:k.id,person_id:s.id,kind:"parent",key:k.key})){s.parentKeys.push(k);render();toast("Sugeneruotas naujas tėvų raktas");}break;}
  case"teacherDlg":teacherDlg(v);break;
  case"delTeacher":if(v===session){toast("Savęs pašalinti negalima");return;}if(core.groups.some(g=>g.teacherId===v)){toast("Mokytojas turi grupių — jo pašalinti negalima");return;}if(!confirm("Šalinti darbuotoją?"))return;
    delete users[v];core.classes.forEach(c=>{if(c.headTeacherId===v)c.headTeacherId="";});render();await DB.del("people",{id:v});break;
  case"subjectDlg":subjectDlg(v);break;
  case"delSubject":if(core.subjects.some(s=>s.parentId===v)){toast("Pirma pašalinkite šio dalyko modulius");return;}core.subjects=core.subjects.filter(s=>s.id!==v);render();await DB.del("subjects",{id:v});break;
  case"delHoliday":core.settings.holidays=core.settings.holidays.filter(h=>h.id!==v);_hol=null;render();await DB.settings();break;
  case"pStatus":core.settings.periods[v].active=el.dataset.on==="1";render();if(await DB.settings())toast(el.dataset.on==="1"?"Vertinimas pradėtas visoms klasėms":"Vertinimo įvedimas sustabdytas");break;
  case"subTab":ui.subTab=v;render();break;
  case"delSub":core.subs=core.subs.filter(s=>s.id!==v);render();await DB.del("subs",{id:v});break;
  case"delHeadSub":core.headSubs=core.headSubs.filter(s=>s.id!==v);render();await DB.del("head_subs",{id:v});break;
  case"rep":ui.rep=v;ui.tab=null;render();break;
  case"tab":ui.tab=v;render();break;
  case"print":window.print();break;
  case"exportKeys":{const who=ui.tab||"emp";const rows=[["Asmuo","Klasė / pareigos","Raktas"]];if(who==="emp")teachers().forEach(t=>rows.push([`${t.last} ${t.first}`,"Mokytojas",t.login?"":t.key]));else students().forEach(s=>{if(who==="stu")rows.push([`${s.last} ${s.first}`,clsName(s.classId),s.login?"":s.key]);else(s.parentKeys||[]).filter(p=>!p.usedBy).forEach(p=>rows.push([`${s.last} ${s.first}`,clsName(s.classId),p.key]));});exportFile(`raktai-${who}.csv`,"\ufeff"+csv(rows),"text/csv");break;}
  case"exportRep":{const r=ui.rep==="load"?reportLoad():ui.rep==="mr"?reportMR():ui.rep==="summary"?reportSummary(ui.repCls,ui.repPid):ui.rep==="late"?reportLate(ui.repCls,ui.repPid):reportAtt(ui.repCls,ui.repPid);exportFile(`${ui.rep}-${ui.rep==="mr"?"metiniai":ui.rep==="load"?"kruvis":clsName(ui.repCls)}.csv`,"\ufeff"+csv(r.csv),"text/csv");break;}
  case"exportXml":exportFile(`metiniai-${core.settings.yearStart}.xml`,mrXml(),"application/xml");break;
  case"resetPw":{if(!confirm(`Nustatyti laikiną slaptažodį naudotojui ${uNameFL(v)}?`))return;const r=await DB.adminFn("reset_password",v);if(!r)return;users[v].mustChange=true;
    openDlg(dlgHead("Laikinas slaptažodis",esc(uNameFL(v)))+`<div class="dlg-b"><p>Perduokite naudotojui šiuos duomenis. Prisijungęs jis turės susikurti naują slaptažodį.</p><div class="formula">Prisijungimas: <b>${esc(users[v].login)}</b><br>Laikinas slaptažodis: <b class="mono">${esc(r.password)}</b></div></div><div class="dlg-f"><button class="btn pri" data-act="close">Gerai</button></div>`);break;}
  case"off2fa":if(await DB.adminFn("disable_mfa",v))toast("2FA išjungta");break;
  case"unreg":if(!confirm(`Panaikinti ${uNameFL(v)} registraciją? Asmuo galės registruotis iš naujo su tuo pačiu raktu.`))return;if(await DB.adminFn("unregister",v)){await loadAll();render();toast("Registracija panaikinta");}break;
  case"delParent":if(!confirm("Šalinti tėvų paskyrą? Jų panaudoti raktai vėl taps galiojantys."))return;if(await DB.adminFn("delete_account",v)){await loadAll();render();}break;

  /* ---------- mokytojas ---------- */
  case"weekMove":ui.week=+v?addDays(mondayOf(ui.week||TODAY()),+v):null;render();break;
  case"ttEdit":ttEditDlg();break;
  case"delTt":core.timetable=core.timetable.filter(t=>t.id!==v);ttEditDlg();pendingRender=true;await DB.del("timetable",{id:v});break;
  case"openLesson":if(lessonDirty&&!confirm("Pamokos informacija neišsaugota. Tęsti neišsaugojus?"))return;openLesson(el.dataset.g,el.dataset.d);break;
  case"mtab":if(!v)break;ui[el.dataset.k]=v;render();break;
  case"dTab":ui.dTab=v;render();break;
  case"ttDay":ui.ttDay=+v;render();break;
  case"hwTab":ui.hwTab=v;render();window.scrollTo(0,0);break;
  case"wMonth":if(v){ui.wMonth=v;render();}break;
  case"stPer":ui.stPer=v;render();break;
  case"repStuMove":{const ss=classStudents(ui.repStuCls);const i=ss.findIndex(s=>s.id===ui.repStu)+ +v;if(ss[i]){ui.repStu=ss[i].id;render();}break;}
  case"ltab":if(lessonDirty&&v!=="pamoka"&&!confirm("Pamokos informacija neišsaugota. Tęsti neišsaugojus?"))return;if(v!=="pamoka")lessonDirty=false;ui.ltab=v;render();break;
  case"ntAll":$$('form[data-form="saveNotes"] input[name=st]').forEach(c=>c.checked=v==="1");break;
  case"delNoteL":{const d=G(el.dataset.g);d.notes=d.notes.filter(y=>y.id!==v);render();if(await DB.del("notes",{id:v}))toast("Įrašas ištrintas");break;}
  case"lessonMove":{if(lessonDirty&&!confirm("Pamokos informacija neišsaugota. Tęsti neišsaugojus?"))return;const g=grp(ui.gid);const ds=journalDates(g,ui.pid);const i=ds.indexOf(ui.lesson)+ +v;if(ds[i]){lessonDirty=false;ui.lesson=ds[i];render();}break;}
  case"lv":{const{gid,dt,ro}=ls;if(ro)return;const sid=el.dataset.s;const d=G(gid);const gs=d.grades.filter(x=>x.s===sid&&x.d===dt);const cur=gs[gs.length-1];const val=parseV(v);
    const l=d.lessons.find(x=>x.d===dt);const type=ls.types[sid]||(cur&&cur.t)||lessonDefType(l);
    const key="g:"+gid+"|"+sid+"|"+dt;
    if(cur&&String(cur.v)===v){d.grades=d.grades.filter(x=>x.id!==cur.id);refreshLessonRow(sid);queueWrite(key,()=>DB.del("grades",{id:cur.id}));break;}
    ensureLessonSaved(gid,dt);
    if(cur){cur.v=val;cur.t=type;refreshLessonRow(sid);const id=cur.id;queueWrite(key,()=>DB.upd("grades",{value:String(val),type},{id}));}
    else{const x={id:uid(),s:sid,d:dt,t:type,v:val,c:"",by:u.id,at:new Date().toISOString()};d.grades.push(x);refreshLessonRow(sid);queueWrite(key,()=>DB.ins("grades",R.grade(gid,x)));}break;}
  case"laDel":{const{gid,dt,ro}=ls;if(ro)return;const sid=el.dataset.s;setAtt(G(gid),sid,dt,"");refreshLessonRow(sid);queueWrite("a:"+gid+"|"+sid+"|"+dt,()=>DB.delAtt(gid,sid,dt));break;}
  case"delAttCell":{const gid=el.dataset.g,sid=el.dataset.s,dt=v;setAtt(G(gid),sid,dt,"");openCell(gid,sid,dt);pendingRender=true;if(await DB.delAtt(gid,sid,dt))toast("Lankomumo žyma ištrinta");break;}
  case"lgDel":{const{gid,dt}=ls;const d=G(gid);const x=d.grades.find(y=>y.id===v);d.grades=d.grades.filter(y=>y.id!==v);if(x)refreshLessonRow(x.s);else refreshLessonRows();queueWrite(x?"g:"+gid+"|"+x.s+"|"+dt:"g:"+v,()=>DB.del("grades",{id:v}));break;}
  case"lgAllType":{const{gid,dt}=ls;const t=$("#allType").value;grp(gid).students.forEach(sid=>ls.types[sid]=t);const d=G(gid);let n=0;d.grades.forEach(x=>{if(x.d===dt&&x.t!==t){x.t=t;n++;}});
    refreshLessonRows();if(n)await DB.upd("grades",{type:t},{group_id:gid,date:kDate(dt),slot:kSlot(dt)});toast("Įvertinimų tipas nustatytas visai grupei");break;}
  case"la":{const{gid,dt,ro}=ls;if(ro)return;const sid=el.dataset.s;const d=G(gid);const a=d.att.find(x=>x.s===sid&&x.d===dt);const m=a&&a.m===v?"":v;
    ensureLessonSaved(gid,dt);setAtt(d,sid,dt,m);refreshLessonRow(sid);const now=d.att.find(x=>x.s===sid&&x.d===dt);const snap=now?{...now}:null;queueWrite("a:"+gid+"|"+sid+"|"+dt,()=>snap?DB.att(gid,snap):DB.delAtt(gid,sid,dt));break;}
  case"cell":openCell(ui.gid,el.dataset.s,el.dataset.d);break;
  case"roCell":{const g=grp(el.dataset.g||ui.gid);const d=el.dataset.d;if(g&&ownSubbed(g,d))toast(`Šią pamoką vaduoja ${uNameFL(substituteFor(g,d))} — galite tik matyti`);else toast("Šią pamoką galite tik peržiūrėti — ji nepatenka į jūsų pavadavimo laikotarpį");break;}
  case"pickV":$$("#pickV button").forEach(b=>b.setAttribute("aria-pressed",b===el&&dlgState.v!==v?"true":"false"));dlgState.v=dlgState.v===v?null:v;break;
  case"pickA":$$("#pickA button").forEach(b=>b.setAttribute("aria-pressed",b===el?"true":"false"));dlgState.a=v;break;
  case"saveCell":saveCell(el.dataset.g,el.dataset.s,el.dataset.d);break;
  case"delGrade":{const d=G(el.dataset.g);const x=d.grades.find(y=>y.id===v);d.grades=d.grades.filter(y=>y.id!==v);openCell(el.dataset.g,x.s,x.d);pendingRender=true;if(await DB.del("grades",{id:v}))toast("Pažymys ištrintas");break;}
  case"delNote":{const d=G(el.dataset.g);const x=d.notes.find(y=>y.id===v);d.notes=d.notes.filter(y=>y.id!==v);openCell(el.dataset.g,x.s,x.d);pendingRender=true;await DB.del("notes",{id:v});break;}
  case"delLesson":{if(!confirm("Ištrinti šią pamoką?"))return;const d=G(el.dataset.g);d.lessons=d.lessons.filter(x=>x.d!==v);ui.lesson=null;lessonDirty=false;render();await DB.del("lessons",{group_id:el.dataset.g,date:kDate(v),slot:kSlot(v)});break;}
  case"addLesson":{const dt=$("#newLesson").value;const g=grp(ui.gid);if(!dt||!inPeriod(dt,ui.pid)){toast("Data nepatenka į pasirinktą laikotarpį");return;}if(!canEditDate(g,dt)){toast("Šios dienos pamokų pildyti negalite");return;}
    const d=G(g.id);ui.lesson=dt;if(!d.lessons.find(l=>l.d===dt)){ensureLesson(d,dt,g.id);render();await DB.lesson(g.id,d.lessons.find(l=>l.d===dt));}else render();break;}
  case"setPg":{const g=grp(ui.gid);const val=parseV(v);const sid=el.dataset.s,k=el.dataset.k;setPgLocal(g,sid,k,val);render();queueWrite("pg:"+g.id+"|"+sid+"|"+k,()=>DB.pg(g.id,sid,k,val));break;}
  case"delPg":{const g=grp(ui.gid);const sid=el.dataset.s,k=el.dataset.k;setPgLocal(g,sid,k,"");render();queueWrite("pg:"+g.id+"|"+sid+"|"+k,()=>DB.pg(g.id,sid,k,""));break;}
  case"autoPg":{const g=grp(ui.gid);const d=G(g.id);const rows=[];g.students.forEach(sid=>{const src=((d.pgSrc||{})[sid]||{})[v];if(src&&src!==g.id&&(d.pg[sid]||{})[v]!=null)return;const s=v==="Y"?annual(g,sid).sug:suggest(g,sid,v);if(s!=null){setPgLocal(g,sid,v,s);rows.push({group_id:g.id,student_id:sid,period:v,value:String(s),updated_at:new Date().toISOString()});}});
    render();if(rows.length&&await DB.up("period_grades",rows,"group_id,student_id,period"))toast(`Įvesta vertinimų: ${rows.length}`);break;}
  case"groupDlg":groupDlg(v);break;
  case"selCls":$$(`input[name=gs][data-cls="${v}"]`).forEach(c=>c.checked=true);break;
  case"delGroup":{const d=G(v);if(d.grades.length||d.att.length){toast("Grupėje yra įvestų mokymosi duomenų — jos šalinti negalima");return;}if(!confirm("Ištrinti grupę?"))return;
    core.groups=core.groups.filter(g=>g.id!==v);core.timetable=core.timetable.filter(t=>t.g!==v);delete gd[v];render();await DB.del("groups",{id:v});break;}
  case"planDlg":planDlg(v);break;
  case"delPlan":if(!confirm("Ištrinti teminį planą?"))return;core.plans=core.plans.filter(p=>p.id!==v);core.groups.forEach(g=>{if(g.planId===v)g.planId="";});render();await DB.del("plans",{id:v});break;
  case"checkWork":case"saveWork":{const d=$("#wDate").value,gid=ui.gid;if(!d||!gid)return;const c=conflicts(gid,d);
    $("#workCheck").innerHTML=c.length?`<div class="note">Tą dieną jau suplanuota: ${c.map(x=>`${esc(x.name)} — sutampa ${x.n} mok.`).join("; ")}.</div>`:`<div class="note good">Tą dieną šie mokiniai kitų atsiskaitymų neturi.</div>`;
    if(a==="saveWork"){if(!canEditDate(grp(gid),d)){toast("Šios dienos pamokų pildyti negalite");return;}const w={id:uid(),g:gid,d,t:$("#wType").value,topic:$("#wTopic").value.trim()};core.works.push(w);
      const L=G(gid);ensureLesson(L,d,gid);const l=L.lessons.find(x=>x.d===d);l.t=w.t;if(w.topic)l.topic=w.topic;render();
      if(await DB.ins("works",R.work(w))&&await DB.lesson(gid,l))toast("Atsiskaitomasis darbas išsaugotas");}break;}
  case"delWork":core.works=core.works.filter(w=>w.id!==v);render();await DB.del("works",{id:v});break;
  case"socDlg":socDlg();socSummary();break;
  case"socAll":$$('#socStudents .soc-cls:not([hidden]) input[name=st]').forEach(c=>c.checked=v==="1");socSummary();break;
  case"delSoc":social.list=social.list.filter(x=>x.id!==v);render();await DB.del("social",{id:v});break;
  case"socStudent":{const list=social.list.filter(x=>x.hours[v]).sort((a,b)=>lsort(b.d,a.d));openDlg(dlgHead(esc(uNameFL(v)),"Socialinė-pilietinė veikla")+`<div class="dlg-b"><div>${socProgress(v)}</div><div class="list">${list.map(x=>`<div class="li"><span>${x.d} · <b>${esc(x.activity)}</b> <span class="muted">(${esc(x.type)})</span><div class="small muted">Įrašė: ${esc(uNameFL(x.by))}</div></span><b>${fmtH(x.hours[v])} val.</b></div>`).join("")||"Veiklų nėra."}</div></div><div class="dlg-f"><button class="btn" data-act="close">Uždaryti</button></div>`);break;}

  /* ---------- klasės vadovas ---------- */
  case"pickSid":ui.sid=v;render();break;
  case"dayJust":openDayJust(v);break;
  case"doJust":case"unjust":{const code=a==="unjust"?null:$("#jCode").value;const to=$("#jTo").value||v;const picked=new Set($$("input[name=ja]:checked").map(c=>c.value));const ops=[];
    studentGroups(ui.sid).forEach(g=>G(g.id).att.forEach(x=>{if(x.s!==ui.sid||x.m!=="n")return;const xd=kDate(x.d);const hit=xd===v?picked.has(x.id):(a==="doJust"&&xd>v&&xd<=to);if(hit){x.j=code;ops.push(DB.upd("attendance",{just:code},{group_id:g.id,student_id:x.s,date:xd,slot:kSlot(x.d)}));}}));
    closeDlg();render();await Promise.all(ops);toast(a==="unjust"?"Pateisinimas panaikintas":"Pamokos pateisintos");break;}
  case"groupJust":openGroupJust();break;
  case"doGroupJust":{const ids=$$("input[name=js]:checked").map(c=>c.value);const from=$("#gjFrom").value,to=$("#gjTo").value,j=$("#gjCode").value;if(!ids.length||!from||!to||to<from){toast("Pasirinkite mokinius ir teisingą laikotarpį");return;}
    const pre=ids.map(s=>({id:uid(),s,from,to,j}));core.prejust.push(...pre);const ops=[DB.ins("prejust",pre.map(R.prejust))];
    core.groups.forEach(g=>G(g.id).att.forEach(x=>{if(ids.includes(x.s)&&x.m==="n"&&!x.j&&kDate(x.d)>=from&&kDate(x.d)<=to){x.j=j;ops.push(DB.upd("attendance",{just:j},{group_id:g.id,student_id:x.s,date:kDate(x.d),slot:kSlot(x.d)}));}}));
    closeDlg();render();await Promise.all(ops);toast("Pamokos pateisintos");break;}
  case"delPre":core.prejust=core.prejust.filter(p=>p.id!==v);openGroupJust();pendingRender=true;await DB.del("prejust",{id:v});break;

  /* ---------- mokinys, tėvai ---------- */
  case"stuLesson":{const g=grp(el.dataset.g),d=el.dataset.d,L=G(g.id);const l=L.lessons.find(x=>x.d===d)||{};const sid=viewedStudent();const gs=L.grades.filter(x=>x.s===sid&&x.d===d);const at=L.att.find(x=>x.s===sid&&x.d===d);const nt=L.notes.filter(x=>x.s===sid&&x.d===d);
    openDlg(dlgHead(esc(subjName(g.subjectId)),`${kDate(d)}${l.no?`, ${l.no} pam.`:""} · ${esc(uNameFL(g.teacherId))}`)+`<div class="dlg-b">${subTag(g,d)}<div><div class="small muted">Tema</div>${esc(l.topic||"—")}${l.t?` <span class="tag bad">${esc(TYPE_NAME[l.t])}</span>`:""}</div>${l.cw?`<div><div class="small muted">Klasės darbas</div>${esc(l.cw)}</div>`:""}<div><div class="small muted">Namų darbai</div>${esc(l.hw||"—")}${l.hw&&l.hwDue?` <span class="tag">atlikti iki ${l.hwDue}</span>`:""}</div>
    <div><div class="small muted">Įvertinimai</div>${gs.map(x=>`<div>${chip(x,false)} ${esc(TYPE_NAME[x.t])}${x.c?` — ${esc(x.c)}`:""}</div>`).join("")||"—"}</div><div><div class="small muted">Lankomumas</div>${at?(at.m==="pv"?"Pavėlavo":at.j?`Nedalyvavo (${esc(JUST_NAME[at.j])})`:"Nedalyvavo, nepateisinta"):"Dalyvavo"}</div>
    ${nt.map(n=>`<div>${NOTE_ICON[n.kind]||""} ${NOTE_NAME[n.kind]||""}: ${esc(n.text)}</div>`).join("")}</div><div class="dlg-f"><button class="btn" data-act="close">Uždaryti</button></div>`);break;}

  /* ---------- pranešimai, paskyra ---------- */
  case"newMsg":newMsgDlg();break;
  case"msgTab":ui.msgTab=v;render();break;
  case"openMsg":openMsg(v);pendingRender=true;break;
  case"delMsg":{if(!confirm("Ištrinti šį laišką?"))return;const m=msgs.list.find(x=>x.id===v);if(!m)return;m.deleted??={};m.deleted[u.id]=true;closeDlg();render();
    if(await DB.upd("message_recipients",{deleted_at:new Date().toISOString()},{message_id:v,recipient_id:u.id}))toast("Laiškas ištrintas");break;}
  case"reply":{const m=msgs.list.find(x=>x.id===v);newMsgDlg(m.from,"Re: "+m.subj.replace(/^Re: /,""));break;}
  case"start2fa":start2fa();break;
  case"stop2fa":{if(!confirm("Išjungti dviejų faktorių autentifikaciją?"))return;const {error}=await sb.auth.mfa.unenroll({factorId:mfa.factorId});if(error){toast("Nepavyko: "+error.message);return;}mfa={enabled:false,factorId:null};render();toast("2FA išjungta");break;}
  }
});

document.addEventListener("submit",async e=>{const f=e.target.closest("form[data-form]");if(!f)return;e.preventDefault();const fd=new FormData(f);const k=f.dataset.form,v=f.dataset.v;const u=me();const S=n=>(fd.get(n)||"").toString().trim();
  const busy=on=>{authUi.busy=on;if(!me()||authUi.step!=="cred")renderAuth();};
  switch(k){
  /* ---------- prisijungimas ---------- */
  case"setup":{const pe=pwProblem(S("pw"))||(!/^[A-Za-z0-9._-]{3,}$/.test(S("login"))?"Prisijungimo vardas: bent 3 lotyniškos raidės, skaičiai, taškas, brūkšnys.":null);if(pe){authUi.err=pe;return renderAuth();}
    busy(true);const {data,error}=await sb.auth.signUp({email:loginEmail(S("login")),password:S("pw")});
    if(error||!data.session){busy(false);authUi.err=error?authError(error):authError({message:"Email not confirmed"});return renderAuth();}
    const r=await sb.rpc("bootstrap_admin",{p_first:S("first"),p_last:S("last"),p_login:S("login"),p_school:S("school")});busy(false);
    if(r.error){authUi.err=r.error.message;await sb.auth.signOut();return renderAuth();}
    authUi.needsSetup=false;await afterAuth();break;}
  case"login":{authUi.err="";authUi.info="";busy(true);const {error}=await sb.auth.signInWithPassword({email:loginEmail(S("login")),password:fd.get("pw")});busy(false);
    if(error){authUi.err=authError(error);if(/Invalid login credentials/i.test(error.message||"")){const ex=await sb.rpc("login_exists",{p_login:S("login")});if(!ex.error&&ex.data===false)authUi.err="Tokios paskyros neegzistuoja.";else if(!ex.error)authUi.err="Neteisingas slaptažodis.";}return renderAuth();}await afterAuth();break;}
  case"otp":{busy(true);const f2=await sb.auth.mfa.listFactors();const t=(f2.data&&f2.data.totp||[])[0];
    const {error}=t?await sb.auth.mfa.challengeAndVerify({factorId:t.id,code:S("code").replace(/\s/g,"")}):{error:{message:"2FA nerasta"}};busy(false);
    if(error){authUi.err=authError(error);return renderAuth();}authUi.step="cred";await afterAuth();break;}
  case"forceChange":{const pe=pwProblem(S("pw"))||(S("pw")!==S("pw2")?"Slaptažodžiai nesutampa.":null);if(pe){authUi.err=pe;return renderAuth();}
    busy(true);const {error}=await sb.auth.updateUser({password:S("pw")});if(error){busy(false);authUi.err=authError(error);return renderAuth();}
    await sb.rpc("clear_must_change");busy(false);authUi.step="cred";await afterAuth();toast("Slaptažodis pakeistas");break;}
  case"checkKey":{busy(true);const {data,error}=await sb.rpc("check_key",{p_key:S("key")});busy(false);authUi.err="";
    if(error)authUi.err=error.message;else if(data.kind==="none")authUi.err="Toks raktas nerastas. Patikrinkite, ar teisingai įvedėte.";else if(data.kind==="used")authUi.err="Šis raktas jau panaudotas. Prisijunkite arba kreipkitės į direktorių.";else authUi.keyInfo={...data,key:S("key")};
    renderAuth();break;}
  case"register":{const ki=authUi.keyInfo;const login=S("login");const pe=pwProblem(S("pw"))||(S("pw")!==S("pw2")?"Slaptažodžiai nesutampa.":null)||(!/^[A-Za-z0-9._-]{3,}$/.test(login)?"Prisijungimo vardas: bent 3 lotyniškos raidės, skaičiai, taškas, brūkšnys.":null);
    if(pe){authUi.err=pe;return renderAuth();}
    busy(true);const {data,error}=await sb.auth.signUp({email:loginEmail(login),password:S("pw")});
    if(error||!data.session){busy(false);authUi.err=authError(error||{message:"Email not confirmed"});return renderAuth();}
    const r=await sb.rpc("register_with_key",{p_key:ki.key,p_login:login,p_first:S("first")||null,p_last:S("last")||null,p_email:S("email")||null});busy(false);
    if(r.error){authUi.err="Registracija nepavyko: "+r.error.message;await sb.auth.signOut();return renderAuth();}
    authUi.keyInfo=null;await afterAuth();toast("Paskyra sukurta");break;}

  /* ---------- direktorius ---------- */
  case"saveClass":{const sp=S("socialPlan");const obj={name:S("name").toUpperCase(),level:+S("level"),system:S("system"),headTeacherId:S("head"),socialPlan:sp===""?null:Math.max(0,+sp)};if(core.classes.some(c=>c.name===obj.name&&c.id!==v)){toast("Tokia klasė jau yra");return;}
    let c;if(v){c=cls(v);Object.assign(c,obj);}else{c={id:uid(),...obj};core.classes.push(c);}closeDlg();render();await DB.up("classes",R.cls(c));break;}
  case"saveStudent":{const obj={first:S("first"),last:S("last"),classId:S("classId"),email:S("email"),birth:S("birth")};closeDlg();
    if(v){Object.assign(users[v],obj);render();await DB.upd("people",R.person(users[v]),{id:v});}
    else{const p={id:uid(),role:"student",...obj};if(await DB.ins("people",R.person(p))){await loadAll();render();toast("Mokinys pridėtas, raktai sugeneruoti");}}break;}
  case"importStudents":{const rows=[],newCls=[];S("data").split(/\r?\n/).forEach(line=>{const p=line.split(/[;\t,]/).map(x=>x.trim());if(p.length<3||!p[0]||!p[1]||!p[2])return;const cn=p[2].toUpperCase();
      let c=core.classes.find(x=>x.name===cn)||newCls.find(x=>x.name===cn);if(!c){c={id:uid(),name:cn,level:Math.min(12,Math.max(1,parseInt(cn)||1)),system:core.settings.system,headTeacherId:""};newCls.push(c);}
      rows.push(R.person({id:uid(),role:"student",first:p[0],last:p[1],classId:c.id}));});
    closeDlg();if(!rows.length){toast("Neatpažinta nė viena eilutė");return;}
    if(newCls.length&&!(await DB.ins("classes",newCls.map(R.cls))))return;if(!(await DB.bulk("people",rows)))return;
    await loadAll();render();toast(`Įkelta mokinių: ${rows.length}${newCls.length?`, sukurta klasių: ${newCls.length}`:""}`);break;}
  case"saveTeacher":{const head=S("head");const sel_=fd.getAll("roles");if(!sel_.length){toast("Pažymėkite bent vienas pareigas");return;}
    if(v&&v===session&&!sel_.includes("admin")){toast("Negalite atimti direktoriaus pareigų pats sau");return;}
    if(v&&core.groups.some(g=>g.teacherId===v)&&!sel_.includes("teacher")){toast("Darbuotojas turi grupių — mokytojo pareigų nuimti negalima");return;}
    const cur=v?users[v].role:null;const primary=cur&&sel_.includes(cur)?cur:["teacher","deputy","admin"].find(r=>sel_.includes(r));const extra=sel_.filter(r=>r!==primary);
    closeDlg();let id=v;
    if(v){Object.assign(users[v],{first:S("first"),last:S("last"),email:S("email"),role:primary,roles:extra});if(!(await DB.upd("people",R.person(users[v]),{id:v})))return;}
    else{id=uid();if(!(await DB.ins("people",R.person({id,role:primary,roles:extra,first:S("first"),last:S("last"),email:S("email")}))))return;}
    const ops=[];core.classes.forEach(c=>{if(c.headTeacherId===id&&c.id!==head){c.headTeacherId="";ops.push(DB.upd("classes",{head_teacher_id:null},{id:c.id}));}});
    if(head)ops.push(DB.upd("classes",{head_teacher_id:id},{id:head}));await Promise.all(ops);await loadAll();render();break;}
  case"saveSubject":{const kind=S("kind");if(kind==="modulis"&&!S("parentId")){toast("Moduliui nurodykite pagrindinį dalyką");return;}const obj={name:S("name"),kind,parentId:kind==="modulis"?S("parentId"):"",code:S("code")};
    if(core.subjects.some(s=>s.name.toLowerCase()===obj.name.toLowerCase()&&s.id!==v&&s.parentId===obj.parentId)){toast("Toks dalykas jau yra");return;}
    let s;if(v){s=subj(v);Object.assign(s,obj);}else{s={id:uid(),...obj};core.subjects.push(s);}closeDlg();render();await DB.up("subjects",R.subject(s));break;}
  case"newYear":{if(!ui.nyArch){toast("Pirmiausia atsisiųskite archyvą");return;}if(S("confirm").toUpperCase()!=="PEREITI"){toast("Įrašykite žodį PEREITI");return;}
    const ids=["P1","P2","T1","T2","T3"];const periods={};for(const id of ids){const f=S("nf_"+id),t=S("nt_"+id);if(!f||!t||t<f){toast(`Patikrinkite laikotarpio „${PNAME[id]}“ datas`);return;}periods[id]={from:f,to:t,active:false};}
    if(periods.P1.to>=periods.P2.from||periods.T1.to>=periods.T2.from||periods.T2.to>=periods.T3.from){toast("Laikotarpiai persidengia");return;}
    const cls=core.classes.map(c=>({id:c.id,name:S("cn_"+c.id)||c.name,delete:!!fd.get("cdel_"+c.id)}));const names=cls.filter(c=>!c.delete).map(c=>c.name.toLowerCase());
    if(new Set(names).size!==names.length){toast("Klasių pavadinimai kartojasi");return;}
    const dc=cls.filter(c=>c.delete);const ds=dc.reduce((n,c)=>n+classStudents(c.id).length,0);const y=core.settings.yearStart+1;
    if(!confirm(`Pereiti į ${y}–${y+1} mokslo metus?\n\nBus ištrintos visos grupės, pažymiai, lankomumas ir pamokos.${dc.length?`\nIštrinamos klasės: ${dc.map(c=>clsName(c.id)).join(", ")} (mokinių: ${ds}).`:""}\n\nAtšaukti nebus galima.`))return;
    busy(true);const r=await DB.rpc("new_school_year",{p_year:y,p_periods:periods,p_classes:cls});
    if(!r){busy(false);return;}
    const uids=(r&&r.user_ids)||[];if(uids.length)await DB.adminFn("delete_users",null,{userIds:uids});
    ui.nyArch=false;ui.gid=null;ui.lesson=null;_hol=null;await loadAll();busy(false);ui.view="a_home";render();toast(`Sveikiname su ${y}–${y+1} mokslo metais!`);break;}
  case"savePhone":{const ph=S("phone");core.contacts[u.id]={...(core.contacts[u.id]||{note:""}),phone:ph};if(await DB.up("contacts",{person_id:u.id,phone:ph},"person_id"))toast("Telefonas išsaugotas");break;}
  case"addEvent":{const fr=S("from"),to=S("to");if(!S("title")||!fr||!to||to<fr){toast("Patikrinkite pavadinimą ir datas");return;}const x={id:uid(),title:S("title"),descr:S("descr"),from:fr,to,classId:S("classId"),by:u.id};core.events.push(x);ui.calM=fr.slice(0,7);render();
    if(await DB.ins("events",{id:x.id,title:x.title,descr:x.descr,date_from:fr,date_to:to,class_id:x.classId||null,created_by:u.id}))toast("Renginys pridėtas");break;}
  case"saveAttWarn":{core.settings.attWarn=Math.max(1,+S("attWarn")||10);render();if(await DB.settings())toast("Išsaugota");break;}
  case"saveSettings":{const s=core.settings;const y=+S("yearStart");s.school=S("school")||s.school;s.system=S("system");s.rounding=+S("rounding");
    if(y!==s.yearStart){const act=Object.fromEntries(Object.entries(s.periods).map(([kk,p])=>[kk,p.active]));s.yearStart=y;s.periods=defaultPeriodDates(y);Object.keys(act).forEach(kk=>s.periods[kk].active=act[kk]);}
    else["P1","P2","T1","T2","T3"].forEach(id=>{s.periods[id].from=S("from_"+id)||s.periods[id].from;s.periods[id].to=S("to_"+id)||s.periods[id].to;});
    _hol=null;const bad=[["P1","P2"],["T1","T2"],["T2","T3"]].find(([x,z])=>s.periods[x].to>=s.periods[z].from);render();
    if(await DB.settings())toast(bad?`Dėmesio: ${PNAME[bad[0]]} persidengia su ${PNAME[bad[1]]}`:"Nustatymai išsaugoti");break;}
  case"saveBells":{const bells=[];for(let i=0;i<10;i++){const a=S("bf_"+i),b=S("bt_"+i);if(a&&b&&b<=a){toast(`${i+1} pamokos pabaiga turi būti vėliau už pradžią`);return;}bells.push([a,b]);}
    while(bells.length&&!bells[bells.length-1][0]&&!bells[bells.length-1][1])bells.pop();core.settings.bells=bells;render();if(await DB.settings())toast("Pamokų laikas išsaugotas");break;}
  case"addHoliday":if(S("to")<S("from")){toast("Neteisingas laikotarpis");return;}core.settings.holidays.push({id:uid(),name:S("name"),from:S("from"),to:S("to")});_hol=null;render();await DB.settings();break;
  case"addSub":{if(S("from")===S("to")){toast("Mokytojas negali vaduoti pats savęs");return;}if(S("dTo")<S("dFrom")){toast("Neteisingos datos");return;}const x={id:uid(),from:S("from"),to:S("to"),dFrom:S("dFrom"),dTo:S("dTo")};core.subs.push(x);render();await DB.ins("subs",R.sub(x));break;}
  case"addHeadSub":{if(S("dTo")<S("dFrom")){toast("Neteisingos datos");return;}const x={id:uid(),classId:S("classId"),to:S("to"),dFrom:S("dFrom"),dTo:S("dTo")};core.headSubs.push(x);render();await DB.ins("head_subs",R.hsub(x));break;}
  case"addAdmin":{const id=uid();if(!(await DB.ins("people",R.person({id,role:"admin",first:S("first"),last:S("last")}))))return;await loadAll();render();
    openDlg(dlgHead("Direktorius sukurtas")+`<div class="dlg-b">Darbuotojo raktas registracijai: <div class="formula mono">${esc(users[id]&&users[id].key||"—")}</div></div><div class="dlg-f"><button class="btn pri" data-act="close">Gerai</button></div>`);break;}

  /* ---------- mokytojas ---------- */
  case"addTt":{const vd=S("valid");if(vd==="until"&&(!S("to")||S("to")<S("from"))){toast("Nurodykite datą „Iki“, ne ankstesnę nei „Nuo“");return;}const t={id:uid(),g:S("g"),wd:+S("wd"),no:+S("no"),from:S("from"),to:vd==="until"?S("to"):null,weeks:vd==="weeks"?+S("weeks")||1:null,parity:S("parity")};core.timetable.push(t);ttEditDlg();pendingRender=true;if(await DB.ins("timetable",R.tt(t)))toast("Pamoka pridėta į tvarkaraštį");break;}
  case"saveLesson":{const gid=f.dataset.g,dt=f.dataset.d;const d=G(gid);ensureLesson(d,dt,gid);const l=d.lessons.find(x=>x.d===dt);const oldHw=l.hw||"";l.topic=S("topic");l.t=S("t");l.cw=S("cw");l.hw=S("hw");l.hwDue=S("hwDue");if(l.hw&&l.hw!==oldHw)l.hwAt=new Date().toISOString();
    if(l.hwDue&&l.hwDue<dt){toast("Atlikimo data negali būti ankstesnė už pamokos datą");return;}
    if(await DB.lesson(gid,l)){lessonDirty=false;render();toast("Pamoka įrašyta");}break;}
  case"saveNotes":{const gid=f.dataset.g,dt=f.dataset.d;const st=fd.getAll("st");const kind=S("kind")||"n";const text=S("text");
    if(!st.length){toast("Pasirinkite bent vieną mokinį");return;}if(!text){toast("Įrašykite tekstą");return;}
    ensureLessonSaved(gid,dt);const d=G(gid);const now=new Date().toISOString();const rows=st.map(sid=>({id:uid(),s:sid,d:dt,kind,text,by:u.id,at:now}));d.notes.push(...rows);render();
    if(await DB.ins("notes",rows.map(n=>R.note(gid,n))))toast(`Įrašyta mokiniams: ${rows.length}`);break;}
  case"saveNf":{const name=S("name");const students=fd.getAll("gs");let g;
    if(v){g=grp(v);g.name=name;g.students=students;const vs=subj(g.subjectId);if(vs)vs.name=name;}
    else{const id=uid();g={id,name,subjectId:"nf:"+id,teacherId:u.id,kind:"burelis",level:"",hours:1,students,programs:{},planId:"",evalSys:"10",extra:{}};core.groups.push(g);core.subjects.push({id:g.subjectId,name,kind:"nf",parentId:"",code:"",virtual:true});}
    closeDlg();render();if(await DB.saveGroup(g,!v))toast("Būrelis išsaugotas");break;}
  case"addNfTime":{const g=grp(f.dataset.g);if(!S("tFrom")||!S("tTo")||S("tTo")<=S("tFrom")){toast("Pabaiga turi būti vėliau už pradžią");return;}if(S("to")<S("from")){toast("Patikrinkite datas");return;}
    const t={id:uid(),g:g.id,wd:+S("wd"),no:0,from:S("from"),to:S("to"),tFrom:S("tFrom"),tTo:S("tTo"),weeks:null,parity:"all"};core.timetable.push(t);render();if(await DB.ins("timetable",R.tt(t)))toast("Laikas pridėtas");break;}
  case"saveGroup":{const students=fd.getAll("gs");const programs={};students.forEach(s=>{const p=S("gp_"+s);if(p)programs[s]=p;});
    const obj={name:S("name"),subjectId:S("subjectId"),kind:S("kind"),level:S("level"),hours:+S("hours")||1,students,programs,planId:S("planId"),evalSys:EVAL_SYS[S("evalSys")]?S("evalSys"):"10"};
    let g;if(v){g=grp(v);Object.assign(g,obj);}else{g={id:uid(),teacherId:u.id,extra:{},...obj};core.groups.push(g);ui.gid=g.id;}
    closeDlg();render();if(await DB.saveGroup(g,!v))toast("Grupė išsaugota");break;}
  case"savePlan":{const obj={name:S("name"),desc:S("desc"),subjectId:S("subjectId"),topics:S("topics").split(/\r?\n/).map(x=>x.trim()).filter(Boolean)};
    let p;if(v){p=core.plans.find(x=>x.id===v);Object.assign(p,obj);}else{p={id:uid(),ownerId:u.id,...obj};core.plans.push(p);}closeDlg();render();await DB.up("plans",R.plan(p));break;}
  case"saveSoc":{const st=fd.getAll("st");if(!st.length){toast("Pridėkite mokinių");return;}const eq=!!fd.get("equal");const hours={};st.forEach(s=>{const h=eq?+S("hours"):+S("h_"+s);if(h>0)hours[s]=h;});
    if(!Object.keys(hours).length){toast("Nurodykite valandas");return;}const x={id:uid(),type:S("type"),partner:S("partner"),activity:S("activity"),comment:S("comment"),d:S("d"),hours,by:u.id};social.list.push(x);closeDlg();render();
    if(await DB.ins("social",{id:x.id,type:x.type,partner:x.partner,activity:x.activity,comment:x.comment,date:x.d,created_by:u.id}))await DB.ins("social_hours",Object.entries(hours).map(([s,h])=>({social_id:x.id,student_id:s,hours:h})));break;}

  /* ---------- tėvai ---------- */
  case"saveChild":{const s=users[viewedStudent()];Object.assign(s,{first:S("first"),last:S("last"),birth:S("birth"),email:S("email")});render();
    if(await DB.upd("people",{first_name:s.first,last_name:s.last,birth:s.birth||null,email:s.email||null},{id:s.id}))toast("Vaiko duomenys išsaugoti");break;}
  case"addChild":{const {data,error}=await sb.rpc("add_child",{p_key:S("key")});if(error){toast(error.message);return;}await loadAll();ui.child=data;render();toast(`Pridėtas vaikas: ${uNameFL(data)}`);break;}

  /* ---------- pranešimai, paskyra ---------- */
  case"sendMsg":{const to=[...new Set(fd.getAll("to"))];if(!to.length){toast("Pasirinkite bent vieną gavėją");return;}const m={id:uid(),from:u.id,to,subj:S("subj"),body:S("body"),at:new Date().toISOString(),read:{}};
    closeDlg();if(!(await DB.ins("messages",{id:m.id,from_id:u.id,subject:m.subj,body:m.body})))return;if(!(await DB.ins("message_recipients",to.map(r=>({message_id:m.id,recipient_id:r})))))return;
    msgs.list.push(m);ui.msgTab="out";render();toast("Pranešimas išsiųstas");break;}
  case"saveEmail":u.email=S("email");if(await DB.upd("people",{email:u.email||null},{id:u.id}))toast("Išsaugota");break;
  case"changePw":{const pe=pwProblem(S("pw"))||(S("pw")!==S("pw2")?"Slaptažodžiai nesutampa.":null);if(pe){toast(pe);return;}const {error}=await sb.auth.updateUser({password:S("pw")});if(error){toast("Nepavyko: "+authError(error));return;}f.reset();toast("Slaptažodis pakeistas");break;}
  case"on2fa":{const {error}=await sb.auth.mfa.challengeAndVerify({factorId:dlgState.factorId,code:S("code").replace(/\s/g,"")});if(error){toast("Neteisingas kodas — patikrinkite laiką telefone");return;}
    mfa={enabled:true,factorId:dlgState.factorId};closeDlg();render();toast("2FA įjungta");break;}
  }
});

document.addEventListener("input",e=>{if(e.target.id==="msgFilter"){const q=e.target.value.trim().toLowerCase();$$(".ritem").forEach(r=>r.hidden=!!q&&!r.dataset.q.includes(q));if(q)$$(".rgroup").forEach(d=>d.open=true);return;}if(e.target.closest('form[data-form="saveLesson"]')){lessonDirty=true;const n=$("#lessonDirtyNote");if(n)n.textContent="Yra neišsaugotų pakeitimų";}});
window.addEventListener("beforeunload",e=>{if(lessonDirty){e.preventDefault();e.returnValue="";}});
