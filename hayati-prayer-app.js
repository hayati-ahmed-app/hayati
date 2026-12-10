const JAHRA={lat:29.3375,lng:47.6581};
const DEFAULT_HABITS=[['قرآن','📖'],['ذكر','📿'],['إسباني ٣٠ دقيقة','🗣️'],['إنجليزي — شادونج','🎧'],['مذاكرة','📚'],['مشي','🚶'],['نوم قبل ١٢','😴']];
const IC=(e,c)=>`<span class="ic ${c||''}">${e}</span>`;
const PI={fajr:'🌅',dhuhr:'☀️',asr:'🌤️',maghrib:'🌇',isha:'🌙'};
const COLORS=['#b07a2e','#2f7d5b','#2f6db0','#b04a5e','#7a4fb0','#3b3b3b'];
const FONTS={cairo:["'Cairo'",'القاهرة'],tajawal:["'Tajawal'",'تجوال'],amiri:["'Amiri',serif",'أميري'],system:["system-ui,'Segoe UI',sans-serif",'خط الجهاز']};
const PN=[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
const BELL='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></svg>';
const KEY='hayati.v1';
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fresh=()=>({v:1,name:'أحمد',accent:COLORS[0],font:'cairo',size:16,habits:DEFAULT_HABITS.map(([n,i])=>({id:uid(),name:n,icon:i})),log:{},prayed:{},trackStart:dk(new Date()),loc:{mode:'fixed',lat:JAHRA.lat,lng:JAHRA.lng,ts:0},method:'ummalqura',tasks:[],projects:[],work:[]});
let S;
try{S=JSON.parse(localStorage.getItem(KEY))||fresh()}catch(e){S=fresh()}
S.habits.forEach(h=>{if(!h.icon)h.icon='⭐'});
if(!S.prayed)S.prayed={};if(!S.trackStart)S.trackStart=Object.keys(S.prayed).sort()[0]||dk(new Date());if(!S.loc)S.loc={mode:'fixed',lat:JAHRA.lat,lng:JAHRA.lng,ts:0};if(!S.method)S.method='ummalqura';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
save();
let fixBusy=false;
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
function isRamadan(d){try{return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{month:'numeric'}).format(d)==='9'}catch(e){return false}}
function times(d){return PT.compute(d,S.loc.lat,S.loc.lng,(S.loc.mode==='auto'?-d.getTimezoneOffset()/60:3),S.method,isRamadan(d))}
function locLabel(){return S.loc.mode==='auto'?'موقعك الحالي':'الجهراء'}
function getFix(cb,err){if(!navigator.geolocation){err&&err('الجهاز مش بيدعم تحديد الموقع');return}navigator.geolocation.getCurrentPosition(p=>{S.loc={mode:'auto',lat:p.coords.latitude,lng:p.coords.longitude,ts:Date.now()};save();PrayerAlerts.sync();cb&&cb()},e=>{err&&err(e.code===1?'مفيش إذن للموقع. فعّله من إعدادات الموبايل.':'مقدرتش أحدد الموقع. جرب تاني.')},{enableHighAccuracy:false,timeout:15000,maximumAge:600000})}
function autoRefreshLoc(){if(fixBusy||S.loc.mode!=='auto'||Date.now()-S.loc.ts<600000)return;fixBusy=true;getFix(()=>{fixBusy=false;if(view==='today'&&!$('#sheet').classList.contains('show'))render()},()=>{fixBusy=false})}
const PKEYS=['fajr','dhuhr','asr','maghrib','isha'];
const prayerStatus=(k,p)=>S.prayed[k]?.[p];
const isPrayed=(k,p)=>prayerStatus(k,p)===1;
function savePrayer(k,p,status){if(k<S.trackStart||k>dk(new Date())||!PKEYS.includes(p))return;const row=S.prayed[k]||(S.prayed[k]={});if(status)row[p]=status;else delete row[p];save();render()}
function togglePrayer(k,p){savePrayer(k,p,isPrayed(k,p)?0:1)}
function prayerEntry(k,p){const n=PN.find(x=>x[0]===p)?.[1];if(!n)return;sheet(`<h3>${IC(PI[p])}${n} <small>${k}</small></h3><div class="row"><button class="btn" data-act="prstatus" data-k="${k}" data-p="${p}" data-s="1">صليت</button><button class="btn ghost" data-act="prstatus" data-k="${k}" data-p="${p}" data-s="-1">ما صليتش</button><button class="btn ghost" data-act="prstatus" data-k="${k}" data-p="${p}" data-s="0">مسح التسجيل</button></div><div class="row"><button class="btn ghost" data-act="close">إغلاق</button></div>`)}
function startOfWeek(k){const d=k?new Date(k+'T00:00:00'):new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+1)%7);return d}
function weekStart(off){const d=startOfWeek();d.setDate(d.getDate()+off*7);return d}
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
function skyPhase(now,t){const h=now.getHours()+now.getMinutes()/60, rise=t.sunrise,set=t.maghrib, valid=Number.isFinite(rise)&&Number.isFinite(set)&&rise>0&&rise<12&&set>12&&set<24;return h<(valid?rise:6)||h>=(valid?set:18)?'night':h<11?'morning':'day'}
function skyArt(phase){
 const cloud='<path d="M-8 115c20-24 50-24 70-8 11-14 32-14 46-3 11-6 33-1 40 15H-8z"/><path d="M147 53c6-11 21-13 28-6 5-5 13-3 17 4 9-2 14 2 19 8h-64z"/>';
 const sun='<circle cx="54" cy="74" r="29" fill="#ffe8a6"/><g stroke="#ffecd1" stroke-width="2.2" stroke-linecap="round"><path d="M54 32V25m0 98v-7M12 74H5m98 0h-7M24 43l-5-5m70 72-5-5m0-62 5-5m-70 72 5-5"/></g>';
 const moon='<path d="M65 30a32 32 0 1 0 26 43A33 33 0 0 1 65 30Z" fill="#ffe4a5"/><g fill="#ffedbc"><path d="M110 30l2.6 9.4L122 42l-9.4 2.6L110 54l-2.6-9.4L98 42l9.4-2.6zm-91 5 1.7 5.3L26 42l-5.3 1.7L19 49l-1.7-5.3L12 42l5.3-1.7zm116 56 1.7 5.3L142 98l-5.3 1.7L135 105l-1.7-5.3L128 98l5.3-1.7z"/><circle cx="50" cy="17" r="1.4"/><circle cx="153" cy="51" r="1.9"/><circle cx="19" cy="89" r="1.5"/><circle cx="111" cy="75" r="1.3"/></g>';
 return `<div class="sky-scene" aria-hidden="true"><svg viewBox="0 0 210 154" fill="none" focusable="false">${phase==='night'?moon:sun}<g fill="${phase==='night'?'#91add8':'#fff9e4'}" opacity="${phase==='night'?'.15':'.4'}">${cloud}</g></svg></div>`
}
function vToday(){
 const now=new Date(),h=now.getHours(),greet=h<12?'صباح الخير':'مساء الخير',np=nextPrayer(now),t=np.t,hj=hijri(now),sky=skyPhase(now,t);
 const dt=now.toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'});
 const left=Math.floor(np.left),lm=Math.round((np.left-left)*60);
 const lt=left?`${left} س و ${lm} د`:`${lm} د`;
 const done=dayHabits(dk(now)).filter(id=>S.habits.some(x=>x.id===id)).length,tt=todayTasks(),td=tt.filter(x=>x.done).length;
 const pct=(a,b)=>b?Math.round(a/b*100):0;
 return `<div class="hero sky-${sky}" data-sky="${sky}">${skyArt(sky)}<div class="t"><div><div class="hi">${sky==='night'?'🌙':'☀️'} ${greet}${S.name?' يا '+esc(S.name):''}</div><h2>${dt}</h2><div class="hj">${hj.text} · <span data-act="locsheet" style="cursor:pointer;text-decoration:underline dotted">📍 ${locLabel()}</span></div></div><div class="dayno"><b>${hj.day}</b><span>من الشهر الهجري</span></div></div>
 <div class="pr">${PN.map(([k,n])=>`<div class="${np.k===k?'next':''}"><span class="pi">${PI[k]}</span>${n}<b>${ft(t[k])}</b><button class="pc ${isPrayed(dk(now),k)?'on':prayerStatus(dk(now),k)===-1?'miss':''}" data-act="pray" data-k="${dk(now)}" data-p="${k}" aria-pressed="${isPrayed(dk(now),k)}" aria-label="صليت ${n}"></button></div>`).join('')}</div>
 <div class="nx"><button class="pr-alert-button" data-act="alerts" aria-label="تنبيهات الصلاة">${BELL}</button><span>🕌 ${np.n==='فجر بكرة'?'فجر بكرة':'الجاية: '+np.n}</span><span>⏳ فاضل <span class="gold">${lt}</span></span></div></div>
 <div class="stats"><div class="stat">${IC('✅','big')}<b>${td}/${tt.length}</b><span>مهام النهاردة</span><div class="bar"><i style="width:${pct(td,tt.length)}%"></i></div></div><div class="stat">${IC('⭐','big')}<b>${done}/${S.habits.length}</b><span>عادات النهاردة</span><div class="bar"><i style="width:${pct(done,S.habits.length)}%"></i></div></div><div class="stat">${IC('🔥','big')}<b>${longestStreak()}</b><span>أطول سلسلة أيام</span><div class="bar"><i style="width:${Math.min(100,longestStreak()*10)}%"></i></div></div></div>
 <div class="sec"><h3>${IC('⭐')}عادات النهاردة</h3><a data-act="go" data-v="habits">الكل</a></div>${habitChips()}
 <div class="sec"><h3>${IC('✅')}مهام النهاردة</h3><a data-act="go" data-v="tasks">الكل</a></div><div class="list">${tt.map(taskRow).join('')||'<div class="empty">مفيش مهام النهاردة. دوس + لإضافة مهمة.</div>'}</div>${prayerCard()}`}
