const LAT=29.3375,LNG=47.6581,TZ=3;
const DEFAULT_HABITS=[['قرآن','📖'],['ذكر','📿'],['إسباني ٣٠ دقيقة','🗣️'],['إنجليزي — شادونج','🎧'],['مذاكرة','📚'],['مشي','🚶'],['نوم قبل ١٢','😴']];
const IC=(e,c)=>`<span class="ic ${c||''}">${e}</span>`;
const PI={fajr:'🌅',dhuhr:'☀️',asr:'🌤️',maghrib:'🌇',isha:'🌙'};
const COLORS=['#b07a2e','#2f7d5b','#2f6db0','#b04a5e','#7a4fb0','#3b3b3b'];
const FONTS={cairo:["'Cairo'",'القاهرة'],tajawal:["'Tajawal'",'تجوال'],amiri:["'Amiri',serif",'أميري'],system:["system-ui,'Segoe UI',sans-serif",'خط الجهاز']};
const PN=[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
const KEY='hayati.v1';
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fresh=()=>({v:1,name:'أحمد',accent:COLORS[0],font:'cairo',size:16,habits:DEFAULT_HABITS.map(([n,i])=>({id:uid(),name:n,icon:i})),log:{},tasks:[],projects:[],work:[]});
let S;
try{S=JSON.parse(localStorage.getItem(KEY))||fresh()}catch(e){S=fresh()}
S.habits.forEach(h=>{if(!h.icon)h.icon='⭐'});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let view='today',openProject=null,editHabits=false;
const $=s=>document.querySelector(s);
function applyTheme(){const r=document.documentElement.style;r.setProperty('--accent',S.accent);r.setProperty('--font',FONTS[S.font][0]+(FONTS[S.font][0].includes(',')?'':",'Segoe UI',system-ui,sans-serif"));r.setProperty('--fs',S.size+'px')}
const ICON={
 today:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 tasks:'<path d="M9 6h12M9 12h12M9 18h12M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
 projects:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 habits:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
 work:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
 more:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'};
const TABS=[['today','النهاردة'],['tasks','المهام'],['projects','المشاريع'],['habits','العادات'],['work','الشغل'],['more','المزيد']];
const ft=h=>{let m=Math.round(h*60);const H=Math.floor(m/60)%24,M=m%60;return ((H%12)||12)+':'+String(M).padStart(2,'0')+(H<12?'ص':'م')};
function times(d){const r=PT.compute(d,LAT,LNG,TZ);return r}
function nextPrayer(now){
 const t=times(now),cur=now.getHours()+now.getMinutes()/60+now.getSeconds()/3600;
 for(const [k,n] of PN){if(t[k]>cur)return{k,n,left:t[k]-cur,t}}
 const tm=new Date(now);tm.setDate(tm.getDate()+1);const t2=times(tm);
 return{k:'fajr',n:'فجر بكرة',left:24-cur+t2.fajr,t};
}
function hijri(d){const p=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'}).formatToParts(d);const g=t=>(p.find(x=>x.type===t)||{}).value;return{day:g('day'),text:g('day')+' '+g('month')+' '+String(g('year')).replace(/\D/g,'')+' هـ'}}
function dayHabits(k){return S.log[k]||[]}
function streakOf(id){let n=0;const d=new Date();if(!dayHabits(dk(d)).includes(id))d.setDate(d.getDate()-1);while(dayHabits(dk(d)).includes(id)){n++;d.setDate(d.getDate()-1)}return n}
function longestStreak(){const ks=Object.keys(S.log).filter(k=>S.log[k].length).sort();let best=0,run=0,prev=null;for(const k of ks){const d=new Date(k+'T00:00:00');if(prev&&Math.round((d-prev)/864e5)===1)run++;else run=1;best=Math.max(best,run);prev=d}return best}
function toggleHabit(id,k){const a=S.log[k]||(S.log[k]=[]);const i=a.indexOf(id);if(i<0)a.push(id);else a.splice(i,1);save();render()}
function todayTasks(){const k=dk(new Date());return S.tasks.filter(t=>!t.project||true).filter(t=>t.date===k||(t.date<k&&!t.done)||(!t.date&&!t.done))}
function taskRow(t){const p=S.projects.find(p=>p.id===t.project);return `<div class="item ${t.done?'done':''}"><div class="c" data-act="tt" data-id="${t.id}"></div>${IC(p?'📁':'✅')}<div class="ti">${esc(t.title)}${p?`<small>${esc(p.name)}</small>`:''}</div><button class="x" data-act="dt" data-id="${t.id}" aria-label="حذف">×</button></div>`}
function habitChips(){const k=dk(new Date()),done=dayHabits(k);return `<div class="chips">${S.habits.map(h=>`<div class="chip ${done.includes(h.id)?'on':''}" data-act="th" data-id="${h.id}"><span class="c"></span>${esc(h.icon)} ${esc(h.name)}</div>`).join('')||'<div class="empty">مفيش عادات. ضيف من الإعدادات.</div>'}</div>`}
function vToday(){
 const now=new Date(),h=now.getHours(),greet=h<12?'صباح الخير':'مساء الخير',np=nextPrayer(now),t=np.t,hj=hijri(now);
 const dt=now.toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'});
 const left=Math.floor(np.left),lm=Math.round((np.left-left)*60);
 const lt=left?`${left} س و ${lm} د`:`${lm} د`;
 const done=dayHabits(dk(now)).filter(id=>S.habits.some(x=>x.id===id)).length,tt=todayTasks(),td=tt.filter(x=>x.done).length;
 const pct=(a,b)=>b?Math.round(a/b*100):0;
 return `<div class="hero"><div class="t"><div><div class="hi">${h<12?'☀️':'🌙'} ${greet}${S.name?' يا '+esc(S.name):''}</div><h2>${dt}</h2><div class="hj">${hj.text}${' · الجهراء'}</div></div><div class="dayno"><b>${hj.day}</b><span>من الشهر الهجري</span></div></div>
 <div class="pr">${PN.map(([k,n])=>`<div class="${np.k===k?'next':''}"><span class="pi">${PI[k]}</span>${n}<b>${ft(t[k])}</b></div>`).join('')}</div>
 <div class="nx"><span>🕌 ${np.n==='فجر بكرة'?'فجر بكرة':'الجاية: '+np.n}</span><span>⏳ فاضل <span class="gold">${lt}</span></span></div></div>
 <div class="stats"><div class="stat">${IC('✅','big')}<b>${td}/${tt.length}</b><span>مهام النهاردة</span><div class="bar"><i style="width:${pct(td,tt.length)}%"></i></div></div><div class="stat">${IC('⭐','big')}<b>${done}/${S.habits.length}</b><span>عادات النهاردة</span><div class="bar"><i style="width:${pct(done,S.habits.length)}%"></i></div></div><div class="stat">${IC('🔥','big')}<b>${longestStreak()}</b><span>أطول سلسلة أيام</span><div class="bar"><i style="width:${Math.min(100,longestStreak()*10)}%"></i></div></div></div>
 <div class="sec"><h3>${IC('⭐')}عادات النهاردة</h3><a data-act="go" data-v="habits">الكل</a></div>${habitChips()}
 <div class="sec"><h3>${IC('✅')}مهام النهاردة</h3><a data-act="go" data-v="tasks">الكل</a></div><div class="list">${tt.map(taskRow).join('')||'<div class="empty">مفيش مهام النهاردة. دوس + لإضافة مهمة.</div>'}</div>`}
function vTasks(){const open=S.tasks.filter(t=>!t.done),dn=S.tasks.filter(t=>t.done);return `<div class="sec"><h3>${IC('✅')}كل المهام</h3><span class="tag">${open.length} مفتوحة</span></div><div class="list">${open.map(taskRow).join('')||'<div class="empty">مفيش مهام مفتوحة.</div>'}</div>${dn.length?`<div class="sec"><h3>${IC('🎉')}تمت</h3></div><div class="list">${dn.map(taskRow).join('')}</div>`:''}`}
function vProjects(){
 if(openProject){const p=S.projects.find(x=>x.id===openProject);if(!p){openProject=null;return vProjects()}const ts=S.tasks.filter(t=>t.project===p.id);return `<div class="sec"><h3>${IC('📁')}${esc(p.name)}</h3><a data-act="back">رجوع</a></div><div class="list">${ts.map(taskRow).join('')||'<div class="empty">مفيش مهام في المشروع. دوس + لإضافة مهمة.</div>'}</div><div class="row" style="margin-top:18px"><button class="btn ghost" data-act="dp" data-id="${p.id}">حذف المشروع</button></div>`}
 return `<div class="sec"><h3>${IC('📁')}المشاريع</h3></div><div class="list">${S.projects.map(p=>{const ts=S.tasks.filter(t=>t.project===p.id),d=ts.filter(t=>t.done).length;return `<div class="item" data-act="op" data-id="${p.id}" style="cursor:pointer">${IC('📁')}<div class="ti">${esc(p.name)}<small>${d}/${ts.length} مهام</small><div class="bar"><i style="width:${ts.length?Math.round(d/ts.length*100):0}%"></i></div></div></div>`}).join('')||'<div class="empty">مفيش مشاريع. دوس + لإضافة مشروع.</div>'}</div>`}
function vHabits(){
 const days=[...Array(28)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-27+i);return dk(d)});
 return `<div class="sec"><h3>${IC('⭐')}العادات</h3><span class="tag">${S.habits.length} عادات</span></div><div class="list">${S.habits.map(h=>{const k=dk(new Date()),on=dayHabits(k).includes(h.id);return `<div class="item ${on?'done':''}"><div class="c" data-act="th" data-id="${h.id}"></div>${IC(esc(h.icon))}<div class="ti">${esc(h.name)}<small>السلسلة: ${streakOf(h.id)} يوم</small><div class="pgrid">${days.map(d=>`<span class="${dayHabits(d).includes(h.id)?'on':''}"></span>`).join('')}</div></div></div>`}).join('')}</div>`}
const ST={todo:['جديد','○'],doing:['شغال فيه','◐'],done:['خلص','●']};
function vWork(){const w=S.work;const g=s=>w.filter(x=>x.status===s);const row=x=>`<div class="item ${x.status==='done'?'done':''}"><div class="c" data-act="ws" data-id="${x.id}"></div>${IC({todo:'📝',doing:'⚙️',done:'🎉'}[x.status])}<div class="ti">${esc(x.title)}${x.note?`<small>${esc(x.note)}</small>`:''}<small>${ST[x.status][1]} ${ST[x.status][0]}</small></div><button class="x" data-act="dw" data-id="${x.id}">×</button></div>`;
 return `<div class="sec"><h3>${IC('💼')}الشغل</h3><span class="tag">${w.filter(x=>x.status!=='done').length} مفتوحة</span></div><div class="list">${[...g('doing'),...g('todo')].map(row).join('')||'<div class="empty">مفيش شغل مفتوح. دوس + لإضافة بند.</div>'}</div>${g('done').length?`<div class="sec"><h3>${IC('🎉')}خلص</h3></div><div class="list">${g('done').map(row).join('')}</div>`:''}<p style="color:var(--mut);font-size:.85em;margin-top:14px">دوس على الدايرة عشان تغير الحالة: جديد ← شغال فيه ← خلص.</p>`}
function vMore(){return `<div class="sec"><h3>${IC('✨')}المزيد</h3></div><div class="list"><div class="item" data-act="settings" style="cursor:pointer">${IC('⚙️')}<div class="ti">الإعدادات<small>اللون والخط والعادات</small></div></div><div class="item" data-act="backup" style="cursor:pointer">${IC('💾')}<div class="ti">نسخة احتياطية<small>تصدير واستيراد بياناتك</small></div></div></div><p style="color:var(--mut);font-size:.85em;margin-top:18px">بياناتك محفوظة على الموبايل ده بس. خد نسخة احتياطية من وقت للتاني.</p>`}
const VIEWS={today:vToday,tasks:vTasks,projects:vProjects,habits:vHabits,work:vWork,more:vMore};
function render(){applyTheme();$('#app').innerHTML=`<header class="top"><div class="round" data-act="settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></div><h1><small>نظام شخصي</small><span class="dot"></span>حياتي</h1></header><main>${VIEWS[view]()}</main>${view==='more'?'':'<button class="fab" data-act="add" aria-label="إضافة">+</button>'}<nav>${TABS.map(([v,n])=>`<button class="${view===v?'on':''}" data-act="go" data-v="${v}"><svg viewBox="0 0 24 24">${ICON[v]}</svg>${n}</button>`).join('')}</nav>`}
function sheet(html){const s=$('#sheet');s.innerHTML=`<div class="in">${html}</div>`;s.classList.add('show')}
function closeSheet(){$('#sheet').classList.remove('show')}
function addSheet(){
 const cfg={today:['مهمة جديدة','task','✅'],tasks:['مهمة جديدة','task','✅'],habits:['عادة جديدة','habit','⭐'],work:['بند شغل جديد','work','💼'],projects:openProject?['مهمة في المشروع','ptask','✅']:['مشروع جديد','project','📁']}[view];
 sheet(`<h3>${IC(cfg[2])}${cfg[0]}</h3><input class="inp" id="f1" placeholder="الاسم" autofocus>${cfg[1]==='work'?'<input class="inp" id="f2" placeholder="ملاحظة (اختياري)">':''}<div class="row"><button class="btn" data-act="save-add" data-k="${cfg[1]}">حفظ</button><button class="btn ghost" data-act="close">إلغاء</button></div>`);setTimeout(()=>$('#f1')&&$('#f1').focus(),50)}
function settingsSheet(){
 sheet(`<h3>${IC('⚙️')}الإعدادات</h3><div class="lbl">👤 الاسم</div><input class="inp" id="nm" value="${esc(S.name)}" placeholder="اسمك"><div class="lbl">🎨 اللون</div><div class="row">${COLORS.map(c=>`<div class="sw ${S.accent===c?'on':''}" style="background:${c}" data-act="color" data-c="${c}"></div>`).join('')}<input type="color" value="${S.accent}" data-act="colorpick" style="width:42px;height:42px;border:0;padding:0;background:none"></div>
 <div class="lbl">🔤 الخط</div><div class="row">${Object.entries(FONTS).map(([k,v])=>`<div class="opt ${S.font===k?'on':''}" data-act="font" data-f="${k}">${v[1]}</div>`).join('')}</div>
 <div class="lbl">🔎 حجم الخط</div><div class="row">${[[14,'صغير'],[16,'عادي'],[18,'كبير'],[20,'كبير جدا']].map(([n,l])=>`<div class="opt ${S.size===n?'on':''}" data-act="size" data-n="${n}">${l}</div>`).join('')}</div>
 <div class="lbl">⭐ العادات</div><div class="list">${S.habits.map((h,i)=>`<div class="item"><input class="inp ei" style="margin:0" value="${esc(h.icon)}" data-act="hi" data-id="${h.id}" maxlength="4"><input class="inp" style="margin:0;flex:1" value="${esc(h.name)}" data-act="hn" data-id="${h.id}"><button class="x" style="color:var(--ink)" data-act="hu" data-i="${i}">↑</button><button class="x" data-act="hd" data-id="${h.id}">×</button></div>`).join('')}</div><div class="row" style="margin-top:10px"><input class="inp" id="nh" placeholder="عادة جديدة" style="flex:1;margin:0"><button class="btn" data-act="ah">إضافة</button></div>
 <div class="row" style="margin-top:18px"><button class="btn" data-act="close">تم</button></div>`)}
function backupSheet(){sheet(`<h3>${IC('💾')}نسخة احتياطية</h3><div class="row"><button class="btn" data-act="export">تحميل ملف</button><button class="btn ghost" data-act="copy">نسخ النص</button></div><div class="lbl">استيراد</div><textarea class="inp" id="imp" placeholder="الصق نص النسخة هنا"></textarea><div class="row"><button class="btn" data-act="import">استيراد من النص</button><label class="btn ghost">من ملف<input type="file" id="file" accept=".json,application/json" hidden></label></div><p id="msg" style="color:var(--mut)"></p><div class="row"><button class="btn ghost" data-act="close">إغلاق</button></div>`)}
function doImport(txt){try{const d=JSON.parse(txt);if(!d||!Array.isArray(d.habits)||typeof d.log!=='object')throw 0;S=Object.assign(fresh(),d);save();render();closeSheet()}catch(e){const m=$('#msg');if(m)m.textContent='النص ده مش نسخة صحيحة.'}}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el){if(e.target.id==='sheet')closeSheet();return}
 const a=el.dataset.act,id=el.dataset.id,k=dk(new Date());
 const A={
  go:()=>{view=el.dataset.v;openProject=null;render();scrollTo(0,0)},
  th:()=>toggleHabit(id,k),
  tt:()=>{const t=S.tasks.find(x=>x.id===id);t.done=!t.done;save();render()},
  dt:()=>{S.tasks=S.tasks.filter(x=>x.id!==id);save();render()},
  op:()=>{openProject=id;render();scrollTo(0,0)},back:()=>{openProject=null;render()},
  dp:()=>{S.projects=S.projects.filter(x=>x.id!==id);S.tasks=S.tasks.filter(x=>x.project!==id);openProject=null;save();render()},
  ws:()=>{const w=S.work.find(x=>x.id===id);w.status={todo:'doing',doing:'done',done:'todo'}[w.status];save();render()},
  dw:()=>{S.work=S.work.filter(x=>x.id!==id);save();render()},
  add:addSheet,close:closeSheet,settings:settingsSheet,backup:backupSheet,
  'save-add':()=>{const v=$('#f1').value.trim();if(!v)return;const kind=el.dataset.k;
   if(kind==='task')S.tasks.push({id:uid(),title:v,done:false,date:k});
   if(kind==='ptask')S.tasks.push({id:uid(),title:v,done:false,date:k,project:openProject});
   if(kind==='habit')S.habits.push({id:uid(),name:v,icon:'⭐'});
   if(kind==='project')S.projects.push({id:uid(),name:v});
   if(kind==='work')S.work.push({id:uid(),title:v,note:($('#f2')||{}).value||'',status:'todo'});
   save();closeSheet();render()},
  color:()=>{S.accent=el.dataset.c;save();render();settingsSheet()},
  font:()=>{S.font=el.dataset.f;save();render();settingsSheet()},
  size:()=>{S.size=+el.dataset.n;save();render();settingsSheet()},
  hd:()=>{S.habits=S.habits.filter(x=>x.id!==id);save();render();settingsSheet()},
  hu:()=>{const i=+el.dataset.i;if(i>0){[S.habits[i-1],S.habits[i]]=[S.habits[i],S.habits[i-1]];save();render();settingsSheet()}},
  ah:()=>{const v=$('#nh').value.trim();if(!v)return;S.habits.push({id:uid(),name:v,icon:'⭐'});save();render();settingsSheet()},
  export:()=>{const b=new Blob([JSON.stringify(S)],{type:'application/json'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download='hayati-backup-'+k+'.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)},
  copy:()=>{const t=JSON.stringify(S);const m=$('#msg');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>m.textContent='اتنسخ.').catch(()=>{$('#imp').value=t;$('#imp').select();m.textContent='النص ظهر في الخانة، انسخه بإيدك.'})},
  import:()=>doImport($('#imp').value)};
 if(A[a])A[a]();
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='nm'){S.name=el.value.trim();save();applyTheme()}
 if(el.dataset&&el.dataset.act==='hi'){const h=S.habits.find(x=>x.id===el.dataset.id);if(h){h.icon=el.value.trim()||'⭐';save()}}
 if(el.dataset&&el.dataset.act==='hn'){const h=S.habits.find(x=>x.id===el.dataset.id);if(h){h.name=el.value;save()}}
 if(el.dataset&&el.dataset.act==='colorpick'){S.accent=el.value;save();applyTheme()}
});
document.addEventListener('change',e=>{if(e.target.id==='file'){const f=e.target.files[0];if(f)f.text().then(doImport)}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='f1'){const b=document.querySelector('[data-act=save-add]');b&&b.click()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='today'&&!$('#sheet').classList.contains('show'))render()});
setInterval(()=>{if(view==='today'&&!$('#sheet').classList.contains('show'))render()},30000);
render();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