let pweek=0;
function prayerCard(){
 const ws=weekStart(pweek),now=new Date(),today=dk(now),cur=now.getHours()+now.getMinutes()/60;
 const nm=[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
 let tot=0,done=0,missed=0,rows='';
 for(let i=0;i<7;i++){const d=new Date(ws);d.setDate(d.getDate()+i);const k=dk(d);const active=k>=S.trackStart&&k<=today,tt=active?times(d):null;let dd=0,dn=0,cells='';
  for(const [p] of nm){const passed=active&&(k<today||tt[p]<=cur);const on=active&&isPrayed(k,p),miss=active&&prayerStatus(k,p)===-1;if(passed||on||miss)dn++;if(on)dd++;if(miss)missed++;
   cells+=`<td><button class="pc sm ${on?'on':miss?'miss':passed?'unlogged':''}" data-act="${passed||miss?'prentry':'pray'}" data-k="${k}" data-p="${p}" aria-label="${PN.find(x=>x[0]===p)[1]} ${k}" aria-pressed="${on}" ${active?'':'disabled'}></button></td>`}
  tot+=dn;done+=dd;
  const dl=d.toLocaleDateString('ar-EG-u-nu-latn',{weekday:'short',day:'numeric'});
  rows+=`<tr class="${k===today?'tdy':''}"><th>${dl}</th>${cells}<td class="sum">${active?dd+'/'+dn:'·'}</td></tr>`}
 const unlogged=Math.max(0,tot-done-missed);
 const rl=ws.toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'short'});const we=new Date(ws);we.setDate(we.getDate()+6);
 return `<div class="sec"><h3>${IC('🕌')}صلواتي</h3><span class="tag">${done} من ${tot}</span></div><div class="pcard"><div class="pnav"><button class="x" style="color:var(--ink)" data-act="pw" data-d="-1" ${dk(weekStart(pweek-1))<dk(startOfWeek(S.trackStart))?'disabled style="opacity:.3"':''}>›</button><span>${rl} - ${we.toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'short'})}${pweek===0?' (الأسبوع ده)':''}</span><button class="x" style="color:var(--ink)" data-act="pw" data-d="1" ${pweek>=0?'disabled style="opacity:.3"':''}>‹</button></div><table class="pt"><thead><tr><th></th>${nm.map(([,n])=>`<th>${n}</th>`).join('')}<th>المجموع</th></tr></thead><tbody>${rows}</tbody></table><div class="ptot"><span>✅ صليت <b>${done}</b></span><span>❌ ما صليتش <b>${missed}</b></span><span>◯ مش متسجلة <b>${unlogged}</b></span></div><p class="hint">دوس على الدايرة بعد دخول وقت الصلاة عشان تختار صليت أو ما صليتش. البرتقاني يعني مش متسجلة، والأحمر يعني سجلت إنك ما صليتش. الحساب من أول يوم تتبّع.</p></div>`}
function vTasks(){const open=S.tasks.filter(t=>!t.done),dn=S.tasks.filter(t=>t.done);return `<div class="sec"><h3>${IC('✅')}كل المهام</h3><span class="tag">${open.length} مفتوحة</span></div><div class="list">${open.map(taskRow).join('')||'<div class="empty">مفيش مهام مفتوحة.</div>'}</div>${dn.length?`<div class="sec"><h3>${IC('🎉')}تمت</h3></div><div class="list">${dn.map(taskRow).join('')}</div>`:''}`}
function vProjects(){
 if(openProject){const p=S.projects.find(x=>x.id===openProject);if(!p){openProject=null;return vProjects()}const ts=S.tasks.filter(t=>t.project===p.id);return `<div class="sec"><h3>${IC('📁')}${esc(p.name)}</h3><a data-act="back">رجوع</a></div><div class="list">${ts.map(taskRow).join('')||'<div class="empty">مفيش مهام في المشروع. دوس + لإضافة مهمة.</div>'}</div><div class="row" style="margin-top:18px"><button class="btn ghost" data-act="dp" data-id="${p.id}">حذف المشروع</button></div>`}
 return `<div class="sec"><h3>${IC('📁')}المشاريع</h3></div><div class="list">${S.projects.map(p=>{const ts=S.tasks.filter(t=>t.project===p.id),d=ts.filter(t=>t.done).length;return `<div class="item" data-act="op" data-id="${p.id}" style="cursor:pointer">${IC('📁')}<div class="ti">${esc(p.name)}<small>${d}/${ts.length} مهام</small><div class="bar"><i style="width:${ts.length?Math.round(d/ts.length*100):0}%"></i></div></div></div>`}).join('')||'<div class="empty">مفيش مشاريع. دوس + لإضافة مشروع.</div>'}</div>`}
function vHabits(){
 const days=[...Array(28)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-27+i);return dk(d)});
 return `<div class="sec"><h3>${IC('⭐')}العادات</h3><span class="tag">${S.habits.length} عادات</span></div><div class="list">${S.habits.map(h=>{const k=dk(new Date()),on=dayHabits(k).includes(h.id);return `<div class="item ${on?'done':''}"><div class="c" data-act="th" data-id="${h.id}"></div>${IC(esc(h.icon))}<div class="ti">${esc(h.name)}<small>السلسلة: ${streakOf(h.id)} يوم</small><div class="pgrid">${days.map(d=>`<span class="${dayHabits(d).includes(h.id)?'on':''}"></span>`).join('')}</div></div></div>`}).join('')}</div>`}
const ST={todo:['جديد','○'],doing:['شغال فيه','◐'],done:['خلص','●']};
function vWork(){const w=S.work;const g=s=>w.filter(x=>x.status===s);const row=x=>`<div class="item ${x.status==='done'?'done':''}"><div class="c" data-act="ws" data-id="${x.id}"></div>${IC({todo:'📝',doing:'⚙️',done:'🎉'}[x.status])}<div class="ti">${esc(x.title)}${x.note?`<small>${esc(x.note)}</small>`:''}<small>${ST[x.status][1]} ${ST[x.status][0]}</small></div><button class="x" data-act="dw" data-id="${x.id}">×</button></div>`;
 return `<div class="sec"><h3>${IC('💼')}الشغل</h3><span class="tag">${w.filter(x=>x.status!=='done').length} مفتوحة</span></div><div class="row work-import-row"><button class="btn ghost" data-act="workimport">استيراد بنود الشغل</button></div><div class="list">${[...g('doing'),...g('todo')].map(row).join('')||'<div class="empty">مفيش شغل مفتوح. دوس + لإضافة بند.</div>'}</div>${g('done').length?`<div class="sec"><h3>${IC('🎉')}خلص</h3></div><div class="list">${g('done').map(row).join('')}</div>`:''}<p style="color:var(--mut);font-size:.85em;margin-top:14px">دوس على الدايرة عشان تغير الحالة: جديد ← شغال فيه ← خلص.</p>`}
function vMore(){return `<div class="sec"><h3>${IC('✨')}المزيد</h3></div><div class="list"><div class="item" data-act="settings" style="cursor:pointer">${IC('⚙️')}<div class="ti">الإعدادات<small>اللون والخط والعادات</small></div></div><div class="item" data-act="backup" style="cursor:pointer">${IC('💾')}<div class="ti">نسخة احتياطية<small>تصدير واستيراد بياناتك</small></div></div></div><p style="color:var(--mut);font-size:.85em;margin-top:18px">بياناتك محفوظة على الموبايل ده بس. خد نسخة احتياطية من وقت للتاني.</p>`}
const VIEWS={today:vToday,tasks:vTasks,projects:vProjects,habits:vHabits,work:vWork,more:vMore};
function render(){applyTheme();$('#app').innerHTML=`<header class="top"><div class="round" data-act="settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></div><h1><small>نظام شخصي</small><span class="dot"></span>حياتي</h1>${view==='more'?'':'<button class="round addtop" data-act="add" aria-label="إضافة">+</button>'}</header><main>${VIEWS[view]()}</main><nav>${TABS.map(([v,n])=>`<button class="${view===v?'on':''}" data-act="go" data-v="${v}"><svg viewBox="0 0 24 24">${ICON[v]}</svg>${n}</button>`).join('')}</nav>`}
function sheet(html){const s=$('#sheet');s.innerHTML=`<div class="in">${html}</div>`;s.classList.add('show')}
function closeSheet(){$('#sheet').classList.remove('show')}
function addSheet(){
 const cfg={today:['مهمة جديدة','task','✅'],tasks:['مهمة جديدة','task','✅'],habits:['عادة جديدة','habit','⭐'],work:['بند شغل جديد','work','💼'],projects:openProject?['مهمة في المشروع','ptask','✅']:['مشروع جديد','project','📁']}[view];
 sheet(`<h3>${IC(cfg[2])}${cfg[0]}</h3><input class="inp" id="f1" placeholder="الاسم" autofocus>${cfg[1]==='work'?'<input class="inp" id="f2" placeholder="ملاحظة (اختياري)">':''}<div class="row"><button class="btn" data-act="save-add" data-k="${cfg[1]}">حفظ</button><button class="btn ghost" data-act="close">إلغاء</button></div>`);setTimeout(()=>$('#f1')&&$('#f1').focus(),50)}
function settingsSheet(){
 sheet(`<h3>${IC('⚙️')}الإعدادات</h3><div class="lbl">👤 الاسم</div><input class="inp" id="nm" value="${esc(S.name)}" placeholder="اسمك"><div class="lbl">🎨 اللون</div><div class="row">${COLORS.map(c=>`<div class="sw ${S.accent===c?'on':''}" style="background:${c}" data-act="color" data-c="${c}"></div>`).join('')}<input type="color" value="${S.accent}" data-act="colorpick" style="width:42px;height:42px;border:0;padding:0;background:none"></div>
 <div class="lbl">🔤 الخط</div><div class="row">${Object.entries(FONTS).map(([k,v])=>`<div class="opt ${S.font===k?'on':''}" data-act="font" data-f="${k}">${v[1]}</div>`).join('')}</div>
 <div class="lbl">🔎 حجم الخط</div><div class="row">${[[14,'صغير'],[16,'عادي'],[18,'كبير'],[20,'كبير جدا']].map(([n,l])=>`<div class="opt ${S.size===n?'on':''}" data-act="size" data-n="${n}">${l}</div>`).join('')}</div>
 <div class="lbl">📍 الموقع وطريقة الحساب</div><div class="row"><div class="opt" data-act="locsheet">${S.loc.mode==='auto'?'موقعي الحالي':'الجهراء'}</div></div><div class="row">${Object.entries(PT.METHODS).map(([k,v])=>`<div class="opt ${S.method===k?'on':''}" data-act="meth" data-m="${k}">${v.name}</div>`).join('')}</div>
 <div class="lbl">⭐ العادات</div><div class="list">${S.habits.map((h,i)=>`<div class="item"><input class="inp ei" style="margin:0" value="${esc(h.icon)}" data-act="hi" data-id="${h.id}" maxlength="4"><input class="inp" style="margin:0;flex:1" value="${esc(h.name)}" data-act="hn" data-id="${h.id}"><button class="x" style="color:var(--ink)" data-act="hu" data-i="${i}">↑</button><button class="x" data-act="hd" data-id="${h.id}">×</button></div>`).join('')}</div><div class="row" style="margin-top:10px"><input class="inp" id="nh" placeholder="عادة جديدة" style="flex:1;margin:0"><button class="btn" data-act="ah">إضافة</button></div>
 <div class="row" style="margin-top:18px"><button class="btn" data-act="close">تم</button></div>`)}
function locSheet(){sheet(`<h3>${IC('📍')}الموقع</h3><p style="color:var(--mut)">مواقيت الصلاة بتتحسب على الموبايل حسب مكانك. موقعك بيفضل على جهازك ومش بيتبعت لأي حد.</p><div class="row"><button class="btn" data-act="locnow">حدد موقعي الآن</button><button class="btn ghost" data-act="locfixed">الجهراء (ثابت)</button></div><p id="lmsg" style="color:var(--mut)">دلوقتي: ${S.loc.mode==='auto'?'موقعك الحالي'+(S.loc.ts?' (اتحدث '+new Date(S.loc.ts).toLocaleTimeString('ar-EG-u-nu-latn',{hour:'numeric',minute:'2-digit'})+')':''):'الجهراء'}</p><div class="row"><button class="btn ghost" data-act="close">إغلاق</button></div>`)}
function workImportSheet(){sheet(`<h3>${IC('💼')}استيراد بنود الشغل</h3><p>هيضيف البنود الجديدة من غير ما يغيّر اللي سجلته قبل كده.</p><label class="btn ghost wi-file">اختار ملف الشغل<input type="file" id="workfile" accept=".json,application/json" hidden></label><p id="wmsg" aria-live="polite"></p><div class="row"><button class="btn ghost" data-act="close">إغلاق</button></div>`)}
function importWork(txt){
 const norm=x=>String(x||'').normalize('NFKC').trim().replace(/\s+/g,' ');
 const info=$('#wmsg');
 try{
  if(txt.length>1000000)throw 0;
  const d=JSON.parse(txt);
  if(d?.format!=='hayati-work-v1'||!Array.isArray(d.items)||!d.items.length||d.items.length>250)throw 0;
  if(!d.items.every(r=>r&&typeof r.key==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(r.key)&&typeof r.title==='string'&&norm(r.title)&&r.title.length<=400&&(r.note===undefined||(typeof r.note==='string'&&r.note.length<=4000))))throw 0;
  const old=S.work,seen=new Set(old.map(r=>r.importKey)),titles=new Set(old.map(r=>norm(r.title))),items=[];
  for(const r of d.items){const n=norm(r.title);if(seen.has(r.key)||titles.has(n))continue;seen.add(r.key);titles.add(n);items.push({id:uid(),importKey:r.key,title:r.title.trim(),note:(r.note||'').trim(),status:'todo'})}
  if(items.length){const next={...S,work:[...old,...items]};localStorage.setItem(KEY,JSON.stringify(next));S=next;render()}
  if(info)info.textContent=items.length?`اتضاف ${items.length} بند. اللي موجود قبل كده فضل زي ما هو.`:'مفيش بنود جديدة. البنود موجودة بالفعل.';
 }catch(e){if(info)info.textContent='مقدرتش أستورد الملف. اختار ملف بنود الشغل وجرب تاني.'}
}
function backupSheet(){sheet(`<h3>${IC('💾')}نسخة احتياطية</h3><div class="row"><button class="btn" data-act="export">تحميل ملف</button><button class="btn ghost" data-act="copy">نسخ النص</button></div><div class="lbl">استيراد</div><textarea class="inp" id="imp" placeholder="الصق نص النسخة هنا"></textarea><div class="row"><button class="btn" data-act="import">استيراد من النص</button><label class="btn ghost">من ملف<input type="file" id="file" accept=".json,application/json" hidden></label></div><p id="msg" style="color:var(--mut)"></p><div class="row"><button class="btn ghost" data-act="close">إغلاق</button></div>`)}
function backupText(){const {loc,...rest}=S;return JSON.stringify(rest)}
function doImport(txt){try{const d=JSON.parse(txt);if(!d||!Array.isArray(d.habits)||typeof d.log!=='object')throw 0;const n=Object.assign(fresh(),d);if(!n.prayed||typeof n.prayed!=='object'||!n.log||typeof n.log!=='object'||!FONTS[n.font]||!Array.isArray(n.tasks)||!Array.isArray(n.projects)||!Array.isArray(n.work))throw 0;n.prayed=d.prayed||{};n.trackStart=d.trackStart||Object.keys(n.prayed).sort()[0]||dk(new Date());n.loc=S.loc;n.habits.forEach(h=>{if(!h.icon)h.icon='⭐'});S=n;save();PrayerAlerts.sync();pweek=0;render();closeSheet()}catch(e){const m=$('#msg');if(m)m.textContent='النص ده مش نسخة صحيحة.'}}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el){if(e.target.id==='sheet')closeSheet();return}
 const a=el.dataset.act,id=el.dataset.id,k=dk(new Date());
 if(PrayerAlerts.actions[a]){PrayerAlerts.actions[a](el);return}
 const A={
  workimport:workImportSheet,
  prentry:()=>prayerEntry(el.dataset.k,el.dataset.p),
  prstatus:()=>{savePrayer(el.dataset.k,el.dataset.p,+el.dataset.s);closeSheet()},
  pray:()=>togglePrayer(el.dataset.k,el.dataset.p),
  pw:()=>{pweek=Math.min(0,pweek+ +el.dataset.d);render()},
  locsheet:locSheet,
  locnow:()=>{const m=$('#lmsg');m.textContent='بحدد موقعك...';getFix(()=>{closeSheet();render()},t=>{m.textContent=t})},
  locfixed:()=>{S.loc={mode:'fixed',lat:JAHRA.lat,lng:JAHRA.lng,ts:0};save();PrayerAlerts.sync();closeSheet();render()},
  meth:()=>{S.method=el.dataset.m;save();PrayerAlerts.sync();render();settingsSheet()},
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
  export:()=>{if(window.HayatiBackup){window.HayatiBackup.save(backupText());return}const b=new Blob([backupText()],{type:'application/json'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download='hayati-backup-'+k+'.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)},
  copy:()=>{const t=backupText();const m=$('#msg');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>m.textContent='اتنسخ.').catch(()=>{$('#imp').value=t;$('#imp').select();m.textContent='النص ظهر في الخانة، انسخه بإيدك.'})},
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
document.addEventListener('change',e=>{const x=e.target;if(x.id==='file'){const f=x.files[0];if(f)f.text().then(doImport)}if(x.id==='workfile'){const f=x.files[0];x.value='';if(f&&f.size<=1000000)f.text().then(t=>{if($('#wmsg'))importWork(t)}).catch(()=>{const m=$('#wmsg');if(m)m.textContent='مقدرتش أفتح الملف.'});else if(f){const m=$('#wmsg');if(m)m.textContent='الملف كبير قوي.'}}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='f1'){const b=document.querySelector('[data-act=save-add]');b&&b.click()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){autoRefreshLoc();if(view==='today'&&!$('#sheet').classList.contains('show'))render()}});
setInterval(()=>{PrayerAlerts.sync();if(view==='today'&&!$('#sheet').classList.contains('show'))render()},30000);

window.hayatiInit=()=>{render();autoRefreshLoc();PrayerAlerts.sync()};
if(!window.HayatiBackup&&'serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
/* Prayer alert controls and a local schedule based on the displayed prayer times. */
const PrayerAlerts = (() => {
 const bridge=window.HayatiPrayer;
 const modeKey='hayati.alerts.v1', lastKey='hayati.alerts.last.v1';
 const files=['3-adhan.mp3','4-adhan_fajr.mp3'];
 let mode='off', preview=null, timer=0, plan=null, planId='', sentId='', deciding=false;
 let audioStatus='';
 const modes=['off','silent','adhan'];
 try{const m=localStorage.getItem(modeKey);if(modes.includes(m))mode=m}catch(e){}
 function dateParts(now,loc) {
  if(loc.mode==='auto')return [now.getFullYear(),now.getMonth(),now.getDate()];
  const kw=new Date(+now+10800000);return [kw.getUTCFullYear(),kw.getUTCMonth(),kw.getUTCDate()];
 }
 function schedule(now,loc,method,days=45) {
  const [y,m,d]=dateParts(now,loc), out=[];
  for(let i=0;i<days;i++) {
   const day=new Date(y,m,d+i,12), tz=loc.mode==='auto'?-day.getTimezoneOffset()/60:3;
   const t=PT.compute(day,loc.lat,loc.lng,tz,method,isRamadan(day));
   const zero=Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())-tz*3600000;
   PN.forEach(([k],p)=>{const min=Math.round(t[k]*60);if(Number.isFinite(min)&&min>=0&&min<1440)out.push([zero+min*60000,p]);});
  }
  return out.sort((a,b)=>a[0]-b[0]);
 }
 function getPlan() {
  const n=new Date(),l=S.loc, key=JSON.stringify([dateParts(n,l),l.mode,l.lat,l.lng,S.method,n.getTimezoneOffset(),Intl.DateTimeFormat().resolvedOptions().timeZone]);
  if(key!==planId){planId=key;plan=schedule(n,l,S.method);}
  return plan;
 }
 function nativeState(){try{return JSON.parse(bridge.status());}catch(e){return {};}}
 function sync() {
  if(bridge){
   try{
    if(mode==='off'){if(sentId!=='off'){bridge.disable();sentId='off';}return;}
    const entries=getPlan();
    const id=mode+planId;
    if(id!==sentId || !nativeState().next){bridge.schedule(mode,JSON.stringify(entries),S.loc.mode==='auto');sentId=id;}
   }catch(e){}
   return;
  }
  clearTimeout(timer);if(mode==='off'||document.hidden)return;
  const now=Date.now(), next=getPlan().find(([t])=>t>=now-45000&&t>lastFired());
  timer=setTimeout(tick,next?Math.max(20,Math.min(30000,next[0]-now)):30000);
 }
 function lastFired(){try{return +localStorage.getItem(lastKey)||0;}catch(e){return 0;}}
 function mark(t){try{localStorage.setItem(lastKey,String(t));}catch(e){}}
 async function tick() {
  if(deciding||mode==='off'||document.hidden)return;
  const now=Date.now(), evt=getPlan().find(([t])=>t<=now&&t>=now-45000&&t>lastFired());
  if(evt){
   deciding=true;
   try{
    const fire=async()=>{
     if(mode==='off'||document.hidden||evt[0]<=lastFired())return;
     mark(evt[0]);
     const n=PN[evt[1]][1], msg='حان وقت صلاة '+n;
     if(mode==='adhan')play(evt[1]===0,false);
     banner(msg);
     if('Notification' in window && Notification.permission==='granted'){
      try{const r=await navigator.serviceWorker.getRegistration();if(r)await r.showNotification(msg,{tag:'hayati-prayer-'+evt[0],silent:true});}catch(e){}
     }
    };
    if(navigator.locks)await navigator.locks.request('hayati-prayer-alert',fire);else await fire();
   }finally{deciding=false;}
  }
  sync();
 }
 function banner(msg){
  let b=$('#prayer-toast');if(!b){b=document.createElement('div');b.id='prayer-toast';b.setAttribute('role','status');document.body.append(b);}
  b.textContent=msg;setTimeout(()=>{if(b.textContent===msg)b.remove()},14000);
 }
 function stop(){if(bridge){bridge.stop();return;}if(preview){preview.pause();preview=null;}}
 async function play(fajr,test){
  if(bridge){bridge.preview(fajr);return true;}
  stop();const audio=new Audio(files[fajr?1:0]);preview=audio;
  audio.onended=()=>{if(preview===audio)preview=null;};
  try{await audio.play();if(preview===audio)audioStatus='';}
  catch(e){if(preview===audio){preview=null;audioStatus=test?'مقدرتش أشغّل الصوت. جرّب تاني.':'المتصفح منع تشغيل الصوت تلقائيًا. افتح التنبيهات وجرب الصوت.';if(!test)banner(audioStatus);}}
  return preview===audio;
 }
 function set(m) {
  if(!modes.includes(m))return;mode=m;audioStatus='';stop();
  try{localStorage.setItem(modeKey,m);}catch(e){}
  sync();open();
 }
 function permit(){
  if(bridge){bridge.notificationPermission();return;}
  if('Notification' in window&&Notification.permission==='default')Notification.requestPermission().then(open,open);
 }
 function btn(label,act,other=''){return `<button class="btn ghost" data-act="${act}" ${other}>${label}</button>`;}
 function open() {
  sync();
  let text='', buttons='';
  if(bridge){
   const st=nativeState();
   if(mode!=='off'){
    if(!st.notifications){text='لازم تسمح بالإشعارات عشان التنبيه يوصلك.';buttons+=btn('السماح بالإشعارات','alertpermit');}
    else if(!st.channel){text='قناة التنبيه مقفولة أو الصوت مقفول في إعدادات أندرويد.';buttons+=btn('إعدادات صوت التنبيه','alertchannel');}
    else if(!st.exact){text='التنبيه ممكن يتأخر. اسمح بالمنبّهات الدقيقة عشان يوصلك في ميعاده.';buttons+=btn('السماح بالمنبّهات الدقيقة','alertexact');}
    else if(!st.next){text='مفيش تنبيه مجدول دلوقتي.';}
    else text='التنبيه متفعّل. الصوت حسب إعدادات الموبايل.';
   }
  }else{
   text='في المتصفح، التنبيه بيشتغل والصفحة مفتوحة وظاهرة بس. الصوت ممكن يحتاج تفاعل منك بعد كل فتح.';
   if(mode!=='off'&&'Notification' in window&&Notification.permission==='default')buttons+=btn('السماح بالإشعارات','alertpermit');
  }
  const evt=getPlan().find(([at])=>at>Date.now());
  const next=evt&&new Intl.DateTimeFormat('ar-EG-u-nu-latn',{weekday:'long',hour:'numeric',minute:'2-digit',...(S.loc.mode==='fixed'?{timeZone:'Asia/Kuwait'}:{})}).format(evt[0]);
  sheet(`<h3>${IC(BELL)}تنبيهات الصلاة</h3><p class="alert-copy">خمس صلوات حسب مواقيت «حياتي». ${esc(locLabel())} · ${esc(PT.METHODS[S.method]?.name||PT.METHODS.ummalqura.name)}</p><div class="alert-options">${[['adhan','مقطع أذان وتنبيه'],['silent','تنبيه من غير صوت'],['off','إيقاف']].map(([id,name])=>`<button class="opt ${mode===id?'on':''}" data-act="alertmode" data-m="${id}" aria-pressed="${mode===id}">${name}</button>`).join('')}</div>${next?`<p class="alert-next">الصلاة الجاية: ${PN[evt[1]][1]} · ${next}</p>`:''}<p class="alert-copy" aria-live="polite">${text} ${esc(audioStatus)}</p>${buttons?`<div class="row">${buttons}</div>`:''}<div class="row">${btn('جرّب مقطع الأذان','alertdemo')}${btn('جرّب مقطع الفجر','alertfajr')}${btn('إيقاف الصوت','alertstop')}</div>${bridge&&mode!=='off'?'<p class="alert-copy">افتح «حياتي» مرة كل شهر عشان يجدّد المواعيد، وبعد السفر لو بتستخدم الموقع الحالي.</p>':''}<p class="alert-credit">مقاطع قصيرة من أذان المدينة (ejaz215) والفجر في مسجد مالمو (المركز الإسلامي في مالمو، بسيم عظيمي) · ${bridge?'CC BY 3.0':`<a href="audio-credits.txt" target="_blank" rel="noopener">المصادر والترخيص</a>`}</p><div class="row"><button class="btn" data-act="close">تم</button></div>`);
 }
 function stopIfPreview(){stop();}
 function resume(){sync();if($('#sheet.show [data-act=alertmode]'))open();}
 const actions={alerts:open,alertmode:e=>set(e.dataset.m),alertpermit:permit,alertexact:()=>bridge?.exactPermission(),alertchannel:()=>bridge?.channelSettings(),alertdemo:()=>play(false,true).then(ok=>{if(!ok&&$('#sheet.show [data-act=alertmode]'))open()}),alertfajr:()=>play(true,true).then(ok=>{if(!ok&&$('#sheet.show [data-act=alertmode]'))open()}),alertstop:stopIfPreview};
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('storage',e=>{if(e.key===modeKey&&modes.includes(e.newValue)){mode=e.newValue;sync();}});
 window.hayatiPrayerResume=resume;
 return { sync,resume,actions,schedule,dateParts };
})();

window.hayatiInit?.();
